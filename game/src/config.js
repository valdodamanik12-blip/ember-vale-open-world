// Ember Vale — world constants, landmarks and the Lantern Road route.
export const WORLD = { half: 1250, waterY: 1.6, roadWidth: 15 };

export const LANDMARKS = [
  { id: 'haven', name: 'Havenbrook Village', x: -820, z: 760, kind: 'village', color: '#e8a04c',
    blurb: 'Where every courier starts: soup, maps and a very opinionated cat.' },
  { id: 'market', name: 'Copperleaf Market', x: -360, z: 300, kind: 'market', color: '#d96f4e',
    blurb: 'Stalls under copper leaves. The road east begins between the spice carts.' },
  { id: 'windmill', name: 'Saffron Windmill', x: 60, z: -40, kind: 'windmill', color: '#e5c15a',
    blurb: 'Its sails turn even on windless days. Nobody asks why anymore.' },
  { id: 'shrine', name: 'Shrine of the Ninth Bell', x: 430, z: -430, kind: 'shrine', color: '#9b7ede',
    blurb: 'Ring the bell and the valley answers with birdsong, every time.' },
  { id: 'harbor', name: 'Lantern Harbor', x: 830, z: -180, kind: 'harbor', color: '#4ea8d9',
    blurb: 'Fishing boats, gulls, and the last ferry before the mist.' },
  { id: 'tower', name: 'The Ember Tower', x: 760, z: 620, kind: 'tower', color: '#e4572e',
    blurb: 'The great lantern is lit at dusk so the whole vale can find its way home.' },
  { id: 'observatory', name: 'Starfall Observatory', x: -240, z: -820, kind: 'observatory', color: '#5a7ede',
    blurb: 'Astronomers chart the ember rain from this quiet hill.' },
];

// The Lantern Road: one long route a courier can follow across the whole vale.
export const ROUTE = [
  [-820, 760], [-640, 620], [-500, 470], [-360, 300], [-210, 150], [-60, 60],
  [60, -40], [210, -210], [330, -330], [430, -430], [590, -360], [720, -260],
  [830, -180], [880, 60], [830, 340], [760, 620],
];
export const BRANCH = [[60, -40], [-40, -330], [-150, -590], [-240, -820]];

// The river the road must bridge twice.
export const RIVER = [
  [-1250, -980], [-820, -760], [-520, -560], [-260, -380], [40, -300],
  [330, -330], [620, -430], [900, -560], [1250, -760],
];

export const DELIVERIES = [
  { to: 'market', parcel: 'a crate of moon-peaches', from: 'Havenbrook', reward: '12 ember shards of thanks' },
  { to: 'windmill', parcel: 'a sack of saffron flour', from: 'Copperleaf Market', reward: 'fresh bread for the road' },
  { to: 'shrine', parcel: 'a bundle of ninth-bell candles', from: 'Saffron Windmill', reward: 'a blessing of swift feet' },
  { to: 'harbor', parcel: 'a sealed tide-chart', from: 'the Shrine', reward: 'the ferryman’s respect' },
  { to: 'tower', parcel: 'the Great Lantern’s new heart-flame', from: 'Lantern Harbor', reward: 'the vale lit at dusk' },
];

export const SHARD_SPOTS = [
  [-640, 620], [-500, 470], [-210, 150], [210, -210], [590, -360], [880, 60],
  [-40, -330], [-150, -590], [120, 420], [-700, -120], [520, 180], [-60, 900],
];

export const GAME_TITLE = 'Ember Vale — Courier of the Lantern Road';
export const KEYS_HELP = [
  ['W A S D', 'move / drive'], ['Mouse drag', 'orbit camera'], ['Wheel', 'zoom'],
  ['Shift', 'sprint'], ['Space', 'jump / handbrake'], ['E', 'talk, deliver, enter buggy'],
  ['H', 'buggy horn'], ['M', 'full map'], ['N', 'sound on/off'], ['P', 'pause'], ['R', 'restart run'],
];
