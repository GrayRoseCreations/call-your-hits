// The workbench: a blueprint on a bare bench, and the hand that sets your gun down on it.
const Bench = {
  mode: 'menu', k: 0, build: null, shown: null, t: 9, act: null, tray: [], hits: [], dirty: true, mx: 0, my: 0, swapT: 0,
  init() {
    const m = new Mesh(); m.mat('#8a5a34', 'bench', .5).box(0, -.6, 0, 70, 1.2, 40, .01); this.bench = GL.up(m);
    const s = new Mesh(), n = 40, z = seeded(5); s.mat('#ffffff', 'sheet', .85); const id = [], lift = (u, v) => { const e = Math.min(u, 1 - u, v, 1 - v), c = Math.hypot(Math.min(u, 1 - u), Math.min(v, 1 - v)); return .03 + Math.max(0, .12 - c) ** 2 * (u > .5 && v < .5 ? 26 : 5); };
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const u = i / n, v = j / n; id.push(s.vert(u, lift(u, v), v, (lift(u - .01, v) - lift(u + .01, v)) * 5, 1, (lift(u, v - .01) - lift(u, v + .01)) * 5)); }
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; s.i.push(a, a + n + 1, a + 1, a + 1, a + n + 1, a + n + 2); } this.paper = GL.up(s);
    this.hand = buildHand(); this.parts = {}; this.cv = document.createElement('canvas'); this.sheetT = null;
    const b = new Mesh(); for (let i = 0; i < 26; i++) { b.mat(z() < .2 ? '#7dff6a' : '#f2f2ec', 'plain', .15).ball(z() * 1.1 - .2 + z() * z() * 1.5, .06, z() * .9 + z() * z() * 1.2, .06, .06, .06, 12); } this.bbs = GL.up(b);
  },
  part(k, v) { const id = k + v; return this.parts[id] || (this.parts[id] = GL.up(partModel(k, v))); },
  // The sheet's size, and the space the gun has on it (left, top, right, bottom as shares of the sheet)
  room() {
    const asp = GL.w / GL.h, H = 10, W = Math.max(5, asp * 10.7 - .7), port = asp < .95; if (this.mode === 'menu') return { W, H, a: port ? [.07, .52, .93, .86] : [.3, .14, .96, .86], port }; return { W, H, a: port ? [.03, .06, .97, .46] : [this.side || .22, .07, .985, .97], port };
  },
  trayKeys() { const g = GUN[this.build.g]; return ['motor', 'gears', 'spring', 'cyl', 'gas', 'barrel', 'hop', 'batt', 'fet'].filter((k) => fits(g, k)); },
  layout() {
    const { W, H, a, port } = this.room(), menu = this.mode === 'menu', low = !menu && !port && innerHeight < 480, G = gunMesh(this.build), b = G.box, w = (a[2] - a[0]) * W, h = (a[3] - a[1]) * H, gh = menu ? h * .62 : port ? h * .4 : h * .47, K = Math.min(w * (menu ? .8 : low ? .5 : .84) / Math.max(b[2] - b[0], .3), gh / Math.max(b[3] - b[1], .2), 21), X = mix(a[0], a[2], menu || port ? .5 : low ? .27 : .47) * W - W / 2, Z = (a[1] * H) + (menu ? h * .5 : port ? h * .62 : h * .32) - H / 2;
    const keys = this.trayKeys(), tw = w * (port ? .94 : low ? .5 : .6), n = keys.length, ks = Math.min(tw / n / .14, port ? 7 : 11, 13); return { W, H, a, port, G, K, X, Z, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2, tray: keys.map((k, i) => ({ k, x: a[0] * W - W / 2 + (port ? w * .03 : w * .025) + tw * (i + .5) / n, z: a[1] * H - H / 2 + h * (port ? .9 : .85), s: k === 'barrel' ? ks * .62 : ks * (k === 'batt' || k === 'cyl' || k === 'spring' ? .9 : 1.25), w: tw / n })) };
  },
  gunM(L, dx = 0, y = 0, dz = 0, tilt = 0) { return M4.of(M4.move(L.X + dx, .06 + .024 * L.K + y, L.Z + dz), M4.ry(tilt), M4.rx(-Math.PI / 2), M4.scale(L.K), M4.move(-L.cx, -L.cy, 0)); },
  set(b, how) { // how: 'gun' brings a new gun, 'part' touches the gun, a slot name drops that part in the tray
    this.build = { ...b }; this.dirty = true; this.act = how ? { how, t: 0, old: this.shown } : null; if (!how) this.shown = { ...b }; else if (how !== 'gun') this.shown = this.act.old || { ...b };
  },
  go(mode) { if (mode === this.mode) return; this.mode = mode; this.dirty = true; if (mode === 'shop') { this.act = { how: 'gun', t: 0, old: null }; this.shown = null; } },
  paint() { // draws the blueprint
    this.dirty = false; const L = this.layout(), { W, H, a } = L, c = this.cv, S = Math.min(2048 / W, 2048 / H, 190); c.width = Math.round(W * S); c.height = Math.round(H * S); const x = c.getContext('2d'), w = c.width, h = c.height, menu = this.mode === 'menu', g = GUN[this.build.g];
    x.fillStyle = '#16489c'; x.fillRect(0, 0, w, h); const gr = x.createRadialGradient(w * .5, h * .42, 0, w * .5, h * .5, Math.max(w, h) * .62); gr.addColorStop(0, 'rgba(70,130,225,.55)'); gr.addColorStop(1, 'rgba(6,28,84,.5)'); x.fillStyle = gr; x.fillRect(0, 0, w, h);
    x.lineCap = x.lineJoin = 'round'; const q = S * .25; for (let i = 0; i * q < Math.max(w, h); i++) { x.strokeStyle = i % 4 ? 'rgba(190,220,255,.07)' : 'rgba(190,220,255,.17)'; x.lineWidth = i % 4 ? 1 : 1.4; x.beginPath(); x.moveTo(i * q, 0); x.lineTo(i * q, h); x.moveTo(0, i * q); x.lineTo(w, i * q); x.stroke(); }
    const ink = (o) => `rgba(236,245,255,${o})`, line = (o, l) => { x.strokeStyle = ink(o); x.lineWidth = l * S / 100; }, m = S * .16; line(.75, 3); x.strokeRect(m, m, w - 2 * m, h - 2 * m); line(.4, 1.2); x.strokeRect(m * 1.45, m * 1.45, w - 2.9 * m, h - 2.9 * m);
    const X = (L.X + W / 2) * S, Y = (L.Z + H / 2) * S, K = L.K * S, px = (p) => [X + (p[0] - L.cx) * K, Y - (p[1] - L.cy) * K], str = (pts, close) => { x.beginPath(); pts.forEach((p, i) => { const r = px(p); i ? x.lineTo(r[0], r[1]) : x.moveTo(r[0], r[1]); }); if (close) x.closePath(); }, dim = menu ? 1 : .5, B = L.G.box;
    // centre lines and measurements
    x.setLineDash([S * .16, S * .05, S * .03, S * .05]); line(.35 * dim, 1.2); x.beginPath(); { const y = px([0, L.G.at.muz[1]])[1], l = px([B[0], 0])[0] - S * .35, r = px([B[2], 0])[0] + S * .35; x.moveTo(l, y); x.lineTo(r, y); } x.stroke(); x.setLineDash([]);
    const font = (s, b = 500) => { x.font = `${b} ${s * S / 100}px "Barlow Semi Condensed", "Arial Narrow", sans-serif`; }, arrow = (x0, y0, x1, y1) => { x.beginPath(); x.moveTo(x0, y0); x.lineTo(x1, y1); x.stroke(); const an = Math.atan2(y1 - y0, x1 - x0), r = S * .07; for (const [ax, ay, k] of [[x0, y0, 1], [x1, y1, -1]]) { x.beginPath(); x.moveTo(ax + Math.cos(an + .35) * r * k, ay + Math.sin(an + .35) * r * k); x.lineTo(ax, ay); x.lineTo(ax + Math.cos(an - .35) * r * k, ay + Math.sin(an - .35) * r * k); x.stroke(); } };
    const by = px([0, B[1]])[1] + S * (menu ? .42 : .26), l = px([B[0], 0])[0], r = px([B[2], 0])[0]; line(.6 * dim, 1.2); x.beginPath(); x.moveTo(l, by - S * .2); x.lineTo(l, by + S * .08); x.moveTo(r, by - S * .2); x.lineTo(r, by + S * .08); x.stroke(); arrow(l, by, r, by); font(15, 600); x.textAlign = 'center'; x.fillStyle = '#1f55ae'; const mm = Math.round((B[2] - B[0]) * 1000) + ' mm'; x.fillRect((l + r) / 2 - S * .36, by - S * .09, S * .72, S * .18); x.fillStyle = ink(.85); x.fillText(mm, (l + r) / 2, by + S * .055);
    if (menu) { const rx = r + S * .3; if (rx < w - S * .4) { line(.6, 1.2); arrow(rx, px([0, B[3]])[1], rx, px([0, B[1]])[1]); x.save(); x.translate(rx + S * .15, (px([0, B[3]])[1] + px([0, B[1]])[1]) / 2); x.rotate(Math.PI / 2); x.fillText(Math.round((B[3] - B[1]) * 1000) + ' mm', 0, 0); x.restore(); } }
    // the gun, bold outside lines first, then the fine ones
    for (const q2 of L.G.lines) { str(q2.pts, 1); if (!q2.light) { x.fillStyle = 'rgba(24,76,160,.82)'; x.fill(); } line((q2.light ? .62 : .95) * dim, q2.light ? 1 : 2.1); x.stroke(); }
    if (menu && !L.port) { // callouts
      font(16, 500); x.fillStyle = ink(.9); const at = L.G.at, call = (p, tx, ty, s, al) => { const o = px(p); line(.7, 1.1); x.beginPath(); x.arc(o[0], o[1], S * .035, 0, TAU); x.moveTo(o[0], o[1]); x.lineTo(tx, ty); x.lineTo(tx + (al === 'left' ? 1 : -1) * S * .14, ty); x.stroke(); x.textAlign = al; x.fillText(s, tx + (al === 'left' ? 1 : -1) * S * .2, ty + S * .05); };
      const ty = px([0, B[3]])[1] - S * .55; call([mix(at.top[0], at.top[1], .5), at.top[2]], X - S * .4, ty, PARTS.sight[this.build.sight].n, 'left'); call([at.end[0] - .01, at.end[1]], Math.min(px(at.end)[0] - S * .3, w - S * 1.9), ty + S * .28, PARTS.muzzle[this.build.muzzle].n, 'left'); if (at.fore && fits(g, 'rail')) call([mix(at.fore[0], at.fore[1], .4), at.fore[2]], px([at.fore[0], 0])[0] + S * .5, by - S * .32 > px([0, at.fore[2]])[1] + S * .4 ? by - S * .42 : by + S * .42, PARTS.rail[this.build.rail].n, 'left'); call([B[0] + .03, mix(B[1], B[3], .6)], l + S * .1, ty + S * .1, fits(g, 'stock') ? PARTS.stock[this.build.stock].n : 'Slide', 'left');
    }
    if (menu) { const s = statsOf(this.build), bx = [w - m * 1.45 - S * 3.6, h - m * 1.45 - S * 1.02, S * 3.6, S * 1.02]; if (!L.port) { x.fillStyle = 'rgba(14,52,124,.75)'; x.fillRect(...bx); line(.8, 1.6); x.strokeRect(...bx); x.beginPath(); x.moveTo(bx[0], bx[1] + S * .44); x.lineTo(bx[0] + bx[2], bx[1] + S * .44); for (const k of [.25, .5, .75]) { x.moveTo(bx[0] + bx[2] * k, bx[1] + S * .44); x.lineTo(bx[0] + bx[2] * k, bx[1] + bx[3]); } x.stroke(); x.textAlign = 'left'; font(25, 700); x.fillStyle = ink(1); x.fillText(g.n, bx[0] + S * .12, bx[1] + S * .31); [['FPS', s.rated], ['Shots a second', s.rof.toFixed(1)], ['Range', Math.round(s.range) + ' m'], ['Mag', s.mag]].forEach(([n, v], i) => { const o = bx[0] + bx[2] * i / 4 + S * .08; font(11.5, 500); x.fillStyle = ink(.7); x.fillText(n, o, bx[1] + S * .59); font(23, 700); x.fillStyle = ink(1); x.fillText(v, o, bx[1] + S * .88); }); } }
    else { x.textAlign = 'center'; for (const t of L.tray) { const o = (t.x + W / 2) * S, y = (t.z + H / 2) * S, r2 = t.w * S * .45, hh = S * (L.port ? .34 : .56); line(.5, 1.2); x.setLineDash([S * .06, S * .05]); x.strokeRect(o - r2, y - hh, r2 * 2, hh * 1.75); x.setLineDash([]); font(L.port ? 15 : 15.5, 600); x.fillStyle = ink(.95); x.fillText(CAT[t.k].n.replace('Inner barrels', 'Barrel').replace('Trigger units', 'Trigger').replace('Batteries', 'Battery').replace('Cylinder sets', 'Cylinder').replace('Gas and valves', 'Gas').replace(/^(Motor|Spring|Hop-up)s$/, '$1'), o, y - hh - S * .07); font(12.5, 500); x.fillStyle = ink(.8); let s = PARTS[t.k][this.build[t.k]].n; while (s.length > 5 && x.measureText(s).width > r2 * 1.9) s = s.slice(0, -2); if (s !== PARTS[t.k][this.build[t.k]].n) s = s.trim() + '.'; x.fillText(s, o, y + hh * .62); } }
    // worn and folded paper
    const z = seeded(9); for (let i = 0; i < 46; i++) { x.fillStyle = `rgba(210,230,255,${z() * .035})`; const u = z() * w, v = z() * h, R = z() * S * 1.2; x.beginPath(); x.ellipse(u, v, R, R * z(), z() * 6, 0, TAU); x.fill(); }
    this.sheetT = GL.tex(c, 'mip', this.sheetT); GL.sheet = this.sheetT;
  },
  frame(dt) {
    const key = GL.w + 'x' + GL.h + this.mode + (this.side || 0); if (key !== this.key) { this.key = key; this.dirty = true; } if (this.dirty) this.paint(); const L = this.layout(), { W, H } = L; GL.begin(); this.t += dt;
    GL.draw(this.bench); GL.draw(this.paper, M4.of(M4.move(-W / 2, 0, -H / 2), M4.scale(W, 1, H))); if (!L.port) GL.draw(this.bbs, M4.move(W / 2 - .9, 0, -H / 2 + .1));
    const camo = CAMOS[prof.camo] || CAMOS[0], ease = (t) => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t), out = [W * .55, 2.6, H * .75];
    if (this.mode === 'shop') {
      const A = this.act, hs = clamp(L.K / 10, .9, 1.9), hand = (x, y, z, yaw = -.42) => GL.draw(this.hand, M4.of(M4.move(x, y, z), M4.ry(yaw), M4.scale(hs)), { camo, noShadow: false }); let gunDrawn = false; const gx = L.X, gz = L.Z, gy = .03 * L.K;
      if (A) {
        A.t += dt; const T = A.t; if (A.how === 'gun') {
          // carry the old one off, then bring the new one in
          const o = A.old && A.old.g ? .55 : 0; if (o && T < o) { const t = T / o, k = ease((t - .35) / .65), a = ease(t / .35), S0 = gunMesh(A.old), b = S0.box, L0 = { ...L, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2 }; GL.draw(S0.mesh, this.gunM(L0, out[0] * k, k * 2.4, out[2] * k, -k * .3)); hand(gx + out[0] * (1 - a + k), gy + (1 - a + k) * 2.4, gz + out[2] * (1 - a + k)); gunDrawn = true; }
          else { const t = T - o, k = 1 - ease(t / .62), u = ease((t - .8) / .5); if (!A.snd && t > .56) { A.snd = 1; sfx('setdown'); } this.shown = this.build; GL.draw(L.G.mesh, this.gunM(L, out[0] * k, k * 2.6, out[2] * k, -k * .4)); if (t < 1.35) hand(gx + out[0] * (k + u), gy + (k + u) * 2.6, gz + out[2] * (k + u), -.42 - k * .4); else this.act = null; gunDrawn = true; }
        } else {
          const tr = L.tray.find((q) => q.k === A.how), X = tr ? tr.x : gx + L.K * .1, Z = tr ? tr.z : gz, k = 1 - ease(T / .34), u = ease((T - .46) / .4); if (!A.snd && T > .3) { A.snd = 1; this.shown = { ...this.build }; sfx(tr ? 'click' : 'setdown'); } if (T < .9) { hand(X + out[0] * (k + u), (tr ? .1 : gy) + (k + u) * 2.4, Z + out[2] * (k + u)); if (tr && k > 0 && !A.snd) GL.draw(this.part(tr.k, this.build[tr.k]), M4.of(M4.move(X + out[0] * k, .3 + k * 2.4, Z + out[2] * k), M4.scale(tr.s))); } else this.act = null;
        }
      }
      if (!gunDrawn && this.shown) { const G = gunMesh(this.shown), b = G.box; GL.draw(G.mesh, this.gunM({ ...L, cx: (b[0] + b[2]) / 2, cy: (b[1] + b[3]) / 2 })); } if (!A && !this.shown) this.shown = { ...this.build };
      const sh = this.shown || this.build; if (!A || A.how !== 'gun' || A.t > .3) for (const t of L.tray) { const v = (A && A.how === t.k && !A.snd) ? -1 : sh[t.k]; if (v >= 0 && PARTS[t.k][v]) GL.draw(this.part(t.k, v), M4.of(M4.move(t.x, .05 + .016 * t.s, t.z - .02), M4.ry(t.k === 'gears' ? 0 : .12), M4.scale(t.s))); }
    }
    const px = this.mx * .35, pz = this.my * .25, fov = .5, D = 10.7 / 2 / Math.tan(fov / 2); GL.lights.push({ p: [-W * .3, 5.5, -H * .42], r: 26, c: [3.4, 2.5, 1.5] });
    GL.t += dt; GL.render({ eye: [px, D, pz + .001], at: [0, 0, 0], up: [0, 0, -1], fov, near: 4, far: 60, sun: [-.42, 1, -.38], sunC: [1.55, 1.42, 1.2], sky: [.40, .44, .52], gnd: [.16, .12, .09], focus: [0, 0], reach: Math.max(W, H) * .62, exposure: 1.02, bloom: 1.6, clear: [.05, .03, .02], gloss: 1.15 });
  },
};
