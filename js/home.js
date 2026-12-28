/* Dinding pertama: panel perkenalan dan bingkai foto yang fotonya bisa digeser. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, U = R.U, D = R.DINDING.N;

  /* s, y tengah, lebar, tinggi (sama dengan susunan.py): satu bingkai besar, dua di bawahnya, lalu sembilan dalam tiga baris */
  const BINGKAI = [[-6.125, 5.275, 2.35, 3.45], [-6.75, 2.575, 1.1, 1.65], [-5.5, 2.575, 1.1, 1.65]];
  for (const y of [6.175, 4.375, 2.575]) for (const s of [-4.175, -2.775, -1.375]) BINGKAI.push([s, y, 1.25, 1.65]);
  const JEDA = 3.4; /* detik antara dua foto yang bergeser sendiri */

  R.buatHome = async (adegan, maju) => {
    const gambar = {}, alt = {}, FOKUS = {}, URUT = [], lebar = R.hemat || Math.min(screen.width, screen.height) < 600 ? 480 : 640;
    /* titik wajah di tiap foto (data-wajah) menjaga potongannya selalu pas */
    document.querySelectorAll('#home [data-foto]').forEach((i) => { const n = i.dataset.foto; URUT.push(n); alt[n] = i.alt; FOKUS[n] = i.dataset.wajah.split(',').map(Number); });
    const muat = (n) => R.gambar(`foto/${n}.webp`).then((g) => { const t = R.tekstur(g, false, lebar); t.anisotropy = Math.min(4, R.aniso); gambar[n] = t; });
    const antre = URUT.slice(BINGKAI.length, BINGKAI.length + 2); /* foto yang belum terpajang; sisanya menyusul setelah ruangan siap */
    await Promise.all(URUT.slice(0, BINGKAI.length + 2).map((n) => muat(n).then(maju)));

    /* ---------- panel perkenalan ---------- */
    const PW = 4.6, PH = 3.35, px = R.hemat ? 260 : 360, c = R.kanvas(PW * px, PH * px), g = c.getContext('2d');
    const ambil = (q) => document.querySelector('#home ' + q).textContent.trim();
    const tulis = (t, x, y, ukur, tebal, warna, huruf = 'Archivo') => { g.font = `${tebal} ${ukur * px}px "${huruf}", sans-serif`; g.fillStyle = warna; g.fillText(t, x * px, y * px); return g.measureText(t).width / px; };
    g.textBaseline = 'alphabetic';
    tulis(ambil('.panggilan'), .24, .47, .27, 700, '#fff', 'Chakra Petch');
    g.font = `450 ${.158 * px}px Archivo, sans-serif`;
    let y = .80; for (const b of R.pecah(g, ambil('.ringkas'), (PW - .48) * px)) { tulis(b, .24, y, .158, 450, '#d3e6ff'); y += .222; }
    /* sifat sebagai deretan label bergaris */
    let x = .24; y += .13;
    for (const li of document.querySelectorAll('#home .sifat li')) {
      const t = li.textContent; g.font = `600 ${.128 * px}px "Chakra Petch", sans-serif`; const w = g.measureText(t).width / px + .22;
      if (x + w > PW - .2) { x = .24; y += .31; }
      g.strokeStyle = '#2f9dff'; g.lineWidth = .010 * px; g.strokeRect(x * px, (y - .13) * px, w * px, .23 * px); tulis(t, x + .11, y + .032, .128, 600, '#bfe2ff', 'Chakra Petch'); x += w + .1;
    }
    g.strokeStyle = '#123a70'; g.lineWidth = .008 * px; g.beginPath(); g.moveTo(.24 * px, (PH - .47) * px); g.lineTo((PW - .24) * px, (PH - .47) * px); g.stroke();
    const itb = document.querySelector('#home .umum div'); tulis(itb.querySelector('dt').textContent, .24, PH - .20, .14, 600, '#fff'); 
    const dd = itb.querySelector('dd').textContent; g.font = `450 ${.14 * px}px Archivo, sans-serif`; tulis(dd, PW - .24 - g.measureText(dd).width / px, PH - .20, .14, 450, '#9cc6f5');
    const panel = new T.Group(); panel.position.copy(D.titik(-10.13, 3.18, .13)); adegan.add(panel);
    const papan = new T.Mesh(new T.BoxGeometry(PW + .06, PH + .06, .06), R.bahanBenda({ warna: [.006, .010, .020], kilap: [.012, .014, .020, .22], atas: .12 })); panel.add(papan);
    const isi = new T.Mesh(new T.PlaneGeometry(PW, PH), R.bahanTeks(R.teksturKanvas(c), [.92, 1.0, 1.1], 1.0)); isi.position.z = .036; isi.renderOrder = 3; panel.add(isi);
    const garis = new T.MeshBasicMaterial({ color: new T.Color(.25, 1.5, 4.2) });
    for (const [w, h, a, b] of [[PW + .1, .014, 0, PH / 2 + .045], [PW + .1, .014, 0, -PH / 2 - .045], [.014, PH + .1, PW / 2 + .045, 0], [.014, PH + .1, -PW / 2 - .045, 0]]) { const m = new T.Mesh(new T.BoxGeometry(w, h, .014), garis); m.position.set(a, b, .03); panel.add(m); }
    R.tambahSasaran({ ke: 'home', nama: 'About me', grup: panel, kotak: [PW, PH, .3], fokus: { fov: 34, isi: .97, pose: () => ({ titik: panel.position, arah: new T.Vector3(0, 0, 1), lebar: PW + .1, tinggi: PH + .1 }) } });

    /* ---------- bingkai foto ---------- */
    const besi = R.bahanBenda({ warna: [.050, .058, .074], kilap: [.34, .38, .45, .28], atas: .9 }), pinggir = new T.MeshBasicMaterial({ color: new T.Color(.16, .85, 2.3) });
    const kotak = (w, h, B) => { const s = new B(), x = w / 2, y = h / 2; if (B === T.Path) { s.moveTo(-x, -y); s.lineTo(-x, y); s.lineTo(x, y); s.lineTo(x, -y); } else { s.moveTo(-x, -y); s.lineTo(x, -y); s.lineTo(x, y); s.lineTo(-x, y); } s.closePath(); return s; };
    const cincin = (w, h, t, tebal) => { const s = kotak(w, h, T.Shape); s.holes.push(kotak(w - t * 2, h - t * 2, T.Path)); return new T.ExtrudeGeometry(s, { depth: tebal, bevelEnabled: false }); };
    const semua = BINGKAI.map(([s, yy, w, h], i) => {
      const poros = new T.Group(); poros.position.copy(D.titik(s, yy, .075)); adegan.add(poros);
      const t = .045, fw = w - t * 2, fh = h - t * 2;
      poros.add(new T.Mesh(cincin(w, h, t, .07), besi)); const cahaya = new T.Mesh(cincin(w + .024, h + .024, .012, .012), pinggir); cahaya.position.z = .004; poros.add(cahaya);
      const bahan = new T.ShaderMaterial({
        uniforms: { ...U, uA: { value: null }, uB: { value: null }, uKA: { value: new T.Vector4() }, uKB: { value: new T.Vector4() }, uGeser: { value: 0 }, uPenuh: { value: 0 } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: /* glsl */`
          uniform sampler2D uA, uB; uniform vec4 uKA, uKB; uniform float uGeser, uPenuh, uRumah; varying vec2 vUv;
          vec3 foto(sampler2D s, vec4 k, vec2 u) { return texture(s, k.xy + u * k.zw).rgb; }
          void main() {
            float g = uGeser, x = vUv.x - g; vec3 c;
            if (x < 0.) c = foto(uB, uKB, vec2(x + 1., vUv.y)); else if (x > 1.) c = foto(uB, uKB, vec2(x - 1., vUv.y)); else c = foto(uA, uKA, vec2(x, vUv.y));
            float tepi = min(abs(x), abs(x - 1.)), celah = abs(g) > .001 ? smoothstep(.004, .010, tepi) : 1.;
            c = pow(c, vec3(2.2)); float l = dot(c, vec3(.25, .6, .15)); c = mix(vec3(l) * vec3(.88, .98, 1.12), c, .90 + .10 * uPenuh);
            c *= mix(.62 + .22 * vUv.y, .98, uPenuh) * celah * (.15 + .85 * uRumah);
            gl_FragColor = vec4(c, 1.);
          }`,
      });
      const foto = new T.Mesh(new T.PlaneGeometry(fw + .01, fh + .01), bahan); foto.position.z = .038; poros.add(foto);
      const potong = (n, k) => { /* potongan foto yang menutup bingkai, berpusat di wajah */
        const Af = fw / fh, Ap = .75, [fx, fy] = FOKUS[n]; let sw = 1, sh = 1; if (Af > Ap) sh = Ap / Af; else sw = Af / Ap;
        k.set(R.jepit(fx - sw / 2, 0, 1 - sw), R.jepit(1 - fy - sh / 2, 0, 1 - sh), sw, sh);
      };
      const F = {
        poros, foto, bahan, kini: URUT[i], nanti: null, geser: 0, vg: 0, dipegang: false, arah: 0, penuh: 0, tuju: 0,
        pasang() { bahan.uniforms.uA.value = gambar[F.kini]; potong(F.kini, bahan.uniforms.uKA.value); },
        /* foto berikutnya diambil dari antrean, dan dikembalikan bila geserannya batal */
        siap(arah) { if (F.nanti && F.arah === arah) return true; F.batal(); if (!antre.length) return false; F.arah = arah; F.nanti = arah < 0 ? antre.shift() : antre.pop(); bahan.uniforms.uB.value = gambar[F.nanti]; potong(F.nanti, bahan.uniforms.uKB.value); return true; },
        batal() { if (!F.nanti) return; if (F.arah < 0) antre.unshift(F.nanti); else antre.push(F.nanti); F.nanti = null; F.arah = 0; },
        tarik(dx) { if (F.tuju) F.selesai(); F.dipegang = true; const g = R.jepit(F.geser + dx, -1, 1); F.vg = dx * 60; F.geser = g && F.siap(Math.sign(g)) ? g : 0; },
        lepas() { F.dipegang = false; F.tuju = F.nanti && (Math.abs(F.geser) > .28 || Math.abs(F.vg) > 1.4) ? F.arah : 0; if (F.tuju && R.suara) R.suara.main('geser', .4); },
        ganti(arah, diam) { if (F.tuju) F.selesai(); if (!F.siap(arah)) return; F.geser = arah * .02; F.tuju = arah; if (!diam && R.suara) R.suara.main('geser', .4); },
        selesai() { if (F.arah < 0) antre.push(F.kini); else antre.unshift(F.kini); F.kini = F.nanti; F.nanti = null; F.geser = F.tuju = F.arah = 0; F.pasang(); if (F.penuh > .5 && R.kabari) R.kabari(alt[F.kini]); },
        perbarui(dt) {
          if (!F.dipegang && (F.geser || F.tuju)) { F.geser += (F.tuju - F.geser) * (1 - Math.exp(-7 * dt)); if (Math.abs(F.tuju - F.geser) < .006) { if (F.tuju) F.selesai(); else { F.geser = 0; F.batal(); } } }
          bahan.uniforms.uGeser.value = F.geser;
          const f = R.kamera.fokus && R.kamera.fokus.bingkai === F; F.penuh = R.kejar(F.penuh, f ? 1 : F.disorot ? .6 : 0, 6, dt); bahan.uniforms.uPenuh.value = F.penuh; poros.position.z = -8 + .075 + F.penuh * .08;
        },
      };
      F.pasang();
      const pusat = () => new T.Vector3(0, 0, .05).add(poros.position);
      R.tambahSasaran({ ke: 'home', nama: 'Photo', bingkai: F, grup: poros, kotak: [w, h, .22], geserFoto: true, fokus: { fov: 34, isi: .88, bingkai: F, pose: () => ({ titik: pusat(), arah: new T.Vector3(0, 0, 1), lebar: w, tinggi: h }) }, sorot: (v) => { F.disorot = v; }, keterangan: () => alt[F.kini] });
      return F;
    });
    /* satu foto bergeser sendiri setiap beberapa detik, bergiliran dan tidak berurutan */
    let jam = 0, giliran = 0; const acakan = [0, 7, 4, 11, 1, 5, 9, 2, 6, 3, 10, 8];
    return {
      bingkai: semua, antre,
      async susul() { for (const n of URUT.slice(BINGKAI.length + 2)) { try { await muat(n); antre.push(n); } catch (e) { /* satu foto gagal tidak menghentikan yang lain */ } } },
      perbarui(dt, aktif) {
        semua.forEach((f) => f.perbarui(dt)); if (!aktif) { jam = 0; return; } jam += dt; if (jam < JEDA) return; jam = 0;
        const f = semua[acakan[giliran++ % acakan.length]]; if (!f.dipegang && !f.tuju && !f.disorot) f.ganti(-1, true);
      },
    };
  };
})();
