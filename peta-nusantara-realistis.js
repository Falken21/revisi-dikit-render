// Peta Nusantara realistis — poligon pulau berbasis koordinat lon/lat
// (disederhanakan tapi bentuk geografis terbaca: Sumatera diagonal,
// Jawa memanjang, Kalimantan besar, Sulawesi huruf K, Papua kepala
// burung, Maluku + Banda kecil di timur). Canvas 2048x1100 perkamen
// bertekstur prosedural, garis pantai berdetail jitter deterministik,
// label pulau/laut, rute rempah putus-putus, kompas, skala, graticule.
// Penanda Banda 3D memantul + cincin denyut, deterministik terhadap t.

const LON0 = 94, LON1 = 142, LAT1 = 7.5, LAT0 = -11.5;
const CVW = 2048, CVH = 1100;
const PLOT = { x: 90, y: 150, w: 1870, h: 780 };
const px = lon => PLOT.x + (lon - LON0) / (LON1 - LON0) * PLOT.w;
const py = lat => PLOT.y + (LAT1 - lat) / (LAT1 - LAT0) * PLOT.h;
export const BANDA = { lon: 129.9, lat: -4.5 };

// poligon [lon,lat] searah jarum jam, bentuk disederhanakan dari peta nyata
const PULAU = [
  { nama: 'SUMATERA', label: [100.6, 0.2], rot: -0.62, pts: [
    [95.3,5.6],[96.9,5.3],[98.2,4.4],[99.3,3.2],[100.9,2.1],[102.0,1.0],
    [103.2,-0.6],[104.0,-2.2],[104.7,-3.6],[105.8,-5.9],[104.7,-5.8],
    [103.6,-4.9],[102.3,-3.9],[101.2,-2.6],[100.2,-1.1],[99.0,0.5],
    [97.9,2.2],[96.6,3.8],[95.6,4.9],[95.0,5.3]] },
  { nama: 'JAWA', label: [110.2,-7.15], rot: 0.02, pts: [
    [105.3,-6.8],[106.6,-5.9],[108.2,-6.6],[109.6,-6.8],[111.0,-6.9],
    [112.7,-7.0],[114.4,-7.7],[114.6,-8.7],[113.2,-8.5],[111.6,-8.2],
    [110.0,-8.0],[108.6,-7.8],[107.2,-7.6],[106.2,-7.0],[105.4,-6.9]] },
  { nama: 'KALIMANTAN', label: [114.3,0.6], rot: 0, pts: [
    [109.6,1.0],[110.2,2.7],[111.6,3.2],[113.2,3.6],[114.8,4.9],
    [115.8,6.2],[117.2,5.6],[118.1,4.0],[118.6,2.2],[117.7,0.7],
    [116.7,-0.9],[116.4,-2.4],[116.2,-3.5],[114.7,-3.6],[113.1,-3.2],
    [111.6,-3.0],[110.2,-2.9],[109.2,-1.6],[108.9,-0.3],[109.2,0.7]] },
  { nama: 'SULAWESI', label: [121.0,-2.05], rot: 0, kecil: true, pts: [
    [119.4,-5.2],[118.9,-3.8],[119.2,-2.3],[119.9,-1.2],[120.9,-0.5],
    [122.4,0.3],[124.0,0.9],[125.2,1.5],[125.0,1.9],[123.6,1.2],
    [122.2,0.5],[121.6,-0.2],[121.8,-1.2],[123.2,-1.3],[124.4,-1.9],
    [123.5,-2.5],[122.1,-2.8],[121.5,-3.2],[122.1,-4.3],[122.9,-5.6],
    [122.0,-5.9],[121.3,-4.7],[120.9,-5.3],[120.2,-5.7],[119.7,-5.6]] },
  { nama: 'PAPUA', label: [137.6,-4.3], rot: 0, pts: [
    [130.9,-1.3],[132.0,-0.8],[133.2,-1.3],[133.0,-2.3],[134.1,-2.8],
    [135.4,-2.1],[137.2,-1.9],[139.2,-2.2],[141.0,-2.6],[141.0,-5.2],
    [140.4,-7.6],[139.0,-8.1],[137.6,-7.1],[136.2,-5.2],[134.8,-4.3],
    [133.4,-3.9],[132.2,-3.7],[131.2,-3.0],[130.8,-2.1]] },
  // Nusa Tenggara + Bali
  { pts: [[114.5,-8.2],[115.6,-8.3],[115.5,-8.8],[114.6,-8.7]] },
  { pts: [[116.0,-8.3],[116.7,-8.4],[116.6,-8.9],[116.0,-8.8]] },
  { pts: [[116.9,-8.4],[118.2,-8.5],[119.0,-8.7],[118.9,-9.1],[117.2,-9.0],[116.9,-8.8]] },
  { pts: [[119.7,-8.6],[121.2,-8.6],[122.9,-8.7],[122.8,-9.2],[120.8,-9.1],[119.8,-9.0]] },
  { pts: [[119.0,-9.4],[120.6,-9.5],[120.7,-10.0],[119.2,-10.1]] },
  { nama: 'TIMOR', label: [125.6,-9.9], rot: -0.35, kecil: true, pts: [
    [123.6,-9.5],[125.4,-9.0],[127.3,-8.4],[127.4,-9.1],[126.0,-9.9],
    [124.8,-10.4],[123.7,-10.2]] },
  // Maluku
  { nama: 'MALUKU', label: [126.1,2.35], rot: 0, kecil: true, pts: [ // Halmahera
    [127.9,2.2],[128.6,1.6],[128.2,0.9],[128.9,0.4],[128.4,-0.4],
    [127.9,0.2],[127.5,-0.6],[127.2,0.3],[127.4,1.2],[127.6,1.9]] },
  { pts: [[128.2,-3.0],[129.6,-2.9],[130.9,-3.2],[130.7,-3.7],[129.2,-3.6],[128.3,-3.5]] }, // Seram
  { pts: [[126.3,-3.3],[127.0,-3.3],[127.1,-3.9],[126.4,-3.9]] }, // Buru
  { pts: [[105.9,-6.0],[106.9,-6.0],[106.8,-6.6],[106.0,-6.5]] }, // Madura (di utara Jawa timur, digeser visual)
  { pts: [[105.6,-1.6],[106.4,-2.0],[106.2,-3.1],[105.7,-2.9]] }, // Bangka
  { pts: [[107.7,-2.6],[108.3,-2.8],[108.2,-3.3],[107.8,-3.2]] }, // Belitung
];
// Madura sebenarnya lon 112.6-114.4 lat -6.9..-7.2 — koreksi di atas salah
// tempat; ganti koordinatnya sebelum digambar.
PULAU[13].pts = [[112.6,-6.95],[114.3,-7.05],[114.4,-7.35],[112.8,-7.3]];

const DARATAN_LUAR = [ // konteks tetangga, warna diredam
  { nama: 'SEMENANJUNG\nMALAYA', label: [101.2,4.6], pts: [
    [98.6,7.5],[100.3,5.8],[101.3,3.2],[103.4,1.5],[104.1,1.9],
    [102.4,2.9],[101.1,5.1],[100.0,7.5]] },
  { nama: 'AUSTRALIA', label: [134.5,-10.9], pts: [
    [129.0,-11.5],[131.5,-11.2],[133.5,-11.6],[136.0,-11.5],
    [138.0,-11.5],[138.0,-11.5],[129.0,-11.5]] },
];

// pegunungan (garis punggungan untuk hachure)
const GUNUNG = [
  [[96.2,4.6],[98.0,3.0],[99.8,1.2],[101.6,-0.8],[103.2,-2.8],[104.6,-4.9]], // Barisan Sumatera
  [[106.4,-6.9],[108.6,-7.2],[110.8,-7.4],[113.0,-7.9]],                    // Jawa
  [[112.2,1.8],[114.0,2.6],[116.0,4.4]],                                     // Kalimantan tengah-utara
  [[120.4,-2.6],[121.4,-1.4],[122.8,0.2]],                                   // Sulawesi
  [[132.6,-2.2],[135.4,-3.6],[138.2,-4.4],[140.4,-5.6]],                    // Pegunungan tengah Papua
];

function rng(seed) { let s = seed >>> 0; return () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296; }

// sisipkan titik tengah ber-jitter supaya garis pantai berdetail, bukan poligon lurus
function pantaiDetail(pts, r, amp = 0.055) {
  const out = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i], b = pts[(i + 1) % pts.length];
    out.push(a);
    const dx = b[0] - a[0], dy = b[1] - a[1];
    const len = Math.hypot(dx, dy);
    const n = Math.max(1, Math.min(6, Math.round(len / 0.55)));
    for (let k = 1; k < n; k++) {
      const f = k / n;
      const j = (r() - 0.5) * 2 * amp * Math.min(1, len);
      out.push([a[0] + dx * f - dy / (len || 1) * j, a[1] + dy * f + dx / (len || 1) * j]);
    }
  }
  return out;
}

function gambarPetaCanvas() {
  const cv = document.createElement('canvas'); cv.width = CVW; cv.height = CVH;
  const c = cv.getContext('2d');
  const r = rng(20261216);

  // --- perkamen bertekstur ---
  const dasar = c.createLinearGradient(0, 0, CVW, CVH);
  dasar.addColorStop(0, '#ecd9ab'); dasar.addColorStop(0.5, '#e3cb97');
  dasar.addColorStop(1, '#d9bc82');
  c.fillStyle = dasar; c.fillRect(0, 0, CVW, CVH);
  for (let i = 0; i < 26; i++) { // noda usia
    const x = r() * CVW, y = r() * CVH, rad = 60 + r() * 260;
    const g = c.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(150,105,55,${0.05 + r() * 0.09})`);
    g.addColorStop(1, 'rgba(150,105,55,0)');
    c.fillStyle = g; c.beginPath(); c.arc(x, y, rad, 0, 7); c.fill();
  }
  for (let i = 0; i < 14000; i++) { // butiran kertas
    c.fillStyle = r() < 0.5 ? 'rgba(120,85,40,.13)' : 'rgba(255,246,220,.16)';
    c.fillRect(r() * CVW, r() * CVH, 1.6, 1.6);
  }
  c.strokeStyle = 'rgba(140,105,60,.10)'; c.lineWidth = 1;
  for (let i = 0; i < 260; i++) { // serat
    const x = r() * CVW, y = r() * CVH, a = r() * Math.PI, l = 8 + r() * 26;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  for (const fx of [0.33, 0.66]) { // lipatan
    const g = c.createLinearGradient(CVW * fx - 14, 0, CVW * fx + 14, 0);
    g.addColorStop(0, 'rgba(120,85,40,0)'); g.addColorStop(0.5, 'rgba(120,85,40,.14)');
    g.addColorStop(1, 'rgba(255,246,220,.10)');
    c.fillStyle = g; c.fillRect(CVW * fx - 14, 0, 28, CVH);
  }

  // --- laut di dalam plot ---
  const laut = c.createLinearGradient(0, PLOT.y, 0, PLOT.y + PLOT.h);
  laut.addColorStop(0, '#b7d3c4'); laut.addColorStop(0.55, '#a8c8bd');
  laut.addColorStop(1, '#93b8ab');
  c.fillStyle = laut; c.fillRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
  for (let i = 0; i < 5000; i++) { // tekstur laut halus
    c.fillStyle = r() < 0.5 ? 'rgba(70,110,95,.08)' : 'rgba(240,250,240,.10)';
    c.fillRect(PLOT.x + r() * PLOT.w, PLOT.y + r() * PLOT.h, 2.2, 1.4);
  }
  // gelombang ukiran halus
  c.strokeStyle = 'rgba(80,120,105,.20)'; c.lineWidth = 1.6;
  for (let i = 0; i < 130; i++) {
    const x = PLOT.x + 30 + r() * (PLOT.w - 60), y = PLOT.y + 24 + r() * (PLOT.h - 48);
    c.beginPath(); c.arc(x, y, 9 + r() * 7, Math.PI * 1.08, Math.PI * 1.92); c.stroke();
  }

  // graticule tiap 5 derajat
  c.strokeStyle = 'rgba(90,110,95,.28)'; c.lineWidth = 1.4; c.setLineDash([7, 7]);
  for (let lon = 95; lon <= 140; lon += 5) {
    c.beginPath(); c.moveTo(px(lon), PLOT.y); c.lineTo(px(lon), PLOT.y + PLOT.h); c.stroke();
  }
  for (let lat = 5; lat >= -10; lat -= 5) {
    c.beginPath(); c.moveTo(PLOT.x, py(lat)); c.lineTo(PLOT.x + PLOT.w, py(lat)); c.stroke();
  }
  c.setLineDash([]);
  c.fillStyle = 'rgba(80,60,35,.85)'; c.font = '700 25px Georgia, serif'; c.textAlign = 'center';
  for (let lon = 95; lon <= 140; lon += 5) c.fillText(lon + '°BT', px(lon), PLOT.y + PLOT.h + 42);
  c.textAlign = 'right';
  for (let lat = 5; lat >= -10; lat -= 5)
    c.fillText(Math.abs(lat) + '°' + (lat >= 0 ? 'LU' : 'LS'), PLOT.x - 14, py(lat) + 8);

  const jalur = pts => {
    c.beginPath();
    pts.forEach((p, i) => i ? c.lineTo(px(p[0]), py(p[1])) : c.moveTo(px(p[0]), py(p[1])));
    c.closePath();
  };

  // daratan luar (redam)
  for (const d of DARATAN_LUAR) {
    jalur(pantaiDetail(d.pts, r, 0.04));
    c.fillStyle = '#c9bd93'; c.fill();
    c.strokeStyle = 'rgba(110,85,50,.75)'; c.lineWidth = 3; c.stroke();
  }

  // --- pulau-pulau utama ---
  for (const p of PULAU) {
    const pts = pantaiDetail(p.pts, r);
    // halo dangkal di sekitar pantai
    jalur(pts);
    c.strokeStyle = 'rgba(240,248,235,.55)'; c.lineWidth = 13; c.lineJoin = 'round'; c.stroke();
    jalur(pts);
    c.strokeStyle = 'rgba(90,130,110,.45)'; c.lineWidth = 7; c.stroke();
    // isi daratan bergradasi + bayangan dalam
    const xs = pts.map(q => px(q[0])), ys = pts.map(q => py(q[1]));
    const g = c.createLinearGradient(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys));
    g.addColorStop(0, '#8fae5f'); g.addColorStop(0.55, '#74954f'); g.addColorStop(1, '#5d8143');
    jalur(pts); c.fillStyle = g; c.fill();
    c.save(); jalur(pts); c.clip();
    for (let i = 0; i < 260; i++) { // tekstur vegetasi di dalam pulau
      const x = Math.min(...xs) + r() * (Math.max(...xs) - Math.min(...xs));
      const y = Math.min(...ys) + r() * (Math.max(...ys) - Math.min(...ys));
      c.fillStyle = r() < 0.55 ? 'rgba(45,85,35,.20)' : 'rgba(190,205,130,.18)';
      c.beginPath(); c.arc(x, y, 2 + r() * 6, 0, 7); c.fill();
    }
    const bayang = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys));
    bayang.addColorStop(0, 'rgba(255,250,220,.14)'); bayang.addColorStop(1, 'rgba(35,60,30,.20)');
    c.fillStyle = bayang; c.fillRect(Math.min(...xs), Math.min(...ys),
      Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    c.restore();
    jalur(pts);
    c.strokeStyle = '#4c3a1e'; c.lineWidth = 3.4; c.lineJoin = 'round'; c.stroke();
  }

  // pegunungan: segitiga hachure cokelat
  c.strokeStyle = 'rgba(105,72,40,.85)'; c.fillStyle = 'rgba(150,110,65,.55)'; c.lineWidth = 2.2;
  for (const garis of GUNUNG) {
    for (let i = 0; i < garis.length - 1; i++) {
      const a = garis[i], b = garis[i + 1];
      const n = Math.max(2, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.42));
      for (let k = 0; k < n; k++) {
        const f = k / n, lon = a[0] + (b[0] - a[0]) * f, lat = a[1] + (b[1] - a[1]) * f;
        const x = px(lon) + (r() - 0.5) * 14, y = py(lat) + (r() - 0.5) * 10, s = 11 + r() * 8;
        c.beginPath(); c.moveTo(x - s, y + s * 0.7); c.lineTo(x, y - s * 0.8);
        c.lineTo(x + s, y + s * 0.7); c.closePath(); c.fill(); c.stroke();
      }
    }
  }

  // pulau-pulau kecil Maluku/Banda (diperbesar supaya terbaca)
  const titikPulau = (lon, lat, rad, warna = '#5d8143') => {
    c.beginPath(); c.arc(px(lon), py(lat), rad, 0, 7);
    c.fillStyle = warna; c.fill();
    c.strokeStyle = '#4c3a1e'; c.lineWidth = 2.4; c.stroke();
  };
  titikPulau(127.35, 0.85, 7); titikPulau(127.45, 0.65, 6); // Ternate/Tidore
  titikPulau(128.18, -3.65, 7);                              // Ambon
  titikPulau(126.9, -7.15, 8); titikPulau(128.4, -7.6, 7);   // Tanimbar/Kei
  titikPulau(117.4, 4.4, 6); titikPulau(108.2, 3.9, 6);      // Natuna
  for (const [dlon, dlat] of [[-0.28, 0.16], [0.05, 0.3], [0.3, 0.05], [-0.1, -0.22], [0.22, -0.3]])
    titikPulau(BANDA.lon + dlon, BANDA.lat + dlat, 8, '#7d9a4e');

  // --- rute rempah putus-putus ---
  const rute = [[102.2, 2.2], [106.8, -5.2], [112.7, -6.6], [119.4, -5.1],
    [124.5, -5.9], [BANDA.lon, BANDA.lat]];
  c.strokeStyle = 'rgba(255,248,230,.8)'; c.lineWidth = 11; c.setLineDash([26, 18]);
  c.lineCap = 'round';
  const gambarRute = () => {
    c.beginPath(); c.moveTo(px(rute[0][0]), py(rute[0][1]));
    for (let i = 1; i < rute.length; i++) {
      const a = rute[i - 1], b = rute[i];
      c.quadraticCurveTo(px((a[0] + b[0]) / 2), py((a[1] + b[1]) / 2) + 26, px(b[0]), py(b[1]));
    }
    c.stroke();
  };
  gambarRute();
  c.strokeStyle = '#a83226'; c.lineWidth = 6.5; gambarRute(); c.setLineDash([]);
  for (const [lon, lat, nama] of [[102.2, 2.2, 'Malaka'], [119.4, -5.1, 'Makassar']]) {
    c.beginPath(); c.arc(px(lon), py(lat), 10, 0, 7);
    c.fillStyle = '#f7ecd2'; c.fill(); c.strokeStyle = '#7a2d1e'; c.lineWidth = 4; c.stroke();
    c.fillStyle = '#5d2d16'; c.font = 'italic 700 31px Georgia, serif'; c.textAlign = 'center';
    c.fillText(nama, px(lon), py(lat) - 24);
  }
  c.save();
  c.translate(px(109.2), py(-9.0)); c.rotate(-0.03);
  c.font = 'italic 700 36px Georgia, serif'; c.textAlign = 'center';
  c.fillStyle = '#8a2f1e'; c.fillText('— rute rempah —', 0, 0);
  c.restore();

  // --- label pulau & laut ---
  const label = (teks, lon, lat, ukuran, warna, rot = 0, miring = false) => {
    c.save(); c.translate(px(lon), py(lat)); c.rotate(rot);
    c.font = `${miring ? 'italic ' : ''}800 ${ukuran}px Georgia, serif`;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.lineWidth = 6; c.strokeStyle = 'rgba(240,230,200,.75)';
    c.strokeText(teks, 0, 0); c.fillStyle = warna; c.fillText(teks, 0, 0);
    c.restore();
  };
  for (const p of PULAU) if (p.nama && p.label)
    label(p.nama, p.label[0], p.label[1], p.kecil ? 34 : 46, '#2e4a1e', p.rot || 0);
  label('NUSA TENGGARA', 120.6, -10.55, 30, '#2e4a1e');
  for (const d of DARATAN_LUAR) {
    const baris = d.nama.split('\n');
    baris.forEach((b, i) => label(b, d.label[0], d.label[1] - i * 0.85, 30, 'rgba(95,75,45,.9)'));
  }
  label('LAUT CINA SELATAN', 112.5, 5.6, 34, 'rgba(45,85,80,.85)', 0, true);
  label('SAMUDRA PASIFIK', 133.4, 3.7, 28, 'rgba(45,85,80,.85)', 0, true);
  label('SAMUDRA HINDIA', 101.5, -9.6, 36, 'rgba(45,85,80,.85)', 0, true);
  label('LAUT JAWA', 112.3, -5.3, 30, 'rgba(45,85,80,.85)', 0, true);
  label('LAUT BANDA', 123.6, -7.3, 28, 'rgba(45,85,80,.9)', 0, true);

  // penanda Banda di canvas (titik + cincin + label kotak)
  const bx = px(BANDA.lon), by = py(BANDA.lat);
  for (const [rad, alfa] of [[46, 0.35], [32, 0.55]]) {
    c.beginPath(); c.arc(bx, by, rad, 0, 7);
    c.strokeStyle = `rgba(190,40,25,${alfa})`; c.lineWidth = 5; c.stroke();
  }
  c.beginPath(); c.arc(bx, by, 15, 0, 7);
  c.fillStyle = '#c22e1c'; c.fill();
  c.strokeStyle = '#fff6e0'; c.lineWidth = 5; c.stroke();
  c.font = '900 52px Georgia, serif'; c.textAlign = 'center';
  const tw = c.measureText('BANDA').width + 44;
  c.fillStyle = '#7a1f12';
  c.beginPath(); c.roundRect(bx - tw / 2, by + 42, tw, 74, 14); c.fill();
  c.strokeStyle = '#f2d492'; c.lineWidth = 3.5; c.stroke();
  c.fillStyle = '#ffeec4'; c.textBaseline = 'middle';
  c.fillText('BANDA', bx, by + 81);

  // --- kartus judul ---
  c.fillStyle = 'rgba(247,236,205,.94)';
  c.strokeStyle = '#6e4a22'; c.lineWidth = 5;
  c.beginPath(); c.roundRect(120, 36, 620, 118, 16); c.fill(); c.stroke();
  c.strokeStyle = 'rgba(110,74,34,.6)'; c.lineWidth = 2;
  c.beginPath(); c.roundRect(134, 48, 592, 94, 10); c.stroke();
  c.fillStyle = '#4a2f14'; c.textAlign = 'center';
  c.font = '900 58px Georgia, serif'; c.fillText('N U S A N T A R A', 430, 92);
  c.font = 'italic 700 30px Georgia, serif'; c.fillStyle = '#7a4a22';
  c.fillText('Kepulauan Rempah · abad ke-16', 430, 132);

  // --- kompas ---
  const kx = 1862, ky = 305;
  c.save(); c.translate(kx, ky);
  c.beginPath(); c.arc(0, 0, 104, 0, 7);
  c.fillStyle = 'rgba(247,236,205,.88)'; c.fill();
  c.strokeStyle = '#6e4a22'; c.lineWidth = 4; c.stroke();
  c.beginPath(); c.arc(0, 0, 88, 0, 7);
  c.strokeStyle = 'rgba(110,74,34,.55)'; c.lineWidth = 2; c.stroke();
  for (let i = 0; i < 16; i++) {
    const a = i / 16 * Math.PI * 2, utama = i % 4 === 0, antara = i % 2 === 0;
    const pjg = utama ? 92 : antara ? 66 : 42, lebar = utama ? 15 : 9;
    c.save(); c.rotate(a);
    c.beginPath(); c.moveTo(0, -pjg); c.lineTo(lebar, 0); c.lineTo(-lebar, 0); c.closePath();
    c.fillStyle = i === 0 ? '#a83226' : utama ? '#4a2f14' : 'rgba(110,74,34,.75)';
    c.fill(); c.restore();
  }
  c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fillStyle = '#c9a227'; c.fill();
  c.strokeStyle = '#6e4a22'; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#7a1f12'; c.font = '900 44px Georgia, serif'; c.textAlign = 'center';
  c.fillText('U', 0, -122);
  c.restore();

  // --- skala (500 km ≈ 4,5° bujur di khatulistiwa) ---
  const sx = 150, sy = 1046, seg = (4.5 / (LON1 - LON0)) * PLOT.w;
  c.font = '700 27px Georgia, serif'; c.textAlign = 'center'; c.fillStyle = '#4a2f14';
  for (let i = 0; i < 2; i++) {
    c.fillStyle = i % 2 ? '#f7ecd2' : '#4a2f14';
    c.fillRect(sx + i * seg, sy, seg, 17);
    c.strokeStyle = '#4a2f14'; c.lineWidth = 2.5;
    c.strokeRect(sx + i * seg, sy, seg, 17);
  }
  c.fillStyle = '#4a2f14';
  c.fillText('0', sx, sy - 14); c.fillText('500', sx + seg, sy - 14);
  c.fillText('1.000 km', sx + seg * 2, sy - 14);

  // bingkai plot + tepi perkamen gelap
  c.strokeStyle = '#6e4a22'; c.lineWidth = 6; c.strokeRect(PLOT.x, PLOT.y, PLOT.w, PLOT.h);
  c.strokeStyle = 'rgba(110,74,34,.55)'; c.lineWidth = 2.5;
  c.strokeRect(PLOT.x + 13, PLOT.y + 13, PLOT.w - 26, PLOT.h - 26);
  const tepi = c.createRadialGradient(CVW / 2, CVH / 2, CVH * 0.42, CVW / 2, CVH / 2, CVW * 0.62);
  tepi.addColorStop(0, 'rgba(90,55,20,0)'); tepi.addColorStop(1, 'rgba(90,55,20,.34)');
  c.fillStyle = tepi; c.fillRect(0, 0, CVW, CVH);

  return cv;
}

export function buatPetaNusantaraRealistis(THREE) {
  const kayuTua = new THREE.MeshStandardMaterial({ color: 0x5d3a1e, roughness: 0.9 });
  const kayu = new THREE.MeshStandardMaterial({ color: 0x7a4a26, roughness: 0.85 });
  const mesh = (geo, mat, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true; return m;
  };
  const g = new THREE.Group();
  const LEBAR = 6.9, TINGGI = LEBAR * CVH / CVW, TENGAH_Y = 3.02;
  // papan + bingkai kayu berprofil
  g.add(mesh(new THREE.BoxGeometry(LEBAR + 0.34, TINGGI + 0.34, 0.16), kayuTua, 0, TENGAH_Y, -0.14));
  for (const [w, h, x, y] of [
    [LEBAR + 0.44, 0.17, 0, TENGAH_Y + TINGGI / 2 + 0.16],
    [LEBAR + 0.44, 0.17, 0, TENGAH_Y - TINGGI / 2 - 0.16],
    [0.17, TINGGI + 0.44, -LEBAR / 2 - 0.16, TENGAH_Y],
    [0.17, TINGGI + 0.44, LEBAR / 2 + 0.16, TENGAH_Y]]) {
    g.add(mesh(new THREE.BoxGeometry(w, h, 0.24), kayu, x, y, -0.08));
  }
  const tex = new THREE.CanvasTexture(gambarPetaCanvas());
  tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 16;
  const muka = new THREE.Mesh(new THREE.PlaneGeometry(LEBAR, TINGGI),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.92 }));
  muka.position.set(0, TENGAH_Y, 0); muka.receiveShadow = true; g.add(muka);
  // kaki penyangga easel
  for (const sx of [-2.9, 2.9]) {
    const kaki = mesh(new THREE.CylinderGeometry(0.09, 0.12, 1.7, 12), kayuTua, sx, 0.82, -0.22);
    kaki.rotation.x = 0.16; g.add(kaki);
    g.add(mesh(new THREE.SphereGeometry(0.13, 16, 12), kayu, sx, 1.62, -0.08));
  }
  // penanda Banda 3D: pin merah memantul + cincin denyut di permukaan peta
  const u = px(BANDA.lon) / CVW, v = 1 - py(BANDA.lat) / CVH;
  const bandaLocal = new THREE.Vector3((u - 0.5) * LEBAR, TENGAH_Y + (v - 0.5) * TINGGI, 0.06);
  const pin = new THREE.Group(); pin.position.copy(bandaLocal); g.add(pin);
  const merahGloss = new THREE.MeshStandardMaterial({
    color: 0xc22e1c, roughness: 0.28, metalness: 0.08,
    emissive: 0x5a0f06, emissiveIntensity: 0.55 });
  const kerucut = mesh(new THREE.ConeGeometry(0.17, 0.52, 28), merahGloss, 0, 0.26, 0.1);
  kerucut.rotation.x = Math.PI; pin.add(kerucut);
  pin.add(mesh(new THREE.SphereGeometry(0.19, 32, 24), merahGloss, 0, 0.56, 0.1));
  const cincinMat = new THREE.MeshBasicMaterial({
    color: 0xd8402a, transparent: true, opacity: 0.7, side: THREE.DoubleSide });
  const cincin = new THREE.Mesh(new THREE.RingGeometry(0.2, 0.27, 40), cincinMat);
  cincin.position.set(bandaLocal.x, bandaLocal.y, 0.045); g.add(cincin);

  return {
    group: g, bandaLocal,
    update: t => {
      const pantul = Math.abs(Math.sin(t * 2.6));
      pin.position.y = bandaLocal.y + pantul * 0.34;
      pin.rotation.y = Math.sin(t * 1.7) * 0.35;
      const fase = (t * 0.85) % 1;
      cincin.scale.setScalar(1 + fase * 2.6);
      cincinMat.opacity = 0.75 * (1 - fase);
    },
  };
}
