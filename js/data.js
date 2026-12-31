// Guns, parts, BBs, throwables and bot levels. Change numbers here.
// Every gun and brand is made up. The mechanics follow real airsoft: gearboxes, springs, hop-up, BB weight and field FPS limits.

// Which parts fit: aeg = electric, gas = gas blowback, spring = bolt and pump action
const CATS = [
  { k: 'gun', n: 'Guns' },
  { k: 'motor', n: 'Motors', fit: ['aeg'], tip: 'Torque makes the trigger quick. Speed makes it fire faster.' },
  { k: 'gears', n: 'Gears', fit: ['aeg'], tip: 'Lower ratios spin faster but struggle with a stiff spring.' },
  { k: 'spring', n: 'Springs', fit: ['aeg', 'spring'], tip: 'Stiffer springs shoot harder and slow the gearbox. Every field has an FPS limit.' },
  { k: 'cyl', n: 'Cylinder sets', fit: ['spring'], tip: 'A better seal and an easier pull.' },
  { k: 'gas', n: 'Gas and valves', fit: ['gas'], tip: 'Hotter gas shoots harder and cycles faster.' },
  { k: 'barrel', n: 'Inner barrels', tip: 'A tighter bore wastes less air and groups better.' },
  { k: 'hop', n: 'Hop-ups', tip: 'Backspin gives a BB its range, and lifts heavier BBs.' },
  { k: 'batt', n: 'Batteries', fit: ['aeg'], tip: 'More volts, faster everything.' },
  { k: 'fet', n: 'Trigger units', fit: ['aeg'], tip: 'Sharper trigger, and new firing modes.' },
  { k: 'mag', n: 'Mags', tip: 'High-caps hold more but rattle, so others hear you.' },
  { k: 'stock', n: 'Stocks', not: ['pistol'], tip: 'Steady it, or strip it down to move faster.' },
  { k: 'rail', n: 'Handrails', not: ['pistol'], tip: 'Lighter rails move faster. Stiffer ones aim better.' },
  { k: 'grip', n: 'Foregrips', not: ['pistol'], tip: 'Less shake on the move.' },
  { k: 'sight', n: 'Sights', tip: 'Magnified sights let you see farther when you aim.' },
  { k: 'muzzle', n: 'Muzzles', tip: 'Suppressors keep you off other players\' maps.' },
  { k: 'light', n: 'Flashlights', tip: 'See in the dark, and dazzle people up close.' },
  { k: 'laser', n: 'Laser pointers', tip: 'Tighter shots without aiming.' },
  { k: 'gl', n: 'Grenade launchers', not: ['pistol'], tip: 'Goes under the barrel. Fires 40mm shells, sold with throwables.' },
  { k: 'bb', n: 'BBs' },
  { k: 'item', n: 'Throwables' },
];
const SLOTS = CATS.map((c) => c.k).filter((k) => !['gun', 'bb', 'item'].includes(k)), CAT = Object.fromEntries(CATS.map((c) => [c.k, c]));

// Numbers multiply the gun's own. resp is the wait after you pull the trigger, so lower is better. torq carries stiff springs.
const P = (n, price, d, x = {}) => ({ n, price, d, ...x });
const PARTS = {
  motor: [P('Stock motor', 0, 'Ferrite magnets. It turns.'), P('Bulldog torque motor', 90, '30 turns, ferrite. Snappy trigger, lifts stiff springs.', { resp: .72, rof: .96, torq: 1.25 }), P('Hornet speed motor', 110, '16 turns. Fast, with a lazy trigger.', { rof: 1.24, resp: 1.04, torq: .9 }), P('Ironside neodymium', 220, '22 turns with strong magnets. Good at everything.', { rof: 1.14, resp: .7, torq: 1.2 }), P('Redline neo speed', 320, '14 turns, neodymium.', { rof: 1.36, resp: .82, torq: 1.05 }), P('Zenith brushless', 640, 'No brushes to wear. Instant and very fast.', { rof: 1.4, resp: .5, torq: 1.4 })],
  gears: [P('18:1 stock gears', 0, 'Cast metal, standard ratio.'), P('18:1 steel CNC', 80, 'Smoother all round.', { rof: 1.05, resp: .95 }), P('22:1 torque set', 120, 'For springs that would stall anything else.', { rof: .88, resp: .82, torq: 1.5 }), P('16:1 helical', 190, 'Angled teeth, a quieter whine.', { rof: 1.12, resp: .95, quiet: .85 }), P('13:1 high speed', 280, 'Speedsofter favourite.', { rof: 1.32, torq: .82 }), P('12:1 short stroke', 460, 'Teeth cut away for a silly rate of fire.', { rof: 1.5, torq: .74, fps: .95 })],
  spring: [P('Stock spring', 0, 'About what the box says.'), P('M90 soft', 35, 'Indoor friendly and quick to cycle.', { fps: .92, load: .9 }), P('M110', 60, 'A healthy step up.', { fps: 1.08, load: 1.12 }), P('M120', 95, 'Outdoor power.', { fps: 1.15, load: 1.25 }), P('M130', 140, 'Needs a torque motor or gears.', { fps: 1.22, load: 1.4 }), P('M150', 210, 'For snipers and their thumbs.', { fps: 1.34, load: 1.65 })],
  cyl: [P('Stock cylinder', 0, 'Rubber seal, plain finish.'), P('Teflon cylinder', 120, 'Slides easier, so you cycle faster.', { rof: 1.18 }), P('90-degree trigger set', 230, 'Steel sears hold a stiff spring and break clean.', { rof: 1.15, acc: .92, torq: 1.4 }), P('Full CNC steel set', 480, 'Perfect seal, shot after shot.', { rof: 1.35, acc: .85, fps: 1.04, torq: 1.7 })],
  gas: [P('Green gas', 0, 'The usual.'), P('High-flow valves', 70, 'More gas per shot.', { fps: 1.06, rof: 1.06 }), P('Red gas', 130, 'Higher pressure. Kicks more.', { fps: 1.13, rof: 1.12, acc: 1.05 }), P('CO2 conversion', 260, 'Hard, steady and snappy.', { fps: 1.18, rof: 1.18, resp: .85 }), P('HPA tap', 520, 'Airline from a tank. Same shot every time.', { fps: 1.15, rof: 1.35, acc: .85, resp: .6 })],
  barrel: [P('6.08 brass', 0, 'Loose stock bore.'), P('6.05 brass', 55, 'A little tighter.', { acc: .92, fps: 1.01 }), P('6.03 brass tightbore', 110, 'The classic first upgrade.', { acc: .84, fps: 1.03 }), P('6.03 stainless', 210, 'Stiff steel, mirror finish.', { acc: .74, fps: 1.03 }), P('6.01 steel precision', 380, 'Very tight. Loves clean BBs.', { acc: .65, fps: 1.05 }), P('6.13 wide-bore titanium', 520, 'BBs ride on a cushion of air.', { acc: .6, fps: .99, range: 1.06 })],
  hop: [P('Stock bucking', 0, 'Lifts up to 0.25g well.', { lift: .25 }), P('Soft 50-degree bucking', 40, 'Better grip on light BBs.', { range: 1.07, acc: .96, lift: .28 }), P('Rotary hop unit', 95, 'Fine clicks that hold their setting.', { range: 1.08, acc: .9, lift: .3 }), P('Flat hop', 180, 'Longer contact, more spin.', { range: 1.18, acc: .88, lift: .32 }), P('R-hop patch', 300, 'Fitted and sanded by hand.', { range: 1.27, acc: .84, lift: .36 }), P('Tournament hop chamber', 460, 'CNC metal chamber with an R-hop inside.', { range: 1.32, acc: .78, lift: .43 })],
  batt: [P('8.4V NiMH', 0, 'Heavy, honest, slow.'), P('9.6V NiMH', 40, 'More of the same.', { rof: 1.07, resp: .94 }), P('7.4V LiPo', 85, 'Light and punchy.', { rof: 1.1, resp: .84, move: 1.01 }), P('11.1V LiPo', 170, 'Everything happens sooner.', { rof: 1.26, resp: .7 }), P('11.1V high-discharge', 290, 'All the current a motor can eat.', { rof: 1.33, resp: .6 })],
  fet: [P('Copper contacts', 0, 'Sparks a bit.'), P('Basic MOSFET', 75, 'Protects the trigger and quickens it.', { resp: .8 }), P('Active brake MOSFET', 160, 'Stops the gears dead between shots.', { resp: .66, acc: .97 }), P('Burst trigger unit', 280, 'Adds a 3-round burst mode.', { resp: .6, burst: 1 }), P('Optical trigger unit', 480, 'Light beams, hair trigger, burst mode.', { resp: .4, burst: 1, rof: 1.05 })],
  mag: [P('Standard mag', 0, 'What came in the box.'), P('Speed-pull mags', 45, 'Loops on the base. Faster reloads.', { rel: .75 }), P('Mid-caps', 90, 'More BBs and no rattle.', { mag: 1.6 }), P('High-cap', 130, 'Wind it up. Rattles as you run.', { mag: 2.6, noise: 1.35, rel: 1.05 }), P('Electric drum', 380, 'A silly number of BBs. Heavy.', { mag: 5, noise: 1.5, rel: 1.6, move: .93 })],
  stock: [P('Factory stock', 0, 'Fits fine.'), P('Wire stock', 60, 'Barely there.', { move: 1.04, acc: 1.05 }), P('Crane stock', 110, 'Room for a big battery.', { acc: .94 }), P('Precision stock', 240, 'Adjustable cheek and butt pad.', { acc: .86, move: .98 }), P('No stock', 30, 'Speedsofters swear by it.', { move: 1.08, acc: 1.18 })],
  rail: [P('Polymer handguard', 0, 'Light and plain.'), P('Quad rail', 80, 'Rails on every side. Solid.', { acc: .95, move: .99 }), P('Slotted slim rail', 150, 'Cool, thin and light.', { move: 1.02, acc: .96 }), P('Skeleton rail', 260, 'More holes than metal.', { move: 1.05 }), P('Carbon free-float', 390, 'Never touches the barrel.', { move: 1.03, acc: .88 })],
  grip: [P('No grip', 0, 'Just the handrail.'), P('Stubby grip', 45, 'Quick on corners.', { shake: .82, move: 1.01 }), P('Vertical grip', 60, 'Pull it in tight.', { shake: .74 }), P('Angled grip', 90, 'Faster to aim.', { shake: .8, ads: 1.12 }), P('Bipod grip', 160, 'Very steady when crouched.', { shake: .84, bipod: 1 })],
  sight: [P('Iron sights', 0, 'Always there.', { zoom: 1.15 }), P('Red dot', 60, 'Clear and quick.', { adsAcc: .85, zoom: 1.2 }), P('Holo sight', 140, 'Big window.', { adsAcc: .78, zoom: 1.25, ads: 1.05 }), P('3x prism', 230, 'Reach out a bit.', { adsAcc: .68, zoom: 1.6 }), P('1-6x variable', 390, 'Good at every distance.', { adsAcc: .6, zoom: 1.9 }), P('Sniper scope', 440, 'For the far end of the field.', { adsAcc: .5, zoom: 2.3, ads: .85 })],
  muzzle: [P('Orange tip', 0, 'Says airsoft.'), P('Steel flash hider', 25, 'Looks the part. Still orange at the end.', { acc: .98 }), P('Foam suppressor', 130, 'Shots stay off the map past 14 m.', { noise: .5 }), P('Long suppressor', 260, 'Nearly silent.', { noise: .28, move: .99 }), P('Amplifier', 90, 'So loud that bots close by flinch.', { noise: 1.6, scare: 1 }), P('Tracer unit', 210, 'Lights up tracer BBs and muffles the shot.', { noise: .7, tracer: 1 })],
  light: [P('No light', 0, 'Your eyes adjust.'), P('200 lumen light', 50, 'Finds the light switch.', { lum: .6, reach: 14 }), P('600 lumen light', 130, 'Fills a room.', { lum: 1, reach: 20 }), P('1200 lumen strobe', 290, 'Dazzles bots twice as long.', { lum: 1.6, reach: 26, daze: 1 })],
  laser: [P('No laser', 0, 'Clean.'), P('Red laser', 60, 'A dot where you point.', { hip: .82, beam: '#ff2a1c' }), P('Green laser', 140, 'Easier to see in daylight.', { hip: .72, beam: '#3cff50' }), P('Blue laser', 260, 'Steady mount, cold beam.', { hip: .62, beam: '#5a8cff' })],
  gl: [P('No launcher', 0, 'Room for a grip.'), P('Pump launcher', 340, 'Slides forward to load. Uses 40mm shells.', { gl: 1, glrel: 2.6, move: .97 }), P('Side-swing launcher', 560, 'Swings open for faster loading.', { gl: 1, glrel: 1.7, move: .98 })],
};
const BBS = [
  { k: 'b20', n: '0.20g basic', g: .20, price: 0, d: 'Free, and endless. Fast, light, drifts in the wind.', acc: 1.12, col: '#f4f4ee' },
  { k: 'b25', n: '0.25g polished', g: .25, price: 25, qty: 600, d: 'The outdoor standard.', acc: .94, col: '#ffffff' },
  { k: 'b25t', n: '0.25g green tracer', g: .25, price: 45, qty: 600, d: 'Glows with a tracer unit on the muzzle.', acc: .96, col: '#9dff8a', glow: 1 },
  { k: 'b28', n: '0.28g match', g: .28, price: 45, qty: 600, d: 'Seamless, triple polished.', acc: .84, col: '#e9efff' },
  { k: 'b30', n: '0.30g bio match', g: .30, price: 55, qty: 500, d: 'Breaks down in soil. Flies straight.', acc: .79, col: '#dfe8c8' },
  { k: 'b32', n: '0.32g heavy', g: .32, price: 65, qty: 400, d: 'Holds its line. Wants a good hop-up.', acc: .74, col: '#c9ccd4' },
  { k: 'b36', n: '0.36g marksman', g: .36, price: 75, qty: 250, d: 'For tuned DMRs and bolt guns.', acc: .66, col: '#8f959f' },
  { k: 'b43', n: '0.43g sniper', g: .43, price: 90, qty: 150, d: 'Slow, heavy, dead straight.', acc: .58, col: '#5d626c' },
];
const ITEMS = [
  { k: 'impact', n: 'Impact grenade', price: 30, d: 'Bursts into BBs on the first thing it hits.', fx: [['40 BBs, 6 m around', 1], ['Goes off on impact', 0]] },
  { k: 'timed', n: 'Timed BB grenade', price: 22, d: 'Three seconds, then BBs everywhere. Bounces round corners.', fx: [['40 BBs, 6 m around', 1], ['3 s fuse', 0]] },
  { k: 'spin', n: 'Spinning gas grenade', price: 45, d: 'Skitters along the floor, spraying as it goes.', fx: [['About 140 BBs over 3 s, 6 m around', 1]] },
  { k: 'smoke', n: 'Smoke grenade', price: 18, d: 'Fourteen seconds of cover. Bots lose you.', fx: [['Blocks sight for 14 s, 6 m wide', 1]] },
  { k: 'bang', n: 'Thunder bang', price: 26, d: 'Flash and noise. Blinds anyone looking.', fx: [['Blinds within 15 m, about 2.5 s', 1], ['Affects you too', -1]] },
  { k: 'mine', n: 'Tripwire BB mine', price: 40, d: 'Set it down and walk away.', fx: [['34 BBs, 6 m around', 1], ['Trips within 1.7 m', 0]] },
  { k: 'shell', n: '40mm BB shell', price: 28, d: 'One big shower. Needs a launcher.', fx: [['46 BBs, 7 m around', 1], ['Lands up to 26 m away', 1]] },
  { k: 'shellS', n: '40mm smoke shell', price: 24, d: 'Smoke, delivered far away. Needs a launcher.', fx: [['Blocks sight for 11 s, 6 m wide', 1], ['Lands up to 26 m away', 1]] },
  { k: 'medic', n: 'Medic bandage', price: 60, d: 'When hit, get back up where you stand.', fx: [['Back in at once, no wait', 1]] },
];
const ITEM = Object.fromEntries(ITEMS.map((x) => [x.k, x])), CARRY = 4;

const CLASS = {
  rifle: { n: 'Rifle', cap: 'mid' }, smg: { n: 'SMG', cap: 'low' }, shotgun: { n: 'Shotgun', cap: 'mid' }, lmg: { n: 'Support', cap: 'mid', sway: 2.1 }, dmr: { n: 'Marksman', cap: 'dmr' }, sniper: { n: 'Sniper', cap: 'snp', v: 1.5, med: 5, wide: 1.5 }, pistol: { n: 'Pistol', cap: 'low' },
};
// acc is spread in degrees, range in metres, rof in shots a second
const Gun = (id, n, cls, pw, price, fps, rof, acc, range, mag, rel, move, modes, m, d) => ({ id, n, cls, pw, price, fps, rof, acc, range, mag, rel, move, modes, m, d });
const GUNS = [
  Gun('rental', 'Rental R4', 'rifle', 'aeg', 0, 330, 11, 2.7, 27, 34, 2.4, .97, ['auto', 'semi'], { b: 'ar', hl: .19, bl: .33, col: '#2a2b2e', hand: 'round', stock: 'tele' }, 'Every field has a rack of these. Free, and it works.'),
  Gun('springer', 'Pocket Springer', 'pistol', 'spring', 0, 260, 2.6, 2.8, 17, 12, 1.5, 1.08, ['semi'], { b: 'pistol', col: '#33353a', sl: .17 }, 'Rack it every shot. Free sidearm.'),
  Gun('g9', 'Kestrel G9', 'pistol', 'gas', 140, 300, 7, 2.3, 20, 22, 1.4, 1.08, ['semi'], { b: 'pistol', col: '#1d1e21', sl: .185 }, 'Light polymer gas pistol.'),
  Gun('p45', 'Marshal .45', 'pistol', 'gas', 210, 315, 6, 1.9, 21, 15, 1.4, 1.07, ['semi'], { b: 'pistol', col: '#8d9299', sl: .2, metal: 1, wood: 1 }, 'All metal. Lovely kick.'),
  Gun('g18', 'Kestrel G9-A', 'pistol', 'gas', 380, 305, 17, 3, 19, 26, 1.5, 1.07, ['auto', 'semi'], { b: 'pistol', col: '#6b5c45', sl: .195, long: 1 }, 'The one with a naughty switch.'),
  Gun('rev', 'Longhorn revolver', 'pistol', 'gas', 260, 350, 3.4, 1.5, 24, 6, 2.6, 1.06, ['semi'], { b: 'rev', col: '#a9adb3', bl: .16 }, 'Six shells, one at a time.'),
  Gun('desert', 'Dune .50', 'pistol', 'gas', 520, 345, 5, 1.7, 23, 12, 1.6, 1.04, ['semi'], { b: 'pistol', col: '#8f7336', sl: .255, metal: 1, fat: 1 }, 'Too big. That is the point.'),
  Gun('stub', 'Stub M11', 'smg', 'aeg', 240, 300, 19, 3.6, 20, 32, 1.8, 1.06, ['auto', 'semi'], { b: 'box', col: '#26272a', bl: .06 }, 'A brick that sprays.'),
  Gun('mk5', 'Sable MK5', 'smg', 'aeg', 360, 320, 14, 2.3, 26, 30, 2, 1.04, ['auto', 'burst', 'semi'], { b: 'mp', col: '#202124', hl: .14, bl: .2, stock: 'slide' }, 'Smooth, compact, a CQB regular.'),
  Gun('mk5k', 'Sable MK5 Short', 'smg', 'aeg', 340, 300, 15, 2.8, 22, 30, 1.8, 1.08, ['auto', 'semi'], { b: 'mp', col: '#202124', hl: .08, bl: .1, stock: 'none' }, 'All corners, no reach.'),
  Gun('bee90', 'Beehive P90', 'smg', 'aeg', 620, 325, 16, 2.4, 25, 50, 2.7, 1.05, ['auto', 'semi'], { b: 'pdw', col: '#2b2f2c' }, 'Mag on top, elbows in.'),
  Gun('vex', 'Vex 45', 'smg', 'aeg', 700, 330, 18, 2.2, 25, 32, 1.9, 1.05, ['auto', 'burst', 'semi'], { b: 'vec', col: '#2e3033' }, 'Futuristic, flat and fast.'),
  Gun('carb', 'Ridgeline AR Carbine', 'rifle', 'aeg', 420, 360, 13, 2.1, 32, 34, 2.2, 1, ['auto', 'semi'], { b: 'ar', hl: .23, bl: .37, col: '#1f2023', hand: 'rail', stock: 'tele' }, 'Metal body, good gearbox, takes anything.'),
  Gun('cqbr', 'Ridgeline Shorty', 'rifle', 'aeg', 480, 340, 15, 2.4, 28, 34, 1.9, 1.08, ['auto', 'semi'], { b: 'ar', hl: .16, bl: .24, col: '#75603f', hand: 'rail', stock: 'tele' }, 'Quick feet and quick reloads.'),
  Gun('a2', 'Ridgeline Long Rifle', 'rifle', 'aeg', 460, 375, 12, 1.6, 40, 34, 2.3, .96, ['auto', 'burst', 'semi'], { b: 'ar', hl: .31, bl: .52, col: '#232427', hand: 'round', stock: 'fixed', carry: 1 }, 'Reaches farther than any other rifle.'),
  Gun('ak', 'Volga 47', 'rifle', 'aeg', 440, 380, 11.5, 2.3, 33, 40, 2.5, .98, ['auto', 'semi'], { b: 'ak', col: '#222326', wood: '#55280f', hl: .2, bl: .42 }, 'Steel and real wood. Heavy and tough.'),
  Gun('aks', 'Volga 74 Short', 'rifle', 'aeg', 470, 345, 15.5, 2.6, 28, 40, 2.3, 1.05, ['auto', 'semi'], { b: 'ak', col: '#222326', wood: '#33353a', hl: .13, bl: .24, stock: 'side' }, 'Folding stock, fat muzzle.'),
  Gun('aug', 'Alpen Bullpup', 'rifle', 'aeg', 590, 370, 13, 1.9, 36, 36, 2.6, 1.05, ['auto', 'semi'], { b: 'bull', col: '#3f482c', bl: .3 }, 'Full-length barrel in a short, nimble body.'),
  Gun('fam', 'Trumpet F1', 'rifle', 'aeg', 560, 365, 18.5, 2.2, 32, 30, 2.6, 1, ['auto', 'burst', 'semi'], { b: 'bull', col: '#26282b', bl: .26, handle: 1 }, 'The fastest-firing rifle.'),
  Gun('scar', 'Goliath Mk17', 'rifle', 'aeg', 780, 390, 12, 1.25, 38, 34, 2.2, .98, ['auto', 'semi'], { b: 'ar', hl: .25, bl: .4, col: '#7d6644', hand: 'mono', stock: 'boot', fat: 1 }, 'The tightest shooting rifle.'),
  Gun('gbb', 'Ridgeline GBB', 'rifle', 'gas', 900, 385, 14, 1.7, 34, 30, 1.7, 1, ['auto', 'semi'], { b: 'ar', hl: .27, bl: .39, col: '#3b4230', hand: 'slim', stock: 'crane' }, 'Gas blowback. Instant trigger, quick reloads.'),
  Gun('pump', 'Doorman Pump', 'shotgun', 'spring', 230, 320, 2.1, 4.3, 19, 10, 2.6, 1, ['semi'], { b: 'shot', col: '#232427', bl: .46 }, 'Three BBs a pump.'),
  Gun('tac', 'Doorman Tactical', 'shotgun', 'spring', 420, 340, 2, 5.6, 21, 14, 2.4, 1.01, ['semi'], { b: 'shot', col: '#2b2c2f', bl: .4, tact: 1 }, 'Five BBs a pump, pistol grip.'),
  Gun('autoS', 'Avalanche Auto-12', 'shotgun', 'aeg', 980, 330, 5, 4.8, 21, 24, 3, .94, ['auto', 'semi'], { b: 'shot', col: '#26282a', bl: .34, tact: 1, drum: 1 }, 'Three at a time, and it does not stop.'),
  Gun('spr', 'Ridgeline SPR', 'dmr', 'aeg', 760, 420, 6.5, 1.15, 43, 24, 2.4, .95, ['semi'], { b: 'ar', hl: .33, bl: .55, col: '#857250', hand: 'slim', stock: 'prec' }, 'Semi only. One shot, one long walk.'),
  Gun('svd', 'Taiga Marksman', 'dmr', 'aeg', 820, 440, 5, 1.05, 46, 16, 2.7, .93, ['semi'], { b: 'ak', col: '#1f2022', wood: '#5e2d11', hl: .26, bl: .62, stock: 'skel' }, 'Long, slim and wooden.'),
  Gun('m14', 'Foreman M14', 'dmr', 'aeg', 690, 430, 6, 1.25, 43, 20, 2.6, .94, ['semi', 'auto'], { b: 'bolt', col: '#26272a', wood: '#45260f', bl: .56, semi: 1 }, 'Old school battle rifle.'),
  Gun('bolt', 'Pinecone VSR', 'sniper', 'spring', 380, 430, 1.6, 0.7, 48, 10, 2.1, .97, ['semi'], { b: 'bolt', col: '#1f2023', wood: '#363f22', bl: .55 }, 'Every sniper starts here.'),
  Gun('l96', 'Northwind L96', 'sniper', 'spring', 720, 470, 1.5, 0.55, 54, 10, 2.2, 0.95, ['semi'], { b: 'bolt', col: '#1f2023', wood: '#454f2f', bl: .64, thumb: 1 }, 'Thumbhole stock, heavy barrel.'),
  Gun('fifty', 'Avalanche .50', 'sniper', 'spring', 1450, 495, 1.55, 0.42, 60, 8, 2.6, 0.9, ['semi'], { b: 'bolt', col: '#2b2d30', wood: '#33353a', bl: .85, brake: 1, thumb: 1 }, 'As long as you are tall.'),
  Gun('lmg', 'Hedgehog SAW', 'lmg', 'aeg', 940, 370, 14, 3.5, 34, 150, 4.6, .86, ['auto'], { b: 'lmg', col: '#25272a', bl: .42 }, 'Box mag, bipod, no worries.'),
  Gun('pkm', 'Volga PK', 'lmg', 'aeg', 1080, 385, 12, 3.1, 37, 180, 5, .82, ['auto'], { b: 'lmg', col: '#232427', bl: .56, wood: '#55280f' }, 'Heavier, straighter, hungrier.'),
  Gun('mini', 'Wasp Nest M134', 'lmg', 'aeg', 2900, 340, 32, 3.6, 30, 400, 6.5, .7, ['auto'], { b: 'mini', col: '#2a2c2f' }, 'A handheld minigun. Needs a moment to spin up, and sprays wildly if you walk.'),
];
// ---- what the numbers mean, used all over the workshop
// [key, name, highest on the bar, how it is written, 1 if lower is better, what it means, smallest change worth showing]
const STATS = [
  ['rated', 'Power', 600, (v) => Math.round(v) + ' fps', 0, 'How hard it shoots. More power means faster BBs and more range, up to the field limit.', 1],
  ['rof', 'Fire rate', 45, (v) => v.toFixed(1) + '/s', 0, 'Shots each second while you hold the trigger.', .05],
  ['range', 'Range', 62, (v) => Math.round(v) + ' m', 0, 'How far BBs fly straight. Past this they curve and drop.', .5],
  ['acc', 'Spread', 7, (v) => v.toFixed(1) + '\u00b0', 1, 'How far shots stray from your aim. Lower is tighter.', .05],
  ['resp', 'Trigger', .12, (v) => Math.round(v * 1000) + ' ms', 1, 'The wait between pulling the trigger and the first shot. Lower is quicker.', .001],
  ['mag', 'Mag size', 200, (v) => v + ' BBs', 0, 'Shots before you have to reload.', 1],
  ['rel', 'Reload', 6, (v) => v.toFixed(1) + ' s', 1, 'Seconds to change mags. Lower is quicker.', .05],
  ['move', 'Move speed', 1.2, (v) => Math.round(v * 100) + '%', 0, 'How fast you walk and run while holding it.', .005],
  ['nz', 'Noise', 1.6, (v) => Math.round(v * 100) + '%', 1, 'How far bots hear your shots. Under 95%, you stay off the map past 14 m.', .005],
];
const STAT = Object.fromEntries(STATS.map((q) => [q[0], q]));
const PELLETS = { pump: 3, tac: 5, autoS: 3 };
const GUN = Object.fromEntries(GUNS.map((g) => [g.id, g]));

const fits = (g, k) => { const c = CAT[k]; return !!c && (!c.fit || c.fit.includes(g.pw)) && (!c.not || !c.not.includes(g.cls)); };
// A build is the gun and one number for each slot
const blank = (id) => ({ g: id, ...Object.fromEntries(SLOTS.map((k) => [k, 0])) });
const packB = (b) => GUNS.findIndex((g) => g.id === b.g).toString(36).padStart(2, '0') + SLOTS.map((k) => b[k] | 0).join('');
function openB(s) { s = String(s || ''); const g = GUNS[parseInt(s.slice(0, 2), 36)] || GUNS[0], b = blank(g.id); SLOTS.forEach((k, i) => { const v = +s[2 + i] | 0; if (fits(g, k) && PARTS[k][v]) b[k] = v; }); return b; }

// Works out how a build shoots with a kind of BB, under a field's limits
function statsOf(b, bb = BBS[0], cap = null) {
  const g = GUN[b.g], s = { fps: g.fps, rof: g.rof, acc: g.acc, range: g.range, mag: g.mag, rel: g.rel, move: g.move, resp: g.pw === 'aeg' ? .09 : .02, noise: 1, quiet: 1, shake: 1, ads: 1, adsAcc: 1, zoom: 1.15, hip: 1, torq: 1, load: 1, lift: .25, glrel: 0, sway: CLASS[g.cls].sway || 1, spin: g.id === 'mini' ? .35 : 0, modes: g.modes.slice(), pel: PELLETS[g.id] || 1 };
  for (const k of SLOTS) { if (!fits(g, k)) continue; const p = PARTS[k][b[k]] || PARTS[k][0]; for (const q in p) { if (['n', 'd', 'price'].includes(q)) continue; if (q === 'lift' || q === 'zoom' || q === 'glrel') s[q] = p[q]; else if (['burst', 'gl', 'bipod', 'tracer', 'daze', 'scare', 'lum', 'reach', 'beam'].includes(q)) s[q] = p[q]; else s[q] *= p[q]; } }
  if (s.burst && g.cls !== 'shotgun' && g.cls !== 'sniper' && !s.modes.includes('burst') && g.cls !== 'dmr') s.modes.splice(1, 0, 'burst');
  const strain = clamp(1 - (s.load / s.torq - 1) * (g.pw === 'spring' ? .45 : .7), .45, 1.12); s.rof *= strain; s.resp *= 2 - strain;
  s.rof = Math.min(44, g.rof * (s.rof / g.rof) ** .6); // upgrades add up, but each one adds a little less
  s.rated = Math.round(s.fps); if (cap) s.fps = Math.min(s.fps, cap[CLASS[g.cls].cap]); s.capped = s.fps < s.rated - 1;
  s.v = s.fps * Math.sqrt(.2 / bb.g) * .125 * (CLASS[g.cls].v || 1); // metres a second in the game: slow enough to see and dodge
  const lift = bb.g > s.lift ? 1 - (bb.g - s.lift) * 3.2 : 1 + Math.min(.05, (s.lift - bb.g) * .3);
  s.range *= Math.sqrt(s.fps / 350) * clamp(lift, .55, 1.05) * (1 + (bb.g - .2) * .5); s.range = g.range * (s.range / g.range) ** .6; s.acc *= bb.acc; s.mag = Math.round(s.mag); s.bb = bb; s.med = CLASS[g.cls].med || 0; s.nz = s.noise * s.quiet; s.bv = s.v * 8 / (CLASS[g.cls].v || 1);
  s.glow = !!(s.tracer && bb.glow); return s;
}

// Ten bot levels. react: seconds to notice. aim: degrees off at first. settle: how fast that shrinks. see: field of view in degrees
const BOTS = [
  { n: 'First Timer', react: 1.6, aim: 27.6, settle: .35, see: 95, hear: 6, burst: .35, move: .72, cover: 0, nades: 0, tier: 0 },
  { n: 'Birthday Party', react: 1.3, aim: 21.8, settle: .45, see: 105, hear: 8, burst: .45, move: .78, cover: .1, nades: 0, tier: 0 },
  { n: 'Rental Regular', react: 1.1, aim: 17.4, settle: .6, see: 115, hear: 10, burst: .5, move: .84, cover: .2, nades: .1, tier: 1 },
  { n: 'Weekend Warrior', react: 0.88, aim: 13.8, settle: .8, see: 125, hear: 12, burst: .6, move: .88, cover: .35, nades: .2, tier: 1 },
  { n: 'Team Captain', react: 0.73, aim: 10.9, settle: 1, see: 135, hear: 15, burst: .7, move: .92, cover: .5, nades: .3, tier: 2 },
  { n: 'MilSim Veteran', react: 0.6, aim: 8.7, settle: 1.25, see: 145, hear: 18, burst: .75, move: .95, cover: .65, nades: .4, tier: 2 },
  { n: 'Speedsofter', react: 0.47, aim: 6.96, settle: 1.6, see: 155, hear: 20, burst: .85, move: 1.02, cover: .6, nades: .45, tier: 3 },
  { n: 'Tournament Pro', react: 0.36, aim: 5.37, settle: 2, see: 170, hear: 24, burst: .9, move: 1.03, cover: .75, nades: .55, tier: 3 },
  { n: 'Field Owner', react: 0.27, aim: 4.06, settle: 2.6, see: 190, hear: 28, burst: .95, move: 1.05, cover: .85, nades: .65, tier: 4 },
  { n: 'Living Legend', react: 0.2, aim: 2.9, settle: 3.4, see: 220, hear: 34, burst: 1, move: 1.08, cover: .95, nades: .75, tier: 4 },
];
const BOTNAMES = ['Pogo', 'Biscuit', 'Tank', 'Nettle', 'Dusty', 'Magpie', 'Cricket', 'Bramble', 'Rook', 'Waffles', 'Sprocket', 'Juno', 'Moss', 'Dingo', 'Pepper', 'Hatch', 'Loop', 'Fern', 'Gizmo', 'Oakley', 'Maverick', 'Tinker', 'Badger', 'Flick', 'Ziggy', 'Comet'];
const TIERGUNS = [['rental', 'rental', 'stub', 'pump'], ['rental', 'carb', 'mk5', 'ak', 'pump', 'bolt'], ['carb', 'mk5', 'ak', 'cqbr', 'aks', 'tac', 'spr', 'bolt'], ['cqbr', 'vex', 'bee90', 'aug', 'fam', 'scar', 'spr', 'l96', 'lmg'], ['gbb', 'scar', 'vex', 'aug', 'svd', 'l96', 'lmg', 'autoS', 'pkm']];

const LENGTHS = [{ n: 'Quick', min: 3, ffa: 15, team: 40, pay: .7 }, { n: 'Standard', min: 6, ffa: 25, team: 75, pay: 1 }, { n: 'Long', min: 12, ffa: 50, team: 150, pay: 1.9 }];
const TEAMS = [{ n: 'Red', c: '#e5402f', v: [.72, .055, .03] }, { n: 'Blue', c: '#3f8cff', v: [.03, .16, .78] }];
const CAMOS = [[[.075, .095, .04], [.17, .16, .08], [.09, .055, .03]], [[.30, .22, .13], [.42, .33, .21], [.17, .11, .065]], [[.09, .10, .11], [.20, .21, .22], [.045, .05, .055]], [[.05, .075, .05], [.12, .17, .09], [.03, .035, .025]], [[.035, .035, .04], [.06, .06, .068], [.02, .02, .022]], [[.16, .13, .09], [.10, .115, .06], [.27, .22, .15]]];
// Money for a win
const payFor = (cfg, me, foes) => Math.round((70 + 42 * cfg.lvl + 9 * foes + 4 * Math.min(me.score, 60)) * LENGTHS[cfg.len].pay * (cfg.team ? 1 : 1.25) / 5) * 5;

// What a part really does to this gun, next to the stock part. Each line is [text, 1 good, 0 plain, -1 bad]
function effectsOf(b, k, v, bb) {
  const a = statsOf({ ...b, [k]: 0 }, bb), z = statsOf({ ...b, [k]: v }, bb), out = [], pc = (x) => Math.round(Math.abs(x) * 100) + '%', p = PARTS[k][v];
  const say = { rated: (d) => `Shoots ${Math.round(Math.abs(d))} fps ${d > 0 ? 'harder' : 'softer'}`, rof: (d) => `Fires ${Math.abs(d).toFixed(1)}/s ${d > 0 ? 'faster' : 'slower'}`, range: (d) => `Reaches ${Math.round(Math.abs(d))} m ${d > 0 ? 'farther' : 'less'}`, acc: (d) => `Spread ${pc(z.acc / a.acc - 1)} ${d < 0 ? 'tighter' : 'wider'}`, resp: (d) => `Trigger ${Math.round(Math.abs(d) * 1000)} ms ${d < 0 ? 'quicker' : 'slower'}`, mag: (d) => `Holds ${Math.abs(d)} ${d > 0 ? 'more' : 'fewer'} BBs`, rel: (d) => `Reloads ${Math.abs(d).toFixed(1)} s ${d < 0 ? 'quicker' : 'slower'}`, move: (d) => `You move ${pc(z.move / a.move - 1)} ${d > 0 ? 'faster' : 'slower'}`, nz: (d) => `Shots ${pc(z.nz / a.nz - 1)} ${d < 0 ? 'quieter' : 'louder'}` };
  for (const [q, , , , low] of STATS) { const d = z[q] - a[q], t = say[q](d); if (/ 0(\.0)?(%|\/s| )/.test(t)) continue; out.push([t, (d > 0) === !low ? 1 : -1]); }
  if (z.hip !== a.hip) out.push([`Spread ${pc(1 - z.hip / a.hip)} tighter when not aiming`, 1]); if (z.adsAcc !== a.adsAcc) out.push([`Spread ${pc(1 - z.adsAcc / a.adsAcc)} tighter when aiming`, 1]); if (z.zoom > a.zoom + .01) out.push([`See ${pc((z.zoom - a.zoom) * .8)} farther when aiming`, 1]);
  if (z.shake !== a.shake) out.push([`${pc(1 - z.shake / a.shake)} less shake when moving`, 1]); if (z.bipod) out.push(['Half the spread when crouched', 1]); if (z.ads !== a.ads) out.push([`Aims ${pc(z.ads / a.ads - 1)} ${z.ads > a.ads ? 'quicker' : 'slower'}`, z.ads > a.ads ? 1 : -1]);
  if (z.lift > a.lift) out.push([`Lifts BBs up to ${z.lift.toFixed(2)}g`, 1]); if (p.torq > 1.01) out.push([`Pulls springs ${pc(p.torq - 1)} stiffer`, 1]); if (p.torq < .99) out.push(['Weaker with stiff springs', -1]); if (p.burst) out.push(['Adds 3-round burst', 1]);
  if (p.lum) out.push([`Lights ${p.reach} m ahead`, 1], [p.daze ? 'Dazzles bots for 0.9 s' : 'Dazzles bots for 0.4 s', 1]); if (p.beam) out.push(['Others can see the beam', -1]); if (p.tracer) out.push(['Makes tracer BBs glow', 1]); if (p.scare) out.push(['Bots within 14 m flinch', 1]);
  if (p.gl) out.push(['Fires 40mm shells', 1], [`Loads in ${p.glrel} s`, 0]); if (['spring', 'barrel', 'gas'].includes(k)) { const cap = OUTDOOR[CLASS[GUN[b.g].cls].cap]; if (z.rated > cap) out.push([`Over the outdoor limit of ${cap} fps, so it gets turned down`, -1]); }
  return out;
}
function bbEffects(b, q) { const a = statsOf(b, BBS[0]), z = statsOf(b, q), out = []; if (q.g > z.lift + .001) out.push([`Too heavy for your hop-up, which lifts ${z.lift.toFixed(2)}g`, -1]); if (q !== BBS[0]) { const v = Math.round((z.v / a.v - 1) * 100), r = Math.round(z.range - a.range), s = z.acc - a.acc; if (v) out.push([`BBs fly ${Math.abs(v)}% ${v > 0 ? 'faster' : 'slower'}`, v > 0 ? 1 : -1]); if (Math.abs(s) >= .02) out.push([`Spread ${Math.round(Math.abs(z.acc / a.acc - 1) * 100)}% ${s < 0 ? 'tighter' : 'wider'}`, s < 0 ? 1 : -1]); if (r) out.push([`Reaches ${Math.abs(r)} m ${r > 0 ? 'farther' : 'less'}`, r > 0 ? 1 : -1]); if (q.glow) out.push([z.tracer ? 'Glows from your tracer unit' : 'Needs a tracer unit to glow', z.tracer ? 1 : 0]); } return out; }
// What a gun is best and worst at, next to the others of its kind
function traits(id) {
  const g = GUN[id], S = GUNS.filter((q) => q.cls === g.cls).map((q) => [q.id, statsOf(blank(q.id))]), good = [], bad = []; for (const [q, n, , , low, , min] of STATS) { if (q === 'nz') continue; const v = S.map(([, s]) => s[q]), me = S.find((x) => x[0] === id)[1][q], hi = Math.max(...v), lo = Math.min(...v); if (hi - lo < min * 2 || (hi - lo) / hi < .05) continue; if (v.filter((x) => x === me).length > 2) continue; if (me === (low ? lo : hi)) good.push(n.toLowerCase()); else if (me === (low ? hi : lo)) bad.push(n.toLowerCase()); }
  return { good: good.map((n) => ({ spread: 'accuracy', reload: 'reload speed' }[n] || n)), bad: bad.map((n) => ({ spread: 'accuracy', reload: 'reload speed' }[n] || n)) };
}
