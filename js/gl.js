// The graphics engine: shapes, surfaces, shadows, light and glow. No outside library.
// 1 unit is 1 metre. x goes right, y goes up, z comes toward the bottom of the screen.
const TAU = Math.PI * 2, clamp = (v, a, b) => v < a ? a : v > b ? b : v, mix = (a, b, t) => a + (b - a) * t;
const seeded = (s) => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const rgb = (h) => { const n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };

const M4 = {
  id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
  mul(a, b) { const o = new Array(16); for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3]; return o; },
  move: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
  scale: (x, y = x, z = x) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
  rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
  ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
  rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
  of(...m) { return m.reduce((a, b) => M4.mul(a, b)); },
  persp(fov, asp, n, f) { const t = 1 / Math.tan(fov / 2); return [t / asp, 0, 0, 0, 0, t, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0]; },
  ortho: (w, h, n, f) => [1 / w, 0, 0, 0, 0, 1 / h, 0, 0, 0, 0, -2 / (f - n), 0, 0, 0, -(f + n) / (f - n), 1],
  look(e, t, up) {
    const z = V.norm(V.sub(e, t)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
    return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1];
  },
  inv(m) {
    const a = []; for (let r = 0; r < 4; r++) { a.push([m[r], m[4 + r], m[8 + r], m[12 + r], 0, 0, 0, 0]); a[r][4 + r] = 1; }
    for (let c = 0; c < 4; c++) { let p = c; for (let r = c; r < 4; r++) if (Math.abs(a[r][c]) > Math.abs(a[p][c])) p = r; [a[c], a[p]] = [a[p], a[c]]; const d = a[c][c] || 1e-9; for (let k = 0; k < 8; k++) a[c][k] /= d; for (let r = 0; r < 4; r++) if (r !== c) { const f = a[r][c]; for (let k = 0; k < 8; k++) a[r][k] -= f * a[c][k]; } }
    const o = new Array(16); for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) o[c * 4 + r] = a[r][4 + c]; return o;
  },
  pt(m, x, y, z) { const w = m[3] * x + m[7] * y + m[11] * z + m[15]; return [(m[0] * x + m[4] * y + m[8] * z + m[12]) / w, (m[1] * x + m[5] * y + m[9] * z + m[13]) / w, (m[2] * x + m[6] * y + m[10] * z + m[14]) / w]; },
};
const V = {
  sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
  cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  norm(a) { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
};

// Surfaces the shader knows how to draw. The number is written into every corner of a shape.
const PAT = { plain: 0, ply: 1, concrete: 2, ground: 3, corrugated: 4, camo: 5, burlap: 6, brick: 7, leaf: 8, rust: 9, polymer: 10, planks: 11, rubber: 12, team: 13, bark: 14, sheet: 15, bench: 16, vinyl: 17, glass: 18, cloth: 19, wire: 20, brushed: 21 };

// Builds one shape out of many simple ones.
class Mesh {
  constructor() { this.v = []; this.i = []; this.n = 0; this.m = M4.id(); this.stack = []; this.mat('#888888'); }
  mat(col, pat = 'plain', rough = .7, metal = 0, glow = 0, sway = 0) { this.c = rgb(col); this.p = [PAT[pat], rough * 255 | 0, metal * 255 | 0, sway * 255 | 0]; this.g = glow * 255 | 0; return this; }
  push(m) { this.stack.push(this.m); this.m = M4.mul(this.m, m); return this; }
  pop() { this.m = this.stack.pop(); return this; }
  vert(x, y, z, nx, ny, nz, shade = 1) {
    const m = this.m, X = m[0] * x + m[4] * y + m[8] * z + m[12], Y = m[1] * x + m[5] * y + m[9] * z + m[13], Z = m[2] * x + m[6] * y + m[10] * z + m[14];
    let a = m[0] * nx + m[4] * ny + m[8] * nz, b = m[1] * nx + m[5] * ny + m[9] * nz, c = m[2] * nx + m[6] * ny + m[10] * nz; const l = Math.hypot(a, b, c) || 1;
    this.v.push(X, Y, Z, a / l, b / l, c / l, this.c[0] * shade, this.c[1] * shade, this.c[2] * shade, this.g, ...this.p); return this.n++;
  }
  face(pts, nrm) {
    if (!nrm) nrm = V.norm(V.cross(V.sub(pts[1], pts[0]), V.sub(pts[2], pts[0])));
    const s = pts.map((p) => this.vert(...p, ...nrm)); for (let k = 2; k < s.length; k++) this.i.push(s[0], s[k - 1], s[k]);
  }
  // A box with softened edges, given by its middle and its full size
  box(x, y, z, w, h, d, b = .02) {
    w /= 2; h /= 2; d /= 2; b = Math.min(b, w * .45, h * .45, d * .45);
    const S = [w, h, d], C = [x, y, z];
    for (let a = 0; a < 3; a++) {
      const u = (a + 1) % 3, v = (a + 2) % 3;
      for (const s of [1, -1]) { const n = [0, 0, 0]; n[a] = s; const q = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => { const p = [0, 0, 0]; p[a] = C[a] + s * S[a]; p[u] = C[u] + i * (S[u] - b); p[v] = C[v] + j * (S[v] - b); return p; }); if (s < 0) q.reverse(); this.face(q, n); }
      if (b > 0) for (const s of [1, -1]) for (const t of [1, -1]) { // edges along v... between faces a and u
        const n = [0, 0, 0]; n[a] = s; n[u] = t; const P = (e, k) => { const p = [0, 0, 0]; p[a] = C[a] + s * (S[a] - (e ? b : 0)); p[u] = C[u] + t * (S[u] - (e ? 0 : b)); p[v] = C[v] + k * (S[v] - b); return p; };
        const q = [P(0, -1), P(1, -1), P(1, 1), P(0, 1)]; if (s * t < 0) q.reverse(); this.face(q, V.norm(n));
      }
    }
    if (b > 0) for (const i of [1, -1]) for (const j of [1, -1]) for (const k of [1, -1]) { const q = [[x + i * w, y + j * (h - b), z + k * (d - b)], [x + i * (w - b), y + j * h, z + k * (d - b)], [x + i * (w - b), y + j * (h - b), z + k * d]]; if (i * j * k < 0) q.reverse(); this.face(q, V.norm([i, j, k])); }
    return this;
  }
  // A turned shape along x: rows of [x, radius]
  lathe(rows, seg = 16, cap = true) {
    for (let r = 0; r + 1 < rows.length; r++) {
      const [x0, r0] = rows[r], [x1, r1] = rows[r + 1], dx = x1 - x0, dr = r1 - r0, l = Math.hypot(dx, dr) || 1; if (l < 1e-7) continue; const nx = -dr / l, nr = dx / l, base = this.n;
      for (let s = 0; s <= seg; s++) { const a = s / seg * TAU, c = Math.cos(a), q = Math.sin(a); this.vert(x0, c * r0, q * r0, nx, c * nr, q * nr); this.vert(x1, c * r1, q * r1, nx, c * nr, q * nr); }
      for (let s = 0; s < seg; s++) { const a = base + s * 2; this.i.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    }
    if (cap) for (const [e, d] of [[rows[0], -1], [rows[rows.length - 1], 1]]) if (e[1] > 1e-5) { const p = []; for (let s = 0; s < seg; s++) { const a = s / seg * TAU * d; p.push([e[0], Math.cos(a) * e[1], Math.sin(a) * e[1]]); } this.face(p, [d, 0, 0]); }
    return this;
  }
  cylX(x0, x1, y, z, r, b = .1, seg = 16) { b = Math.min(b * r, (x1 - x0) / 3); return this.push(M4.move(0, y, z)).lathe([[x0, r - b], [x0 + b, r], [x1 - b, r], [x1, r - b]], seg).pop(); }
  cylY(x, y0, y1, z, r, b = .1, seg = 16) { return this.push(M4.of(M4.move(x, 0, z), M4.rz(Math.PI / 2))).cylX(y0, y1, 0, 0, r, b, seg).pop(); }
  ball(x, y, z, rx, ry = rx, rz = rx, seg = 14) {
    const base = this.n, H = seg >> 1; for (let j = 0; j <= H; j++) for (let i = 0; i <= seg; i++) { const t = j / H * Math.PI, a = i / seg * TAU, n = [Math.sin(t) * Math.cos(a), Math.cos(t), Math.sin(t) * Math.sin(a)]; this.vert(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz, n[0] / rx, n[1] / ry, n[2] / rz); }
    for (let j = 0; j < H; j++) for (let i = 0; i < seg; i++) { const a = base + j * (seg + 1) + i, b = a + seg + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); } return this;
  }
  // A tube that follows points
  tube(pts, r, seg = 8) {
    const base = this.n; let up = [0, 0, 1];
    pts.forEach((p, k) => { const t = V.norm(V.sub(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)])); if (Math.abs(V.dot(t, up)) > .95) up = [0, 1, .1]; const a = V.norm(V.cross(t, up)), b = V.cross(t, a); up = V.cross(a, t); for (let s = 0; s <= seg; s++) { const c = Math.cos(s / seg * TAU), q = Math.sin(s / seg * TAU), n = [0, 1, 2].map((i) => a[i] * c + b[i] * q), R = typeof r === 'function' ? r(k / (pts.length - 1)) : r; this.vert(p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R, ...n); } });
    for (let k = 0; k + 1 < pts.length; k++) for (let s = 0; s < seg; s++) { const a = base + k * (seg + 1) + s, b = a + seg + 1; this.i.push(a, a + 1, b, b, a + 1, b + 1); } return this;
  }
  // A flat outline in x and y, given thickness in z, with softened edges
  slab(pts, z, th, b = .003) {
    let area = 0; pts.forEach((p, k) => { const q = pts[(k + 1) % pts.length]; area += p[0] * q[1] - q[0] * p[1]; }); if (area < 0) pts = pts.slice().reverse();
    const n = pts.length, h = th / 2; b = Math.min(b, h * .8);
    const inn = pts.map((p, k) => { const a = pts[(k + n - 1) % n], c = pts[(k + 1) % n], u = V.norm([p[0] - a[0], p[1] - a[1], 0]), w = V.norm([c[0] - p[0], c[1] - p[1], 0]), m = [-(u[1] + w[1]), u[0] + w[0]], l = Math.hypot(...m) || 1, s = b / Math.max(.45, Math.sqrt(Math.max(0, (1 + u[0] * w[0] + u[1] * w[1]) / 2))); return [p[0] + m[0] / l * s, p[1] + m[1] / l * s]; });
    for (const s of [1, -1]) { const id = inn.map((p) => this.vert(p[0], p[1], z + s * h, 0, 0, s)); for (const t of earcut(inn)) s > 0 ? this.i.push(id[t[0]], id[t[1]], id[t[2]]) : this.i.push(id[t[0]], id[t[2]], id[t[1]]); }
    for (let k = 0; k < n; k++) {
      const j = (k + 1) % n, p = pts[k], q = pts[j], o = V.norm([q[1] - p[1], p[0] - q[0], 0]);
      this.face([[p[0], p[1], z + h - b], [p[0], p[1], z - h + b], [q[0], q[1], z - h + b], [q[0], q[1], z + h - b]], o);
      for (const s of [1, -1]) { const f = [[p[0], p[1], z + s * (h - b)], [q[0], q[1], z + s * (h - b)], [...inn[j], z + s * h], [...inn[k], z + s * h]]; if (s < 0) f.reverse(); this.face(f, V.norm([o[0], o[1], s])); }
    }
    return this;
  }
  tri(a, b, c, nrm) { this.face([a, b, c], nrm); return this; }
}
function earcut(p) {
  const ix = p.map((_, k) => k), out = [], cr = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]); let guard = 0;
  while (ix.length > 3 && guard++ < 500) {
    let cut = false;
    for (let k = 0; k < ix.length; k++) {
      const a = ix[(k + ix.length - 1) % ix.length], b = ix[k], c = ix[(k + 1) % ix.length]; if (cr(p[a], p[b], p[c]) <= 1e-10) continue;
      if (ix.some((q) => q !== a && q !== b && q !== c && cr(p[a], p[b], p[q]) >= 0 && cr(p[b], p[c], p[q]) >= 0 && cr(p[c], p[a], p[q]) >= 0)) continue;
      out.push([a, b, c]); ix.splice(k, 1); cut = true; break;
    }
    if (!cut) ix.splice(0, 1);
  }
  if (ix.length === 3) out.push(ix); return out;
}

// Soft bodies: blobs that melt into each other, for people and hands.
// Each part: {a:[x,y,z], b:[x,y,z], r, r2, col, pat, rough, k (how much it melts), box:[w,h,d]}
function blob(parts, step, smooth = .02) {
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const p of parts) for (const q of [p.a, p.b || p.a]) for (let k = 0; k < 3; k++) { const e = (p.box ? Math.max(...p.box) : Math.max(p.r, p.r2 || 0)) + step * 3; lo[k] = Math.min(lo[k], q[k] - e); hi[k] = Math.max(hi[k], q[k] + e); }
  const N = [0, 1, 2].map((k) => Math.ceil((hi[k] - lo[k]) / step) + 1), at = (i, j, k) => i + N[0] * (j + N[1] * k), F = new Float32Array(N[0] * N[1] * N[2]);
  const one = (p, x, y, z) => {
    if (p.box) { let dx = x - p.a[0], dy = y - p.a[1], dz = z - p.a[2]; if (p.yaw) { const c = Math.cos(p.yaw), s = Math.sin(p.yaw); [dx, dz] = [dx * c + dz * s, dz * c - dx * s]; } dx = Math.abs(dx) - p.box[0] + p.r; dy = Math.abs(dy) - p.box[1] + p.r; dz = Math.abs(dz) - p.box[2] + p.r; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0), Math.max(dz, 0)) + Math.min(0, Math.max(dx, dy, dz)) - p.r; }
    const b = p.b || p.a, u = b[0] - p.a[0], v = b[1] - p.a[1], w = b[2] - p.a[2], X = x - p.a[0], Y = y - p.a[1], Z = z - p.a[2], t = clamp((X * u + Y * v + Z * w) / (u * u + v * v + w * w || 1), 0, 1); return Math.hypot(X - u * t, Y - v * t, Z - w * t) - mix(p.r, p.r2 || p.r, t);
  };
  const f = (x, y, z) => { let d = 9; for (const p of parts) { const e = one(p, x, y, z), k = p.k ?? smooth, h = clamp(.5 + .5 * (d - e) / k, 0, 1); d = mix(d, e, h) - k * h * (1 - h); } return d; };
  for (let k = 0; k < N[2]; k++) for (let j = 0; j < N[1]; j++) for (let i = 0; i < N[0]; i++) F[at(i, j, k)] = f(lo[0] + i * step, lo[1] + j * step, lo[2] + k * step);
  const m = new Mesh(), id = new Map();
  const corner = (i, j, k) => {
    const key = at(i, j, k); if (id.has(key)) return id.get(key); let x = 0, y = 0, z = 0, n = 0;
    for (let e = 0; e < 12; e++) { const ax = e >> 2, u = e & 1, v = e >> 1 & 1, A = [0, 0, 0]; A[(ax + 1) % 3] = u; A[(ax + 2) % 3] = v; const B = A.slice(); B[ax] = 1; const p = F[at(i + A[0], j + A[1], k + A[2])], q = F[at(i + B[0], j + B[1], k + B[2])]; if (p < 0 !== q < 0) { const t = p / (p - q); x += mix(A[0], B[0], t); y += mix(A[1], B[1], t); z += mix(A[2], B[2], t); n++; } }
    n = n || 1; x = lo[0] + (i + x / n) * step; y = lo[1] + (j + y / n) * step; z = lo[2] + (k + z / n) * step;
    let best = parts[0], bd = 99; for (const p of parts) { const d = one(p, x, y, z) - (p.over || 0); if (d < bd) { bd = d; best = p; } }
    const h = step * .6, nx = f(x + h, y, z) - f(x - h, y, z), ny = f(x, y + h, z) - f(x, y - h, z), nz = f(x, y, z + h) - f(x, y, z - h);
    m.mat(best.col || '#666666', best.pat || 'plain', best.rough ?? .8, best.metal || 0, best.glow || 0); const r = m.vert(x, y, z, nx, ny, nz); id.set(key, r); return r;
  };
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) {
    const a = F[at(i, j, k)] < 0;
    for (let ax = 0; ax < 3; ax++) {
      const d = [0, 0, 0]; d[ax] = 1; const b = F[at(i + d[0], j + d[1], k + d[2])] < 0; if (a === b) continue; const u = [0, 0, 0], v = [0, 0, 0]; u[(ax + 1) % 3] = 1; v[(ax + 2) % 3] = 1;
      const q = [corner(i, j, k), corner(i - u[0], j - u[1], k - u[2]), corner(i - u[0] - v[0], j - u[1] - v[1], k - u[2] - v[2]), corner(i - v[0], j - v[1], k - v[2])]; if (!a) q.reverse(); m.i.push(q[0], q[1], q[2], q[0], q[2], q[3]);
    }
  }
  return m;
}

const VS = `#version 300 es
precision highp float;
layout(location=0) in vec3 aP;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec4 aM;
uniform mat4 uVP,uM,uL,uF;uniform float uT;
out vec3 w,l,n,ln;out vec4 c,sp,fp;flat out ivec4 m;
void main(){vec4 p=uM*vec4(aP,1.);float s=aM.w/255.;if(s>0.){float q=uT*1.7+p.x*.6+p.z*.4;p.x+=sin(q)*.09*s;p.z+=cos(q*.8)*.07*s;}
w=p.xyz;l=aP;ln=aN;n=mat3(uM)*aN;c=aC;m=ivec4(aM);sp=uL*vec4(p.xyz+normalize(n)*.03,1.);fp=uF*p;gl_Position=uVP*p;}`;
const NOISE = `
float h1(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float fb(vec2 p){float a=.5,s=0.;for(int i=0;i<4;i++){s+=a*vn(p);p=p*2.03+17.1;a*=.5;}return s;}`;
const FS = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;
in vec3 w,l,n,ln;in vec4 c,sp,fp;flat in ivec4 m;out vec4 o;
uniform sampler2DShadow uSh,uFS;uniform sampler2D uMap,uVis,uSheet;uniform mat4 uM;
uniform vec3 uEye,uSun,uSunC,uSky,uGnd,uTint,uCam[3],uMe;uniform vec4 uMapR,uVisR,uPl[10],uPc[10],uSpP[4],uSpD[4];uniform vec3 uSpC[4];
uniform float uT,uFade,uGloss,uInd;uniform int uPn,uSn,uGk;
${NOISE}
vec3 bump(vec3 N,float h,float s){vec3 a=dFdx(w),b=dFdy(w);float x=dFdx(h),y=dFdy(h);vec3 p=cross(b,N),q=cross(N,a);float d=dot(a,p);return normalize(abs(d)*N-s*sign(d)*(x*p+y*q)+1e-9);}
float shade(){vec3 q=sp.xyz/sp.w*.5+.5;if(q.x<.0||q.x>1.||q.y<0.||q.y>1.||q.z>1.)return 1.;float s=0.,t=1./float(textureSize(uSh,0).x);float a=h1(gl_FragCoord.xy)*6.28;mat2 R=mat2(cos(a),sin(a),-sin(a),cos(a));
 vec2 D[5]=vec2[5](vec2(0.),vec2(.9,.3),vec2(-.4,.85),vec2(-.8,-.5),vec2(.35,-.9));for(int i=0;i<5;i++)s+=texture(uSh,vec3(q.xy+R*D[i]*t*1.8,q.z-.0009));return s/5.;}
vec3 sky(vec3 r,float g){float u=r.y*.5+.5;vec3 k=mix(uGnd*.7,uSky*1.5,smoothstep(.3,.75,u));k+=uSunC*.5*pow(max(dot(r,uSun),0.),mix(6.,60.,1.-g));return k;}
vec3 brdf(vec3 N,vec3 E,vec3 L,vec3 a,float r,float me){vec3 H=normalize(E+L);float nl=max(dot(N,L),0.),nh=max(dot(N,H),0.),vh=max(dot(E,H),0.),nv=max(dot(N,E),.05);float A=r*r,A2=A*A,d=nh*nh*(A2-1.)+1.;float D=A2/(3.14*d*d+1e-5);float k=(r+1.)*(r+1.)/8.;float G=1./((nl*(1.-k)+k)*(nv*(1.-k)+k)*4.);vec3 F0=mix(vec3(.04),a,me);vec3 F=F0+(1.-F0)*pow(1.-vh,5.);return (a*(1.-me)*(1.-F)/3.14+min(D*G,12.)*F)*nl*3.14;}
void main(){
 vec3 N=normalize(n),A=pow(c.rgb,vec3(2.2)),E=normalize(uEye-w);float R=float(m.y)/255.,Me=float(m.z)/255.,gl=c.a,ao=1.;int P=m.x;
 float al=uFade,dn=h1(floor(gl_FragCoord.xy));if(P==14&&w.y>1.7&&l.y>1.7)al*=clamp((distance(w.xz,uMe.xz)-2.2)*.45,.12,1.);
 vec3 an=abs(ln);vec2 u=an.y>an.x&&an.y>an.z?l.xz:an.x>an.z?l.zy:l.xy;float side=an.y>.6?0.:1.;
 vec4 mp=texture(uMap,(w.xz-uMapR.xy)/uMapR.zw);bool inside=uMapR.z>0.;
 if(inside)ao=mix(mp.r,1.,clamp(w.y/2.2,0.,1.)*.8);
 if(P==1){float g=fb(u*vec2(1.3,9.)+fb(u*2.)*2.);float k=smoothstep(.75,.8,vn(u*2.3+7.))*.4;A*=.72+g*.5;A*=1.-k*.5;vec2 e=fract(u/vec2(1.22,2.44));float s=min(min(e.x,1.-e.x)*1.22,min(e.y,1.-e.y)*2.44);A*=mix(.45,1.,smoothstep(.004,.02,s));A*=mix(1.,.6,side*smoothstep(.5,0.,l.y)*fb(u*3.));N=bump(N,g*.012,1.);R=.75;}
 else if(P==2){float g=fb(u*3.),q=fb(u*17.);A*=.68+g*.42+q*.12;float cr=smoothstep(.03,.0,abs(fb(u*1.3+3.)-.5));A*=1.-cr*.35;A*=mix(1.,.55+.45*smoothstep(0.,.5,w.y+g*.3),side);N=bump(N,g*.02+q*.008,1.);}
 else if(P==3){vec2 q=w.xz;float a=fb(q*.35),b=fb(q*2.1),d=fb(q*11.);float pth=clamp(mp.g*1.25+(b-.5)*.7*step(.02,mp.g)*step(mp.g,.98),0.,1.);
  vec3 g1,g2;float hh=b*.03+d*.016;
  if(uGk==0){g1=mix(vec3(.022,.042,.012),vec3(.070,.086,.026),a*1.1)*(.55+d*.95);g1=mix(g1,vec3(.095,.052,.024),smoothstep(.46,.7,b)*.75);g2=mix(vec3(.075,.046,.026),vec3(.15,.102,.062),b)*(.7+d*.6);}
  else if(uGk==1){vec2 t=q/1.9;vec2 f=fract(t);float j=min(min(f.x,1.-f.x),min(f.y,1.-f.y));g1=vec3(.115,.115,.112)*(.7+a*.35+b*.25+d*.12);g1*=mix(1.,smoothstep(0.,.012,j)*.6+.4,1.);g2=g1*vec3(.55,.5,.45);R=mix(.38,.8,b);hh=d*.004;g1=mix(g1,g1*.55,smoothstep(.62,.7,fb(q*.9+9.)));}
  else if(uGk==2){float st=step(.5,fract(q.x/6.));g1=mix(vec3(.018,.085,.026),vec3(.028,.115,.034),st)*(.7+d*.7+a*.2);g2=vec3(.17,.10,.055)*(.7+d*.6);hh=d*.02;}
  else if(uGk==3){g1=mix(vec3(.13,.092,.058),vec3(.215,.158,.102),a)*(.6+b*.45+d*.35);g2=vec3(.085,.085,.09)*(.8+d*.5+b*.2);}
  else{g1=mix(vec3(.10,.095,.09),vec3(.17,.155,.135),a)*(.6+b*.4+d*.6);g1=mix(g1,vec3(.16,.07,.03),smoothstep(.58,.8,fb(q*.8+4.))*.5);g2=vec3(.14,.1,.065)*(.7+d*.6);hh=b*.03+d*.03;}
  A=mix(g1,g2,pth);float wet=smoothstep(.62,.72,fb(q*.22+31.))*float(uGk==0||uGk==4||uGk==3?1:0)*smoothstep(.35,.8,mp.g+.25);R=mix(R,.12,wet);A*=mix(1.,.45,wet);hh*=1.-wet;
  A=mix(A,vec3(.75,.74,.68),mp.b*(.55+.4*step(.42,d)));N=bump(N,hh,1.6);}
 else if(P==4){float s=an.x>an.z?l.z:l.x;float k=sin(s*24.);if(an.y>.6)k*=.5;float rr=fb(u*1.7+c.r*9.),q=fb(u*8.);float ru=smoothstep(.55,.75,rr+side*.25*smoothstep(.5,0.,l.y));A*=.8+q*.3;A=mix(A,vec3(.20,.075,.028)*(.6+q),ru);R=mix(.42,.9,ru);Me*=1.-ru;N=bump(N,k*.016+q*.004,1.);ao*=.8+.2*k;}
 else if(P==5){vec2 q=l.zx*3.+l.y*1.7;float a=fb(q*1.7),b=fb(q*2.3+9.),d=fb(q*3.1+21.);A=uCam[0];if(a>.5)A=uCam[1];if(b>.56)A=uCam[2];if(d>.64)A=uCam[2]*.45;float t=sin(l.x*620.)*sin((l.y+l.z)*620.);A*=.9+.12*t+.12*fb(q*9.);N=bump(N,fb(q*4.)*.02,1.);R=.92;}
 else if(P==6){float t=sin(u.x*150.)*sin(u.y*150.);A*=.72+.18*t+fb(u*5.)*.4;N=bump(N,t*.0016+fb(u*4.)*.02,1.);R=.95;}
 else if(P==7){vec2 q=u*vec2(2.5,5.);if(side<.5)q=u*vec2(2.5,2.5);q.x+=.5*step(1.,mod(q.y,2.));vec2 f=fract(q),id=floor(q);float j=min(min(f.x,1.-f.x)*2.,min(f.y,1.-f.y));float e=smoothstep(.02,.09,j);A*=mix(.62,.78+h1(id)*.34,e)*(.8+fb(u*9.)*.35);A*=mix(1.,.6+.4*smoothstep(0.,.7,w.y),side);N=bump(N,e*.018+fb(u*12.)*.01,1.);R=.9;}
 else if(P==8){if(w.y>1.7)al*=smoothstep(2.2,6.,distance(w.xz,uMe.xz))*.86+.14;float q=vn(l.xz*4.+l.y*3.);A*=.65+q*.7;R=.97;if(!gl_FrontFacing)N=-N;N=normalize(N+vec3(0,.55,0));}
 else if(P==9){float a=fb(u*2.+c.g*7.),q=fb(u*9.);float ru=smoothstep(.56,.7,a+q*.15);A=mix(A*(.8+q*.3),vec3(.19,.07,.025)*(.5+q),ru);R=mix(.45,.92,ru);Me*=1.-ru*.8;N=bump(N,ru*.006+q*.006,1.);}
 else if(P==10){float q=vn(u*900.)*.5+vn(u*300.)*.5;A*=.85+q*.3;R=clamp(R+q*.16-.05,.1,1.);N=bump(N,q*.0006*uGloss,1.);}
 else if(P==11){float pl=floor(u.y*7.);float g=fb(u*vec2(1.6,16.)+pl*7.);A*=(.55+h1(vec2(pl,3.))*.45)*(.65+g*.6);float e=abs(fract(u.y*7.)-.5)*2.;A*=1.-smoothstep(.9,1.,e)*.75;N=bump(N,g*.02-smoothstep(.85,1.,e)*.02,1.);R=.85;}
 else if(P==12){float t=side>.5?step(.5,fract(atan(ln.z,ln.x)*5.+l.y*9.)):0.;A*=.7+t*.35+fb(u*7.)*.4;R=.88;N=bump(N,t*.01,1.);}
 else if(P==13){A=uTint;A*=.85+.2*fb(u*20.);R=.7;}
 else if(P==14){float g=fb(vec2(atan(ln.z,ln.x)*5.,l.y*1.6)+fb(u*3.));A*=.45+g*.95;N=bump(N,g*.07,1.);R=.95;}
 else if(P==15){vec3 t=texture(uSheet,vec2(l.x,l.z)*vec2(1.,1.)).rgb;float q=fb(w.xz*1.4),f=fb(w.xz*9.);A=pow(t,vec3(2.2))*(.86+q*.2+f*.06);float fx=min(abs(fract(l.x*4.)-.5),abs(fract(l.z*2.)-.5));fx=min(abs(l.x*4.-1.),min(abs(l.x*4.-2.),abs(l.x*4.-3.)));float fz=abs(l.z*2.-1.);float cr=smoothstep(.03,0.,fx)+smoothstep(.02,0.,fz);A*=1.+cr*.22;N=bump(N,q*.10+cr*.012,1.);R=.86;}
 else if(P==16){vec2 q=w.xz;float pl=floor(q.y/2.15);q.x+=h1(vec2(pl,1.))*40.;float wa=fb(q*vec2(.12,.9));float g=fb(q*vec2(.5,9.)+wa*3.),r=sin((q.y*3.+wa*13.+fb(q*vec2(.1,.6))*8.)*2.2)*.5+.5;A=mix(vec3(.075,.036,.018),vec3(.20,.105,.052),g*.75+r*.25)*(.72+h1(vec2(pl,5.))*.4);float e=abs(fract(w.z/2.15)-.5)*2.;A*=1.-smoothstep(.975,1.,e)*.85;float sc=smoothstep(.012,0.,abs(fract(w.x*.17+w.z*.41)-.5+.03*vn(q*3.)))*smoothstep(.55,.7,vn(w.xz*.7));A=mix(A,A*1.7,sc*.5);float st=smoothstep(.66,.74,fb(w.xz*.33+5.));A*=1.-st*.45;N=bump(N,g*.05-smoothstep(.95,1.,e)*.12,1.);R=.42+g*.3;}
 else if(P==17){float q=fb(u*4.);A*=.88+q*.2;R=.32+q*.15;N=bump(N,fb(u*2.)*.06,1.);A*=mix(1.,.6+.4*smoothstep(0.,.5,w.y),side);}
 else if(P==18){R=.08;}
 else if(P==19){float t=sin(u.x*420.)*sin(u.y*420.);A*=.85+.14*t+fb(u*7.)*.25;N=bump(N,t*.0005+fb(u*6.)*.012,1.);R=.95;}
 else if(P==20){vec2 q=vec2(u.x+u.y,u.x-u.y)*5.;vec2 f=abs(fract(q)-.5);al*=.16+.8*smoothstep(.40,.49,max(f.x,f.y));R=.4;}
 else if(P==21){float q=vn(vec2(l.x*40.,l.y*1500.+l.z*900.));A*=.85+q*.25;R=clamp(R+q*.14,.1,1.);}
 float s=shade();vec3 L=uSunC*s*brdf(N,E,uSun,A,R,Me)*mix(1.,ao,.35);
 vec3 r=reflect(-E,N),F0=mix(vec3(.04),A,Me);float nv=max(dot(N,E),0.);vec3 am=mix(uGnd,uSky,N.y*.5+.5)*ao;L+=A*(1.-Me)*am;L+=sky(r,R)*(F0+(max(vec3(1.-R),F0)-F0)*pow(1.-nv,5.))*(1.-R*.75)*ao*uGloss;
 for(int i=0;i<uPn;i++){vec3 d=uPl[i].xyz-w;float q=length(d),a=clamp(1.-pow(q/uPl[i].w,2.),0.,1.);if(a>0.)L+=uPc[i].rgb*a*a/(1.+q*q*.25)*(brdf(N,E,d/q,A,R,Me)+A*.12)*mix(1.,ao,.6);}
 for(int i=0;i<uSn;i++){vec3 d=uSpP[i].xyz-w;float q=length(d);d/=q;float a=clamp(1.-pow(q/uSpP[i].w,2.),0.,1.);float k=dot(-d,uSpD[i].xyz);k=smoothstep(uSpD[i].w,mix(uSpD[i].w,1.,.55),k);if(a*k>0.){float v=1.;if(i==0){vec3 z=fp.xyz/fp.w*.5+.5;if(fp.w>0.&&z.z<1.)v=texture(uFS,vec3(z.xy,z.z-.0012));}L+=uSpC[i]*a*k*v/(1.+q*q*.02)*(brdf(N,E,d,A,R,Me)+A*.10);}}
 L+=A*gl*7.;
 if(uVisR.z>0.){vec2 q=(w.xz-uVisR.xy)/uVisR.zw,e=vec2(1.2/256.,0.);float v=(texture(uVis,q).r*2.+texture(uVis,q+e.xy).r+texture(uVis,q-e.xy).r+texture(uVis,q+e.yx).r+texture(uVis,q-e.yx).r)/6.;float g=dot(L,vec3(.3,.5,.2));L=mix(mix(L,vec3(g)*vec3(.8,.9,1.12),.55)*.36,L,v);}
 if(al<.03)discard;o=vec4(L,al<.995?clamp(al+(dn-.5)*.22,0.,1.):1.);}`;
const DVS = `#version 300 es
precision highp float;layout(location=0) in vec3 aP;layout(location=3) in vec4 aM;uniform mat4 uVP,uM;uniform float uT;flat out int p;out vec3 w;void main(){vec4 q=uM*vec4(aP,1.);float s=aM.w/255.;if(s>0.){float a=uT*1.7+q.x*.6+q.z*.4;q.x+=sin(a)*.09*s;q.z+=cos(a*.8)*.07*s;}w=aP;p=int(aM.x);gl_Position=uVP*q;}`;
const DFS = `#version 300 es
precision highp float;flat in int p;in vec3 w;void main(){if(p==20||p==18)discard;}`;
// Little sprites that always face you: BBs, dust, smoke, sparks and beams
const PVS = `#version 300 es
precision highp float;layout(location=0) in vec2 q;layout(location=1) in vec4 a;layout(location=2) in vec4 b;layout(location=3) in vec4 d;uniform mat4 uVP;uniform vec3 uR,uU,uEye;out vec2 v;out vec4 c;flat out float k;out vec3 w;
void main(){vec3 p=a.xyz;float s=a.w;float len=length(d.xyz);if(len>0.){vec3 t=d.xyz/len,e=normalize(cross(t,normalize(uEye-p)));p+=t*(q.y*(len*.5+s))+e*q.x*s;}else p+=(uR*q.x+uU*q.y)*s;v=q;c=b;k=d.w;w=p;gl_Position=uVP*vec4(p,1.);}`;
const PFS = `#version 300 es
precision highp float;in vec2 v;in vec4 c;flat in float k;in vec3 w;out vec4 o;uniform float uT;uniform vec3 uAmb;uniform sampler2D uVis;uniform vec4 uVisR;${NOISE}
void main(){float r=length(v),a;vec3 C=c.rgb;float add=0.;
 if(k<.5){a=smoothstep(1.,.6,r);C*=uAmb*1.6*(.55+.6*max(0.,1.-length(v-vec2(-.3,.4))));}
 else if(k<1.5){float n=fb(v*1.6+w.xz*.35+vec2(uT*.12,-uT*.09));a=smoothstep(1.,.15,r+(n-.5)*.9);C*=uAmb*(.75+n*.7);}
 else if(k<2.5){a=exp(-r*r*4.)*(1.-smoothstep(.8,1.,r));add=1.;}
 else{a=smoothstep(1.,.0,abs(v.x));add=1.;}
 a*=c.a;if(uVisR.z>0.&&add<.5&&k>.5)C*=.4+.6*texture(uVis,(w.xz-uVisR.xy)/uVisR.zw).r;
 o=vec4(C*a,a*(1.-add));}`;
const QVS = `#version 300 es
out vec2 v;void main(){vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2);v=p;gl_Position=vec4(p*2.-1.,0,1);}`;
const BFS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uA;uniform vec2 uD;uniform float uB;void main(){vec3 s=vec3(0.);float g=0.;for(int i=-5;i<=5;i++){float k=exp(-float(i*i)/11.);vec3 c=texture(uA,v+uD*float(i)).rgb;if(uB>0.){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(uB,uB*1.9,l);}s+=c*k;g+=k;}o=vec4(s/g,1.);}`;
const CFS = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform sampler2D uA,uB;uniform vec2 uS;uniform float uT,uX,uFl;uniform vec3 uG;${NOISE}
vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){vec2 e=1./uS;vec3 c=texture(uA,v).rgb,b=(texture(uA,v+vec2(e.x,0)).rgb+texture(uA,v-vec2(e.x,0)).rgb+texture(uA,v+vec2(0,e.y)).rgb+texture(uA,v-vec2(0,e.y)).rgb)*.25;c=max(c+(c-b)*.35,0.);c+=texture(uB,v).rgb*.55;c*=uX*uG;c=aces(c);c=pow(c,vec3(1./2.2));float l=dot(c,vec3(.3,.55,.15));c=mix(vec3(l),c,1.12);c=mix(c,c*c*(3.-2.*c),.28);vec2 q=v-.5;c*=1.-dot(q,q)*.75;c+=(h1(v*uS+fract(uT)*91.)-.5)*.022;c=mix(c,vec3(1.),uFl);o=vec4(c,1.);}`;

const GL = {
  ok: false, q: 1, parts: [], pn: 0, items: [], t: 0,
  init(canvas) {
    this.cv = canvas; const gl = this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!gl) return false;
    this.hdr = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    const pr = (v, f) => { const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o)); gl.attachShader(p, o); } gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p)); const u = {}; for (let i = 0, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i < n; i++) { const k = gl.getActiveUniform(p, i).name.replace('[0]', ''); u[k] = gl.getUniformLocation(p, k); } return { p, u }; };
    this.P = { main: pr(VS, FS), depth: pr(DVS, DFS), part: pr(PVS, PFS), blur: pr(QVS, BFS), comp: pr(QVS, CFS) };
    this.none = gl.createVertexArray();
    const shadow = (n) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0); gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); return { t, f, n }; };
    this.sun = shadow(2048); this.spot = shadow(1024);
    this.white = this.tex(null, 1); this.sheet = this.white; this.map = this.white; this.vis = this.white;
    // sprites
    this.pmax = 2600; this.pd = new Float32Array(this.pmax * 12); this.pv = gl.createVertexArray(); gl.bindVertexArray(this.pv);
    const q = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, q); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.pb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferData(gl.ARRAY_BUFFER, this.pd.byteLength, gl.DYNAMIC_DRAW); for (let i = 0; i < 3; i++) { gl.enableVertexAttribArray(1 + i); gl.vertexAttribPointer(1 + i, 4, gl.FLOAT, false, 48, i * 16); gl.vertexAttribDivisor(1 + i, 1); }
    gl.bindVertexArray(null); this.ok = true; return true;
  },
  tex(src, linear, old) { const gl = this.gl, t = old || gl.createTexture(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); if (src) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, src); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 0, 0, 255])); const mip = linear === 'mip'; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); if (mip) { gl.generateMipmap(gl.TEXTURE_2D); const e = gl.getExtension('EXT_texture_filter_anisotropic'); if (e) gl.texParameteri(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4); } return t; },
  up(m) { // sends a finished shape to the graphics card
    const gl = this.gl, n = m.n, buf = new ArrayBuffer(n * 24), f = new Float32Array(buf), b = new Int8Array(buf), u = new Uint8Array(buf), v = m.v;
    for (let i = 0; i < n; i++) { const s = i * 14, d = i * 24; f[i * 6] = v[s]; f[i * 6 + 1] = v[s + 1]; f[i * 6 + 2] = v[s + 2]; for (let k = 0; k < 3; k++) b[d + 12 + k] = clamp(Math.round((v[s + 3 + k] || 0) * 127), -127, 127); for (let k = 0; k < 4; k++) { u[d + 16 + k] = clamp(v[s + 6 + k], 0, 255); u[d + 20 + k] = v[s + 10 + k]; } }
    const a = gl.createVertexArray(), vb = gl.createBuffer(), ib = gl.createBuffer(); gl.bindVertexArray(a); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, buf, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 24, 0); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 3, gl.BYTE, true, 24, 12); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.UNSIGNED_BYTE, true, 24, 16); gl.enableVertexAttribArray(3); gl.vertexAttribPointer(3, 4, gl.UNSIGNED_BYTE, false, 24, 20);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint32Array(m.i), gl.STATIC_DRAW); gl.bindVertexArray(null); return { a, n: m.i.length, free: () => { gl.deleteVertexArray(a); gl.deleteBuffer(vb); gl.deleteBuffer(ib); } };
  },
  size(w, h) {
    const gl = this.gl, c = this.cv; w = Math.max(16, w | 0); h = Math.max(16, h | 0); if (this.w === w && this.h === h) return; this.w = c.width = w; this.h = c.height = h;
    if (this.fb) { for (const k of ['ms', 'rs', 'b1', 'b2']) { gl.deleteFramebuffer(this.fb[k].f); if (this.fb[k].t) gl.deleteTexture(this.fb[k].t); for (const r of this.fb[k].r || []) gl.deleteRenderbuffer(r); } }
    const F = this.hdr ? gl.RGBA16F : gl.RGBA8, mk = (W, H) => { const t = gl.createTexture(), f = gl.createFramebuffer(); gl.activeTexture(gl.TEXTURE7); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, F, W, H); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, W, H }; };
    const f = gl.createFramebuffer(), r = [gl.createRenderbuffer(), gl.createRenderbuffer()], sm = Math.min(4, gl.getInternalformatParameter(gl.RENDERBUFFER, F, gl.SAMPLES)[0] || 0); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.bindRenderbuffer(gl.RENDERBUFFER, r[0]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, F, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, r[0]); gl.bindRenderbuffer(gl.RENDERBUFFER, r[1]); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, sm, gl.DEPTH_COMPONENT24, w, h); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, r[1]);
    this.fb = { ms: { f, r }, rs: mk(w, h), b1: mk(w >> 2 || 1, h >> 2 || 1), b2: mk(w >> 2 || 1, h >> 2 || 1) };
  },
  begin() { this.items.length = 0; this.pn = 0; this.lights = []; this.spots = []; },
  draw(mesh, m, o = {}) { this.items.push({ mesh, m: m || M4.id(), ...o }); },
  // kind: 0 solid ball, 1 smoke, 2 glow, 3 beam. dx, dy, dz stretch it into a streak
  spr(x, y, z, s, r, g, b, a, kind = 0, dx = 0, dy = 0, dz = 0) { if (this.pn >= this.pmax) return; this.pd.set([x, y, z, s, r, g, b, a, dx, dy, dz, kind], this.pn++ * 12); },
  // s: eye, at, fov, sun, sunC, sky, gnd, focus [x,z], reach, map, mapR, vis, visR, ground, me, exposure, grade, flash
  render(s) {
    const gl = this.gl, asp = this.w / this.h, up = s.up || [0, 1, 0], proj = M4.persp(s.fov, asp, s.near || .5, s.far || 160), VP = this.VP = M4.mul(proj, M4.look(s.eye, s.at, up)), U3 = (l, v) => l && gl.uniform3fv(l, v);
    const sun = V.norm(s.sun), rc = s.reach; let fx = s.focus[0], fz = s.focus[1]; const lv0 = M4.look(sun, [0, 0, 0], Math.abs(sun[1]) > .98 ? [0, 0, -1] : [0, 1, 0]), t = 2 * rc / this.sun.n, p = M4.pt(lv0, fx, 0, fz); lv0[12] = -Math.round(p[0] / t) * t; lv0[13] = -Math.round(p[1] / t) * t; lv0[14] = -p[2] ; const L = M4.mul(M4.ortho(rc, rc, -rc * 1.6, rc * 1.6), lv0);
    const depth = (sh, vp, skip) => { gl.bindFramebuffer(gl.FRAMEBUFFER, sh.f); gl.viewport(0, 0, sh.n, sh.n); gl.clear(gl.DEPTH_BUFFER_BIT); const P = this.P.depth; gl.useProgram(P.p); gl.uniformMatrix4fv(P.u.uVP, false, vp); gl.uniform1f(P.u.uT, this.t); for (const i of this.items) { if (i.noShadow || i === skip || i.own && sh === this.spot || i.fade < .5) continue; gl.uniformMatrix4fv(P.u.uM, false, i.m); gl.bindVertexArray(i.mesh.a); gl.drawElements(gl.TRIANGLES, i.mesh.n, gl.UNSIGNED_INT, 0); } };
    gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE); gl.depthMask(true); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.6, 3); for (const i of [0, 1, 2, 3, 4]) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, null); } depth(this.sun, L);
    let F = M4.id(); const S0 = this.spots[0]; if (S0 && S0.sh) { F = M4.mul(M4.persp(Math.acos(S0.cos) * 2.1, 1, .25, S0.r), M4.look(S0.p, [S0.p[0] + S0.d[0], S0.p[1] + S0.d[1], S0.p[2] + S0.d[2]], [0, 1, 0])); depth(this.spot, F); } else { gl.bindFramebuffer(gl.FRAMEBUFFER, this.spot.f); gl.clear(gl.DEPTH_BUFFER_BIT); }
    gl.disable(gl.POLYGON_OFFSET_FILL);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb.ms.f); gl.viewport(0, 0, this.w, this.h); gl.clearColor(...(s.clear || [.02, .02, .025]), 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const P = this.P.main, u = P.u; gl.useProgram(P.p); gl.uniformMatrix4fv(u.uVP, false, VP); gl.uniformMatrix4fv(u.uL, false, L); gl.uniformMatrix4fv(u.uF, false, F); gl.uniform1f(u.uT, this.t);
    [[this.sun.t, 'uSh'], [this.spot.t, 'uFS'], [s.map || this.white, 'uMap'], [s.vis || this.white, 'uVis'], [this.sheet, 'uSheet']].forEach(([x, k], i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); gl.uniform1i(u[k], i); });
    U3(u.uEye, s.eye); U3(u.uSun, sun); U3(u.uSunC, s.sunC); U3(u.uSky, s.sky); U3(u.uGnd, s.gnd); U3(u.uMe, s.me || [999, 0, 999]); gl.uniform4fv(u.uMapR, s.mapR || [0, 0, 0, 0]); gl.uniform4fv(u.uVisR, s.visR || [0, 0, 0, 0]); gl.uniform1i(u.uGk, s.ground | 0); gl.uniform1f(u.uGloss, s.gloss ?? 1);
    const li = this.lights.slice(0, 10), sl = this.spots.slice(0, 4); gl.uniform1i(u.uPn, li.length); if (li.length) { gl.uniform4fv(u.uPl, li.flatMap((q) => [...q.p, q.r])); gl.uniform4fv(u.uPc, li.flatMap((q) => [...q.c, 1])); } gl.uniform1i(u.uSn, sl.length); if (sl.length) { gl.uniform4fv(u.uSpP, sl.flatMap((q) => [...q.p, q.r])); gl.uniform4fv(u.uSpD, sl.flatMap((q) => [...q.d, q.cos])); gl.uniform3fv(u.uSpC, sl.flatMap((q) => q.c)); }
    gl.enable(gl.SAMPLE_ALPHA_TO_COVERAGE); const dc = [.05, .07, .03, .1, .1, .05, .03, .03, .02]; for (const i of this.items) { gl.uniformMatrix4fv(u.uM, false, i.m); gl.uniform1f(u.uFade, i.fade ?? 1); U3(u.uTint, i.tint || [.5, .1, .1]); gl.uniform3fv(u.uCam, i.camo ? i.camo.flat() : dc); gl.bindVertexArray(i.mesh.a); gl.drawElements(gl.TRIANGLES, i.mesh.n, gl.UNSIGNED_INT, 0); }
    gl.disable(gl.SAMPLE_ALPHA_TO_COVERAGE); if (this.pn) { const Q = this.P.part, z = V.norm(V.sub(s.eye, s.at)), r = V.norm(V.cross(up, z)), y = V.cross(z, r); gl.useProgram(Q.p); gl.uniformMatrix4fv(Q.u.uVP, false, VP); U3(Q.u.uR, r); U3(Q.u.uU, y); U3(Q.u.uEye, s.eye); U3(Q.u.uAmb, [0, 1, 2].map((k) => s.sky[k] + s.sunC[k] * .45)); gl.uniform1f(Q.u.uT, this.t); gl.uniform1i(Q.u.uVis, 3); gl.uniform4fv(Q.u.uVisR, s.visR || [0, 0, 0, 0]); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.bindVertexArray(this.pv); gl.bindBuffer(gl.ARRAY_BUFFER, this.pb); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pd.subarray(0, this.pn * 12)); gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.pn); gl.disable(gl.BLEND); gl.depthMask(true); }
    gl.bindVertexArray(this.none); gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.fb.ms.f); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.fb.rs.f); gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
    const pass = (P2, src, dst, x, y, b) => { gl.useProgram(P2.p); gl.bindFramebuffer(gl.FRAMEBUFFER, dst.f); gl.viewport(0, 0, dst.W, dst.H); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, src.t); gl.uniform1i(P2.u.uA, 5); gl.uniform2f(P2.u.uD, x, y); gl.uniform1f(P2.u.uB, b); gl.drawArrays(gl.TRIANGLES, 0, 3); };
    const B = this.fb.b1; pass(this.P.blur, this.fb.rs, this.fb.b1, 1.4 / B.W, 0, s.bloom || 1.3); pass(this.P.blur, this.fb.b1, this.fb.b2, 0, 1.4 / B.H, 0); pass(this.P.blur, this.fb.b2, this.fb.b1, 2.6 / B.W, 0, 0); pass(this.P.blur, this.fb.b1, this.fb.b2, 0, 2.6 / B.H, 0);
    const C = this.P.comp; gl.useProgram(C.p); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, this.fb.rs.t); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, this.fb.b2.t); gl.uniform1i(C.u.uA, 5); gl.uniform1i(C.u.uB, 6); gl.uniform2f(C.u.uS, this.w, this.h); gl.uniform1f(C.u.uT, this.t % 10); gl.uniform1f(C.u.uX, s.exposure || 1); U3(C.u.uG, s.grade || [1, 1, 1]); gl.uniform1f(C.u.uFl, s.flash || 0); gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, null); gl.activeTexture(gl.TEXTURE6); gl.bindTexture(gl.TEXTURE_2D, null);
  },
  // where a spot in the world lands on the screen (0 to 1), and the spot at height y under a screen point
  toScreen(x, y, z) { const p = M4.pt(this.VP, x, y, z); return [p[0] * .5 + .5, .5 - p[1] * .5]; },
  toWorld(u, v, y) { const I = M4.inv(this.VP), a = M4.pt(I, u * 2 - 1, 1 - v * 2, -1), b = M4.pt(I, u * 2 - 1, 1 - v * 2, 1), t = (y - a[1]) / (b[1] - a[1]); return [mix(a[0], b[0], t), mix(a[2], b[2], t)]; },
};
