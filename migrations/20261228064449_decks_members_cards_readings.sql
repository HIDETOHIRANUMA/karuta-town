-- Karuta Town: decks, members, cards, the town reading book, seats and invites.
--
-- What the database itself guarantees:
--   * one card per letter in a deck                  unique (deck_id, letter)
--   * a card's letter belongs to the deck's letter set  cards_guard trigger
--   * a writer holds at most cards_per_writer cards     cards_guard trigger, serialised per writer
--   * only members see a deck, its cards and readings   RLS through private.my_deck_ids()
--   * only the deck's owner approves cards and photos   column grants + cards_guard
--   * a photo is put on a card by the server only (service role), and waits for the owner

create schema if not exists private;
grant usage on schema private to authenticated;

-- ---------------------------------------------------------------------------
-- decks
-- ---------------------------------------------------------------------------
create table public.decks (
  id               uuid primary key default gen_random_uuid(),
  owner_id         text not null default auth.uid() references auth."user"(id) on delete cascade,
  title            text not null check (char_length(btrim(title)) between 1 and 60),
  place            text not null default '' check (char_length(place) <= 60),
  lang             text not null default 'ja' check (lang in ('ja', 'en')),
  letter_set       text not null default 'kana44' check (letter_set in ('kana44', 'az26')),
  voice            text not null,
  pace             text not null default 'slow' check (pace in ('normal', 'slow')),
  card_face        text not null default 'mincho' check (card_face in ('mincho', 'kyokasho')),
  cards_per_writer smallint not null default 2 check (cards_per_writer between 1 and 44),
  is_open          boolean not null default true,
  is_public        boolean not null default false,
  share_slug       text unique check (share_slug ~ '^[0-9a-f]{16}$'),
  is_sandbox       boolean not null default false,
  created_at       timestamptz not null default now(),
  check ((lang = 'ja' and letter_set = 'kana44' and voice in ('aoi', 'yuki', 'haruto'))
      or (lang = 'en' and letter_set = 'az26' and voice in ('martha', 'iris', 'edith', 'vincent', 'danny')))
);
create index decks_owner_idx on public.decks (owner_id);
create index decks_sandbox_idx on public.decks (created_at) where is_sandbox;

-- ---------------------------------------------------------------------------
-- deck_members: who may see a deck, and the name the claim board shows
-- ---------------------------------------------------------------------------
create table public.deck_members (
  deck_id      uuid not null references public.decks(id) on delete cascade,
  user_id      text not null references auth."user"(id) on delete cascade,
  role         text not null check (role in ('owner', 'writer')),
  display_name text not null check (char_length(btrim(display_name)) between 1 and 20),
  created_at   timestamptz not null default now(),
  primary key (deck_id, user_id)
);
create index deck_members_user_idx on public.deck_members (user_id);

-- Members see each other, so a policy on deck_members can't read deck_members itself
-- (infinite recursion). These helpers read the caller's own memberships and nothing else.
create function private.my_deck_ids() returns setof uuid
  language sql stable security definer set search_path = ''
as $$
  select m.deck_id from public.deck_members m where m.user_id = (select auth.uid())
  union
  select d.id from public.decks d where d.owner_id = (select auth.uid())
$$;

create function private.my_owned_deck_ids() returns setof uuid
  language sql stable security definer set search_path = ''
as $$
  select d.id from public.decks d where d.owner_id = (select auth.uid())
$$;

revoke all on function private.my_deck_ids() from public;
revoke all on function private.my_owned_deck_ids() from public;
grant execute on function private.my_deck_ids() to authenticated;
grant execute on function private.my_owned_deck_ids() to authenticated;

alter table public.decks enable row level security;
create policy decks_select_member on public.decks for select to authenticated
  using (owner_id = (select auth.uid()) or id in (select private.my_deck_ids()));
create policy decks_insert_own on public.decks for insert to authenticated
  with check (owner_id = (select auth.uid()));
create policy decks_update_own on public.decks for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));
create policy decks_delete_own on public.decks for delete to authenticated
  using (owner_id = (select auth.uid()));
grant select on public.decks to authenticated;
grant insert (title, place, lang, letter_set, voice, pace, card_face, cards_per_writer) on public.decks to authenticated;
grant update (title, place, voice, pace, card_face, cards_per_writer, is_open, is_public) on public.decks to authenticated;
grant delete on public.decks to authenticated;

-- A deck made public gets a random share slug; made private again, it loses it.
create function private.decks_share_slug() returns trigger
  language plpgsql security invoker set search_path = ''
as $$
begin
  if new.is_public and new.share_slug is null then
    new.share_slug := substr(replace(gen_random_uuid()::text, '-', ''), 1, 16);
  elsif not new.is_public then
    new.share_slug := null;
  end if;
  return new;
end
$$;
create trigger decks_share_slug before insert or update of is_public on public.decks
  for each row execute function private.decks_share_slug();

alter table public.deck_members enable row level security;
create policy members_select_same_deck on public.deck_members for select to authenticated
  using (deck_id in (select private.my_deck_ids()));
-- The owner adds themselves when the deck is made (create_deck). Writers join through the
-- server, which checks a seat or invite code first.
create policy members_insert_owner_self on public.deck_members for insert to authenticated
  with check (user_id = (select auth.uid()) and role = 'owner' and deck_id in (select private.my_owned_deck_ids()));
create policy members_update_owner on public.deck_members for update to authenticated
  using (deck_id in (select private.my_owned_deck_ids())) with check (deck_id in (select private.my_owned_deck_ids()));
create policy members_delete_owner_or_self on public.deck_members for delete to authenticated
  using (deck_id in (select private.my_owned_deck_ids()) or (user_id = (select auth.uid()) and role = 'writer'));
grant select on public.deck_members to authenticated;
grant insert (deck_id, user_id, role, display_name) on public.deck_members to authenticated;
grant update (display_name) on public.deck_members to authenticated;
grant delete on public.deck_members to authenticated;

-- ---------------------------------------------------------------------------
-- cards
-- ---------------------------------------------------------------------------
create function private.letters_of(letter_set text) returns text
  language sql immutable set search_path = ''
as $$
  select case letter_set
    when 'kana44' then 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわ'
    when 'az26'   then 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  end
$$;
grant execute on function private.letters_of(text) to authenticated;

create table public.cards (
  id           uuid primary key default gen_random_uuid(),
  deck_id      uuid not null references public.decks(id) on delete cascade,
  letter       text not null check (char_length(letter) = 1),
  author_id    text not null default auth.uid() references auth."user"(id) on delete cascade,
  -- A name to print instead of the author's, e.g. when a teacher types in a child's paper card.
  pen_name     text check (pen_name is null or char_length(btrim(pen_name)) between 1 and 20),
  -- 60 characters for a Japanese verse, 90 for English (checked per deck in cards_guard).
  text         text not null default '' check (char_length(text) <= 90),
  yomi         text not null default '' check (char_length(yomi) <= 60),
  written_at   timestamptz,
  approved_at  timestamptz,
  photo_id     uuid,
  photo_state  text not null default 'none' check (photo_state in ('none', 'waiting', 'approved', 'rejected')),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (deck_id, letter)
);
create index cards_author_idx on public.cards (author_id);

create function private.cards_guard() returns trigger
  language plpgsql security invoker set search_path = ''
as $$
declare
  d        record;
  uid      text := auth.uid();
  is_owner boolean;
  held     integer;
begin
  select owner_id, letter_set, cards_per_writer, is_open
    into d from public.decks where id = new.deck_id;
  if not found then
    raise exception 'deck not found' using errcode = '23503';
  end if;
  -- uid is null for the server (service role), which saves photos and seeds sandbox decks.
  is_owner := uid is not null and uid = d.owner_id;

  if d.letter_set = 'kana44' and char_length(new.text) > 60 then
    raise exception 'a Japanese card holds at most 60 characters' using errcode = '23514';
  end if;

  if tg_op = 'INSERT' then
    if position(new.letter in private.letters_of(d.letter_set)) = 0 then
      raise exception 'letter % is not in this deck', new.letter using errcode = '23514';
    end if;
    if uid is not null then
      if not d.is_open and not is_owner then
        raise exception 'this deck is not taking new cards' using errcode = '42501';
      end if;
      -- Serialise one writer's claims so two quick taps can't both pass the count.
      perform pg_advisory_xact_lock(hashtextextended(new.deck_id::text || ':' || new.author_id, 0));
      select count(*) into held from public.cards where deck_id = new.deck_id and author_id = new.author_id;
      if not is_owner and held >= d.cards_per_writer then
        raise exception 'you already hold % cards in this deck', held using errcode = '23514';
      end if;
      new.approved_at := null;
      new.photo_id := null;
      new.photo_state := 'none';
    end if;
  else
    if new.deck_id <> old.deck_id or new.letter <> old.letter or new.author_id <> old.author_id then
      raise exception 'a card keeps its deck, letter and author' using errcode = '42501';
    end if;
    if uid is not null and not is_owner then
      if new.approved_at is distinct from old.approved_at
         or new.photo_state is distinct from old.photo_state
         or new.photo_id is distinct from old.photo_id then
        raise exception 'only the deck owner can change this' using errcode = '42501';
      end if;
      -- An edit after approval sends the card back to the owner.
      if (new.text, new.yomi) is distinct from (old.text, old.yomi) then
        new.approved_at := null;
      end if;
    end if;
    if uid is not null and is_owner and new.photo_state is distinct from old.photo_state
       and (new.photo_state not in ('approved', 'rejected') or old.photo_id is null) then
      raise exception 'the owner approves or rejects a photo; the server sets the rest' using errcode = '42501';
    end if;
  end if;

  if btrim(new.text) <> '' and new.written_at is null then
    new.written_at := now();
  end if;
  new.updated_at := now();
  return new;
end
$$;
create trigger cards_guard before insert or update on public.cards
  for each row execute function private.cards_guard();

alter table public.cards enable row level security;
create policy cards_select_member on public.cards for select to authenticated
  using (deck_id in (select private.my_deck_ids()));
create policy cards_insert_member_self on public.cards for insert to authenticated
  with check (author_id = (select auth.uid()) and deck_id in (select private.my_deck_ids()));
create policy cards_update_author on public.cards for update to authenticated
  using (author_id = (select auth.uid()) and deck_id in (select private.my_deck_ids()))
  with check (author_id = (select auth.uid()));
create policy cards_update_owner on public.cards for update to authenticated
  using (deck_id in (select private.my_owned_deck_ids()))
  with check (deck_id in (select private.my_owned_deck_ids()));
create policy cards_delete_author on public.cards for delete to authenticated
  using (author_id = (select auth.uid()) and approved_at is null);
create policy cards_delete_owner on public.cards for delete to authenticated
  using (deck_id in (select private.my_owned_deck_ids()));
grant select on public.cards to authenticated;
grant insert (deck_id, letter, text, yomi, pen_name) on public.cards to authenticated;
grant update (text, yomi, pen_name, approved_at, photo_state) on public.cards to authenticated;
grant delete on public.cards to authenticated;

-- ---------------------------------------------------------------------------
-- readings: the town's reading book
-- ---------------------------------------------------------------------------
create table public.readings (
  id         uuid primary key default gen_random_uuid(),
  deck_id    uuid not null references public.decks(id) on delete cascade,
  surface    text not null check (char_length(btrim(surface)) between 1 and 24 and surface !~ '[<>&"]'),
  reading    text not null check (char_length(btrim(reading)) between 1 and 48),
  added_by   text not null default auth.uid() references auth."user"(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (deck_id, surface)
);
create index readings_added_by_idx on public.readings (added_by);

create function private.readings_guard() returns trigger
  language plpgsql security invoker set search_path = ''
as $$
declare
  deck_lang text;
begin
  select lang into deck_lang from public.decks where id = new.deck_id;
  new.surface := btrim(new.surface);
  new.reading := btrim(new.reading);
  if deck_lang = 'ja' and new.reading !~ '^[ぁ-ゖァ-ヺー　 ]+$' then
    raise exception 'write the reading in kana' using errcode = '23514';
  end if;
  if deck_lang = 'en' and new.reading !~ '^[A-Za-z][A-Za-z'' -]*$' then
    raise exception 'spell the reading with letters, the way it sounds' using errcode = '23514';
  end if;
  return new;
end
$$;
create trigger readings_guard before insert or update on public.readings
  for each row execute function private.readings_guard();

alter table public.readings enable row level security;
create policy readings_select_member on public.readings for select to authenticated
  using (deck_id in (select private.my_deck_ids()));
create policy readings_insert_member on public.readings for insert to authenticated
  with check (added_by = (select auth.uid()) and deck_id in (select private.my_deck_ids()));
create policy readings_update_adder_or_owner on public.readings for update to authenticated
  using ((added_by = (select auth.uid()) and deck_id in (select private.my_deck_ids()))
         or deck_id in (select private.my_owned_deck_ids()))
  with check (deck_id in (select private.my_deck_ids()));
create policy readings_delete_adder_or_owner on public.readings for delete to authenticated
  using ((added_by = (select auth.uid()) and deck_id in (select private.my_deck_ids()))
         or deck_id in (select private.my_owned_deck_ids()));
grant select on public.readings to authenticated;
grant insert (deck_id, surface, reading) on public.readings to authenticated;
grant update (reading) on public.readings to authenticated;
grant delete on public.readings to authenticated;

-- ---------------------------------------------------------------------------
-- seats (a code card per child, no email) and invites (a link for adults)
-- Only hashes are stored. The server checks a code and adds the member.
-- ---------------------------------------------------------------------------
create table public.seats (
  id         uuid primary key default gen_random_uuid(),
  deck_id    uuid not null references public.decks(id) on delete cascade,
  nickname   text not null check (char_length(btrim(nickname)) between 1 and 20),
  code_hash  text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  user_id    text references auth."user"(id) on delete set null,
  joined_at  timestamptz,
  created_at timestamptz not null default now()
);
create index seats_deck_idx on public.seats (deck_id);
create index seats_user_idx on public.seats (user_id);

alter table public.seats enable row level security;
create policy seats_owner_select on public.seats for select to authenticated
  using (deck_id in (select private.my_owned_deck_ids()));
create policy seats_owner_insert on public.seats for insert to authenticated
  with check (deck_id in (select private.my_owned_deck_ids()));
create policy seats_owner_update on public.seats for update to authenticated
  using (deck_id in (select private.my_owned_deck_ids())) with check (deck_id in (select private.my_owned_deck_ids()));
create policy seats_owner_delete on public.seats for delete to authenticated
  using (deck_id in (select private.my_owned_deck_ids()));
grant select (id, deck_id, nickname, user_id, joined_at, created_at) on public.seats to authenticated;
grant insert (deck_id, nickname, code_hash) on public.seats to authenticated;
grant update (nickname, code_hash) on public.seats to authenticated;
grant delete on public.seats to authenticated;

create table public.deck_invites (
  deck_id    uuid primary key references public.decks(id) on delete cascade,
  code_hash  text not null unique check (code_hash ~ '^[0-9a-f]{64}$'),
  created_at timestamptz not null default now()
);
alter table public.deck_invites enable row level security;
create policy invites_owner_select on public.deck_invites for select to authenticated
  using (deck_id in (select private.my_owned_deck_ids()));
create policy invites_owner_insert on public.deck_invites for insert to authenticated
  with check (deck_id in (select private.my_owned_deck_ids()));
create policy invites_owner_update on public.deck_invites for update to authenticated
  using (deck_id in (select private.my_owned_deck_ids())) with check (deck_id in (select private.my_owned_deck_ids()));
create policy invites_owner_delete on public.deck_invites for delete to authenticated
  using (deck_id in (select private.my_owned_deck_ids()));
grant select (deck_id, created_at) on public.deck_invites to authenticated;
grant insert (deck_id, code_hash) on public.deck_invites to authenticated;
grant update (code_hash) on public.deck_invites to authenticated;
grant delete on public.deck_invites to authenticated;

-- ---------------------------------------------------------------------------
-- photos and voice_clips: files the server keeps as base64, because the Data API speaks JSON.
-- usage_counters: what the server counts against its allowances.
-- RLS on, no policies, no grants to users: only the server's service role reaches these. It
-- hands out a signed link to a photo, and a clip by the hash of its sounds.
-- ---------------------------------------------------------------------------
create table public.photos (
  id         uuid primary key default gen_random_uuid(),
  -- One photo per card; it goes when the card goes. The server has stripped it of everything
  -- but the picture (no place, time or camera).
  card_id    uuid not null unique references public.cards(id) on delete cascade,
  jpeg       text not null check (char_length(jpeg) between 200 and 540000),
  created_at timestamptz not null default now()
);
alter table public.photos enable row level security;

create table public.voice_clips (
  -- SHA-256 of the voice, the pace and the sounds, so a clip is made once per way of saying it.
  key         text primary key check (key ~ '^[0-9a-f]{64}$'),
  voice       text not null,
  audio       text not null check (char_length(audio) <= 600000),
  -- When each sound starts, in milliseconds: the word highlight comes from here.
  starts_ms   integer[] not null,
  duration_ms integer not null check (duration_ms > 0),
  -- Processor time it took to voice.
  cpu_ms      integer not null check (cpu_ms >= 0),
  created_at  timestamptz not null default now()
);
create index voice_clips_created_idx on public.voice_clips (created_at);
alter table public.voice_clips enable row level security;

create table public.usage_counters (
  subject text not null,
  kind    text not null check (kind in ('voice', 'voice-ms', 'photo', 'sandbox', 'join')),
  period  text not null,
  count   integer not null default 0,
  primary key (subject, kind, period)
);
alter table public.usage_counters enable row level security;
grant select, insert, update, delete on public.photos, public.voice_clips, public.usage_counters to service_role;

-- Add to a count and say whether it is still within the allowance for the period (a day or a
-- month, as the caller names it). One statement, so two requests at the same moment can't both
-- slip under the limit. Server only.
create function public.bump_usage(p_subject text, p_kind text, p_period text, p_max integer, p_by integer default 1)
  returns boolean
  language sql volatile security invoker set search_path = ''
as $$
  insert into public.usage_counters as u (subject, kind, period, count)
  values (p_subject, p_kind, p_period, p_by)
  on conflict (subject, kind, period) do update set count = u.count + excluded.count
  returning count <= p_max
$$;
revoke execute on function public.bump_usage(text, text, text, integer, integer) from public;
grant execute on function public.bump_usage(text, text, text, integer, integer) to service_role;

-- ---------------------------------------------------------------------------
-- create_deck: the deck and its owner's member row in one transaction, as the caller.
-- ---------------------------------------------------------------------------
create function public.create_deck(p_title text, p_place text, p_lang text, p_voice text, p_display_name text)
  returns uuid
  language plpgsql security invoker set search_path = ''
as $$
declare
  new_id uuid;
begin
  insert into public.decks (title, place, lang, letter_set, voice)
  values (btrim(p_title), coalesce(btrim(p_place), ''), p_lang,
          case when p_lang = 'en' then 'az26' else 'kana44' end, p_voice)
  returning id into new_id;
  insert into public.deck_members (deck_id, user_id, role, display_name)
  values (new_id, (select auth.uid()), 'owner', btrim(p_display_name));
  return new_id;
end
$$;
revoke execute on function public.create_deck(text, text, text, text, text) from public;
grant execute on function public.create_deck(text, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- The server (service_role) skips RLS but, like every role here, holds only the grants it is
-- given: it seeds sandbox decks, adds seat members, saves photos and deletes decks.
-- cards_guard runs as the caller and calls private.letters_of, so the server needs that too.
-- ---------------------------------------------------------------------------
grant usage on schema private to service_role;
grant execute on function private.letters_of(text) to service_role;
grant select, insert, update, delete
  on public.decks, public.deck_members, public.cards, public.readings, public.seats, public.deck_invites
  to service_role;
