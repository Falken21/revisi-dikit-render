// ============================================================
// KIT TOKOH GEN gaya SETAU KITA — KEPALA BULAT, TANPA ATRIBUT
// (Falken 16 Des 2026: "Buat kepala jadi bulat" lalu
//  "lepaskan SEMUA atribut karakter")
//  - kepala BULAT lebar dagu rata, putih, outline hitam TIPIS
//  - wajah minimalis: alis garis pendek, mata titik/garis kecil,
//    mulut kecil. TANPA mata anime besar, TANPA tangan sarung.
//  - TANPA topi, TANPA selempang, TANPA sabuk, TANPA label,
//    TANPA jubah berwarna: badan kapsul polos putih sederhana
//  - lengan/kaki tongkat hitam, tangan/sepatu titik hitam
// Deterministik terhadap t (update murni fungsi waktu).
// Pakai: const hero=buatTokoh(THREE); scene.add(hero.group);
//   hero.update(t,{pose:'melambai',ekspresi:'senyum',bicara:0});
// Pose: diam|melambai|jalan|menunjuk|presentasi|duduk|terkejut
// Ekspresi: biasa|senyum|setengah|terkejut
// Pakaian (lapisan bisa diganti, Falken 16 Des 2026
// "Pakaikan jenis2 pakaian"): hero.setPakaian(nama) atau
// opts.pakaian. 'polos' = tanpa pakaian (basis kepala bulat).
// jubah-tradisional|baju-koko|kemeja-kantor|kaos-santai|
// jaket-hoodie|rompi-gen|adat-sulawesi|seragam-sekolah|polos
// SHAPE HALUS + BORDER SEDIKIT TEBAL (Falken 16 Des 2026
// "Coba shape nya buat lebih halus, dan border sedikit tebal"):
// segmen geometri dinaikkan (bola 64x48, kapsul 12x28,
// lathe 72 + profil spline halus, kepala 72x54, torus 64),
// kotak jadi rounded-extrude berbevel, material emissive
// lembut supaya gradasi berkurang mendekati warna rata.
// Outline BUKAN salinan diskala lagi: vertex digeser
// sepanjang normal sebesar ketebalan tetap (satuan dunia),
// jadi border konsisten di kepala/badan/pakaian kecil-besar,
// sedikit lebih tebal dari versi kaki-tegak.
// KAKI TEGAK (Falken 16 Des 2026 "Kakinya di buat tegak"):
// dua tongkat hitam tegak lurus sejajar (rotZ pinggul 0,
// lutut 0 saat berdiri), radius kokoh, sepatu pipih rata
// menapak lantai y=0. Bawahan celana = dua kaki celana
// terpisah mengikuti sendi kaki, bukan tong kapsul.
// ============================================================
export const clamp01 = v => Math.max(0, Math.min(1, v));
export const lerp = (a, b, v) => a + (b - a) * v;
export const easeInOut = v => v < .5 ? 4*v*v*v : 1 - Math.pow(-2*v+2,3)/2;
export function kedipDi(t, seed = 0) {
  const s = 2.9, f = ((t + seed*1.37) % s) / s, w = .11/s;
  return f > w ? 0 : Math.sin(f/w*Math.PI);
}
// sendi: [rotX ayun depan-belakang, rotZ angkat samping]
const POSE = {
  diam:       { shL:[0,-.22], elL:[-.12,-.10], shR:[0,.22],  elR:[-.12,.10],
                hipL:[0,0], lutL:0, hipR:[0,0], lutR:0, hipsY:0, badanX:0 },
  melambai:   { shL:[0,-.24], elL:[-.15,-.12], shR:[-.15,2.55], elR:[0,.35],
                hipL:[0,0], lutL:0, hipR:[0,0], lutR:0, hipsY:0, badanX:-.02 },
  menunjuk:   { shL:[0,-.30], elL:[-.4,-.3],  shR:[-1.35,.25], elR:[-.05,0],
                hipL:[0,0], lutL:0, hipR:[0,0], lutR:0, hipsY:0, badanX:-.04 },
  presentasi: { shL:[-.35,-.85], elL:[-.3,-.35], shR:[-.35,.85], elR:[-.3,.35],
                hipL:[0,0], lutL:0, hipR:[0,0], lutR:0, hipsY:0, badanX:-.03 },
  terkejut:   { shL:[.1,-2.5], elL:[0,-.3], shR:[.1,2.5], elR:[0,.3],
                hipL:[.10,0], lutL:.14, hipR:[.10,0], lutR:.14, hipsY:-.05, badanX:.10 },
  // duduk ergonomis (perbaikan 16 Des 2026): paha horizontal
  // persis (hip -90deg), lutut tekuk 90deg, betis tegak,
  // sol sepatu y=0 persis (pinggul sendi .52 = betis .48 +
  // setengah sepatu .04), punggung tegak, lengan ke depan
  // bawah tangan di keyboard (sh -28deg, siku tekuk ~61deg
  // forearm nyaris horizontal), kaki sejajar tanpa sebaran.
  duduk:      { shL:[-.50,-.10], elL:[-1.07,.30], shR:[-.50,.10], elR:[-1.07,-.30],
                hipL:[-Math.PI/2,0], lutL:Math.PI/2, hipR:[-Math.PI/2,0], lutR:Math.PI/2,
                hipsY:-.48, badanX:0 },
  jalan:      { shL:[0,-.20], elL:[-.35,-.08], shR:[0,.20], elR:[-.35,.08],
                hipL:[0,0], lutL:.02, hipR:[0,0], lutR:.02, hipsY:0, badanX:.05 },
};
export const DAFTAR_POSE = Object.keys(POSE);
export const DAFTAR_EKSPRESI = ['biasa','senyum','setengah','terkejut'];
export const DAFTAR_PAKAIAN = ['polos','jubah-tradisional','baju-koko',
  'kemeja-kantor','kaos-santai','jaket-hoodie','rompi-gen',
  'adat-sulawesi','seragam-sekolah','kolonial-voc','kolonial-prancis'];

export function buatTokoh(THREE, opts = {}) {
  const seed = opts.seed ?? 0;
  const warnaJubah = opts.warnaJubah ?? 0x2e7f86;   // tosca-teal Guo Jia
  const label = opts.label ?? 'Gen';
  // emissive sewarna lembut: gradasi cahaya berkurang,
  // permukaan mendekati warna rata (putih nyaris rata)
  const mat = (c,r=.92) => { const m=new THREE.MeshStandardMaterial(
    {color:c,roughness:r,metalness:0});
    m.emissive=new THREE.Color(c).multiplyScalar(.42); return m; };
  const hitam = mat(0x15151a,.7), putih = mat(0xffffff,.92);
  putih.emissive = new THREE.Color(0x8a8a8a);
  void warnaJubah; void label; // atribut dilepas, opsi lama diabaikan
  function mesh(geo,m,x=0,y=0,z=0,p){const o=new THREE.Mesh(geo,m);
    o.position.set(x,y,z);o.castShadow=true;if(p)p.add(o);return o;}
  const sph=(r,m,x,y,z,p)=>mesh(new THREE.SphereGeometry(r,64,48),m,x,y,z,p);
  const cap=(r,l,m,x,y,z,p)=>mesh(new THREE.CapsuleGeometry(r,l,12,28),m,x,y,z,p);
  // border: geser vertex sepanjang normal sebesar tebal tetap
  // (satuan dunia lokal), BackSide -> hanya rim siluet yang
  // terlihat, ketebalan konsisten apa pun ukuran mesh-nya
  function outline(o,tebal=.014,c=0x111118){
    const m=new THREE.Mesh(o.geometry,new THREE.ShaderMaterial({
      uniforms:{tebal:{value:tebal},warna:{value:new THREE.Color(c)}},
      vertexShader:'uniform float tebal;void main(){'+
        'vec3 p=position+normal*tebal;'+
        'gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}',
      fragmentShader:'uniform vec3 warna;void main(){'+
        'gl_FragColor=vec4(warna,1.0);}',
      side:THREE.BackSide}));
    m.castShadow=false;m.receiveShadow=false;o.add(m);return o;}
  // profil lathe dihaluskan spline Catmull-Rom supaya
  // siluet badan/pakaian mulus, bukan patah antar titik
  function profilHalus(pts,n=64){
    const kurva=new THREE.SplineCurve(
      pts.map(q=>new THREE.Vector2(q[0],q[1])));
    return kurva.getPoints(n).map(v=>
      new THREE.Vector2(Math.max(.001,v.x),v.y));
  }

  const group=new THREE.Group();
  const hips=new THREE.Group(); hips.position.y=1.02; group.add(hips);
  const spine=new THREE.Group(); hips.add(spine);

  // ---- jubah kapsul membulat (lathe): bahu sempit, perut
  // membulat, kelim membulat di lutut; pipih depan-belakang ----
  const profil=profilHalus([[0.001,-.52],[.28,-.50],[.375,-.42],[.41,-.26],[.415,-.05],
    [.40,.16],[.36,.34],[.29,.47],[.18,.55],[.001,.58]]);
  const jubah=mesh(new THREE.LatheGeometry(profil,72),putih,0,.42,0,spine);
  jubah.scale.set(1,1,.80); outline(jubah,.0135,0x111118);
  // ---- kepala BULAT lebar dagu rata, outline hitam tipis ----
  // Lebar >= tinggi (bukan telur sempit-tinggi), pipi membulat,
  // dagu diratakan di bawah seperti frame asli Guo Jia.
  const headG=new THREE.Group(); headG.position.y=1.40; spine.add(headG); // dunia 2.42
  const HR={x:.52,y:.52,z:.47};
  const headGeo=new THREE.SphereGeometry(1,72,54);
  { // bola bulat: pipi sedikit melebar di bawah tengah,
    // kutub bawah dipipihkan jadi dagu rata lebar
    const pos=headGeo.attributes.position;
    for(let i=0;i<pos.count;i++){
      let x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i);
      const pipi = y<0 ? 1+.035*Math.sin(Math.min(1,-y)*Math.PI*.72) : 1-.01*y*y;
      let yy=y;
      if(y<-.72) yy=-.72+(y+.72)*.60;        // dagu rata, tidak runcing
      pos.setXYZ(i,x*HR.x*pipi,yy*HR.y,z*HR.z*pipi);
    }
    headGeo.computeVertexNormals();
  }
  const head=mesh(headGeo,putih,0,0,0,headG); outline(head,.020);
  // wajah menempel lengkung ellipsoid
  function diWajah(obj,dx,dy,dalam=1.0){
    const dz=Math.sqrt(Math.max(.04,1-dx*dx-dy*dy));
    obj.position.set(dx*HR.x*dalam,dy*HR.y*dalam,dz*HR.z*dalam);
    obj.rotation.order='YXZ';
    obj.rotation.y=Math.atan2(dx,dz);
    obj.rotation.x=-Math.atan2(dy,Math.sqrt(dx*dx+dz*dz));
    return obj;
  }
  // ---- wajah minimalis: garis & titik saja ----
  const expr={};
  function garis(r,len){const o=cap(r,len,hitam,0,0,0,null);o.castShadow=false;return o;}
  function buatWajah(jenis){
    const grp=new THREE.Group();headG.add(grp);
    const mataG=new THREE.Group();grp.add(mataG);
    [-1,1].forEach(side=>{
      // alis: garis pendek, sedikit miring
      const alisG=new THREE.Group();grp.add(alisG);
      const alis=garis(.019,.105);alis.rotation.z=Math.PI/2+(jenis==='terkejut'?.35*side:.10*side);
      alisG.add(alis);diWajah(alisG,.34*side,.24,1.005);
      // mata
      const mG=new THREE.Group();mataG.add(mG);
      if(jenis==='setengah'){
        // mata garis melengkung tertutup/setengah (seperti Guo Jia)
        const arc=mesh(new THREE.TorusGeometry(.052,.016,16,48,Math.PI),hitam,0,0,0,mG);
        arc.rotation.z=Math.PI;arc.castShadow=false;
      }else{
        const titik=garis(.020,jenis==='terkejut'?.045:.055); // titik/garis tegak kecil
        mG.add(titik);
      }
      diWajah(mG,.32*side,.02,1.01);
    });
    // mulut kecil
    const mulutG=new THREE.Group();grp.add(mulutG);
    if(jenis==='senyum'){
      const arc=mesh(new THREE.TorusGeometry(.065,.018,16,48,Math.PI),hitam,0,.02,0,mulutG);
      arc.rotation.z=Math.PI;arc.castShadow=false;
    }else if(jenis==='terkejut'){
      const o=sph(.038,hitam,0,0,0,mulutG);o.scale.set(.85,1.15,.4);o.castShadow=false;
    }else{
      const m=garis(.016,.055);m.rotation.z=Math.PI/2;mulutG.add(m); // garis datar kecil
    }
    diWajah(mulutG,0,-.34,1.035);
    return {grp,mata:mataG};
  }
  for(const n of DAFTAR_EKSPRESI) expr[n]=buatWajah(n);
  let aktif='senyum';
  function setEkspresi(n){ if(!expr[n])n='biasa'; aktif=n;
    for(const k in expr) expr[k].grp.visible=(k===n); }
  setEkspresi('senyum');

  // ---- lengan/kaki tongkat hitam tipis, tangan/sepatu titik ----
  function tungkai(p,x,y,z,len,r){
    const g=new THREE.Group();g.position.set(x,y,z);p.add(g);
    cap(r,len,hitam,0,-len/2,0,g); return g;
  }
  function lengan(side){
    const sh=tungkai(spine,.40*side,.78,.02,.40,.027);
    sph(.045,hitam,0,0,0,sh);                       // bahu titik
    const el=tungkai(sh,0,-.43,0,.36,.025);
    sph(.058,hitam,0,-.42,0,el);                    // tangan titik hitam
    return {sh,el};
  }
  function kaki(side){
    // TEGAK: pinggul x tetap, tongkat vertikal sejajar,
    // radius kokoh; total pinggul(1.00)->lutut(.52)->sol(0)
    const hip=new THREE.Group();hip.position.set(.17*side,-.02,0);hips.add(hip);
    cap(.045,.42,hitam,0,-.24,0,hip);                // paha tongkat kokoh
    sph(.05,hitam,0,0,0,hip);                        // sendi pinggul
    const lut=new THREE.Group();lut.position.set(0,-.48,0);hip.add(lut);
    cap(.042,.40,hitam,0,-.20,0,lut);                // betis tongkat kokoh
    sph(.047,hitam,0,0,0,lut);                       // sendi lutut
    const sepatu=sph(.095,hitam,0,-.48,.055,lut);     // sepatu pipih kokoh
    sepatu.scale.set(1.05,.42,1.7);                  // sol rata y=0
    return {hip,lut};
  }
  const armL=lengan(-1),armR=lengan(1),legL=kaki(-1),legR=kaki(1);
  // tinggi total ~2,95 (mahkota kepala bulat)

  // ==========================================================
  // LAPISAN PAKAIAN — bisa diganti: hero.setPakaian(nama)
  // Tiap pakaian = grup di spine (badan) + grup di headG
  // (topi/peci/hood) + lengan baju di bahu. Semua dibangun
  // sekali, yang aktif saja yang terlihat. Basis polos utuh.
  // ==========================================================
  const pakaianGrup={};
  function lathePakaian(pts,warna,tebal=.0125){
    const o=mesh(new THREE.LatheGeometry(profilHalus(pts),72),
      mat(warna,.92),0,0,0,null);
    o.scale.set(1,1,.82); if(tebal)outline(o,tebal); return o;
  }
  // cangkang lathe sebagian keliling (phi 0=+z depan,
  // phi PI=punggung): pakaian melingkar samping+belakang,
  // celah depan untuk panel/terbuka. Perbaikan pakaian
  // hanya-di-depan 16 Des 2026.
  function latheSebagian(pts,warna,phiMulai,phiPanjang,tebal=.0125){
    const o=mesh(new THREE.LatheGeometry(profilHalus(pts),72,
      phiMulai,phiPanjang),mat(warna,.92),0,0,0,null);
    o.scale.set(1,1,.82); if(tebal)outline(o,tebal); return o;
  }
  // batang penghubung dua titik (sambungan selempang di sisi badan)
  function penghubung(a,b,r,warna,p){
    const va=new THREE.Vector3(...a),vb=new THREE.Vector3(...b);
    const arah=vb.clone().sub(va),len=arah.length();
    const o=mesh(new THREE.CapsuleGeometry(r,len,8,20),mat(warna,.92),0,0,0,p);
    o.position.copy(va.clone().add(vb).multiplyScalar(.5));
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),arah.normalize());
    o.scale.set(1,1,.55); return o;
  }
  const PROFIL_PANJANG=[[.001,-.13],[.30,-.11],[.405,-.02],[.44,.20],
    [.44,.50],[.425,.70],[.365,.88],[.24,.985],[.001,1.005]];
  const PROFIL_ATAS=[[.001,.26],[.31,.26],[.425,.33],[.44,.50],
    [.425,.70],[.365,.88],[.24,.985],[.001,1.005]];
  const PROFIL_BAWAH=[[.001,-.15],[.32,-.13],[.415,-.02],[.44,.18],
    [.435,.36],[.39,.44],[.001,.46]];
  // pinggul celana pendek: berhenti di pangkal paha, di
  // bawahnya dua kaki celana tegak terpisah (celanaDuaKaki)
  const PROFIL_PINGGUL=[[.001,.02],[.32,.02],[.415,.10],[.44,.24],
    [.44,.38],[.39,.45],[.001,.46]];
  function kotak(w,h,d,warna,x,y,z,p,rz=0,ry=0,tebal=.0075){
    // kotak membulat: rounded-rect diekstrusi + bevel halus,
    // bukan BoxGeometry bersudut tajam
    const r=Math.min(w,h)*.14, hw=w/2-r, hh=h/2-r;
    const btk=new THREE.Shape();
    btk.moveTo(-hw,-h/2); btk.lineTo(hw,-h/2);
    btk.absarc(hw,-hh,r,-Math.PI/2,0,false);
    btk.lineTo(w/2,hh);
    btk.absarc(hw,hh,r,0,Math.PI/2,false);
    btk.lineTo(-hw,h/2);
    btk.absarc(-hw,hh,r,Math.PI/2,Math.PI,false);
    btk.lineTo(-w/2,-hh);
    btk.absarc(-hw,-hh,r,Math.PI,Math.PI*1.5,false);
    const geo=new THREE.ExtrudeGeometry(btk,{depth:Math.max(.01,d-.02),
      bevelEnabled:true,bevelThickness:.01,bevelSize:.01,
      bevelSegments:4,curveSegments:16});
    geo.translate(0,0,-d/2);
    const o=mesh(geo,mat(warna,.92),x,y,z,p);
    o.rotation.z=rz;o.rotation.y=ry;
    if(Math.min(w,h)>.12)outline(o,tebal);  // border detail pakaian
    return o;
  }
  function bolaSkala(r,warna,x,y,z,sx,sy,sz,p){
    const o=sph(r,mat(warna,.92),x,y,z,p);o.scale.set(sx,sy,sz);
    outline(o,.013);return o;
  }
  function cincin(r,tube,warna,x,y,z,p,sx=1,sz=.82,rx=Math.PI/2){
    const o=mesh(new THREE.TorusGeometry(r,tube,20,72),mat(warna,.88),x,y,z,p);
    o.rotation.x=rx;o.scale.set(sx,sz,1);return o;
  }
  function labelGen(x,y,z,p,skala=1,putarY=0){
    // label "Gen" putih garis kuning di dada (canvas texture)
    let tex=null;
    try{
      const cv=document.createElement('canvas');cv.width=256;cv.height=128;
      const c=cv.getContext('2d');c.clearRect(0,0,256,128);
      c.font='italic 900 84px Arial';c.textAlign='center';
      c.lineWidth=10;c.strokeStyle='rgba(0,0,0,.35)';
      c.strokeText('Gen',128,82);c.fillStyle='#ffffff';c.fillText('Gen',128,82);
      c.fillStyle='#ffc21c';c.beginPath();c.ellipse(128,102,74,9,0,0,Math.PI*2);c.fill();
      tex=new THREE.CanvasTexture(cv);tex.colorSpace=THREE.SRGBColorSpace;
    }catch(e){/* node tanpa document: label dilewati */}
    if(!tex)return null;
    const o=new THREE.Mesh(new THREE.PlaneGeometry(.32*skala,.16*skala),
      new THREE.MeshBasicMaterial({map:tex,transparent:true}));
    o.position.set(x,y,z);o.rotation.y=putarY;p.add(o);return o;
  }
  function lenganBaju(warna,r=.085,len=.16,y=-.10){
    // lengan baju pendek/panjang di kedua bahu
    const hasil=[];
    for(const arm of [armL,armR]){
      const g=new THREE.Group();arm.sh.add(g);
      outline(cap(r,len,mat(warna,.92),0,y,0,g),.010);hasil.push(g);
    }
    return hasil;
  }
  function celanaDuaKaki(warna,warnaLis){
    // dua kaki celana tegak terpisah, menempel sendi kaki
    // kit: paha di grup pinggul, betis di grup lutut, jadi
    // pose jalan melangkah ikut bergerak, tidak tembus.
    const hasil=[];
    for(const leg of [legL,legR]){
      const atas=new THREE.Group();leg.hip.add(atas);
      const paha=cap(.104,.40,mat(warna,.88),0,-.24,0,atas);
      outline(paha,.011);
      const bawah=new THREE.Group();leg.lut.add(bawah);
      const betis=cap(.100,.36,mat(warna,.88),0,-.18,0,bawah);
      outline(betis,.011);
      const lis=mesh(new THREE.TorusGeometry(.100,.018,16,56),
        mat(warnaLis??warna,.85),0,-.42,0,bawah);   // lis ujung celana
      lis.rotation.x=Math.PI/2;
      hasil.push(atas,bawah);
    }
    return hasil;
  }
  function buatPakaian(nama){
    const badan=new THREE.Group();spine.add(badan);
    const kepala=new THREE.Group();headG.add(kepala);
    let lengan=[], kakiPakaian=[];
    const F=.345; // z permukaan depan badan
    if(nama==='jubah-tradisional'){
      badan.add(lathePakaian(PROFIL_PANJANG,0x2e7f86));
      kotak(.17,1.02,.055,0xf5f1e6,.02,.48,F+.025,badan,-.68,0,.009); // selempang diagonal depan
      kotak(.17,1.02,.055,0xf5f1e6,-.02,.48,-F-.025,badan,.68,0,.009); // selempang melingkar punggung
      penghubung([.34,.88,.30],[.34,.08,-.30],.075,0xf5f1e6,badan);   // sambungan sisi kanan
      penghubung([-.30,.08,.30],[-.30,.88,-.30],.075,0xf5f1e6,badan); // sambungan sisi kiri
      kotak(.20,.07,.03,0xf5f1e6,0,.86,-F+.02,badan,0);           // kerah belakang
      cincin(.435,.038,0xf5f1e6,0,.30,0,badan);                  // sabuk putih
      kotak(.20,.07,.03,0xf5f1e6,0,.86,F-.02,badan,0);           // kerah silang
      lengan=lenganBaju(0x2e7f86,.075,.30,-.17);
      bolaSkala(.50,0x1a1a20,0,.29,-.02,1,.68,.92,kepala);       // topi futou
      cincin(.48,.05,0x1a1a20,0,.13,0,kepala,1,.92);
      for(const s of [-1,1]){                                     // sayap futou
        const sayap=mesh(new THREE.CylinderGeometry(.17,.17,.035,48),
          mat(0x1a1a20,.7),.50*s,.26,-.20,kepala);
        sayap.rotation.z=Math.PI/2;sayap.rotation.y=.35*s;
      }
    }else if(nama==='baju-koko'){
      badan.add(lathePakaian(PROFIL_PANJANG,0xf3ead8));
      cincin(.20,.05,0xe4d7bd,0,.96,0,badan,1,.85,Math.PI/2-.25); // kerah koko
      kotak(.035,.52,.02,0xd9c9a8,0,.62,F+.005,badan);            // plaket kancing
      for(let i=0;i<4;i++)sph(.022,mat(0x8a6d3b,.5),0,.82-i*.13,F+.02,badan);
      kotak(.16,.13,.025,0xe9dec6,-.20,.52,F-.01,badan,0,.18);    // saku dada
      cincin(.435,.03,0xd9c9a8,0,.02,0,badan);                    // lis bawah
      cincin(.40,.018,0xd9c9a8,0,.80,0,badan);                    // seam bahu melingkar
      kotak(.03,.55,.02,0xd9c9a8,0,.50,-F-.005,badan);            // garis tengah punggung
      lengan=lenganBaju(0xf3ead8,.07,.28,-.16);
      const peci=mesh(new THREE.CylinderGeometry(.365,.395,.24,64),
        mat(0x1a1a20,.75),0,.46,0,kepala);                       // peci hitam
      peci.scale.set(1,1,.92);peci.rotation.z=.05;outline(peci,.013);
    }else if(nama==='kemeja-kantor'){
      badan.add(lathePakaian(PROFIL_PINGGUL,0x46505e));          // pinggul celana abu
      kakiPakaian=celanaDuaKaki(0x46505e,0x343c47);              // dua kaki celana tegak
      badan.add(lathePakaian(PROFIL_ATAS,0xa3c6e4));             // kemeja biru muda
      cincin(.435,.04,0x23262e,0,.34,0,badan);                    // ikat pinggang
      kotak(.025,.20,.02,0x23262e,0,.24,F-.01,badan);            // garis resleting pinggul
      kotak(.11,.07,.03,0xc9a227,0,.34,F+.01,badan);              // gesper
      for(const s of [-1,1])kotak(.16,.20,.025,0xa9c6de,.11*s,.90,F-.03,badan,-.5*s,.25*s); // kerah
      kotak(.11,.10,.035,0xb03030,0,.88,F+.035,badan);            // simpul dasi
      const dasi=kotak(.10,.44,.03,0xb03030,0,.60,F+.04,badan);   // dasi merah
      dasi.rotation.x=.04;
      kotak(.15,.12,.025,0xa9c6de,-.21,.62,F+.015,badan,0,.18);   // saku
      cincin(.405,.02,0x9dbfdd,0,.80,0,badan);                    // yoke bahu melingkar
      kotak(.035,.42,.02,0x9dbfdd,0,.56,-F-.005,badan);           // lipit tengah punggung
      kotak(.30,.09,.03,0xa9c6de,0,.93,-F+.03,badan);             // kerah belakang
      lengan=lenganBaju(0xa3c6e4,.07,.30,-.17);
    }else if(nama==='kaos-santai'){
      badan.add(lathePakaian(PROFIL_PINGGUL,0x4a6fa5));          // pinggul jeans
      kakiPakaian=celanaDuaKaki(0x4a6fa5,0x3d5a80);              // dua kaki jeans tegak
      badan.add(lathePakaian(PROFIL_ATAS,0xf2b134));             // kaos kuning
      cincin(.215,.04,0xd98e1a,0,.95,0,badan,1,.85,Math.PI/2-.2); // kerah kaos
      cincin(.44,.045,0xffffff,0,.48,0,badan);                    // garis putih kaos
      sph(.09,mat(0xe4572e,.8),0,.68,F-.01,badan).scale.set(1,1,.35); // motif lingkaran depan
      sph(.11,mat(0xe4572e,.8),0,.68,-F+.01,badan).scale.set(1,1,.35); // motif lingkaran punggung
      sph(.055,mat(0xffffff,.8),0,.68,-F-.015,badan).scale.set(1,1,.35);
      lengan=lenganBaju(0xf2b134,.095,.10,-.07);                  // lengan pendek
    }else if(nama==='jaket-hoodie'){
      badan.add(lathePakaian(PROFIL_PINGGUL,0x33383f));          // pinggul celana gelap
      kakiPakaian=celanaDuaKaki(0x33383f,0x23272e);              // dua kaki celana tegak
      badan.add(lathePakaian(PROFIL_ATAS,0xe4572e));             // hoodie oranye
      kotak(.035,.58,.02,0xc7431f,0,.62,F+.005,badan);            // ritsleting
      kotak(.34,.20,.05,0xd64f24,0,.38,F-.02,badan);              // saku kanguru
      for(const s of [-1,1]){                                     // tali hoodie
        const tali=cap(.018,.20,mat(0xffffff,.7),.09*s,.78,F+.01,badan);
        tali.rotation.z=.12*s;sph(.028,mat(0xffffff,.7),.115*s,.67,F+.015,badan);
      }
      cincin(.405,.02,0xc7431f,0,.80,0,badan);                    // seam bahu melingkar
      kotak(.34,.34,.04,0xd64f24,0,.58,-F+.01,badan);             // panel punggung hoodie
      lengan=lenganBaju(0xe4572e,.08,.30,-.17);
      const hood=bolaSkala(.46,0xe4572e,0,.10,-.30,1,1.05,.75,kepala); // hood di belakang
      cincin(.42,.10,0xd64f24,0,-.16,-.06,kepala,1,.9,Math.PI/2-.45);  // kerah hood
      cincin(.30,.07,0xc7431f,0,.94,-.04,badan,1,.85,Math.PI/2-.3);    // lis hood leher
      void hood;
    }else if(nama==='rompi-gen'){
      // cangkang melingkar samping+punggung (celah depan
      // +-34deg untuk panel terbuka): rompi utuh 360deg
      badan.add(latheSebagian(
        [[.001,.26],[.32,.26],[.43,.34],[.445,.52],[.43,.72],[.37,.89],[.25,.985],[.001,1.005]],
        0x0f9b94,.60,Math.PI*2-1.20));
      for(const s of [-1,1]){                                     // panel rompi tosca depan
        kotak(.30,.66,.09,0x0f9b94,.215*s,.60,.27,badan,0,-.22*s,.012); // panel + border
        kotak(.20,.16,.04,0x0c7f7a,.215*s,.38,.325,badan,0,-.22*s); // kantong
        kotak(.20,.14,.30,0x0c7f7a,.30*s,.94,0,badan,0,0,.01);    // tali bahu depan-belakang
      }
      kotak(.52,.50,.05,0x0c7f7a,0,.62,-F+.005,badan);            // panel punggung rompi
      cincin(.435,.035,0x0c7f7a,0,.28,0,badan);                   // lis bawah rompi melingkar
      labelGen(.215,.74,.345,badan,1);                            // label Gen dada kiri tokoh
      labelGen(0,.70,-F-.03,badan,1.35,Math.PI);                  // label Gen besar punggung
    }else if(nama==='adat-sulawesi'){
      badan.add(lathePakaian(PROFIL_BAWAH,0x7a1f2b));            // sarung merah marun
      for(let i=0;i<3;i++)cincin(.44-i*.012,.022,0xc9a227,0,.06+i*.13,0,badan); // garis emas sarung
      badan.add(lathePakaian(PROFIL_ATAS,0x8e2434));             // baju adat merah
      kotak(.16,1.0,.055,0xc9a227,.02,.50,F+.025,badan,.68,0,.009); // selempang emas depan
      kotak(.16,1.0,.055,0xc9a227,-.02,.50,-F-.025,badan,-.68,0,.009); // selempang melingkar punggung
      penghubung([-.30,.90,.30],[-.30,.10,-.30],.07,0xc9a227,badan);
      penghubung([.34,.10,.30],[.34,.90,-.30],.07,0xc9a227,badan);
      cincin(.435,.045,0xc9a227,0,.32,0,badan);                   // sabuk emas
      sph(.055,mat(0xc9a227,.35),-.18,.74,F+.01,badan).scale.set(1,1,.45); // bros emas
      lengan=lenganBaju(0x8e2434,.075,.24,-.14);
      cincin(.505,.065,0x8e2434,0,.20,0,kepala,1,.92,Math.PI/2-.18); // ikat kepala
      cincin(.515,.028,0xc9a227,0,.20,0,kepala,1,.92,Math.PI/2-.18); // lis emas ikat
      sph(.05,mat(0xc9a227,.35),0,.30,.46,kepala).scale.set(1,1,.5); // hiasan dahi
    }else if(nama==='seragam-sekolah'){
      badan.add(lathePakaian(PROFIL_PINGGUL,0xb03030));          // pinggul celana merah
      kakiPakaian=celanaDuaKaki(0xb03030,0x8e2434);              // dua kaki celana tegak
      badan.add(lathePakaian(PROFIL_ATAS,0xffffff));             // kemeja putih
      cincin(.435,.04,0x23262e,0,.34,0,badan);                    // ikat pinggang
      for(const s of [-1,1])kotak(.15,.18,.025,0xe8e8e8,.10*s,.90,F-.03,badan,-.5*s,.25*s);
      kotak(.10,.09,.035,0xb03030,0,.88,F+.035,badan);            // simpul dasi merah
      kotak(.09,.34,.03,0xb03030,0,.65,F+.04,badan);              // dasi merah
      kotak(.13,.10,.025,0xf2b134,.21,.68,F-.005,badan,0,-.18);   // badge kuning
      cincin(.405,.02,0xdcdcdc,0,.80,0,badan);                    // yoke bahu melingkar
      kotak(.30,.09,.03,0xe8e8e8,0,.93,-F+.03,badan);             // kerah belakang
      kotak(.26,.16,.025,0xb03030,0,.64,-F-.005,badan);           // panel nama punggung
      lengan=lenganBaju(0xffffff,.09,.10,-.07);                   // lengan pendek
      bolaSkala(.50,0xb03030,0,.34,0,1,.58,.92,kepala);           // topi merah
      const lidah=mesh(new THREE.CylinderGeometry(.30,.30,.03,56),
        mat(0xb03030,.8),0,.18,.52,kepala);                      // lidah topi
      lidah.scale.set(1.05,1,.8);lidah.rotation.x=.18;
      sph(.045,mat(0xffffff,.7),0,.40,.44,kepala).scale.set(1,1,.5); // lambang topi
    }else if(nama==='kolonial-voc'){
      // Pakaian kolonial Belanda VOC abad ke-17: jas/doublet gelap
      // cokelat-hitam berkancing emas, kerah ruff putih besar,
      // ikat pinggang kulit + gesper, selempang oranye (warna
      // Wangsa Oranye), celana breeches gelap, sepatu bot,
      // topi lebar hitam berbulu, pedang di pinggang kiri.
      badan.add(lathePakaian(PROFIL_PINGGUL,0x2b2118));          // pinggul breeches cokelat gelap
      kakiPakaian=celanaDuaKaki(0x2b2118,0x171008);               // breeches + lis bot
      badan.add(lathePakaian(PROFIL_ATAS,0x33261a));              // jas doublet gelap
      // ekor jas / rok jas melebar di bawah pinggang (siluet abad 17)
      badan.add(lathePakaian([[.001,.16],[.36,.16],[.475,.24],[.455,.36],[.42,.44],[.001,.46]],0x2b1f14));
      cincin(.445,.055,0x4a2f16,0,.36,0,badan);                    // ikat pinggang kulit
      kotak(.13,.09,.035,0xc9a227,0,.36,F+.02,badan);              // gesper emas
      kotak(.15,1.0,.05,0xd96c1e,.02,.58,F+.03,badan,-.62,0,.009); // selempang oranye depan
      kotak(.15,1.0,.05,0xd96c1e,-.02,.58,-F-.03,badan,.62,0,.009); // selempang melingkar punggung
      penghubung([.35,.92,.30],[.35,.24,-.30],.065,0xd96c1e,badan);
      penghubung([-.31,.24,.30],[-.31,.92,-.30],.065,0xd96c1e,badan);
      for(let i=0;i<4;i++)sph(.028,mat(0xc9a227,.35),-.13,.86-i*.15,F+.015,badan).scale.set(1,1,.5); // kancing emas
      kotak(.035,.5,.02,0x1c140c,.0,.62,F+.01,badan);              // garis tengah jas
      cincin(.405,.02,0x241a10,0,.80,0,badan);                     // seam bahu melingkar
      kotak(.30,.10,.03,0x241a10,0,.93,-F+.03,badan);              // kerah jas belakang
      lengan=lenganBaju(0x33261a,.085,.32,-.18);                   // lengan jas gelap
      // kerah ruff putih besar berlipit (ciri khas abad 17)
      for(let i=0;i<14;i++){
        const a=i/14*Math.PI*2;
        const lipit=sph(.115,mat(0xf7f2e4,.95),Math.cos(a)*.38,.94,Math.sin(a)*.32,badan);
        lipit.scale.set(1,.72,1);
      }
      cincin(.36,.09,0xf7f2e4,0,.94,0,badan,1,.85);               // dasar ruff
      // pedang di pinggang kiri: gagang emas + sarung miring
      const pedang=new THREE.Group();pedang.position.set(-.42,.36,.06);
      pedang.rotation.z=.55;pedang.rotation.x=.12;badan.add(pedang);
      const sarung=cap(.035,.52,mat(0x1c140c,.6),0,-.34,0,pedang); outline(sarung,.008);
      sph(.05,mat(0xc9a227,.35),0,-.62,0,pedang).scale.set(1,.7,1); // ujung sarung
      cap(.025,.16,mat(0x4a2f16,.7),0,.02,0,pedang);               // gagang
      const pelindung=mesh(new THREE.TorusGeometry(.075,.018,12,32),
        mat(0xc9a227,.35),0,-.06,0,pedang);                        // pelindung tangan
      pelindung.rotation.x=Math.PI/2;
      sph(.042,mat(0xc9a227,.35),0,.12,0,pedang);                  // pommel
      // topi lebar hitam berbulu (wide-brim hat abad 17)
      const brim=mesh(new THREE.CylinderGeometry(.68,.70,.045,64),
        mat(0x1a1510,.85),0,.34,0,kepala);
      brim.scale.set(1,1,.94);brim.rotation.z=.06;outline(brim,.012);
      const mahkota=mesh(new THREE.CylinderGeometry(.40,.46,.34,64),
        mat(0x211a12,.85),0,.50,0,kepala);
      mahkota.scale.set(1,1,.94);mahkota.rotation.z=.06;outline(mahkota,.013);
      cincin(.455,.04,0xd96c1e,0,.36,0,kepala,1,.94);              // pita topi oranye
      // bulu putih menjulang miring di sisi topi
      const bulu=new THREE.Group();bulu.position.set(.40,.52,-.05);
      bulu.rotation.z=-.55;bulu.rotation.x=-.18;kepala.add(bulu);
      for(let i=0;i<5;i++){
        const helai=sph(.20,mat(0xf7f2e4,.95),0,.18+i*.20,0,bulu);
        helai.scale.set(.42,1.15,.16);helai.rotation.z=-i*.10;
      }
      cap(.014,.85,mat(0xd9c9a8,.8),0,.42,0,bulu);                 // batang bulu
    }else if(nama==='kolonial-prancis'){
      // Pakaian kolonial Prancis abad ke-18: jas biru tua
      // berkancing emas, rompi putih, selempang putih, celana
      // breeches putih, topi tricorne hitam, pedang pinggang.
      badan.add(lathePakaian(PROFIL_PINGGUL,0xe8e2d2));
      kakiPakaian=celanaDuaKaki(0xe8e2d2,0x1a1a1a);
      badan.add(lathePakaian(PROFIL_ATAS,0x1e3a6e));
      badan.add(lathePakaian([[.001,.16],[.36,.16],[.475,.24],[.455,.36],[.42,.44],[.001,.46]],0x1a3260));
      kotak(.20,.62,.05,0xf5f0e2,0,.66,F+.015,badan);
      cincin(.445,.055,0x2a1c10,0,.36,0,badan);
      kotak(.13,.09,.035,0xc9a227,0,.36,F+.02,badan);
      kotak(.15,1.0,.05,0xf5f0e2,.02,.58,F+.04,badan,-.62,0,.009);
      kotak(.15,1.0,.05,0xf5f0e2,-.02,.58,-F-.04,badan,.62,0,.009);
      penghubung([.35,.92,.30],[.35,.24,-.30],.065,0xf5f0e2,badan);
      penghubung([-.31,.24,.30],[-.31,.92,-.30],.065,0xf5f0e2,badan);
      for(let i=0;i<4;i++){
        sph(.028,mat(0xc9a227,.35),-.17,.86-i*.15,F+.015,badan).scale.set(1,1,.5);
        sph(.028,mat(0xc9a227,.35),.17,.86-i*.15,F+.015,badan).scale.set(1,1,.5);
      }
      cincin(.405,.02,0x16294e,0,.80,0,badan);
      kotak(.34,.12,.03,0xa83226,0,.93,-F+.03,badan);
      lengan=lenganBaju(0x1e3a6e,.085,.32,-.18);
      cincin(.36,.07,0xf5f0e2,0,.94,0,badan,1,.85);
      const pedang=new THREE.Group();pedang.position.set(-.42,.36,.06);
      pedang.rotation.z=.55;pedang.rotation.x=.12;badan.add(pedang);
      const sarung=cap(.035,.52,mat(0x1c140c,.6),0,-.34,0,pedang); outline(sarung,.008);
      sph(.05,mat(0xc9a227,.35),0,-.62,0,pedang).scale.set(1,.7,1);
      cap(.025,.16,mat(0x4a2f16,.7),0,.02,0,pedang);
      const pelindung=mesh(new THREE.TorusGeometry(.075,.018,12,32),
        mat(0xc9a227,.35),0,-.06,0,pedang);
      pelindung.rotation.x=Math.PI/2;
      sph(.042,mat(0xc9a227,.35),0,.12,0,pedang);
      // topi tricorne hitam: brim lebar terangkat tiga sisi
      const brim=mesh(new THREE.CylinderGeometry(.66,.68,.05,3),
        mat(0x141210,.85),0,.36,0,kepala);
      brim.rotation.y=Math.PI;brim.scale.set(1,1,.92);outline(brim,.012);
      const mahkota=mesh(new THREE.CylinderGeometry(.38,.44,.30,48),
        mat(0x1c1916,.85),0,.50,0,kepala);
      mahkota.scale.set(1,1,.94);outline(mahkota,.013);
      cincin(.445,.035,0xc9a227,0,.38,0,kepala,1,.94);
      sph(.07,mat(0xa83226,.7),.34,.48,.30,kepala).scale.set(1,1,.5);
    }
    const grup={badan,kepala,lengan,kakiPakaian};
    pakaianGrup[nama]=grup;
    return grup;
  }
  for(const n of DAFTAR_PAKAIAN) if(n!=='polos') buatPakaian(n);
  let pakaianAktif='polos';
  const PAKAIAN_CELANA=['kemeja-kantor','kaos-santai','jaket-hoodie','seragam-sekolah','kolonial-voc','kolonial-prancis'];
  function setPakaian(nama){
    if(!DAFTAR_PAKAIAN.includes(nama))nama='polos';
    pakaianAktif=nama;
    if(PAKAIAN_CELANA.includes(nama)){ jubah.scale.y=.82; jubah.position.y=.55; }
    else { jubah.scale.y=1; jubah.position.y=.42; }
    for(const n in pakaianGrup){
      const tampil=(n===nama),g=pakaianGrup[n];
      g.badan.visible=tampil;g.kepala.visible=tampil;
      for(const l of g.lengan)l.visible=tampil;
      for(const l of (g.kakiPakaian||[]))l.visible=tampil;
    }
    return pakaianAktif;
  }
  setPakaian(opts.pakaian??'polos');

  function campurPose(a,b,v){const o={};for(const k in b)
    o[k]=Array.isArray(b[k])?b[k].map((bv,i)=>lerp(a[k][i],bv,v)):lerp(a[k],b[k],v);return o;}

  function update(t,state={}){
    const nama=POSE[state.pose]?state.pose:'diam';
    const dari=POSE[state.dariPose]?state.dariPose:nama;
    const P=campurPose(POSE[dari],POSE[nama],easeInOut(clamp01(state.campur??1)));
    const bicara=clamp01(state.bicara??0);
    const napas=Math.sin(t*2.0+seed), goyang=Math.sin(t*1.5+seed*2);
    const skala=state.skala??1, sq=state.squash??1;
    group.scale.set(skala/Math.sqrt(Math.max(.6,sq)),skala*sq,skala/Math.sqrt(Math.max(.6,sq)));
    const bobotDuduk=(nama==='duduk'?easeInOut(clamp01(state.campur??1)):0)+
      (dari==='duduk'&&nama!=='duduk'?1-easeInOut(clamp01(state.campur??1)):0);
    const redam=1-bobotDuduk*.92;   // duduk: kontak kursi/lantai stabil
    hips.position.y=1.02+P.hipsY+napas*.014*redam;
    spine.rotation.x=P.badanX+napas*.018*redam;
    spine.rotation.z=goyang*.022*redam;
    spine.scale.y=1+napas*.012;
    headG.rotation.z=Math.sin(t*.85+seed)*.045+goyang*.02;
    headG.rotation.x=Math.sin(t*2.4+seed)*.022+bicara*Math.sin(t*5.0)*.03;
    headG.rotation.y=Math.sin(t*.8+seed)*.05;
    headG.position.y=1.40+napas*.015*redam;

    let shL=[...P.shL],elL=[...P.elL],shR=[...P.shR],elR=[...P.elR];
    let hipL=[...P.hipL],hipR=[...P.hipR],lutL=P.lutL,lutR=P.lutR;
    // goyang idle + gestur bicara kecil (tongkat, jangan berlebihan)
    shL[1]+=goyang*.03; shR[1]-=goyang*.03;
    if(bicara>0){
      shR[1]+=Math.sin(t*4.4+seed)*.18*bicara; elR[1]+=Math.sin(t*4.4-.8+seed)*.16*bicara;
      shL[1]+=Math.sin(t*3.6+1.7+seed)*.15*bicara; elL[1]+=Math.sin(t*3.6+.9+seed)*.14*bicara;
    }
    if(nama==='melambai') elR[1]+=Math.sin(t*5.2)*.38;   // lambaian siku
    const bobotJalan=nama==='jalan'?1:0;
    if(bobotJalan){
      const fase=state.faseJalan??t*(state.cadence??2.0)*Math.PI;
      const ayun=state.ayun??.46;
      const bentuk=v=>Math.tanh(1.25*v)/Math.tanh(1.25);
      const sL=bentuk(Math.sin(fase)),sR=bentuk(Math.sin(fase+Math.PI));
      hipL[0]+=-sL*ayun; hipR[0]+=-sR*ayun;
      lutL+=Math.pow(Math.max(0,Math.cos(fase+.45)),1.3)*.9;
      lutR+=Math.pow(Math.max(0,Math.cos(fase+Math.PI+.45)),1.3)*.9;
      shL[0]+=sL*.45; shR[0]+=sR*.45;
      hips.position.y+=-.10*Math.sin(fase)**2+.015*Math.abs(Math.cos(fase));
      spine.rotation.z+=Math.sin(fase)*.05;
      spine.rotation.y=Math.sin(fase)*.09;
    } else spine.rotation.y=goyang*.025;

    armL.sh.rotation.set(shL[0],0,shL[1]); armL.el.rotation.set(elL[0],0,elL[1]);
    armR.sh.rotation.set(shR[0],0,shR[1]); armR.el.rotation.set(elR[0],0,elR[1]);
    legL.hip.rotation.set(hipL[0],0,hipL[1]); legL.lut.rotation.x=lutL;
    legR.hip.rotation.set(hipR[0],0,hipR[1]); legR.lut.rotation.x=lutR;

    if(state.pakaian&&state.pakaian!==pakaianAktif)setPakaian(state.pakaian);
    if(state.ekspresi&&state.ekspresi!==aktif)setEkspresi(state.ekspresi);
    expr[aktif].mata.scale.y=1-kedipDi(t,seed)*.85;
    return group;
  }
  return {group,hips,spine,headG,armL,armR,legL,legR,expr,setEkspresi,update,
          setPakaian,pakaianGrup,
          get ekspresi(){return aktif;},
          get pakaian(){return pakaianAktif;}};
}
export const buatTokohSetau = buatTokoh;
