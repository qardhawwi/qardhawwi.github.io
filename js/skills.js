/* Hologram keahlian: berputar di atas proyektor, dengan garis pindai dan kedip halus. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, V3 = T.Vector3;

  R.buatSkills = async (adegan, maju) => {
    const model = {}; R.bongkar(await R.berkas('ruang/holo.json').then(maju)).forEach((m) => { model[m.nama] = m.geo; });
    const judul = [...document.querySelectorAll('#skills .butir')].map((a) => a.querySelector('h3').textContent.trim());
    const cincin = new T.RingGeometry(.40, .43, 48); cincin.rotateX(-Math.PI / 2);
    const semua = R.TITIK.HOLO.map(([x, y, z], i) => {
      const bawah = i < 5, skala = bawah ? 1.32 : 1.18, g = new T.Group(); g.position.set(x, y + (bawah ? .22 : .16), z); adegan.add(g);
      const putar = new T.Group(); putar.scale.setScalar(skala); g.add(putar);
      const bahan = R.bahanHolo(i * 3.17 + 1); const m = new T.Mesh(model['h' + i], bahan); m.renderOrder = 4; putar.add(m);
      const kd = new T.Mesh(model['h' + i], R.kedalamanHolo(bahan)); kd.renderOrder = -1; putar.add(kd);
      const tp = new T.LineSegments(new T.EdgesGeometry(model['h' + i], 24), R.garisHolo(bahan)); tp.renderOrder = 5; putar.add(tp);
      const bs = R.bahanHolo(i * 5.3 + 2); bs.uniforms.uTinggi.value = .3;
      const satelit = [0, 1, 2].map((k) => { const s = new T.Mesh(model['s' + i], bs); s.renderOrder = 4; g.add(s); return s; });
      const sinar = R.kerucut(new V3(x, y + .02, z), new V3(x, y + 1.9 * skala / 1.3, z), .20, .86, [.10, .52, 1.2], .34, 1.5); adegan.add(sinar);
      const cc = [0, 1].map(() => { const c = new T.Mesh(cincin, bahan); c.renderOrder = 4; g.add(c); return c; });
      const label = R.label(judul[i], .155, { maks: bawah ? 1.86 : 1.70, warna: [.42, .80, 1.15], kuat: 1.35 });
      /* label lebih dekat ke kamera daripada proyektornya, jadi letaknya dirapatkan ke tengah */
      if (bawah) label.position.set(6 + (x - 6) * .934, .715, -6.455); else label.position.set(6 + (x - 6) * .949, 3.36, -6.93);
      adegan.add(label);
      const H = { putar, bahan, kecepatan: .38 + R.acak(i) * .22, sudut: R.acak(i + 3) * 6, nyala: 0, disorot: 0, dekat: 0 };
      const tinggi = 1.36 * skala, wadah = new T.Group(); wadah.position.set(x, g.position.y + tinggi / 2 - .1, z); adegan.add(wadah);
      R.tambahSasaran({
        ke: 'skills', no: i, nama: judul[i], grup: wadah, kotak: [bawah ? 1.9 : 1.7, tinggi + .3, 1.2], panel: '#skill-' + i, putar: true,
        sorot: (v) => { H.disorot = v ? 1 : 0; if (v) R.suara && R.suara.main('klik', .16); },
        fokus: { panel: true, fov: 32, isi: .74, masuk: () => { H.dekat = 1; R.suara && R.suara.main('klik', .5); }, keluar: () => { H.dekat = 0; }, pose: () => ({ titik: wadah.position, arah: new V3(0, 0, 1), lebar: 1.95 * skala, tinggi: tinggi + .35, miring: -.10 }) },
      });
      H.perbarui = (dt, t) => {
        H.nyala = R.kejar(H.nyala, 1 + H.disorot * .55 + H.dekat * .35, 6, dt);
        const mati = R.acak(Math.floor(t * .30 + i * 1.7)) > .93 && R.acak(Math.floor(t * 9 + i)) > .5 ? .62 : 1; /* sinyal sesekali goyah */
        bahan.uniforms.uKuat.value = bs.uniforms.uKuat.value = H.nyala * (H.dekat ? Math.max(mati, .6) : mati); bahan.uniforms.uRusak.value = .42 - H.dekat * .22;
        sinar.material.uniforms.uKuat.value = .30 * H.nyala * mati;
        H.sudut += dt * H.kecepatan * (1 + H.dekat * .1); putar.rotation.y = i === 6 || i === 7 || i === 8 || i === 1 || i === 2 || i === 3 || i === 0 ? Math.sin(H.sudut * .9) * .95 + (i === 0 ? H.sudut * .0 : 0) : H.sudut;
        putar.position.y = Math.sin(t * .9 + i) * .035;
        satelit.forEach((s, k) => { const a = t * (.7 + k * .12) + k * 2.094 + i, r = (.78 + .05 * k) * skala / 1.25; s.position.set(Math.cos(a) * r, (.32 + .30 * k + Math.sin(t * 1.3 + k * 2) * .06) * skala, Math.sin(a) * r * .8); s.rotation.y = t * 1.1 + k; s.scale.setScalar(.72 + H.dekat * .28); });
        cc.forEach((c, k) => { const q = (t * .22 + k * .5 + i * .13) % 1; c.position.y = q * 1.35 * skala - .1; c.scale.setScalar((.7 + q * 1.05) * skala / 1.3); });
      };
      return H;
    });
    return { perbarui: (dt, t) => semua.forEach((h) => h.perbarui(dt, t)) };
  };
})();
