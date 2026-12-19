import * as THREE from 'three';

// Stickman semi-3D sesuai SPESIFIKASI-GAYA.md (bedah ulang 18 Des 2026)
// Tinggi tokoh = 2.0 unit. Kepala Ø0.64 (32%), torso 0.62, kaki terlihat 0.60.

export function canvasTex(w, h, draw, rx = 1, ry = 1) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
export const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0.0, ...o });
export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
  m.castShadow = true; m.receiveShadow = true; return m;
}
export const sph = (r, mat, x, y, z, sx = 1, sy = 1, sz = 1) => {
  const m = mesh(new THREE.SphereGeometry(r, 28, 22), mat, x, y, z); m.scale.set(sx, sy, sz); return m;
};
export const cyl = (rt, rb, h, mat, x, y, z, seg = 20) =>
  mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat, x, y, z);
export const box = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);

const WHITE = M(0xf7f3ea, { roughness: 0.65 });
const BLACK = M(0x1c1a18, { roughness: 0.7 });
const GOLD = M(0xd9a441, { roughness: 0.35, metalness: 0.55 });

export function scaleTex(base, dot) {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = base; g.fillRect(0, 0, w, h);
    const s = 32;
    for (let y = 0; y < h / s + 1; y++) for (let x = -1; x < w / s + 1; x++) {
      const cx = x * s + (y % 2 ? s / 2 : 0), cy = y * s;
      g.beginPath(); g.arc(cx, cy, s * 0.62, 0, Math.PI, false);
      g.fillStyle = dot; g.fill();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 3; g.stroke();
      g.beginPath(); g.arc(cx, cy + 4, 4, 0, 7); g.fillStyle = 'rgba(255,215,130,.8)'; g.fill();
    }
  }, 3, 2);
}

function face(expr, beard, mustache) {
  const g = new THREE.Group(); g.userData.eyes = [];
  const R = 0.32, cy = 1.70;
  // mata titik kecil, rendah, berjauhan
  for (const s of [-1, 1]) {
    const eye = sph(0.028, BLACK, s * 0.115, cy - 0.045, R * 0.94, 0.85, 1.25, 0.45);
    eye.castShadow = false; g.add(eye); g.userData.eyes.push(eye);
    const brow = box(0.105, 0.020, 0.012, BLACK, s * 0.118, cy + 0.045, R * 0.95);
    brow.rotation.z = s * (expr === 'angry' ? -0.42 : expr === 'surprised' ? 0.18 : -0.10);
    brow.castShadow = false; g.add(brow);
  }
  // mulut kecil di bawah tengah
  const my = cy - 0.165, mz = R * 0.965;
  if (expr === 'open' || expr === 'laugh') {
    const mouth = sph(0.052, M(0x5a1f1a), 0, my, mz, 0.85, expr === 'laugh' ? 1.25 : 1.05, 0.35);
    mouth.castShadow = false; g.add(mouth);
    const tongue = sph(0.032, M(0xd96a6a), 0, my - 0.028, mz + 0.012, 1, 0.55, 0.3);
    tongue.castShadow = false; g.add(tongue);
  } else if (expr === 'o') {
    const mouth = sph(0.034, M(0x5a1f1a), 0, my, mz, 0.9, 1.1, 0.35);
    mouth.castShadow = false; g.add(mouth);
  } else if (expr === 'flat') {
    const mouth = box(0.085, 0.016, 0.012, BLACK, 0, my, mz); mouth.castShadow = false; g.add(mouth);
  } else { // smile / grin
    const arc = mesh(new THREE.TorusGeometry(0.055, 0.013, 8, 20, Math.PI * 0.85), BLACK, 0, my + 0.02, mz);
    arc.rotation.z = Math.PI + Math.PI * 0.075; arc.castShadow = false; g.add(arc);
  }
  if (mustache) {
    for (const s of [-1, 1]) {
      const mo = sph(0.055, BLACK, s * 0.062, my + 0.045, mz + 0.005, 1.5, 0.42, 0.4);
      mo.rotation.z = s * -0.35; mo.castShadow = false; g.add(mo);
    }
  }
  if (beard) {
    const b = sph(0.16, BLACK, 0, cy - 0.30, R * 0.62, 0.95, 1.25, 0.62);
    g.add(b);
    const b2 = sph(0.10, BLACK, 0, cy - 0.44, R * 0.55, 0.8, 1.1, 0.55);
    g.add(b2);
  }
  return g;
}

function hat(kind, color) {
  const g = new THREE.Group(); const y = 1.94;
  if (kind === 'raja') {
    const brim = cyl(0.30, 0.52, 0.07, M(0x5a3220), 0, y, 0, 28); g.add(brim);
    g.add(cyl(0.27, 0.30, 0.16, M(0x6e3d24), 0, y + 0.10, 0, 28));
    const band = cyl(0.305, 0.315, 0.055, M(0x2e4a7a), 0, y + 0.045, 0, 28); g.add(band);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8 - 0.5) * 1.9;
      g.add(sph(0.026, M(0xe8e2d2), Math.sin(a) * 0.315, y + 0.045, Math.cos(a) * 0.315));
    }
    // mahkota emas kecil + bulu
    g.add(cyl(0.035, 0.055, 0.13, GOLD, 0, y + 0.24, 0));
    for (const s of [-1, 0, 1]) {
      const spike = mesh(new THREE.ConeGeometry(0.022, 0.13, 8), GOLD, s * 0.045, y + 0.33, 0);
      spike.rotation.z = s * -0.35; g.add(spike);
    }
    const plume = sph(0.09, M(0x27407c), 0.30, y + 0.20, -0.05, 2.4, 0.55, 0.5);
    plume.rotation.z = -0.5; g.add(plume);
    const plume2 = sph(0.07, M(0xf0ead8), 0.22, y + 0.16, -0.02, 2.0, 0.5, 0.45);
    plume2.rotation.z = -0.45; g.add(plume2);
  } else if (kind === 'tricorn') {
    const brim = cyl(0.34, 0.50, 0.06, M(0x24211f), 0, y, 0, 3);
    brim.rotation.y = Math.PI / 6; brim.scale.set(1.15, 1, 0.92); g.add(brim);
    g.add(cyl(0.26, 0.30, 0.17, M(0x2e2a27), 0, y + 0.10, 0, 24));
    g.add(cyl(0.305, 0.315, 0.05, M(0xa02318), 0, y + 0.04, 0, 24));
    g.add(sph(0.045, M(0xc22a1c), 0.20, y + 0.06, 0.24));
  } else if (kind === 'caping') {
    const cone = mesh(new THREE.ConeGeometry(0.46, 0.20, 28), M(0xd9b96a, { roughness: 0.95 }), 0, y + 0.05, 0);
    g.add(cone);
    g.add(cyl(0.465, 0.465, 0.018, M(0xb08d42), 0, y - 0.045, 0, 28));
  } else if (kind === 'ikat') {
    const band = mesh(new THREE.TorusGeometry(0.315, 0.045, 10, 28), M(color), 0, y - 0.02, 0);
    band.rotation.x = Math.PI / 2; g.add(band);
    g.add(sph(0.11, BLACK, 0, y + 0.10, -0.10)); // sanggul
  } else if (kind === 'peci') {
    g.add(cyl(0.27, 0.30, 0.15, M(color), 0, y + 0.05, 0, 24));
  }
  return g;
}

// opts: {tunic, armor:bool, armorBase, armorDot, hat, hatColor, expr, beard, mustache, legColor, sash}
export function makeChar(opts = {}) {
  const o = Object.assign({ tunic: 0x8a5a33, armor: false, armorBase: '#6e2a20', armorDot: '#8a3a28',
    hat: 'caping', hatColor: 0xa02318, expr: 'smile', beard: false, mustache: false,
    legColor: 0xf2ead8, sash: null }, opts);
  const g = new THREE.Group();

  // kaki berporos di pinggul (bisa melangkah) + boot
  const legs = {};
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const pivot = new THREE.Group(); pivot.position.set(s * 0.115, 0.62, 0);
    pivot.add(cyl(0.062, 0.056, 0.56, M(o.legColor), 0, -0.28, 0));
    pivot.add(box(0.13, 0.09, 0.24, BLACK, 0, -0.575, 0.045));
    g.add(pivot); legs[side] = pivot;
  }
  // rok tunik / panel zirah
  if (o.armor) {
    for (let i = 0; i < 7; i++) {
      const a = (i / 6 - 0.5) * 2.4;
      const p = box(0.17, 0.30, 0.035, new THREE.MeshStandardMaterial({ map: scaleTex(o.armorBase, o.armorDot), roughness: 0.8 }),
        Math.sin(a) * 0.30, 0.72, Math.cos(a) * 0.30);
      p.rotation.y = a; p.rotation.x = 0.10; g.add(p);
    }
  } else {
    g.add(cyl(0.27, 0.37, 0.34, M(o.tunic), 0, 0.74, 0, 24));
  }
  // torso
  const torsoMat = o.armor
    ? new THREE.MeshStandardMaterial({ map: scaleTex(o.armorBase, o.armorDot), roughness: 0.8 })
    : M(o.tunic);
  const torso = cyl(0.255, 0.29, 0.56, torsoMat, 0, 1.13, 0, 24);
  torso.scale.z = 0.88; g.add(torso);
  // sabuk + gesper emas bundar besar
  g.add(cyl(0.30, 0.31, 0.11, M(0x4a2f1c), 0, 0.90, 0, 24));
  const buckle = cyl(0.085, 0.085, 0.035, GOLD, 0, 0.90, 0.29, 20);
  buckle.rotation.x = Math.PI / 2; g.add(buckle);
  g.add(sph(0.038, M(0xa02318), 0, 0.90, 0.315, 1, 1, 0.5));
  // kerah
  g.add(cyl(0.20, 0.26, 0.10, M(o.tunic), 0, 1.43, 0, 24));
  if (o.sash) {
    const s = box(0.13, 0.62, 0.03, M(o.sash), 0.02, 1.16, 0.245);
    s.rotation.z = 0.6; g.add(s);
  }
  // lengan: pivot bahu, lengan baju kerucut + lengan bawah putih + tangan hitam
  const arms = {};
  for (const side of ['L', 'R']) {
    const s = side === 'L' ? -1 : 1;
    const pivot = new THREE.Group(); pivot.position.set(s * 0.27, 1.34, 0);
    const sleeve = cyl(0.085, 0.115, 0.26, M(o.tunic), s * 0.045, -0.10, 0);
    sleeve.rotation.z = s * 0.35; pivot.add(sleeve);
    const fore = cyl(0.055, 0.05, 0.34, WHITE, s * 0.115, -0.36, 0);
    fore.rotation.z = s * 0.18; pivot.add(fore);
    pivot.add(sph(0.068, BLACK, s * 0.15, -0.55, 0, 0.9, 1.05, 0.9));
    pivot.rotation.z = s * 0.22;
    g.add(pivot); arms[side] = pivot;
  }
  // kepala: rambut hitam membingkai + wajah putih hampir bola
  const headGroup = new THREE.Group(); headGroup.position.set(0, 1.42, 0);
  const hair = sph(0.332, BLACK, 0, 0.295, -0.055, 1, 0.94, 1); headGroup.add(hair);
  const head = sph(0.32, WHITE, 0, 0.28, 0.018, 1, 0.93, 0.97); headGroup.add(head);
  const faceGroup = face(o.expr, o.beard, o.mustache); faceGroup.position.y = -1.42;
  headGroup.add(faceGroup);
  const hatGroup = hat(o.hat, o.hatColor); hatGroup.position.y = -1.42;
  headGroup.add(hatGroup);
  g.add(headGroup);
  g.userData.arms = arms;
  g.userData.legs = legs;
  g.userData.head = headGroup;
  g.userData.face = faceGroup;
  g.userData.exprOpts = { beard: o.beard, mustache: o.mustache };
  g.userData.expr = o.expr;
  return g;
}

export function pose(char, name) {
  const { L, R } = char.userData.arms;
  if (name === 'point') { R.rotation.z = -1.85; R.rotation.x = -0.2; L.rotation.z = 0.35; }
  else if (name === 'carry') { L.rotation.x = -1.15; R.rotation.x = -1.15; L.rotation.z = 0.45; R.rotation.z = -0.45; }
  else if (name === 'wave') { R.rotation.z = -2.6; L.rotation.z = 0.3; }
  else if (name === 'hips') { L.rotation.z = 0.85; R.rotation.z = -0.85; L.rotation.x = 0.25; R.rotation.x = 0.25; }
  else if (name === 'hold') { R.rotation.x = -0.95; R.rotation.z = -0.25; L.rotation.z = 0.3; }
  else if (name === 'cheer') { L.rotation.z = 2.7; R.rotation.z = -2.7; }
}

// Tukar ekspresi wajah di dalam shot (per kalimat) — perbaikan gerak 19 Des 2026
export function setExpr(char, expr) {
  if (!char.userData.face || char.userData.expr === expr) return;
  const old = char.userData.face;
  const nf = face(expr, char.userData.exprOpts.beard, char.userData.exprOpts.mustache);
  nf.position.y = -1.42;
  char.userData.head.remove(old);
  char.userData.head.add(nf);
  char.userData.face = nf;
  char.userData.expr = expr;
}
export function blink(char, t, phase = 0) {
  const eyes = char.userData.face?.userData.eyes || [];
  const cyc = (t * 0.45 + phase) % 1;
  const k = cyc > 0.965 ? 0.12 : 1;
  eyes.forEach(e => { e.scale.y = 1.25 * k; });
}
