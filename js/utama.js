/* Menyatukan semuanya: pemuatan, navigasi, sentuhan, panel penjelasan, dan gambar tiap bingkai. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, U = R.U, $ = (q) => document.querySelector(q), badan = document.body;
  const kanvas = $('#layar'), pintu = $('#pintu'), panel = $('#panel'), isiPanel = panel.querySelector('.isi'), kendali = $('#kendali'), tanda = $('#tanda'), petunjuk = $('#petunjuk'), bar = $('.bar');
  const sentuh = matchMedia('(pointer: coarse)'), tenang = matchMedia('(prefers-reduced-motion: reduce)'), uji = /[?&]uji\b/.test(location.search);
  /* 0 = biasa, 1 atau 2 = mutu ringan setelah gambar 3D pernah terputus di kunjungan ini */
  const ringan = (() => { try { return +sessionStorage.getItem('ringan') || 0; } catch (e) { return 0; } })(), simpan = (n) => { try { sessionStorage.setItem('ringan', n); } catch (e) { /* penyimpanan ditutup */ } };
  let gl, adegan, K, layar, pantulan, suasana, home, skills, pajangan, experience, lantai, jalan = false, dalam = false, waktu = 0, tingkat = 0, nyalaLampu = 0;

  /* di komputer, alamat email membuka Gmail langsung karena banyak komputer tidak punya aplikasi email; di HP membuka aplikasi emailnya */
  if (matchMedia('(hover: hover) and (pointer: fine)').matches) document.querySelectorAll('.kontak a[href^="mailto:"]').forEach((a) => { a.href = 'https://mail.google.com/mail/?view=cm&fs=1&to=' + encodeURIComponent(a.getAttribute('href').slice(7)); a.target = '_blank'; a.rel = 'noopener'; });

  /* ---------- benda yang bisa diklik ---------- */
  const sasaran = R.sasaran = [], bahanTak = new T.MeshBasicMaterial();
  R.tambahSasaran = (o) => { const m = new T.Mesh(new T.BoxGeometry(...o.kotak), bahanTak); m.visible = false; m.userData.o = o; o.grup.add(m); o.mesh = m; sasaran.push(o); return o; };
  R.kabari = (t) => { $('#kabar').textContent = t; };

  /* ---------- layar gelap dengan teks saja ---------- */
  function modeTeks(ya) {
    badan.classList.toggle('teks', ya); $('#teks').setAttribute('aria-pressed', ya); if (ya) { berhenti(); tutup(true); R.suara && R.suara.jeda(true); } else { ukur(); mulai(); R.suara && R.suara.jeda(false); window.scrollTo(0, 0); }
    ya && badan.classList.remove('awal');
  }
  /* ---------- ukuran dan mutu gambar ---------- */
  const MUTU = [{ dpr: 2, luas: 2.4e6, pantul: .5, sampel: 4 }, { dpr: 1.5, luas: 1.7e6, pantul: .4, sampel: 4 }, { dpr: 1.2, luas: 1.15e6, pantul: .3, sampel: 2 }, { dpr: 1, luas: 7.5e5, pantul: 0, sampel: 0 }];
  function ukur() {
    if (!gl || !suasana || hilang) return; /* layar bisa berubah ukuran selagi ruangan dimuat */ const w = innerWidth, h = innerHeight, m = MUTU[tingkat]; if (!w || !h) return;
    const d = Math.min(devicePixelRatio || 1, m.dpr, Math.sqrt(m.luas / (w * h))); gl.setPixelRatio(d); gl.setSize(w, h, false);
    const W = Math.max(2, Math.floor(w * d)), H = Math.max(2, Math.floor(h * d)); layar.ukuran(W, H, R.hp ? Math.min(2, m.sampel) : m.sampel); if (m.pantul) pantulan.ukuran(W * m.pantul, H * m.pantul);
    K.panel.atas = bar.offsetHeight; hitungPanel(); K.ukuran(w, h);
  }
  /* bagian layar yang tertutup panel, supaya benda yang didekati selalu berada di ruang kosong */
  function hitungPanel() {
    const w = innerWidth, h = innerHeight, tegak = w < h || w < 700, F = K.fokus; K.panel.kanan = K.panel.bawah = K.panel.kaki = 0;
    /* tulisan di kertas 3D cukup besar? kalau tidak, isinya juga ditampilkan di panel */
    const skala = Math.min((h - bar.offsetHeight - (tegak ? 84 : 16)) * .95 / 4.3, w * .95 / 2.3); R.kertasDiPanel = skala * .096 < 10.6;
    if (F && F.panel && !panel.hidden) { if (tegak) K.panel.bawah = panel.offsetHeight + 8; else K.panel.kanan = panel.offsetWidth + 24; } else if (F && tegak) K.panel.kaki = 84;
  }

  /* ---------- pindah dinding ---------- */
  const PETUNJUK = {
    home: ['Drag a photo to slide it, click to zoom in', 'Swipe sideways to look around, tap a frame to zoom in'],
    skills: ['Click a hologram to read more', 'Swipe sideways, then tap a hologram'],
    certification: ['Click a statue to read more', 'Swipe sideways, then tap a statue'],
    experience: ['Drag or scroll to see all the badges, click one to open it', 'Swipe sideways, then tap a badge'],
    awards: ['Click a trophy to read more', 'Tap a trophy to read more'],
    contact: ['Click a logo to open it', 'Tap a logo to open it'],
  };
  let jamPetunjuk = 0; const sudahPetunjuk = {};
  function tampilPetunjuk(id) { clearTimeout(jamPetunjuk); petunjuk.classList.remove('ada'); if (sudahPetunjuk[id] || !dalam) return; jamPetunjuk = setTimeout(() => { if (fokusKini || K.pindah || R.STASIUN[K.no].id !== id) return; sudahPetunjuk[id] = 1; petunjuk.textContent = PETUNJUK[id][sentuh.matches ? 1 : 0]; petunjuk.classList.add('ada'); jamPetunjuk = setTimeout(() => petunjuk.classList.remove('ada'), 6500); }, 350); }
  function tandaiMenu(no) {
    const s = R.STASIUN[no]; document.querySelectorAll('.bar nav a').forEach((a) => { const k = a.dataset.ke === s.id; if (k) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); if (k) { const g = $('.bar .garis'), nav = a.parentNode; g.style.width = a.offsetWidth + 'px'; g.style.transform = `translateX(${a.offsetLeft}px)`; nav.scrollTo({ left: a.offsetLeft - (nav.clientWidth - a.offsetWidth) / 2, behavior: tenang.matches ? 'auto' : 'smooth' }); } });
    const a = R.STASIUN[no - 1], b = R.STASIUN[no + 1], m = $('#mundur'), n = $('#maju'); m.classList.toggle('sirna', !a); m.disabled = !a; n.classList.toggle('sirna', !b); n.disabled = !b; if (a) m.querySelector('span').textContent = a.nama; if (b) n.querySelector('span').textContent = b.nama;
    badan.dataset.tempat = s.id;
  }
  function pergi(no, arah) {
    if (no < 0 || no >= R.STASIUN.length) return; if (badan.classList.contains('teks')) { $('#' + R.STASIUN[no].id).scrollIntoView(); return; }
    if (no === K.no) { if (K.fokus) tutup(); return; }
    tutup(true); sorot(null); K.ke(no, arah); tandaiMenu(no); try { history.replaceState(null, '', '#' + R.STASIUN[no].id); } catch (e) { /* alamat tidak bisa diubah di dalam bingkai */ }
    if (R.suara) R.suara.main('desir', R.STASIUN[no].dinding ? .34 : .45, R.STASIUN[no].dinding ? 1.1 : .8);
    petunjuk.classList.remove('ada');
  }
  R.pergi = pergi;

  /* ---------- mendekat dan panel ---------- */
  let fokusKini = null, asalFokus = null;
  function buka(o) {
    if (fokusKini === o) return; const F = o.fokus, sebelum = fokusKini; if (sebelum) sebelum.fokus.keluar && sebelum.fokus.keluar(); fokusKini = o; sorot(null);
    K.panel.atas = bar.offsetHeight; F.masuk && F.masuk(); K.fokus = F; badan.classList.add('dekat'); kendali.hidden = false; hitungPanel(); const pakai = !!F.panel;
    if (o.panel) { const a = $(o.panel); isiPanel.innerHTML = ''; for (const c of a.children) { const k = c.cloneNode(true); if (k.tagName === 'H3') { k.id = 'panel-judul'; k.textContent = c.textContent.trim(); } isiPanel.appendChild(k); } }
    panel.hidden = !pakai; panel.classList.toggle('muncul', pakai); if (pakai) panel.scrollTop = 0; else if (o.panel) R.kabari($(o.panel).textContent.replace(/\s+/g, ' ').trim()); else R.kabari(o.keterangan ? o.keterangan() : o.nama);
    const kawan = sasaran.filter((x) => x.ke === o.ke && !!x.bingkai === !!o.bingkai && (o.bingkai || x.no !== undefined)); $('#k-mundur').hidden = $('#k-maju').hidden = kawan.length < 2;
    hitungPanel(); K.fokus = sebelum ? sebelum.fokus : null; K.dekati(F); clearTimeout(jamPetunjuk); petunjuk.classList.remove('ada'); if (!sebelum && R.suara) R.suara.main('desir', .22, 1.5);
    if (pakai && !sebelum) isiPanel.focus({ preventScroll: true });
  }
  function tutup(diam) {
    if (!fokusKini) return; const o = fokusKini; fokusKini = null; o.fokus.keluar && o.fokus.keluar(); badan.classList.remove('dekat'); panel.hidden = true; panel.classList.remove('muncul'); kendali.hidden = true; K.panel.kanan = K.panel.bawah = K.panel.kaki = 0;
    if (!diam) { K.jauhi(); R.suara && R.suara.main('desir', .18, 1.7); if (asalFokus) { asalFokus.focus({ preventScroll: true }); asalFokus = null; } } else K.fokus = null;
  }
  function sebelah(arah) {
    if (!fokusKini) return; if (fokusKini.bingkai) { fokusKini.bingkai.ganti(-arah); return; }
    const k = sasaran.filter((x) => x.ke === fokusKini.ke && x.no !== undefined), i = k.indexOf(fokusKini); if (i < 0) return; const o = k[(i + arah + k.length) % k.length], s = R.STASIUN[K.no];
    /* titik kembali ikut bergeser ke benda yang terakhir dilihat */
    if (s.batas && s.batas[1] - s.batas[0] > .5) { const p = new T.Vector3(); o.mesh.getWorldPosition(p); K.geserTuju = K.geser = R.jepit(s.dinding === 'S' ? -p.x : s.dinding === 'N' ? p.x : s.dinding === 'E' ? p.z : -p.z, ...s.batas); }
    buka(o);
  }

  /* ---------- arah pandang, sorotan, sentuhan ---------- */
  const sinar = new T.Raycaster(), titik = new T.Vector2(); let disorot = null;
  function cari(x, y) {
    titik.set(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2); sinar.setFromCamera(titik, K.kam); const id = R.STASIUN[K.no].id;
    const h = sinar.intersectObjects(sasaran.filter((o) => o.ke === id).map((o) => o.mesh), false); return h.length ? h[0].object.userData.o : null;
  }
  function sorot(o) { if (o === disorot) return; if (disorot && disorot.sorot) disorot.sorot(false); disorot = o; if (o && o.sorot) o.sorot(true); kanvas.style.cursor = o ? 'pointer' : K && K.bisaGeser() ? 'grab' : ''; if (!o) tanda.classList.remove('ada'); }
  let tekan = null, rodaKunci = 0, rodaJumlah = 0;
  function pasangMasukan() {
    /* gerakan bawaan browser dimatikan di atas ruangan, supaya usapan tidak menelan ketukan berikutnya */
    for (const n of ['touchstart', 'touchmove']) kanvas.addEventListener(n, (e) => { if (e.cancelable) e.preventDefault(); }, { passive: false });
    kanvas.addEventListener('pointerdown', (e) => {
      if (e.button || tekan) return; const o = cari(e.clientX, e.clientY); tekan = { id: e.pointerId, x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, t: performance.now(), o, mode: null, vx: 0, lewat: 0, g0: K.geserTuju }; try { kanvas.setPointerCapture(e.pointerId); } catch (x) { /* penunjuk sudah lepas */ }
    });
    kanvas.addEventListener('pointermove', (e) => {
      K.tikusX = e.pointerType === 'mouse' ? e.clientX / innerWidth * 2 - 1 : K.tikusX * .9; K.tikusY = e.pointerType === 'mouse' ? e.clientY / innerHeight * 2 - 1 : K.tikusY * .9;
      if (!tekan || tekan.id !== e.pointerId) {
        if (e.pointerType !== 'mouse' || K.pindah) return; const o = K.fokus ? null : cari(e.clientX, e.clientY); sorot(o);
        if (o) { tanda.textContent = o.keterangan ? o.keterangan() : o.nama; tanda.classList.add('ada'); const w = tanda.offsetWidth; tanda.style.transform = `translate(${R.jepit(e.clientX + 16, 8, innerWidth - w - 8)}px, ${R.jepit(e.clientY + 20, 60, innerHeight - 44)}px)`; }
        return;
      }
      const dx = e.clientX - tekan.x, dy = e.clientY - tekan.y, X = e.clientX - tekan.x0, Y = e.clientY - tekan.y0; tekan.x = e.clientX; tekan.y = e.clientY;
      if (!tekan.mode && Math.hypot(X, Y) > (e.pointerType === 'mouse' ? 5 : 9)) {
        tanda.classList.remove('ada'); const datar = Math.abs(X) > Math.abs(Y) * .8;
        if (K.fokus) tekan.mode = fokusKini.bingkai ? 'foto' : fokusKini.putar ? 'putar' : 'diam';
        else if (tekan.o && tekan.o.geserFoto && (e.pointerType === 'mouse' || !K.bisaGeser())) tekan.mode = 'foto'; else tekan.mode = datar ? 'geser' : 'tegak';
        if (tekan.mode === 'foto') tekan.b = (K.fokus ? fokusKini : tekan.o).bingkai; kanvas.style.cursor = 'grabbing';
      }
      if (tekan.mode === 'geser') { tekan.vx = R.campur(tekan.vx, dx, .5); if (K.bisaGeser()) { K.geserkan(-dx * K.meterPerPx()); /* usapan yang dimulai di ujung dinding membawa ke dinding berikutnya */ const [a, b] = K.rentang; if ((dx < 0 && tekan.g0 > b - .3) || (dx > 0 && tekan.g0 < a + .3)) tekan.lewat += dx; } else tekan.lewat += dx; } else if (tekan.mode === 'foto' && tekan.b) { const w = lebarLayar(tekan.b.foto); tekan.b.tarik(dx / w); } else if (tekan.mode === 'putar') { const b = fokusKini.batasPutar || .95; K.orbitTujuX = R.jepit(K.orbitTujuX - dx * .006, -b, b); K.orbitTujuY = R.jepit(K.orbitTujuY + dy * .004, -.12, Math.min(b, .55)); }
    });
    const lepas = (e) => {
      if (!tekan || tekan.id !== e.pointerId) return; const p = tekan; tekan = null; kanvas.style.cursor = disorot ? 'pointer' : K.bisaGeser() ? 'grab' : '';
      const X = p.x - p.x0, Y = p.y - p.y0; if (p.mode === 'foto' && p.b) p.b.lepas();
      if (e.type === 'pointercancel') return;
      if (!p.mode) { if (performance.now() - p.t < 700) ketuk(p.o); return; }
      if (p.mode === 'geser') { if (K.bisaGeser()) K.geserkan(-p.vx * K.meterPerPx() * 7); if (Math.abs(p.lewat) > Math.min(110, innerWidth * .2)) pergi(K.no + (p.lewat < 0 ? 1 : -1), p.lewat < 0 ? 1 : -1); } else if (p.mode === 'tegak' && Math.abs(Y) > 60 && e.pointerType !== 'mouse') pergi(K.no + (Y < 0 ? 1 : -1), Y < 0 ? 1 : -1);
    };
    kanvas.addEventListener('pointerup', lepas); kanvas.addEventListener('pointercancel', lepas); kanvas.addEventListener('pointerleave', () => { if (!tekan) sorot(null); });
    addEventListener('wheel', (e) => {
      if (badan.classList.contains('teks') || !dalam || e.ctrlKey || e.target.closest('#musik')) return; if (panel.contains(e.target) && panel.scrollHeight > panel.clientHeight) return; e.preventDefault(); if (K.fokus) return;
      const kini = performance.now(), d = (Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) * (e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? 400 : 1); if (kini < rodaKunci) { if (Math.abs(d) > 3) rodaKunci = Math.max(rodaKunci, kini + 90); return; }
      if (K.pindah) return; if (K.bisaGeser()) { const a = K.geserTuju; K.geserkan(d * .0062); const [x, y] = K.rentang; if (!((a <= x + .02 && d < 0) || (a >= y - .02 && d > 0))) { rodaJumlah = 0; return; } }
      rodaJumlah = Math.sign(d) === Math.sign(rodaJumlah) ? rodaJumlah + d : d; if (Math.abs(rodaJumlah) > 90) { const a = Math.sign(rodaJumlah); rodaJumlah = 0; rodaKunci = kini + 1500; pergi(K.no + a, a); }
    }, { passive: false });
    addEventListener('keydown', (e) => {
      if (badan.classList.contains('teks') || !dalam || e.ctrlKey || e.metaKey || e.altKey || (e.key !== 'Escape' && e.target.closest('#musik'))) return;
      if (e.key === 'Escape') { if (R.tutupMusik && R.tutupMusik()) { e.preventDefault(); return; } if (fokusKini) { tutup(); e.preventDefault(); } return; }
      const a = { ArrowRight: 1, ArrowDown: 1, PageDown: 1, ArrowLeft: -1, ArrowUp: -1, PageUp: -1 }[e.key]; if (!a) return; if (panel.contains(document.activeElement) && /Up|Down/.test(e.key)) return; e.preventDefault();
      if (fokusKini) sebelah(a); else if (K.bisaGeser() && (a > 0 ? K.geserTuju < K.rentang[1] - .05 : K.geserTuju > K.rentang[0] + .05)) K.geserkan(a * 3.2); else pergi(K.no + a, a);
    });
  }
  function lebarLayar(m) { const a = new T.Vector3(-.5 * m.geometry.parameters.width, 0, 0).applyMatrix4(m.matrixWorld).project(K.kam), b = new T.Vector3(.5 * m.geometry.parameters.width, 0, 0).applyMatrix4(m.matrixWorld).project(K.kam); return Math.max(40, Math.abs(b.x - a.x) * innerWidth / 2); }
  function ketuk(o) { if (K.pindah && !K.fokus) return; if (K.fokus) { /* klik lagi untuk kembali; benda tetangga di dinding yang sama langsung dibuka */ if (o && o !== fokusKini && !fokusKini.kertas) buka(o); else tutup(); return; } if (o) buka(o); }

  /* ---------- gambar ---------- */
  function langkah(dt) {
    waktu += dt; U.uWaktu.value = waktu % 3600;
    K.perbarui(dt, waktu); const y = K.kam.position.y, atap = 1 - R.halus(6.4, 8.0, y); U.uAtap.value = atap;
    const adaAtap = atap > .01; R.bagian['A:plafon'].visible = R.bagian['A:balok'].visible = R.bagian['Z:atap'].visible = adaAtap; suasana.langit.visible = atap > .3; suasana.sorot.visible = y < 12;
    if (experience.tampil !== (K.kam.position.z < 8.2)) { experience.tampil = !experience.tampil; experience.semua.forEach((b) => { b.poros.visible = experience.tampil; }); }
    /* lampu ruangan naik perlahan saat masuk, seperti lampu stadion sebelum pertandingan; neon mengikuti ketukan musik dengan halus */
    nyalaLampu = Math.min(4, nyalaLampu + (dalam ? dt : 0)); U.uRumah.value = tenang.matches ? 1 : .22 + .78 * R.halus(.2, 2.4, nyalaLampu); U.uKedip.value = (.35 + .65 * R.halus(0, 1.1, nyalaLampu)) * (1 + (tenang.matches ? 0 : U.uDentum.value * .14));
    U.uSenter.value = R.kejar(U.uSenter.value, K.fokus && R.STASIUN[K.no].id === 'certification' ? .42 : 0, 3, dt);
    suasana.perbarui(dt, waktu); home.perbarui(dt, dalam && !K.no && !K.pindah && !K.fokus && !tenang.matches); skills.perbarui(dt, waktu); pajangan.perbarui(dt); experience.perbarui(dt, waktu, K.dorong);
    lantai.perbarui(dt, waktu, K, K.no === R.STASIUN.length - 1 && (!K.pindah || K.pindah.t > .55));
    const a = layar.akhir; a.uPecah.value = tenang.matches ? 0 : K.dorong * .5; a.uTepi.value = y > 10 ? .6 : 1; a.uGelap.value = R.kejar(a.uGelap.value, K.tenang && K.pindah ? Math.sin(K.pindah.t * Math.PI) : 0, 20, dt);
  }
  function gambar() {
    const p = MUTU[tingkat].pantul && K.kam.position.y < 9; U.uPantulKuat.value = p ? 1 : 0; if (p) pantulan.gambar(adegan, K.kam);
    gl.setRenderTarget(layar.target); gl.clear(); gl.render(adegan, K.kam); layar.selesai(null);
  }
  let akhir = 0, hitung = 0, jumlah = 0, lambat = 0, id = 0, semula = null, tetap = false;
  function putar(w) {
    id = requestAnimationFrame(putar); const d = Math.min(.25, (w - akhir) / 1000); akhir = w;
    for (let s = d; s > .0005; s -= .05) langkah(Math.min(s, .05)); /* bingkai yang lambat tidak membuat gerakan ikut melambat */
    gambar(); if (!tetap) aturMutu(d);
  }
  /* bila perangkat tersendat, mutu gambar diturunkan sedikit demi sedikit; bila ternyata tidak menolong (misalnya layar memang dibatasi 30 gambar per detik), mutu semula dikembalikan */
  function aturMutu(d) {
    if (d < .24) { jumlah += d; hitung++; } if (hitung < 45) return; const r = jumlah / hitung; jumlah = hitung = 0;
    if (r <= .0265) { lambat = 0; return; } if (++lambat < 2) return;
    if (tingkat < MUTU.length - 1) { if (!semula) semula = { tingkat, r }; tingkat++; lambat = 0; ukur(); return; }
    tetap = true; if (semula && r > semula.r * .85) { tingkat = semula.tingkat; ukur(); }
  }
  function mulai() { if (jalan || uji || !gl || hilang) return; jalan = true; akhir = performance.now(); jumlah = hitung = 0; id = requestAnimationFrame(putar); }
  function berhenti() { jalan = false; cancelAnimationFrame(id); }

  /* ---------- memuat ---------- */
  async function muat() {
    const total = 26; let n = 0; const batang = $('.muat'), maju = (x) => { n++; const p = Math.min(100, Math.round(n / total * 100)); batang.firstElementChild.style.transform = `scaleX(${p / 100})`; batang.setAttribute('aria-valuenow', p); return x; };
    T.ColorManagement.enabled = false;
    R.hp = sentuh.matches && Math.min(screen.width, screen.height) < 600;
    kanvas.addEventListener('webglcontextlost', (e) => { e.preventDefault(); if (!keluar) terputus(); }); kanvas.addEventListener('webglcontextrestored', () => { if (hilang && !keluar) sambung(); });
    gl = new T.WebGLRenderer({ canvas: kanvas, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: uji }); gl.setClearColor(0x000207, 1); gl.outputColorSpace = T.LinearSRGBColorSpace; gl.info.autoReset = true;
    const x = gl.extensions; R.tipeHDR = x.has('EXT_color_buffer_float') || x.has('EXT_color_buffer_half_float') ? T.HalfFloatType : T.UnsignedByteType;
    R.aniso = Math.min(8, gl.capabilities.getMaxAnisotropy()); R.hemat = (navigator.deviceMemory && navigator.deviceMemory <= 4) || gl.capabilities.maxTextureSize < 4096 || ringan > 0; if (R.hemat) tingkat = ringan ? 2 : 1;
    let rusak = 0; gl.debug.onShaderError = () => { rusak++; }; R.kirim = (t) => { if (!hilang) gl.initTexture(t); };
    adegan = new T.Scene(); adegan.matrixWorldAutoUpdate = true; K = R.kamera = R.buatKamera(); K.tenang = tenang.matches; tenang.addEventListener('change', () => { K.tenang = tenang.matches; });
    const huruf = Promise.all(['700 20px "Chakra Petch"', '500 20px "Chakra Petch"', '450 20px Archivo', '600 20px Archivo'].map((f) => document.fonts.load(f))).catch(() => 0);
    R.lingkunganKosong(); layar = R.buatLayar(gl); pantulan = R.buatPantulan(gl);
    await R.muatRuangan(gl, adegan, maju); suasana = R.suasana = R.buatSuasana(adegan); suasana.perbarui(1, 0); await susunBahan(); R.fotoLingkungan(gl, adegan); await huruf;
    home = await R.buatHome(adegan, maju); skills = await R.buatSkills(adegan, maju); pajangan = R.buatPajangan(adegan); experience = R.buatExperience(adegan); experience.tampil = true; lantai = R.buatLantai(adegan);
    const awal = Math.max(0, R.nomor(location.hash.slice(1))); ukur(); K.awal(awal); await siapkan(); tandaiMenu(awal); langkah(.016); gambar(); if (rusak || hilang) throw new Error('Bahan 3D gagal disiapkan'); batang.firstElementChild.style.transform = 'scaleX(1)';
  }
  /* Semua bahan dan gambar dikirim ke kartu grafis sedikit demi sedikit di balik pintu. Kalau menunggu sampai terlihat, puluhan gambar terkirim sekaligus saat berpindah dinding. */
  const susunBahan = () => (gl.extensions.has('KHR_parallel_shader_compile') ? gl.compileAsync(adegan, K.kam) : gl.compile(adegan, K.kam));
  async function siapkan() {
    await susunBahan(); const gbr = new Set();
    adegan.traverse((o) => { for (const m of [].concat(o.material || [])) { if (m.map) gbr.add(m.map); for (const k in m.uniforms) { const t = m.uniforms[k].value; if (t && t.isTexture && !t.isRenderTargetTexture && !t.isCubeTexture) gbr.add(t); } } });
    for (const t of gbr) { if (hilang) return; const a = performance.now(); gl.initTexture(t); if (performance.now() - a > 3) await R.jeda(); }
  }

  /* ---------- kartu grafis berhenti ---------- */
  /* Browser bisa mematikan gambar 3D kapan saja, misalnya saat memori habis. Ruangan dimuat ulang sekali dengan mutu ringan; bila masih gagal, versi teks yang ditampilkan. */
  let hilang = false, keluar = false, jamPulih = 0;
  function terputus() { if (hilang) return; hilang = true; berhenti(); tutup(true); R.suara && R.suara.jeda(true); badan.classList.add('terputus'); clearTimeout(jamPulih); jamPulih = setTimeout(() => gagal(new Error('Gambar 3D terputus')), 5000); }
  function sambung() { clearTimeout(jamPulih); if (ringan > 1) { gagal(new Error('Gambar 3D terputus lagi')); return; } simpan(ringan + 1); location.reload(); }
  addEventListener('pagehide', (e) => { if (!e.persisted && gl && !hilang) { keluar = true; berhenti(); gl.forceContextLoss(); } }); /* memori kartu grafis langsung dilepas saat halaman ditutup */
  $('#ulang')?.addEventListener('click', () => { simpan(1); location.reload(); });

  function masuk() {
    if (dalam || hilang) return; dalam = true; badan.classList.remove('awal'); badan.classList.add('ruang'); pintu.classList.add('buka'); setTimeout(() => { pintu.hidden = true; }, 1400);
    R.suara = R.buatSuara(); if (R.suara) { R.pasangMusik(); R.suara.mulai(); $('#suara').setAttribute('aria-pressed', 'true'); }
    if (!K.no && !K.tenang) K.masuk(); ukur(); tampilPetunjukNanti(); mulai();
  }
  const tampilPetunjukNanti = () => setTimeout(() => tampilPetunjuk(R.STASIUN[K.no].id), K.no ? 600 : 3600);

  document.addEventListener('click', (e) => {
    const a = e.target.closest('[data-ke]'); if (!a) return; const no = R.nomor(a.dataset.ke);
    if (badan.classList.contains('teks')) { if (a.classList.contains('buka')) e.preventDefault(); return; }
    e.preventDefault(); if (!dalam) return; R.suara && R.suara.main('klik', .5);
    if (a.classList.contains('buka')) { const o = sasaran.find((s) => s.ke === a.dataset.ke && s.no === +a.dataset.no); asalFokus = a; if (no !== K.no) { pergi(no); setTimeout(() => o && buka(o), 60); } else o && buka(o); } else pergi(no);
  });
  document.addEventListener('focusin', (e) => { /* pengguna papan ketik: dinding ikut berpindah sesuai fokus */
    const b = e.target.closest && e.target.closest('main .buka, main .kontak a'); if (!b || !dalam || badan.classList.contains('teks') || !b.matches(':focus-visible')) return; const no = b.dataset.ke ? R.nomor(b.dataset.ke) : R.nomor('contact'); if (no !== K.no) pergi(no); const o = sasaran.find((s) => s.ke === b.dataset.ke && s.no === +b.dataset.no); if (o) { sorot(o); if (K.bisaGeser()) { const p = new T.Vector3(); o.mesh.getWorldPosition(p); const d = R.STASIUN[no].dinding; K.geserTuju = R.jepit(d === 'S' ? -p.x : d === 'N' ? p.x : d === 'E' ? p.z : -p.z, ...K.rentang); } }
  });
  $('#k-tutup').addEventListener('click', () => tutup()); $('#k-mundur').addEventListener('click', () => sebelah(-1)); $('#k-maju').addEventListener('click', () => sebelah(1));
  $('#mundur').addEventListener('click', () => pergi(K.no - 1, -1)); $('#maju').addEventListener('click', () => pergi(K.no + 1, 1));
  $('#suara').addEventListener('click', () => { if (!R.suara) return; const b = !R.suara.bisu; R.suara.senyap(b); $('#suara').setAttribute('aria-pressed', !b); });
  $('#teks').addEventListener('click', () => { if (badan.classList.contains('tanpa3d')) return; const ya = !badan.classList.contains('teks'); modeTeks(ya); if (!ya && !dalam) { badan.classList.add('awal'); pintu.hidden = false; } });
  $('#masuk').addEventListener('click', masuk); $('#masuk-teks').addEventListener('click', () => { pintu.hidden = true; modeTeks(true); $('#home').scrollIntoView(); });
  addEventListener('resize', () => { if (!R.siap || hilang) return; ukur(); tandaiMenu(K.no); if (uji) { langkah(.016); gambar(); } });
  document.addEventListener('visibilitychange', () => { if (document.hidden) { berhenti(); R.suara && R.suara.jeda(true); } else if (dalam && !badan.classList.contains('teks')) { mulai(); R.suara && R.suara.jeda(false); } });
  addEventListener('hashchange', () => { const n = R.nomor(location.hash.slice(1)); if (n >= 0 && dalam) pergi(n); });

  function gagal(e) { console.error(e); hilang = true; badan.classList.remove('terputus'); badan.classList.add('tanpa3d'); pintu.hidden = true; $('#maaf')?.removeAttribute('hidden'); modeTeks(true); }
  R.main = { langkah, gambar, pergi, buka, tutup, sebelah, masuk, ukur, ketuk, cari, get K() { return K; }, get tingkat() { return tingkat; }, set tingkat(v) { tingkat = v; ukur(); }, get gl() { return gl; } };
  if (ringan) $('.catatan').textContent = 'The 3D view restarted in a lighter mode';
  muat().then(() => { ukur(); tandaiMenu(K.no); K.saatTiba = (i) => tampilPetunjuk(R.STASIUN[i].id); pasangMasukan(); $('#masuk').disabled = false; badan.classList.add('siap'); R.siap = true; home.susul(); }).catch(gagal);
})();
