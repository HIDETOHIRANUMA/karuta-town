-- The name printed on a card is part of what its owner approves, but a writer could still change
-- it afterwards and the approval stayed. An edited name now sends the card back too, like an
-- edited verse. Only that line of the guard has changed.

create or replace function private.cards_guard() returns trigger
  language plpgsql security invoker set search_path = ''
as $$
declare
  d        record;
  -- The signed-in user, or null for the server (service role).
  uid      text := case when current_user <> 'service_role' then auth.uid() end;
  is_owner boolean;
  held     integer;
begin
  select owner_id, letter_set, cards_per_writer, is_open
    into d from public.decks where id = new.deck_id;
  if not found then
    raise exception 'deck not found' using errcode = '23503';
  end if;
  -- The server saves photos and seeds sandbox decks.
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
      -- An edit after approval sends the card back to the owner, the printed name included.
      if (new.text, new.yomi, new.pen_name) is distinct from (old.text, old.yomi, old.pen_name) then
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

-- A voice clip was dropped two months after it was made, even one a class still played every
-- day. It now carries the day it was last asked for, and the cleanup goes by that.
alter table public.voice_clips add column last_used date not null default current_date;
