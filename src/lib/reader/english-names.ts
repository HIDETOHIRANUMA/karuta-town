// Names and borrowed words the dictionaries lack, or say in a way nobody does, spelled the
// way a reading book spells them. Only what people agree on: where towns differ (Lima, Cairo,
// Beaufort, Houston Street), the town's own reading book has the last word.
// Written without accents, so "piñata" and "pinata" both find theirs.

const PLACES = {
  Acoma: 'AK-uh-muh', Asheville: 'ASH-vil', Assateague: 'ASS-uh-teeg', Atchafalaya: 'uh-chaf-uh-LY-uh', 'Baton Rouge': 'BAT-uhn ROOZH',
  Bexar: 'bair', Boerne: 'BUR-nee', Boise: 'BOY-see', Buena: 'BWAY-nuh', Champlain: 'sham-PLAYN', Chincoteague: 'SHING-kuh-teeg', "Coeur d'Alene": 'kor duh-LAYN',
  Cobh: 'kohv', Cotuit: 'kuh-TOO-it', Cucamonga: 'koo-kuh-MAHNG-guh', Derby: 'DUR-bee', 'Des Moines': 'duh MOYN', 'Des Plaines': 'dess PLAYNZ', Dungeness: 'DUHN-juh-ness', Ely: 'EE-lee', 'Fond du Lac': 'FAHN duh LAK',
  Gettysburg: 'GET-iz-burg', Gruene: 'green', Havasu: 'HAV-uh-soo', Hilo: 'HEE-loh', Houma: 'HOH-muh', Iditarod: 'eye-DIT-uh-rahd', Jemez: 'HAY-mez', Jorvik: 'YOR-vik', Kayenta: 'kay-YEN-tuh', Kyiv: 'keev',
  'Los Angeles': 'lawss AN-juh-luhss', Mackinac: 'MAK-uh-naw', 'Mauna Kea': 'MOU-nuh KAY-uh', 'Mauna Loa': 'MOU-nuh LOH-uh', Natchitoches: 'NAK-uh-tish', 'New Orleans': 'noo OR-luhnz',
  Oconomowoc: 'uh-KAH-nuh-muh-wahk', Ocracoke: 'OH-kruh-kohk', Ojai: 'OH-hye', Okefenokee: 'oh-kuh-fuh-NOH-kee', Oneonta: 'oh-nee-AHN-tuh',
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
  Abebe: 'ah-BEB-ay', Agnieszka: 'ahg-NYESH-kuh', Aidan: 'AY-duhn', Aiden: 'AY-duhn', Alejandra: 'ah-leh-HAHN-druh', Alejandro: 'ah-leh-HAHN-droh', Alfredo: 'al-FRAY-doh', Alma: 'AL-muh',
  Anika: 'uh-NEE-kuh', Anna: 'AN-uh', Anouk: 'uh-NEWK', Aoife: 'EE-fuh', Arlene: 'ar-LEEN', Arya: 'AR-yuh', Avila: 'AH-vih-luh', Beth: 'beth', Brayden: 'BRAY-duhn', Calderon: 'kahl-duh-ROHN',
  Caleb: 'KAY-luhb', Camila: 'kuh-MEE-luh', Cardenas: 'KAR-duh-nuhss', Carrillo: 'kuh-REE-yoh', Castillo: 'kas-TEE-yoh', Cesar: 'SAY-zar', Chavez: 'CHAH-vez', Colleen: 'kah-LEEN',
  Darlene: 'dar-LEEN', Dejesus: 'day-hay-SOOSS', Diallo: 'dee-AH-loh', Dolores: 'duh-LOR-iss', Elena: 'uh-LAY-nuh', Elias: 'ee-LY-uhss', Eloise: 'EL-oh-eez', Esmeralda: 'ez-muh-RAHL-duh',
  Esperanza: 'ess-puh-RAHN-zuh', Eva: 'EE-vuh', Felipe: 'fuh-LEE-pay', Flores: 'FLOR-ess', Fontenot: 'FAHN-tuh-noh', Freda: 'FREE-duh', Gallegos: 'guh-YAY-gohss', Giuseppe: 'juh-SEP-ay',
  Gonzales: 'gahn-ZAH-less', Gonzalez: 'gahn-ZAH-lez', Greta: 'GRET-uh', Guidry: 'GID-ree', Guillermo: 'gee-YAIR-moh', Haile: 'HY-lee', Haruto: 'HAH-roo-toh', Hermione: 'her-MY-uh-nee',
  Hoang: 'hwahng', Huynh: 'win', Igor: 'EE-gor', Imani: 'ih-MAH-nee', Isabelle: 'IZ-uh-bel', Isla: 'EYE-luh', Janelle: 'juh-NEL', Jared: 'JAIR-uhd', Jayla: 'JAY-luh', Jordyn: 'JOR-duhn',
  Julianne: 'joo-lee-AN', Kaitlyn: 'KAYT-lin', Karen: 'KAIR-uhn', Katelyn: 'KAYT-lin', Kathleen: 'kath-LEEN', Kaylee: 'KAY-lee', Keisha: 'KEE-shuh', Khadija: 'kah-DEE-juh', Khalil: 'kuh-LEEL',
  Kiara: 'kee-AR-uh', Kosciuszko: 'kah-shee-UHSS-koh', Lana: 'LAH-nuh', Leilani: 'lay-LAH-nee', Lena: 'LEE-nuh', Leona: 'lee-OH-nuh', Lila: 'LY-luh', Louis: 'LOO-iss', Lupe: 'LOO-pay', Maeve: 'mayv',
  Makayla: 'muh-KAY-luh', Maria: 'muh-REE-uh', Marlene: 'mar-LEEN', Marquez: 'MAR-kez', Megan: 'MEG-uhn', Mejia: 'meh-HEE-uh', Mendez: 'MEN-dez', Mercedes: 'mer-SAY-deez', Mija: 'MEE-hah',
  Mijo: 'MEE-hoh', Mila: 'MEE-luh', Moises: 'moy-SESS', Morales: 'muh-RAH-less', Mya: 'MY-uh', Myra: 'MY-ruh', Nadia: 'NAH-dee-uh', Nevaeh: 'nuh-VAY-uh', Ng: 'ing', Nguyen: 'win', Nguyens: 'winz',
  Nia: 'NEE-uh', Niamh: 'neev', Nunez: 'NOON-yez', Okafor: 'oh-KAH-for', Padilla: 'puh-DEE-yuh', Paredes: 'puh-RAY-dess', Pauline: 'paw-LEEN', Pena: 'PAYN-yuh', Priya: 'PREE-yuh', Quiroz: 'kee-ROHZ',
  Randall: 'RAN-duhl', Raul: 'rah-OOL', Reginald: 'REJ-ih-nuhld', Roberto: 'ruh-BAIR-toh', Rocha: 'ROH-chuh', Rosales: 'roh-SAH-less', Rowan: 'ROH-uhn', Roxanne: 'rahk-SAN', Rylee: 'RY-lee',
  Sadie: 'SAY-dee', Saoirse: 'SEER-shuh', Sasha: 'SAH-shuh', Sergio: 'SAIR-hee-oh', Siobhan: 'shih-VAWN', Skylar: 'SKY-ler', Solis: 'soh-LEESS', Suarez: 'SWAHR-ez', Thibodeaux: 'TIB-uh-doh',
  Tiana: 'tee-AH-nuh', Torres: 'TOR-ess', Trejo: 'TRAY-hoh', Trevino: 'truh-VEEN-yoh', Trina: 'TREE-nuh', Uma: 'OO-muh', Valenzuela: 'vah-len-ZWAY-luh', Vasquez: 'VASS-kez', Velez: 'VAY-lez',
  Villanueva: 'vee-yah-NWAY-vuh', Villarreal: 'vee-yah-ray-AHL', Ximena: 'hee-MAY-nuh', Xiong: 'shawng', Xiongs: 'shawngz', Xu: 'shoo', Yesenia: 'yuh-SEN-ee-uh', Yuki: 'YOO-kee', Yusuf: 'YOO-suhf',
  Zainab: 'ZAY-nab', Zuniga: 'ZOON-yih-guh',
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
  saguaro: 'suh-WAHR-oh', saguaros: 'suh-WAHR-ohz', senora: 'sayn-YOR-uh', spanakopita: 'span-uh-KOH-puh-tuh', tofu: 'TOH-foo', tours: 'toorz', 'wi-fi': 'WY-fye', yiayia: 'YAH-yah',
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
