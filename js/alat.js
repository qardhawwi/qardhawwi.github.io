/* Alat bantu: hitungan, pemuatan berkas, teks di kanvas, dan ukuran ruangan. */
(function () {
  'use strict';
  const T = THREE;
  const R = window.Ruang = {};

  /* ukuran ruangan dalam meter: setengah lebar, setengah dalam, tinggi */
  R.LX = 13; R.LZ = 8; R.H = 8.5;

  /* Tiap dinding memakai (s, y, d): s ke kanan bila dilihat dari dalam, y ke atas, d jarak dari dinding. */
  R.DINDING = {
    N: { titik: (s, y, d) => new T.Vector3(s, y, -8 + d), putar: 0 },
    E: { titik: (s, y, d) => new T.Vector3(13 - d, y, s), putar: -Math.PI / 2 },
    S: { titik: (s, y, d) => new T.Vector3(-s, y, 8 - d), putar: Math.PI },
    W: { titik: (s, y, d) => new T.Vector3(-13 + d, y, -s), putar: Math.PI / 2 },
  };

  /* ---------- hitungan ---------- */
  R.jepit = (x, a, b) => Math.min(b, Math.max(a, x));
  R.campur = (a, b, t) => a + (b - a) * t;
  R.halus = (a, b, x) => { const t = R.jepit((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  R.kejar = (a, b, laju, dt) => a + (b - a) * (1 - Math.exp(-laju * dt));
  R.ayun = (t) => (t < 0.5 ? 8 * t ** 4 : 1 - (-2 * t + 2) ** 4 / 2);
  R.selisihSudut = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  /* gerak acak halus untuk goyangan kamera */
  R.goyang = (t, n) => Math.sin(t * 0.61 + n * 1.7) * 0.5 + Math.sin(t * 1.07 + n * 4.1) * 0.3 + Math.sin(t * 1.93 + n * 2.3) * 0.2;
  R.acak = (n) => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };

  R.jeda = () => new Promise((ok) => setTimeout(ok));

  /* ---------- pemuatan ---------- */
  /* Saat dibuka langsung dari folder (file://), browser melarang fetch, jadi isi berkas diambil dari luring.js. */
  let paket = null;
  const lewatPaket = () => paket || (paket = new Promise((ok, gagal) => {
    const s = document.createElement('script');
    s.src = 'luring.js'; s.onload = () => ok(window.LURING || {}); s.onerror = () => gagal(new Error('luring.js'));
    document.head.appendChild(s);
  }));
  const urai = (teks) => { const b = atob(teks), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u.buffer; };
  R.berkas = async (alamat) => {
    if (location.protocol === 'file:') {
      const isi = (await lewatPaket())[alamat];
      if (!isi) throw new Error('Berkas tidak ada: ' + alamat);
      return urai(isi);
    }
    const j = await fetch(alamat);
    if (!j.ok) throw new Error(alamat + ' ' + j.status);
    /* model 3D disimpan sebagai teks di dalam JSON supaya semua layanan hosting mau menyajikannya */
    if (alamat.endsWith('.json')) return urai((await j.json()).isi);
    return j.arrayBuffer();
  };
  R.gambar = async (alamat) => R.uraiGambar(await R.berkas(alamat));
  R.uraiGambar = async (isi) => {
    const blob = new Blob([isi], { type: 'image/webp' });
    if (window.createImageBitmap) {
      try { return await createImageBitmap(blob); } catch (e) { /* dicoba lagi dengan elemen gambar */ }
    }
    const im = new Image(); im.src = URL.createObjectURL(blob); await im.decode(); return im;
  };
  /* Kanvas disimpan di memori biasa, bukan di kartu grafis, dan dikosongkan begitu gambarnya sudah dikirim ke kartu grafis.
     Tanpa ini tiap gambar tersimpan tiga kali, dan perangkat yang memorinya terbatas mematikan seluruh ruangan 3D. */
  R.kanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.round(w); c.height = Math.round(h); c.getContext('2d', { willReadFrequently: true }); return c; };
  const sekaliKirim = (t, c) => { t.onUpdate = () => { t.onUpdate = null; c.width = c.height = 1; }; return t; };
  /* Gambar ke tekstur. Kanvas dipakai agar arah gambar sama di semua browser. */
  R.tekstur = (im, ulang, lebar) => {
    const w = lebar || im.width, h = Math.round(im.height * w / im.width);
    const c = R.kanvas(w, h); c.getContext('2d').drawImage(im, 0, 0, w, h); if (im.close) im.close();
    const t = sekaliKirim(new T.CanvasTexture(c), c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter;
    if (ulang) t.wrapS = t.wrapT = T.RepeatWrapping;
    return t;
  };

  /* ---------- geometri ringkas (lihat kemas.py) ---------- */
  R.bongkar = (buf) => {
    const b = T.unzlibSync(new Uint8Array(buf)), n = new DataView(b.buffer, b.byteOffset).getUint32(0, true);
    const kepala = JSON.parse(new TextDecoder().decode(b.subarray(4, 4 + n)));
    let o = 4 + n;
    const kolom = (jumlah, kanal, Tipe) => {
      const by = Tipe.BYTES_PER_ELEMENT, per = kanal * by, keluar = new Tipe(jumlah * kanal), u8 = new Uint8Array(keluar.buffer);
      for (let k = 0; k < per; k++) for (let i = 0; i < jumlah; i++) u8[i * per + k] = b[o + k * jumlah + i];
      o += per * jumlah;
      for (let i = kanal; i < keluar.length; i++) keluar[i] += keluar[i - kanal];
      return keluar;
    };
    return kepala.map((k) => {
      const P = kolom(k.v, 3, Uint16Array), N = kolom(k.v, 3, Int8Array), U = k.uv && kolom(k.v, 2, Uint16Array), W = k.w && kolom(k.v, 3, Uint8Array);
      const I = new Uint32Array(k.i);
      for (let i = 0; i < k.i; i++) I[i] = b[o + i] | (b[o + k.i + i] << 8) | (b[o + 2 * k.i + i] << 16) | (b[o + 3 * k.i + i] << 24);
      o += 4 * k.i;
      let batas = 0;
      for (let i = 0; i < k.i; i++) { const v = batas - I[i]; I[i] = v; if (v === batas) batas++; }
      const p = new Float32Array(k.v * 3);
      for (let i = 0; i < p.length; i++) p[i] = k.lo[i % 3] + P[i] / 65535 * k.s[i % 3];
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.BufferAttribute(p, 3));
      const n4 = new Int8Array(k.v * 4); for (let i = 0; i < k.v; i++) { n4[i * 4] = N[i * 3]; n4[i * 4 + 1] = N[i * 3 + 1]; n4[i * 4 + 2] = N[i * 3 + 2]; }
      g.setAttribute('normal', new T.BufferAttribute(n4, 4, true));
      if (U) g.setAttribute('peta', new T.BufferAttribute(U, 2, true));
      if (W) { const w4 = new Uint8Array(k.v * 4); for (let i = 0; i < k.v; i++) { w4[i * 4] = W[i * 3]; w4[i * 4 + 1] = W[i * 3 + 1]; w4[i * 4 + 2] = W[i * 3 + 2]; w4[i * 4 + 3] = 255; } g.setAttribute('warna', new T.BufferAttribute(w4, 4, true)); }
      g.setIndex(new T.BufferAttribute(k.v > 65535 ? I : new Uint16Array(I), 1));
      g.computeBoundingSphere();
      return { nama: k.n, kelas: k.k, geo: g };
    });
  };

  /* ---------- teks di kanvas ---------- */
  R.pecah = (c, teks, lebar) => {
    const baris = []; let b = '';
    for (const k of teks.split(/\s+/)) {
      const coba = b ? b + ' ' + k : k;
      if (c.measureText(coba).width <= lebar || !b) b = coba; else { baris.push(b); b = k; }
    }
    if (b) baris.push(b);
    return baris;
  };
  R.teksturKanvas = (c) => { const t = sekaliKirim(new T.CanvasTexture(c), c); t.colorSpace = T.NoColorSpace; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = R.aniso || 1; return t; };
  /* label neon kecil sebagai bidang yang memancarkan cahaya */
  R.label = (teks, tinggi, opsi = {}) => {
    const px = 72, c = R.kanvas(8, 8), g = c.getContext('2d'), huruf = `${opsi.tebal || 500} ${px}px "Chakra Petch", sans-serif`;
    g.font = huruf; if ('letterSpacing' in g) g.letterSpacing = opsi.jarak || '2px';
    const w = Math.ceil(g.measureText(teks).width) + 24; c.width = w; c.height = px * 1.4;
    g.font = huruf; if ('letterSpacing' in g) g.letterSpacing = opsi.jarak || '2px';
    g.fillStyle = '#fff'; g.textBaseline = 'middle'; g.fillText(teks, 12, px * 0.74);
    let lebar = tinggi * 1.4 * w / (px * 1.4), th = tinggi * 1.4;
    if (opsi.maks && lebar > opsi.maks) { th *= opsi.maks / lebar; lebar = opsi.maks; }
    const m = new T.Mesh(new T.PlaneGeometry(lebar, th), R.bahanTeks(R.teksturKanvas(c), opsi.warna || [0.45, 0.8, 1], opsi.kuat || 1.6));
    m.renderOrder = opsi.urut || 3; m.userData.lebar = lebar; return m;
  };
})();
