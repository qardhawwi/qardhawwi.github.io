/* Efek suara dan musik. Berkas dimuat setelah pengunjung menekan tombol masuk. */
(function () {
  'use strict';
  const R = Ruang;
  const EFEK = ['desir', 'kertas', 'piala', 'logam', 'geser', 'klik'];
  /* tiga lagu yang dibuat khusus untuk situs ini, lihat musik.py */
  R.LAGU = [
    { berkas: 'lagu1', judul: 'Kickoff', gaya: 'Progressive house' },
    { berkas: 'lagu2', judul: 'Floodlights', gaya: 'Drum and bass' },
    { berkas: 'lagu3', judul: 'Full Time', gaya: 'Indie anthem' },
  ];
  R.buatSuara = () => {
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    let ac = null, utama = null, musik = null, telinga = null, spektrum = null, siap = false, bisu = false;
    const isi = {}, akhir = {}, simpan = {};
    /* pemutar: s = sumber yang berbunyi, mulai = saat lagu dimulai, dari = detik terakhir saat dijeda */
    const P = { no: 0, s: null, mulai: 0, dari: 0, jalan: false, mau: true, tahan: false, kunci: 0 };
    const ambil = (i) => simpan[i] || (simpan[i] = R.berkas(`suara/${R.LAGU[i].berkas}.mp3`).then((b) => ac.decodeAudioData(b)).catch((e) => { delete simpan[i]; throw e; }));
    const kabari = () => S.saatBerubah && S.saatBerubah();
    function henti() { if (!P.s) return; P.dari = ac.currentTime - P.mulai; P.s.onended = null; P.s.stop(); P.s.disconnect(); P.s = null; }
    async function putar() {
      const kunci = ++P.kunci; henti(); P.jalan = P.mau && !P.tahan; kabari(); if (!P.jalan || !ac) return;
      let b; try { b = await ambil(P.no); } catch (e) { P.jalan = false; kabari(); return; }
      if (kunci !== P.kunci) return; const s = P.s = ac.createBufferSource(); s.buffer = b; s.connect(musik); if (P.dari >= b.duration - .3) P.dari = 0; P.mulai = ac.currentTime - P.dari; s.start(0, P.dari);
      s.onended = () => { P.s = null; S.lagu(P.no + 1); }; kabari();
      /* hanya lagu ini dan lagu berikutnya yang disimpan di memori */
      const n = (P.no + 1) % R.LAGU.length; for (const k of Object.keys(simpan)) if (+k !== P.no && +k !== n) delete simpan[k]; setTimeout(() => { if (kunci === P.kunci) ambil(n).catch(() => 0); }, 9000);
    }
    const S = {
      P, saatBerubah: null,
      get bisu() { return bisu; },
      async mulai() {
        if (ac) { ac.resume(); return; }
        ac = new AC(); utama = ac.createGain(); utama.gain.value = 0; const tahan = ac.createDynamicsCompressor(); tahan.threshold.value = -10; utama.connect(tahan); tahan.connect(ac.destination);
        musik = ac.createGain(); musik.gain.value = .42; musik.connect(utama); telinga = ac.createAnalyser(); telinga.fftSize = 2048; telinga.smoothingTimeConstant = .72; telinga.minDecibels = -78; telinga.maxDecibels = -22; musik.connect(telinga); spektrum = new Uint8Array(telinga.frequencyBinCount); ac.resume();
        const lagu = putar(); await Promise.all(EFEK.map(async (n) => { try { isi[n] = await ac.decodeAudioData(await R.berkas(`suara/${n}.mp3`)); } catch (e) { /* satu suara gagal tidak menghentikan yang lain */ } }));
        siap = true; S.senyap(bisu); await lagu;
      },
      senyap(b) { bisu = b; if (utama) utama.gain.setTargetAtTime(b ? 0 : .9, ac.currentTime, b ? .08 : .9); },
      jeda(b) { if (!ac) return; if (b) ac.suspend(); else ac.resume(); },
      main(n, kuat = .5, laju = 1) {
        if (!siap || bisu || !isi[n]) return; const t = ac.currentTime; if (akhir[n] && t - akhir[n] < .07) return; akhir[n] = t;
        const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = isi[n]; s.playbackRate.value = laju; g.gain.value = kuat * .8; s.connect(g); g.connect(utama); s.start();
      },
      /* pemutar musik */
      lagu(i) { P.no = (i + R.LAGU.length) % R.LAGU.length; P.dari = 0; putar(); },
      putarJeda() { P.mau = !P.jalan; P.tahan = false; putar(); },
      /* musik situs diam selama video lagu diputar, lalu lanjut lagi */
      tahan(b) { if (P.tahan === b) return; P.tahan = b; putar(); },
      detik() { return P.s ? ac.currentTime - P.mulai : P.dari; },
      panjang() { return P.s ? P.s.buffer.duration : 0; },
      /* 48 pita nada, dari bas ke nada tinggi */
      nada(ke) {
        if (!P.s || bisu || !telinga) return false; telinga.getByteFrequencyData(spektrum); const hz = ac.sampleRate / telinga.fftSize;
        for (let i = 0; i < 48; i++) { const a = 42 * 2 ** (i / 47 * 7.9), b = 42 * 2 ** ((i + 1) / 47 * 7.9), x = Math.max(1, Math.floor(a / hz)), y = Math.max(x + 1, Math.ceil(b / hz)); let m = 0; for (let k = x; k < y && k < spektrum.length; k++) m = Math.max(m, spektrum[k]); ke[i] = Math.min(255, Math.max(0, (m / 255 - .22 + i * .003) * 1.12) * 255); }
        return true;
      },
    };
    return S;
  };
})();
