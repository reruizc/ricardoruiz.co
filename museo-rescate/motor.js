/* Motor del museo de la Ley de Rescate: salas, paneles dibujados, caminar, tocar.
   El contenido vive en salas.js; aquí no hay ni una cifra.
   Al tocar este archivo o salas.js, subir el ?v= en ley-de-rescate-museo.html. */
import * as THREE from './three.module.min.js';
export { THREE };

export const TACTIL = matchMedia('(pointer:coarse)').matches;
export const COL = { papel: '#f0f0f0', tinta: '#14161c', grafito: '#2b2d31', cauce: '#1ffce3', teal: '#008074', rojo: '#c8553d', ambar: '#d9a441', gris: '#b9bec8' };
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const PI = Math.PI, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), $ = s => document.querySelector(s);
const FUENTE = "'HN','Helvetica Neue',Helvetica,Arial,sans-serif";

/* ───────── texturas hechas en lienzo ───────── */
function lienzo(w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); return c; }
function texLienzo(c, rep) { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(...rep); } return t; }
let semilla = 7; export const azar = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
const cPiso = osc => lienzo(512, 512, (g, w, h) => {
  g.fillStyle = osc ? '#3a3c41' : '#b3b1aa'; g.fillRect(0, 0, w, h);
  for (let i = 0; i < 2600; i++) { const a = azar() * .05, r = azar() * 2.2 + .4; g.fillStyle = azar() > .5 ? `rgba(255,255,255,${a})` : `rgba(0,0,0,${a})`; g.beginPath(); g.arc(azar() * w, azar() * h, r, 0, 7); g.fill(); }
  for (let i = 0; i < 26; i++) { const x = azar() * w, y = azar() * h, r = 60 + azar() * 130, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, azar() > .5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.045)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.strokeStyle = osc ? 'rgba(0,0,0,.4)' : 'rgba(0,0,0,.16)'; g.lineWidth = 2; g.strokeRect(0, 0, w, h);
});
const cMuro = lienzo(8, 256, (g, w, h) => { const q = g.createLinearGradient(0, 0, 0, h); q.addColorStop(0, '#fff'); q.addColorStop(.45, '#f3f3f3'); q.addColorStop(.93, '#d6d6d6'); q.addColorStop(1, '#a9a9a9'); g.fillStyle = q; g.fillRect(0, 0, w, h); });
const cHaz = lienzo(128, 128, (g, w, h) => { const q = g.createRadialGradient(w / 2, h * .42, 0, w / 2, h * .5, w / 2); q.addColorStop(0, 'rgba(255,250,240,.5)'); q.addColorStop(.6, 'rgba(255,250,240,.14)'); q.addColorStop(1, 'rgba(255,250,240,0)'); g.fillStyle = q; g.fillRect(0, 0, w, h); });

const cPie = lienzo(128, 128, (g, w, h) => { g.filter = 'blur(13px)'; g.fillStyle = '#000'; g.fillRect(26, 26, w - 52, h - 52); });

/* ───────── maqueta de texto: bloques apilados que se achican hasta caber ───────── */
const ESTILO = { k: [.062, 700, 1.35], h: [.17, 700, 1.08], h2: [.125, 700, 1.15], n: [.52, 700, .98], p: [.088, 400, 1.42], b: [.088, 700, 1.42], f: [.052, 400, 1.35] };
export function maqueta(g, W, H, bloques, o = {}) {
  const S = o.S, osc = o.osc, m = (o.margen ?? .1) * S, ancho = W - 2 * m, cen = o.centro;
  const base = { k: osc ? COL.cauce : COL.teal, h: osc ? '#fff' : COL.tinta, h2: osc ? '#fff' : COL.tinta, n: osc ? COL.cauce : COL.teal, p: osc ? '#dfe3e8' : '#3b414d', b: osc ? '#fff' : COL.tinta, f: osc ? '#9aa1ac' : '#667085' };
  const M = o.crece ? 24 : 14;      // con fondo propio la letra crece hasta llenar el panel
  for (let k = o.crece ? 1.9 : 1, vez = 0; vez < M; vez++, k *= .93) {
    const L = []; let alto = 0;
    for (const b of bloques) {
      if (b.t === 'esp') { L.push({ esp: b.v * S * k }); alto += b.v * S * k; continue; }
      if (b.t === 'raya') { L.push({ raya: b.c || base.k }); alto += .07 * S * k; continue; }
      const [tam, peso, inter] = ESTILO[b.t], a = (b.s2 || tam) * S * k; g.font = `${peso} ${a}px ${FUENTE}`;
      const txt = b.t === 'k' ? String(b.s).toUpperCase() : String(b.s); let linea = '';
      for (const w of txt.split(' ')) { const t = linea ? linea + ' ' + w : w; if (linea && g.measureText(t).width > ancho) { L.push({ s: linea, a, peso, inter, c: b.c || base[b.t] }); alto += a * inter; linea = w; } else linea = t; }
      L.push({ s: linea, a, peso, inter, c: b.c || base[b.t] }); alto += a * inter; L.push({ esp: a * .28 }); alto += a * .28;
    }
    if (alto > H - 2 * m && vez < M - 1) continue;
    let y = o.abajo ? H - m - alto : o.medio ? (H - alto) / 2 : m; g.textAlign = cen ? 'center' : 'left'; g.textBaseline = 'alphabetic';
    for (const l of L) {
      if (l.esp) { y += l.esp; continue; }
      if (l.raya) { g.fillStyle = l.raya; g.fillRect(cen ? W / 2 - .18 * S : m, y + .012 * S * k, .36 * S, Math.max(2, .016 * S)); y += .07 * S * k; continue; }
      g.font = `${l.peso} ${l.a}px ${FUENTE}`; g.fillStyle = l.c; g.fillText(l.s, cen ? W / 2 : m, y + l.a * .86); y += l.a * l.inter;
    }
    return y;
  }
}

/* ───────── escena ───────── */
export class Museo {
  constructor(canvas) {
    this.canvas = canvas;
    const R = this.R = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    R.setPixelRatio(Math.min(devicePixelRatio || 1, TACTIL ? 1.5 : 2)); R.toneMapping = THREE.NeutralToneMapping; R.toneMappingExposure = 1.02;
    R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
    const E = this.escena = new THREE.Scene(); E.background = new THREE.Color('#15171a'); E.fog = new THREE.Fog('#15171a', 30, 62);
    this.cam = new THREE.PerspectiveCamera(64, 1, .06, 90); this.cam.rotation.order = 'YXZ';
    E.add(new THREE.HemisphereLight(0xffffff, 0xd8d2c8, 1.12));
    this.salas = []; this.obras = []; this.caminable = []; this.choques = []; this.tarimas = []; this._h = 0; this.pulso = []; this.lazos = []; this.cola = [];
    this.pos = { x: 0, z: -1.6, y: 1.62, yaw: 0, pitch: 0 }; this.vel = { x: 0, z: 0 }; this.teclas = new Set(); this.pal = { x: 0, y: 0 };
    this.destino = null; this.foco = null; this.atasco = 0; this.dentro = false; this.actual = -1; this.alCambiar = () => {}; this.alTocar = () => {};
    const tp = cPiso(false), tpo = cPiso(true);
    this.mat = {
      piso: c => new THREE.MeshStandardMaterial({ map: texLienzo(tp), color: c || '#ffffff', roughness: .55, metalness: 0, envMapIntensity: .16 }),
      pisoOsc: () => new THREE.MeshStandardMaterial({ map: texLienzo(tpo), roughness: .5, envMapIntensity: .16 }),
      muro: c => new THREE.MeshStandardMaterial({ map: texLienzo(cMuro), color: c, roughness: .95, envMapIntensity: .2, emissive: c, emissiveIntensity: .12 }),
      liso: (c, r = .75, m = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, envMapIntensity: m ? 1.2 : .2 }),
      luz: c => new THREE.MeshBasicMaterial({ color: c, toneMapped: false }),
      vidrio: (c = '#ffffff', op = .16) => new THREE.MeshStandardMaterial({ color: c, transparent: true, opacity: op, roughness: .05, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
    };
    this.entorno();
  }
  entorno() {                        // un cuarto blanco con dos claraboyas: lo que reflejan los metales y el vidrio
    const s = new THREE.Scene(); s.add(new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: '#8e9196', side: THREE.BackSide })));
    for (const x of [-4, 4]) { const p = new THREE.Mesh(new THREE.BoxGeometry(2, .2, 16), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 6) })); p.position.set(x, 4.8, 0); s.add(p); }
    const pm = new THREE.PMREMGenerator(this.R); this.escena.environment = pm.fromScene(s, .03).texture; pm.dispose();
  }
  sol() {
    const B = [1e9, -1e9, 1e9, -1e9]; for (const s of this.salas) { B[0] = Math.min(B[0], s.x0 - s.w / 2); B[1] = Math.max(B[1], s.x0 + s.w / 2); B[2] = Math.min(B[2], s.z0 - s.d); B[3] = Math.max(B[3], s.z0); } this.borde = B;
    const l = this.luz = new THREE.DirectionalLight(0xfff8ee, 1.75), cx = (B[0] + B[1]) / 2, cz = (B[2] + B[3]) / 2, mz = (B[3] - B[2]) / 2 + 2, mx = (B[1] - B[0]) / 2 + 1;
    l.position.set(cx + 33, 50.6, cz); l.target.position.set(cx, 0, cz); l.castShadow = true; const c = l.shadow.camera;
    c.left = -mz; c.right = mz; c.top = mx * .9 + 2; c.bottom = -mx * .9 - 2; c.near = 60.4 - mx * .56 - 10; c.far = 60.4 + mx * .56 + 4;
    const max = this.R.capabilities.maxTextureSize; l.shadow.mapSize.set(Math.min(max, TACTIL ? 4096 : 8192), TACTIL ? 2048 : 4096); l.shadow.bias = -.0012; l.shadow.normalBias = .03; l.shadow.radius = 2.5;
    l.shadow.autoUpdate = false; this.escena.add(l, l.target);
  }
  sombras() { for (const s of this.salas) s.g.visible = true; this.luz.shadow.needsUpdate = true; this._sombra = 2; }

  /* ───────── levantar las salas según el plano: cada una trae su esquina (x0, z0) y los pasos dicen qué puerta va con cuál ───────── */
  levanta(defs, plano) {
    defs.forEach((d, i) => this.salas.push(new Sala(this, d, i, d.z0, d.x0))); this.sol(); const n = defs.length;
    this.pasos = plano.pasos.map(([a, ma, ua, b, mb, ub]) => {
      const A = this.salas[a], B = this.salas[b], p0 = A.boca(ma, ua), p1 = B.boca(mb, ub), za = ma === 'fondo' || ma === 'frente', zb = mb === 'fondo' || mb === 'frente'; let m = [];
      if (za && zb) { if (Math.abs(p0[0] - p1[0]) > .02) { const z = (p0[1] + p1[1]) / 2; m = [[p0[0], z], [p1[0], z]]; } } else if (!za && !zb) { if (Math.abs(p0[1] - p1[1]) > .02) { const x = (p0[0] + p1[0]) / 2; m = [[x, p0[1]], [x, p1[1]]]; } } else m = [za ? [p0[0], p1[1]] : [p1[0], p0[1]]];
      A.vanos.push({ muro: ma, u: ua, a: b }); B.vanos.push({ muro: mb, u: ub, a }); return { a, b, pts: [p0, ...m, p1] };
    });
    this.dist = [...Array(n).keys()].map(i => { const D = Array(n).fill(9); D[i] = 0; for (const q = [i]; q.length;) { const k = q.shift(); for (const v of this.salas[k].vanos) if (D[v.a] > D[k] + 1) { D[v.a] = D[k] + 1; q.push(v.a); } } return D; });
    for (const s of this.salas) { s.casco(); this.caminable.push([s.x0 - s.w / 2 + .5, s.x0 + s.w / 2 - .5, s.z0 - s.d + .5, s.z0 - .5]); }
    this.pasos.forEach(p => this.pasillo(p)); for (const s of this.salas) s.def.arma(s);
    this.salas.forEach(s => { if (s.def.asc) s.ascensor(); }); this.lazos.push((dt, p) => this.puertas(dt, p));
    const paso = (a, b) => { const p = this.pasos.find(q => (q.a === a && q.b === b) || (q.a === b && q.b === a)); return p.a === a ? p.pts : [...p.pts].reverse(); };
    this.rio(plano.rio.map(({ s, ini, fin }) => { const P = [], L = k => (this.salas[k].def.rio || []).map(q => [this.salas[k].x0 + q[0], this.salas[k].z0 + q[1]]), W = (k, q) => [this.salas[k].x0 + q[0], this.salas[k].z0 + q[1]]; s.forEach((k, j) => { if (j) P.push(...paso(s[j - 1], k)); if (!j) { if (ini) P.push(W(k, ini)); else P.push(W(k, [0, -1]), ...L(k)); } else if (j === s.length - 1 && fin) P.push(W(k, fin)); else P.push(...L(k)); }); return P; }));
  }
  /* corredor: una tira de 3 m por el eje, con piso, muros y cielo. Las esquinas se arman en cuadrícula, sin muro donde hay puerta */
  pasillo(p) {
    const A2 = 1.5, HP = 3.3, P = p.pts, n = P.length, rc = [], G = p.g = new THREE.Group(); this.escena.add(G);
    for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], x = Math.abs(a[0] - b[0]) > Math.abs(a[1] - b[1]), e0 = i ? A2 : 0, e1 = i < n - 2 ? A2 : 0, dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]); const q = x ? [[a[0] - dx * e0, b[0] + dx * e1], [a[1] - A2, a[1] + A2]] : [[a[0] - A2, a[0] + A2], [a[1] - dz * e0, b[1] + dz * e1]]; q.forEach(v => v.sort((u, w) => u - w)); rc.push([...q[0], ...q[1], x]);
      const c = .42, ex0 = i ? -A2 + c : .85, ex1 = i < n - 2 ? -A2 + c : .85, r = x ? [Math.min(a[0] - dx * (i ? A2 - c : .85), b[0] + dx * (i < n - 2 ? A2 - c : .85)), Math.max(a[0] - dx * (i ? A2 - c : .85), b[0] + dx * (i < n - 2 ? A2 - c : .85)), a[1] - A2 + c, a[1] + A2 - c] : [a[0] - A2 + c, a[0] + A2 - c, Math.min(a[1] - dz * (i ? A2 - c : .85), b[1] + dz * (i < n - 2 ? A2 - c : .85)), Math.max(a[1] - dz * (i ? A2 - c : .85), b[1] + dz * (i < n - 2 ? A2 - c : .85))]; this.caminable.push(r); }
    const un = a => [...new Set(a.map(v => +v.toFixed(3)))].sort((u, w) => u - w), X = un(rc.flatMap(q => [q[0], q[1]])), Z = un(rc.flatMap(q => [q[2], q[3]])), hay = (i, j) => { if (i < 0 || j < 0 || i >= X.length - 1 || j >= Z.length - 1) return false; const x = (X[i] + X[i + 1]) / 2, z = (Z[j] + Z[j + 1]) / 2; return rc.some(q => x > q[0] && x < q[1] && z > q[2] && z < q[3]); };
    const boca = (x, z) => [P[0], P[n - 1]].some(q => Math.abs(q[0] - x) < 1.6 && Math.abs(q[1] - z) < 1.6 && (Math.abs(q[0] - x) < .01 || Math.abs(q[1] - z) < .01)), v0 = [], uv = [], ix = [], cl = [];
    const cara = (a, b, c, d, k0, k1) => { const s = v0.length / 3; for (const [q, k] of [[a, k0], [b, k0], [c, k1], [d, k1]]) { v0.push(...q); cl.push(k, k, k); } ix.push(s, s + 1, s + 2, s, s + 2, s + 3); };
    const muro = (x0, z0, x1, z1) => { if (boca((x0 + x1) / 2, (z0 + z1) / 2)) return; for (const [y0, y1, k0, k1] of [[0, .5, .2, .42], [.5, 2.4, .42, .72], [2.4, HP, .72, .5]]) cara([x0, y0, z0], [x1, y0, z1], [x1, y1, z1], [x0, y1, z0], k0, k1); };
    const pisos = []; for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < Z.length - 1; j++) if (hay(i, j)) { const [a, b, c, d] = [X[i], X[i + 1], Z[j], Z[j + 1]]; pisos.push([a, b, c, d]); cara([a, HP, c], [b, HP, c], [b, HP, d], [a, HP, d], .3, .3); if (!hay(i - 1, j)) muro(a, d, a, c); if (!hay(i + 1, j)) muro(b, c, b, d); if (!hay(i, j - 1)) muro(a, c, b, c); if (!hay(i, j + 1)) muro(b, d, a, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v0, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3)); g.setIndex(ix); G.add(new THREE.Mesh(g, this._mp || (this._mp = new THREE.MeshBasicMaterial({ color: '#5a626c', vertexColors: true, side: THREE.DoubleSide }))));
    if (!this._mpi) { const m = this.mat.pisoOsc(); this._mpi = new THREE.MeshBasicMaterial({ map: m.map, color: '#8d949c' }); m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; }
    for (const [a, b, c, d] of pisos) { const f = new THREE.PlaneGeometry(b - a, d - c), u = f.attributes.uv; for (let k = 0; k < 4; k++) u.setXY(k, (u.getX(k) * (b - a) + a) / 4, (u.getY(k) * (d - c) + c) / 4); const q = new THREE.Mesh(f, this._mpi); q.rotation.x = -PI / 2; q.position.set((a + b) / 2, 0, (c + d) / 2); q.userData.piso = true; G.add(q); this.salas[p.a].golpe.push(q); this.salas[p.b].golpe.push(q); }
    for (let i = 0; i < n - 1; i++) { const a = P[i], b = P[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < 1.2) continue; const q = new THREE.Mesh(new THREE.BoxGeometry(.1, .04, l - (i ? 0 : .5)), this.mat.luz('#fff0da')); q.position.set((a[0] + b[0]) / 2, HP - .03, (a[1] + b[1]) / 2); if (Math.abs(b[0] - a[0]) > .1) q.rotation.y = PI / 2; G.add(q); }
  }
  rio(cauces) {                      // el cauce: cintas de luz en el piso; se abre donde el plano se abre
    const P = [], U = [], I = [], an = .34; this._cauces = [];
    for (const pts of cauces) { const c = new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p[0], .014 + this._cauces.length * .0012, p[1])), false, 'centripetal'), n = Math.round(c.getLength() * 3), b = P.length / 3; this._cauces.push(c);
      for (let i = 0; i <= n; i++) { const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), nx = -d.z, nz = d.x, l = c.getLength() * t; P.push(p.x + nx * an, p.y, p.z + nz * an, p.x - nx * an, p.y, p.z - nz * an); U.push(0, l, 1, l); if (i < n) { const a = b + i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 }, f: { value: 0 } },
      vertexShader: 'varying vec2 u;varying float d;void main(){u=uv;vec4 p=modelViewMatrix*vec4(position,1.);d=-p.z;gl_Position=projectionMatrix*p;}',
      fragmentShader: 'varying vec2 u;varying float d;uniform float t;uniform float f;void main(){float b=1.-abs(u.x*2.-1.);float o=sin(u.y*1.7-t*1.5+sin(u.x*7.+u.y*.6)*1.3)*.5+.5;float h=sin(u.y*5.3-t*2.6+u.x*9.)*.5+.5;vec3 c=mix(vec3(0.,.42,.38),vec3(.12,.99,.89),o*.75+h*.25);vec3 w=.55+.45*cos(u.y*.9-t*3.+vec3(0.,2.1,4.2));c=mix(c,w,f);float a=smoothstep(0.,.35,b)*(.62+.34*o)*(1.-smoothstep(26.,58.,d));gl_FragColor=vec4(c,a);}' });
    const r = new THREE.Mesh(g, m); r.renderOrder = 2; this._rio = r; this.escena.add(r); this.lazos.push(dt => m.uniforms.t.value += dt);
  }

  /* ───────── caminar ───────── */
  libre(x, z, R = .34) { return this.caminable.some(c => x >= c[0] && x <= c[1] && z >= c[2] && z <= c[3]) && !this.choques.some(c => x > c[0] - R && x < c[1] + R && z > c[2] - R && z < c[3] + R); }
  cerca(x, z) {
    if (this.libre(x, z)) return [x, z];
    let m = null, md = 1e9;
    for (let r = .15; r < 4 && !m; r += .15) for (let k = 0; k < 28; k++) { const a = k / 28 * PI * 2, px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r, d = r; if (d < md && this.libre(px, pz)) { md = d; m = [px, pz]; } }
    return m || [this.pos.x, this.pos.z];
  }
  recto(a, b) { const d = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(d / .12); for (let k = 1; k <= n; k++) { const t = k / n; if (!this.libre(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return false; } return true; }
  ruta(b) { return this.ruta0(b, .43) || this.ruta0(b, .34) || [b]; }
  ruta0(b, R) {                          // rodear pedestales: búsqueda en cuadrícula y luego se estiran los tramos rectos
    const a = [this.pos.x, this.pos.z]; if (this.recto(a, b)) return [b];
    const P = .3, x0 = Math.min(a[0], b[0]) - 12, z0 = Math.min(a[1], b[1]) - 8, nx = Math.ceil((Math.abs(a[0] - b[0]) + 24) / P), nz = Math.ceil((Math.abs(a[1] - b[1]) + 16) / P), N = nx * nz, ven = new Int32Array(N).fill(-1), id = (x, z) => Math.round((x - x0) / P) + Math.round((z - z0) / P) * nx, xz = k => [x0 + (k % nx) * P, z0 + Math.floor(k / nx) * P];
    const ini = id(...a), fin = id(...b), q = [ini]; ven[ini] = ini;
    for (let h = 0; h < q.length; h++) { const k = q[h]; if (k === fin) break; const cx = k % nx; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { if (cx + dx < 0 || cx + dx >= nx) continue; const v = k + dx + dz * nx; if (v < 0 || v >= N || ven[v] >= 0) continue; if (v !== fin && !this.libre(...xz(v), R)) continue; ven[v] = k; q.push(v); } }
    if (ven[fin] < 0) return null;
    const c = [b]; for (let k = ven[fin]; k !== ini; k = ven[k]) c.unshift(xz(k));
    const out = []; let p = a, i = 0; while (i < c.length) { let j = c.length - 1; while (j > i && !this.recto(p, c[j])) j--; out.push(c[j]); p = c[j]; i = j + 1; } return out;
  }
  /* ───────── ascensores: una cabina detrás del muro de cada sala, todas iguales ───────── */
  texAsc() {
    if (this._ta) return this._ta; const T = {}, C = this.carteles, mate = (w, h, f, px = 300) => { const c = document.createElement('canvas'); c.width = Math.round(w * px); c.height = Math.round(h * px); const t = texLienzo(c), q = { t, pinta: () => { f(c.getContext('2d'), c.width, c.height, px); t.needsUpdate = true; }, m: new THREE.MeshBasicMaterial({ map: t, toneMapped: false }) }; q.pinta(); return q; };
    const acero = (g, W, H, s) => { const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#c3c7cc'); q.addColorStop(.35, '#a3a8af'); q.addColorStop(1, '#6d727a'); g.fillStyle = q; g.fillRect(0, 0, W, H); for (let i = 0; i < 500; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.04)'; g.fillRect(azar() * W, 0, 1 + azar() * 1.5, H); } const b = g.createLinearGradient(0, 0, W, 0); b.addColorStop(0, 'rgba(0,0,0,.35)'); b.addColorStop(.12, 'rgba(0,0,0,0)'); b.addColorStop(.88, 'rgba(0,0,0,0)'); b.addColorStop(1, 'rgba(0,0,0,.35)'); g.fillStyle = b; g.fillRect(0, 0, W, H); };
    T.acero = mate(3, 2.9, acero, 160); T.hoja = mate(.93, 2.86, acero, 220);
    T.piso = mate(3, 3.4, (g, W, H) => { g.fillStyle = '#3b3f45'; g.fillRect(0, 0, W, H); for (let i = 0; i < 1500; i++) { g.fillStyle = azar() > .5 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.1)'; g.fillRect(azar() * W, azar() * H, 2, 2); } const q = g.createRadialGradient(W / 2, H / 2, W * .2, W / 2, H / 2, W * .75); q.addColorStop(0, 'rgba(255,245,225,.16)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = q; g.fillRect(0, 0, W, H); }, 150);
    T.techo = mate(3, 3.4, (g, W, H) => { g.fillStyle = '#24262a'; g.fillRect(0, 0, W, H); g.shadowColor = '#fff3dc'; g.shadowBlur = 60; g.fillStyle = '#fffaf0'; g.fillRect(W * .2, H * .2, W * .6, H * .6); }, 120);
    T.cauce = mate(2.4, 2.07, C.cauce); T.rr = mate(2.4, 2.07, C.rr); T.tab = mate(1.4, 2.4, C.tablero); T.piso2 = mate(1.1, .3, C.pantalla); T.rot = mate(.86, .26, C.rotulo); T.llama = mate(.24, .56, C.llama, 520); T.reloj = mate(1.24, 1.24, C.media, 420);
    T.marmol = mate(1, 3, (g, W, H) => { g.fillStyle = '#2c3034'; g.fillRect(0, 0, W, H); for (let i = 0; i < 46; i++) { let x = azar() * W, y = azar() * H; g.strokeStyle = `rgba(${azar() > .25 ? '225,232,235' : '31,252,227'},${.04 + azar() * .12})`; g.lineWidth = .5 + azar() * 2; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 7; k++) { x += (azar() - .5) * W * .4; y += azar() * H * .07; g.lineTo(x, y); } g.stroke(); } }, 200);
    this.pintaTablero = T.tab.pinta; this.pisoAscensor = t => { this._piso = t; T.piso2.pinta(); }; return this._ta = T;
  }
  precarga(i) { const s = this.salas[i]; if (s.def.luz && this.luzBase && !s._pl) { s._pl = 1; aplicaLuz(this, s, this.luzBase); } }
  puertas(dt) { const s = this.salas[this.actual], a = s && s.asc; for (const x of this.salas) if (x.asc && x !== s && x.asc.ab) { x.asc.ab = 0; x.asc.mueve(); } if (!a) return; const p = this.pos, c = a.local(p.x, p.z), cer = !this.viaje && Math.hypot(c[0], c[1]) < (c[1] < 0 ? 4 : 4.1); const ab = Math.max(0, Math.min(1, a.ab + (cer ? dt : -dt) * 1.15)); if (ab !== a.ab) { a.ab = ab; a.mueve(); } a.luces(dt, !!this.viaje && ab < .02); a.fachada(); }
  camina(q) { this.cola = this.ruta(q); const s = this.cola.shift(); this.destino = { x: s[0], z: s[1] }; this.atasco = 0; }
  ir(i, sinMirar) {                  // saltar a la entrada de una sala
    const s = this.salas[clamp(i, 0, this.salas.length - 1)], e = s.vanos.find(v => v.muro === 'frente'), q = this.cerca(s.x0 + (e ? e.u : 0), s.z0 - 1.1);
    this.pos.x = q[0]; this.pos.z = q[1]; this.vel.x = this.vel.z = 0; this.destino = this.foco = null;
    if (!sinMirar) { const m = s.def.mira || [0, -s.d / 2]; this.pos.yaw = Math.atan2(-(s.x0 + m[0] - q[0]), -(s.z0 + m[1] - q[1])); this.pos.pitch = .02; }
  }
  visita(o) {                        // acercarse a una obra
    const d = (o.dist || 2.4) * (this.cam.aspect < .8 ? 1.45 : 1), q = this.cerca(o.centro.x + o.normal.x * d, o.centro.z + o.normal.z * d);
    this.camina(q); this.foco = o;
  }
  avanza(dt) {
    const p = this.pos, T = this.teclas; let mx = 0, mz = 0;
    if (T.has('KeyW') || T.has('ArrowUp')) mz++; if (T.has('KeyS') || T.has('ArrowDown')) mz--; 
    const gi = (T.has('ArrowLeft') || T.has('KeyA') ? 1 : 0) - (T.has('ArrowRight') || T.has('KeyD') ? 1 : 0) - (Math.abs(this.pal.x) > .18 ? this.pal.x : 0); this.gira = (this.gira || 0) + (gi * 1.9 - (this.gira || 0)) * Math.min(1, dt * 10); if (Math.abs(this.gira) > .01) { p.yaw += this.gira * dt; if (gi) { this.foco = null; if (!mz && !this.pal.y) this.destino = null; } }
    mz -= Math.abs(this.pal.y) > .12 ? this.pal.y : 0;
    let vx = 0, vz = 0; const rap = T.has('ShiftLeft') || T.has('ShiftRight') ? 6.6 : 4.1;
    if (mx || mz) { this.destino = this.foco = null; const l = Math.max(1, Math.hypot(mx, mz)), s = Math.sin(p.yaw), c = Math.cos(p.yaw); vx = (c * mx - s * mz) / l * rap; vz = (-s * mx - c * mz) / l * rap; }
    else if (this.destino) { const dx = this.destino.x - p.x, dz = this.destino.z - p.z, d = Math.hypot(dx, dz); if (d < (this.cola.length ? .3 : .1)) { const s = this.cola.shift(); this.destino = s ? { x: s[0], z: s[1] } : null; } else { const v = this.cola.length ? 4.6 : Math.min(5, d * 3 + .5); vx = dx / d * v; vz = dz / d * v; } }
    const k = Math.min(1, dt * 9); this.vel.x += (vx - this.vel.x) * k; this.vel.z += (vz - this.vel.z) * k;
    const x1 = p.x + this.vel.x * dt, z1 = p.z + this.vel.z * dt, x0 = p.x, z0 = p.z;
    if (this.libre(x1, z1)) { p.x = x1; p.z = z1; } else if (this.libre(x1, p.z)) p.x = x1; else if (this.libre(p.x, z1)) p.z = z1;
    if (this.destino) { this.atasco = Math.hypot(p.x - x0, p.z - z0) < .4 * dt ? this.atasco + dt : 0; if (this.atasco > .5) { this.destino = null; this.atasco = 0; } }
    if (this.foco) { const c0 = this.foco.centro, dv = Math.hypot(c0.x - p.x, c0.z - p.z), c = { x: c0.x, z: c0.z, y: c0.y - (this.cam.aspect < .8 ? dv * .3 : 0) }, dx = c.x - p.x, dz = c.z - p.z, t = Math.min(1, dt * 3.4); let dy = (Math.atan2(-dx, -dz) - p.yaw) % (2 * PI); if (dy > PI) dy -= 2 * PI; if (dy < -PI) dy += 2 * PI; p.yaw += dy * t; p.pitch += (Math.atan2(c.y - p.y, Math.hypot(dx, dz)) - p.pitch) * t; }
  }
  donde() { for (const s of this.salas) if (s.asc && s.asc.adentro(this.pos)) return s.i; for (const s of this.salas) if (Math.abs(this.pos.x - s.x0) <= s.w / 2 + .3 && this.pos.z <= s.z0 + .3 && this.pos.z >= s.z0 - s.d - .3) return s.i; return this.actual < 0 ? 0 : this.actual; }
  tocar(cx, cy) {
    const b = this.canvas.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera({ x: (cx - b.left) / b.width * 2 - 1, y: -((cy - b.top) / b.height * 2 - 1) }, this.cam);
    const objs = this.salas.filter(s => s.g.visible).flatMap(s => s.golpe), h = r.intersectObjects(objs, false)[0]; if (!h) return;
    const u = h.object.userData; let o = u.obra;
    if (u.porInstancia && h.instanceId != null) o = u.porInstancia(h.instanceId, h) || o; if (u.porUv && h.uv) o = u.porUv(h.uv, h) || o;
    if (o) { if (o.accion) o.accion(); if (!o.quieto) this.visita(o); this.alTocar(o); return; }
    if (u.piso) { const q = this.cerca(h.point.x, h.point.z); this.foco = null; this.camina(q); this.aro(q); }
  }
  bajo(cx, cy, solo) { const b = this.canvas.getBoundingClientRect(), r = new THREE.Raycaster(); r.setFromCamera({ x: (cx - b.left) / b.width * 2 - 1, y: -((cy - b.top) / b.height * 2 - 1) }, this.cam); const h = r.intersectObjects(solo ? [solo] : this.salas.filter(s => s.g.visible).flatMap(s => s.golpe), false)[0]; if (!h || !h.object.userData.arrastra || h.distance > 9) return null; h.object.userData.arrastra(h.uv); return h.object; }
  aro(q) { if (!this._aro) { this._aro = new THREE.Mesh(new THREE.RingGeometry(.17, .23, 40), new THREE.MeshBasicMaterial({ color: COL.cauce, transparent: true, depthWrite: false, toneMapped: false })); this._aro.rotation.x = -PI / 2; this.escena.add(this._aro); } this._aro.position.set(q[0], .03, q[1]); this._aro.material.opacity = 1; }

  controles(palanca, perilla) {
    const c = this.canvas; let ges = null;
    c.addEventListener('pointerdown', e => { if (!this.dentro) return; ges = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), arr: false }; const bar = this.bajo(e.clientX, e.clientY); if (bar) { ges.barra = bar; ges.arr = true; } try { c.setPointerCapture(e.pointerId); } catch (_) {} });
    c.addEventListener('pointermove', e => { if (!ges || e.pointerId !== ges.id) return; if (ges.barra) { this.bajo(e.clientX, e.clientY, ges.barra); return; } const dx = e.clientX - ges.x, dy = e.clientY - ges.y; ges.x = e.clientX; ges.y = e.clientY; if (!ges.arr && Math.hypot(e.clientX - ges.x0, e.clientY - ges.y0) > 7) { ges.arr = true; this.foco = null; c.classList.add('arrastra'); } if (ges.arr) { const k = TACTIL ? .005 : .0032; this.pos.yaw += dx * k; this.pos.pitch = clamp(this.pos.pitch + dy * k, -1.15, 1.15); } });
    const fin = e => { if (!ges || e.pointerId !== ges.id) return; const g = ges; ges = null; c.classList.remove('arrastra'); if (!g.arr && performance.now() - g.t < 600 && e.type === 'pointerup') this.tocar(e.clientX, e.clientY); };
    c.addEventListener('pointerup', fin); c.addEventListener('pointercancel', fin); c.addEventListener('contextmenu', e => e.preventDefault());
    const USA = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ShiftLeft', 'ShiftRight'];
    addEventListener('keydown', e => { if (!this.dentro || !USA.includes(e.code) || e.metaKey || e.ctrlKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return; if (e.target.closest?.('.cajon,.ficha') && e.code.startsWith('Arrow')) return; this.teclas.add(e.code); e.preventDefault(); });
    addEventListener('keyup', e => this.teclas.delete(e.code)); addEventListener('blur', () => this.teclas.clear());
    let pid = null; const mueve = e => { const r = palanca.getBoundingClientRect(), R0 = r.width / 2, dx = e.clientX - r.left - R0, dy = e.clientY - r.top - R0, d = Math.hypot(dx, dy) || 1, m = Math.min(d, 38); this.pal.x = dx / d * m / 38; this.pal.y = dy / d * m / 38; perilla.style.transform = `translate(${dx / d * m}px,${dy / d * m}px)`; };
    palanca.addEventListener('pointerdown', e => { pid = e.pointerId; try { palanca.setPointerCapture(pid); } catch (_) {} mueve(e); e.preventDefault(); }); palanca.addEventListener('pointermove', e => { if (e.pointerId === pid) mueve(e); });
    const sue = e => { if (e.pointerId !== pid) return; pid = null; this.pal.x = this.pal.y = 0; perilla.style.transform = ''; }; palanca.addEventListener('pointerup', sue); palanca.addEventListener('pointercancel', sue);
  }
  ajusta() { const b = this.canvas.parentElement, w = b.clientWidth, h = b.clientHeight; if (!w || !h) return; this.R.setSize(w, h, false); this.cam.aspect = w / h; this.cam.fov = w / h < .8 ? 84 : w / h < 1.2 ? 74 : 62; this.cam.updateProjectionMatrix(); }
  paso(dt) {
    const p = this.pos; if (this.dentro) this.avanza(dt); else if (this.paseo) this.paseo(dt, p); for (const f of this.lazos) f(dt, p);
    if (this.dentro) { let h = 0; for (const t of this.tarimas) if (p.x >= t[0] && p.x <= t[1] && p.z >= t[2] && p.z <= t[3] && t[4] > h) h = t[4]; if (h || this._h) { this._h += (h - this._h) * Math.min(1, dt * 12); if (!h && this._h < .002) this._h = 0; p.y = 1.62 + this._h; } }   // tarimas: el ring y su escalera
    const i = this.donde(); if (i !== this.actual) { this.actual = i; this.alCambiar(i); }
    for (const s of this.salas) { const cer = this.dist[i][s.i]; if (cer <= 1 && s.def.luz && this.luzBase && !s._pl) { s._pl = 1; aplicaLuz(this, s, this.luzBase); } if (!this._sombra) s.g.visible = cer <= (TACTIL ? 1 : 2); if (cer <= 1) s.pinta(1); }
    if (!this._sombra) for (const q of this.pasos) q.g.visible = this.salas[q.a].g.visible || this.salas[q.b].g.visible;
    if (this._sombra) this._sombra--;
    if (this._aro) this._aro.material.opacity = Math.max(0, this._aro.material.opacity - dt * .9);
    this.cam.position.set(p.x, p.y, p.z); this.cam.rotation.set(p.pitch, p.yaw, 0); this.R.render(this.escena, this.cam);
  }
  arranca() { addEventListener('resize', () => this.ajusta()); this.ajusta(); this.sombras(); let t0 = 0; const c = ts => { const dt = Math.min(.05, (ts - t0) / 1000 || 0); t0 = ts; this.paso(dt); requestAnimationFrame(c); }; requestAnimationFrame(c); }
}

/* ───────── objetos modelados en Blender (tools/museo-rescate/objetos.py) ───────── */
let LIB = null;
export async function cargaObjetos(base) { try { const [j, b] = await Promise.all([fetch(base + 'objetos.json' + VL).then(r => r.ok ? r.json() : Promise.reject(r.status)), fetch(base + 'objetos.binz' + VL).then(r => r.arrayBuffer()).then(async a => { const u = new Uint8Array(a); return u[0] === 0x1f && u[1] === 0x8b ? await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : a; })]); LIB = { j, b, tex: {}, mat: {} }; } catch (e) { console.warn('objetos', e); } }
const VL = '?v=40';
function etiqueta(t, c) {
  return LIB.tex[t + c] || (LIB.tex[t + c] = texLienzo(lienzo(256, 256, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h); const luz = (n => ((n >> 16) * .3 + (n >> 8 & 255) * .59 + (n & 255) * .11))(parseInt(c.slice(1).length === 3 ? c.slice(1).replace(/./g, '$&$&') : c.slice(1), 16)), k = luz > 150 ? '#23262b' : '#ffffff';
    if (t === 'CEL' || t === 'PC') { const q = g.createLinearGradient(0, 0, w, h); q.addColorStop(0, '#123c5a'); q.addColorStop(1, '#1a9c92'); g.fillStyle = q; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; if (t === 'CEL') { for (let i = 0; i < 12; i++) { g.globalAlpha = .75; g.fillRect(36 + i % 3 * 66, 84 + Math.floor(i / 3) * 38, 46, 22); } g.globalAlpha = 1; g.font = '700 34px ' + FUENTE; g.textAlign = 'center'; g.fillText('10:30', w / 2, 52); } else { for (let i = 0; i < 6; i++) g.fillRect(40 + i * 32, 200 - i * 22 - 20, 20, 20 + i * 22); } return; }
    if (t[0] === '~') { t = t.slice(1); g.fillStyle = k; g.textAlign = 'center'; g.textBaseline = 'middle'; g.translate(w / 2, h / 2); g.scale(.25, 1); let z = 120; do { g.font = `700 ${z}px ${FUENTE}`; z -= 4; } while (g.measureText(t).width > w * .95); g.fillText(t, 0, 0); g.fillRect(-60, h * .24, 120, 6); return; }
    if (t === 'ENVÍO') { g.fillStyle = '#1d1f23'; g.font = '700 46px ' + FUENTE; g.fillText(t, 22, 62); g.font = '400 24px ' + FUENTE; for (const [i, a] of [150, 190, 120].entries()) g.fillRect(22, 92 + i * 24, a, 9); for (let i = 0; i < 46; i++) g.fillRect(22 + i * 4.6, 182, i * 7 % 3 + 1, 52); return; }
    g.fillStyle = k; g.globalAlpha = .1; g.fillRect(0, h * .66, w, h * .34); g.globalAlpha = .5; g.strokeStyle = k; g.lineWidth = 4; g.strokeRect(12, 12, w - 24, h - 24); g.globalAlpha = 1; g.fillStyle = k; let s = 74; do { g.font = `700 ${s}px ${FUENTE}`; s -= 4; } while (g.measureText(t).width > w - 48); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h * .46); g.beginPath(); g.arc(w / 2, h * .2, 17, 0, 7); g.fill(); g.fillStyle = c; g.beginPath(); g.arc(w / 2, h * .2, 11, 0, 7); g.fill(); g.fillStyle = k; g.font = '400 22px ' + FUENTE; g.fillText('contenido 500 g', w / 2, h * .74); for (let i = 0; i < 22; i++) g.fillRect(w * .32 + i * 4.2, h * .82, i * 5 % 3 + 1, 24);
  })));
}
function parte(p, T, o) {               // copia una pieza de la biblioteca a los arreglos de una malla, con su transformación
  const a = new Int16Array(LIB.b, p.p, p.nv * 3), b = new Int8Array(LIB.b, p.n, p.nv * 3), d = new Uint16Array(LIB.b, p.i, p.ni), u = p.u >= 0 ? new Uint16Array(LIB.b, p.u, p.nv * 2) : null, x = p.x >= 0 ? new Uint8Array(LIB.b, p.x, p.nv) : null, c = new THREE.Color(p.mat.e ? '#ffffff' : p.mat.c), c2 = p.mat.c2 ? new THREE.Color(p.mat.c2) : null, q = new THREE.Color(), w = new THREE.Vector3(), N3 = new THREE.Matrix3().getNormalMatrix(T);
  for (let i = 0; i < p.nv; i++) { const k = o.v + i; w.set(a[i * 3] / 15000, a[i * 3 + 1] / 15000, a[i * 3 + 2] / 15000).applyMatrix4(T).toArray(o.P, k * 3); w.set(b[i * 3], b[i * 3 + 1], b[i * 3 + 2]).applyMatrix3(N3).normalize().toArray(o.N, k * 3); q.copy(c); if (x && c2) q.lerp(c2, x[i] / 255); q.toArray(o.C, k * 3); if (u) { o.U[k * 2] = u[i * 2] / 65535; o.U[k * 2 + 1] = u[i * 2 + 1] / 65535; } }
  for (let i = 0; i < p.ni; i++) o.I[o.x + i] = d[i] + o.v; o.v += p.nv; o.x += p.ni;
}
function arma(ps, Ts) {
  const nv = ps.reduce((a, p) => a + p.nv, 0) * Ts.length, ni = ps.reduce((a, p) => a + p.ni, 0) * Ts.length, o = { P: new Float32Array(nv * 3), N: new Float32Array(nv * 3), C: new Float32Array(nv * 3), U: new Float32Array(nv * 2), I: new Uint32Array(ni), v: 0, x: 0 };
  for (const T of Ts) for (const p of ps) parte(p, T, o);
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(o.P, 3)); g.setAttribute('normal', new THREE.BufferAttribute(o.N, 3)); g.setAttribute('color', new THREE.BufferAttribute(o.C, 3)); g.setAttribute('uv', new THREE.BufferAttribute(o.U, 2)); g.setIndex(new THREE.BufferAttribute(o.I, 1)); return g;
}
export const geoDe = n => LIB && LIB.j[n] ? arma(LIB.j[n], [new THREE.Matrix4()]) : null;
/* un grupo con pocas mallas: se juntan las piezas de acabado parecido y el color va por vértice.
   o.copias: [[x, z, giro, escala]…] · o.movil: no entra a la luz horneada */
export function objeto(n, o = {}) {
  if (!LIB || !LIB.j[n]) return null; const G = new THREE.Group(), cl = {}, Ts = (o.copias || [[0, 0, 0, 1]]).map(([x, z, r, e]) => new THREE.Matrix4().compose(new THREE.Vector3(x, 0, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, r, 0)), new THREE.Vector3(e, e, e)));
  for (const p of LIB.j[n]) { const m = p.mat, k = m.e ? 'e' + m.e + m.c : m.l ? 'luz' + m.c : m.m > .5 ? 'met' : m.r < .3 ? 'bri' : m.r < .62 ? 'med' : 'mate'; (cl[k] = cl[k] || []).push(p); }
  for (const [k, ps] of Object.entries(cl)) {
    const m0 = ps[0].mat, mat = LIB.mat[k] || (LIB.mat[k] = k.startsWith('luz') ? new THREE.MeshBasicMaterial({ color: m0.c, toneMapped: false }) : m0.l ? new THREE.MeshBasicMaterial({ map: etiqueta(m0.e, m0.c), toneMapped: false }) : new THREE.MeshStandardMaterial({ vertexColors: true, map: m0.e ? etiqueta(m0.e, m0.c) : null, roughness: k === 'met' ? .28 : k === 'bri' ? .16 : k === 'med' ? .46 : .8, metalness: k === 'met' ? .85 : 0, envMapIntensity: k === 'bri' ? .8 : k === 'met' ? 1 : .25 }));
    const me = new THREE.Mesh(arma(ps, Ts), mat); me.castShadow = me.receiveShadow = true; me.userData.vert = mat.isMeshStandardMaterial && !o.movil; G.add(me);
  }
  return G;
}

/* ───────── caras: un atlas de fotos alineadas, proyectado sobre la cabeza de cada instancia ───────── */
export let CARAS = null;
export async function cargaCaras(base) { try { const [j, t] = await Promise.all([fetch(base + 'caras.json' + VL).then(r => r.ok ? r.json() : Promise.reject(r.status)), new THREE.TextureLoader().loadAsync(base + 'caras.webp' + VL)]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.generateMipmaps = true; CARAS = { ...j, t }; } catch (e) { console.warn('caras', e); } }
export async function cargaAtlas(base, n) { const [j, t] = await Promise.all([fetch(base + n + '.json' + VL).then(r => r.ok ? r.json() : Promise.reject(r.status)), new THREE.TextureLoader().loadAsync(base + n + '.webp' + VL)]); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return { ...j, t }; }
export function materialCara(C = CARAS) {
  const m = new THREE.MeshStandardMaterial({ roughness: .75, envMapIntensity: .15 });
  m.onBeforeCompile = s => {
    s.uniforms.tC = { value: C.t }; s.uniforms.gr = { value: new THREE.Vector2(C.col, C.fil) };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aTile;attribute vec3 aPelo;attribute vec3 aPiel;varying vec2 vU;varying vec3 vNo;varying float vT;varying vec3 vPe;varying vec3 vPi;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvU=uv;vNo=normal;vT=aTile;vPe=aPelo;vPi=aPiel;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tC;uniform vec2 gr;varying vec2 vU;varying vec3 vNo;varying float vT;varying vec3 vPe;varying vec3 vPi;').replace('#include <color_fragment>', `
      vec3 lado=mix(vPi,vPe,smoothstep(.14,.3,vU.y)*smoothstep(.35,-.1,vNo.z)+smoothstep(.7,.79,vU.y)*(1.-smoothstep(.35,-.1,vNo.z)));
      float fr=smoothstep(-.02,.26,vNo.z+.55*max(0.,vNo.y))*smoothstep(.0,.05,vU.y)*step(0.,vT);
      vec2 q=clamp(vU,.02,.98);float co=mod(vT,gr.x),fi=floor(vT/gr.x);vec2 t=vec2((co+q.x)/gr.x,(gr.y-1.-fi+q.y)/gr.y);
      diffuseColor.rgb=mix(lado,texture2D(tC,t).rgb*1.12,fr);`);
  };
  return m;
}

/* ───────── luz horneada: la sala se manda a Blender (tools/museo-rescate/hornea.py) y vuelve como atlas + sombra por vértice ───────── */
const horneable = o => o.isMesh && !o.isInstancedMesh && o.userData.atlas;
Sala_luz.lista = s => { const A = [], V = []; s.g.updateMatrixWorld(true); s.g.traverse(o => { if (horneable(o)) A.push(o); else if (o.isMesh && o.userData.vert) V.push(o); }); return { A, V }; };
function Sala_luz() {}
export function exportaLuz(m, s) {     // se llama desde la consola: ver tools/museo-rescate/README.md
  const { A, V } = Sala_luz.lista(s), b64 = a => { const u = new Uint8Array(a.buffer, a.byteOffset, a.byteLength); let t = ''; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(t); }, v = new THREE.Vector3();
  const pos = (o, g) => { const p = g.attributes.position, r = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld); v.x -= s.x0; v.z -= s.z0; v.toArray(r, i * 3); } return r; }, col = o => { const c = o.material.color ? o.material.color.clone() : new THREE.Color('#fff'); if (o.userData.piso && o.material.map) c.multiplyScalar(.45); return c.toArray(); };
  const sale = { w: s.w, d: s.d, h: s.h, oscuro: !!s.def.oscuro && !s.def.iluminada, atlas: A.map(o => { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = pos(o, g); return { n: p.length / 3, c: col(o), p: b64(p) }; }), vert: V.map(o => { const p = pos(o, o.geometry), c = o.geometry.attributes.color, q = [0, 0, 0]; for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) q[k] += c.array[i * 3 + k] / c.count; return { n: p.length / 3, c: q, p: b64(p), i: b64(new Uint32Array(o.geometry.index.array)) }; }), otros: [], luces: [], focos: s.focos, extra: s.def.focos || [] };
  s.g.traverse(o => { if (!o.isInstancedMesh || !o.castShadow) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position, n = p.count, r = new Float32Array(n * 3 * o.count), M4 = new THREE.Matrix4(); for (let k = 0; k < o.count; k++) { o.getMatrixAt(k, M4); M4.premultiply(o.matrixWorld); for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M4); v.x -= s.x0; v.z -= s.z0; v.toArray(r, (k * n + i) * 3); } } const c = o.instanceColor ? [.4, .4, .4] : col(o); sale.otros.push({ c, p: b64(r) }); });
  s.g.traverse(o => { if (!o.isMesh || o.isInstancedMesh || o.userData.atlas || o.userData.vert) return; const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; if (o.userData.lampara) { sale.luces.push({ c: o.material.color.toArray(), k: o.userData.lampara, p: b64(pos(o, g)) }); return; } if (o.castShadow && o.material.isMeshStandardMaterial && !o.material.transparent) sale.otros.push({ c: col(o), p: b64(pos(o, g)) }); });
  const r = m._rio; if (r) { const g = r.geometry.toNonIndexed(), p = g.attributes.position.array, q = []; for (let i = 0; i < p.length; i += 9) { const z = (p[i + 2] + p[i + 5] + p[i + 8]) / 3 - s.z0, x = (p[i] + p[i + 3] + p[i + 6]) / 3 - s.x0; if (z < .4 && z > -s.d - .4 && Math.abs(x) < s.w / 2 + .4) for (let k = 0; k < 9; k += 3) q.push(p[i + k] - s.x0, p[i + k + 1], p[i + k + 2] - s.z0); } sale.luces.push({ c: [.05, .85, .75], k: .9, p: b64(new Float32Array(q)) }); }
  return sale;
}
export async function aplicaLuz(m, s, base) {
  try {
    const n = s.def.luz, J = await fetch(base + n + '.json' + VL).then(r => r.ok ? r.json() : Promise.reject(r.status)), [b, tx] = await Promise.all([fetch(base + n + '.bin' + VL).then(r => r.arrayBuffer()), new THREE.TextureLoader().loadAsync(base + n + '.webp' + VL)]), { A, V } = Sala_luz.lista(s);
    const nA = A.map(o => o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count), nV = V.map(o => o.geometry.attributes.position.count);
    if (String(nA) !== String(J.atlas) || String(nV) !== String(J.vert)) throw new Error('la sala cambió: hay que volver a hornear ' + n);
    if (TACTIL) tx.image = lienzo(1024, 1024, (g, w, h) => g.drawImage(tx.image, 0, 0, w, h)); tx.flipY = false; tx.channel = 1; tx.colorSpace = THREE.SRGBColorSpace; tx.generateMipmaps = false; tx.minFilter = THREE.LinearFilter; let o16 = 0; const mats = new Map(), U = new Uint16Array(b, 0, J.nuv * 2), S = new Uint8Array(b, J.nuv * 4);
    for (const o of A) { const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), c = g.attributes.position.count; g.setAttribute('uv1', new THREE.BufferAttribute(U.slice(o16, o16 + c * 2), 2, true)); o16 += c * 2; o.geometry = g; const k = o.material; let q = mats.get(k); if (!q) { q = new THREE.MeshBasicMaterial({ color: k.color, map: o.userData.piso ? k.map : null, lightMap: tx, lightMapIntensity: J.rango * Math.PI, side: k.side }); mats.set(k, q); } o.material = q; }
    let o8 = 0; for (const o of V) { const c = o.geometry.attributes.color, a = c.array; for (let i = 0; i < c.count; i++) { const f = S[o8++] / 160; a[i * 3] *= f; a[i * 3 + 1] *= f; a[i * 3 + 2] *= f; } c.needsUpdate = true; o.receiveShadow = false; }
    s.g.traverse(o => { if (o.userData.falsa) o.visible = false; }); s.horneada = true;
  } catch (e) { console.warn('luz', e); }
}

/* ───────── una sala: coordenadas locales, z de 0 (entrada) a −d (fondo) ───────── */
export class Sala {
  constructor(m, def, i, z0, x0 = 0) { this.m = m; this.def = def; this.i = i; this.z0 = z0; this.x0 = x0; this.vanos = []; this.w = def.w; this.d = def.d; this.h = def.h; this.g = new THREE.Group(); this.g.position.set(x0, 0, z0); m.escena.add(this.g); this.golpe = []; this.cola = []; this.obras = []; this.focos = []; }
  add(o, toca) { this.g.add(o); if (toca) this.golpe.push(o); return o; }
  caja(w, h, d, x, y, z, mat, o = {}) { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); b.position.set(x, y, z); if (o.ry) b.rotation.y = o.ry; b.castShadow = o.sombra !== false; b.receiveShadow = o.recibe !== false; this.add(b, o.golpe !== false); if (mat.isMeshStandardMaterial && !mat.transparent && !mat.metalness && !o.movil) b.userData.atlas = true; if (o.choque) { this.choque(x - w / 2, x + w / 2, z - d / 2, z + d / 2); if (y - h / 2 < .03) this.pie(x, z, w, d); } return b; }
  pie(x, z, w, d) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w * 1.36 + .35, d * 1.36 + .35), this.m.matPie || (this.m.matPie = new THREE.MeshBasicMaterial({ map: texLienzo(cPie), transparent: true, opacity: .5, depthWrite: false }))); q.rotation.x = -PI / 2; q.position.set(x, .006, z); q.userData.falsa = true; this.add(q); }
  choque(x0, x1, z0, z1) { this.m.choques.push([this.x0 + x0, this.x0 + x1, this.z0 + z0, this.z0 + z1]); }
  tarima(x0, x1, z0, z1, h) { this.m.tarimas.push([this.x0 + x0, this.x0 + x1, this.z0 + z0, this.z0 + z1, h]); }   // piso alto donde se puede caminar (la cámara sube h)
  boca(muro, u) { return muro === 'fondo' ? [this.x0 + u, this.z0 - this.d] : muro === 'frente' ? [this.x0 + u, this.z0] : [this.x0 + (muro === 'izq' ? -1 : 1) * this.w / 2, this.z0 + u]; }
  casco() {
    const { w, d, h, def, m } = this, osc = def.oscuro, muro = m.mat.muro(def.pared), techo = new THREE.MeshBasicMaterial({ color: def.techo || (osc ? '#17181b' : '#dddcd7') }), AP = 3, HP = 3.3;
    const piso = new THREE.Mesh(new THREE.PlaneGeometry(w, d), osc && !def.piso ? m.mat.pisoOsc() : m.mat.piso(def.piso)); piso.material.map.repeat.set(w / 4, d / 4); piso.material.map.wrapS = piso.material.map.wrapT = THREE.RepeatWrapping;
    piso.rotation.x = -PI / 2; piso.position.set(0, 0, -d / 2); piso.receiveShadow = true; piso.userData.piso = piso.userData.atlas = true; this.add(piso, true);
    const c = new THREE.Mesh(new THREE.PlaneGeometry(w, d), techo); c.rotation.x = PI / 2; c.position.set(0, h, -d / 2); c.userData.atlas = true; this.add(c);
    const HA = 2.86, GIRO = { izq: PI / 2, der: -PI / 2, frente: PI, fondo: 0 }, zoc = m.mat.liso(osc ? '#101114' : '#77797c', .8), gm = m.mat.liso('#1b1c1f', .6);
    for (const n of ['izq', 'der', 'frente', 'fondo']) {
      const lat = n === 'izq' || n === 'der', L0 = lat ? -d : -w / 2, L1 = lat ? 0 : w / 2, s = n === 'izq' ? -1 : 1, hs = this.vanos.filter(v => v.muro === n).map(v => [v.u - AP / 2, v.u + AP / 2, HP]); if (def.asc && def.asc[0] === n) hs.push([def.asc[1] - .93, def.asc[1] + .93, HA]); hs.sort((a, b) => a[0] - b[0]);
      const trozo = (a, b, y0, y1) => { if (b - a < .01) return; const q = new THREE.Mesh(new THREE.PlaneGeometry(b - a, y1 - y0), muro), uv = q.geometry.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setY(k, (y0 + (y1 - y0) * uv.getY(k)) / h); q.position.set(lat ? s * w / 2 : (a + b) / 2, (y0 + y1) / 2, lat ? (a + b) / 2 : n === 'fondo' ? -d : 0); q.rotation.y = GIRO[n]; q.receiveShadow = q.userData.atlas = true; this.add(q, true); if (lat && !y0) this.caja(.04, .1, b - a, s * (w / 2 - .02), .05, (a + b) / 2, zoc, { sombra: false, golpe: false }); };
      let p = L0; for (const [a, b, y] of hs) { trozo(p, a, 0, h); trozo(a, b, y, h); p = b; } trozo(p, L1, 0, h);
      for (const v of this.vanos.filter(v => v.muro === n)) {      // el marco, en grafito con una línea de luz, y el letrero
        const T = .3, de = (u, f) => lat ? [s * (w / 2 + f), v.u + u] : [v.u + u, n === 'fondo' ? -d - f : f], cj = (an, al, pr, u, y, f, mat, o) => { const [x, z] = de(u, f); return lat ? this.caja(pr, al, an, x, y, z, mat, o) : this.caja(an, al, pr, x, y, z, mat, o); }, so = { sombra: false };
        cj(.12, HP, T + .06, -AP / 2 - .05, HP / 2, T / 2 - .03, gm, so); cj(.12, HP, T + .06, AP / 2 + .05, HP / 2, T / 2 - .03, gm, so); cj(AP + .22, .12, T + .06, 0, HP + .05, T / 2 - .03, gm, so); cj(AP, .025, .03, 0, HP - .02, -.07, m.mat.luz(COL.cauce), { sombra: false, golpe: false });
        const [x, z] = de(0, -.03); this.panel({ x, y: HP + .42, z, ry: GIRO[n], w: 2.7, h: .42, fondo: null, sinObra: true, margen: .02, centro: true, medio: true, bloques: [{ t: 'k', s: 'Sala ' + (v.a + 1), c: osc ? COL.cauce : COL.teal }, { t: 'h2', s: m.salas[v.a].def.n, s2: .17, c: osc ? '#fff' : COL.tinta }] });
      }
    }
    for (const x of def.luces || [-w / 4, w / 4]) { this.caja(.16, .05, d - 2.4, x, h - .04, -d / 2, m.mat.luz(osc && !def.iluminada ? '#6b7f84' : osc ? '#fff0da' : '#ffffff'), { sombra: false, golpe: false }).userData.lampara = 1; }
  }
  ascensor() {
    const [lado, z] = this.def.asc, m = this.m, T = m.texAsc(), W = 3, D = 3.4, H = 2.9, th = lado === 'izq' ? PI / 2 : -PI / 2, pl0 = (lado === 'izq' ? -1 : 1) * this.w / 2, px = this.x0 + pl0, G = new THREE.Group(); G.position.set(pl0, 0, z); G.rotation.y = th; this.g.add(G);
    const osc = new THREE.MeshBasicMaterial({ color: '#1d1f23' }), luz = m.mat.luz(COL.cauce), pon = (geo, mat, x, y, zz, rx = 0, ry = 0) => { const q = new THREE.Mesh(geo, mat); q.position.set(x, y, zz); q.rotation.set(rx, ry, 0); G.add(q); return q; }, pl = (w, h) => new THREE.PlaneGeometry(w, h), bx = (w, h, d) => new THREE.BoxGeometry(w, h, d), toca = (q, f) => { Object.assign(q.userData, f); this.golpe.push(q); return q; };
    toca(pon(pl(W, D), T.piso.m, 0, .012, -D / 2 - .16, -PI / 2), { piso: true }); toca(pon(pl(1.86, .34), T.piso.m, 0, .012, -.1, -PI / 2), { piso: true }); pon(pl(W, D), T.techo.m, 0, H, -D / 2 - .16, PI / 2);
    pon(pl(W, H), T.acero.m, 0, H / 2, -D - .16); pon(pl(D, H), T.acero.m, -W / 2, H / 2, -D / 2 - .16, 0, PI / 2); pon(pl(D, H), T.acero.m, W / 2, H / 2, -D / 2 - .16, 0, -PI / 2);
    const me = m._asm || (m._asm = { marco: new THREE.MeshStandardMaterial({ color: '#d3d8de', metalness: .85, roughness: .26, envMapIntensity: 1.5, emissive: '#30343a', emissiveIntensity: .45 }), liso: new THREE.MeshStandardMaterial({ color: '#33373d', metalness: .75, roughness: .34, envMapIntensity: 1 }), lat: new THREE.MeshStandardMaterial({ color: '#e3b763', metalness: .85, roughness: .3, envMapIntensity: 1.5, emissive: '#4a3310', emissiveIntensity: .5 }), marmol: new THREE.MeshStandardMaterial({ map: T.marmol.t, roughness: .28, metalness: 0, envMapIntensity: .45 }), hoja: new THREE.MeshStandardMaterial({ map: T.hoja.t, metalness: .55, roughness: .34, envMapIntensity: .9 }) });
    const ang0 = !!this.def.asc[2];      // sala con el muro justo: fachada angosta
    const cil = (r0, r1, l, n = 24) => new THREE.CylinderGeometry(r0, r1, l, n), ponC = (g, mat, x, y, zz, rz = 0, rx = 0) => { const q = pon(g, mat, x, y, zz); q.rotation.set(rx, 0, rz); return q; };
    for (const k of [-1, 1]) {
      pon(pl(W / 2 - .93, H), T.acero.m, k * (W / 2 + .93) / 2, H / 2, -.17, 0, PI); pon(bx(.05, .05, D - .5), T.acero.m, k * (W / 2 - .06), .5, -D / 2 - .16);
      pon(bx(.05, 2.88, .2), me.liso, k * .945, 1.44, -.075); pon(bx(.1, 2.95, .1), me.marco, k * 1.0, 1.475, .05); pon(bx(.05, 2.95, .07), me.liso, k * 1.075, 1.475, .035); if (!ang0) { pon(bx(.34, 3.0, .06), me.marmol, k * 1.27, 1.5, .03); pon(bx(.05, 3.0, .085), me.lat, k * 1.455, 1.5, .042); pon(bx(.5, .2, .13), me.liso, k * 1.25, .1, .065); }      // jambas: acero, piedra y filete de latón
      pon(bx(.025, 2.86, .025), luz, k * .94, 1.43, .075); if (!ang0) for (const y of [.55, 2.5]) { const q = ponC(cil(.035, .035, .02), me.lat, k * 1.27, y, .07, 0, PI / 2); q.name = 'tachón'; }
    }
    pon(bx(2, .1, .1), me.marco, 0, 2.93, .05); pon(bx(2.2, .05, .07), me.liso, 0, 3.0, .035); pon(bx(1.86, .025, .025), luz, 0, 2.875, .075); pon(bx(ang0 ? 1.9 : 3.06, .92, .07), me.marmol, 0, 3.46, .035); pon(bx(ang0 ? 1.9 : 3.1, .05, .1), me.lat, 0, 3.03, .05); pon(bx(ang0 ? 1.9 : 3.2, .1, .16), me.marco, 0, 3.96, .08); pon(bx(ang0 ? 1.9 : 3.3, .05, .2), me.liso, 0, 4.03, .1);      // dintel y cornisa
    // indicador de media luna: la aguja marca en qué sala está la cabina
    { const n = m.salas.length, cy = 3.2; const sem = new THREE.Mesh(new THREE.CircleGeometry(.62, 48, 0, PI), T.reloj.m); sem.position.set(0, cy, .076); G.add(sem); const ar = new THREE.Mesh(new THREE.TorusGeometry(.63, .025, 10, 48, PI), me.lat); ar.position.set(0, cy, .08); G.add(ar); pon(bx(1.31, .05, .05), me.lat, 0, cy, .08); const ag = new THREE.Group(); ag.position.set(0, cy + .01, .095); const p1 = new THREE.Mesh(bx(.018, .46, .012), luz); p1.position.y = .23; ag.add(p1); const p2 = new THREE.Mesh(cil(.045, .045, .03), me.lat); p2.rotation.x = PI / 2; ag.add(p2); G.add(ag); const ang = i => PI / 2 - PI * (i + .5) / n; ag.rotation.z = ang(this.i); this._ag = { ag, ang }; }
    if (!ang0) for (const k of [-1, 1]) pon(pl(.86, .26), T.rot.m, k * 1.08, 3.44, .074); else pon(pl(.86, .26), T.rot.m, 0, 4.22, .06);
    pon(bx(1.9, .03, .3), me.marco, 0, .016, .02); for (let i = 0; i < 5; i++) pon(bx(1.84, .008, .012), me.liso, 0, .034, -.08 + i * .045);      // umbral con canales
    const abre = () => m.alLlamar && m.alLlamar(this.i);
    if (!this.def.asc[2]) { toca(pon(bx(.3, .62, .04), me.lat, 1.75, 1.32, .02), { obra: { quieto: true, accion: abre } }); pon(bx(.26, .58, .02), me.liso, 1.75, 1.32, .042); toca(pon(pl(.24, .56), T.llama.m, 1.75, 1.32, .054), { obra: { quieto: true, accion: abre } }); for (const y of [1.24, 1.36]) { const an = new THREE.Mesh(new THREE.TorusGeometry(.04, .009, 8, 28), me.marco); an.position.set(1.75, y, .06); G.add(an); } }
    const pu = [-1, 1].map(k => { const q = toca(new THREE.Mesh(bx(.93, 2.86, .05), me.hoja), { obra: { quieto: true, accion: abre } }); q.position.set(k * .465, 1.43, -.1); G.add(q); const hij = (g, mat, x, y, zz) => { const c = new THREE.Mesh(g, mat); c.position.set(x, y, zz); q.add(c); toca(c, { obra: { quieto: true, accion: abre } }); }; hij(bx(.6, 1.1, .014), me.marco, 0, .68, .028); hij(bx(.52, 1.02, .02), me.hoja, 0, .68, .03); hij(bx(.6, 1.1, .014), me.marco, 0, -.62, .028); hij(bx(.52, 1.02, .02), me.hoja, 0, -.62, .03); hij(bx(.6, .05, .03), me.lat, 0, .04, .03); hij(bx(.02, 2.84, .03), me.liso, -k * .455, 0, .02); return q; });
    pon(bx(1.5, 2.5, .04), osc, 0, 1.6, -D - .13); toca(pon(pl(1.4, 2.4), T.tab.m, 0, 1.6, -D - .105), { porUv: uv => { const i = Math.round(((1 - uv.y) * 2.4 - .42) / .203); return i >= 0 && i < m.salas.length ? { quieto: true, accion: () => m.alAscensor && m.alAscensor(i) } : null; } });
    pon(pl(1.1, .3), T.piso2.m, 0, 2.72, -.175, 0, PI);
    for (const [k, t, o] of [[-1, T.cauce, m.carteles.oCauce], [1, T.rr, m.carteles.oRr]]) { const ec = innerHeight > innerWidth * 1.25 ? .84 : 1; pon(bx(.04, 2.17 * ec, 2.5 * ec), osc, k * (W / 2 - .02), 1.72, -D / 2 - .16); toca(pon(pl(2.4 * ec, 2.07 * ec), t.m, k * (W / 2 - .045), 1.72, -D / 2 - .16, 0, -k * PI / 2), { obra: { sala: this.i, quieto: true, oculta: true, ...o } }); }
    const ras = [0, 1, 2].map(() => { const q = pon(bx(.03, .5, .012), m.mat.luz('#fff3d6'), 0, 1.4, -.13); q.visible = false; return q; });
    const zw = this.z0 + z, sg = lado === 'izq' ? 1 : -1, rect = (l0, l1, a) => { const x0 = px + sg * l0, x1 = px + sg * l1; return [Math.min(x0, x1), Math.max(x0, x1), zw - a, zw + a]; };
    m.caminable.push(rect(-D + .25, -.5, W / 2 - .4), rect(-1, .7, .52)); const hoja = rect(-.16, -.04, .93), hj = [...hoja]; m.choques.push(hoja); let tv = 0;
    const A = this.asc = { ab: 0, D, W, th, local: (x, zz) => { const dx = x - px, dz = zz - zw; return [dx * Math.cos(th) - dz * Math.sin(th), dx * Math.sin(th) + dz * Math.cos(th)]; }, mundo: (lx, lz) => ({ x: px + lx * Math.cos(th) + lz * Math.sin(th), z: zw - lx * Math.sin(th) + lz * Math.cos(th) }), adentro: p => { const c = A.local(p.x, p.z); return c[1] < -.4 && c[1] > -D && Math.abs(c[0]) < W / 2; },
      fachada: () => { const s0 = m.viaje ? m._piso - 1 : m.actual; const z1 = this._ag.ang(Math.max(0, s0 || 0)); this._ag.ag.rotation.z += (z1 - this._ag.ag.rotation.z) * .08; }, mueve: () => { const e = A.ab * A.ab * (3 - 2 * A.ab); pu.forEach((q, j) => { const k = j ? 1 : -1; q.scale.x = 1 - .93 * e; q.position.x = k * (.465 + .43 * e); }); if (A.ab > .55) hoja[0] = hoja[1] = 1e4; else { hoja[0] = hj[0]; hoja[1] = hj[1]; } },
      luces: (dt, v) => { tv += dt; ras.forEach((q, i) => { q.visible = v; q.position.y = 2.6 - (tv * 1.5 + i / 3) % 1 * 2.3; }); } };
  }
  muro(lado, u, y = 1.65) { const w2 = this.w / 2 - .06; return lado === 'izq' ? { x: -w2, y, z: u, ry: PI / 2 } : lado === 'der' ? { x: w2, y, z: u, ry: -PI / 2 } : lado === 'frente' ? { x: u, y, z: -.06, ry: PI } : { x: u, y, z: -this.d + .06, ry: 0 }; }
  mundo(x, y, z) { return new THREE.Vector3(this.x0 + x, y, this.z0 + z); }
  obra(mesh, o) { const ob = { sala: this.i, ...o }; if (!ob.centro) { const p = new THREE.Vector3(); mesh.updateWorldMatrix(true, false); mesh.getWorldPosition(p); ob.centro = p; } if (!ob.normal) ob.normal = new THREE.Vector3(0, 0, 1); if (mesh) { mesh.userData.obra = ob; if (!this.golpe.includes(mesh)) this.golpe.push(mesh); } if (!ob.oculta) { this.obras.push(ob); this.m.obras.push(ob); } return ob; }
  haz(x, y, z, ry, w, h) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: texLienzo(cHaz), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: this.def.oscuro ? .28 : .5 })); q.position.set(x, y, z); q.rotation.y = ry; q.translateZ(-.012); q.renderOrder = 1; q.userData.falsa = true; this.add(q); }
  /* panel: rectángulo con texto o dibujo. fondo: color, null (sin fondo). dibuja(g,W,H,S) opcional */
  panel(o) {
    const { x, y, z, ry = 0, w, h } = o, osc = o.osc ?? this.def.oscuro, fondo = o.fondo === undefined ? (osc ? '#222428' : '#ffffff') : o.fondo, S = Math.min(TACTIL ? 210 : 330, (o.max ? o.max[TACTIL ? 0 : 1] : TACTIL ? 1024 : 2048) / Math.max(w, h));
    const mat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: !fondo, opacity: 0, color: '#fff', depthWrite: !!fondo, side: o.doble ? THREE.DoubleSide : THREE.FrontSide }); mat.transparent = true;
    const q = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); q.position.set(x, y, z); if (o.rx) { q.rotation.order = 'YXZ'; q.rotation.x = o.rx; } q.rotation.y = ry; q.renderOrder = 3; this.add(q, !o.sinObra);
    if (fondo && !o.plano) { const b = new THREE.Mesh(new THREE.BoxGeometry(w + .03, h + .03, .035), this.m.mat.liso(osc ? '#0f1012' : '#dfe1e4', .6)); b.position.copy(q.position); b.rotation.copy(q.rotation); b.translateZ(-.024); this.add(b); this.haz(x, y + .15, z, ry, w * 1.5, h * 1.75); if (Math.abs(y - h / 2) > .35 && !o.rx) this.focos.push([x, y, z, ry, w, h]); }
    q.pintar = () => { const c = lienzo(Math.max(8, Math.round(w * S)), Math.max(8, Math.round(h * S)), (g, W, H) => { if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, W, H); } if (o.bloques) { const bl = typeof o.bloques === 'function' ? o.bloques() : o.bloques; const yb = maqueta(g, W, H, bl, { S, osc, margen: o.margen, centro: o.centro, medio: o.medio, abajo: o.abajo, crece: !!fondo && !o.plano && !o.dibuja }); if (o.dibuja) o.dibuja(g, W, H, S, yb); } else if (o.dibuja) o.dibuja(g, W, H, S, 0); }); mat.map?.dispose(); mat.map = texLienzo(c); mat.opacity = 1; mat.transparent = !fondo; mat.needsUpdate = true; };
    this.cola.push(q.pintar);
    const n = new THREE.Vector3(0, 0, 1).applyEuler(new THREE.Euler(0, ry, 0));
    if (!o.sinObra && o.titulo) this.obra(q, { titulo: o.titulo, k: o.k, texto: o.texto, fuente: o.fuente, url: o.url, enlace: o.enlace, dist: o.dist || clamp(Math.max(w * .75, h * 1.05), 1.5, 4), normal: n, parada: o.parada, centro: this.mundo(x, y, z), accion: o.accion, quieto: o.quieto, oculta: o.oculta });
    return q;
  }
  pinta(n) { while (n-- > 0 && this.cola.length) this.cola.shift()(); }
  pintaTodo() { this.pinta(999); }
}
