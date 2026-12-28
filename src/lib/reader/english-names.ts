// Names and borrowed words the dictionaries lack, or say in a way nobody does, spelled the
// way a reading book spells them. Only what people agree on: where towns differ (Lima, Cairo,
// Beaufort, Houston Street), the town's own reading book has the last word.
// Written without accents, so "piñata" and "pinata" both find theirs.

const PLACES = {
  Acoma: 'AK-uh-muh', Asheville: 'ASH-vil', Assateague: 'ASS-uh-teeg', Atchafalaya: 'uh-chaf-uh-LY-uh', 'Baton Rouge': 'BAT-uhn ROOZH',
  Bexar: 'bair', Boerne: 'BUR-nee', Boise: 'BOY-see', Buena: 'BWAY-nuh', Champlain: 'sham-PLAYN', Chincoteague: 'SHING-kuh-teeg', "Coeur d'Alene": 'kor duh-LAYN',
  Cobh: 'kohv', Cotuit: 'kuh-TOO-it', Cucamonga: 'koo-kuh-MAHNG-guh', Derby: 'DUR-bee', 'Des Moines': 'duh MOYN', 'Des Plaines': 'dess PLAYNZ', Dungeness: 'DUHN-juh-ness', Ely: 'EE-lee', 'Fond du Lac': 'FAHN duh LAK',
  Gettysburg: 'GET-iz-burg', Gruene: 'green', Havasu: 'HAV-uh-soo', Hilo: 'HEE-loh', Houma: 'HOH-muh', Iditarod: 'eye-DIT-uh-rahd', Jemez: 'HAY-mez', Jorvik: 'YOR-vik', Kayenta: 'kay-YEN-tuh',
  'Los Angeles': 'lawss AN-juh-luhss', Mackinac: 'MAK-uh-naw', 'Mauna Kea': 'MOU-nuh KAY-uh', 'Mauna Loa': 'MOU-nuh LOH-uh', Natchitoches: 'NAK-uh-tish', 'New Orleans': 'noo OR-luhnz',
  Oconomowoc: 'uh-KAH-nuh-muh-wahk', Ocracoke: 'OH-kruh-kohk', Ojai: 'OH-hy', Okefenokee: 'oh-kuh-fuh-NOH-kee', Oneonta: 'oh-nee-AHN-tuh',
  Ouachita: 'WASH-uh-taw', Ouray: 'yoo-RAY', 'Paso Robles': 'PASS-oh ROH-buhlz', 'Point Reyes': 'poynt RAYZ', Pontchartrain: 'PAHN-chuh-trayn',
  'Prairie du Chien': 'PRAIR-ee duh SHEEN', Puyallup: 'pyoo-AL-uhp', Quechee: 'KWEE-chee', Rainier: 'ruh-NEER', 'Reading Railroad': 'RED-ing RAYL-rohd', 'Reading Terminal': 'RED-ing TUR-muh-nuhl', Rehoboth: 'ruh-HOH-buhth',
  Rideau: 'ree-DOH', Rotorua: 'roh-tuh-ROO-uh', 'San Luis': 'san LOO-iss',
  'Sault Ste. Marie': 'SOO saynt muh-REE', Schuylkill: 'SKOO-kil', Scituate: 'SICH-oo-it', Sequim: 'skwim', Siskiyou: 'SIS-kuh-yoo',
  Snohomish: 'snoh-HOH-mish', Tahlequah: 'TAL-uh-kwah', Taos: 'TOWSS', Tchoupitoulas: 'chahp-uh-TOO-luhss', 'Terre Haute': 'TAIR-uh HOHT',
  Thermopolis: 'thuhr-MAH-puh-liss', Tillamook: 'TIL-uh-muuk', Tooele: 'too-WIL-uh', Tulalip: 'tuh-LAY-lip', Tybee: 'TY-bee', Ukiah: 'yoo-KY-uh', Umpqua: 'UHMP-kwah',
  Wagga: 'WOG-uh',
  Waxahachie: 'wawk-suh-HACH-ee', Wayzata: 'wy-ZET-uh', 'Wilkes-Barre': 'wilks-BAIR-ee', Yakima: 'YAK-ih-maw', Ypsi: 'IP-see', Yreka: 'wy-REE-kuh', Zumbrota: 'zuhm-BROH-tuh',
};

const PEOPLE = {
  Abebe: 'ah-BEB-ay', Agnieszka: 'ahg-NYESH-kuh', Anouk: 'uh-NEWK', Aoife: 'EE-fuh', Castillo: 'kas-TEE-yoh', Diallo: 'dee-AH-loh',
  Dolores: 'duh-LOR-iss', Elias: 'ee-LY-uhss', Eloise: 'EL-oh-eez', Fontenot: 'FAHN-tuh-noh', Giuseppe: 'juh-SEP-ay', Guidry: 'GID-ree',
  Guillermo: 'gee-YAIR-moh', Haile: 'HY-lee', Haruto: 'HAH-roo-toh', Hermione: 'her-MY-uh-nee', Huynh: 'win', Isla: 'EYE-luh',
  Kosciuszko: 'kah-shee-UHSS-koh', Leilani: 'lay-LAH-nee', Louis: 'LOO-iss', Lupe: 'LOO-pay', Maeve: 'mayv', Mija: 'MEE-hah', Mijo: 'MEE-hoh',
  Morales: 'muh-RAH-less', Ng: 'ing', Nguyen: 'win', Nguyens: 'winz', Niamh: 'neev', Okafor: 'oh-KAH-for', Saoirse: 'SEER-shuh', Sasha: 'SAH-shuh', Siobhan: 'shih-VAWN',
  Thibodeaux: 'TIB-uh-doh', Torres: 'TOR-ess', Vasquez: 'VASS-kez', Ximena: 'hee-MAY-nuh', Xiong: 'shawng', Xiongs: 'shawngz', Xu: 'shoo',
};

const WORDS = {
  acai: 'ah-sah-EE', ama: 'AH-mah', 'banh mi': 'bahn mee', busia: 'BOO-shuh', calle: 'KAH-yay', 'Cinco de Mayo': 'SING-koh duh MY-oh',
  concha: 'KOHN-chuh', conchas: 'KOHN-chuhz', creme: 'krem', 'Dia de los Muertos': 'DEE-uh day lohss MWAIR-tohss', dziadek: 'JAH-dek',
  elote: 'ay-LOH-tay', elotes: 'ay-LOH-tayz', etouffee: 'ay-too-FAY', 'Feliz Navidad': 'fay-LEESS nah-vee-DAHD', fiancee: 'fee-ahn-SAY',
  ganoush: 'guh-NOOSH', gyro: 'YEER-oh', gyros: 'YEER-ohz', idli: 'ID-lee', jalapeno: 'hah-luh-PAYN-yoh', jalapenos: 'hah-luh-PAYN-yohz',
  karuta: 'KAH-roo-tah', kolache: 'kuh-LAH-chee', kolaches: 'kuh-LAH-cheez', lefse: 'LEF-suh', 'lima bean': 'LY-muh BEEN',
  'lima beans': 'LY-muh BEENZ', lumpia: 'LOOM-pee-uh', manana: 'muhn-YAH-nuh', 'Mardi Gras': 'MAR-dee GRAH', mochi: 'MOH-chee', Ms: 'miz', 'Ms.': 'miz', nino: 'NEEN-yoh', outdoor: 'OWT-dor',
  ocho: 'OH-choh', ofrenda: 'oh-FREN-duh', paczki: 'POONCH-kee', paleta: 'puh-LET-uh', paletas: 'puh-LET-uhz', paneer: 'puh-NEER',
  'papel picado': 'pah-PEL pee-KAH-doh', pappou: 'pah-POO', pierogies: 'puh-ROH-geez', pileated: 'PY-lee-ay-tid', pina: 'PEEN-yuh',
  pinata: 'pin-YAH-tuh', pinatas: 'pin-YAH-tuhz', 'poke bowl': 'POH-kay BOHL', 'poke bowls': 'POH-kay BOHLZ', pozole: 'puh-ZOH-lay',
  pupusa: 'poo-POO-suh', pupusas: 'poo-POO-suhz', quinceanera: 'keen-say-uhn-YAIR-uh', "rock 'n' roll": 'rahk uhn ROHL', senor: 'sayn-YOR',
  saguaro: 'suh-WAHR-oh', saguaros: 'suh-WAHR-ohz', senora: 'sayn-YOR-uh', spanakopita: 'span-uh-KOH-puh-tuh', tofu: 'TOH-foo', tours: 'toorz', 'wi-fi': 'WY-fy', yiayia: 'YAH-yah',
};

/** Short forms with a way of their own, and what a town's computer club writes on its cards. */
const SHORT_FORMS = {
  CUNY: 'KYOO-nee', MARTA: 'MAR-tuh', NOAA: 'NOH-uh', PhD: 'pee aych DEE', PhDs: 'pee aych DEEZ', 'Ph.D.': 'pee aych DEE', SUNY: 'SOO-nee',
  CloudFront: 'KLOWD-fruhnt', CloudWatch: 'KLOWD-wahch', DynamoDB: 'DY-nuh-moh dee BEE', GitLab: 'GIT-lab', JSON: 'JAY-suhn', 'Next.js': 'nekst jay ESS', Postgres: 'POHST-gress', TikTok: 'TIK-tahk', TypeScript: 'TYP-skript',
};

const entries = (list: Record<string, string>) => Object.entries(list).map(([surface, reading]) => ({ surface, reading }));

export const KNOWN_NAMES = entries({ ...PLACES, ...PEOPLE, ...WORDS, ...SHORT_FORMS });
/** Without their accents these are other words. */
export const KNOWN_WITH_ACCENTS = entries({ Jesús: 'hay-SOOSS', résumé: 'REZ-uh-may' });
