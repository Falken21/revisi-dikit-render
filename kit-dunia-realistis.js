// ============================================================
// KIT DUNIA GEN REALISTIS — grafik realistis terkunci Falken
// 15 Des 2026 ("Sudah bagus, kunci grafik ini utk video2
// selanjutnya"): tekstur PBR foto CC0 (Poly Haven, tex/),
// cahaya sinematik hangat-dingin, bayangan panjang lembut
// tidak menelan detail, grade film (ACES di scene).
// Karakter kit-setau tetap modelnya, diterangi cahaya sama
// (emissive-nya diturunkan di scene supaya ikut cahaya).
// Skala: tokoh ~2,95 unit, sol y=0. Aset berdiri y=0,
// menghadap +z. Deterministik: update(t) murni waktu.
// Pakai:
//   import { buatKitDuniaRealistis } from './kit-dunia-realistis.js';
//   const D = await buatKitDuniaRealistis(THREE); // muat tekstur
//   const kampung = D.duniaKampung(); scene.add(kampung.group);
//   kampung.update(t);
// Aset: jalanan, warung, gerobakBakso, skuter, rumah, palem,
// pohon, bendera, mejaKantor, kursiKantor, papanNama,
// tiangLampu, gunung, awan, matahari, papanTeks.
// ============================================================

export const DAFTAR_ASET_REALISTIS = [
  'jalanan','warung','gerobak-bakso','skuter','rumah','palem',
  'pohon','bendera','meja-kantor','papan-nama','tiang-lampu',
  'gunung','awan-matahari',
];

const TEX = {
  aspal: 'aerial_asphalt_01', beton: 'concrete',
  kayuOak: 'oak_wood_planks', kayu: 'wood_planks',
  plesterCat: 'painted_plaster_wall', plester: 'grey_plaster',
  bata: 'brick_wall_02', genteng: 'clay_roof_tiles',
  seng: 'corrugated_iron', rumput: 'grass_ground',
  daunHutan: 'forest_leaves_02', daunRumput: 'leafy_grass',
  batu: 'old_stone_wall',
};

export async function buatKitDuniaRealistis(THREE, baseTex = './tex/') {
  const loader = new THREE.TextureLoader();
  const muat = url => new Promise((res, rej) =>
    loader.load(url, res, undefined, rej));
  const peta = {};
  await Promise.all(Object.entries(TEX).map(async ([k, d]) => {
    const [dif, rgh, nor] = await Promise.all([
      muat(`${baseTex}${d}/${d}_Diffuse_1k.jpg`),
      muat(`${baseTex}${d}/${d}_Rough_1k.jpg`),
      muat(`${baseTex}${d}/${d}_nor_gl_1k.jpg`),
    ]);
    dif.colorSpace = THREE.SRGBColorSpace;
    for (const t of [dif, rgh, nor]) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping;
      t.anisotropy = 4;
    }
    peta[k] = { dif, rgh, nor };
  }));

  // material PBR bertekstur; tint opsional, repeat per material
  function pbr(nama, { tint = 0xffffff, rx = 1, ry = 1,
                       rough = 1, metal = 0 } = {}) {
    const p = peta[nama];
    const klon = t => { const c = t.clone();
      c.repeat.set(rx, ry); c.needsUpdate = true; return c; };
    return new THREE.MeshStandardMaterial({
      map: klon(p.dif), roughnessMap: klon(p.rgh),
      normalMap: klon(p.nor), color: tint,
      roughness: rough, metalness: metal,
    });
  }
  const polos = (c, r = .85, m = 0) => new THREE.MeshStandardMaterial(
    { color: c, roughness: r, metalness: m });
  const M = {
    aspal: pbr('aspal', { rx: 6, ry: 6 }),
    trotoar: pbr('plester', { rx: 14, ry: 4, tint: 0xd8d4c9 }),
    kerb: pbr('beton', { tint: 0x8f8b84 }),
    rumput: pbr('rumput', { rx: 10, ry: 10 }),
    dindingWarung: pbr('plesterCat', { rx: 2, ry: 1, tint: 0xf2e3c2 }),
    dindingRumah: pbr('plester', { rx: 2, ry: 1, tint: 0xe8dcc8 }),
    bata: pbr('bata', { rx: 2, ry: 1 }),
    genteng: pbr('genteng', { rx: 3, ry: 2 }),
    seng: pbr('seng', { rx: 3, ry: 1, rough: .7, metal: .35 }),
    kayu: pbr('kayu', { rx: 1, ry: 1 }),
    kayuOak: pbr('kayuOak', { rx: 1, ry: 1 }),
    lantaiKantor: pbr('kayuOak', { rx: 8, ry: 8, tint: 0xe8dcc6 }),
    dindingKantor: pbr('plesterCat', { rx: 7, ry: 2.5, tint: 0xf0ece0 }),
    batangPalem: pbr('kayu', { rx: 2, ry: 5, tint: 0xa8895f }),
    kulitKayu: pbr('kayu', { rx: 2, ry: 4, tint: 0x96754f }),
    daunTex: pbr('daunHutan', { rx: 2, ry: 2 }),
    daunPalem: pbr('daunRumput', { rx: 1, ry: 2, tint: 0x9cc476 }),
    batu: pbr('batu', { rx: 6, ry: 3 }),
    daun: polos(0x3d6b2f, .95), daunTerang: polos(0x54823c, .95),
    catSkuter: polos(0xc7502b, .32, .15),
    krom: polos(0xe8ecf0, .26, .55),
    besiGelap: polos(0x2b2e33, .5, .6),
    karet: polos(0x1c1d20, .95),
    jok: polos(0x3a2e26, .8),
    kaca: new THREE.MeshStandardMaterial({ color: 0xbfe0e8,
      roughness: .08, metalness: .1, transparent: true, opacity: .35 }),
    putih: polos(0xf4f1ea, .7),
    merah: polos(0xb8352a, .8),
  };

  function mesh(geo, m, x = 0, y = 0, z = 0, p) {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true; o.receiveShadow = true;
    if (p) p.add(o);
    return o;
  }
  const box = (w, h, d, m, x, y, z, p) =>
    mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const cyl = (rt, rb, h, m, x, y, z, p, seg = 28) =>
    mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m, x, y, z, p);
  const sph = (r, m, x, y, z, p) =>
    mesh(new THREE.SphereGeometry(r, 36, 26), m, x, y, z, p);
  const grup = (p, x = 0, y = 0, z = 0) => {
    const g = new THREE.Group(); g.position.set(x, y, z);
    if (p) p.add(g); return g;
  };

  // papan teks canvas (papan nama warung/gerobak/kantor)
  function papanTeks(teks, { w = 2.6, h = .62, bg = '#7a2d1e',
      fg = '#fff6e0', sub = '' } = {}) {
    const cv = document.createElement('canvas');
    cv.width = 1024; cv.height = Math.round(1024 * h / w);
    const c = cv.getContext('2d');
    c.fillStyle = bg; c.fillRect(0, 0, cv.width, cv.height);
    c.strokeStyle = fg; c.lineWidth = 10;
    c.strokeRect(14, 14, cv.width - 28, cv.height - 28);
    c.fillStyle = fg; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `900 ${sub ? cv.height * .42 : cv.height * .52}px Arial`;
    c.fillText(teks, cv.width / 2, sub ? cv.height * .36 : cv.height / 2);
    if (sub) { c.font = `700 ${cv.height * .26}px Arial`;
      c.fillText(sub, cv.width / 2, cv.height * .74); }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const g = new THREE.Group();
    box(w + .08, h + .08, .07, M.kayu, 0, 0, -.02, g);
    const muka = mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, roughness: .6 }),
      0, 0, .025, g);
    muka.castShadow = false;
    return g;
  }

  // ---------- jalanan: aspal + trotoar + kerb + rumput ----------
  function jalanan({ lebar = 26, dalam = 16 } = {}) {
    const g = new THREE.Group();
    const aspal = mesh(new THREE.PlaneGeometry(lebar, dalam * .55),
      M.aspal, 0, 0, dalam * .22, g);
    aspal.rotation.x = -Math.PI / 2; aspal.castShadow = false;
    // garis putus tengah jalan
    for (let x = -lebar / 2 + 1; x < lebar / 2; x += 2.2) {
      const garis = box(1.2, .012, .16, M.putih, x, .008, dalam * .30, g);
      garis.castShadow = false;
    }
    const trotoar = box(lebar, .16, dalam * .30, M.trotoar,
      0, .08, -dalam * .10, g);
    trotoar.castShadow = false;
    // nat paving trotoar
    for (let x = -lebar / 2; x <= lebar / 2; x += 1.3)
      box(.035, .165, dalam * .30, M.kerb, x, .082, -dalam * .10, g)
        .castShadow = false;
    // kerb hitam-putih
    for (let x = -lebar / 2 + .4, i = 0; x < lebar / 2; x += .8, i++)
      box(.8, .18, .22, i % 2 ? M.putih : M.besiGelap,
        x, .09, dalam * .055, g);
    const rumput = mesh(new THREE.PlaneGeometry(lebar, dalam * .5),
      M.rumput, 0, -.01, -dalam * .48, g);
    rumput.rotation.x = -Math.PI / 2; rumput.castShadow = false;
    return g;
  }

  // ---------- warung ----------
  function warung({ papan = 'WARUNG BU GEN' } = {}) {
    const g = new THREE.Group();
    box(4.6, 2.9, 3.0, M.dindingWarung, 0, 1.45, -1.2, g);       // badan
    box(4.6, .9, .18, M.bata, 0, .45, .32, g);                   // bata bawah
    const atap = box(5.2, .12, 3.9, M.seng, 0, 3.25, -.9, g);    // atap seng miring
    atap.rotation.x = .16;
    box(4.4, .1, 1.1, M.kayuOak, 0, 1.02, .55, g);               // counter
    // etalase kaca + toples
    box(3.4, .95, .08, M.kayu, -.3, 1.55, .22, g);
    const kaca = box(3.3, .85, .04, M.kaca, -.3, 1.55, .75, g);
    kaca.castShadow = false;
    const warnaToples = [0xd94f30, 0xe8a33d, 0x7aa64b, 0xc9d6df, 0x8a5a3b];
    warnaToples.forEach((w, i) => {
      cyl(.17, .17, .5, polos(w, .35), -1.55 + i * .62, 1.42, .5, g);
      cyl(.18, .18, .07, M.merah, -1.55 + i * .62, 1.71, .5, g);
    });
    // tenda garis
    const tenda = grup(g, 0, 2.62, .95); tenda.rotation.x = -.5;
    for (let i = 0; i < 8; i++)
      box(.58, .04, 1.15, i % 2 ? M.putih : M.merah, -2.03 + i * .58, 0, 0, tenda);
    const p = papanTeks(papan, { w: 3.6, h: .72, bg: '#14532d' });
    p.position.set(0, 3.62, .1); g.add(p);
    // bangku + peti
    box(1.8, .09, .45, M.kayu, .9, .52, 1.35, g);
    box(.09, .52, .4, M.kayu, .15, .26, 1.35, g);
    box(.09, .52, .4, M.kayu, 1.65, .26, 1.35, g);
    box(.62, .62, .62, M.kayu, -2.0, .31, 1.2, g);
    return g;
  }

  // ---------- gerobak bakso ----------
  function gerobakBakso({ papan = 'BAKSO PAK GEN' } = {}) {
    const g = new THREE.Group();
    box(2.5, 1.15, 1.15, M.kayu, 0, 1.05, 0, g);                 // badan kayu
    box(2.6, .09, 1.3, M.kayuOak, 0, 1.67, 0, g);                // meja atas
    // etalase kaca berisi bakso
    box(1.15, .8, .08, M.kayu, -.55, 2.12, -.36, g);
    const kaca = box(1.05, .7, .03, M.kaca, -.55, 2.12, .42, g);
    kaca.castShadow = false;
    for (let i = 0; i < 9; i++)
      sph(.11, polos(0x9a6a4a, .9),
        -.92 + (i % 3) * .36, 1.86 + Math.floor(i / 3) * .24, .18, g);
    // panci kuah + uap
    cyl(.42, .38, .55, M.krom, .72, 1.99, 0, g);
    cyl(.44, .44, .06, M.besiGelap, .72, 2.29, 0, g);
    const uap = [];
    for (let i = 0; i < 5; i++) {
      const s = sph(.13, new THREE.MeshStandardMaterial({
        color: 0xffffff, transparent: true, opacity: .28,
        roughness: 1, depthWrite: false }), .72, 2.5, 0, g);
      s.castShadow = false; uap.push(s);
    }
    // atap + papan
    const atap = box(2.9, .08, 1.7, M.seng, 0, 3.05, 0, g);
    atap.rotation.z = .05;
    [[-1.3, -.65], [1.3, -.65], [-1.3, .65], [1.3, .65]].forEach(([x, z]) =>
      cyl(.035, .035, 1.45, M.kayu, x, 2.35, z, g));
    const p = papanTeks(papan, { w: 2.5, h: .55, bg: '#7a2d1e' });
    p.position.set(0, 2.68, .72); g.add(p);
    // roda piringan kayu + kaki + pegangan dorong
    [-1.05, 1.05].forEach(x => {
      const roda = cyl(.52, .52, .09, M.kayu, x, .52, .35, g);
      roda.rotation.z = Math.PI / 2;
      const hub = cyl(.13, .13, .14, M.besiGelap, x, .52, .35, g);
      hub.rotation.z = Math.PI / 2;
    });
    cyl(.04, .04, .95, M.kayu, -.9, .48, -.45, g);
    cyl(.04, .04, .95, M.kayu, .9, .48, -.45, g);
    const pegangan = cyl(.035, .035, 1.7, M.kayu, 0, 1.25, -.95, g);
    pegangan.rotation.z = Math.PI / 2;
    g.userData.update = t => uap.forEach((s, i) => {
      const f = ((t * .35 + i / 5) % 1);
      s.position.set(.72 + Math.sin(t * 1.7 + i * 2.1) * .1 * f,
        2.45 + f * .85, Math.cos(t * 1.3 + i) * .06 * f);
      const sk = .7 + f * 1.5; s.scale.set(sk, sk, sk);
      s.material.opacity = .30 * (1 - f);
    });
    return g;
  }

  // ---------- tekstur canvas: tapak ban, kulit jok, plat ----------
  function texCanvas(gambar, w = 256, h = 256, rx = 1, ry = 1) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    gambar(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(rx, ry); t.anisotropy = 8;
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }
  const texBan = texCanvas((c, w, h) => {
    c.fillStyle = '#17181a'; c.fillRect(0, 0, w, h);
    c.fillStyle = '#26282c';
    for (let i = 0; i < 16; i++) {           // alur tapak miring
      c.save(); c.translate(i * 16, 0); c.rotate(.5);
      c.fillRect(-4, -30, 8, h + 60); c.restore();
    }
    c.fillStyle = 'rgba(255,255,255,.06)';
    c.fillRect(0, h * .46, w, 3);
  }, 256, 128, 10, 1);
  const texJok = texCanvas((c, w, h) => {
    c.fillStyle = '#33261e'; c.fillRect(0, 0, w, h);
    const rnd = acakSeed(99);
    for (let i = 0; i < 5200; i++) {         // pori kulit jok
      c.fillStyle = rnd() > .5 ? 'rgba(255,225,190,.10)'
                               : 'rgba(0,0,0,.22)';
      c.fillRect(rnd() * w, rnd() * h, 2, 2);
    }
    c.strokeStyle = 'rgba(240,210,170,.55)'; // jahitan
    c.lineWidth = 3; c.setLineDash([10, 7]);
    c.strokeRect(14, 14, w - 28, h - 28);
  }, 256, 256, 2, 1);
  function texPlat(teks) {
    return texCanvas((c, w, h) => {
      c.fillStyle = '#f4f4f0'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#191919'; c.lineWidth = 10;
      c.strokeRect(8, 8, w - 16, h - 16);
      c.fillStyle = '#141414'; c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = '900 74px Arial'; c.fillText(teks, w / 2, h / 2 + 2);
    }, 320, 128);
  }

  // ---------- motor / skuter realistis ----------
  // Bodi siluet samping diekstrusi + bevel besar: membulat
  // berlekuk, perisai kaki melengkung (bukan slab), cat
  // glossy metalik clearcoat-ish, jok kulit bertekstur,
  // setang melengkung, spion oval kaca, lampu kaca,
  // ban tapak bertekstur, velg jari-jari + cakram,
  // knalpot krom, shock pegas, standar samping, plat.
  function skuter({ warna = 0xa83226 } = {}) {
    const g = new THREE.Group();
    const cat = new THREE.MeshPhysicalMaterial({
      color: warna, roughness: .22, metalness: .25,
      clearcoat: .85, clearcoatRoughness: .18 });
    const catGelap = new THREE.MeshPhysicalMaterial({
      color: 0x23262b, roughness: .35, metalness: .3,
      clearcoat: .5, clearcoatRoughness: .3 });
    const bahanBan = new THREE.MeshStandardMaterial({
      map: texBan, bumpMap: texBan, bumpScale: .6, roughness: .96 });
    const bahanJok = new THREE.MeshStandardMaterial({
      map: texJok, bumpMap: texJok, bumpScale: .35, roughness: .82 });

    // roda: ban tapak, velg jari-jari, cakram, kaliper
    const roda = (x, cakram) => {
      const r = grup(g, x, .43, 0);
      mesh(new THREE.TorusGeometry(.305, .125, 22, 52), bahanBan, 0, 0, 0, r);
      const bibir = mesh(new THREE.TorusGeometry(.225, .048, 12, 44),
        M.krom, 0, 0, 0, r);
      bibir.scale.z = 1.5;
      for (let i = 0; i < 14; i++) {          // jari-jari
        const a = i / 14 * Math.PI * 2;
        cabang([Math.cos(a) * .05, Math.sin(a) * .05, i % 2 ? .035 : -.035],
               [Math.cos(a + .22) * .215, Math.sin(a + .22) * .215, 0],
               .017, .017, M.krom, r);
      }
      const hub = cyl(.065, .065, .17, M.besiGelap, 0, 0, 0, r);
      hub.rotation.x = Math.PI / 2;
      if (cakram) {
        const disc = cyl(.155, .155, .022,
          polos(0xb9bec6, .3, .9), 0, 0, .085, r, 40);
        disc.rotation.x = Math.PI / 2;
        for (let i = 0; i < 8; i++) {         // lubang cakram
          const a = i / 8 * Math.PI * 2;
          const lub = cyl(.02, .02, .03, M.besiGelap,
            Math.cos(a) * .115, Math.sin(a) * .115, .085, r, 10);
          lub.rotation.x = Math.PI / 2;
        }
        const kaliper = box(.09, .16, .07, M.merah, -.13, .1, .085, r);
        kaliper.rotation.z = .6;
      }
      return r;
    };
    roda(.98, true); roda(-.98, false);

    // bodi utama: siluet samping ekstrusi bevel
    const siluet = new THREE.Shape();
    siluet.moveTo(.56, 1.70);                              // puncak perisai
    siluet.bezierCurveTo(.88, 1.58, 1.03, 1.24, 1.0, .90); // muka perisai melengkung
    siluet.bezierCurveTo(.98, .62, .78, .46, .48, .40);     // ke lantai kaki
    siluet.lineTo(-.42, .38);
    siluet.bezierCurveTo(-.92, .42, -1.14, .66, -1.13, .98); // buritan membulat
    siluet.bezierCurveTo(-1.12, 1.20, -.88, 1.32, -.45, 1.34);
    siluet.lineTo(-.08, 1.28);                               // bawah jok
    siluet.bezierCurveTo(.10, 1.05, .16, .82, .20, .66);   // lekuk dalam kaki
    siluet.bezierCurveTo(.26, 1.05, .36, 1.45, .56, 1.70);  // sisi dalam perisai
    const geoBodi = new THREE.ExtrudeGeometry(siluet, {
      depth: .24, bevelEnabled: true, bevelThickness: .15,
      bevelSize: .13, bevelSegments: 6, curveSegments: 28 });
    geoBodi.translate(0, 0, -.12);
    mesh(geoBodi, cat, 0, 0, 0, g);
    // panel samping buritan membulat + garis krom
    [-1, 1].forEach(s => {
      const panel = sph(.5, cat, -.72, .98, s * .16, g);
      panel.scale.set(1.0, .66, .22);
    });
    [-1, 1].forEach(s => {
      const inset = sph(.44, new THREE.MeshPhysicalMaterial({
        color: 0x8e2a1e, roughness: .3, metalness: .2,
        clearcoat: .7, clearcoatRoughness: .25 }), -.70, .96, s * .255, g);
      inset.scale.set(1.02, .62, .16);
      for (let i = 0; i < 3; i++)
        box(.34, .035, .02, M.besiGelap, -.86, 1.06 - i * .11, s * .325, g)
          .castShadow = false;
      const strip = box(.85, .045, .025, M.krom, -.62, .66, s * .30, g);
      strip.rotation.z = .06; strip.castShadow = false;
    });
    // lantai kaki karet berusuk
    const lantai = box(.78, .055, .46, M.karet, .06, .47, 0, g);
    lantai.rotation.z = -.03;
    for (let i = 0; i < 6; i++)
      box(.045, .02, .42, M.besiGelap, -.24 + i * .13, .505, 0, g)
        .castShadow = false;
    // lis krom tepi perisai
    const lisTitik = [];
    for (let i = 0; i <= 16; i++) {
      const f = i / 16;
      lisTitik.push(new THREE.Vector3(
        .64 + Math.sin(f * 2.5) * .40, 1.80 - f * 1.28, 0));
    }
    [-.27, .27].forEach(z => {
      const lis = mesh(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(
          lisTitik.map(p => new THREE.Vector3(p.x, p.y, z))),
        32, .02, 8), M.krom, 0, 0, 0, g);
      lis.castShadow = false;
    });
    // spatbor depan + belakang mengikuti roda
    const spatbor = (x, putar) => {
      const s = mesh(new THREE.TorusGeometry(.50, .085, 12, 36, Math.PI * .95),
        cat, x, .43, 0, g);
      s.rotation.z = putar; s.scale.z = 1.55;
      return s;
    };
    spatbor(.98, .25); spatbor(-.98, .95);
    // garpu depan miring ke as roda + tabung shock krom
    [-.11, .11].forEach(z => {
      cabang([.72, 1.72, z], [.98, .43, z], .045, .038, cat, g);
      cabang([.88, .95, z], [.98, .43, z], .032, .032, M.krom, g);
    });
    // leher setang + batok lampu
    cabang([.62, 1.70, 0], [.80, 2.02, 0], .085, .07, cat, g);
    const batok = sph(.21, cat, .84, 2.0, 0, g);
    batok.scale.set(1.05, .92, .95);
    // lampu utama kaca + reflektor + bohlam
    const ringLampu = mesh(new THREE.TorusGeometry(.145, .028, 12, 36),
      M.krom, 1.02, 1.98, 0, g);
    ringLampu.rotation.y = Math.PI / 2 - .18;
    const kacaLampu = sph(.14, new THREE.MeshPhysicalMaterial({
      color: 0xfff3d0, roughness: .06, metalness: 0,
      transparent: true, opacity: .82,
      emissive: 0xffdf9e, emissiveIntensity: .5 }), 1.0, 1.98, 0, g);
    kacaLampu.scale.set(.55, 1, 1); kacaLampu.castShadow = false;
    sph(.055, new THREE.MeshStandardMaterial({ color: 0xffffff,
      emissive: 0xffe9b0, emissiveIntensity: 1.6 }), .99, 1.98, 0, g)
      .castShadow = false;
    // sein amber
    [-1, 1].forEach(s => {
      cabang([.82, 1.86, s * .14], [.86, 1.84, s * .34], .02, .02, M.besiGelap, g);
      const sein = sph(.06, new THREE.MeshStandardMaterial({
        color: 0xe8890c, emissive: 0xcc6600, emissiveIntensity: .35,
        roughness: .25, transparent: true, opacity: .92 }),
        .87, 1.84, s * .40, g);
      sein.scale.set(.8, .9, 1.25); sein.castShadow = false;
    });
    // setang melengkung (tube) + grip berusuk + tuas rem
    const setangTitik = [
      new THREE.Vector3(.74, 2.10, -.52), new THREE.Vector3(.80, 2.13, -.30),
      new THREE.Vector3(.82, 2.12, 0),
      new THREE.Vector3(.80, 2.13, .30), new THREE.Vector3(.74, 2.10, .52)];
    mesh(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(setangTitik), 32, .03, 10), M.krom, 0, 0, 0, g);
    [-1, 1].forEach(s => {
      const grip = cyl(.05, .05, .26, M.karet, .73, 2.10, s * .56, g);
      grip.rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const rusuk = mesh(new THREE.TorusGeometry(.052, .01, 8, 20),
          M.besiGelap, .73, 2.10, s * (.47 + i * .06), g);
        rusuk.castShadow = false;
      }
      cabang([.80, 2.08, s * .36], [.94, 2.0, s * .48], .012, .008, M.krom, g);
      // spion oval: tangkai + cangkang krom + kaca cermin
      cabang([.78, 2.13, s * .34], [.72, 2.44, s * .46], .016, .016, M.krom, g);
      const cangkang = sph(.13, cat, .71, 2.50, s * .48, g);
      cangkang.scale.set(.45, .78, 1.08);
      const kacaSpion = sph(.115, new THREE.MeshStandardMaterial({
        color: 0xcfe4ee, roughness: .08, metalness: .25, emissive: 0x9fc4d8, emissiveIntensity: .25 }), .675, 2.50, s * .48, g);
      kacaSpion.scale.set(.3, .68, .95); kacaSpion.castShadow = false;
    });
    // speedometer kaca
    const speedo = cyl(.105, .115, .07, catGelap, .76, 2.16, 0, g);
    speedo.rotation.z = .5;
    const kacaSpeedo = cyl(.09, .09, .015, new THREE.MeshStandardMaterial({
      color: 0xdfeaf2, roughness: .05, metalness: .4 }), .735, 2.20, 0, g);
    kacaSpeedo.rotation.z = .5; kacaSpeedo.castShadow = false;
    // jok kulit dua tingkat bertekstur + behel belakang krom
    const jokBawah = sph(.52, bahanJok, -.40, 1.46, 0, g);
    jokBawah.scale.set(.98, .26, .45);
    const jokAtas = sph(.46, bahanJok, -.58, 1.54, 0, g);
    jokAtas.scale.set(.86, .24, .42);
    const behel = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.92, 1.44, -.24), new THREE.Vector3(-1.18, 1.52, 0),
      new THREE.Vector3(-.92, 1.44, .24)]), 20, .028, 10), M.krom, 0, 0, 0, g);
    // lampu belakang + plat nomor
    const lampuBelakang = box(.07, .15, .34, new THREE.MeshStandardMaterial({
      color: 0xc02020, emissive: 0x880000, emissiveIntensity: .5,
      roughness: .25 }), -1.16, 1.22, 0, g);
    lampuBelakang.rotation.z = .25; lampuBelakang.castShadow = false;
    const plat = grup(g, -1.24, .86, 0); plat.rotation.z = .38;
    box(.035, .30, .62, M.besiGelap, 0, 0, 0, plat);
    const mukaPlat = mesh(new THREE.PlaneGeometry(.56, .25),
      new THREE.MeshStandardMaterial({ map: texPlat('GEN 16'),
        roughness: .5 }), -.025, 0, 0, plat);
    mukaPlat.rotation.y = -Math.PI / 2; mukaPlat.castShadow = false;
    // mesin + sirip pendingin + swingarm
    const mesin = box(.62, .44, .4, M.besiGelap, -.55, .48, 0, g);
    mesin.rotation.z = .06;
    for (let i = 0; i < 4; i++)
      box(.5, .035, .46, polos(0x3a3e45, .5, .6), -.55, .36 + i * .1, 0, g)
        .castShadow = false;
    cabang([-.45, .5, .16], [-.98, .43, .12], .05, .04, M.besiGelap, g);
    cabang([-.45, .5, -.16], [-.98, .43, -.12], .05, .04, M.besiGelap, g);
    // shock belakang pegas merah (heliks tube)
    [-.17, .17].forEach(z => {
      cabang([-.78, 1.32, z], [-.95, .55, z], .03, .03, M.krom, g);
      const titikPegas = [];
      for (let i = 0; i <= 60; i++) {
        const f = i / 60, a = f * Math.PI * 14;
        titikPegas.push(new THREE.Vector3(
          -.80 - f * .13 + Math.cos(a) * .055,
          1.24 - f * .62, z + Math.sin(a) * .055));
      }
      mesh(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(titikPegas), 120, .016, 6),
        M.merah, 0, 0, 0, g).castShadow = false;
    });
    // knalpot krom: leher melengkung + tabung peredam + ujung
    mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([
      new THREE.Vector3(-.30, .42, .18), new THREE.Vector3(-.55, .30, .30),
      new THREE.Vector3(-.82, .36, .34)]), 20, .045, 10), M.krom, 0, 0, 0, g);
    const peredam = cyl(.068, .095, .68, M.krom, -1.0, .44, .35, g, 28);
    peredam.rotation.z = Math.PI / 2 - .16;
    const ujung = cyl(.055, .07, .1, M.besiGelap, -1.42, .50, .35, g);
    ujung.rotation.z = Math.PI / 2 - .16;
    const lubang = cyl(.038, .038, .03, polos(0x0c0c0e, 1), -1.47, .51, .35, g);
    lubang.rotation.z = Math.PI / 2 - .16;
    // standar samping menapak + kaki standar
    cabang([-.18, .42, .18], [-.34, .02, .52], .028, .024, M.besiGelap, g);
    box(.16, .035, .12, M.besiGelap, -.36, .02, .55, g);
    // emblem kecil dada perisai
    const emblem = cyl(.075, .075, .03, M.krom, 1.0, 1.42, 0, g);
    emblem.rotation.z = Math.PI / 2 - .25;
    return g;
  }

  // ---------- rumah kampung ----------
  function rumah({ dinding = M.dindingRumah } = {}) {
    const g = new THREE.Group();
    box(5.2, 3.1, 4.2, dinding, 0, 1.55, 0, g);
    box(5.2, .8, 4.2, M.bata, 0, .4, 0, g);
    // atap genteng pelana
    const atapGeo = new THREE.CylinderGeometry(0, 3.6, 2.0, 4, 1);
    const atap = mesh(atapGeo, M.genteng, 0, 4.1, 0, g);
    atap.rotation.y = Math.PI / 4; atap.scale.set(1.12, 1, .92);
    // pintu + jendela berbingkai kayu
    box(.95, 2.1, .1, M.kayu, -.9, 1.05, 2.12, g);
    sph(.06, M.krom, -.55, 1.05, 2.2, g);
    [[1.25, 1.85], [-2.0, 1.85]].forEach(([x, y]) => {
      box(1.15, 1.25, .1, M.kayu, x, y, 2.12, g);
      const kaca = box(.95, 1.05, .04,
        new THREE.MeshStandardMaterial({ color: 0x9fc4d4,
          roughness: .12, metalness: .3 }), x, y, 2.18, g);
      kaca.castShadow = false;
      box(.05, 1.05, .05, M.kayu, x, y, 2.2, g);
      box(.95, .05, .05, M.kayu, x, y, 2.2, g);
    });
    // teras
    box(3.4, .14, 1.3, M.trotoar, -.4, .07, 2.75, g);
    const kanopi = box(3.6, .07, 1.5, M.seng, -.4, 2.62, 2.8, g);
    kanopi.rotation.x = .22;
    cyl(.05, .05, 2.5, M.kayu, -2.05, 1.25, 3.35, g);
    cyl(.05, .05, 2.5, M.kayu, 1.25, 1.25, 3.35, g);
    return g;
  }

  // ---------- palem & pohon ----------
  // acak deterministik (seed tetap: render chunk identik)
  function acakSeed(seed) {
    let a = seed >>> 0;
    return () => { a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // cabang silinder meruncing antara dua titik
  function cabang(a, b, r1, r2, m, p) {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const arah = vb.clone().sub(va), len = arah.length();
    const o = mesh(new THREE.CylinderGeometry(r2, r1, len, 12), m, 0, 0, 0, p);
    o.position.copy(va.clone().add(vb).multiplyScalar(.5));
    o.quaternion.setFromUnitVectors(
      new THREE.Vector3(0, 1, 0), arah.normalize());
    return o;
  }

  function palem(tinggi = 5.6) {
    // batang beruas melengkung kulit kayu bertekstur,
    // pelepah melengkung menjuntai dengan anak daun
    // (leaflet) berlapis, bukan bilah dayung pipih.
    const g = new THREE.Group();
    const rnd = acakSeed(7100 + Math.round(tinggi * 100));
    const seg = 13, titikBatang = [];
    for (let i = 0; i <= seg; i++) {
      const f = i / seg;
      titikBatang.push([Math.sin(f * 1.05) * .55, f * tinggi, 0]);
    }
    for (let i = 0; i < seg; i++) {
      const f = i / seg;
      cabang(titikBatang[i], titikBatang[i + 1],
        .20 - f * .085, .185 - f * .085, M.batangPalem, g);
      // cincin ruas palem
      const ring = mesh(new THREE.TorusGeometry(.195 - f * .085, .022, 8, 24),
        M.kulitKayu, titikBatang[i][0], titikBatang[i][1] + .03, 0, g);
      ring.rotation.x = Math.PI / 2; ring.rotation.y = -.09;
    }
    // akar pangkal melebar
    const pangkal = cyl(.20, .34, .5, M.kulitKayu, 0, .22, 0, g);
    pangkal.scale.z = .9;
    const pucukPos = titikBatang[seg];
    const pucuk = grup(g, pucukPos[0] + .06, tinggi, 0);
    // anak daun: geometri belah ketupat memanjang
    const bentukAnak = new THREE.Shape();
    bentukAnak.moveTo(0, 0); bentukAnak.lineTo(.065, .30);
    bentukAnak.lineTo(0, .62); bentukAnak.lineTo(-.065, .30);
    bentukAnak.closePath();
    const geoAnak = new THREE.ShapeGeometry(bentukAnak);
    const bahanAnak = M.daunPalem.clone();
    bahanAnak.side = THREE.DoubleSide;
    const JML_PELEPAH = 14, ANAK_PER = 26;
    const anakDaun = new THREE.InstancedMesh(
      geoAnak, bahanAnak, JML_PELEPAH * ANAK_PER);
    anakDaun.castShadow = true;
    const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
      eul = new THREE.Euler(), skalaV = new THREE.Vector3(),
      posV = new THREE.Vector3(), warna = new THREE.Color();
    const pelepahGrup = [];
    let idx = 0;
    for (let i = 0; i < JML_PELEPAH; i++) {
      const sudut = i / JML_PELEPAH * Math.PI * 2 + rnd() * .25;
      const lapis = i % 3;                    // 3 lapis pelepah
      const angkat = .62 - lapis * .30;       // atas tegak, bawah menjuntai
      const panjang = 1.95 + rnd() * .35 - lapis * .12;
      const arahX = Math.cos(sudut), arahZ = Math.sin(sudut);
      // tulang pelepah melengkung (kurva kuadratik menjuntai)
      const titikTulang = [];
      for (let j = 0; j <= 8; j++) {
        const f = j / 8;
        titikTulang.push(new THREE.Vector3(
          arahX * f * panjang,
          Math.sin(f * Math.PI * .62) * angkat * 1.5 - f * f * 1.25,
          arahZ * f * panjang));
      }
      const tulang = mesh(new THREE.TubeGeometry(
        new THREE.CatmullRomCurve3(titikTulang), 20, .028, 7),
        M.kulitKayu, 0, 0, 0, pucuk);
      tulang.castShadow = false;
      pelepahGrup.push(tulang);
      for (let j = 0; j < ANAK_PER; j++) {
        const sisi = j % 2 ? 1 : -1;
        const f = .14 + Math.floor(j / 2) / (ANAK_PER / 2) * .84;
        const px = arahX * f * panjang, pz = arahZ * f * panjang;
        const py = Math.sin(f * Math.PI * .62) * angkat * 1.5 - f * f * 1.25;
        // anak daun mengipas menyamping dari tulang,
        // condong keluar dan menjuntai ke bawah
        const arahAnak = new THREE.Vector3(
          -arahZ * sisi * .88 + arahX * .38,
          .18 - f * .85,
          arahX * sisi * .88 + arahZ * .38).normalize();
        q.setFromUnitVectors(new THREE.Vector3(0, 1, 0), arahAnak);
        const sk = (1.25 - f * .5) * (.9 + rnd() * .25);
        skalaV.set(sk, sk, sk);
        posV.set(px, py, pz);
        mat4.compose(posV, q, skalaV);
        anakDaun.setMatrixAt(idx, mat4);
        warna.setHSL(.26 + rnd() * .05, .5, .30 + rnd() * .16);
        anakDaun.setColorAt(idx, warna);
        idx++;
      }
    }
    pucuk.add(anakDaun);
    // kelapa muda bergerombol di pangkal pucuk
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      sph(.16, polos(0x7a5a30, .85),
        Math.cos(a) * .24, -.26 - (i % 2) * .1, Math.sin(a) * .24, pucuk);
    }
    g.userData.update = t => {
      pucuk.rotation.z = Math.sin(t * .8) * .018;
      pucuk.rotation.x = Math.cos(t * .63) * .014;
    };
    return g;
  }

  function pohon(tinggi = 4.2) {
    // batang kulit kayu bertekstur bercabang berlapis,
    // tajuk klaster daun bertekstur foto (bukan bola-bola
    // polos): 3 lapis klaster kecil bervariasi warna/ukuran
    // di ujung cabang.
    const g = new THREE.Group();
    const rnd = acakSeed(4200 + Math.round(tinggi * 100));
    const tinggiBatang = tinggi * .52;
    // batang meruncing sedikit melengkung, 4 ruas
    let prev = [0, -.1, 0];
    for (let i = 1; i <= 4; i++) {
      const f = i / 4;
      const titik = [Math.sin(f * 1.4) * .14, f * tinggiBatang, 0];
      cabang(prev, titik, .30 - (f - .25) * .17, .30 - f * .17,
        M.kulitKayu, g);
      prev = titik;
    }
    // akar tunggang melebar di pangkal
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2 + .4;
      cabang([0, .42, 0], [Math.cos(a) * .55, -.06, Math.sin(a) * .55],
        .13, .05, M.kulitKayu, g);
    }
    const pucukBatang = prev;
    // cabang utama + cabang anak, ujungnya titik klaster daun
    const ujungCabang = [];
    const JML_CABANG = 7;
    for (let i = 0; i < JML_CABANG; i++) {
      const a = i / JML_CABANG * Math.PI * 2 + rnd() * .5;
      const jangkau = tinggi * (.21 + rnd() * .09);
      const naik = tinggi * (.24 + rnd() * .26);
      const tengah = [pucukBatang[0] + Math.cos(a) * jangkau * .55,
        pucukBatang[1] + naik * .55, Math.sin(a) * jangkau * .55];
      const ujung = [pucukBatang[0] + Math.cos(a) * jangkau,
        pucukBatang[1] + naik, Math.sin(a) * jangkau];
      cabang(pucukBatang, tengah, .13, .085, M.kulitKayu, g);
      cabang(tengah, ujung, .085, .045, M.kulitKayu, g);
      ujungCabang.push(ujung, tengah);
      // dua ranting anak dari tengah cabang
      for (let k = 0; k < 2; k++) {
        const a2 = a + (k ? .7 : -.7) + rnd() * .3;
        const ujung2 = [tengah[0] + Math.cos(a2) * jangkau * .5,
          tengah[1] + naik * .55, tengah[2] + Math.sin(a2) * jangkau * .5];
        cabang(tengah, ujung2, .055, .028, M.kulitKayu, g);
        ujungCabang.push(ujung2);
      }
    }
    // klaster daun: ikosahedron terdisplace + tekstur daun foto
    const geoKlaster = new THREE.IcosahedronGeometry(1, 2);
    {
      const pos = geoKlaster.attributes.position;
      const v = new THREE.Vector3();
      for (let i = 0; i < pos.count; i++) {
        v.fromBufferAttribute(pos, i);
        const n = Math.sin(v.x * 12.9 + v.y * 7.7) *
                  Math.cos(v.z * 9.3 + v.x * 5.1);
        v.multiplyScalar(1 + n * .09);
        pos.setXYZ(i, v.x, v.y * .82, v.z);
      }
      geoKlaster.computeVertexNormals();
    }
    const bahanKlaster = M.daunTex.clone();
    bahanKlaster.flatShading = false;
    const PER_UJUNG = 5;
    const total = ujungCabang.length * PER_UJUNG + 14;
    const klaster = new THREE.InstancedMesh(geoKlaster, bahanKlaster, total);
    klaster.castShadow = true; klaster.receiveShadow = true;
    const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
      eul = new THREE.Euler(), skalaV = new THREE.Vector3(),
      posV = new THREE.Vector3(), warna = new THREE.Color();
    let idx = 0;
    const taruhKlaster = (cx, cy, cz, r) => {
      eul.set(rnd() * 3, rnd() * 3, rnd() * 3); q.setFromEuler(eul);
      skalaV.set(r * (.85 + rnd() * .4), r * (.7 + rnd() * .35),
        r * (.85 + rnd() * .4));
      posV.set(cx, cy, cz);
      mat4.compose(posV, q, skalaV);
      klaster.setMatrixAt(idx, mat4);
      warna.setHSL(.27 + rnd() * .06, .52, .40 + rnd() * .18);
      klaster.setColorAt(idx, warna);
      idx++;
    };
    for (const u of ujungCabang)
      for (let k = 0; k < PER_UJUNG; k++)
        taruhKlaster(
          u[0] + (rnd() - .5) * .62,
          u[1] + (rnd() - .35) * .7,
          u[2] + (rnd() - .5) * .62,
          tinggi * (.068 + rnd() * .04));
    // lapis atas tengah tajuk
    for (let k = 0; k < 14; k++) {
      const a = rnd() * Math.PI * 2, rr = rnd() * tinggi * .2;
      taruhKlaster(pucukBatang[0] + Math.cos(a) * rr,
        pucukBatang[1] + tinggi * (.34 + rnd() * .16),
        Math.sin(a) * rr, tinggi * (.072 + rnd() * .04));
    }
    g.add(klaster);
    g.userData.update = t => {
      klaster.rotation.z = Math.sin(t * .7) * .012;
      klaster.rotation.x = Math.cos(t * .55) * .010;
    };
    return g;
  }

  // ---------- bendera segitiga ----------
  function bendera({ panjang = 9, tinggi = 4.6 } = {}) {
    const g = new THREE.Group();
    const warna = [0xc0392b, 0xf4f1ea, 0xe8a33d, 0x2e7d6b, 0x3a6ea5];
    const benderaBendera = [];
    const titik = [];
    for (let i = 0; i <= 24; i++) {
      const f = i / 24;
      titik.push(new THREE.Vector3(
        -panjang / 2 + f * panjang,
        tinggi - Math.sin(f * Math.PI) * .85, 0));
    }
    const tali = mesh(new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(titik), 48, .018, 6),
      M.besiGelap, 0, 0, 0, g);
    tali.castShadow = false;
    const bentuk = new THREE.Shape();
    bentuk.moveTo(-.21, 0); bentuk.lineTo(.21, 0); bentuk.lineTo(0, -.52);
    bentuk.closePath();
    const geo = new THREE.ShapeGeometry(bentuk);
    for (let i = 0; i < 15; i++) {
      const f = (i + .5) / 15;
      const b = mesh(geo, new THREE.MeshStandardMaterial({
        color: warna[i % warna.length], roughness: .9,
        side: THREE.DoubleSide }),
        -panjang / 2 + f * panjang,
        tinggi - Math.sin(f * Math.PI) * .85, 0, g);
      b.castShadow = false;
      benderaBendera.push(b);
    }
    g.userData.update = t => benderaBendera.forEach((b, i) => {
      b.rotation.y = Math.sin(t * 2.2 + i * .9) * .38;
      b.rotation.x = Math.cos(t * 1.8 + i * 1.3) * .10;
    });
    return g;
  }

  // ---------- kantor ----------
  function mejaKantor() {
    // Skala ergonomis kit tokoh (perbaikan duduk 16 Des 2026):
    // daun meja atas y=.86, keyboard atas ~.91 di jangkauan
    // tangan pose duduk, monitor tengah y~1.62 menghadap
    // tokoh. Sumbu monitor/keyboard x lokal +.25 (meja
    // diputar PI di ruangKantor, dunia x=-.25 = sumbu tokoh).
    const g = new THREE.Group();
    box(3.0, .1, 1.3, M.kayuOak, 0, .81, 0, g);                  // daun meja atas .86
    box(.9, .76, 1.15, M.kayuOak, 1.0, .40, 0, g);               // laci kanan lokal
    [.18, .42, .66].forEach(y => {
      box(.76, .18, .04, M.kayu, 1.0, y, -.59, g);
      box(.3, .04, .05, M.krom, 1.0, y, -.62, g);
    });
    box(.09, .76, 1.15, M.besiGelap, -1.42, .40, 0, g);          // kaki panel
    // monitor menghadap -z lokal (ke tokoh duduk di sisi -z lokal)
    const mon = grup(g, .25, .86, .25);
    box(.55, .04, .38, M.besiGelap, 0, .02, 0, mon);
    box(.09, .42, .06, M.besiGelap, 0, .24, .04, mon);
    box(1.55, .92, .07, M.besiGelap, 0, .76, 0, mon);            // layar tengah dunia y 1.62
    const cv = document.createElement('canvas');
    cv.width = 640; cv.height = 380;
    const c = cv.getContext('2d');
    c.fillStyle = '#eef3f6'; c.fillRect(0, 0, 640, 380);
    c.fillStyle = '#14532d'; c.fillRect(0, 0, 640, 52);
    c.fillStyle = '#ffffff'; c.font = '700 26px Arial';
    c.fillText('Gen — dokumen', 22, 36);
    c.fillStyle = '#c8d4da';
    for (let i = 0; i < 7; i++)
      c.fillRect(36, 86 + i * 40, 568 - (i % 3) * 130, 17);
    c.fillStyle = '#e8a33d'; c.fillRect(36, 86, 190, 17);
    const layarTex = new THREE.CanvasTexture(cv);
    layarTex.colorSpace = THREE.SRGBColorSpace;
    const layar = mesh(new THREE.PlaneGeometry(1.44, .82),
      new THREE.MeshStandardMaterial({ map: layarTex,
        emissive: 0xffffff, emissiveMap: layarTex,
        emissiveIntensity: .75, roughness: .35 }), 0, .76, -.045, mon);
    layar.rotation.y = Math.PI; layar.castShadow = false;
    const logo = papanTeks('Gen', { w: .52, h: .3, bg: '#14532d' });
    logo.position.set(0, .76, .06); mon.add(logo);
    // keyboard sejajar tangan tokoh, mouse kanan tokoh, mug, kertas
    box(1.15, .045, .42, M.putih, .25, .885, -.55, g);
    for (let r = 0; r < 3; r++) for (let i = 0; i < 12; i++)
      box(.07, .022, .085, polos(0xd8dde2, .6),
        -.24 + i * .089, .918, -.66 + r * .12, g).castShadow = false;
    const mouse = sph(.10, M.besiGelap, .92, .90, -.55, g);
    mouse.scale.set(.75, .45, 1.15);
    cyl(.10, .085, .22, M.merah, -.62, .97, -.42, g);
    const kertas = box(.55, .015, .75, M.putih, -1.05, .868, -.3, g);
    kertas.rotation.y = .18; kertas.castShadow = false;
    return g;
  }
  function kursiKantor() {
    // Skala ergonomis kit tokoh: dudukan atas y=.46 (pinggul
    // sendi duduk .52, paha celana menempel bantalan),
    // sandaran di belakang punggung (z lokal +.42, tokoh
    // menghadap -z lokal), sandaran tangan y .78.
    const g = new THREE.Group();
    const bahan = polos(0x2f3a44, .92);
    box(1.0, .14, .95, bahan, 0, .39, 0, g);                     // dudukan atas .46
    const sandaran = box(.95, 1.05, .14, bahan, 0, 1.02, .46, g);
    sandaran.rotation.x = .08;
    [-.56, .56].forEach(x => {
      box(.08, .34, .08, M.besiGelap, x, .60, .08, g);
      box(.12, .06, .62, M.besiGelap, x, .79, .02, g);
    });
    cyl(.055, .055, .34, M.krom, 0, .20, 0, g);
    for (let i = 0; i < 5; i++) {
      const a = i / 5 * Math.PI * 2;
      const kaki = box(.62, .05, .09, M.besiGelap,
        Math.cos(a) * .30, .08, Math.sin(a) * .30, g);
      kaki.rotation.y = -a;
      sph(.075, M.karet, Math.cos(a) * .58, .075, Math.sin(a) * .58, g);
    }
    return g;
  }

  function papanNama(teks = 'KAMPUNG GEN') {
    const g = new THREE.Group();
    cyl(.06, .07, 2.6, M.kayu, -1.05, 1.3, 0, g);
    cyl(.06, .07, 2.6, M.kayu, 1.05, 1.3, 0, g);
    const p = papanTeks(teks, { w: 2.7, h: .66, bg: '#14532d' });
    p.position.y = 2.35; g.add(p);
    return g;
  }
  function tiangLampu() {
    const g = new THREE.Group();
    cyl(.07, .1, 4.4, M.besiGelap, 0, 2.2, 0, g);
    const lengan = cyl(.045, .045, 1.15, M.besiGelap, .5, 4.38, 0, g);
    lengan.rotation.z = Math.PI / 2 - .18;
    box(.62, .14, .3, M.besiGelap, 1.02, 4.48, 0, g);
    const bohlam = box(.5, .06, .22, new THREE.MeshStandardMaterial({
      color: 0xfff2cc, emissive: 0xffd98a, emissiveIntensity: 1.4 }),
      1.02, 4.4, 0, g);
    bohlam.castShadow = false;
    return g;
  }
  // ---------- gunung realistis ----------
  // Punggungan berlapis: kerucut terdisplace derau sudut
  // (punggungan radial + lembah), warna vertex bergradasi
  // vegetasi hijau kaki -> batu cokelat-abu lereng ->
  // salju puncak tak beraturan, tekstur batu foto CC0,
  // pohon kecil instanced di lereng bawah, kabut atmosfer
  // sprite lembut di kaki + tengah, kaki bukit hijau.
  // Bukan kerucut polos.
  function puncakGunung({ x, z, h, r, seed, saljuDari = .72, turun = .5, vegSampai = .34 }) {
    const rnd = acakSeed(seed);
    const fasa = [rnd() * 9, rnd() * 9, rnd() * 9];
    const geo = new THREE.CylinderGeometry(r * .045, r, h, 110, 30, false);
    const pos = geo.attributes.position;
    const warna = new Float32Array(pos.count * 3);
    const cVeg = new THREE.Color(0x2c5a30), cVeg2 = new THREE.Color(0x3f7038);
    const cBatu = new THREE.Color(0x8a8178), cBatuGelap = new THREE.Color(0x4e4a45);
    const cSalju = new THREE.Color(0xf4f7fa);
    const c = new THREE.Color(), v = new THREE.Vector3();
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      const f = (v.y + h / 2) / h;                 // 0 kaki, 1 puncak
      const a = Math.atan2(v.z, v.x);
      const radial = Math.hypot(v.x, v.z);
      if (radial > .01) {
        // punggungan radial besar + derau sedang + kasar kecil
        const punggung = Math.sin(a * 5 + fasa[0]) * .24
          + Math.sin(a * 9 + fasa[1] + f * 3.2) * .13
          + Math.sin(a * 17 + fasa[2] - f * 6) * .07
          + Math.sin(a * 31 + f * 14) * .03;
        const skala = 1 + punggung * (1 - f * .55);
        v.x *= skala; v.z *= skala;
        // undakan lereng: teras alami halus
        v.y += Math.sin(f * 22 + a * 3) * h * .006 * (1 - f);
        pos.setXYZ(i, v.x, v.y, v.z);
      }
      // warna: vegetasi -> batu -> salju, batas berderau
      const derau = Math.sin(a * 7 + fasa[1]) * .05
        + Math.sin(a * 13 + f * 9) * .035;
      if (f < vegSampai + derau)
        c.copy(cVeg).lerp(cVeg2, .5 + Math.sin(a * 11 + f * 20) * .5);
      else if (f < saljuDari + derau * 1.6) {
        const t = (f - vegSampai) / Math.max(.01, saljuDari - vegSampai);
        c.copy(cVeg2).lerp(cBatu, Math.min(1, t * 1.6));
        if (Math.sin(a * 23 + f * 30) > .55) c.lerp(cBatuGelap, .5);
      } else
        c.copy(cSalju).lerp(cBatu, Math.max(0,
          (saljuDari + derau * 1.6 - f) * 2.2));
      warna[i * 3] = c.r; warna[i * 3 + 1] = c.g; warna[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(warna, 3));
    geo.computeVertexNormals();
    const bahan = M.batu.clone();
    bahan.vertexColors = true;
    bahan.color.set(0xffffff);
    bahan.map = null;
    bahan.flatShading = true;
    bahan.roughness = .96;
    const m = mesh(geo, bahan, x, h / 2 - turun, z, null);
    m.castShadow = m.receiveShadow = false;
    // pohon jarum kecil di lereng bawah-tengah
    const geoPohon = new THREE.ConeGeometry(.16, .62, 7);
    const bahanPohon = polos(0x33502e, .95);
    bahanPohon.flatShading = true;
    const JML = 240;
    const pohonKecil = new THREE.InstancedMesh(geoPohon, bahanPohon, JML);
    const mat4 = new THREE.Matrix4(), q = new THREE.Quaternion(),
      skalaV = new THREE.Vector3(), posV = new THREE.Vector3(),
      warnaP = new THREE.Color();
    for (let i = 0; i < JML; i++) {
      const a = rnd() * Math.PI * 2;
      const f = .10 + Math.pow(rnd(), 1.4) * .34;
      const punggung = Math.sin(a * 5 + fasa[0]) * .16
        + Math.sin(a * 9 + fasa[1] + f * 3.2) * .09;
      const rr = (r * (1 - f) + r * .045 * f) * (1 + punggung * (1 - f * .55));
      posV.set(x + Math.cos(a) * rr * .99, f * h - turun + .18, z + Math.sin(a) * rr * .99);
      const sk = .55 + rnd() * .95;
      skalaV.set(sk, sk * (1 + rnd() * .5), sk);
      q.setFromEuler(new THREE.Euler(0, rnd() * 3, 0));
      mat4.compose(posV, q, skalaV);
      pohonKecil.setMatrixAt(i, mat4);
      warnaP.setHSL(.30 + rnd() * .04, .45, .20 + rnd() * .10);
      pohonKecil.setColorAt(i, warnaP);
    }
    pohonKecil.castShadow = pohonKecil.receiveShadow = false;
    const grupPuncak = new THREE.Group();
    grupPuncak.add(m, pohonKecil);
    return grupPuncak;
  }
  function spriteKabut(lebar, tinggi, opasitas) {
    const cv = document.createElement('canvas');
    cv.width = 256; cv.height = 128;
    const c = cv.getContext('2d');
    const grad = c.createRadialGradient(128, 64, 6, 128, 64, 126);
    grad.addColorStop(0, 'rgba(255,252,246,.95)');
    grad.addColorStop(.55, 'rgba(250,244,232,.45)');
    grad.addColorStop(1, 'rgba(250,244,232,0)');
    c.fillStyle = grad;
    c.save(); c.translate(128, 64); c.scale(1, .5);
    c.translate(-128, -64); c.fillRect(0, -64, 256, 256); c.restore();
    const tex = new THREE.CanvasTexture(cv);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, opacity: opasitas,
      depthWrite: false }));
    s.scale.set(lebar, tinggi, 1);
    return s;
  }
  function gunung() {
    const g = new THREE.Group();
    // tiga puncak berlapis kedalaman + kaki bukit hijau lebar
    g.add(puncakGunung({ x: -11, z: -34, h: 8.6, r: 9.5, seed: 1101, saljuDari: .76 }));
    g.add(puncakGunung({ x: 2.5, z: -40, h: 11.5, r: 12.5, seed: 2202, saljuDari: .70 }));
    g.add(puncakGunung({ x: 14, z: -33, h: 7.6, r: 8.5, seed: 3303, saljuDari: .78 }));
    g.add(puncakGunung({ x: -4, z: -27, h: 3.4, r: 10, seed: 4404, saljuDari: 1.2, turun: 1.5, vegSampai: .95 }));
    g.add(puncakGunung({ x: 10, z: -25, h: 2.8, r: 8, seed: 5505, saljuDari: 1.2, turun: 1.3, vegSampai: .95 }));
    // kabut atmosfer: pita di kaki + selimut tengah lereng
    [[-8, 1.3, -26, 30, 4.5, .16], [9, 1.8, -29, 34, 5.5, .13],
     [0, .9, -23, 36, 4, .15]].forEach(([x, y, z, w, h, o]) => {
      const k = spriteKabut(w, h, o);
      k.position.set(x, y, z); g.add(k);
    });
    g.userData.latar = true;
    return g;
  }

  function awan() {
    const g = new THREE.Group();
    const bahan = new THREE.MeshStandardMaterial({ color: 0xffffff,
      roughness: 1, transparent: true, opacity: .92 });
    [[0, 0, 0, 1.1], [1.0, -.12, .2, .8], [-1.0, -.1, -.15, .75],
     [.45, .32, -.2, .7]].forEach(([x, y, z, r]) => {
      const s = sph(r, bahan, x, y, z, g);
      s.scale.y = .55; s.castShadow = s.receiveShadow = false;
    });
    g.userData.latar = true;
    return g;
  }
  function matahari() {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    const c = cv.getContext('2d');
    const grad = c.createRadialGradient(128, 128, 8, 128, 128, 128);
    grad.addColorStop(0, 'rgba(255,246,214,1)');
    grad.addColorStop(.22, 'rgba(255,214,140,.95)');
    grad.addColorStop(.55, 'rgba(255,170,90,.35)');
    grad.addColorStop(1, 'rgba(255,150,70,0)');
    c.fillStyle = grad; c.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(cv);
    const s = new THREE.Sprite(new THREE.SpriteMaterial({
      map: tex, transparent: true, depthWrite: false }));
    s.scale.set(9, 9, 1); s.userData.latar = true;
    return s;
  }

  // ---------- rakitan kampung ----------
  function duniaKampung() {
    const g = new THREE.Group();
    const penggerak = [];
    const tambah = (aset, x, y, z, ry = 0, latar = false) => {
      aset.position.set(x, y, z); aset.rotation.y = ry;
      if (latar) aset.userData.latar = true;
      if (aset.userData.update) penggerak.push(aset.userData.update);
      g.add(aset); return aset;
    };
    tambah(jalanan({}), 0, 0, 0);
    tambah(warung({}), -2.55, .16, -3.9);
    tambah(gerobakBakso({}), 2.5, .16, -3.4, -.12);
    const sk=tambah(skuter(), -2.35, .16, -1.5, .55); sk.scale.setScalar(.82);
    tambah(papanNama('KAMPUNG GEN'), 5.9, .16, -2.2, -.3);
    tambah(tiangLampu(), -6.4, .16, .6, .4);
    tambah(rumah({}), 5.4, 0, -7.6, -.08, true);
    tambah(rumah({ dinding: M.bata }), -6.8, 0, -8.2, .1, true);
    tambah(palem(5.6), -3.9, 0, -6.6, 0, true);
    tambah(palem(5.0), 4.0, 0, -7.0, 2.2, true);
    tambah(pohon(4.4), 3.5, 0, -5.0, 0, true);
    tambah(pohon(3.9), -1.1, 0, -7.6, 1.1, true);
    const b1 = tambah(bendera({ panjang: 13, tinggi: 5.6 }), 0, 0, -1.4);
    const b2 = tambah(bendera({ panjang: 15, tinggi: 6.6 }), 0, 0, -4.8, 0, true);
    tambah(gunung(), 0, 0, 0, 0, true);
    const awanAwan = [];
    [[-7, 11.5, -24], [6, 13, -28], [0, 14.5, -32]].forEach(([x, y, z], i) => {
      const a = tambah(awan(), x, y, z, 0, true);
      a.scale.setScalar(1.15 + i * .35); awanAwan.push([a, x]);
    });
    tambah(matahari(), -10.5, 8.6, -28, 0, true);
    return { group: g, update: t => {
      penggerak.forEach(u => u(t));
      awanAwan.forEach(([a, x0], i) => {
        a.position.x = x0 + Math.sin(t * .05 + i * 2) * 1.6;
      });
    } };
  }

  // ---------- rakitan kantor ----------
  function ruangKantor() {
    const g = new THREE.Group();
    const lantai = mesh(new THREE.PlaneGeometry(22, 16),
      M.lantaiKantor, 0, 0, 0, g);
    lantai.rotation.x = -Math.PI / 2; lantai.castShadow = false;
    const dinding = box(22, 8, .25, M.dindingKantor, 0, 4, -3.6, g);
    dinding.castShadow = false;
    // jendela besar cahaya sore (latar kabur)
    const jendela = grup(g, 3.4, 3.3, -3.45);
    jendela.userData.latar = true;
    const kacaJ = box(4.6, 3.6, .06, new THREE.MeshStandardMaterial({
      color: 0xffd9a0, emissive: 0xffc98a, emissiveIntensity: .9,
      roughness: .4 }), 0, 0, 0, jendela);
    kacaJ.castShadow = false;
    [-1.55, 0, 1.55].forEach(x => box(.09, 3.6, .09, M.kayu, x, 0, .05, jendela));
    box(4.6, .09, .09, M.kayu, 0, 0, .05, jendela);
    box(4.8, .14, .14, M.kayu, 0, 1.86, .05, jendela);
    box(4.8, .14, .14, M.kayu, 0, -1.86, .05, jendela);
    // rak buku latar
    const rak = grup(g, -4.6, 0, -3.2); rak.userData.latar = true;
    box(2.6, 3.6, .55, M.kayuOak, 0, 1.8, 0, rak);
    const warnaBuku = [0x9c3b2e, 0x2e5f7a, 0xc9a13b, 0x3f6b4f, 0x6b4a7a];
    for (let s = 0; s < 3; s++) {
      box(2.4, .07, .5, M.kayu, 0, .75 + s * 1.05, .06, rak);
      for (let i = 0; i < 8; i++)
        box(.2, .72 + (i % 3) * .09, .38,
          polos(warnaBuku[(i + s) % 5], .85),
          -1.0 + i * .27, 1.15 + s * 1.05, .08, rak);
    }
    // papan kantor + jam
    const p = papanTeks('KANTOR GEN', { w: 3.0, h: .68, bg: '#14532d' });
    p.position.set(-.6, 5.15, -3.42); g.add(p);
    const jam = grup(g, -3.4, 4.6, -3.42);
    cyl(.52, .52, .08, M.besiGelap, 0, 0, 0, jam).rotation.x = Math.PI / 2;
    cyl(.46, .46, .09, M.putih, 0, 0, .01, jam).rotation.x = Math.PI / 2;
    const jarum = box(.05, .36, .03, M.besiGelap, 0, .14, .07, jam);
    jarum.rotation.z = -.7;
    const jarum2 = box(.04, .28, .03, M.merah, .1, .05, .07, jam);
    jarum2.rotation.z = 1.9;
    // meja + kursi ergonomis: tokoh di z=.72 menghadap -z,
    // lutut z=.24 di tepi meja, tangan z~.12 di keyboard,
    // dudukan kursi di bawah pinggul, sandaran di punggung
    const meja = mejaKantor(); meja.position.set(0, 0, -.45);
    meja.rotation.y = Math.PI; g.add(meja);
    const kursi = kursiKantor(); kursi.position.set(-.25, 0, .72);
    g.add(kursi);
    // tanaman pot
    const pot = grup(g, -3.7, 0, -2.3); // jauh dari jalur kamera samping
    cyl(.34, .27, .55, polos(0xa8542f, .9), 0, .28, 0, pot);
    cyl(.04, .05, .8, M.batangPalem, 0, .9, 0, pot);
    [[0, 1.55, 0, .5], [.35, 1.3, .15, .38], [-.33, 1.35, -.1, .36]
    ].forEach(([x, y, z, r], i) =>
      sph(r, i % 2 ? M.daun : M.daunTerang, x, y, z, pot).scale.y = .85);
    return { group: g, update: () => {},
             titikDuduk: { x: -.25, y: 0, z: .72, yaw: Math.PI } };
  }

  return {
    jalanan, warung, gerobakBakso, skuter, rumah, palem, pohon,
    bendera, mejaKantor, kursiKantor, papanNama, tiangLampu,
    gunung, awan, matahari, papanTeks, duniaKampung, ruangKantor, pbr,
  };
}
