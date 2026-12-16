// Kit Dunia Pala — dunia khusus narasi "Pala Lebih Mahal dari Emas".
// Memakai kit-dunia-realistis (pohon/palem/gunung/awan/matahari/rumah/papanTeks)
// + grafik realistis terkunci. Semua builder: {group, update(t)} deterministik.
// Elemen latar ditandai userData.latar=true untuk DOF blur (grammar Typemotion).
export function buatKitDuniaPala(THREE, D) {
  const pbr = D && D.pbr ? D.pbr : null;
  const M = {
    emas: new THREE.MeshStandardMaterial({ color: 0xf2c230, metalness: .95, roughness: .22 }),
    krom: new THREE.MeshStandardMaterial({ color: 0xd9dee2, metalness: .95, roughness: .18 }),
    kayu: pbr ? pbr('kayu', { rx: 2, ry: 1, tint: 0xb98a5e }) : new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: .85 }),
    kayuTua: pbr ? pbr('kayu', { rx: 3, ry: 1, tint: 0x9a7448 }) : new THREE.MeshStandardMaterial({ color: 0x5d3a1e, roughness: .9 }),
    pala: new THREE.MeshStandardMaterial({ color: 0x6e3b1e, roughness: .55 }),
    fuli: new THREE.MeshStandardMaterial({ color: 0xc23b2a, roughness: .5 }),
    daun: pbr ? pbr('daunHutan', { rx: 3, ry: 2, tint: 0x9fbf8a }) : new THREE.MeshStandardMaterial({ color: 0x2e6b34, roughness: .8 }),
    rumput: new THREE.MeshStandardMaterial({ color: 0x4a7c3a, roughness: .95 }),
    pasir: new THREE.MeshStandardMaterial({ color: 0xe3cf9e, roughness: .95 }),
    laut: new THREE.MeshStandardMaterial({ color: 0x1d6f8e, roughness: .18, metalness: .05, emissive: 0x0d3d52, emissiveIntensity: .3 }),
    batu: pbr ? pbr('batu', { rx: 4, ry: 2, tint: 0xb8a88e }) : new THREE.MeshStandardMaterial({ color: 0x6b5a4a, roughness: .95 }),
    lava: new THREE.MeshStandardMaterial({ color: 0xff5a1e, emissive: 0xff4400, emissiveIntensity: 1.6, roughness: .4 }),
    layar: new THREE.MeshStandardMaterial({ color: 0xf3ead2, roughness: .92, side: THREE.DoubleSide }),
    merah: new THREE.MeshStandardMaterial({ color: 0xa83226, roughness: .75 }),
    putih: new THREE.MeshStandardMaterial({ color: 0xf5f0e2, roughness: .85 }),
    bata: pbr ? pbr('bata', { rx: 3, ry: 2 }) : new THREE.MeshStandardMaterial({ color: 0x8a4a34, roughness: .9 }),
    karung: pbr ? pbr('plester', { rx: 2, ry: 2, tint: 0xc7a878 }) : new THREE.MeshStandardMaterial({ color: 0xb59a68, roughness: .95 }),
    gedung: pbr ? pbr('beton', { rx: 1, ry: 3, tint: 0xaeb8c4 }) : new THREE.MeshStandardMaterial({ color: 0x8d99a6, roughness: .7 }),
    gedung2: pbr ? pbr('beton', { rx: 1, ry: 3, tint: 0x8b98a8 }) : new THREE.MeshStandardMaterial({ color: 0x6e7a88, roughness: .7 }),
    jendela: new THREE.MeshStandardMaterial({ color: 0xffd98a, emissive: 0xffb84d, emissiveIntensity: .8, roughness: .3 }),
  };
  function mesh(geo, mat, x = 0, y = 0, z = 0) {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; return m;
  }
  function latar(obj) { obj.userData.latar = true; return obj; }

  // ---- TANAH REALISTIS: tekstur canvas prosedural (rumput / tanah kering
  // pasar / pasir / lantai kayu gudang) + sebaran 3D batu kecil, rumpun
  // rumput, gundukan relief ringan, jejak kaki. Deterministik (rng benih).
  function rngTanah(seed) {
    let s = seed >>> 0;
    return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296;
  }
  const texTanahCache = {};
  function teksturTanah(jenis) {
    if (texTanahCache[jenis]) return texTanahCache[jenis];
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024;
    const c = cv.getContext('2d'); const r = rngTanah(jenis.length * 7919 + 16);
    const palet = {
      rumput: ['#557c38', '#486e30', '#648a42', '#3f6129', '#7d9a4e'],
      pasar: ['#a68d64', '#97805a', '#b59d72', '#87714e', '#c2ab80'],
      pasir: ['#ddc491', '#d2b67f', '#e8d2a2', '#c4a76e', '#eedcae'],
      gudang: ['#7a5a36', '#6b4e2e', '#8a683f', '#5d4226', '#96754a'],
    }[jenis] || ['#888'];
    c.fillStyle = palet[0]; c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 240; i++) { // bercak variasi warna besar
      const x = r() * 1024, y = r() * 1024, rad = 40 + r() * 190;
      const g = c.createRadialGradient(x, y, 0, x, y, rad);
      const warna = palet[1 + Math.floor(r() * 4)];
      g.addColorStop(0, warna + '55'); g.addColorStop(1, warna + '00');
      c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
    }
    if (jenis === 'gudang') { // papan kayu + celah + paku
      for (let y = 0; y < 1024; y += 128) {
        c.fillStyle = palet[Math.floor(r() * 5)]; c.fillRect(0, y, 1024, 124);
        c.fillStyle = 'rgba(30,18,8,.85)'; c.fillRect(0, y + 124, 1024, 4);
        for (let i = 0; i < 46; i++) { // serat kayu
          c.strokeStyle = `rgba(45,28,12,${0.12 + r() * 0.22})`; c.lineWidth = 1.6;
          const yy = y + 8 + r() * 108;
          c.beginPath(); c.moveTo(0, yy);
          c.bezierCurveTo(300, yy + (r() - .5) * 9, 700, yy + (r() - .5) * 9, 1024, yy); c.stroke();
        }
        for (const x of [70, 954]) {
          c.beginPath(); c.arc(x, y + 64, 6, 0, 7);
          c.fillStyle = '#3a3a40'; c.fill();
        }
      }
    }
    for (let i = 0; i < 16000; i++) { // butiran detail
      c.fillStyle = palet[Math.floor(r() * 5)];
      c.globalAlpha = 0.25 + r() * 0.5;
      c.fillRect(r() * 1024, r() * 1024, 2.4, 2.4);
    }
    c.globalAlpha = 1;
    if (jenis === 'rumput') { // helai rumput
      for (let i = 0; i < 5200; i++) {
        const x = r() * 1024, y = r() * 1024, h = 7 + r() * 15, miring = (r() - .5) * 7;
        c.strokeStyle = ['#6f9a48', '#86b257', '#4c7434', '#9cbf68'][Math.floor(r() * 4)];
        c.lineWidth = 1.8;
        c.beginPath(); c.moveTo(x, y);
        c.quadraticCurveTo(x + miring * .4, y - h * .6, x + miring, y - h); c.stroke();
      }
      for (let i = 0; i < 90; i++) { // bercak tanah gundul di rumput
        const x = r() * 1024, y = r() * 1024, rad = 12 + r() * 42;
        const g = c.createRadialGradient(x, y, 0, x, y, rad);
        g.addColorStop(0, 'rgba(122,94,58,.5)'); g.addColorStop(1, 'rgba(122,94,58,0)');
        c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
      }
    }
    if (jenis === 'pasar' || jenis === 'pasir') { // retak tanah kering
      c.strokeStyle = 'rgba(80,60,35,.4)'; c.lineWidth = 2;
      for (let i = 0; i < 110; i++) {
        let x = r() * 1024, y = r() * 1024;
        c.beginPath(); c.moveTo(x, y);
        for (let k = 0; k < 5; k++) { x += (r() - .5) * 90; y += (r() - .5) * 90; c.lineTo(x, y); }
        c.stroke();
      }
    }
    // batu kecil bertekstur (elips + highlight + bayangan)
    for (let i = 0; i < 420; i++) {
      const x = r() * 1024, y = r() * 1024, rad = 3 + r() * 10;
      c.beginPath(); c.ellipse(x + rad * .25, y + rad * .4, rad, rad * .55, 0, 0, 7);
      c.fillStyle = 'rgba(40,30,18,.35)'; c.fill();
      c.beginPath(); c.ellipse(x, y, rad, rad * .72, r() * 3, 0, 7);
      c.fillStyle = ['#8d8578', '#7a7264', '#9c9484', '#6e6252'][Math.floor(r() * 4)]; c.fill();
      c.beginPath(); c.ellipse(x - rad * .3, y - rad * .3, rad * .42, rad * .26, -.6, 0, 7);
      c.fillStyle = 'rgba(240,235,220,.5)'; c.fill();
    }
    // jejak kaki berpasangan menyusuri tekstur
    for (let jalur = 0; jalur < 5; jalur++) {
      let x = r() * 1024, y = r() * 1024; const a = r() * Math.PI * 2;
      for (let k = 0; k < 11; k++) {
        const sisi = k % 2 ? 1 : -1;
        const fx = x + Math.cos(a) * k * 62 - Math.sin(a) * sisi * 17;
        const fy = y + Math.sin(a) * k * 62 + Math.cos(a) * sisi * 17;
        c.save(); c.translate(((fx % 1024) + 1024) % 1024, ((fy % 1024) + 1024) % 1024);
        c.rotate(a + Math.PI / 2);
        c.fillStyle = 'rgba(55,40,22,.20)';
        c.beginPath(); c.ellipse(0, 0, 10, 21, 0, 0, 7); c.fill();
        c.beginPath(); c.ellipse(0, 27, 9, 10, 0, 0, 7); c.fill();
        c.restore();
      }
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
    texTanahCache[jenis] = tex;
    return tex;
  }
  function tanahRealistis(jenis = 'rumput', w = 30, d = 20, y = 0, z = -4) {
    const g = new THREE.Group();
    const tex = teksturTanah(jenis).clone();
    tex.needsUpdate = true;
    tex.repeat.set(Math.max(1, Math.round(w / 7.5)), Math.max(1, Math.round(d / 7.5)));
    const mat = new THREE.MeshStandardMaterial({
      map: tex, bumpMap: tex, bumpScale: 0.6, roughness: 0.97 });
    const dasar = mesh(new THREE.BoxGeometry(w, .2, d), mat, 0, y - .1, z);
    dasar.castShadow = false; g.add(dasar);
    // sebaran 3D: batu, rumpun rumput, gundukan relief ringan
    const r = rngTanah(w * 131 + d * 17 + Math.round((z + 20) * 7));
    const matBatu = [0x8d8578, 0x7a7264, 0x9c9484, 0x6e6252].map(warna =>
      new THREE.MeshStandardMaterial({ color: warna, roughness: .95 }));
    const nBatu = jenis === 'gudang' ? 0 : 90;
    for (let i = 0; i < nBatu; i++) {
      const s = .04 + r() * .1;
      const batu = mesh(new THREE.DodecahedronGeometry(s, 0),
        matBatu[Math.floor(r() * 4)],
        (r() - .5) * (w - 1.5), y + s * .32, z + (r() - .5) * (d - 7));
      batu.scale.y = .55; batu.rotation.set(r() * 3, r() * 3, r() * 3);
      g.add(batu);
    }
    if (jenis === 'rumput') {
      const matRumput = [0x5d8a3e, 0x6f9a48, 0x4c7434].map(warna =>
        new THREE.MeshStandardMaterial({ color: warna, roughness: .95 }));
      for (let i = 0; i < 130; i++) {
        const rumpun = new THREE.Group();
        const x = (r() - .5) * (w - 1.2), zz = z + (r() - .5) * (d - 6);
        for (let k = 0; k < 5; k++) {
          const helai = mesh(new THREE.ConeGeometry(.028, .3 + r() * .26, 5),
            matRumput[Math.floor(r() * 3)], (r() - .5) * .16, .16, (r() - .5) * .16);
          helai.rotation.set((r() - .5) * .65, 0, (r() - .5) * .65);
          helai.castShadow = false; rumpun.add(helai);
        }
        rumpun.position.set(x, y, zz); g.add(rumpun);
      }
    }
    const matGundukan = new THREE.MeshStandardMaterial({
      color: jenis === 'rumput' ? 0x4f7536 : jenis === 'pasir' ? 0xd8bf8a : 0x9a825e,
      roughness: .97 });
    for (let i = 0; i < 26; i++) { // relief ringan, jauh dari tengah panggung
      const sx = (r() < .5 ? -1 : 1) * (2.6 + r() * (w / 2 - 3.2));
      const gundukan = mesh(new THREE.SphereGeometry(.4 + r() * .7, 20, 14),
        matGundukan, sx, y - .34 - r() * .2, z + (r() - .5) * (d - 2));
      gundukan.scale.y = .32; gundukan.castShadow = false; g.add(gundukan);
    }
    return g;
  }
  function tanah(mat, w = 30, d = 20, y = 0, z = -4, jenis = null) {
    if (mat === M.laut) {
      const g = mesh(new THREE.BoxGeometry(w, .2, d), mat, 0, y - .1, z);
      g.castShadow = false; return g;
    }
    return tanahRealistis(jenis || (mat === M.pasir ? 'pasir' : 'rumput'), w, d, y, z);
  }
  function bijiPala(s = 1) {
    const g = new THREE.Group();
    const b = mesh(new THREE.SphereGeometry(.11 * s, 24, 18), M.pala);
    b.scale.set(1, 1.25, 1); g.add(b);
    for (let i = 0; i < 5; i++) {
      const f = mesh(new THREE.TorusGeometry(.105 * s, .018 * s, 8, 24), M.fuli);
      f.rotation.set(Math.PI / 2.4, i / 5 * Math.PI, 0); g.add(f);
    }
    return g;
  }
  function pohonPala(tinggi = 3.6, buahN = 12) {
    const p = D.pohon(tinggi);
    for (let i = 0; i < buahN; i++) {
      const b = bijiPala(.95);
      const a = i / buahN * Math.PI * 2;
      b.position.set(Math.cos(a) * 1.05, tinggi * .68 + Math.sin(i * 2.3) * .45, Math.sin(a) * 1.05);
      p.add(b);
    }
    return p;
  }
  function peti(s = 1, isi = true) {
    const g = new THREE.Group();
    g.add(mesh(new THREE.BoxGeometry(1.5 * s, .8 * s, 1 * s), M.kayu, 0, .4 * s, 0));
    g.add(mesh(new THREE.BoxGeometry(1.6 * s, .12 * s, 1.1 * s), M.kayuTua, 0, .86 * s, 0));
    for (const sx of [-.72, .72])
      g.add(mesh(new THREE.BoxGeometry(.08 * s, .84 * s, 1.04 * s), M.kayuTua, sx * s, .42 * s, 0));
    if (isi) for (let i = 0; i < 5; i++) {
      const b = bijiPala(1.05 * s);
      b.position.set((-.5 + i * .25) * s, 1.0 * s, (i % 2) * .3 * s - .15 * s); g.add(b);
    }
    return g;
  }
  function teksturLayar() {
    const cv = document.createElement('canvas'); cv.width = cv.height = 512;
    const c = cv.getContext('2d');
    c.fillStyle = '#efe3c8'; c.fillRect(0, 0, 512, 512);
    let sd = 99; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) { // serat kain
      c.fillStyle = `rgba(${150 + r() * 60 | 0},${125 + r() * 45 | 0},85,${.08 + r() * .15})`;
      c.fillRect(r() * 512, r() * 512, 6 + r() * 22, 1.4);
    }
    for (let y = 64; y < 512; y += 64) { // jahitan panel layar
      c.strokeStyle = 'rgba(120,95,60,.55)'; c.lineWidth = 2.4;
      c.beginPath(); c.moveTo(0, y); c.lineTo(512, y); c.stroke();
      c.strokeStyle = 'rgba(90,70,45,.8)'; c.lineWidth = 1.2; c.setLineDash([7, 6]);
      c.beginPath(); c.moveTo(0, y + 5); c.lineTo(512, y + 5); c.stroke(); c.setLineDash([]);
    }
    for (let i = 0; i < 26; i++) { // noda usia
      const g = c.createRadialGradient(r() * 512, r() * 512, 0, r() * 512, r() * 512, 40 + r() * 90);
      g.addColorStop(0, 'rgba(140,110,70,.16)'); g.addColorStop(1, 'rgba(140,110,70,0)');
      c.fillStyle = g; c.fillRect(0, 0, 512, 512);
    }
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    return tex;
  }
  let texLayar = null;
  function kapal(s = 1) {
    const g = new THREE.Group();
    if (!texLayar) texLayar = teksturLayar();
    const matLayar = new THREE.MeshStandardMaterial({ map: texLayar, bumpMap: texLayar,
      bumpScale: .35, roughness: .94, side: THREE.DoubleSide });
    // lambung melengkung: lathe profil perut kapal, dipipihkan + runcing haluan
    const profil = [[.02,0],[.42,.06],[.78,.28],[1.02,.62],[1.08,1.0],[1.0,1.32],[.9,1.5]]
      .map(q => new THREE.Vector2(q[0] * s, q[1] * s));
    const lambung = mesh(new THREE.LatheGeometry(profil, 36), M.kayuTua, 0, -.18 * s, 0);
    lambung.scale.set(1.85, 1, .58);
    { // haluan/buritan naik melengkung
      const pos = lambung.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i), y = pos.getY(i);
        pos.setY(i, y + Math.pow(Math.abs(x) / (1.08 * s), 3) * .34 * s);
      }
      lambung.geometry.computeVertexNormals();
    }
    g.add(lambung);
    // lis lambung + garis air
    for (const [yy, mm] of [[1.28, M.kayu], [.52, M.merah]]) {
      const lis = mesh(new THREE.TorusGeometry(1.02 * s, .045 * s, 8, 40), mm, 0, yy * s, 0);
      lis.rotation.x = Math.PI / 2; lis.scale.set(1.85, .58, 1); g.add(lis);
    }
    // geladak papan + pagar + kabin buritan berjendela
    g.add(mesh(new THREE.BoxGeometry(3.3 * s, .16 * s, 1.12 * s), M.kayu, 0, 1.34 * s, 0));
    for (const sz of [-.52, .52]) {
      g.add(mesh(new THREE.BoxGeometry(3.2 * s, .3 * s, .07 * s), M.kayuTua, 0, 1.55 * s, sz * s));
      for (let i = 0; i < 7; i++)
        g.add(mesh(new THREE.CylinderGeometry(.03 * s, .03 * s, .34 * s, 8), M.kayuTua,
          (-1.45 + i * .48) * s, 1.58 * s, sz * s));
    }
    const kabin = mesh(new THREE.BoxGeometry(1.0 * s, .85 * s, 1.0 * s), M.kayu, -1.3 * s, 1.82 * s, 0);
    g.add(kabin);
    g.add(mesh(new THREE.BoxGeometry(1.12 * s, .1 * s, 1.12 * s), M.kayuTua, -1.3 * s, 2.3 * s, 0));
    for (let i = 0; i < 3; i++)
      g.add(mesh(new THREE.BoxGeometry(.2 * s, .26 * s, .04 * s), M.jendela,
        (-1.62 + i * .32) * s, 1.9 * s, .52 * s));
    // tiang + layar kain menggelembung + palang + tali-temali
    const taliMat = new THREE.LineBasicMaterial({ color: 0x2e2118, transparent: true, opacity: .75 });
    const tali = (a, b) => {
      const geo = new THREE.BufferGeometry().setFromPoints(
        [new THREE.Vector3(...a), new THREE.Vector3(...b)]);
      g.add(new THREE.Line(geo, taliMat));
    };
    for (const [mx, mh, lw] of [[.6, 3.9, 1.75], [-.8, 3.2, 1.45]]) {
      g.add(mesh(new THREE.CylinderGeometry(.045 * s, .075 * s, mh * s, 12), M.kayuTua,
        mx * s, (1.3 + mh / 2) * s, 0));
      const layar = mesh(new THREE.PlaneGeometry(lw * s, 1.85 * s, 18, 14), matLayar,
        mx * s, (1.3 + mh - 1.12) * s, .1 * s);
      const pos = layar.geometry.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const u = pos.getX(i) / (lw * s) + .5, v = pos.getY(i) / (1.85 * s) + .5;
        pos.setZ(i, Math.sin(u * Math.PI) * Math.sin(v * Math.PI) * .42 * s);
      }
      layar.geometry.computeVertexNormals(); g.add(layar);
      for (const yy of [1.3 + mh - .16, 1.3 + mh - 2.06]) {
        const palang = mesh(new THREE.CylinderGeometry(.032 * s, .032 * s, (lw + .25) * s, 8),
          M.kayuTua, mx * s, yy * s, .04 * s);
        palang.rotation.z = Math.PI / 2; g.add(palang);
      }
      const puncak = [mx * s, (1.3 + mh) * s, 0];
      tali(puncak, [1.95 * s, 1.75 * s, 0]);
      tali(puncak, [-1.85 * s, 2.3 * s, 0]);
      tali(puncak, [mx * s - lw * .55 * s, 1.45 * s, .52 * s]);
      tali(puncak, [mx * s + lw * .55 * s, 1.45 * s, .52 * s]);
      tali(puncak, [mx * s - lw * .55 * s, 1.45 * s, -.52 * s]);
      tali(puncak, [mx * s + lw * .55 * s, 1.45 * s, -.52 * s]);
    }
    // cucur haluan miring + lentera buritan
    const cucur = mesh(new THREE.CylinderGeometry(.035 * s, .05 * s, 1.5 * s, 10), M.kayuTua,
      2.05 * s, 1.95 * s, 0);
    cucur.rotation.z = -1.05; g.add(cucur);
    tali([2.62 * s, 2.55 * s, 0], [.6 * s, 5.2 * s, 0]);
    const lentera = mesh(new THREE.SphereGeometry(.13 * s, 14, 10), M.jendela, -1.95 * s, 2.45 * s, 0);
    g.add(lentera);
    const benderaK = mesh(new THREE.PlaneGeometry(.62 * s, .4 * s, 8, 4), M.merah, .95 * s, 5.35 * s, 0);
    g.add(benderaK); g.userData.bendera = benderaK;
    return g;
  }
  function gunungApi(s = 1) {
    const g = new THREE.Group();
    const kerucut = mesh(new THREE.ConeGeometry(4.6 * s, 5.6 * s, 48, 6), M.batu, 0, 2.8 * s, 0);
    const pos = kerucut.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const d = 1 + Math.sin(a * 7 + y * 1.3) * .09 + Math.sin(a * 13) * .05;
      pos.setX(i, x * d); pos.setZ(i, z * d);
    }
    kerucut.geometry.computeVertexNormals(); g.add(kerucut);
    const hijau = mesh(new THREE.ConeGeometry(4.75 * s, 2.2 * s, 48, 3), M.daun, 0, 1.05 * s, 0);
    g.add(hijau);
    g.add(mesh(new THREE.CylinderGeometry(.85 * s, 1.25 * s, .5 * s, 28), M.lava, 0, 5.55 * s, 0));
    const asap = [];
    for (let i = 0; i < 7; i++) {
      const a = mesh(new THREE.SphereGeometry((.45 + i * .13) * s, 18, 14),
        new THREE.MeshStandardMaterial({ color: 0xe8e2d6, roughness: 1, transparent: true, opacity: .75 - i * .07 }),
        Math.sin(i * 1.7) * .35 * s, (6.0 + i * .62) * s, 0);
      a.castShadow = false; g.add(a); asap.push(a);
    }
    g.userData.asap = asap;
    return g;
  }

  // 1) KEBUN PALA BANDA — gunung api, laut, kapal rempah, kebun pala
  function kebunBanda() {
    const g = new THREE.Group();
    g.add(tanah(M.rumput, 36, 22, 0, -2));
    const laut = tanah(M.laut, 40, 14, -.06, -14); latar(laut); g.add(laut);
    const ga = gunungApi(1.15); ga.position.set(-5.2, 0, -13.5); latar(ga); g.add(ga);
    const kp = kapal(1.05); kp.position.set(4.6, .05, -10.5); kp.rotation.y = -.5; latar(kp); g.add(kp);
    const awan = D.awan(); awan.position.set(4.5, 7.6, -15); latar(awan); g.add(awan);
    const matahari = D.matahari(); matahari.position.set(-7.5, 8.2, -16); latar(matahari); g.add(matahari);
    const pohon = [];
    for (const [x, z, s] of [[-3.4, -3.4, 1], [3.5, -3.6, 1.05], [-5.0, -5.6, 1.2], [5.2, -5.8, 1.15], [-2.6, -6.6, 1.25], [2.7, -6.8, 1.2]]) {
      const p = pohonPala(3.6 * s); p.position.set(x, 0, z); g.add(p); pohon.push(p);
    }
    for (const [x, z] of [[-5.6, -2.2], [5.8, -2.4]]) {
      const pl = D.palem(5.2); pl.position.set(x, 0, z); latar(pl); g.add(pl);
    }
    const papan = D.papanTeks('BANDA', { w: 2.6, h: .72, bg: '#14532d' });
    papan.position.set(0, 5.9, -6.8); g.add(papan);
    const petiD = peti(1); petiD.position.set(-2.5, 0, -.6); petiD.rotation.y = .3; g.add(petiD);
    const petiD2 = peti(.85); petiD2.position.set(2.6, 0, -.7); petiD2.rotation.y = -.25; g.add(petiD2);
    return { group: g, update: t => {
      kp.position.y = .05 + Math.sin(t * .9) * .09;
      kp.rotation.z = Math.sin(t * .7) * .025;
      if (kp.userData.bendera) kp.userData.bendera.rotation.y = Math.sin(t * 3.2) * .35;
      ga.userData.asap.forEach((a, i) => {
        a.position.x = Math.sin(i * 1.7 + t * .35) * .4 + i * .12 * Math.sin(t * .22);
        a.scale.setScalar(1 + Math.sin(t * .8 + i) * .08);
      });
      pohon.forEach((p, i) => { p.rotation.z = Math.sin(t * .8 + i * 1.3) * .012; });
    } };
  }

  // 2) PASAR EROPA ABAD PERTENGAHAN — lapak, rumah batu, papan banding harga
  function pasarEropa() {
    const g = new THREE.Group();
    g.add(tanah(M.rumput, 36, 30, 0, 0, 'pasar'));
    for (const [x, z, s] of [[-5.4, -8.5, 1.25], [0, -9.5, 1.45], [5.4, -8.5, 1.25]]) {
      const r = D.rumah(); r.position.set(x, 0, z); r.scale.setScalar(s); latar(r); g.add(r);
    }
    const awan = D.awan(); awan.position.set(-4, 8, -15); latar(awan); g.add(awan);
    function lapak(x, z, ry, warnaTenda) {
      const l = new THREE.Group();
      l.add(mesh(new THREE.BoxGeometry(2.6, .95, 1.3), M.kayu, 0, .48, 0));
      for (const sx of [-1.2, 1.2]) for (const sz of [-.55, .55])
        l.add(mesh(new THREE.CylinderGeometry(.045, .045, 2.5, 8), M.kayuTua, sx, 1.25, sz));
      for (let i = 0; i < 6; i++) {
        const strip = mesh(new THREE.BoxGeometry(.48, .07, 1.9),
          i % 2 ? M.putih : new THREE.MeshStandardMaterial({ color: warnaTenda, roughness: .7 }),
          -1.2 + i * .48, 2.62, 0);
        strip.rotation.x = .16; l.add(strip);
      }
      for (let i = 0; i < 4; i++) {
        const b = bijiPala(1.15); b.position.set(-.9 + i * .6, 1.08, .25); l.add(b);
      }
      l.position.set(x, 0, z); l.rotation.y = ry; return l;
    }
    g.add(lapak(-2.7, -2.6, .22, 0xa83226));
    g.add(lapak(2.7, -2.6, -.22, 0x1d5f7a));
    // papan banding Setau Kita: PALA vs EMAS berdampingan, utuh
    const papanPala = D.papanTeks('PALA: LANGKA', { w: 3.0, h: .66, bg: '#7a2d1e' });
    papanPala.position.set(-1.75, 4.55, -4.4); g.add(papanPala);
    const papanEmas = D.papanTeks('EMAS: BIASA', { w: 3.0, h: .66, bg: '#8a6d1a' });
    papanEmas.position.set(1.75, 4.55, -4.4); g.add(papanEmas);
    const koin = new THREE.Group();
    for (let i = 0; i < 7; i++)
      koin.add(mesh(new THREE.CylinderGeometry(.34, .34, .09, 24), M.emas,
        Math.sin(i * 2.4) * .18, .06 + i * .095, Math.cos(i * 2.4) * .18));
    koin.position.set(2.5, 0, -.5); g.add(koin);
    const petiD = peti(.9); petiD.position.set(-2.5, 0, -.5); petiD.rotation.y = .2; g.add(petiD);
    return { group: g, update: t => {
      koin.rotation.y = Math.sin(t * .8) * .15;
      papanPala.position.y = 4.55 + Math.sin(t * 1.4) * .045;
      papanEmas.position.y = 4.55 + Math.cos(t * 1.4) * .045;
    } };
  }

  // 3) GUDANG PETI PALA — monopoli, tumpukan peti + karung
  function gudangPeti() {
    const g = new THREE.Group();
    g.add(tanah(M.kayuTua, 36, 30, 0, 0, 'gudang'));
    const dinding = mesh(new THREE.BoxGeometry(24, 10, .4), M.bata, 0, 5, -8.6);
    latar(dinding); g.add(dinding);
    for (let i = -3; i <= 3; i++) {
      const balok = mesh(new THREE.BoxGeometry(.34, 10, .3), M.kayuTua, i * 3.4, 5, -8.3);
      latar(balok); g.add(balok);
    }
    const jendela = mesh(new THREE.BoxGeometry(2.2, 2.6, .15), M.jendela, 0, 6.6, -8.35);
    latar(jendela); g.add(jendela);
    const tumpukan = [];
    for (const [bx, bz] of [[-3.15, -4.8], [3.15, -4.8], [-3.4, -2.4], [3.4, -2.4]]) {
      for (let tingkat = 0; tingkat < 3; tingkat++) {
        const p = peti(1.05, tingkat === 2);
        p.position.set(bx + (tingkat % 2) * .22 - .11, tingkat * .92, bz);
        p.rotation.y = (tingkat - 1) * .09; g.add(p); tumpukan.push(p);
      }
    }
    for (const [x, z] of [[-2.6, -1.2], [2.6, -1.2], [-3.3, -.4], [3.3, -.4]]) {
      const kar = mesh(new THREE.SphereGeometry(.62, 20, 16), M.karung, x, .5, z);
      kar.scale.set(1, .82, 1); g.add(kar);
      const ikat = mesh(new THREE.TorusGeometry(.2, .06, 8, 18), M.kayuTua, x, 1.02, z);
      ikat.rotation.x = Math.PI / 2; g.add(ikat);
      const b = bijiPala(1.2); b.position.set(x, 1.18, z); g.add(b);
    }
    const papan = D.papanTeks('MONOPOLI PALA', { w: 3.6, h: .72, bg: '#7a2d1e' });
    papan.position.set(0, 4.75, -5.4); g.add(papan);
    const lampu = new THREE.Group();
    lampu.add(mesh(new THREE.CylinderGeometry(.025, .025, 2.2, 8), M.kayuTua, 0, 1.1, 0));
    lampu.add(mesh(new THREE.ConeGeometry(.5, .45, 20, 1, true), M.krom, 0, -.1, 0));
    lampu.add(mesh(new THREE.SphereGeometry(.17, 16, 12), M.jendela, 0, -.32, 0));
    lampu.position.set(0, 7.4, -3.4); g.add(lampu);
    return { group: g, update: t => { lampu.rotation.z = Math.sin(t * .9) * .06; } };
  }

  // 4) TIMBANGAN RAKSASA — 1 pon pala = emas (papan banding)
  function timbanganRaksasa() {
    const g = new THREE.Group();
    g.add(tanah(M.pasir, 36, 30, 0, 0));
    const laut = tanah(M.laut, 40, 12, -.06, -13); latar(laut); g.add(laut);
    const ga = gunungApi(.95); ga.position.set(6.4, 0, -12.5); latar(ga); g.add(ga);
    const awan = D.awan(); awan.position.set(-5, 8, -15); latar(awan); g.add(awan);
    for (const [x, z] of [[-5.8, -3], [5.8, -3]]) {
      const pl = D.palem(5.4); pl.position.set(x, 0, z); latar(pl); g.add(pl);
    }
    const timb = new THREE.Group(); timb.position.set(0, 0, -3.6); g.add(timb);
    timb.add(mesh(new THREE.CylinderGeometry(.85, 1.05, .3, 28), M.kayuTua, 0, .15, 0));
    timb.add(mesh(new THREE.CylinderGeometry(.1, .14, 4.4, 16), M.krom, 0, 2.4, 0));
    timb.add(mesh(new THREE.SphereGeometry(.2, 18, 14), M.emas, 0, 4.75, 0));
    const lengan = new THREE.Group(); lengan.position.set(0, 4.55, 0); timb.add(lengan);
    const palang = mesh(new THREE.CylinderGeometry(.06, .06, 5.4, 12), M.krom);
    palang.rotation.z = Math.PI / 2; lengan.add(palang);
    const piringGrup = [];
    for (const sx of [-2.55, 2.55]) {
      const pg = new THREE.Group(); pg.position.set(sx, 0, 0); lengan.add(pg);
      for (const a of [-.5, 0, .5]) {
        const tali = mesh(new THREE.CylinderGeometry(.018, .018, 1.25, 6), M.krom, a * .8, -.6, 0);
        tali.rotation.z = -a * .62; pg.add(tali);
      }
      pg.add(mesh(new THREE.CylinderGeometry(.95, .55, .18, 30), M.emas, 0, -1.28, 0));
      piringGrup.push(pg);
    }
    // kiri: batangan emas bertumpuk; kanan: tumpukan pala
    for (let i = 0; i < 6; i++) {
      const bar = mesh(new THREE.BoxGeometry(.85, .2, .4), M.emas,
        -2.55 + (i % 2) * .3 - .15, 3.42 + Math.floor(i / 2) * .22, (i % 3 - 1) * .3);
      bar.rotation.y = i * .3; timb.add(bar);
    }
    for (let i = 0; i < 16; i++) {
      const b = bijiPala(1.5);
      const a = i * 2.4, r = (i % 5) * .17;
      b.position.set(2.55 + Math.cos(a) * r, 3.45 + Math.floor(i / 6) * .26, Math.sin(a) * r);
      timb.add(b);
    }
    const papanKiri = D.papanTeks('EMAS', { w: 1.9, h: .58, bg: '#8a6d1a' });
    papanKiri.position.set(-2.3, 5.55, -3.8); g.add(papanKiri);
    const papanKanan = D.papanTeks('1 PON PALA', { w: 2.5, h: .58, bg: '#7a2d1e' });
    papanKanan.position.set(2.3, 5.55, -3.8); g.add(papanKanan);
    return { group: g, update: t => {
      lengan.rotation.z = -.055 + Math.sin(t * 1.15) * .028;
      piringGrup.forEach((pg, i) => { pg.rotation.z = .055 - Math.sin(t * 1.15) * .028; });
      ga.userData.asap.forEach((a, i) => { a.position.x = Math.sin(i * 1.7 + t * .35) * .4; });
    } };
  }

  // 5) PETA NUSANTARA — papan peta canvas, rute rempah, penanda Banda
  function petaNusantara() {
    const g = new THREE.Group();
    g.add(tanah(M.rumput, 36, 30, 0, 0));
    const awan = D.awan(); awan.position.set(5, 8, -15); latar(awan); g.add(awan);
    const gun = D.gunung(); gun.position.set(-7, 0, -13); latar(gun); g.add(gun);
    for (const [x, z] of [[-5.6, -2.6], [5.6, -2.6]]) {
      const pl = D.palem(5.2); pl.position.set(x, 0, z); latar(pl); g.add(pl);
    }
    // canvas peta: perkamen, pulau-pulau, rute putus-putus ke Banda
    const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 720;
    const c = cv.getContext('2d');
    c.fillStyle = '#e8d5a8'; c.fillRect(0, 0, 1024, 720);
    c.fillStyle = '#bfe0ea'; c.fillRect(24, 24, 976, 672);
    c.strokeStyle = '#7a4a26'; c.lineWidth = 10; c.strokeRect(24, 24, 976, 672);
    const pulau = (x, y, rx, ry, rot) => {
      c.save(); c.translate(x, y); c.rotate(rot);
      c.fillStyle = '#5d9c4e'; c.strokeStyle = '#2e5b26'; c.lineWidth = 5;
      c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); c.fill(); c.stroke();
      c.restore();
    };
    pulau(190, 300, 150, 52, -.7);   // Sumatra
    pulau(420, 470, 190, 42, .06);   // Jawa
    pulau(520, 250, 130, 115, .2);   // Kalimantan
    pulau(720, 320, 95, 80, .5);     // Sulawesi
    pulau(905, 380, 95, 48, .15);    // Papua
    c.fillStyle = '#2e5b26'; c.font = '800 34px Arial'; c.textAlign = 'center';
    c.fillText('NUSANTARA', 512, 92);
    c.setLineDash([16, 13]); c.strokeStyle = '#a83226'; c.lineWidth = 7;
    c.beginPath(); c.moveTo(120, 560); c.quadraticCurveTo(520, 640, 812, 468); c.stroke();
    c.setLineDash([]);
    c.fillStyle = '#c23b2a'; c.beginPath(); c.arc(812, 468, 20, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = 6; c.stroke();
    c.fillStyle = '#7a2d1e'; c.font = '900 44px Arial';
    c.fillText('BANDA', 812, 545);
    c.font = '700 30px Arial'; c.fillStyle = '#5d3a1e';
    c.fillText('rute rempah', 430, 640);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const papanPeta = new THREE.Group(); papanPeta.position.set(.6, 0, -4.6); papanPeta.scale.setScalar(.9); g.add(papanPeta);
    papanPeta.add(mesh(new THREE.BoxGeometry(6.3, 4.5, .18), M.kayuTua, 0, 3.1, -.12));
    const muka = new THREE.Mesh(new THREE.PlaneGeometry(5.9, 4.15),
      new THREE.MeshStandardMaterial({ map: tex, roughness: .85 }));
    muka.position.set(0, 3.1, .0); papanPeta.add(muka);
    for (const sx of [-2.6, 2.6]) {
      const kaki = mesh(new THREE.CylinderGeometry(.09, .11, 1.6, 10), M.kayuTua, sx, .8, -.15);
      kaki.rotation.x = .18; papanPeta.add(kaki);
    }
    const penanda = mesh(new THREE.ConeGeometry(.3, .8, 20), M.fuli, 2.15, 2.45, .35);
    penanda.rotation.x = Math.PI; g.add(penanda); penanda.position.z = -4.25;
    const petiD = peti(.9); petiD.position.set(-2.7, 0, -.6); petiD.rotation.y = .25; g.add(petiD);
    const b = bijiPala(2.2); b.position.set(2.7, .3, -.6); g.add(b);
    return { group: g, update: t => {
      penanda.position.y = 2.45 + Math.abs(Math.sin(t * 2.4)) * .3;
      penanda.rotation.y = t * 1.8;
    } };
  }

  // 6) PULAU RUN vs MANHATTAN — dua pulau, laut, panah tukar
  function runManhattan() {
    const g = new THREE.Group();
    const laut = tanah(M.laut, 40, 24, -.08, -5); g.add(laut);
    // pulau Run kiri: hijau + pohon pala
    const run = new THREE.Group(); run.position.set(-3.4, 0, -4.2); g.add(run);
    const daratRun = mesh(new THREE.CylinderGeometry(2.5, 3.0, .7, 36), M.pasir, 0, .28, 0);
    run.add(daratRun);
    run.add(mesh(new THREE.CylinderGeometry(2.25, 2.5, .5, 36), M.rumput, 0, .68, 0));
    for (const [x, z, s] of [[-.9, -.4, .8], [.8, -.7, .9], [0, .7, .75], [-1.4, .6, .65]]) {
      const p = pohonPala(3.0 * s, 9); p.position.set(x, .9, z); run.add(p);
    }
    const papanRun = D.papanTeks('PULAU RUN', { w: 2.7, h: .62, bg: '#14532d' });
    papanRun.position.set(-2.85, 4.6, -4.4); g.add(papanRun);
    // Manhattan kanan: gedung-gedung
    const manh = new THREE.Group(); manh.position.set(3.4, 0, -4.2); g.add(manh);
    manh.add(mesh(new THREE.CylinderGeometry(2.5, 3.0, .7, 36), M.batu, 0, .28, 0));
    const gedungPos = [[-1.2, -.6, 3.6], [-.3, -.9, 4.8], [.7, -.7, 4.1], [1.4, -.3, 3.0],
      [-.9, .5, 2.7], [.2, .4, 3.4], [1.1, .7, 2.4], [-1.6, .2, 2.1]];
    gedungPos.forEach(([x, z, h], i) => {
      const gd = mesh(new THREE.BoxGeometry(.72, h, .72), i % 2 ? M.gedung : M.gedung2, x, .6 + h / 2, z);
      manh.add(gd);
      for (let wy = 0; wy < Math.floor(h / .55); wy++)
        for (let wx = -1; wx <= 1; wx += 2) {
          const j = mesh(new THREE.BoxGeometry(.16, .22, .04), M.jendela,
            x + wx * .18, 1.0 + wy * .55, z + .38);
          j.castShadow = false; manh.add(j);
        }
    });
    const papanManh = D.papanTeks('MANHATTAN', { w: 2.7, h: .62, bg: '#33475b' });
    papanManh.position.set(2.85, 4.6, -4.4); g.add(papanManh);
    // panah tukar dua arah di tengah atas laut
    const panah = new THREE.Group(); panah.position.set(0, 3.4, -4.2); g.add(panah);
    for (const [dy, arah] of [[.42, 1], [-.42, -1]]) {
      const batang = mesh(new THREE.CylinderGeometry(.09, .09, 2.5, 12), M.emas, 0, dy, 0);
      batang.rotation.z = Math.PI / 2; panah.add(batang);
      const kepala = mesh(new THREE.ConeGeometry(.3, .75, 18), M.emas, arah * 1.55, dy, 0);
      kepala.rotation.z = arah > 0 ? -Math.PI / 2 : Math.PI / 2; panah.add(kepala);
    }
    const kp = kapal(.62); kp.position.set(0, .02, -1.6); kp.rotation.y = .9; g.add(kp);
    const awan = D.awan(); awan.position.set(0, 8.2, -15); latar(awan); g.add(awan);
    const matahari = D.matahari(); matahari.position.set(-7.5, 8.4, -16); latar(matahari); g.add(matahari);
    return { group: g, update: t => {
      panah.position.x = Math.sin(t * 1.6) * .22;
      kp.position.y = .02 + Math.sin(t * 1.1) * .07;
      kp.rotation.z = Math.sin(t * .8) * .03;
    } };
  }

  return { kebunBanda, pasarEropa, gudangPeti, timbanganRaksasa, petaNusantara, runManhattan, bijiPala, peti, kapal, gunungApi, pohonPala, tanahRealistis };
}
