// Outlines for circuits that have no traced outline in data/tracks/svg or data/tracks/real.json, and segment recipes for ovals.
// Points are x right, y down. Streets and runways follow open map data. Long gone courses follow published descriptions.
export const ROAD_POINTS = {
  'ov-chicago': [[197,858],[197,950],[197,1034],[202,1039],[282,1039],[287,1044],[287,1165],[280,1192],[238,1252],[232,1257],[193,1257],[188,1252],[188,1150],[188,1054],[183,1049],[97,1049],[92,1044],[92,1000],[96,985],[112,968],[117,948],[112,928],[96,912],[92,897],[92,858],[97,853],[192,853]],
  'ov-san-diego': [[3400,1310],[3780,1490],[3830,1540],[3900,1500],[3950,1240],[3900,1200],[3540,1060],[3400,960],[3350,880],[3360,760],[3440,440],[3440,330],[3300,140],[3080,30],[2700,-40],[2360,-40],[2315,10],[2345,215],[2290,250],[2190,265],[2130,300],[1910,350],[1885,410],[1730,455],[1725,490],[1810,800],[2000,855],[2025,900],[2230,1010],[2300,1040],[2350,1060],[2385,1120],[2480,1220],[2610,1250],[2940,1115],[3050,1130],[3200,1210]],
  'ov-montgomery-airfield': [[410,430],[200,930],[10,1385],[30,1420],[110,1455],[150,1530],[190,1540],[600,1360],[1000,1180],[1005,1140],[970,1095],[930,1090],[850,1120],[680,960],[490,790],[415,735],[420,690],[505,480],[490,455],[430,430]],
  'ov-bridgehampton': [[10,40],[40,30],[84,16],[91,19],[90,27],[80,36],[80,44],[88,52],[88,60],[80,65],[68,60],[60,63],[58,72],[50,78],[42,73],[40,62],[33,57],[24,62],[16,60],[14,52],[8,46]],
  'ov-augusta': [[14,70],[22,84],[34,86],[41,78],[42,66],[50,60],[58,66],[66,74],[80,76],[92,68],[94,56],[86,48],[74,48],[68,42],[70,32],[64,22],[52,16],[42,20],[38,30],[30,32],[22,38],[16,52]],
  'kt-las-vegas': [[10,74],[84,76],[92,68],[86,60],[72,58],[68,51],[74,45],[88,42],[94,34],[88,24],[76,22],[66,28],[62,38],[54,42],[48,36],[46,26],[38,20],[24,20],[14,26],[14,36],[24,42],[34,46],[34,54],[26,58],[12,60],[6,67]]
};
// Drawn as straight pieces between points (city streets, runways, base roads) instead of a flowing curve.
export const STRAIGHT = new Set(['ov-chicago', 'ov-san-diego', 'ov-montgomery-airfield']);
// Courses that run anticlockwise. Ovals always do.
export const ANTI = new Set(['ov-san-diego', 'ov-augusta', 'ov-charlotte-road-course', 'ov-daytona-beach-road-course']);
// The only places where the real road crosses itself, each on a bridge.
export const BRIDGES = new Set(['gp-suzuka-1', 'gp-suzuka-2', 'gp-monza-2', 'kt-brandon-1']);
// Start line where it is not on the longest straight: [across, down] as shares of the longer side of the outline.
const all = (id, from, to, at) => Object.fromEntries(Array.from({ length: to - from + 1 }, (_, i) => [`${id}-${from + i}`, at]));
export const STARTS = { ...all('gp-indianapolis', 1, 1, [0, .6]), 'gp-stavelot-1': [.377, .158], ...all('gp-stavelot', 2, 4, [.17, .1]), 'gp-reims-2': [.69, .51],
  ...all('gp-northamptonshire', 1, 7, [.44, .02]), 'gp-northamptonshire-8': [.07, .68], ...all('gp-monza', 3, 7, [.02, .6]), 'gp-riverside-1': [.62, .53], 'gp-nurburg-1': [.29, .87],
  ...all('gp-watkins-glen', 1, 3, [.02, .27]), ...all('gp-hockenheim', 1, 3, [.05, .52]), 'gp-le-castellet-1': [.5, .29], 'gp-le-castellet-2': [.27, .27], 'gp-le-castellet-3': [.46, .33],
  'gp-sao-paulo-1': [.02, .6], 'gp-sao-paulo-2': [.01, .63], ...all('gp-montreal', 3, 6, [.27, .79]), ...all('gp-imola', 1, 3, [.6, .06]), 'gp-jerez-de-la-frontera-1': [.58, .87],
  'gp-shanghai-1': [.22, .52], ...all('gp-monte-carlo', 2, 6, [.01, .73]), ...all('gp-suzuka', 1, 2, [.89, .35]), 'gp-spielberg-3': [.47, .955], 'gp-hockenheim-4': [.06, .44], 'gp-austin-1': [.25, .89], 'gp-adelaide-1': [.82, .78], 'ov-braselton': [.35, .09], 'ov-sonoma': [.9, .74], 'ov-sonoma/long': [.9, .75], 'ov-daytona-beach-road-course': [.12, .27], 'en-le-mans': [.03, .38], 'ov-charlotte-road-course': [.04, .4], 'ov-chicago': [.26, .15], 'ov-san-diego': [.76, .58] };
// Same place, already drawn as a formula circuit.
export const SHARED = {
  'ov-watkins-glen': 'gp-watkins-glen-1', 'ov-austin': 'gp-austin-1', 'ov-montreal': 'gp-montreal-6',
  'ov-mexico-city': 'gp-mexico-city-3', 'ov-bowmanville': 'gp-bowmanville-1', 'ov-riverside': 'gp-riverside-1',
  'ov-indianapolis-road-course': 'gp-indianapolis-2'
};
// Ovals: [straight share, turn angle] pairs, driven anticlockwise. bank = degrees in the corners. arc = share of the lap spent turning.
const O = (segs, bank, arc) => ({ segs, bank, arc });
export const OVALS = {
  'short oval': O([[1,180],[1,180]], 12, .5), 'dirt oval': O([[1,180],[1,180]], 10, .55),
  'high-banked dirt oval': O([[1,180],[1,180]], 24, .55), 'high-banked short oval': O([[1,180],[1,180]], 26, .54),
  'flat quarter mile': O([[1,180],[1,180]], 4, .6), 'dirt mile': O([[1,180],[1,180]], 5, .46),
  'one-mile oval': O([[1,173],[.5,14],[.5,173]], 9, .44), 'flat mile': O([[1,180],[1,180]], 7, .4),
  'high-banked mile': O([[1,180],[1,180]], 24, .5), 'dogleg mile': O([[1,170],[.55,40],[.5,150]], 10, .46),
  'intermediate oval': O([[1.05,171],[.52,18],[.52,171]], 18, .46), 'quad-oval': O([[1.05,166],[.34,14],[.36,14],[.34,166]], 24, .45),
  'two-mile oval': O([[1.05,168],[.52,24],[.52,168]], 16, .44), 'superspeedway': O([[1.1,163],[.56,34],[.56,163]], 31, .4),
  'egg-shaped oval': O([[1,172,.42],[1.02,188,.58]], 22, .5), 'rectangular superspeedway': O([[1.3,90],[.26,90],[1.3,90],[.26,90]], 9, .36),
  'triangle superspeedway': O([[1.25,128],[1,104],[.72,128]], 9, .3), 'paperclip oval': O([[1,180],[1,180]], 12, .3),
  'short D-oval': O([[1,162],[.5,36],[.5,162]], 14, .5), 'short tri-oval': O([[1,166],[.5,28],[.5,166]], 12, .48)
};
