/* Kamera: berhenti di tiap dinding, berpindah dengan busur 3D, mendekat ke benda, dan bergoyang pelan. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, V3 = T.Vector3, RAD = Math.PI / 180;

  /* isi: rentang benda di dinding (meter). jarak: dari dinding. lebar: bagian dinding yang wajib terlihat di layar sempit. */
  R.STASIUN = [
    { id: 'home', nama: 'Home', dinding: 'N', isi: [-12.75, -.75], jarak: 10.7, tegak: 8.9, lebar: 5.35, y: 3.9, tuju: 3.55, mulai: 0 },
    { id: 'skills', nama: 'Skills', dinding: 'N', isi: [.75, 11.4], jarak: 10.7, lebar: 4.5, y: 3.85, tuju: 3.62, mulai: 0 },
    { id: 'certification', nama: 'Certification', dinding: 'E', isi: [-6.5, 7.5], jarak: 12.3, lebar: 4.3, y: 3.6, tuju: 3.2, mulai: 0 },
    { id: 'experience', nama: 'Experience', dinding: 'S', isi: [-11.4, 11.4], jarak: 12.0, lebar: 5.2, y: 4.3, tuju: 4.25, mulai: 0 },
    { id: 'awards', nama: 'Awards', dinding: 'W', isi: [-4.9, 4.9], jarak: 9.6, lebar: 4.6, y: 3.2, tuju: 2.9, mulai: 0 },
    { id: 'contact', nama: 'Contact' },
  ];
  R.STASIUN.forEach((s) => { s.jauh = s.jarak; });
  R.nomor = (id) => R.STASIUN.findIndex((s) => s.id === id);

  R.buatKamera = () => {
    const kam = new T.PerspectiveCamera(46, 1, .08, 120);
    const K = {
      kam, no: 0, fokus: null, pindah: null, geser: 0, geserTuju: 0, rentang: [0, 0], W: 1, H: 1, aspek: 1,
      tikusX: 0, tikusY: 0, orbitX: 0, orbitY: 0, orbitTujuX: 0, orbitTujuY: 0, dorong: 0, tenang: false,
      panel: { kanan: 0, bawah: 0, atas: 0 }, saatTiba: null,
    };
    let px = 0, py = 0, pose = null, laju = 0;

    const setengahLebar = (s) => s.jauh * Math.tan(s.fov / 2 * RAD) * K.aspek;
    function hitung() {
      for (const s of R.STASIUN) {
        if (!s.dinding) continue;
        s.jauh = K.tegak() && s.tegak ? s.tegak : s.jarak;
        /* layar tinggi: sudut pandang dilebarkan sampai lebar minimum terlihat; layar pendek: sedikit didekatkan */
        const perlu = 2 * Math.atan(s.lebar / (2 * s.jauh * K.aspek)) / RAD;
        s.fov = R.jepit(Math.max(perlu, K.tegak() ? 52 : 45), 38, 70);
        const h = setengahLebar(s), [a, b] = s.isi, m = Math.min(.25, h * .05);
        if (b - a <= 2 * h) s.batas = [(a + b) / 2, (a + b) / 2]; else s.batas = [a + h - m, b - h + m];
      }
    }
    /* ---------- pose ---------- */
    const P = (p, yaw, pitch, fov, gx = 0, gy = 0) => ({ p, yaw, pitch, fov, gx, gy });
    const PUTAR = { N: 0, E: -Math.PI / 2, S: Math.PI, W: Math.PI / 2 };
    K.poseStasiun = (i, geser) => {
      const s = R.STASIUN[i];
      if (!s.dinding) return poseKontak();
      const D = R.DINDING[s.dinding], g = geser ?? s.simpan ?? s.batas[s.mulai];
      const atas = K.panel.atas / K.H;
      return P(D.titik(g, s.y, s.jauh), PUTAR[s.dinding], -Math.atan((s.y - s.tuju) / s.jauh), s.fov, 0, -atas * .55);
    };
    function poseKontak() {
      const f = 38, t = Math.tan(f / 2 * RAD), tegak = K.aspek < .85;
      if (tegak) {
        const el = 72 * RAD, D = Math.max(11.2 / (2 * t * K.aspek), 21 / (2 * t));
        return P(new V3(-D * Math.cos(el) - .4, D * Math.sin(el), 0), -Math.PI / 2, -el, f);
      }
      const el = 66 * RAD, D = Math.max(23.5 / (2 * t * K.aspek), 15.2 / (2 * t));
      return P(new V3(0, D * Math.sin(el), D * Math.cos(el) + .7), 0, -el, f, 0, -K.panel.atas / K.H * .5);
    }
    K.tegak = () => K.aspek < .85;
    function poseFokus(F) {
      const o = F.pose(); let t = Math.tan((F.fov || 34) / 2 * RAD);
      const kiri = 0, kanan = 1 - (F.panel ? K.panel.kanan / K.W : 0), atas = 1 - K.panel.atas / K.H, bawah = (F.panel ? K.panel.bawah : K.panel.kaki || 0) / K.H;
      const fw = kanan - kiri, fh = atas - bawah, isi = F.isi || .84;
      let D = Math.max(o.tinggi / (fh * isi) / (2 * t), o.lebar / (fw * isi) / (2 * t * K.aspek), F.dekat || 1.6);
      /* di layar sempit sudut pandang dilebarkan supaya kamera tidak mundur menembus dinding seberang */
      const batas = Math.abs(o.arah.z) > .5 ? 10.5 : 17; if (D > batas) { t *= D / batas; D = batas; }
      const f = 2 * Math.atan(t) / RAD;
      const n = o.arah, dasar = Math.atan2(n.x, n.z), yaw = dasar + K.orbitX, pitch = R.jepit((o.miring || 0) - K.orbitY, -1.2, .5);
      const p = new V3(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(D).add(o.titik);
      return P(p, yaw, pitch, f, (kiri + kanan) - 1, (bawah + atas) - 1);
    }
    const poseTujuan = () => (K.fokus ? poseFokus(K.fokus) : K.poseStasiun(K.no, K.geser));

    /* ---------- perpindahan ---------- */
    function mulai(durasi, jalur, selesai) {
      const dari = { ...pose, p: pose.p.clone() };
      K.pindah = { t: 0, durasi: K.tenang ? .5 : durasi, dari, jalur, selesai, yaw: 0 };
      const ke = poseTujuan(); K.pindah.yaw = R.selisihSudut(dari.yaw, ke.yaw);
    }
    K.ke = (i, arah) => {
      const s = R.STASIUN[i], lama = K.no; K.fokus = null; K.orbitTujuX = K.orbitTujuY = K.orbitX = K.orbitY = 0;
      if (R.STASIUN[lama].dinding) R.STASIUN[lama].simpan = K.geser;
      K.no = i;
      if (s.dinding) {
        /* masuk dari sisi yang paling dekat dengan arah datang */
        if (arah) s.simpan = arah > 0 ? s.batas[0] : s.batas[1];
        s.simpan = R.jepit(s.simpan ?? s.batas[0], ...s.batas); K.geser = K.geserTuju = s.simpan; K.rentang = s.batas;
      }
      const kontak = !s.dinding, dariKontak = !R.STASIUN[lama].dinding;
      mulai(kontak ? 4.6 : dariKontak ? 2.8 : 2.1, kontak ? 'derek' : dariKontak ? 'turun' : 'busur', () => K.saatTiba && K.saatTiba(i));
      return K.pindah.durasi;
    };
    K.dekati = (F) => { const dari = K.fokus; K.fokus = F; K.orbitX = K.orbitY = K.orbitTujuX = K.orbitTujuY = 0; mulai(dari ? 1.25 : 1.35, 'dekat'); };
    K.jauhi = () => { if (!K.fokus) return; K.fokus = null; K.orbitTujuX = K.orbitTujuY = 0; mulai(1.2, 'dekat'); };
    K.geserkan = (m) => { K.geserTuju = R.jepit(K.geserTuju + m, K.rentang[0] - .35, K.rentang[1] + .35); };
    K.bisaGeser = () => !K.fokus && K.rentang[1] - K.rentang[0] > .5;
    K.meterPerPx = () => { const s = R.STASIUN[K.no]; return s.dinding ? 2 * setengahLebar(s) / K.W : 0; };

    /* menuju lantai: kamera turun rendah menyusuri lantai, lalu naik jauh ke atas seperti kamera stadion */
    const tmp = new V3();
    function campurDerek(h, t, ke) {
      const blk = new V3(Math.sin(ke.yaw), 0, Math.cos(ke.yaw)), pb = new V3(blk.x * 9.4, 1.55, blk.z * 6.3);
      const a = R.halus(0, .42, t), b = R.halus(.34, 1, t) ** 1.2, p1 = h.p.clone().lerp(pb, a), y1 = h.yaw + R.selisihSudut(h.yaw, ke.yaw) * a;
      const q = pb.clone().lerp(ke.p, b), p = p1.lerp(q, R.halus(.34, .46, t));
      return P(p, y1, R.campur(R.campur(h.pitch, -.10, a), ke.pitch, R.halus(0, .85, b)), R.campur(R.campur(h.fov, 52, a), ke.fov, b), R.campur(h.gx * (1 - a), ke.gx, b), R.campur(h.gy * (1 - a), ke.gy, b));
    }

    /* ---------- tiap bingkai gambar ---------- */
    const qY = new T.Quaternion(), qX = new T.Quaternion(), qZ = new T.Quaternion(), SY = new V3(0, 1, 0), SX = new V3(1, 0, 0), SZ = new V3(0, 0, 1);
    K.perbarui = (dt, t) => {
      K.geserTuju = R.jepit(K.geserTuju, R.campur(K.geserTuju, K.rentang[0], K.geserTuju < K.rentang[0] ? 1 - Math.exp(-7 * dt) : 0), Infinity);
      if (K.geserTuju > K.rentang[1]) K.geserTuju = R.kejar(K.geserTuju, K.rentang[1], 7, dt);
      const g0 = K.geser; K.geser = R.kejar(K.geser, K.geserTuju, 5.2, dt); laju = R.kejar(laju, (K.geser - g0) / Math.max(dt, .001), 6, dt);
      K.orbitX = R.kejar(K.orbitX, K.orbitTujuX, 6, dt); K.orbitY = R.kejar(K.orbitY, K.orbitTujuY, 6, dt);
      const ke = poseTujuan(); let roll = 0, m = 0;
      if (!pose) pose = ke;
      if (K.pindah) {
        const j = K.pindah; j.t = Math.min(1, j.t + dt / j.durasi); const h = j.dari;
        if (j.jalur === 'derek' && !K.tenang) { pose = campurDerek(h, j.t, ke); m = Math.sin(j.t * Math.PI) * .45; } else {
          const e = j.jalur === 'dekat' ? 1 - (1 - j.t) ** 3 * (1 + 2.2 * j.t) : R.ayun(j.t), s = Math.sin(Math.min(1, e) * Math.PI);
          const p = h.p.clone().lerp(ke.p, e); let fov = R.campur(h.fov, ke.fov, e);
          const beda = R.selisihSudut(h.yaw, ke.yaw); let yaw = h.yaw + beda * e, pitch = R.campur(h.pitch, ke.pitch, e);
          if (j.jalur === 'busur') {
            /* lewat tengah ruangan, sedikit merunduk, sambil menoleh lebih dulu ke arah tujuan */
            const jauh = h.p.distanceTo(ke.p); tmp.set(-p.x * .30, -.55, -p.z * .30); p.addScaledVector(tmp, s * R.jepit(jauh / 9, .4, 1));
            const samping = Math.cos(h.yaw) * (ke.p.x - h.p.x) - Math.sin(h.yaw) * (ke.p.z - h.p.z);
            if (Math.abs(beda) < .2) yaw -= s * .30 * Math.sign(samping); roll = -s * .055 * Math.sign(Math.abs(beda) < .2 ? samping : -beda); fov += s * 7; m = s;
          } else if (j.jalur === 'turun') { p.y += s * .6; fov += s * 5; m = s * .6; } else { p.y += s * .05; m = s * .25; }
          pose = P(p, yaw, pitch, fov, R.campur(h.gx, ke.gx, e), R.campur(h.gy, ke.gy, e));
        }
        if (j.t >= 1) { K.pindah = null; j.selesai && j.selesai(); }
      } else pose = ke;
      K.dorong = R.kejar(K.dorong, m, 9, dt);

      px = R.kejar(px, K.tikusX, 2.6, dt); py = R.kejar(py, K.tikusY, 2.6, dt);
      const diam = K.tenang ? 0 : 1, kecil = K.fokus ? .42 : pose.p.y > 9 ? .55 : 1, g = R.goyang;
      const yaw = pose.yaw + (g(t * .9, 1) * .0075 - px * (K.fokus ? .012 : .030)) * diam * kecil, pitch = pose.pitch + (g(t * .8, 2) * .0062 + py * (K.fokus ? .010 : .018)) * diam * kecil;
      roll += (g(t * .7, 3) * .0125 - R.jepit(laju, -6, 6) * .0055) * diam * kecil;
      kam.quaternion.copy(qY.setFromAxisAngle(SY, yaw)).multiply(qX.setFromAxisAngle(SX, pitch)).multiply(qZ.setFromAxisAngle(SZ, roll));
      kam.position.copy(pose.p); const kn = tmp.set(1, 0, 0).applyQuaternion(kam.quaternion).clone(), ats = new V3(0, 1, 0).applyQuaternion(kam.quaternion);
      kam.position.addScaledVector(kn, (g(t, 5) * .075 + px * (K.fokus ? .10 : .34)) * diam * kecil).addScaledVector(ats, (g(t * 1.1, 6) * .055 - py * (K.fokus ? .05 : .14)) * diam * kecil);
      kam.position.y = Math.max(kam.position.y, .35);
      kam.fov = pose.fov; kam.aspect = K.aspek; kam.updateProjectionMatrix();
      kam.projectionMatrix.elements[8] = -pose.gx; kam.projectionMatrix.elements[9] = -pose.gy; kam.projectionMatrixInverse.copy(kam.projectionMatrix).invert();
      kam.updateMatrixWorld();
    };
    K.ukuran = (w, h) => {
      K.W = w; K.H = h; K.aspek = w / h; hitung();
      const s = R.STASIUN[K.no]; if (s.dinding) { K.rentang = s.batas; K.geserTuju = R.jepit(K.geserTuju, ...s.batas); K.geser = R.jepit(K.geser, ...s.batas); }
    };
    K.awal = (i) => { K.no = i; const s = R.STASIUN[i]; if (s.dinding) { K.geser = K.geserTuju = s.simpan = s.batas[0]; K.rentang = s.batas; } pose = null; K.pindah = null; K.fokus = null; };
    /* adegan pembuka: mulai dekat papan nama neon, lalu mundur sampai seluruh dinding terlihat */
    K.masuk = () => { pose = P(new V3(-10.6, 5.7, -4.3), .10, .06, 44); mulai(4.2, 'busur', () => K.saatTiba && K.saatTiba(K.no)); };
    K.paksaPose = (p) => { pose = p; };
    K.pose = () => pose; K.buatPose = P;
    return K;
  };
})();
