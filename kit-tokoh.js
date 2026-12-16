// ============================================================
// KIT TOKOH GEN v1 — modul tokoh reusable (three.js, kode murni)
// Dibangun 16 Des 2026 dari scene uji Typemotion (prod-typemotion-kode).
//
// Prinsip:
// 1. Tokoh dibangun SEKALI di sini, dipakai ulang semua film.
//    Scene film TIDAK membangun ulang tokoh dari bentuk dasar.
// 2. Gerak dasar SELALU hidup: napas, kedip, goyang badan,
//    kepala miring per frasa, tangan bicara. Pose apa pun yang
//    dipilih scene, lapisan hidup ini tetap berjalan di atasnya.
//    (Vonis Falken 16 Des: animasi uji "terlihat kaku" karena
//    pose ditulis per shot tanpa gerak dasar.)
// 3. DETERMINISTIK terhadap t: update(t, state) murni fungsi
//    waktu, tanpa integrasi stateful. Render chunk yang melompat
//    antar frame (0, 179, 358, ...) menghasilkan frame yang sama
//    persis dengan render berurutan. Squash/antisipasi dihitung
//    analitik dari waktu kejadian, bukan simulasi pegas berjalan.
//
// Pakai:
//   import { buatTokoh, squashDi, antisipasi } from './kit-tokoh.js';
//   const hero = buatTokoh(THREE);          // THREE disuntik scene
//   scene.add(hero.group);
//   hero.group.position.set(0, 0, 0.55);    // kaki menapak y=0
//   hero.group.scale.setScalar(1.12);
//   // tiap frame:
//   hero.update(t, {
//     pose: 'presentasi',        // presentasi|jalan|duduk|menunjuk|
//                                // terkejut|senyum|pegangSetang|diam
//     dariPose: 'jalan',         // pose asal saat transisi (opsional)
//     campur: 0.5,               // 0=dariPose penuh, 1=pose penuh
//     ekspresi: 'senyum',        // senyum|wow|setengah|biasa|terkejut
//     bicara: 1,                 // 0..1 amplitudo gestur tangan bicara
//     frasa: 2,                  // indeks frasa -> arah miring kepala
//     squash: squashDi(t, [{t0: 8.0, amp: 0.16}]), // opsional
//   });
// ============================================================

// ---------- easing & util waktu (deterministik) ----------
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const seg = (t, a, b) => clamp01((t - a) / (b - a));
export const lerp = (a, b, v) => a + (b - a) * v;
export const easeOut = v => 1 - Math.pow(1 - v, 3);
export const easeInOut = v => v < .5 ? 4 * v * v * v : 1 - Math.pow(-2 * v + 2, 3) / 2;
export const backOut = v => { const c = 1.70158; return 1 + (c + 1) * Math.pow(v - 1, 3) + c * Math.pow(v - 1, 2); };

// Squash-stretch analitik: tiap kejadian {t0, amp, freq?, decay?}
// memberi gelombang teredam mulai t0. Nilai kembali = faktor
// regang vertikal (1 = normal, <1 gepeng, >1 melar).
// Contoh mendarat: squashDi(t,[{t0:9.25,amp:.16}]) gepeng dulu
// lalu memantul melar kecil, persis pegas tapi tanpa state.
export function squashDi(t, kejadian = []) {
  let s = 0;
  for (const k of kejadian) {
    const dt = t - k.t0;
    if (dt < 0) continue;
    const amp = k.amp ?? .14, freq = k.freq ?? 9, decay = k.decay ?? 7;
    s += -amp * Math.exp(-decay * dt) * Math.cos(freq * dt * Math.PI);
  }
  return 1 + s;
}

// Antisipasi: jongkok kecil SEBELUM gerakan besar (lompat, terkejut).
// Kembali 0..1..0 selama [t0-dur, t0]; scene memakainya untuk
// menurunkan badan / mengecilkan skala sebelum meledak ke pose.
export function antisipasi(t, t0, dur = .28) {
  const v = seg(t, t0 - dur, t0);
  return Math.sin(v * Math.PI) * (t < t0 ? 1 : 0);
}

// Kedip deterministik: mata tertutup ~0,11 dtk tiap ~2,7 dtk,
// fase digeser seed supaya tokoh berbeda tidak berkedip serempak.
export function kedipDi(t, seed = 0) {
  const siklus = 2.7, fase = ((t + seed * 1.37) % siklus) / siklus;
  const lebar = .11 / siklus;
  if (fase > lebar) return 0;
  return Math.sin(fase / lebar * Math.PI);
}

// ---------- definisi pose (target sendi, radian) ----------
// Sumbu: rotasi x = ayun depan-belakang, z = angkat ke samping.
// Lengan menggantung = 0; angkat ke samping penuh = ±2,9 (ke atas).
// Kaki: hip x negatif = paha ke depan; lutut x positif = betis menekuk.
const POSE = {
  diam:        { badanX: 0,    badanZ: 0,
                 shL: [0, -.16],    elL: [0, -.14],
                 shR: [0, .16],     elR: [0, .14],
                 hipL: [0, .10],    lutL: .04,
                 hipR: [0, -.11],   lutR: .04, pinggulY: 0 },
  presentasi:  { badanX: -.03, badanZ: 0,
                 shL: [-.3, -.78],  elL: [-.25, -.66],
                 shR: [-.3, 1.02],   elR: [-.25, .82],
                 hipL: [0, .13],     lutL: .05,
                 hipR: [0, -.14],    lutR: .05, pinggulY: 0 },
  senyum:      { badanX: -.04, badanZ: .03,
                 shL: [-.2, -1.35],  elL: [-.15, -.45],
                 shR: [-.2, 1.5],    elR: [-.15, .5],
                 hipL: [0, .14],     lutL: .06,
                 hipR: [0, -.15],    lutR: .06, pinggulY: 0 },
  menunjuk:    { badanX: -.06, badanZ: -.05,
                 shL: [-.3, -1.05],  elL: [-.25, -.5],
                 shR: [-.15, 2.52],  elR: [-.05, .14],
                 hipL: [0, .15],     lutL: .07,
                 hipR: [0, -.16],    lutR: .07, pinggulY: 0 },
  terkejut:    { badanX: .14,  badanZ: 0,
                 shL: [.2, -2.65],   elL: [0, -.35],
                 shR: [.2, 2.65],    elR: [0, .35],
                 hipL: [.18, .3],    lutL: .22,
                 hipR: [-.14, -.32], lutR: .22, pinggulY: -.06 },
  duduk:       { badanX: -.05, badanZ: 0,
                 shL: [-.55, -.3],   elL: [-.5, -.22],
                 shR: [-.55, .3],    elR: [-.5, .22],
                 hipL: [-1.42, .34], lutL: 1.38,
                 hipR: [-1.42, -.35], lutR: 1.38, pinggulY: -.52 },
  pegangSetang:{ badanX: -.16, badanZ: 0,
                 shL: [-1.02, -.34], elL: [-.28, -.12],
                 shR: [-1.02, .34],  elR: [-.28, .12],
                 hipL: [-1.18, .2],  lutL: 1.05,
                 hipR: [-1.18, -.21], lutR: 1.05, pinggulY: -.34 },
  // jalan: pose dasar, ayunan ditambah lapisan jalan di update()
  jalan:       { badanX: -.09, badanZ: 0,
                 shL: [0, -.18],     elL: [-.35, -.1],
                 shR: [0, .18],      elR: [-.35, .1],
                 hipL: [0, .09],     lutL: .08,
                 hipR: [0, -.1],     lutR: .08, pinggulY: 0 },
};
export const DAFTAR_POSE = Object.keys(POSE);
export const DAFTAR_EKSPRESI = ['senyum', 'wow', 'setengah', 'biasa', 'terkejut'];

// ---------- pembangun tokoh ----------
export function buatTokoh(THREE, opts = {}) {
  const label = opts.label ?? 'Gen';
  const seed = opts.seed ?? 0;
  const mat = (c, r = .72) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: .02 });
  const basic = c => new THREE.MeshBasicMaterial({ color: c });
  function ctex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
  }
  function mesh(geo, material, x = 0, y = 0, z = 0, p) {
    const o = new THREE.Mesh(geo, material); o.position.set(x, y, z);
    o.castShadow = true; o.receiveShadow = false; p.add(o); return o;
  }
  const box = (w, h, d, m, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z, p);
  const sph = (r, m, x, y, z, p) => mesh(new THREE.SphereGeometry(r, 30, 22), m, x, y, z, p);
  const cap = (r, l, m, x, y, z, p) => mesh(new THREE.CapsuleGeometry(r, l, 7, 18), m, x, y, z, p);
  function outline(o, s = 1.06) {
    const m = new THREE.Mesh(o.geometry,
      new THREE.MeshBasicMaterial({ color: 0x111118, side: THREE.BackSide }));
    m.scale.setScalar(s); m.castShadow = false; o.add(m); return o;
  }
  // tungkai bersendi: grup di titik sendi, kapsul menjuntai ke -y
  function limb(p, x, y, z, len, r, m) {
    const g = new THREE.Group(); g.position.set(x, y, z); p.add(g);
    outline(cap(r, len, m, 0, -len / 2, 0, g), 1.14);
    return g;
  }

  const white = mat(0xffffff, .48), black = mat(0x17171f, .65),
        green = mat(0x0aa37a, .42), greenD = mat(0x077a5c, .5),
        orange = mat(0xf26d1d, .62), orangeD = mat(0xd9550f, .68),
        blue = mat(0x1f7ae0, .5), yellow = mat(0xffd23c, .3);

  const group = new THREE.Group();
  const hips = new THREE.Group(); hips.position.y = 1.02; group.add(hips);
  const spine = new THREE.Group(); spine.position.y = .06; hips.add(spine);

  // ---- rompi oranye: lebih pendek & lebar dari v0 (bukan kapsul panjang) ----
  const vest = cap(.57, .16, orange, 0, .42, 0, spine);
  vest.scale.set(1.04, 1, .76); outline(vest, 1.05);
  const belt = cap(.56, .05, orangeD, 0, .02, 0, spine);
  belt.scale.set(1.03, .62, .75); outline(belt, 1.04);
  box(.07, .74, .05, black, 0, .36, .42, spine).castShadow = false; // ritsleting
  const labelMesh = box(.62, .26, .05, new THREE.MeshStandardMaterial({
    map: ctex(512, 220, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      c.strokeStyle = '#14141c'; c.lineWidth = 14; c.strokeRect(7, 7, w - 14, h - 14);
      c.fillStyle = '#e03131'; c.font = '900 128px Arial'; c.textAlign = 'center';
      c.fillText(label, w / 2, 158);
    }), roughness: .65 }), 0, .58, .475, spine);
  labelMesh.castShadow = false;
  [-.28, .28].forEach(px => {
    outline(box(.34, .28, .06, orangeD, px, .10, .43, spine), 1.06);
    box(.34, .07, .065, black, px, .25, .435, spine).castShadow = false;
  });

  // ---- kepala bola putih besar ----
  const headG = new THREE.Group(); headG.position.y = 1.40; spine.add(headG);
  const head = sph(.80, white, 0, .18, 0, headG);
  head.scale.set(1, .94, .86); outline(head, 1.04);
  // helm hijau + penutup telinga + garis putih
  const helmet = mesh(new THREE.SphereGeometry(.86, 34, 20, 0, Math.PI * 2, 0, Math.PI * .46),
    green, 0, .42, -.06, headG);
  helmet.scale.set(1, .92, .9); helmet.rotation.x = -.16; outline(helmet, 1.035);
  [-.80, .80].forEach(px => {
    const ear = sph(.22, greenD, px, .32, -.02, headG);
    ear.scale.set(.45, 1.15, .95); outline(ear, 1.08);
  });
  const stripe = cap(.10, .66, white, 0, 1.06, -.04, headG);
  stripe.scale.set(1, .55, 1); stripe.rotation.x = Math.PI / 2 - .16; outline(stripe, 1.1);
  // kacamata kuning DI HELM: tali hitam melintang + lensa oval
  // berbingkai hitam menyatu dengan tali (perbaikan v0: terbaca
  // dua telur mata sapi karena lensa lepas tanpa tali/bingkai)
  const strap = cap(.085, .78, black, 0, .86, .52, headG);
  strap.scale.set(1, 1, .6); strap.rotation.z = Math.PI / 2; strap.rotation.x = -.28;
  outline(strap, 1.07);
  [-.26, .26].forEach(px => {
    const rim = sph(.175, black, px, .88, .60, headG);
    rim.scale.set(1.28, .84, .42); rim.rotation.x = -.28;
    const lens = sph(.155, yellow, px, .88, .635, headG);
    lens.scale.set(1.28, .84, .42); lens.rotation.x = -.28; lens.castShadow = false;
    const gl = sph(.042, basic(0xffffff), px - .07, .94, .70, headG);
    gl.scale.set(1.5, .6, .4); gl.rotation.z = -.5; gl.castShadow = false;
  });
  // pipi merona (tanpa receiveShadow: perbaikan bercak abu v0)
  const cheekM = new THREE.MeshStandardMaterial({
    color: 0xf6a49a, roughness: .8, transparent: true, opacity: .8 });
  [-.52, .52].forEach(cx => {
    const c = sph(.13, cheekM, cx, -.10, .58, headG);
    c.scale.set(1, .65, .35); c.castShadow = false;
  });

  // ---- wajah: ekspresi 2D berganti, mata bisa berkedip ----
  // Tiap ekspresi = grup mata (diskalakan Y saat kedip) + grup mulut.
  const expr = {};
  function eyePair(pupilDy = 0, half = false, big = false) {
    const grp = new THREE.Group(); grp.position.set(0, .16, 0); headG.add(grp);
    const R = big ? .165 : .145;
    [-.27, .27].forEach(px => {
      const rim = sph(R, black, px, 0, .66, grp); rim.scale.set(.92, 1.18, .4);
      const ew = sph(R * .88, white, px, 0, .685, grp);
      ew.scale.set(.92, 1.18, .4); ew.castShadow = false;
      const pu = sph(big ? .045 : .058, black, px, pupilDy, .76, grp);
      pu.scale.set(1, 1.25, .45); pu.castShadow = false;
      const hl = sph(.02, basic(0xffffff), px + .025, .04 + pupilDy, .80, grp);
      hl.castShadow = false;
      if (half) {
        const lid = sph(R * .97, white, px, .11, .70, grp);
        lid.scale.set(.98, .62, .42); lid.castShadow = false;
        const lash = cap(.028, .17, black, px, .045, .76, grp);
        lash.rotation.z = Math.PI / 2; lash.castShadow = false;
      }
    });
    return grp;
  }
  function closedEyes() {
    const grp = new THREE.Group(); grp.position.set(0, .16, 0); headG.add(grp);
    [-.27, .27].forEach(px => {
      const arc = mesh(new THREE.TorusGeometry(.13, .032, 10, 24, Math.PI),
        black, px, -.02, .70, grp);
      arc.castShadow = false;
    });
    return grp;
  }
  function brows(angkat) {
    const grp = new THREE.Group(); headG.add(grp);
    [-.27, .27].forEach(px => {
      const b = cap(.026, .16, black, px, .42 + angkat, .68, grp);
      b.rotation.z = Math.PI / 2 + (px < 0 ? .16 : -.16) * (angkat > .05 ? 1 : .35);
      b.castShadow = false;
    });
    return grp;
  }
  function mouth(kind) {
    const grp = new THREE.Group(); headG.add(grp);
    if (kind === 'open') {
      const m = sph(.15, mat(0x7c2430, .55), 0, -.30, .64, grp); m.scale.set(1.15, .95, .42);
      const tg = sph(.085, mat(0xf28ba8, .6), 0, -.37, .70, grp);
      tg.scale.set(1.15, .55, .4); tg.castShadow = false;
    } else if (kind === 'o') {
      const m = sph(.11, mat(0x7c2430, .55), 0, -.32, .65, grp);
      m.scale.set(.85, 1.15, .42); outline(m, 1.1);
    } else if (kind === 'oKecil') {
      const m = sph(.075, mat(0x7c2430, .55), 0, -.34, .66, grp);
      m.scale.set(.9, 1.1, .42); outline(m, 1.12);
    } else if (kind === 'grin') {
      const m = sph(.17, mat(0x7c2430, .55), 0, -.28, .62, grp); m.scale.set(1.35, .8, .42);
      box(.30, .11, .05, white, 0, -.21, .70, grp).castShadow = false;
      box(.02, .11, .055, black, 0, -.21, .705, grp).castShadow = false;
    } else { // senyum garis
      const arc = mesh(new THREE.TorusGeometry(.14, .03, 10, 24, Math.PI),
        black, 0, -.22, .68, grp);
      arc.rotation.z = Math.PI; arc.castShadow = false;
    }
    return grp;
  }
  expr.senyum   = { eyes: closedEyes(),        mouth: mouth('open'),   brows: brows(0) };
  expr.wow      = { eyes: eyePair(.02),        mouth: mouth('o'),      brows: brows(.06) };
  expr.setengah = { eyes: eyePair(-.03, true), mouth: mouth('grin'),   brows: brows(0) };
  expr.biasa    = { eyes: eyePair(0),          mouth: mouth('senyum'), brows: brows(0) };
  expr.terkejut = { eyes: eyePair(.05, false, true), mouth: mouth('oKecil'), brows: brows(.13) };
  let ekspresiAktif = 'biasa';
  function setEkspresi(nama) {
    if (!expr[nama]) nama = 'biasa';
    ekspresiAktif = nama;
    for (const k in expr) {
      const on = k === nama;
      expr[k].eyes.visible = on; expr[k].mouth.visible = on; expr[k].brows.visible = on;
    }
  }
  setEkspresi('biasa');

  // ---- lengan tongkat + tangan putih berjari ----
  function arm(side) {
    const sh = limb(spine, .56 * side, .82, 0, .60, .075, black);
    const el = limb(sh, 0, -.66, 0, .52, .065, black);
    const hand = sph(.15, white, 0, -.64, 0, el);
    hand.scale.set(1, 1.1, .7); outline(hand, 1.09);
    [-.07, 0, .07].forEach(dx => {
      const f = cap(.032, .11, white, dx, -.80, .02, el); f.rotation.z = dx * 2.2;
    });
    return { sh, el };
  }
  // ---- kaki bersendi lutut + sepatu biru ----
  function leg(side) {
    const hip = limb(hips, .24 * side, -.02, 0, .44, .082, black);
    const lutut = limb(hip, 0, -.50, 0, .42, .072, black);
    const shoe = sph(.19, blue, 0, -.56, .10, lutut);
    shoe.scale.set(.9, .55, 1.6); outline(shoe, 1.07);
    box(.28, .06, .5, white, 0, -.64, .10, lutut);
    return { hip, lutut };
  }
  const armL = arm(-1), armR = arm(1), legL = leg(-1), legR = leg(1);
  // tinggi total: pinggul 1,02 + kepala sampai ~2,9 (skala 1)

  // ---------- update: pose + lapisan hidup ----------
  function poseCampur(a, b, v) {
    const o = {};
    for (const k in b) {
      o[k] = Array.isArray(b[k])
        ? [lerp(a[k][0], b[k][0], v), lerp(a[k][1], b[k][1], v)]
        : lerp(a[k], b[k], v);
    }
    return o;
  }

  function update(t, state = {}) {
    const poseNama = POSE[state.pose] ? state.pose : 'diam';
    const dariNama = POSE[state.dariPose] ? state.dariPose : poseNama;
    const campur = easeInOut(clamp01(state.campur ?? 1));
    const P = poseCampur(POSE[dariNama], POSE[poseNama], campur);
    const bicara = clamp01(state.bicara ?? 0);
    const frasa = state.frasa ?? Math.floor(t / 1.1);

    // --- lapisan hidup (selalu, pose apa pun) ---
    const napas = Math.sin(t * 2.1 + seed) ;                 // ~0,33 Hz
    const goyang = Math.sin(t * 1.55 + seed * 2);            // goyang badan
    // kepala miring per frasa: target berganti tiap frasa,
    // didekati halus (fungsi t murni: campur dua target berurutan)
    const miringTarget = f => [ -.10, .07, -.05, .11, 0, -.08 ][
      ((f % 6) + 6) % 6];
    const frasaDur = state.frasaDur ?? 1.1;
    const fIdx = Math.floor(t / frasaDur);
    const fCampur = easeInOut(seg(t, (fIdx + .72) * frasaDur, (fIdx + 1) * frasaDur));
    const miring = lerp(miringTarget(fIdx), miringTarget(fIdx + 1), fCampur);
    void frasa;

    // squash-stretch + antisipasi dari scene (analitik)
    const sq = state.squash ?? 1;
    const anti = state.antisipasi ?? 0;
    const sqTotal = sq * (1 - anti * .13);
    group.scale.y = (state.skala ?? 1) * sqTotal;
    const lebar = 1 / Math.sqrt(Math.max(.55, sqTotal));
    group.scale.x = (state.skala ?? 1) * lebar;
    group.scale.z = (state.skala ?? 1) * lebar;

    hips.position.y = 1.02 + P.pinggulY + napas * .018 - anti * .10;
    spine.rotation.x = P.badanX + napas * .022;
    spine.rotation.z = P.badanZ + goyang * .028;
    spine.scale.y = 1 + napas * .016;                        // dada naik-turun
    spine.scale.x = 1 - napas * .008;
    headG.rotation.z = miring + goyang * .035;
    headG.rotation.x = Math.sin(t * 2.6 + seed) * .028
      + bicara * Math.sin(t * 5.2) * .035;                   // angguk bicara
    headG.rotation.y = Math.sin(t * .9 + seed) * .05;
    headG.position.y = 1.40 + napas * .02;

    // --- tangan bicara: gestur asimetris, siku tertinggal fase ---
    const g1 = Math.sin(t * 4.6 + seed), g2 = Math.sin(t * 3.7 + 1.9 + seed);
    const gSiku = Math.sin(t * 4.6 - .85 + seed);
    let shL = [...P.shL], elL = [...P.elL], shR = [...P.shR], elR = [...P.elR];
    if (bicara > 0) {
      shR[1] += g1 * .30 * bicara;  shR[0] += g2 * .16 * bicara;
      elR[1] += gSiku * .26 * bicara;
      shL[1] += g2 * .24 * bicara;  shL[0] += g1 * .13 * bicara;
      elL[1] += Math.sin(t * 3.7 + 1.0 + seed) * .22 * bicara;
    }
    // goyang idle kecil tetap ada walau tidak bicara
    shL[1] += goyang * .035; shR[1] -= goyang * .035;
    elL[1] += napas * .03;   elR[1] -= napas * .03;

    let hipL = [...P.hipL], hipR = [...P.hipR];
    let lutL = P.lutL, lutR = P.lutR;

    // --- lapisan jalan: ayunan berlawanan, lutut menekuk saat
    // kaki berayun ke depan, bob 2x per langkah, badan bergoyang ---
    const jalanBobot = poseNama === 'jalan' ? campur
      : dariNama === 'jalan' ? 1 - campur : 0;
    if (jalanBobot > 0) {
      const cadence = state.cadence ?? 2.05;                  // langkah/dtk
      const fase = t * cadence * Math.PI;                    // 1 siklus = 2 langkah
      const ayun = .62;
      hipL[0] += Math.sin(fase) * ayun * jalanBobot;
      hipR[0] += Math.sin(fase + Math.PI) * ayun * jalanBobot;
      lutL += Math.max(0, Math.sin(fase - 1.15)) * .85 * jalanBobot;
      lutR += Math.max(0, Math.sin(fase + Math.PI - 1.15)) * .85 * jalanBobot;
      shL[0] += Math.sin(fase + Math.PI) * .55 * jalanBobot;
      shR[0] += Math.sin(fase) * .55 * jalanBobot;
      elL[0] += (-.25 + Math.sin(fase + Math.PI) * .2) * jalanBobot;
      elR[0] += (-.25 + Math.sin(fase) * .2) * jalanBobot;
      hips.position.y += Math.abs(Math.sin(fase)) * .075 * jalanBobot;
      spine.rotation.z += Math.sin(fase) * .055 * jalanBobot;
      spine.rotation.y = Math.sin(fase) * .09 * jalanBobot;
      headG.rotation.z += Math.sin(fase) * .04 * jalanBobot;
    } else {
      spine.rotation.y = goyang * .03;
    }

    const dudukBobot = poseNama === 'duduk' ? campur
      : dariNama === 'duduk' ? 1 - campur : 0;
    legL.hip.position.x = -.24 - dudukBobot * .13;
    legR.hip.position.x = .24 + dudukBobot * .13;
    armL.sh.rotation.set(shL[0], 0, shL[1]);
    armL.el.rotation.set(elL[0], 0, elL[1]);
    armR.sh.rotation.set(shR[0], 0, shR[1]);
    armR.el.rotation.set(elR[0], 0, elR[1]);
    legL.hip.rotation.set(hipL[0], 0, hipL[1]);
    legL.lutut.rotation.x = lutL;
    legR.hip.rotation.set(hipR[0], 0, hipR[1]);
    legR.lutut.rotation.x = lutR;

    // --- ekspresi + kedip ---
    if (state.ekspresi && state.ekspresi !== ekspresiAktif) setEkspresi(state.ekspresi);
    const kedip = kedipDi(t, seed);
    const mata = expr[ekspresiAktif].eyes;
    mata.scale.y = ekspresiAktif === 'senyum' ? 1 : 1 - kedip * .88;
    // alis ikut hidup: naik kecil saat bicara
    expr[ekspresiAktif].brows.position.y = bicara * Math.max(0, Math.sin(t * 4.6)) * .03;
    return group;
  }

  return {
    group, hips, spine, headG,
    armL, armR, legL, legR, expr,
    setEkspresi, update,
    get ekspresi() { return ekspresiAktif; },
  };
}
