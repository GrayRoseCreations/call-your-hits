// The rules of a match: moving, shooting, calling hits, throwables and bots.
// One BB and you are out, like real airsoft. The host (or you, when alone) decides who was hit.
let S = null, me = null; const rnd = Math.random, gauss = () => (rnd() + rnd() + rnd() + rnd() - 2) * 1.0, turn = (a, b) => { let d = (b - a) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; };
const HOW = ['BB', 'BB grenade', 'mine', '40mm shell'], OUT_TIME = 4;

function mkPlayer(o, field) {
  const p = { id: o.id, peer: o.peer || '', nm: o.nm, team: o.team, bot: o.bot ? { lvl: o.lvl, k: BOTS[o.lvl], path: [], think: rnd() * .3, last: null, tgt: null, react: 0, on: 0, err: 0, errT: 0, strafe: 1, stT: 0, burst: 0, rest: 0, gren: rnd() < BOTS[o.lvl].nades ? 1 + (rnd() * 2 | 0) : 0, stuck: 0, sx: 0, sz: 0, slot: rnd() } : null, camo: o.camo | 0, ld: o.ld, score: 0, tags: 0, outs: 0, streak: 0, x: 0, z: 0, a: 0, vx: 0, vz: 0, tp: 0, st: 'in', tOut: 0, inv: 0, walk: rnd() * 6, inp: { mx: 0, mz: 0, fire: 0, ads: 0, cr: 0, spr: 0 }, slot: 0, light: true, seen: 0, fade: 1, ping: 0, daze: 0, heat: 0, bbk: o.bb || 'b20', shots: 0, items: {} };
  return arm(p, field);
}
// works out both guns with the BBs and the field's limits
function arm(p, field) { p.g = p.ld.map((s, i) => { const b = openB(s), bb = BBS.find((q) => q.k === (i ? 'b20' : p.bbk)) || BBS[0], st = statsOf(b, bb, field.cap); return { b, s: st, am: st.mag, mode: 0, rl: 0, cd: 0, gl: 0 }; }); return p; }
const gunOf = (p) => p.g[p.slot], foe = (a, b) => a !== b && (!S.cfg.team || a.team !== b.team), byId = (i) => S.pl.find((p) => p.id === i), inPlay = (p) => p.st === 'in';

function newMatch(cfg, roster, role = 'solo') {
  if (S && S.W) S.W.free1(); const W = new Field(MAPS[cfg.map], 7).upload();
  S = { id: cfg.id, cfg, role, auth: role !== 'guest', W, pl: [], bbs: [], th: [], smoke: [], flash: 0, sounds: [], fx: [], ev: [], evN: 0, tid: 1, score: [0, 0], t: LENGTHS[cfg.len].min * 60, clock: 0, wait: 3.5, over: null, feed: [] };
  S.pl = roster.map((r) => mkPlayer(r, W)); for (const p of S.pl) { spawn(p); p.a = Math.atan2(-p.z, -p.x); } return S;
}
// Everyone who plays: people first, then bots to fill the field
function makeRoster(cfg, people) {
  const R = people.map((p, i) => ({ ...p, id: i, team: cfg.team ? p.team ?? i % 2 : i })), names = BOTNAMES.slice().sort(() => rnd() - .5);
  for (let i = 0; i < cfg.bots; i++) { const n = [0, 1].map((t) => R.filter((r) => r.team === t).length), team = cfg.team ? (n[0] <= n[1] ? 0 : 1) : R.length, lvl = clamp(cfg.lvl - 1 + (cfg.mix ? Math.round(gauss() * 2.4) : 0), 0, 9), tier = BOTS[lvl].tier, id = TIERGUNS[tier][rnd() * TIERGUNS[tier].length | 0], b = blank(id); for (const k of SLOTS) if (fits(GUN[id], k) && !['gl', 'laser'].includes(k) && rnd() < lvl / 12) b[k] = 1 + (rnd() * Math.min(PARTS[k].length - 1, 1 + lvl / 2.2) | 0); if (b.mag > 3) b.mag = 2; if (GUN[id].pw === 'aeg' && b.spring > 3 && !b.motor) b.spring = 2; if (MAPS[cfg.map].night && rnd() < .55) b.light = 1 + (rnd() * 2 | 0); R.push({ id: R.length, nm: names[i % names.length], bot: 1, lvl, team, camo: rnd() * CAMOS.length | 0, bb: BBS[lvl < 3 ? 0 : lvl < 6 ? 1 : lvl < 8 ? 3 : 4].k, ld: [packB(b), packB(blank(lvl > 4 ? 'g9' : 'springer'))] }); }
  return R;
}
function spawn(p) {
  const W = S.W, foes = S.pl.filter((q) => q !== p && foe(p, q) && inPlay(q)), c = S.cfg.team ? W.ends[p.team] : W.spots; let best = c[0], bs = -1e9;
  for (let i = 0; i < 26; i++) { const s = c[rnd() * c.length | 0]; let d = 40; for (const q of foes) d = Math.min(d, Math.hypot(q.x - s[0], q.z - s[1]) + (W.sees(q.x, q.z, s[0], s[1]) ? 0 : 9)); for (const q of S.pl) if (q !== p && inPlay(q) && Math.hypot(q.x - s[0], q.z - s[1]) < 1.6) d -= 12; d += rnd() * 5; if (d > bs) { bs = d; best = s; } }
  p.x = best[0]; p.z = best[1]; p.vx = p.vz = 0; p.st = 'in'; p.inv = 2; p.tp++; p.a = Math.atan2(-p.z, -p.x + .01); for (const g of p.g) { g.am = g.s.mag; g.rl = g.cd = 0; } p.slot = 0; p.heat = p.daze = 0; if (p.bot) { p.bot.path = []; p.bot.tgt = p.bot.last = null; }
}

// ---- events: things every device must see
const EVT = {
  s(id, x, z, a, v, r, n, sd, fl) { const p = byId(id); if (p === me && S.role === 'guest') return; fireFx(p, x / 20, z / 20, a / 1000, v / 10, r / 10, n, sd, fl); },
  h(v, k, how, x, z) { const a = byId(v), b = byId(k); if (!a) return; if (!S.auth) { a.st = 'out'; a.tOut = OUT_TIME; } a.hitA = rnd() * 6; S.feed.unshift({ a: b, b: a, how, t: 6 }); S.feed.length = Math.min(S.feed.length, 5); S.fx.push({ k: 'hit', x: a.x, z: a.z, t: 0, who: a }); hear('hit', a.x, a.z); if (a === me) UI.out(b, how); else if (b === me) UI.tag(a, how); },
  r(id) { const p = byId(id); if (p) { S.fx.push({ k: 'spawn', x: p.x, z: p.z, t: 0 }); } },
  g(id, k, own, x, z, vx, vz, vy, y) { if (S.th.some((t) => t.id === id)) return; S.th.push({ id, k, own, x: x / 20, z: z / 20, y: y / 100, vx: vx / 10, vz: vz / 10, vy: vy / 10, t: 0, rest: 0, spin: rnd() * 6 }); hear(k.startsWith('shell') ? 'launch' : 'throw', x / 20, z / 20); },
  x(id, x, z, k, own, sd) { S.th = S.th.filter((t) => t.id !== id || k === 'spin'); x /= 20; z /= 20; if (k === 'smoke' || k === 'shellS') { S.smoke.push({ x, z, t: 0, T: k === 'smoke' ? 14 : 11 }); hear('hiss', x, z); return; } if (k === 'bang') { if (S.auth) for (const o of S.pl) if (o.bot && inPlay(o)) { const d = Math.hypot(o.x - x, o.z - z); if (d < 15 && S.W.sees(o.x, o.z, x, z) && Math.abs(turn(o.a, Math.atan2(z - o.z, x - o.x))) < 1.6) { o.daze = Math.max(o.daze, 2.5); o.bot.tgt = o.bot.last = null; } } S.fx.push({ k: 'boom', x, z, t: 0, big: 1 }); hear('bang', x, z); if (me && inPlay(me)) { const d = Math.hypot(me.x - x, me.z - z); if (d < 15 && S.W.sees(me.x, me.z, x, z)) S.flash = Math.max(S.flash, clamp(1.35 - d / 15, .2, 1) * (Math.abs(turn(me.a, Math.atan2(z - me.z, x - me.x))) < 1.4 ? 1 : .45)); } return; }
    if (k === 'spin') { S.th = S.th.filter((t) => t.id !== id); return; } S.fx.push({ k: 'boom', x, z, t: 0 }); hear('pop', x, z); ring(x, z, own, k === 'shell' ? 46 : k === 'mine' ? 34 : 40, k === 'shell' ? 7.5 : 6.5, sd, k); },
  q(id, k) { const p = byId(id); if (p === me) UI.toast(k); },
};
function ev(t, ...a) { if (S.role === 'host') { S.ev.push([++S.evN, t, ...a]); S.evT = S.evT || []; S.evT.push(performance.now()); while (S.ev.length > 90) { S.ev.shift(); S.evT.shift(); } } EVT[t](...a); }
const hear = (k, x, z, v = 1) => { if (!me) return; const d = Math.hypot(x - me.x, z - me.z), f = clamp(1 - d / 42, 0, 1); if (f > 0) sfx(k, v * f * f, clamp((x - me.x) / 16, -1, 1)); };
function noise(p, r) { S.sounds.push({ x: p.x, z: p.z, r, by: p, t: .3 }); }

// ---- BBs
function addBB(o) { S.bbs.push({ d: 0, y: 1.3, lowD: -9, bent: 0, dead: 0, ...o, dx: Math.cos(o.a), dz: Math.sin(o.a) }); if (S.bbs.length > 420) S.bbs.shift(); }
function fireFx(p, x, z, a, v, r, n, sd, fl) {
  if (!p) return; const g = gunOf(p), s = g.s, R = seeded(sd); const bb = s.bb; for (let i = 0; i < n; i++) { const o = n > 1 ? (R() + R() - 1) * s.acc * .021 : 0; addBB({ x, z, a: a + o, v: v * (n > 1 ? .92 + R() * .16 : 1), rg: r, own: p.id, cr: fl & 1, col: bb.col, glow: s.glow, k: 0, bias: (R() - .5) * .9, med: s.med, sd: R() }); }
  p.kick = 1; p.fl = .05; p.shots++; const q = s.noise * s.quiet; if (q >= .95 || me && Math.hypot(p.x - me.x, p.z - me.z) < 14) p.ping = 1.3; hear(GUN[g.b.g].pw === 'aeg' ? 'aeg' : GUN[g.b.g].pw === 'gas' ? 'gas' : GUN[g.b.g].cls === 'shotgun' ? 'pump' : 'bolt', p.x, p.z, clamp(.35 + q * .6, .2, 1.2)); if (S.auth) noise(p, 26 * q); if (s.scare && S.auth) for (const o of S.pl) if (o.bot && foe(p, o) && inPlay(o) && Math.hypot(o.x - p.x, o.z - p.z) < 14) { o.bot.rest = Math.max(o.bot.rest, .16); o.bot.err += gauss() * 1.6; }
}
function ring(x, z, own, n, r, sd, k) { const R = seeded(sd); for (let i = 0; i < n; i++) addBB({ x, z, a: (i + R()) / n * TAU, v: 17 + R() * 9, rg: r * (.7 + R() * .5), own, cr: 1, up: 1, col: '#ffffff', k: k === 'mine' ? 2 : k === 'shell' ? 3 : 1, bias: 0, sd: R() }); }
function stepBBs(dt) {
  const W = S.W;
  for (const b of S.bbs) {
    b.px = b.x; b.pz = b.z; b.py = b.y; if (b.dead) { b.dead -= dt; b.x += b.dx * b.v * dt; b.z += b.dz * b.v * dt; b.vy -= 9 * dt; b.y = Math.max(.02, b.y + b.vy * dt); if (b.y <= .02) b.v *= .9; continue; }
    const L = b.v * dt; b.v *= 1 - .32 * dt; const over = b.d - b.rg; if (over > 0) { b.a += b.bias * dt * (1 + over * .3); b.dx = Math.cos(b.a); b.dz = Math.sin(b.a); b.fall = (b.fall || 0) + 5.5 * dt; b.y -= b.fall * dt; if (b.y < .05) { b.dead = .35; b.vy = .5; b.v *= .3; continue; } }
    const X = b.dx * L, Z = b.dz * L; let best = 1.0001, ob = null;
    for (const o of W.hood(b.x, b.z)) { if (o.soft) { if (!b.thru && Math.hypot(b.x + X / 2 - o.x, b.z + Z / 2 - o.z) < o.r * .8 && b.d > 1.6) { b.thru = 1; if (b.sd < .4) { best = .5; ob = o; } } continue; } const h = W.hit(o, b.x, b.z, X, Z); if (h > 1) continue; if (o.low && b.y > o.h * .72) { if (b.cr && b.d > 1.1 && !b.up || b.up && b.d > .5) { if (h < best) { best = h; ob = o; } } else b.lowD = b.d; continue; } if (h < best) { best = h; ob = o; } }
    let who = null; for (const p of S.pl) { if (p.id === b.own && b.k === 0 || !inPlay(p)) continue; const t = clamp(((p.x - b.x) * X + (p.z - b.z) * Z) / (L * L || 1), 0, 1), d = Math.hypot(b.x + X * t - p.x, b.z + Z * t - p.z); if (d > .33 || t >= best) continue; if (p.inp.cr && b.d - b.lowD < 1.7) { p.whiz = .3; continue; } best = t; who = p; ob = null; }
    b.d += L; b.x += X * Math.min(best, 1); b.z += Z * Math.min(best, 1);
    if (who) { const o = byId(b.own), ok = who.inv <= 0 && o && (foe(o, who) || S.cfg.ff && o !== who || o === who && b.k); b.dead = .3; b.v *= .25; b.a += 2.6 + rnd(); b.dx = Math.cos(b.a); b.dz = Math.sin(b.a); b.vy = 1; if (S.auth && ok) { if (b.med && b.d < b.med) { if (!o.medT || S.clock - o.medT > 1.5) { o.medT = S.clock; ev('q', o.id, 'Too close for a sniper. Use your sidearm'); } } else hitPlayer(who, o, b.k); } }
    else if (ob) { S.fx.push({ k: ob.soft ? 'leaf' : 'dust', x: b.x, z: b.z, y: b.y, t: 0, a: b.a }); if (rnd() < .35) hear('tick', b.x, b.z, .6); b.dead = .4; b.v *= .22; b.a += Math.PI + (rnd() - .5) * 1.8; b.dx = Math.cos(b.a); b.dz = Math.sin(b.a); b.vy = rnd() * 2; }
    else if (me && b.own !== me.id && !b.wz && Math.hypot(b.x - me.x, b.z - me.z) < 1.3) { b.wz = 1; hear('whiz', b.x, b.z); }
  }
  S.bbs = S.bbs.filter((b) => !(b.dead < 0) && b.d < b.rg * 1.6 + 6 && Math.abs(b.x) < W.w / 2 + 5 && Math.abs(b.z) < W.d / 2 + 5);
}
function hitPlayer(v, k, how) { if (!inPlay(v) || S.over || S.wait > 0) return; v.st = 'out'; v.tOut = OUT_TIME; v.outs++; v.streak = 0; if (k !== v && foe(k, v)) { k.tags++; k.streak++; k.score = k.tags; if (S.cfg.team) S.score[k.team]++; } else { k.tags = Math.max(0, k.tags - 1); k.score = k.tags; } ev('h', v.id, k.id, how); }

// ---- what a person does each moment, from their controls
function act(p, dt) {
  const i = p.inp, g = gunOf(p), s = g.s; p.inv -= dt; p.ping -= dt; p.fl -= dt; p.daze -= dt; p.kick = Math.max(0, (p.kick || 0) - dt * 9); p.heat = Math.max(0, p.heat - dt * 1.9);
  for (const q of p.g) { q.cd -= dt; if (q.gl > 0) q.gl -= dt; if (q.warm > 0) q.warm -= dt; } if (p.sw > 0) p.sw -= dt; if (!inPlay(p)) { p.vx = p.vz = 0; return; }
  const m = Math.hypot(i.mx, i.mz), k = m > 1 ? 1 / m : 1, run = i.spr && m > .3 && !i.ads && !i.cr && !(p.sprBlock > 0); p.run = run; if (p.sprBlock > 0) p.sprBlock -= dt; if (i.fire && i.spr) p.sprBlock = .4;
  const sp = 4.2 * s.move * (p.bot ? p.bot.k.move : 1) * (i.cr ? .48 : run ? 1.5 : 1) * (i.ads ? .58 : 1) * (S.W.bushAt(p.x, p.z) ? .7 : 1), e = Math.min(1, dt * 11); p.vx += (i.mx * k * sp - p.vx) * e; p.vz += (i.mz * k * sp - p.vz) * e; p.x += p.vx * dt; p.z += p.vz * dt; S.W.push(p);
  const v = p.sp = Math.hypot(p.vx, p.vz); p.walk += v * dt * 2.3; if (S.auth && run) { p.stepT = (p.stepT || 0) - dt; if (p.stepT < 0) { p.stepT = .3; noise(p, 6 * Math.max(1, s.noise)); } }
  if (v > 1 && !i.cr) { p.foot = (p.foot || 0) + v * dt; if (p.foot > 1.9) { p.foot = 0; hear('step', p.x, p.z, run ? .5 : .25); } }
  // reload
  if (g.rl > 0) { g.rl -= dt; if (g.rl <= 0) { g.am = s.mag; if (p === me) sfx('rack'); } }
  // trigger
  const mode = s.modes[g.mode % s.modes.length], press = i.fire && !p.was; p.was = i.fire; if (press) p.trig = s.resp + (g.warm > 0 ? 0 : s.spin); else if (i.fire || p.que) p.trig -= dt; if (press && mode !== 'auto') p.que = mode === 'burst' ? 3 : 1;
  if (S.wait > 0 || S.over) return; const want = mode === 'auto' ? i.fire : p.que > 0;
  if (want && p.trig <= 0 && g.cd <= 0 && !(g.rl > 0) && !(p.sw > 0) && !run) { if (g.am <= 0) { p.que = 0; if (press || p.bot) sfxFor(p, 'dry'); reload(p); } else { let n = 0; while (g.cd <= 0 && n++ < 3 && g.am > 0) { shoot(p, g); g.cd = Math.max(g.cd, -dt) + 1 / s.rof; if (mode !== 'auto') { p.que--; if (p.que <= 0) break; } } } }
}
const sfxFor = (p, k) => { if (p === me) sfx(k); else hear(k, p.x, p.z, .5); };
function reload(p) { const g = gunOf(p); if (g.rl > 0 || g.am >= g.s.mag || !inPlay(p)) return; g.rl = g.s.rel; p.que = 0; sfxFor(p, 'reload'); }
function swap(p) { if (!inPlay(p)) return; gunOf(p).rl = 0; p.slot = 1 - p.slot; p.sw = .34; p.que = 0; sfxFor(p, 'swap'); }
function spreadOf(p) { const s = gunOf(p).s, i = p.inp; return s.acc * (i.ads ? .44 * s.adsAcc : s.hip) * (1 + (p.sp || 0) / 4.2 * .75 * s.shake * s.sway) * (i.cr ? s.bipod ? .5 : .78 : 1) * (1 + p.heat * .75); }
function shoot(p, g) {
  const s = g.s, a = p.a + (s.pel > 1 ? 0 : gauss() * spreadOf(p) * .0175), c = Math.cos(p.a), d = Math.sin(p.a), x = p.x + c * .3 - d * .1, z = p.z + d * .3 + c * .1; g.am--; g.warm = 1.4; p.heat = Math.min(1.6, p.heat + .13); if (p === me && p.slot === 0) UI.spent(1); const sd = rnd() * 1e6 | 0, D = [p.id, Math.round(x * 20), Math.round(z * 20), Math.round(a * 1000), Math.round(s.v * 10), Math.round(s.range * 10), s.pel, sd, p.inp.cr ? 1 : 0];
  if (S.role === 'guest') { fireFx(p, x, z, a, s.v, s.range, s.pel, sd, D[8]); Net.cmd('s', D.slice(1)); } else ev('s', ...D);
}
// throwables. dist is how far away the aim point is
function throwItem(p, k, dist) {
  if (!inPlay(p) || S.over || S.wait > 0) return false; const s = gunOf(p).s, sh = k.startsWith('shell'); if (sh && (!p.g[0].s.gl || p.g[0].gl > 0)) return false; if (sh) p.g[0].gl = p.g[0].s.glrel; const a = p.a, d = clamp(dist, 1.5, sh ? 26 : 15), T = sh ? d / 24 + .12 : .35 + d / 15, y = 1.4, vy = k === 'mine' ? 0 : (4.9 * T * T * 1.3 - y + .1) / T, v = k === 'mine' ? 0 : d / T;
  const D = [k, p.id, Math.round((p.x + Math.cos(a) * .5) * 20), Math.round((p.z + Math.sin(a) * .5) * 20), Math.round(Math.cos(a) * v * 10), Math.round(Math.sin(a) * v * 10), Math.round(vy * 10), k === 'mine' ? 5 : y * 100]; if (S.role === 'guest') Net.cmd('g', D); else ev('g', S.tid++, ...D); return true;
}
function stepThrown(dt) {
  const W = S.W; for (const t of S.th.slice()) {
    t.t += dt; const boom = (k = t.k) => { if (S.auth) ev('x', t.id, Math.round(t.x * 20), Math.round(t.z * 20), k, t.own, rnd() * 1e6 | 0); };
    if (t.k === 'mine') { if (S.auth && t.t > 1.4) { const o = byId(t.own); if (S.pl.some((p) => inPlay(p) && o && foe(o, p) && p.inv <= 0 && Math.hypot(p.x - t.x, p.z - t.z) < 1.7 && W.sees(p.x, p.z, t.x, t.z))) boom(); } continue; }
    if (t.y > .06 || t.vy > 0) { t.vy -= 12.7 * dt; const ox = t.x, oz = t.z; t.x += t.vx * dt; t.z += t.vz * dt; t.y += t.vy * dt; t.spin += dt * 9; let hit = Math.abs(t.x) > W.w / 2 || Math.abs(t.z) > W.d / 2; for (const o of W.hood(t.x, t.z)) if (!o.soft && t.y < o.h && W.gap(o, t.x, t.z) < .06) hit = true; const pp = S.pl.some((p) => inPlay(p) && p.id !== t.own && t.y < 1.8 && Math.hypot(p.x - t.x, p.z - t.z) < .42); if (hit || pp) { t.x = ox; t.z = oz; if (['impact', 'shell', 'shellS'].includes(t.k)) { boom(); continue; } if (hit) { t.vx *= -.35; t.vz *= -.35; hear('clack', t.x, t.z, .5); } } if (t.y <= .06) { t.y = .06; if (['impact', 'shell', 'shellS'].includes(t.k)) { boom(); continue; } if (t.vy < -1.5) hear('clack', t.x, t.z, .6); t.vy = t.vy < -1.5 ? -t.vy * .32 : 0; t.vx *= .55; t.vz *= .55; } }
    else { const f = 1 - 2.4 * dt; t.vx *= f; t.vz *= f; const q = { x: t.x + t.vx * dt, z: t.z + t.vz * dt }; W.push(q, .08); t.x = q.x; t.z = q.z; }
    const fuse = { timed: 3, smoke: 1.3, bang: 1.7, spin: 1.2 }[t.k] || 9; if (t.k === 'spin') { if (t.t > fuse) { t.sp = (t.sp || 0) + dt; t.spin += dt * 16; t.vx += Math.cos(t.spin * .31) * dt * 6; t.vz += Math.sin(t.spin * .31) * dt * 6; t.acc = (t.acc || 0) + dt * 46; while (t.acc > 1) { t.acc--; const q = seeded((t.id * 7919 + (t.n = (t.n || 0) + 1)) | 0); addBB({ x: t.x, z: t.z, a: t.n * 2.4 + q(), v: 20, rg: 6.5, own: t.own, cr: 1, up: 1, y: .3, col: '#fff', k: 1, bias: 0, sd: q() }); } if (rnd() < dt * 14) hear('gas', t.x, t.z, .5); if (t.sp > 3) { S.th = S.th.filter((q) => q !== t); } } } else if (t.t > fuse) { if (S.auth) boom(); else if (t.t > fuse + 2) S.th = S.th.filter((q) => q !== t); }
  }
  for (const s of S.smoke) s.t += dt; S.smoke = S.smoke.filter((s) => s.t < s.T);
}
const smokeR = (s) => 3.1 * clamp(s.t / 1.6, 0, 1), smoky = (x, z, X, Z) => S.smoke.some((s) => { if (s.t < .6 || s.t > s.T - 1.5) return false; const u = X - x, w = Z - z, t = clamp(((s.x - x) * u + (s.z - z) * w) / (u * u + w * w || 1), 0, 1); return Math.hypot(x + u * t - s.x, z + w * t - s.z) < smokeR(s) * .8; });
const litAt = (x, z) => S.W.lamps.some((l) => Math.hypot(l.p[0] - x, l.p[2] - z) < l.r * .55);

// ---- bots
const LIKE = { shotgun: 7, smg: 8.5, pistol: 8, rifle: 13, lmg: 16, dmr: 21, sniper: 25 };
function botStep(p, dt) {
  const b = p.bot, k = b.k, W = S.W, i = p.inp, g = gunOf(p); if (!inPlay(p)) { i.fire = 0; i.mx = i.mz = 0; return; } b.react -= dt; b.rest -= dt; b.stT -= dt;
  b.think -= dt; if (b.think <= 0) {
    b.think = .1 + rnd() * .1; let best = null, bd = 1e9; const blind = p.daze > 0;
    if (!blind) for (const q of S.pl) { if (!foe(p, q) || !inPlay(q)) continue; const d = Math.hypot(q.x - p.x, q.z - p.z); let far = 34; if (W.night) far = q.fl > -.6 || litAt(q.x, q.z) || q.light && gunOf(q).s.lum ? 30 : 10 + b.lvl * .9; if (q.inp.cr) far *= .8; if (W.bushAt(q.x, q.z) && q.ping <= 0) far = Math.min(far, 4.5); if (d > far) continue; const off = Math.abs(turn(p.a, Math.atan2(q.z - p.z, q.x - p.x))); if (off > k.see * .00873 && d > 2.5) continue; if (!W.sees(p.x, p.z, q.x, q.z) || smoky(p.x, p.z, q.x, q.z)) continue; const sc = d * (q === b.tgt ? .65 : 1) * (q.inv > 0 ? 3 : 1); if (sc < bd) { bd = sc; best = q; } }
    if (best) { if (best !== b.tgt) { b.react = k.react * (.75 + rnd() * .5) * (b.last && b.last.t < 3 ? .6 : 1); b.on = 0; } b.tgt = best; b.last = { x: best.x, z: best.z, t: 0 }; } else b.tgt = null;
    if (!best) for (const s of S.sounds) { if (!foe(p, s.by)) continue; const d = Math.hypot(s.x - p.x, s.z - p.z); if (d < s.r * k.hear / 20 && (!b.last || b.last.t > 1.5)) { const e = d * .12; b.last = { x: s.x + (rnd() - .5) * e * 2, z: s.z + (rnd() - .5) * e * 2, t: 0, snd: 1 }; if (rnd() < .6) b.path = []; } }
    if (p.whiz > 0) p.whiz = 0;
  }
  if (b.last) { b.last.t += dt; if (b.last.t > 9) b.last = null; }
  const T = b.tgt; let mx = 0, mz = 0, want = p.a, cr = 0, spr = 0; i.fire = 0; i.ads = 0;
  if (T && inPlay(T)) {
    const d = Math.hypot(T.x - p.x, T.z - p.z), cls = GUN[g.b.g].cls; b.on += dt; b.errT -= dt; if (b.errT < 0) { b.errT = .18 + rnd() * .3; b.errW = gauss() * k.aim * Math.max(.22, Math.exp(-k.settle * Math.max(0, b.on - k.react))) * (p.daze > 0 ? 3 : 1); } b.err += ((b.errW || 0) - b.err) * Math.min(1, dt * 8);
    const lead = d / g.s.v * clamp(b.lvl / 9, 0, 1) * .9; want = Math.atan2(T.z + T.vz * lead - p.z, T.x + T.vx * lead - p.x) + b.err * .0175; i.ads = d > 11 && b.lvl > 2 ? 1 : 0;
    if (p.slot === 0 && g.s.med && d < g.s.med + 1.5 || p.slot === 0 && g.rl > .8 && d < 9 && b.lvl > 3) { if (!(p.sw > 0) && p.g[1].am > 0) swap(p); } else if (p.slot === 1 && !(p.sw > 0) && (d > 13 || p.g[1].am <= 0)) swap(p);
    if (b.react <= 0 && b.rest <= 0 && d < g.s.range * 1.08 && Math.abs(turn(p.a, want)) < Math.max(.045, .5 / d)) { const semi = g.s.modes[g.mode % g.s.modes.length] !== 'auto'; if (semi) { i.fire = p.was ? 0 : 1; if (i.fire) b.rest = Math.max(1 / g.s.rof, .62 - b.lvl * .055) * (.8 + rnd() * .5); } else { i.fire = 1; b.burst += dt; if (b.burst > .25 + k.burst * .7) { b.burst = 0; b.rest = (1.15 - k.burst) * (.4 + rnd() * .7) + .06; } } }
    const like = LIKE[cls], ang = Math.atan2(T.z - p.z, T.x - p.x); if (b.stT <= 0) { b.stT = .45 + rnd() * 1.1; b.strafe = rnd() < .5 ? 1 : -1; b.still = rnd() > .35 + b.lvl * .07; if (rnd() < k.cover * .5 && b.path.length === 0) b.path = cover(p, T) || []; b.duck = rnd() < .15 + k.cover * .25; }
    if (b.path.length) { [mx, mz] = follow(p); } else { const f = d > like * 1.35 ? 1 : d < like * .5 ? -.8 : 0, s = b.still ? 0 : b.strafe * .85; mx = Math.cos(ang) * f - Math.sin(ang) * s; mz = Math.sin(ang) * f + Math.cos(ang) * s; if (!W.free[W.cellOf(p.x + mx, p.z + mz)]) b.strafe *= -1; } cr = b.duck && b.still && d > 6 && !(mx * mx + mz * mz > .2) ? 1 : 0; if (cr && W.hood(p.x, p.z).some((o) => o.low && W.gap(o, p.x, p.z) < 1.2)) cr = g.rl > 0 ? 1 : 0;
    if (g.rl > 0 && b.path.length === 0 && rnd() < k.cover * dt * 5) b.path = cover(p, T) || [];
  } else {
    if (p.slot === 1 && !(p.sw > 0)) swap(p); if (g.am < g.s.mag * (.35 + b.lvl * .04) && !(g.rl > 0)) reload(p); b.on = 0; b.burst = 0;
    if (!b.path.length) { if (b.last && b.last.t > .4 && !b.last.done) { b.path = W.route(p.x, p.z, b.last.x, b.last.z); b.last.done = 1; } else if (S.paths-- > 0) { const e = S.pl.filter((q) => foe(p, q) && inPlay(q)), q = e.length && rnd() < .62 ? e[rnd() * e.length | 0] : null, s = q ? [q.x + gauss() * 8, q.z + gauss() * 8] : W.spots[rnd() * W.spots.length | 0]; b.path = W.route(p.x, p.z, s[0], s[1]); } }
    [mx, mz] = follow(p); if (b.last && b.last.t < 3) want = Math.atan2(b.last.z - p.z, b.last.x - p.x); else if (mx || mz) want = Math.atan2(mz, mx) + Math.sin(S.clock * 1.7 + p.id) * .45; spr = b.lvl > 1 && !b.last && b.path.length > 1;
    if (b.gren > 0 && b.last && b.last.t > .7 && b.last.t < 4) { const d = Math.hypot(b.last.x - p.x, b.last.z - p.z); if (d > 5 && d < 14 && rnd() < k.nades * dt * .8) { const a = Math.atan2(b.last.z - p.z, b.last.x - p.x); if (Math.abs(turn(p.a, a)) < .3) { b.gren--; throwItem(p, rnd() < .75 ? 'timed' : 'smoke', d); } } }
  }
  for (const t of S.th) if (t.k !== 'smoke' && t.k !== 'mine' && t.t > .5 && Math.hypot(t.x - p.x, t.z - p.z) < 5 && b.lvl > 2) { const a = Math.atan2(p.z - t.z, p.x - t.x); mx = Math.cos(a); mz = Math.sin(a); cr = 0; spr = 1; }
  for (const q of S.pl) if (q !== p && inPlay(q)) { const x = p.x - q.x, z = p.z - q.z, d = Math.hypot(x, z); if (d < 1.1 && d > .01) { mx += x / d * .6; mz += z / d * .6; } }
  p.a += clamp(turn(p.a, want), -1, 1) * Math.min(1, dt * (5 + b.lvl * 1.5)); i.mx = mx; i.mz = mz; i.cr = cr; i.spr = spr && !i.fire ? 1 : 0; p.light = !!W.night;
  b.stuck += dt; if (b.stuck > 1.1) { if (Math.hypot(p.x - b.sx, p.z - b.sz) < .35 && Math.hypot(mx, mz) > .3) { b.path = []; b.strafe *= -1; b.stT = .5; } b.stuck = 0; b.sx = p.x; b.sz = p.z; }
}
function follow(p) { const P = p.bot.path; while (P.length && Math.hypot(P[0][0] - p.x, P[0][1] - p.z) < .55) P.shift(); if (!P.length) return [0, 0]; const x = P[0][0] - p.x, z = P[0][1] - p.z, l = Math.hypot(x, z) || 1; return [x / l, z / l]; }
function cover(p, T) { const W = S.W; let best = null, bd = 9; for (let n = 0; n < 16; n++) { const a = rnd() * TAU, r = 1.5 + rnd() * 5.5, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, c = W.cellOf(x, z), X = W.x0 + (c % W.gw + .5) * W.cs, Z = W.z0 + ((c / W.gw | 0) + .5) * W.cs; if (W.sees(X, Z, T.x, T.z)) continue; const d = Math.hypot(X - p.x, Z - p.z); if (d < bd) { bd = d; best = [X, Z]; } } return best ? W.route(p.x, p.z, best[0], best[1]).slice(0, 6) : null; }

// ---- one moment of the match
function step(dt) {
  S.clock += dt; S.flash = Math.max(0, S.flash - dt * .5); if (S.wait > 0) { const w = Math.ceil(S.wait); S.wait -= dt; if (Math.ceil(S.wait) !== w) sfx(S.wait > 0 ? 'beep' : 'whistle'); }
  if (S.auth) {
    S.paths = 2; S.odd = !S.odd; for (const p of S.odd ? S.pl : S.pl.slice().reverse()) { // taking turns at going first keeps the teams even
      if (p.bot) { if (S.wait <= 0 && !S.over) botStep(p, dt); else { p.inp.fire = 0; p.inp.mx = p.inp.mz = 0; } act(p, dt); } else if (p === me) act(p, dt); else remote(p, dt); if (p.st === 'out') { p.tOut -= dt; if (p.tOut <= 0 && !S.over) { spawn(p); ev('r', p.id); } } dazzle(p); }
    if (S.wait <= 0 && !S.over) { S.t -= dt; const lim = LENGTHS[S.cfg.len][S.cfg.team ? 'team' : 'ffa'], top = S.cfg.team ? Math.max(...S.score) : Math.max(...S.pl.map((p) => p.tags)); if (S.t <= 0 || top >= lim) { if (S.t <= 0 && tied() && !S.sudden) { S.sudden = 1; S.t = 60; for (const p of S.pl) if (p === me) UI.toast('Tied. Next lead in 60 seconds wins'); } else if (!(S.sudden && tied() && S.t > 0)) finish(); } else if (S.sudden && !tied()) finish(); }
  } else { act(me, dt); for (const p of S.pl) if (p !== me) remote(p, dt); if (me.st === 'out') me.tOut -= dt; if (S.wait <= 0 && !S.over) S.t -= dt; }
  for (const s of S.sounds) s.t -= dt; S.sounds = S.sounds.filter((s) => s.t > 0); stepBBs(dt); stepThrown(dt); for (const f of S.fx) f.t += dt; S.fx = S.fx.filter((f) => f.t < 1.6); for (const f of S.feed) f.t -= dt; S.feed = S.feed.filter((f) => f.t > 0);
}
const tied = () => { if (S.cfg.team) return S.score[0] === S.score[1]; const t = S.pl.map((p) => p.tags).sort((a, b) => b - a); return t.length > 1 && t[0] === t[1]; };
function finish() { if (S.over) return; const rows = S.pl.slice().sort((a, b) => b.tags - a.tags || a.outs - b.outs), win = S.cfg.team ? (S.score[0] === S.score[1] ? -1 : S.score[0] > S.score[1] ? 0 : 1) : tied() ? -1 : rows[0].id; S.over = { win, n: S.id }; UI.results(); }
const iWon = () => S.over && (S.cfg.team ? S.over.win === me.team : S.over.win === me.id);
// other people on this device: glide to where they last said they were
function remote(p, dt) { p.inv -= dt; p.ping -= dt; p.fl -= dt; p.daze -= dt; p.kick = Math.max(0, (p.kick || 0) - dt * 9); if (p.tx === undefined) return; const ox = p.x, oz = p.z, k = Math.min(1, dt * 13); if (Math.hypot(p.tx - p.x, p.tz - p.z) > 4) { p.x = p.tx; p.z = p.tz; } else { p.x += (p.tx - p.x) * k; p.z += (p.tz - p.z) * k; } p.a += turn(p.a, p.ta) * Math.min(1, dt * 16); p.vx = (p.x - ox) / dt; p.vz = (p.z - oz) / dt; p.sp = Math.hypot(p.vx, p.vz); p.walk += p.sp * dt * 2.3; if (S.auth && p.sp > 5) { p.stepT = (p.stepT || 0) - dt; if (p.stepT < 0) { p.stepT = .3; noise(p, 6); } } }
// a bright torch in the eyes spoils a bot's aim
function dazzle(p) { const s = gunOf(p).s; if (!s.lum || !p.light || !inPlay(p)) return; for (const q of S.pl) if (q.bot && foe(p, q) && inPlay(q)) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < 5 + s.lum * 4 && Math.abs(turn(p.a, Math.atan2(q.z - p.z, q.x - p.x))) < .28 && Math.abs(turn(q.a, Math.atan2(p.z - q.z, p.x - q.x))) < 1 && rnd() < .02 * s.lum && S.W.sees(p.x, p.z, q.x, q.z)) q.daze = Math.max(q.daze, s.daze ? .9 : .4); } }
