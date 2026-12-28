// Words that are spelled one way and said two: "we live" and "live music", "the wind winds
// the flag", "a pencil lead". The words beside them settle it. The rules are for what towns
// write about (weather, water, shops, music, school) and fall back on the commoner reading.

import type { Role } from './english-lexicon';

/** What stands around the word, in small letters: '' where the card starts, ends or pauses. */
export type Beside = {
  before2: string;
  before: string;
  after: string;
  after2: string;
  /** The word opens a line or follows a pause, so a verb here has no subject: "Close the gate". */
  opens: boolean;
  card: string;
};

/** Which of a word's readings is meant, or another word that sounds the way this one does here. */
export type Sense = { role: Role } | { like: string };

const set = (words: string) => new Set(words.split(' '));

const VERB_AFTER = set("i you we they he she it who everyone everybody someone somebody nobody anyone to will would can could should shall may might must do did not never cannot please let's");
const NOUN_AFTER = set('a an the this these those my your his her our its their no some any every each of in on at by for with from');
const COUNTED = set('two three four five six seven eight nine ten both all many few several other whole');
const AND = set('and or then but just always');
const OBJECT = set('a an the these those this my your his her our its their it me us you them him');
/** People and animals that are many without an s. */
const MANY = set('people children men women folk police geese sheep deer fishermen firemen policemen snowmen');

/** "shops", "tugboats", but not "bus", "Texas", "this" or "Grandpa's". */
const many = (word: string) => MANY.has(word) || (/[^su'’ia]s$/.test(word) && !/^(always|sometimes|perhaps|upstairs|downstairs|yes|ours|towards|afterwards|indoors|outdoors)$/.test(word));

const ALONG = set('through around round up down along past between by back into toward towards over under across out off away');
const RIPS = set('open off out apart up into through along across loose away at');
const LIVE_THINGS = set('music band bands jazz show shows oak oaks bait wire wires crab crabs lobster lobsters broadcast radio theater theatre concert concerts nativity animals audience auction tree trees chickens fish performance performances entertainment coals');
const PLAYS = set('play plays played playing sing sings sang singing broadcast recorded heard');
const CLOSE_BY = set('to by together behind enough friend friends neighbor neighbors call calls knit up range quarters');
const HAS_READ = set('have has had having was were is are be been being get gets got well he she it');
/** Before "read" these are not its subject, so the tense stays open. */
const NOT_A_READER = set('and or then but please just still often always sometimes also only here there where when while as if so too very more most good great quick long best favorite nice now again kids');
const PLAYED = set('player players guitar guitars drum drums line lines note notes clarinet clef solo voice voices section singer amp strings');
const BASS_BY = set('upright double electric string standup slap on play plays played playing thumping');
const TIED = set('tie ties tied window windows');
const RIBBON = set('red blue white pink yellow green gold silver black big satin silk ribbon velvet hair gift holiday fiddle violin');
const METAL = set('gray grey pipe pipes paint weight weights shot glass roof sinker sinkers soldier soldiers crystal mine mines miner miners mining ore type bullet bullets');
/** Said as the thing, not the deed, unless the words beside it say otherwise. */
const THINGS = set('combine combines produce refill refills rerun reruns remake remakes overlook overlooks overflow incline inclines import imports imprint imprints transplant transplants overhang inlay inlays uplift convict convicts compress discard discards refund refunds reject rejects extract extracts digest digests insert inserts estimate estimates excuse excuses contents');
/** Things a verse hangs a clause on: "the brick house my father built". */
const BUILT = set('house record project present contest object desert subject permit wind bow sow');

const BOATS = /\b(boats?|ships?|ferry|ferries|canoes?|tugs?|tugboats?|barges?|schooners?|stern|harbou?r|hull|prow|kayaks?|docks?|pier|captain|sailors?)\b/i;
const MUSIC = /\b(band|bandstand|drums?|guitars?|jazz|piano|tuba|choir|banjo|trumpets?|sax|saxophone|blues|music|concert|tune|song)\b/i;
const FISHING = /\b(lakes?|rivers?|ponds?|creeks?|fish\w*|boats?|jump\w*|hooks?|bait|lures?|\w+mouth|striped|catch|caught|cast\w*|docks?|reels?)\b/i;

/** Signs of a verb that hold for every word. */
function isVerb(word: string, b: Beside): boolean {
  if (b.before === 'to') {
    // "from house to house", "past to present", "next to record stores".
    if (b.before2 === word || /^(next|close|thanks|home|back)$/.test(b.before2)) return false;
    return !/^(present|desert|house)$/.test(word) || OBJECT.has(b.after);
  }
  if (VERB_AFTER.has(b.before) || /(?:['’]ll|n['’]t)$/.test(b.before)) return true;
  if (NOUN_AFTER.has(b.before) || !OBJECT.has(b.after)) return false;
  return b.opens || AND.has(b.before) || many(b.before) || !BUILT.has(word);
}

const RULES: Record<string, (b: Beside, verb: boolean) => Role | { like: string }> = {
  live: (b) => (LIVE_THINGS.has(b.after) || (b.after === 'from' && b.opens) || PLAYS.has(b.before) || NOUN_AFTER.has(b.before) ? null : 'VERB'),
  lives: (b) => (NOUN_AFTER.has(b.before) || COUNTED.has(b.before) || /\d$/.test(b.before) || /^sav(e|es|ed|ing)$/.test(b.before) ? null : 'VERB'),
  close: (b, verb) => {
    if (CLOSE_BY.has(b.after)) return null;
    if (verb || many(b.before)) return 'VERB';
    return NOUN_AFTER.has(b.before) && (b.after === 'of' || !b.after) ? 'NOUN' : null;
  },
  closer: () => null,
  wind: (b, verb) => (verb || (many(b.before) && ALONG.has(b.after)) ? 'VERB' : null),
  winds: (b, verb) => (verb || (ALONG.has(b.after) && !!b.before && !NOUN_AFTER.has(b.before) && !/^(high|strong|cold|warm|(north|south|east|west)(ern)?|winter|spring|summer|fall|autumn|trade|ocean|sea|lake|gale|and)$/.test(b.before)) ? 'VERB' : null),
  wound: (b) => (NOUN_AFTER.has(b.before) || /^(old|open|war|deep|fresh|flesh)$/.test(b.before) ? null : 'VBD'),
  // A tear in a sail is not a tear in an eye.
  tear: (b, verb) => (verb || (!NOUN_AFTER.has(b.before) && (RIPS.has(b.after) || b.after === 'down')) || (b.after === 'in' && !/\beyes?\b/i.test(b.card)) ? 'VERB' : null),
  tears: (b, verb) => {
    if (NOUN_AFTER.has(b.before)) return null;
    if (b.after === 'down' || b.after === 'up') return OBJECT.has(b.after2) && !/^(his|her|my|your|our|their)$/.test(b.after2) ? 'VERB' : null;
    return verb || (!b.opens && RIPS.has(b.after)) ? 'VERB' : null;
  },
  read: (b) => {
    if (HAS_READ.has(b.before) || /['’](ve|d)$/.test(b.before)) return 'VBD';
    // One reader reads; one reader who "read" did it before: "Grandpa read the tide table".
    const oneReader = !b.opens && !many(b.before) && !VERB_AFTER.has(b.before) && !NOUN_AFTER.has(b.before) && !NOT_A_READER.has(b.before) && !/ly$|['’]s$/.test(b.before);
    return oneReader ? 'VBD' : null;
  },
  bow: (b, verb) => {
    if (TIED.has(b.after) || RIBBON.has(b.before) || b.after2 === 'arrow') return null;
    if (b.before === 'a' && /^(take|takes|took|taking|taken|last|final)$/.test(b.before2)) return 'VERB';
    return verb || BOATS.test(b.card) || (many(b.before) && b.after !== 'and') ? 'VERB' : null;
  },
  bows: (b, verb) => {
    if (TIED.has(b.after) || RIBBON.has(b.before)) return null;
    const someone = !!b.before && !NOUN_AFTER.has(b.before) && !many(b.before) && b.before !== 'and';
    return verb || BOATS.test(b.card) || (someone && /^(|to|low|down|under|before|with|out)$/.test(b.after)) ? 'VERB' : null;
  },
  bass: (b) => (PLAYED.has(b.after) || BASS_BY.has(b.before) || (b.before === 'the' && BASS_BY.has(b.before2)) || (MUSIC.test(b.card) && !FISHING.test(b.card)) ? 'ADJ' : null),
  lead: (b) => (METAL.has(b.after) || /^(pencil|molten|gray|grey|of|as)$/.test(b.before) ? { like: 'led' } : null),
  does: (b) => (/^(the|two|three|four|five|both|several|few|young)$/.test(b.before) && !/^(not|it|he|she|this|that)$/.test(b.after) ? { like: 'doze' } : null),
  dove: (b) => (/^(i|we|you|they|he|she|who)$/.test(b.before) || (many(b.before) && ALONG.has(b.after)) || (/^(in|into|under|off|deep|down)$/.test(b.after) && !!b.before && !NOUN_AFTER.has(b.before) && !/^(white|gray|grey|mourning|turtle|lone|single)$/.test(b.before)) ? 'VERB' : null),
  sow: (b) => (/^(the|a|our|his|her|my|their|old|mama|mother|prize|big|spotted|fat)$/.test(b.before) && !OBJECT.has(b.after) ? 'NOUN' : null),
  sows: (b) => (NOUN_AFTER.has(b.before) || COUNTED.has(b.before) ? 'NOUN' : null),
  content: (b) => (NOUN_AFTER.has(b.before) && !!b.after ? 'NOUN' : null),
  house: (b, verb) => (verb && OBJECT.has(b.after) ? 'VERB' : null),
  use: (b, verb) => (/^(good|daily|much|more|little|everyday|heavy)$/.test(b.before) || (b.before === 'to' && /^puts?$/.test(b.before2)) || (!verb && NOUN_AFTER.has(b.before)) ? 'NOUN' : null),
  // "Polish the brass" at the head of a line has a capital, and nobody from Poland in it.
  polish: (b, verb) => (verb && OBJECT.has(b.after) ? { like: 'polish' } : null),
};

export function senseOf(word: string, beside: Beside): Sense {
  const key = word.toLowerCase();
  const verb = isVerb(key, beside);
  const rule = Object.hasOwn(RULES, key) ? RULES[key] : undefined;
  if (rule) {
    const said = rule(beside, verb);
    return said !== null && typeof said === 'object' ? said : { role: said };
  }
  // "farmers produce sweet corn", but "fresh produce", "the farmers' produce" and, on a new line, "incline up the hill"
  const deed = many(beside.before) && !key.endsWith('s') && !(beside.opens && /^(up|down|at|in|on|of|for|from|to|by|with|is|was)$/.test(beside.after));
  if (verb || (THINGS.has(key) && deed)) return { role: 'VERB' };
  return { role: THINGS.has(key) || NOUN_AFTER.has(beside.before) || COUNTED.has(beside.before) ? 'NOUN' : null };
}
