/* Dinding badge: tiap badge memuat judul pengalaman dari CV. Saat dibuka, badge maju dan kertas turun dari belakangnya. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, V3 = T.Vector3, D = R.DINDING.S;
  const LB = 2.2, TB = 1.42; /* lebar dan tinggi badge */

  /* lima bentuk plat, supaya deretan badge tidak seragam */
  function bentuk(k, m = 0) {
    const w = LB / 2 - m, h = TB / 2 - m, s = new T.Shape(), c = .22 - m * .41;
    const T_ = [
      () => { s.moveTo(-w + c, -h); s.lineTo(w, -h); s.lineTo(w, h - c); s.lineTo(w - c, h); s.lineTo(-w, h); s.lineTo(-w, -h + c); },
      () => { s.moveTo(-w + c * .7, -h); s.lineTo(w - c * .7, -h); s.lineTo(w, -h + c * .7); s.lineTo(w, h - c * .7); s.lineTo(w - c * .7, h); s.lineTo(-w + c * .7, h); s.lineTo(-w, h - c * .7); s.lineTo(-w, -h + c * .7); },
      () => { const r = .16 - m * .5; s.moveTo(-w + r, -h); s.lineTo(w - r, -h); s.quadraticCurveTo(w, -h, w, -h + r); s.lineTo(w, h - r); s.quadraticCurveTo(w, h, w - r, h); s.lineTo(-w + r, h); s.quadraticCurveTo(-w, h, -w, h - r); s.lineTo(-w, -h + r); s.quadraticCurveTo(-w, -h, -w + r, -h); },
      () => { const v = .15; s.moveTo(-w, -h + v); s.lineTo(-w + c * 1.4, -h); s.lineTo(w - c * 1.4, -h); s.lineTo(w, -h + v); s.lineTo(w, h); s.lineTo(-w, h); },
      () => { const n = .10; s.moveTo(-w, -h); s.lineTo(w, -h); s.lineTo(w, -n); s.lineTo(w - n, 0); s.lineTo(w, n); s.lineTo(w, h); s.lineTo(-w, h); s.lineTo(-w, n); s.lineTo(-w + n, 0); s.lineTo(-w, -n); },
    ];
    T_[k](); s.closePath(); return s;
  }
  /* tiga gaya enamel, semuanya hitam dan biru neon */
  const GAYA = [
    { a: '#04142f', b: '#0b3f8f', teks: '#ffffff', kecil: '#9fd2ff', garis: '#39b2ff' },
    { a: '#02060e', b: '#071329', teks: '#5cc4ff', kecil: '#d6ebff', garis: '#1f7fe0' },
    { a: '#0a5cc0', b: '#1489e8', teks: '#ffffff', kecil: '#e6f4ff', garis: '#c4e6ff' },
  ];

  function lukisBadge(besar, kecil, gaya, k) {
    const px = R.hemat ? 230 : R.hp ? 270 : 320, c = R.kanvas(LB * px, TB * px), g = c.getContext('2d'), G = GAYA[gaya], W = c.width, H = c.height;
    const gr = g.createLinearGradient(0, 0, W * .5, H); gr.addColorStop(0, G.b); gr.addColorStop(1, G.a); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.globalAlpha = .10; g.strokeStyle = G.garis; g.lineWidth = 2;
    if (k % 3 === 0) for (let i = -10; i < 30; i++) { g.beginPath(); g.moveTo(i * W / 16, H); g.lineTo(i * W / 16 + H * .6, 0); g.stroke(); }
    else if (k % 3 === 1) for (let i = 1; i < 9; i++) { g.beginPath(); g.arc(W * .96, H * 1.02, i * W * .09, 0, 7); g.stroke(); }
    else for (let i = 0; i < 26; i++) for (let j = 0; j < 17; j++) { g.beginPath(); g.arc(i * W / 25, j * H / 16, 2.2, 0, 7); g.stroke(); }
    g.globalAlpha = 1; g.textAlign = 'center'; g.textBaseline = 'alphabetic';
    /* baris besar dibuat sebesar mungkin, lalu baris kecil mengisi sisanya */
    const lebar = W * .82, muat = (t, awal, tebal, maksBaris) => { let s = awal; for (; s > 10; s -= 1) { g.font = `${tebal} ${s}px "Chakra Petch", sans-serif`; const b = R.pecah(g, t, lebar); if (b.length <= maksBaris && b.every((x) => g.measureText(x).width <= lebar)) return [s, b]; } return [s, R.pecah(g, t, lebar)]; };
    let [s1, b1] = muat(besar.toUpperCase(), H * (besar.length < 12 ? .30 : .215), 700, besar.length > 24 ? 3 : 2), [s2, b2] = muat(kecil, H * .108, 700, kecil.length > 46 ? 3 : 2);
    const isi = b1.length * s1 * .98 + H * .075 + b2.length * s2 * 1.16, k2 = Math.min(1, H * .76 / isi); s1 *= k2; s2 *= Math.max(k2, .84);
    const t1 = s1 * .98, t2 = s2 * 1.16, jeda = H * .075, total = b1.length * t1 + jeda + b2.length * t2; let y = (H - total) / 2 + s1 * .80;
    g.fillStyle = G.teks; g.font = `700 ${s1}px "Chakra Petch", sans-serif`; for (const b of b1) { g.fillText(b, W / 2, y); y += t1; }
    y += jeda - s1 * .80 + s1 * .02; g.fillStyle = G.garis; g.fillRect(W / 2 - W * .09, y - H * .012, W * .18, H * .014); y += s2 * 1.02;
    g.fillStyle = G.kecil; g.font = `700 ${s2}px "Chakra Petch", sans-serif`; for (const b of b2) { g.fillText(b, W / 2, y); y += t2; }
    return c;
  }

  /* kertas: ukurannya mengikuti panjang isi */
  const LK = 2.02;
  function lukisKertas(judul, tempat, butir) {
    const px = R.hemat ? 300 : 420, W = LK * px, u = (m) => m * px, uji = R.kanvas(8, 8).getContext('2d');
    const F = { j: `700 ${u(.120)}px "Chakra Petch", sans-serif`, t: `600 ${u(.078)}px Archivo, sans-serif`, b: `500 ${u(.088)}px Archivo, sans-serif` };
    uji.font = F.j; const bj = R.pecah(uji, judul, W - u(.36)); uji.font = F.t; const bt = R.pecah(uji, tempat, W - u(.36)); uji.font = F.b; const bb = butir.map((x) => R.pecah(uji, x, W - u(.50)));
    const tinggi = .62 + bj.length * .145 + bt.length * .11 + bb.reduce((a, b) => a + b.length * .121 + .062, 0) + .20;
    const c = R.kanvas(W, u(tinggi)), g = c.getContext('2d'), H = c.height;
    g.fillStyle = '#dbe6f2'; g.fillRect(0, 0, W, H);
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(${R.acak(i) > .5 ? '255,255,255' : '90,120,160'},${.05 + .05 * R.acak(i + 1)})`; g.fillRect(R.acak(i + 2) * W, R.acak(i + 3) * H, 1 + R.acak(i + 4) * 26, 1); }
    g.fillStyle = '#0a5fd0'; g.fillRect(u(.18), u(.36), u(.30), u(.022)); /* bagian atas tersembunyi di balik badge */
    let y = .36 + .19; g.fillStyle = '#04112a'; g.font = F.j; for (const b of bj) { g.fillText(b, u(.18), u(y)); y += .145; }
    y -= .025; g.fillStyle = '#1b4f97'; g.font = F.t; for (const b of bt) { g.fillText(b, u(.18), u(y)); y += .11; }
    y += .075; g.font = F.b; for (const b of bb) { g.fillStyle = '#0a6fe0'; g.fillRect(u(.18), u(y - .058), u(.045), u(.045)); g.fillStyle = '#0d1c36'; for (const r of b) { g.fillText(r, u(.31), u(y)); y += .121; } y += .062; }
    return { c, tinggi };
  }
  const bahanKertas = () => new T.ShaderMaterial({
    side: T.DoubleSide, uniforms: { ...R.U, uGbr: { value: null }, uBuka: { value: 0 }, uTinggi: { value: 2 } },
    vertexShader: /* glsl */`
      uniform float uBuka, uTinggi, uWaktu; varying vec2 vUv; varying vec3 vW, vN; varying float vGulung;
      void main() { vUv = uv; vec3 p = position; float d = (1. - uv.y) * uTinggi, batas = uBuka * (uTinggi + .35), r = .085; vec3 n = vec3(0., 0., 1.); vGulung = 0.;
        if (d < batas) { p.y = -d; p.z = .012 * sin(d * 3.1 + uWaktu * .8) * d * .5; }
        else { float a = (d - batas) / r, q = r * (1. - .035 * a / 6.283); p.y = -batas - q * sin(a); p.z = q * (1. - cos(a)); n = vec3(0., -sin(a), cos(a)); vGulung = 1.; }
        vec4 w = modelMatrix * vec4(p, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * n); gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */`
      uniform sampler2D uGbr; uniform vec3 uSorot; uniform float uBuka; varying vec2 vUv; varying vec3 vW, vN; varying float vGulung;
      void main() { vec3 n = normalize(vN); vec3 v = normalize(cameraPosition - vW); bool belakang = dot(n, v) < 0.; if (belakang) n = -n;
        vec3 c = pow(texture(uGbr, vUv).rgb, vec3(2.2)); if (belakang) c = vec3(.50, .60, .72);
        float at = .62 + .38 * max(dot(n, normalize(vec3(0., .6, -1.))), 0.); float bay = smoothstep(.0, .22, (1. - vUv.y)); 
        gl_FragColor = vec4(c * vec3(.88, .95, 1.03) * at * (.45 + .55 * bay) * (1. - .25 * vGulung), 1.); }`,
  });

  R.buatExperience = (adegan) => {
    const isi = [...document.querySelectorAll('#experience .butir')], susun = [];
    [[9, 6.05], [9, 4.35], [8, 2.65]].forEach(([n, y]) => { for (let i = 0; i < n; i++) susun.push([(i - (n - 1) / 2) * 2.46, y]); });
    const geo = [0, 1, 2, 3, 4].map((k) => {
      const plat = new T.ExtrudeGeometry(bentuk(k), { depth: .05, bevelEnabled: true, bevelThickness: .022, bevelSize: .022, bevelSegments: 2 });
      const muka = new T.ShapeGeometry(bentuk(k, .055)), p = muka.attributes.position, uv = muka.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) / LB + .5, p.getY(i) / TB + .5);
      return { plat, muka };
    });
    const besi = R.bahanBenda({ warna: [.10, .115, .15], kilap: [.50, .58, .70, .26], atas: .85 }), biru = R.bahanBenda({ warna: [.02, .10, .28], kilap: [.12, .38, .85, .22], atas: .9 });
    const kait = new T.CylinderGeometry(.014, .014, .16, 6);
    const kertas = new T.Mesh(new T.PlaneGeometry(LK, 1, 1, 90), bahanKertas()); kertas.frustumCulled = false; kertas.visible = false; adegan.add(kertas);
    let terbuka = null;
    const semua = isi.slice(0, susun.length).map((a, i) => {
      const [s, y] = susun[i], [besar, kecil] = [...a.querySelectorAll('h3 span')].map((x) => x.textContent.trim()), k = [0, 2, 1, 3, 4, 1, 0, 4, 2][i % 9], gy = [0, 1, 0, 2, 1, 0, 1][i % 7];
      const poros = new T.Group(), rumah = D.titik(s, y + TB / 2, .15); poros.position.copy(rumah); poros.rotation.y = D.putar; adegan.add(poros);
      const g = new T.Group(); g.position.y = -TB / 2; poros.add(g);
      g.add(new T.Mesh(geo[k].plat, i % 4 === 1 ? biru : besi));
      const tex = R.teksturKanvas(lukisBadge(besar, kecil, gy, i)), muka = new T.Mesh(geo[k].muka, R.bahanBenda({ gambar: tex, gambarPijar: gy === 1 ? .55 : .42, warna: [1, 1, 1], kilap: [.05, .055, .07, .16], atas: 1.05 })); muka.position.z = .0735; g.add(muka);
      for (const e of [-1, 1]) { const q = new T.Mesh(kait, besi); q.position.set(e * .62, .06, -.02); poros.add(q); }
      const B = { i, a, poros, redup: 1, g, muka, rumah, ayun: 0, v: 0, maju: 0, tuju: 0, disorot: 0, terang: 0, judul: `${besar} – ${kecil}`, tinggi: 2 };
      /* posisi saat dibuka: badge maju dari dinding dan naik, kertas menggantung di bawahnya */
      const pos = new V3();
      B.hitungPos = () => { const penuh = TB + B.tinggi - .30, tengah = 4.15; const atas = Math.max(tengah + penuh / 2, penuh + .35); B.posBuka = D.titik(s, atas, 2.4); B.pusat = D.titik(s, atas - penuh / 2, 2.4); B.penuh = penuh; };
      R.tambahSasaran({
        ke: 'experience', no: i, nama: B.judul, grup: g, kotak: [LB, TB, .3], panel: '#exp-' + i, kertas: true, putar: true, batasPutar: .32,
        sorot: (v) => { B.disorot = v ? 1 : 0; if (v) B.v += (i % 2 ? 1 : -1) * .55; },
        fokus: {
          fov: 34, isi: .95, badge: B, get panel() { return R.kertasDiPanel; },
          masuk: () => {
            const { c, tinggi } = lukisKertas(B.judul, a.querySelector('.sub').textContent, [...a.querySelectorAll('li')].map((x) => x.textContent)); B.tinggi = tinggi; B.hitungPos();
            const m = kertas.material.uniforms; m.uGbr.value && m.uGbr.value.dispose(); m.uGbr.value = R.teksturKanvas(c); m.uTinggi.value = tinggi; m.uBuka.value = 0; kertas.scale.set(1, 1, 1); kertas.visible = true; terbuka = B; B.tuju = 1; B.buka = 0; B.tunda = .55;
            B.v += .5; R.suara && R.suara.main('logam', .4);
          },
          keluar: () => { B.tuju = 0; },
          pose: () => ({ titik: B.pusat || pos, arah: new V3(0, 0, -1), lebar: LB + .1, tinggi: B.penuh || 3, miring: 0 }),
        },
      });
      B.perbarui = (dt, t, dorong) => {
        B.maju = R.kejar(B.maju, B.tuju, B.tuju ? 3.4 : 4.2, dt); B.terang = R.kejar(B.terang, B.disorot, 8, dt);
        const e = B.maju * B.maju * (3 - 2 * B.maju);
        if (B.posBuka && B.maju > .001) poros.position.lerpVectors(rumah, B.posBuka, e); else poros.position.copy(rumah);
        poros.position.z -= B.terang * .10 * (1 - e);
        B.v += (-46 * B.ayun - 2.2 * B.v + (dorong * Math.sin(t * 6.5 + i) * .35)) * dt; B.ayun += B.v * dt; g.rotation.z = 0; poros.rotation.z = R.jepit(B.ayun, -.2, .2) * (1 - e * .7);
        poros.rotation.x = Math.sin(e * Math.PI) * .16; /* badge lain meredup selama satu badge dibaca */
        B.redup = R.kejar(B.redup, terbuka && terbuka !== B && terbuka.tuju ? .34 : 1, 4, dt); muka.material.uniforms.uTerang.value = (1 + B.terang * .55) * B.redup;
      };
      return B;
    });
    let suaraKertas = false;
    return {
      perbarui: (dt, t, dorong) => {
        semua.forEach((b) => b.perbarui(dt, t, dorong));
        if (terbuka) {
          const b = terbuka, m = kertas.material.uniforms; b.tunda -= dt;
          if (b.tuju && b.tunda < 0) { if (!suaraKertas) { suaraKertas = true; R.suara && R.suara.main('kertas', .7); } b.buka = Math.min(1, (b.buka || 0) + dt * .95); } else if (!b.tuju) { suaraKertas = false; b.buka = Math.max(0, (b.buka || 0) - dt * 2.6); }
          const e = 1 - (1 - b.buka) ** 3; m.uBuka.value = e;
          kertas.position.copy(b.poros.position); kertas.rotation.set(0, D.putar, b.poros.rotation.z * .6); kertas.position.y -= TB - .30; kertas.position.z += .035;
          kertas.visible = b.buka > .001 || b.maju > .5;
          if (!b.tuju && b.buka <= 0 && b.maju < .02) { terbuka = null; kertas.visible = false; }
        }
      },
      tutupSemua: () => semua.forEach((b) => { b.tuju = 0; }), semua, kertas,
    };
  };
})();
