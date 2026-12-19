import * as THREE from 'three';
import { canvasTex, M, mesh, sph, cyl, box } from './character.js';

// Dunia Otanaha v5 CERAH BERWARNA (Falken 19 Des 2026 00:02) — salinan world-real.js,
// struktur/tekstur/bayangan sama, palet dinaikkan cerah+jenuh ala referensi Setau Kita.
// Dunia Otanaha UPGRADE REALISTIS (perintah Falken 18 Des 2026 23:55-23:56):
// tekstur foto CC0 PBR (Poly Haven via ~/workspace/assets-kit), pencahayaan +
// bayangan prioritas, elemen alam realistis (pohon berkanopi bervolume, awan
// bergradasi, gunung bertekstur + kabut berlapis). Karakter TIDAK diubah.

const TEX = './textures/';
const loader = new THREE.TextureLoader();
let pending = 0; const waiters = [];
export const texturesReady = () => pending === 0
  ? Promise.resolve()
  : new Promise(r => waiters.push(r));

function loadTex(path, rx, ry, srgb) {
  pending++;
  const t = loader.load(TEX + path, () => {
    if (--pending === 0) waiters.splice(0).forEach(r => r());
  }, undefined, () => { if (--pending === 0) waiters.splice(0).forEach(r => r()); });
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry); t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
// Material PBR foto CC0: diffuse + normal + roughness + bump(displacement)
export function pbr(name, rx = 1, ry = 1, o = {}) {
  return new THREE.MeshStandardMaterial({
    map: loadTex(`${name}/${name}_Diffuse_1k.jpg`, rx, ry, true),
    normalMap: loadTex(`${name}/${name}_nor_gl_1k.jpg`, rx, ry, false),
    roughnessMap: loadTex(`${name}/${name}_Rough_1k.jpg`, rx, ry, false),
    bumpMap: loadTex(`${name}/${name}_Displacement_1k.jpg`, rx, ry, false),
    bumpScale: o.bump ?? 0.6, roughness: 1.0, metalness: 0.0,
    normalScale: new THREE.Vector2(o.nrm ?? 0.9, o.nrm ?? 0.9),
    color: o.color ?? 0xffffff, ...o.extra,
  });
}

const DARKWOOD = () => pbr('wood_planks', 1, 1, { color: 0xbc9668, bump: 0.35 });

// ---- noise deterministik ----
let _s = 12345; const rnd = () => (_s = (_s * 16807) % 2147483647) / 2147483647;
function vnoise(x, y) {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const h = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return h(xi, yi) * (1 - u) * (1 - v) + h(xi + 1, yi) * u * (1 - v) +
         h(xi, yi + 1) * (1 - u) * v + h(xi + 1, yi + 1) * u * v;
}
const fbm = (x, y) => vnoise(x, y) * 0.55 + vnoise(x * 2.1, y * 2.1) * 0.3 + vnoise(x * 4.3, y * 4.3) * 0.15;

// ---- langit gradasi + matahari ----
export function skyDome() {
  const geo = new THREE.SphereGeometry(420, 32, 18);
  const mat = new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: {
      top: { value: new THREE.Color(0x2f8fe8) },
      mid: { value: new THREE.Color(0x9fd8f7) },
      bot: { value: new THREE.Color(0xfdf0c8) },
      sunDir: { value: new THREE.Vector3(0.55, 0.62, 0.35).normalize() },
    },
    vertexShader: `varying vec3 vW; void main(){ vW = normalize(position);
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `varying vec3 vW; uniform vec3 top,mid,bot,sunDir;
      void main(){ float h = clamp(vW.y, -0.08, 1.0);
        vec3 c = h < 0.22 ? mix(bot, mid, smoothstep(-0.02,0.22,h))
                          : mix(mid, top, smoothstep(0.22,0.75,h));
        float s = max(dot(normalize(vW), sunDir), 0.0);
        c += vec3(1.0,0.82,0.55) * (pow(s,220.0)*1.1 + pow(s,10.0)*0.20);
        gl_FragColor = vec4(c,1.0); }`,
  });
  const m = new THREE.Mesh(geo, mat); m.castShadow = m.receiveShadow = false;
  return m;
}

// ---- awan realistis: sprite tekstur prosedural lembut bergradasi ----
const cloudTex = () => canvasTex(512, 256, (g, w, h) => {
  g.clearRect(0, 0, w, h);
  for (let i = 0; i < 90; i++) {
    const x = w * 0.5 + (rnd() - 0.5) * w * 0.78;
    const y = h * 0.58 + (rnd() - 0.5) * h * 0.34 - Math.abs(x - w / 2) * 0.10;
    const r = 22 + rnd() * 58;
    const gr = g.createRadialGradient(x, y - r * 0.25, 0, x, y, r);
    gr.addColorStop(0, 'rgba(255,252,248,0.20)');
    gr.addColorStop(0.55, 'rgba(246,243,240,0.13)');
    gr.addColorStop(1, 'rgba(230,228,232,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  // dasar awan lebih kelabu (bayangan sendiri)
  for (let i = 0; i < 40; i++) {
    const x = w * 0.5 + (rnd() - 0.5) * w * 0.7, y = h * 0.66 + (rnd() - 0.5) * h * 0.16;
    const r = 18 + rnd() * 40;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, 'rgba(168,172,186,0.10)'); gr.addColorStop(1, 'rgba(168,172,186,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
});
let _cloudTex = null;
export function cloud(w = 90) {
  _cloudTex ??= cloudTex();
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({
    map: _cloudTex, transparent: true, depthWrite: false, fog: false, opacity: 0.95 }));
  sp.scale.set(w, w * 0.42, 1);
  return sp;
}

// ---- gunung realistis: kerucut terdisplace noise + warna vertex batuan/vegetasi ----
export function mountain(r, h, seedOff = 0) {
  const geo = new THREE.ConeGeometry(r, h, 56, 10, true);
  const pos = geo.attributes.position, colors = [];
  const cRock = new THREE.Color(0xb09a7c), cRock2 = new THREE.Color(0x8f7c62);
  const cVeg = new THREE.Color(0x3f7d3a), cVeg2 = new THREE.Color(0x5d9a4c);
  const cHaze = new THREE.Color(0xb9d3ac);
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const t = (y + h / 2) / h;                       // 0 kaki .. 1 puncak
    const ang = Math.atan2(z, x);
    const n = fbm(Math.cos(ang) * 2.2 + seedOff, Math.sin(ang) * 2.2 + t * 3.1);
    const ridge = Math.pow(1 - Math.abs(2 * vnoise(ang * 3.1 + seedOff, t * 2.4) - 1), 2);
    const rad = Math.hypot(x, z);
    if (rad > 0.01) {
      const k = 1 + (n - 0.5) * 0.85 * (1 - t * 0.5) + ridge * 0.28 * (1 - t);
      x *= k; z *= k; pos.setX(i, x); pos.setZ(i, z);
    }
    pos.setY(i, y + (n - 0.5) * h * 0.05);
    // warna: vegetasi di bawah, batuan curam/atas, kabut di kaki jauh
    const rockiness = THREE.MathUtils.clamp((t - 0.42) * 1.7 + (ridge - 0.45) * 0.9, 0, 1);
    const c = cVeg.clone().lerp(cVeg2, n).lerp(cRock.clone().lerp(cRock2, ridge), rockiness);
    c.lerp(cHaze, Math.max(0, 0.16 - t) * 1.6);
    colors.push(c.r, c.g, c.b);
  }
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 1, flatShading: false,
    map: loadTex('forest_leaves_02/forest_leaves_02_Diffuse_1k.jpg', 22, 7, true),
    bumpMap: loadTex('forest_leaves_02/forest_leaves_02_Displacement_1k.jpg', 22, 7, false),
    bumpScale: 2.2 }));
  m.position.y = h / 2 - 0.6; m.castShadow = false; m.receiveShadow = false;
  return m;
}

// ---- pohon realistis: batang bertekstur + kanopi bervolume berdaun ----
const leafMat = () => pbr('forest_leaves_02', 5, 5, { bump: 0.9, nrm: 1.1, color: 0xcfe0b8 });
// 3 varian warna kanopi agar pohon tidak seragam kuning-hijau
const leafMats = () => [0xb9d69a, 0x8fbf74, 0xd6e3ae].map(c =>
  pbr('forest_leaves_02', 5, 5, { bump: 0.9, nrm: 1.1, color: c }));
let _leafSet = null;
const barkMat = () => pbr('wood_plank_wall', 1, 2, { color: 0xc09a72, bump: 0.8 });
let _leaf = null, _bark = null;
function canopyBlob(r, detail) {
  const geo = new THREE.IcosahedronGeometry(r, detail);
  const pos = geo.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i);
    const n = fbm(v.x * 1.6 / r + 9, (v.y + v.z) * 1.6 / r);
    v.multiplyScalar(0.82 + n * 0.42);
    pos.setXYZ(i, v.x, v.y * 0.86, v.z);
  }
  geo.computeVertexNormals();
  _leafSet ??= leafMats(); const m = new THREE.Mesh(geo, _leafSet[Math.floor(rnd() * 3) % 3]);
  m.castShadow = true; m.receiveShadow = true;
  return m;
}
export function realTree(s = 1, detailed = true) {
  const g = new THREE.Group();
  _bark ??= barkMat();
  const trunkH = 1.55;
  const trunk = cyl(0.055, 0.13, trunkH, _bark, 0, trunkH / 2, 0, 9);
  trunk.rotation.z = (rnd() - 0.5) * 0.09; g.add(trunk);
  // cabang
  for (let i = 0; i < (detailed ? 3 : 1); i++) {
    const a = rnd() * Math.PI * 2;
    const br = cyl(0.022, 0.045, 0.85, _bark, Math.cos(a) * 0.3, trunkH + 0.28, Math.sin(a) * 0.3, 7);
    br.rotation.set(Math.sin(a) * 0.75, 0, -Math.cos(a) * 0.75); g.add(br);
  }
  const blobs = detailed
    ? [[0, 2.25, 0, 0.95], [-0.62, 1.9, 0.15, 0.68], [0.66, 1.95, -0.1, 0.72],
       [0.1, 2.75, 0.05, 0.62], [-0.25, 1.7, -0.45, 0.55], [0.3, 1.75, 0.5, 0.58]]
    : [[0, 2.15, 0, 1.0], [0.45, 1.8, 0.1, 0.66], [-0.45, 1.85, -0.1, 0.62]];
  blobs.forEach(([x, y, z, r]) => {
    const b = canopyBlob(r, detailed ? 2 : 1); b.position.set(x, y, z);
    b.rotation.y = rnd() * 6.28; g.add(b);
  });
  g.scale.setScalar(s);
  return g;
}
export function palmTree(s = 1) {
  const g = new THREE.Group(); _bark ??= barkMat();
  const h = 2.6;
  for (let i = 0; i < 5; i++) {
    const seg = cyl(0.075 - i * 0.008, 0.085 - i * 0.008, h / 5, _bark,
      Math.pow(i / 5, 2) * 0.55, (i + 0.5) * h / 5, 0, 8);
    seg.rotation.z = -0.10 - i * 0.035; g.add(seg);
  }
  const top = new THREE.Group(); top.position.set(0.62, h + 0.05, 0);
  _leaf ??= leafMat();
  for (let i = 0; i < 9; i++) {
    const a = i / 9 * Math.PI * 2;
    const frond = canopyBlob(0.62, 1);
    frond.scale.set(1.5, 0.28, 0.5);
    frond.position.set(Math.cos(a) * 0.75, 0.12 - Math.abs(Math.sin(i * 2.3)) * 0.22, Math.sin(a) * 0.75);
    frond.rotation.y = -a; frond.rotation.z = -0.35;
    top.add(frond);
  }
  g.add(top); g.scale.setScalar(s);
  return g;
}
export function bush(s = 1) {
  const b = canopyBlob(0.42, 1); b.scale.y = 0.72;
  const g = new THREE.Group(); b.position.y = 0.3; g.add(b); g.scale.setScalar(s);
  return g;
}
// rumput instanced sederhana (bilah silang) untuk plaza/bukit dekat
export function grassTufts(count, area) {
  const geo = new THREE.ConeGeometry(0.07, 0.26, 5);
  geo.translate(0, 0.17, 0);
  const mat = new THREE.MeshStandardMaterial({ color: 0x3d962c, roughness: 1 });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  const d = new THREE.Object3D(); let placed = 0, guard = 0;
  while (placed < count && guard++ < count * 30) {
    const x = area.x + (rnd() - 0.5) * area.w, z = area.z + (rnd() - 0.5) * area.d;
    if (Math.abs(x) < 1.7 && z > -9 && z < 11) continue;        // jalan plank
    if (Math.hypot(x, z - 6) < 13.5 && z > -3) continue;        // plaza pasir
    d.position.set(x, area.y ?? 0, z);
    d.rotation.y = rnd() * 6.28;
    const sc = 0.7 + rnd() * 0.9; d.scale.set(sc, sc * (0.8 + rnd() * 0.7), sc);
    d.updateMatrix(); inst.setMatrixAt(placed++, d.matrix);
  }
  inst.count = placed; inst.castShadow = false; inst.receiveShadow = true;
  return inst;
}

// ---- bangunan & benteng PBR ----
export function fort(r = 3.4, h = 2.6) {
  const g = new THREE.Group();
  const stone = pbr('coral_stone_wall', 7, 2.2, { bump: 1.1, nrm: 1.15, color: 0xf8eed2 });
  const wall = cyl(r, r * 1.07, h, stone, 0, h / 2, 0, 44); g.add(wall);
  const rim = cyl(r + 0.17, r + 0.17, 0.24, pbr('coral_stone_wall', 7, 0.5, { color: 0xf4e6c4 }), 0, h + 0.09, 0, 44);
  g.add(rim);
  const merlonMat = pbr('old_stone_wall', 0.7, 0.7, { color: 0xf2e4c0, bump: 0.9 });
  const n = Math.floor(r * 7);
  for (let i = 0; i < n; i++) {
    const a = i / n * Math.PI * 2;
    if (Math.abs(Math.sin(a)) < 0.16 && Math.cos(a) > 0) continue;
    const m = box(0.42, 0.44, 0.32, merlonMat, Math.sin(a) * r, h + 0.42, Math.cos(a) * r);
    m.rotation.y = a; g.add(m);
  }
  // gerbang: daun pintu kayu berurat + bingkai + bayangan celah (AO palsu)
  const gate = box(1.18, 1.72, 0.16, pbr('wood_planks', 1, 1.4, { color: 0xb08252 }), 0, 0.86, r * 1.03);
  g.add(gate);
  g.add(box(1.5, 0.24, 0.26, DARKWOOD(), 0, 1.82, r * 1.03));
  for (const s of [-1, 1]) g.add(box(0.22, 1.9, 0.26, DARKWOOD(), s * 0.7, 0.95, r * 1.03));
  g.add(cyl(r - 0.25, r - 0.25, 0.12, pbr('oak_wood_planks', 4, 4), 0, h + 0.18, 0, 40));
  return g;
}
export function house(w = 2.6, h = 1.7, d = 2.2, thatch = false) {
  const g = new THREE.Group();
  const walls = box(w, h, d, pbr('grey_plaster', 1.6, 1.1, { color: 0xfff8e2, bump: 0.35 }), 0, h / 2 + 0.35, 0);
  g.add(walls);
  const dw = DARKWOOD();
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    g.add(box(0.13, h, 0.13, dw, sx * (w / 2 - 0.05), h / 2 + 0.35, sz * (d / 2 - 0.05)));
  g.add(box(w + 0.06, 0.13, 0.11, dw, 0, h + 0.32, d / 2));
  g.add(box(w + 0.06, 0.13, 0.11, dw, 0, 0.42, d / 2));
  g.add(box(0.55, 1.05, 0.07, pbr('wood_planks', 0.7, 1.2, { color: 0x9c7444 }), -w * 0.22, 0.9, d / 2 + 0.02));
  const win = box(0.6, 0.6, 0.07, new THREE.MeshStandardMaterial({
    color: 0x2c3844, roughness: 0.18, metalness: 0.35 }), w * 0.25, 1.25, d / 2 + 0.02);
  g.add(win);
  g.add(box(0.68, 0.08, 0.1, dw, w * 0.25, 1.58, d / 2 + 0.02));
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    g.add(cyl(0.065, 0.075, 0.42, dw, sx * (w / 2 - 0.2), 0.18, sz * (d / 2 - 0.2), 8));
  const roofMat = thatch
    ? pbr('thatch_roof_angled', 2.4, 1.6, { bump: 1.0 })
    : pbr('clay_roof_tiles', 2.6, 1.8, { bump: 0.9, color: 0xe8b088 });
  for (const s of [-1, 1]) {
    const slab = box(w + 0.75, 0.1, d * 0.74, roofMat, 0, h + 0.74, s * d * 0.27);
    slab.rotation.x = s * 0.62; g.add(slab);
  }
  g.add(box(w + 0.8, 0.11, 0.18, dw, 0, h + 1.05, 0));
  return g;
}
export function flagPole(h = 3.2, color = 0xe83828) {
  const g = new THREE.Group();
  g.add(cyl(0.04, 0.06, h, DARKWOOD(), 0, h / 2, 0, 9));
  // bendera bergelombang (geometri terdisplace)
  const fgeo = new THREE.PlaneGeometry(1.05, 0.62, 14, 6);
  const fp = fgeo.attributes.position;
  for (let i = 0; i < fp.count; i++) {
    const x = fp.getX(i);
    fp.setZ(i, Math.sin((x + 0.5) * 5.2) * 0.09 * (x + 0.55));
  }
  fgeo.computeVertexNormals();
  const flag = mesh(fgeo, M(color, { side: THREE.DoubleSide, roughness: 0.9 }), 0.56, h - 0.38, 0);
  g.add(flag);
  const stripe = box(1.02, 0.13, 0.02, M(0xe8b93a, { roughness: 0.9 }), 0.56, h - 0.63, 0.01);
  g.add(stripe);
  g.add(sph(0.07, M(0xd9a441, { metalness: 0.6, roughness: 0.35 }), 0, h + 0.05, 0));
  return g;
}
export function scaffold(w = 3.4, h = 2.6) {
  const g = new THREE.Group(); const wood = pbr('oak_wood_planks', 2, 1); const dw = DARKWOOD();
  for (const sx of [-1, 1]) for (const sz of [-1, 1])
    g.add(cyl(0.055, 0.07, h, dw, sx * w / 2, h / 2, sz * 0.55, 9));
  for (const y of [h * 0.52, h]) {
    g.add(box(w + 0.5, 0.09, 1.45, wood, 0, y, 0));
    const rail = cyl(0.04, 0.04, w, dw, 0, y + 0.55, 0.68, 8);
    rail.rotation.z = Math.PI / 2; g.add(rail);
    for (const sx of [-1, 0, 1]) g.add(cyl(0.035, 0.035, 0.55, dw, sx * w / 2, y + 0.28, 0.68, 7));
  }
  const diag = cyl(0.04, 0.04, h * 1.15, dw, -w / 2 + 0.3, h / 2, 0.6, 8);
  diag.rotation.z = 0.5; g.add(diag);
  const diag2 = cyl(0.04, 0.04, h * 1.15, dw, w / 2 - 0.3, h / 2, -0.6, 8);
  diag2.rotation.z = -0.5; g.add(diag2);
  return g;
}
export function basket(eggs = true) {
  const g = new THREE.Group();
  g.add(cyl(0.34, 0.24, 0.34, pbr('bamboo_wall', 3, 1, { bump: 0.7 }), 0, 0.17, 0, 18));
  const rim = mesh(new THREE.TorusGeometry(0.335, 0.032, 8, 22), DARKWOOD(), 0, 0.34, 0);
  rim.rotation.x = Math.PI / 2; g.add(rim);
  if (eggs) {
    const eggMat = M(0xf5efe0, { roughness: 0.55 });
    for (let i = 0; i < 7; i++) {
      const a = i / 7 * Math.PI * 2;
      g.add(sph(0.105, eggMat, Math.cos(a) * 0.16, 0.40, Math.sin(a) * 0.16, 0.9, 1.12, 0.9));
    }
    g.add(sph(0.105, eggMat, 0, 0.47, 0, 0.9, 1.12, 0.9));
  }
  return g;
}
export function barrel() {
  const g = new THREE.Group();
  const body = cyl(0.285, 0.285, 0.72, pbr('oak_wood_planks', 2.4, 1), 0, 0.36, 0, 18);
  body.scale.set(1, 1, 1); g.add(body);
  const bulge = cyl(0.315, 0.315, 0.3, pbr('oak_wood_planks', 2.4, 0.5), 0, 0.36, 0, 18);
  g.add(bulge);
  for (const y of [0.13, 0.59]) {
    const band = mesh(new THREE.TorusGeometry(0.30, 0.024, 8, 22),
      M(0x3c3f45, { metalness: 0.7, roughness: 0.45 }), 0, y, 0);
    band.rotation.x = Math.PI / 2; g.add(band);
  }
  return g;
}
export function crate(s = 0.62) {
  const g = new THREE.Group(); const dw = DARKWOOD();
  g.add(box(s, s, s, pbr('wood_planks', 1, 1), 0, s / 2, 0));
  g.add(box(s + 0.04, 0.09, s + 0.04, dw, 0, s - 0.05, 0));
  g.add(box(s + 0.04, 0.09, s + 0.04, dw, 0, 0.06, 0));
  for (const sx of [-1, 1]) g.add(box(0.08, s, 0.08, dw, sx * (s / 2 - 0.02), s / 2, s / 2 - 0.02));
  return g;
}
export function stonePile() {
  const g = new THREE.Group();
  const mat = pbr('old_stone_wall', 0.8, 0.8, { color: 0xf0e2c2, bump: 1.0 });
  [[0, 0.22, 0, 0.62], [0.5, 0.18, 0.2, 0.5], [-0.48, 0.16, 0.15, 0.46], [0.1, 0.55, 0.05, 0.5], [-0.2, 0.18, -0.4, 0.44]]
    .forEach(([x, y, z, s]) => { const b = box(s, s * 0.72, s * 0.85, mat, x, y, z); b.rotation.y = x * 2; b.rotation.z = x * 0.12; g.add(b); });
  return g;
}
export function mortarTub() {
  const g = new THREE.Group();
  g.add(box(1.25, 0.42, 0.85, pbr('wood_planks', 1.4, 0.7), 0, 0.21, 0));
  g.add(box(1.12, 0.09, 0.72, pbr('grey_plaster', 1.2, 0.8, { color: 0xf8f0d8, bump: 0.5 }), 0, 0.44, 0));
  const stick = cyl(0.03, 0.03, 1.15, DARKWOOD(), 0.25, 0.75, 0, 8);
  stick.rotation.z = 0.7; g.add(stick);
  return g;
}
export function boat(s = 1, sailColor = 0xfff6de) {
  const g = new THREE.Group();
  const hullMat = pbr('wood_planks', 3, 1, { color: 0xc89c6a });
  const hull = sph(1, hullMat, 0, 0.25, 0, 2.6, 0.62, 0.85); g.add(hull);
  g.add(box(4.4, 0.16, 1.35, pbr('oak_wood_planks', 3, 1), 0, 0.72, 0));
  g.add(box(0.9, 0.75, 1.0, pbr('wood_planks', 1, 1), -1.55, 1.1, 0));
  const roof = mesh(new THREE.ConeGeometry(0.95, 0.55, 4), pbr('thatch_roof_angled', 1.6, 1), -1.55, 1.75, 0);
  roof.rotation.y = Math.PI / 4; roof.scale.set(1.15, 1, 0.85); g.add(roof);
  g.add(cyl(0.055, 0.08, 3.6, DARKWOOD(), 0.35, 2.4, 0, 9));
  // layar kain bergelombang
  const sgeo = new THREE.PlaneGeometry(1.9, 2.3, 12, 10);
  const sp = sgeo.attributes.position;
  for (let i = 0; i < sp.count; i++) {
    const x = sp.getX(i), y = sp.getY(i);
    sp.setZ(i, Math.sin((x / 1.9 + 0.5) * Math.PI) * 0.22 * (1 - Math.abs(y) / 1.6));
  }
  sgeo.computeVertexNormals();
  const sail = mesh(sgeo, new THREE.MeshStandardMaterial({
    color: sailColor, roughness: 0.92, side: THREE.DoubleSide,
    map: loadTex('grey_plaster/grey_plaster_Diffuse_1k.jpg', 2, 2, true) }), 0.42, 2.75, 0);
  sail.rotation.y = Math.PI / 2; g.add(sail);
  const yard = cyl(0.04, 0.04, 2.1, DARKWOOD(), 0.42, 3.92, 0, 8);
  yard.rotation.x = Math.PI / 2; g.add(yard);
  const bow = mesh(new THREE.ConeGeometry(0.34, 1.5, 10), hullMat, 2.75, 0.85, 0);
  bow.rotation.z = -1.15; g.add(bow);
  // tali-temali sederhana
  const ropeMat = M(0x4a3a28, { roughness: 1 });
  [[0.35, 4.15, 0, 2.9, 1.1, 0], [0.35, 4.15, 0, -2.2, 1.0, 0]].forEach(([x1, y1, z1, x2, y2, z2]) => {
    const len = Math.hypot(x2 - x1, y2 - y1);
    const rope = cyl(0.014, 0.014, len, ropeMat, (x1 + x2) / 2, (y1 + y2) / 2, 0, 5);
    rope.rotation.z = Math.atan2(x2 - x1, y2 - y1) + Math.PI;
    rope.castShadow = false; g.add(rope);
  });
  g.scale.setScalar(s);
  return g;
}
export function fence(len = 4) {
  const g = new THREE.Group(); const dw = DARKWOOD();
  const n = Math.floor(len / 0.85);
  for (let i = 0; i <= n; i++) {
    const p = cyl(0.045, 0.06, 0.88, dw, -len / 2 + i * 0.85, 0.42, 0, 8);
    p.rotation.z = (rnd() - 0.5) * 0.05; g.add(p);
  }
  for (const y of [0.38, 0.72]) {
    const r = cyl(0.035, 0.035, len, dw, 0, y, 0, 8);
    r.rotation.z = Math.PI / 2; g.add(r);
  }
  return g;
}
export function plankPath(w = 1.7, len = 9) {
  const g = new THREE.Group();
  const p = box(w, 0.09, len, pbr('oak_wood_planks', 1, Math.round(len / 1.3), { bump: 0.5 }), 0, 0.045, 0);
  g.add(p);
  for (const s of [-1, 1]) g.add(box(0.12, 0.13, len, DARKWOOD(), s * (w / 2 - 0.04), 0.05, 0));
  return g;
}
export function stairs(n = 9, w = 2.0, rise = 0.30, run = 0.52) {
  const g = new THREE.Group();
  const mat = pbr('old_stone_wall', 1.6, 0.8, { color: 0xf2e4c2, bump: 1.0 });
  for (let i = 0; i < n; i++) {
    const st = box(w, rise, run + 0.08, mat, (rnd() - 0.5) * 0.03, rise * (i + 0.5), -run * i);
    g.add(st);
  }
  // dinding samping tangga (retaining) + AO celah
  for (const s of [-1, 1]) {
    const side = box(0.34, n * rise * 0.62, n * run, mat, s * (w / 2 + 0.16), n * rise * 0.30, -n * run / 2 + run / 2);
    g.add(side);
  }
  return g;
}
// bukit bertekstur rumput foto, bentuk kubah landai terdisplace
export function grassHill(r, h, seedOff = 0) {
  const geo = new THREE.SphereGeometry(r, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const n = fbm(x * 0.08 + seedOff, z * 0.08);
    pos.setY(i, y * (h / r) * (0.9 + n * 0.22));
  }
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, pbr('leafy_grass', Math.round(r * 0.9), Math.round(r * 0.9), { bump: 0.7, color: 0x8fc46e }));
  m.castShadow = false; m.receiveShadow = true;
  return m;
}
// bayangan kontak lembut (AO palsu) di kaki tokoh/properti
let _contactTex = null;
export function contactShadow(r = 0.55, opacity = 0.34) {
  _contactTex ??= canvasTex(128, 128, (g, w, h) => {
    const gr = g.createRadialGradient(64, 64, 4, 64, 64, 62);
    gr.addColorStop(0, 'rgba(30,22,12,0.85)');
    gr.addColorStop(0.6, 'rgba(30,22,12,0.42)');
    gr.addColorStop(1, 'rgba(30,22,12,0)');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(r * 2, r * 2),
    new THREE.MeshBasicMaterial({ map: _contactTex, transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.015; m.renderOrder = 2;
  m.castShadow = m.receiveShadow = false;
  return m;
}
// air danau: warna dalam + bump riak prosedural + kilau matahari (roughness rendah)
export function lakeWater(r) {
  // Danau dangkal: hijau-teal keruh, bercak alga/lumpur, riak halus bergerak
  const colorTex = canvasTex(512, 512, (g, w, h) => {
    g.fillStyle = '#3d968a'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w, y = rnd() * h, rad = 18 + rnd() * 90;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      const c = ['rgba(38,110,96,0.35)','rgba(74,140,102,0.30)','rgba(52,128,128,0.32)',
                 'rgba(96,150,110,0.22)','rgba(34,96,104,0.35)'][i % 5];
      gr.addColorStop(0, c); gr.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, rad, 0, 7); g.fill();
    }
    for (let i = 0; i < 900; i++) { // kilau riak kecil
      const y = rnd() * h, x = rnd() * w, len = 6 + rnd() * 26;
      g.strokeStyle = `rgba(210,240,235,${0.05 + rnd() * 0.16})`;
      g.lineWidth = 0.8 + rnd() * 1.4;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + len / 2, y + (rnd() - 0.5) * 3, x + len, y); g.stroke();
    }
  }, 9, 9);
  const ripple = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const y = rnd() * h, x = rnd() * w, len = 10 + rnd() * 40;
      const v = 110 + Math.floor(rnd() * 110);
      g.strokeStyle = `rgba(${v},${v},${v},0.55)`;
      g.lineWidth = 0.8 + rnd() * 1.8;
      g.beginPath(); g.moveTo(x, y);
      g.quadraticCurveTo(x + len / 2, y + (rnd() - 0.5) * 4, x + len, y); g.stroke();
    }
  }, 30, 30);
  const m = new THREE.Mesh(new THREE.CircleGeometry(r, 64),
    new THREE.MeshStandardMaterial({
      map: colorTex, color: 0xdcefe4, roughness: 0.08, metalness: 0.02,
      bumpMap: ripple, bumpScale: 2.4,
      envMapIntensity: 1.25,
    }));
  m.rotation.x = -Math.PI / 2; m.castShadow = false; m.receiveShadow = true;
  m.userData.waterTex = [colorTex, ripple];
  return m;
}
