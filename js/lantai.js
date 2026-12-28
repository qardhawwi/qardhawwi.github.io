/* Bagian akhir: logo kontak menyala di lantai, dilihat dari atas. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, V3 = T.Vector3;

  R.buatLantai = (adegan) => {
    const wadah = document.getElementById('kontak3d'), grup = new T.Group(); grup.position.y = .014; adegan.add(grup);
    const datar = (m) => { m.rotation.x = -Math.PI / 2; grup.add(m); return m; };
    const judul = datar(R.label('CONTACT', 1.15, { tebal: 700, jarak: '14px', warna: [.30, .75, 1.35], kuat: 1.5 })); judul.renderOrder = 2;
    const cincin = (() => { const c = R.kanvas(512, 512), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.translate(256, 256);
      g.strokeStyle = '#fff'; g.lineWidth = 7; g.beginPath(); g.arc(0, 0, 216, 0, 7); g.stroke(); g.lineWidth = 2; g.globalAlpha = .55; g.beginPath(); g.arc(0, 0, 238, 0, 7); g.stroke(); g.globalAlpha = .8; g.lineWidth = 5;
      for (let i = 0; i < 4; i++) { g.beginPath(); g.arc(0, 0, 250, i * Math.PI / 2 + .25, i * Math.PI / 2 + .75); g.stroke(); } return R.teksturKanvas(c); })();
    const semua = [...document.querySelectorAll('#contact .kontak a')].map((a, i) => {
      const c = R.kanvas(512, 512), g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, 512, 512); g.fillStyle = '#fff'; g.translate(16, 16); g.scale(20, 20); g.fill(new Path2D(a.querySelector('path').getAttribute('d')));
      const logo = datar(new T.Mesh(new T.PlaneGeometry(1, 1), R.bahanTeks(R.teksturKanvas(c), [.42, .86, 1.35], 1.7))), ling = datar(new T.Mesh(new T.PlaneGeometry(1, 1), R.bahanTeks(cincin, [.12, .56, 1.6], 1.8)));
      const nama = datar(R.label(a.dataset.nama, .56, { tebal: 700, warna: [.72, .92, 1.15], kuat: 1.25 })), akun = datar(R.label(a.dataset.akun, .40, { warna: [.32, .66, 1.05], kuat: 1.25 })); [logo, ling, nama, akun].forEach((m) => { m.renderOrder = 2; });
      /* tautan asli di atas gambar 3D supaya bisa ditekan, dibuka di tab baru, atau disalin */
      const t = document.createElement('a'); t.href = a.href; t.target = a.target; t.rel = 'noopener'; t.tabIndex = -1; t.setAttribute('aria-hidden', 'true'); wadah.appendChild(t);
      const L = { a, t, logo, ling, nama, akun, pusat: new V3(), r: 1.7, sorot: 0, tuju: 0 };
      for (const e of [a, t]) { e.addEventListener('pointerenter', () => { L.tuju = 1; }); e.addEventListener('pointerleave', () => { L.tuju = 0; }); e.addEventListener('focus', () => { L.tuju = 1; }); e.addEventListener('blur', () => { L.tuju = 0; }); }
      return L;
    });
    let tegak = null;
    const susun = (tg) => {
      tegak = tg; grup.rotation.y = tg ? -Math.PI / 2 : 0;
      const taruh = (m, u, v) => m.position.set(u, 0, -v);
      if (tg) {
        judul.scale.setScalar(1.05); taruh(judul, 0, 7.4);
        semua.forEach((L, i) => { const v = 3.7 - i * 4.0, u = -2.75; L.r = 1.55; L.ling.scale.setScalar(L.r * 2.36); L.logo.scale.setScalar(L.r * 1.12); taruh(L.ling, u, v); taruh(L.logo, u, v); L.nama.scale.setScalar(1.12); L.akun.scale.setScalar(1.06); taruh(L.nama, -.75 + L.nama.userData.lebar * .56, v + .36); taruh(L.akun, -.75 + L.akun.userData.lebar * .53, v - .40); L.kotak = [u - 1.7, 5.2, v - 1.7, v + 1.7]; });
      } else {
        judul.scale.setScalar(1.15); taruh(judul, 0, 3.35);
        semua.forEach((L, i) => { const u = (i - 1) * 6.2, v = .0; L.r = 1.72; L.ling.scale.setScalar(L.r * 2.36); L.logo.scale.setScalar(L.r * 1.12); taruh(L.ling, u, v); taruh(L.logo, u, v); L.nama.scale.setScalar(1.1); L.akun.scale.setScalar(1.08); taruh(L.nama, u, -2.45); taruh(L.akun, u, -3.16); L.kotak = [u - 2.9, u + 2.9, -3.7, 2.2]; });
      }
      grup.updateMatrixWorld(true);
    };
    const q = new V3(); let nyala = 0;
    return {
      perbarui(dt, t, K, aktif) {
        if (tegak !== K.tegak()) susun(K.tegak());
        nyala = R.kejar(nyala, aktif ? 1 : 0, aktif ? 1.6 : 5, dt); grup.visible = nyala > .01;
        /* garis bagian dalam lapangan mengalah supaya logo dan nama mudah dibaca */
        R.U.uGaris.value.set(R.campur(.55, .10, nyala), R.campur(.55, tegak ? .12 : 1.1, nyala));
        judul.material.uniforms.uKuat.value = 1.5 * nyala;
        semua.forEach((L, i) => {
          L.sorot = R.kejar(L.sorot, L.tuju, 9, dt); const n = R.halus(i * .16, i * .16 + .6, nyala) * (1 + L.sorot * .7);
          L.logo.material.uniforms.uKuat.value = 1.7 * n; L.ling.material.uniforms.uKuat.value = (1.6 + .25 * Math.sin(t * 1.6 + i)) * n; L.nama.material.uniforms.uKuat.value = 1.25 * n; L.akun.material.uniforms.uKuat.value = 1.25 * n; L.ling.rotation.z = t * .12 * (i % 2 ? 1 : -1);
        });
        const tampil = aktif && !K.pindah; if (wadah.hidden === tampil) wadah.hidden = !tampil;
        if (tampil) semua.forEach((L) => {
          let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; const [a, b, c, d] = L.kotak;
          for (const u of [a, b]) for (const v of [c, d]) { q.set(u, 0, -v).applyMatrix4(grup.matrixWorld).project(K.kam); const X = (q.x * .5 + .5) * K.W, Y = (.5 - q.y * .5) * K.H; x0 = Math.min(x0, X); x1 = Math.max(x1, X); y0 = Math.min(y0, Y); y1 = Math.max(y1, Y); }
          L.t.style.cssText = `left:${x0.toFixed(1)}px;top:${y0.toFixed(1)}px;width:${(x1 - x0).toFixed(1)}px;height:${(y1 - y0).toFixed(1)}px`;
        });
      },
    };
  };
})();
