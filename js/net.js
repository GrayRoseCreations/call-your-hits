// Playing with friends. It works like Scorchsworn: the host's device runs the match and shares a small picture of it many times a second.
// Only this file knows what is sent. online.js knows how it travels.
const LET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', MAXP = 6; let myName = 'Player';
const Net = {
  room: null, here: null, role: 'solo', code: '', open: false, err: '', busy: false, host: null, acts: [], acN: 0, last: 0, t: 0, people: [], lobby: null, team: 0, tickN: 0,
  async init() { try { this.room = window.claude && claude.use ? await claude.use('room') : location.protocol.startsWith('http') ? Online : null; } catch (e) { /* no online play here */ } if (this.room) this.room.onPeers(() => UI.lobby(), () => { this.room = null; }); UI.lobby(); },
  clean(c) { c = String(c).toUpperCase().replace(/[^A-Z0-9]/g, ''); return c.length === 6 ? c : ''; }, show: (c) => c.slice(0, 3) + '-' + c.slice(3),
  me() { return { nm: myName, ld: UI.loadout(), bb: UI.bb(), camo: prof.camo, team: this.team }; },
  async start() {
    if (!this.room || this.role !== 'solo' || this.busy) return; this.busy = true; this.err = ''; UI.lobby();
    try { const code = Array.from(crypto.getRandomValues(new Uint8Array(6)), (b) => LET[b % 32]).join(''), n = 'cy-' + code.toLowerCase(), r = await (this.room.host ? this.room.host(n) : this.room.join(n)); this.here = r; this.code = code; this.role = 'host'; this.people = []; r.presence({ h: 1 }); r.onPeers((c) => this.peers(c)); this.share(); } catch (e) { console.warn(e); this.err = 'Could not open a lobby. Try again.'; }
    this.busy = false; UI.lobby();
  },
  setOpen(v) { this.open = v && this.role === 'host'; this.list(); UI.lobby(); },
  list() { if (this.room) this.room.presence({ lob: this.open && this.role === 'host' ? { c: this.code, nm: myName, n: this.people.length + 1, m: S ? 1 : 0 } : null }).catch(() => {}); },
  lobbies() { return this.room ? this.room.peers().filter((p) => !p.sameTab && p.presence.lob && this.clean(p.presence.lob.c)).map((p) => ({ c: this.clean(p.presence.lob.c), nm: String(p.presence.lob.nm).slice(0, 14), n: p.presence.lob.n | 0, m: !!p.presence.lob.m })).slice(0, 20) : []; },
  async join(raw) {
    const code = this.clean(raw); if (!code) { this.err = 'A code has 6 letters or numbers.'; return UI.lobby(); } if (!this.room || this.busy) return; if (this.role !== 'solo') { this.err = 'Leave this lobby first.'; return UI.lobby(); } this.busy = true; this.err = ''; UI.lobby(); let r = null;
    try { r = await this.room.join('cy-' + code.toLowerCase()); let h = null; for (let i = 0; i < 35 && !h; i++) { h = r.peers().find((p) => !p.sameTab && p.presence.h); if (!h) await new Promise((s) => setTimeout(s, 200)); } if (!h) { await r.leave(); this.err = 'No lobby has that code.'; } else { this.here = r; this.role = 'guest'; this.code = code; this.host = h.peer; this.last = 0; this.acts = []; this.acN = 0; this.wait = performance.now(); this.mid = 0; r.onPeers((c) => this.fromHost(c)); this.push(); } } catch (e) { if (r) r.leave(); this.err = e.none ? 'No lobby has that code.' : e.own ? 'That lobby is open in another tab here.' : 'Could not reach that lobby.'; }
    this.busy = false; UI.lobby();
  },
  async leave(msg) { const r = this.here, was = this.role; if (r && was === 'host') r.presence({ bye: 1 }); this.here = null; this.role = 'solo'; this.code = ''; this.host = null; this.open = false; this.people = []; this.lobby = null; this.list(); if (r) r.leave().catch(() => {}); if (was === 'guest' && S) UI.quit(); if (msg) UI.toast(msg); UI.lobby(); },
  mine() { const p = this.here && this.here.peers().find((p) => p.sameTab); return p ? p.peer : ''; },
  // ---- the host
  share() { if (this.role === 'host' && this.here) this.here.presence({ h: 1, L: { cfg: UI.cfg, p: [[this.mine(), myName, this.team], ...this.people.map((p) => [p.peer, p.nm, p.team])], m: S ? 1 : 0 }, ...(S ? {} : { s: 0 }) }).catch(() => {}); },
  peers(c) {
    if (this.role !== 'host') return; let ch = false; for (const q of c.left) { const i = this.people.findIndex((p) => p.peer === q.peer); if (i >= 0) { UI.toast(this.people[i].nm + ' left'); this.people.splice(i, 1); ch = true; if (S) { const p = S.pl.find((p) => p.peer === q.peer); if (p) { S.pl = S.pl.filter((o) => o !== p); S.rost = 0; } } } }
    for (const q of c.peers) if (!q.sameTab && q.presence.g) { const d = q.presence; let p = this.people.find((p) => p.peer === q.peer); if (!p) { if (this.people.length >= MAXP - 1) continue; p = { peer: q.peer, acN: 0 }; this.people.push(p); ch = true; UI.toast(String(d.nm || 'Friend').slice(0, 14) + ' joined'); } const nm = String(d.nm || 'Friend').slice(0, 14), team = d.tm ? 1 : 0; if (p.nm !== nm || p.team !== team) { p.nm = nm; p.team = team; ch = true; } if (Array.isArray(d.ld) && d.ld.length === 2) p.ld = d.ld.map((s) => packB(openB(String(s).slice(0, 24)))); p.bb = BBS.some((b) => b.k === d.bb) ? d.bb : 'b20'; p.camo = clamp(d.cm | 0, 0, CAMOS.length - 1); if (S) this.guest(p, d); }
    if (ch) { this.share(); this.list(); UI.lobby(); }
  },
  guest(o, d) { // what a friend's device says about them
    let p = S.pl.find((q) => q.peer === o.peer); if (d.i !== S.id) return; if (!p) { if (!o.ld) return; const n = [0, 1].map((t) => S.pl.filter((q) => q.team === t).length), id = Math.max(-1, ...S.pl.map((q) => q.id)) + 1; p = mkPlayer({ id, peer: o.peer, nm: o.nm, team: S.cfg.team ? (n[0] <= n[1] ? 0 : 1) : id, ld: o.ld, bb: o.bb, camo: o.camo }, S.W); S.pl.push(p); spawn(p); S.rost = 0; o.acN = 0; }
    if (d.tp === p.tp && inPlay(p) && isFinite(d.x) && isFinite(d.z)) { p.tx = clamp(+d.x, -S.W.w / 2, S.W.w / 2); p.tz = clamp(+d.z, -S.W.d / 2, S.W.d / 2); } else if (d.tp !== p.tp) { p.tx = p.x; p.tz = p.z; } if (isFinite(d.a)) p.ta = +d.a; const f = d.f | 0; p.inp.cr = f & 1; p.inp.ads = f >> 1 & 1; p.slot = f >> 2 & 1; p.light = !!(f >> 3 & 1); p.rlv = f >> 4 & 1;
    if (Array.isArray(d.ac)) for (const a of d.ac.slice(0, 20)) if (Array.isArray(a) && a[0] > (o.acN || 0) && a[1] === S.id) { o.acN = a[0]; const v = a.slice(3).map((x) => typeof x === 'number' ? x : String(x).slice(0, 8)); if (!inPlay(p) && a[2] !== 'm' || S.over || S.wait > 0) continue; const s = gunOf(p).s; if (a[2] === 's' && v.length === 8 && Math.hypot(v[0] / 20 - p.x, v[1] / 20 - p.z) < 4) ev('s', p.id, v[0] | 0, v[1] | 0, v[2] | 0, Math.min(v[3] | 0, 1100), Math.min(v[4] | 0, 700), clamp(v[5] | 0, 1, s.pel), v[6] | 0, v[7] | 0); if (a[2] === 'g' && ITEM[v[0]] && Math.hypot(v[2] / 20 - p.x, v[3] / 20 - p.z) < 4) ev('g', S.tid++, v[0], p.id, ...v.slice(2, 8).map((x) => clamp(x | 0, -2000, 2000))); if (a[2] === 'm' && !inPlay(p)) { p.st = 'in'; p.inv = 1.5; ev('r', p.id); } }
  },
  begin() { this.list(); this.share(); S.rost = 0; },
  snap() {
    const n = performance.now(), T = S.evT || []; let k = 0; while (k < T.length && n - T[k] > 850) k++; const s = { i: S.id, t: Math.round(S.t), w: +Math.max(0, S.wait).toFixed(1), sc: S.score, e: S.ev.slice(Math.max(k, S.ev.length - 70)), o: S.over ? [S.over.win] : 0, su: S.sudden ? 1 : 0, p: S.pl.map((p) => [p.id, Math.round(p.x * 20), Math.round(p.z * 20), Math.round(p.a * 100), (p.st === 'in' ? 1 : 0) | (p.inp.cr ? 2 : 0) | (p.inp.ads ? 4 : 0) | (p.slot ? 8 : 0) | (p.light ? 16 : 0) | (p.inv > 0 ? 32 : 0) | ((p.g[p.slot].rl > 0 || p.rlv) ? 64 : 0) | (p.run ? 128 : 0), p.tags, p.outs, p.tp]) };
    if ((S.rost = (S.rost | 0) + 1) < 50 || S.rost % 8 === 0) s.r = S.pl.map((p) => [p.id, p.peer, p.nm, p.team, p.ld[0], p.ld[1], p.bbk, p.camo, p.bot ? 1 : 0]); while (JSON.stringify(s).length > (this.room && this.room.cap || 3700) - 500 && s.e.length > 12) s.e = s.e.slice(8); return s;
  },
  // ---- a guest
  cmd(n, a) { this.acts.push([++this.acN, S.id, n, ...a]); if (this.acts.length > 16) this.acts.shift(); this.t = Math.min(this.t, .02); },
  push() { if (!this.here) return; const d = { g: 1, nm: myName, ld: UI.loadout(), bb: UI.bb(), cm: prof.camo, tm: this.team, ac: this.acts, i: S ? S.id : 0 }; if (S && me) Object.assign(d, { x: +me.x.toFixed(2), z: +me.z.toFixed(2), a: +me.a.toFixed(3), tp: me.tp, f: (me.inp.cr ? 1 : 0) | (me.inp.ads ? 2 : 0) | (me.slot ? 4 : 0) | (me.light ? 8 : 0) | (gunOf(me).rl > 0 ? 16 : 0) }); this.here.presence(d).catch(() => {}); },
  fromHost(c) {
    if (this.role !== 'guest') return; const h = c.peers.find((p) => p.peer === this.host); if (c.left.some((p) => p.peer === this.host) || h && h.presence.bye) return this.leave('The host closed the lobby'); if (!h) return; const d = h.presence;
    if (d.L && typeof d.L === 'object') { const j = JSON.stringify(d.L); if (j !== this.lj) { this.lj = j; const q = d.L.cfg || {}; this.lobby = { cfg: { map: clamp(q.map | 0, 0, MAPS.length - 1), team: !!q.team, len: clamp(q.len | 0, 0, 2), lvl: clamp(q.lvl | 0, 1, 10), bots: clamp(q.bots | 0, 0, 11), mix: !!q.mix, ff: !!q.ff }, p: (Array.isArray(d.L.p) ? d.L.p : []).slice(0, MAXP).map((r) => ({ peer: String(r[0]), nm: String(r[1]).slice(0, 14), team: r[2] ? 1 : 0 })), m: d.L.m }; UI.lobby(); } }
    if (d.s && d.s !== this.seen) { this.seen = d.s; this.wait = performance.now(); try { this.apply(d.s); } catch (e) { console.warn('bad update', e); } } else if (!d.s) this.wait = performance.now();
  },
  apply(s) {
    const mine = this.mine(); if (s.r) { if (!S || S.id !== s.i) { if (this.mid === s.i || !this.lobby || s.o) return; if (!s.r.some((r) => r[1] === mine)) { if (!this.asked || performance.now() - this.asked > 700) { this.asked = performance.now(); const o = S; S = { id: s.i }; me = null; this.push(); S = o; } return; } this.mid = s.i; this.last = s.e.length ? s.e[s.e.length - 1][0] : 0; UI.enter({ ...this.lobby.cfg, id: s.i }, s.r.map((r) => this.who(r)), 'guest', (p) => p.peer === mine); return; }
      for (const r of s.r) if (!S.pl.some((p) => p.id === r[0])) S.pl.push(mkPlayer(this.who(r), S.W)); S.pl = S.pl.filter((p) => p === me || s.r.some((r) => r[0] === p.id)); }
    if (!S || S.id !== s.i || !me) return; S.score = [s.sc[0] | 0, s.sc[1] | 0]; if (Math.abs(S.t - s.t) > 1.5) S.t = +s.t; S.wait = S.wait > 0 && s.w > 0 && Math.abs(S.wait - s.w) < .5 ? S.wait : +s.w; S.sudden = s.su;
    for (const r of s.p) { const p = byId(r[0]); if (!p) continue; const f = r[4] | 0, inn = f & 1; p.tags = p.score = r[5] | 0; p.outs = r[6] | 0; const nt = p.tp !== r[7]; if (nt) { p.tp = r[7]; p.x = r[1] / 20; p.z = r[2] / 20; p.a = nt && p === me ? Math.atan2(-p.z, -p.x + .01) : r[3] / 100; if (p === me) { for (const g of p.g) { g.am = g.s.mag; g.rl = 0; } p.slot = 0; } } if (inn && p.st === 'out' && p === me) { p.g.forEach((g) => { g.rl = 0; }); } p.st = inn ? 'in' : 'out'; p.inv = f & 32 ? .3 : 0; if (p === me) continue; p.tx = r[1] / 20; p.tz = r[2] / 20; p.ta = r[3] / 100; p.inp.cr = f >> 1 & 1; p.inp.ads = f >> 2 & 1; p.slot = f >> 3 & 1; p.light = !!(f >> 4 & 1); p.rlv = f >> 6 & 1; p.run = f >> 7 & 1; }
    for (const e of s.e) { if (!Array.isArray(e) || e[0] <= this.last) continue; this.last = e[0]; if (Object.prototype.hasOwnProperty.call(EVT, e[1])) EVT[e[1]](...e.slice(2)); }
    if (s.o && !S.over) { S.over = { win: s.o[0], n: S.id }; UI.results(); }
  },
  who: (r) => ({ id: r[0] | 0, peer: String(r[1]), nm: String(r[2]).slice(0, 14), team: r[3] | 0, ld: [packB(openB(r[4])), packB(openB(r[5]))], bb: r[6], camo: clamp(r[7] | 0, 0, CAMOS.length - 1), isBot: r[8] }),
  tick(dt) {
    if (this.role === 'solo' || !this.here) return; if (this.role === 'guest' && S && !S.over && performance.now() - this.wait > 5000) { if (performance.now() - this.wait > 20000) return this.leave('Lost the host'); UI.toast('Waiting for the host'); } if ((this.t -= dt) > 0) return; const fast = this.room && this.room.cap;
    if (this.role === 'host') { this.t = fast ? 1 / 20 : 1 / 12; if (S && this.here.peers().length > 1) this.here.presence({ h: 1, s: this.snap() }).catch(() => {}); } else { this.t = S ? fast ? 1 / 20 : 1 / 15 : .5; this.push(); }
  },
};
