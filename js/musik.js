/* Panel musik: tiga lagu situs ini, dan soundtrack PES 2015 lewat video resminya di YouTube. */
(function () {
  'use strict';
  const R = Ruang, $ = (q) => document.querySelector(q);
  /* video hanya bisa disematkan di alamat situs sendiri; di tempat lain lagunya dibuka di tab baru */
  const sematan = /^https?:$/.test(location.protocol) && !document.querySelector('meta[name="claude:search"]');
  R.pasangMusik = () => {
    const panel = $('#musik'), tombol = $('#t-musik'), wadah = $('#video'), S = R.suara; let kini = null;
    const lengkap = (d) => `${Math.floor(d / 60)}:${String(Math.floor(d % 60)).padStart(2, '0')}`;
    function segarkan() {
      const L = R.LAGU[S.P.no]; $('#m-judul').textContent = L.judul; $('#m-kini').textContent = kini ? kini.querySelector('b').textContent : L.judul; $('#m-gaya').textContent = L.gaya; const b = $('#m-putar'); b.setAttribute('aria-pressed', S.P.jalan); b.setAttribute('aria-label', S.P.jalan ? 'Pause' : 'Play'); tombol.classList.toggle('bunyi', S.P.jalan || !!kini);
    }
    function lepasVideo() { if (!kini) return; kini.removeAttribute('aria-current'); kini = null; wadah.innerHTML = ''; wadah.hidden = true; }
    const buka = (ya) => { panel.hidden = !ya; tombol.setAttribute('aria-expanded', ya); if (!ya && kini) { lepasVideo(); S.tahan(false); } segarkan(); };
    R.tutupMusik = () => { if (panel.hidden) return false; buka(false); tombol.focus({ preventScroll: true }); return true; };
    tombol.addEventListener('click', () => buka(panel.hidden)); $('#m-tutup').addEventListener('click', () => R.tutupMusik());
    $('#m-putar').addEventListener('click', () => { lepasVideo(); S.P.tahan = false; S.putarJeda(); });
    for (const [id, n] of [['#m-mundur', -1], ['#m-maju', 1]]) $(id).addEventListener('click', () => { lepasVideo(); S.P.tahan = false; S.P.mau = true; S.lagu(S.P.no + n); });
    panel.querySelectorAll('.pes a').forEach((a) => a.addEventListener('click', (e) => {
      if (!sematan || e.ctrlKey || e.metaKey || e.shiftKey) { S.P.jalan && S.putarJeda(); return; }
      e.preventDefault(); lepasVideo(); S.tahan(true); kini = a; a.setAttribute('aria-current', 'true');
      const f = document.createElement('iframe'); f.src = `https://www.youtube-nocookie.com/embed/${a.dataset.video}?autoplay=1&rel=0&playsinline=1`; f.title = a.textContent.trim(); f.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen'; f.referrerPolicy = 'strict-origin-when-cross-origin';
      wadah.hidden = false; wadah.appendChild(f); panel.scrollTop = 0; segarkan();
    }));
    document.addEventListener('pointerdown', (e) => { if (!panel.hidden && !kini && !panel.contains(e.target) && !tombol.contains(e.target)) buka(false); });
    setInterval(() => { if (panel.hidden) return; const p = S.panjang(), d = S.detik(); $('#m-garis').style.transform = `scaleX(${p ? d / p : 0})`; $('#m-waktu').textContent = p ? `${lengkap(d)} / ${lengkap(p)}` : ''; }, 250);
    S.saatBerubah = segarkan; tombol.hidden = false; segarkan();
  };
})();
