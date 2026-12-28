/* Patung logo di podium dan piala di atas meja: titik klik, nama, dan cara kamera mendekat. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, V3 = T.Vector3, Q = R.TITIK;

  R.buatPajangan = (adegan) => {
    const E = R.DINDING.E, W = R.DINDING.W, isi = (q) => [...document.querySelectorAll(q + ' .butir')];
    const pudar = [];

    /* ---------- sertifikat ---------- */
    const lebarPatung = [2.0, 2.2, 2.2, 2.55, 2.5], tinggiPatung = [2.35, 2.4, 2.4, 1.5, 2.0];
    isi('#certification').forEach((a, i) => {
      const s = Q.PATUNG[i], nama = a.querySelector('h3').textContent.trim(), g = new T.Group(); g.position.copy(E.titik(s, 0, .55)); g.rotation.y = E.putar; adegan.add(g);
      /* plakat di sisi depan podium */
      const kata = nama.toUpperCase().split(' '); let baris = [nama.toUpperCase()];
      if (nama.length > 12) { let bagi = 1, pjg = 99; for (let k = 1; k < kata.length; k++) { const m = Math.max(kata.slice(0, k).join(' ').length, kata.slice(k).join(' ').length); if (m < pjg) { pjg = m; bagi = k; } } baris = [kata.slice(0, bagi).join(' '), kata.slice(bagi).join(' ')]; }
      const plakat = new T.Mesh(new T.PlaneGeometry(1.02, .60), R.bahanBenda({ warna: [.006, .012, .030], kilap: [.05, .06, .08, .30], atas: .5 })); plakat.position.set(0, .76, 1.119 - .55 + .003); g.add(plakat);
      baris.forEach((b, k) => { const l = R.label(b, .135, { maks: .92, tebal: 700, warna: [.62, .90, 1.15], kuat: 1.2 }); l.position.set(0, .76 + (baris.length - 1) * .09 - k * .18, 1.119 - .55 + .008); g.add(l); });
      const h = tinggiPatung[i], wadah = new T.Group(); wadah.position.copy(E.titik(s, 1.5 + h / 2, .62)); wadah.rotation.y = E.putar; adegan.add(wadah);
      const S = { terang: 0, tuju: 0 }; pudar.push(S); S.berkas = R.suasana.sorot.children[i];
      const klik = new T.Group(); klik.position.copy(E.titik(s, (1.5 + h) / 2, .62)); klik.rotation.y = E.putar; adegan.add(klik);
      R.tambahSasaran({
        ke: 'certification', no: i, nama, grup: klik, kotak: [Math.max(lebarPatung[i], 1.8), 1.5 + h, 1.2], panel: '#cert-' + i, putar: true, sorot: (v) => { S.tuju = v ? 1 : 0; },
        fokus: { panel: true, fov: 34, isi: .80, masuk: () => { S.dekat = 1; R.suara && R.suara.main('klik', .5); }, keluar: () => { S.dekat = 0; }, pose: () => ({ titik: wadah.position, arah: new V3(-1, 0, -.10), lebar: lebarPatung[i], tinggi: h + .25, miring: -.03 }) },
      });
    });

    /* ---------- penghargaan ---------- */
    const tinggiPiala = [1.50, 2.35, 1.95, 1.60], lebarPiala = [1.1, 1.1, 1.6, 1.0];
    isi('#awards').forEach((a, i) => {
      const z = Q.PIALA[i], nama = a.querySelector('h3').textContent.trim(), h = tinggiPiala[i];
      const l = R.label(nama.toUpperCase(), .115, { maks: .84, tebal: 700, warna: i === 1 || i === 2 ? [1.15, .85, .38] : [1.05, .62, .34], kuat: 1.1 }); l.position.set(Q.TX + (i === 1 ? .58 : i === 2 ? .56 : .52) + .012, Q.YT + (i === 1 ? .145 : i === 2 ? .11 : .085), z); l.rotation.y = W.putar; adegan.add(l);
      const wadah = new T.Group(); wadah.position.set(Q.TX, Q.YT + h / 2, z); wadah.rotation.y = W.putar; adegan.add(wadah);
      const S = { terang: 0, tuju: 0 }; pudar.push(S); S.berkas = R.suasana.sorot.children[5 + i];
      R.tambahSasaran({
        ke: 'awards', no: i, nama: nama + ', ' + a.querySelector('.sub').textContent.trim(), grup: wadah, kotak: [lebarPiala[i] + .3, h + .2, 1.2], panel: '#award-' + i, putar: true, sorot: (v) => { S.tuju = v ? 1 : 0; },
        fokus: { panel: true, fov: 32, isi: .82, masuk: () => { S.dekat = 1; R.suara && R.suara.main('piala', .5); }, keluar: () => { S.dekat = 0; }, pose: () => ({ titik: wadah.position, arah: new V3(1, 0, .16), lebar: lebarPiala[i], tinggi: h + .1, miring: -.09 }) },
      });
    });
    const dasar = pudar.map((s) => s.berkas.material.uniforms.uKuat.value);
    return { perbarui: (dt) => pudar.forEach((s, i) => { s.terang = R.kejar(s.terang, (s.tuju ? 1 : 0) + (s.dekat ? .5 : 0), 5, dt); s.berkas.material.uniforms.uKuat.value = dasar[i] * (1 + s.terang * 1.1); }) };
  };
})();
