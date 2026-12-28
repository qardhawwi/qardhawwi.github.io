/* Memuat ruangan dan pengisi suasana: malam di luar jendela, papan LED, berkas lampu, layar monitor. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, U = R.U, V3 = T.Vector3;

  R.TITIK = { // letak benda, sama dengan yang dipakai di Blender
    HOLO: [[1.95, 1.19, -7.1], [3.975, 1.19, -7.1], [6, 1.19, -7.1], [8.025, 1.19, -7.1], [10.05, 1.19, -7.1], [1.55, 3.84, -7.45], [3.33, 3.84, -7.45], [5.11, 3.84, -7.45], [6.89, 3.84, -7.45], [8.67, 3.84, -7.45], [10.45, 3.84, -7.45]],
    PATUNG: [-5.2, -2.35, 0.5, 3.35, 6.2], PIALA: [3.3, 1.1, -1.1, -3.3], TX: -11.65, YT: 1.42, JENDELA: [-6.35, 6.35], MONITOR: [[4.98, -6.82, 0.12], [7.02, -6.82, -0.12]],
  };

  /* Tiga foto cahaya abu-abu digabung menjadi satu tekstur: merah = lampu ruangan, hijau = neon, biru = lampu sorot. */
  function gabungPeta(gl, gambar, ukuran) {
    const rt = new T.WebGLRenderTarget(ukuran, ukuran, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, depthBuffer: false });
    rt.texture.anisotropy = Math.min(4, R.aniso);
    const t = gambar.map((g) => { const x = R.tekstur(g); x.generateMipmaps = false; x.minFilter = T.LinearFilter; return x; });
    const bahan = new T.ShaderMaterial({
      uniforms: { a: { value: t[0] }, b: { value: t[1] }, c: { value: t[2] } }, depthTest: false,
      vertexShader: 'varying vec2 u; void main() { u = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }',
      fragmentShader: 'uniform sampler2D a, b, c; varying vec2 u; void main() { gl_FragColor = vec4(texture(a, u).r, texture(b, u).r, texture(c, u).r, 1.); }',
    });
    const m = new T.Mesh(new T.PlaneGeometry(2, 2), bahan); m.frustumCulled = false; const s = new T.Scene(); s.add(m);
    gl.setRenderTarget(rt); gl.render(s, new T.OrthographicCamera(-1, 1, 1, -1, 0, 1)); gl.setRenderTarget(null);
    t.forEach((x) => x.dispose()); bahan.dispose(); m.geometry.dispose();
    return rt.texture;
  }

  R.muatRuangan = async (gl, adegan, maju) => {
    const nama = []; for (const a of 'APU') for (const g of 'ans') nama.push(a + g);
    const [bin, detail, ...isi] = await Promise.all([R.berkas('ruang/ruang.json').then(maju), R.gambar('ruang/detail.webp').then(maju), ...nama.map((n) => R.berkas(`ruang/${n}.webp`).then(maju))]);
    U.uDetail.value = R.tekstur(detail, true); U.uDetail.value.anisotropy = R.aniso;
    const ukuran = R.hemat ? 1024 : 2048, peta = {};
    for (let i = 0; i < 3; i++) { peta['APU'[i]] = gabungPeta(gl, await Promise.all(isi.slice(i * 3, i * 3 + 3).map(R.uraiGambar)), ukuran); await R.jeda(); } /* bergiliran, supaya memori tidak menumpuk */
    const grup = R.ruangan = new T.Group(); R.bagian = {};
    for (const b of R.bongkar(bin)) {
      const bahan = b.nama === 'Z' ? R.bahanPijar(b.kelas) : b.nama === 'K' ? R.bahanKaca() : R.bahanPeta(b.kelas, peta[b.nama]);
      const m = new T.Mesh(b.geo, bahan); m.matrixAutoUpdate = false; m.name = b.nama + ':' + b.kelas; if (b.nama === 'K') m.renderOrder = 5;
      R.bagian[m.name] = m; grup.add(m);
    }
    adegan.add(grup);
  };

  /* Bola lingkungan untuk kilap logam, difoto sekali dari tengah ruangan. */
  R.fotoLingkungan = (gl, adegan) => {
    const rt = new T.WebGLCubeRenderTarget(128, { type: R.tipeHDR, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter });
    const k = new T.CubeCamera(.3, 40, rt); k.position.set(-2, 3.6, .5); adegan.add(k);
    const sembunyi = ['P:logam', 'U:emas', 'U:perunggu', 'U:logam', 'U:marmer', 'P:cat', 'P:kaca2'].map((n) => R.bagian[n]).filter(Boolean); sembunyi.forEach((m) => { m.visible = false; });
    k.update(gl, adegan); sembunyi.forEach((m) => { m.visible = true; }); adegan.remove(k);
    U.uLingkungan.value = rt.texture; U.uLingkunganKuat.value = 1;
  };
  R.lingkunganKosong = () => { const rt = new T.WebGLCubeRenderTarget(4); U.uLingkungan.value = rt.texture; };

  /* kerucut cahaya dari titik a ke titik b */
  R.kerucut = (a, b, r0, r1, warna, kuat, pangkat) => {
    const h = a.distanceTo(b), g = new T.CylinderGeometry(r0, r1, h, 28, 1, true);
    const m = new T.Mesh(g, R.bahanKerucut(warna, kuat, pangkat)); m.position.copy(a).add(b).multiplyScalar(.5);
    m.quaternion.setFromUnitVectors(new V3(0, 1, 0), a.clone().sub(b).normalize()); m.renderOrder = 6; return m;
  };

  /* pemandangan di luar jendela, dicari menurut arah pandang supaya terasa jauh: stadion di satu sisi, pusat kota di sisi lain */
  const LUAS = 128 * Math.PI / 180, BAWAH = -.45, ATAS = .75;
  function lukisMalam() {
    const W = R.hemat || R.hp ? 2048 : 4096, H = W / 4, c = R.kanvas(W, H), g = c.getContext('2d'), X = (derajat) => W / 2 + derajat * W / 128, Y = (t) => H * (1 - (t - BAWAH) / (ATAS - BAWAH)), D = W / 128, A = R.acak;
    const gr = g.createLinearGradient(0, 0, 0, Y(0)); gr.addColorStop(0, '#04091a'); gr.addColorStop(.45, '#0a1a3e'); gr.addColorStop(.85, '#1a4585'); gr.addColorStop(1, '#3f78bd'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    const cahaya = (x, y, r, warna) => { const q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, warna); q.addColorStop(1, 'rgba(60,130,255,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); };
    /* deret gedung dari jauh ke dekat */
    for (let l = 0; l < 4; l++) for (let x = -20; x < W + 20;) {
      const w = D * (.55 + A(x + l * 9) * 1.1), pusat = Math.exp(-(((x - X(-33)) / (D * 9)) ** 2)), h = H * (.03 + A(x * 1.3 + l) * (.07 + .22 * pusat)) * (1.15 - l * .18) + l * -H * .012, y = Y(-.02 - l * .05) - h;
      g.fillStyle = ['#1b3f7c', '#122c5c', '#0b1d42', '#07132e'][l]; g.fillRect(x, y, w, H); const u = D * .125; if (A(x + 5) > .7) g.fillRect(x + w / 2 - 1, y - H * .03, 2, H * .03);
      for (let j = 0; j < h / u - 1; j++) for (let i = 0; i < w / u - 1; i++) if (A(x + i * 7.1 + j * 13.7 + l) > .58) { g.fillStyle = A(x + j * 3 + i) > .34 ? `rgba(205,230,255,${.18 + .55 * A(i + j * 3 + x)})` : `rgba(255,222,170,${.2 + .5 * A(i * 5 + j + x)})`; g.fillRect(x + u * .4 + i * u, y + u * .7 + j * u, u * .48, u * .42); }
      x += w + A(x) * D * .16;
    }
    /* jalan dan lampu kota di bawah cakrawala */
    const tn = g.createLinearGradient(0, Y(-.16), 0, H); tn.addColorStop(0, 'rgba(6,16,40,0)'); tn.addColorStop(.25, '#071531'); tn.addColorStop(1, '#030814'); g.fillStyle = tn; g.fillRect(0, Y(-.16), W, H);
    for (let i = 0; i < 900; i++) { const t = A(i + .2) ** 1.6, y = Y(-.19 - t * .26), r = 1 + t * 2.4; g.fillStyle = A(i + .7) > .45 ? `rgba(190,222,255,${.35 + .4 * A(i)})` : `rgba(255,214,150,${.3 + .4 * A(i)})`; g.fillRect(A(i + .4) * W, y, r, r); }
    /* stadion dengan empat tiang lampu */
    const sx = X(33), sy = Y(-.075), rw = D * 3.5, rh = H * .034; cahaya(sx, sy - rh, D * 6, 'rgba(150,205,255,.42)');
    g.fillStyle = '#0a1a3c'; g.beginPath(); g.moveTo(sx - rw, sy - rh * .75); g.quadraticCurveTo(sx, sy - rh * 1.65, sx + rw, sy - rh * .75); g.lineTo(sx + rw * .9, sy + rh); g.quadraticCurveTo(sx, sy + rh * 1.5, sx - rw * .9, sy + rh); g.closePath(); g.fill();
    g.strokeStyle = '#eaf5ff'; g.lineWidth = Math.max(1.2, D * .05); g.beginPath(); g.moveTo(sx - rw, sy - rh * .75); g.quadraticCurveTo(sx, sy - rh * 1.65, sx + rw, sy - rh * .75); g.stroke();
    for (let i = -11; i <= 11; i++) { const x = sx + i / 11.5 * rw * .95, y0 = sy - rh * (1.12 - .42 * (i / 11) ** 2); g.fillStyle = `rgba(70,165,255,${.35 + .3 * (i % 2 === 0)})`; g.fillRect(x - D * .055, y0, D * .11, rh * 1.75); }
    for (const [i, t] of [[-1.0, .085], [-.50, .115], [.50, .115], [1.0, .085]]) { const x = sx + i * rw, y = Y(t); g.fillStyle = '#0d234d'; g.fillRect(x - D * .04, y, D * .08, sy - y); cahaya(x, y, D * 1.7, 'rgba(200,228,255,.8)'); g.fillStyle = '#f6fbff'; for (let a = -2; a <= 2; a++) for (let b = 0; b < 3; b++) g.fillRect(x + a * D * .10 - D * .04, y - D * .16 + b * D * .10, D * .075, D * .07); }
    const t = R.teksturKanvas(c); t.wrapS = T.MirroredRepeatWrapping; return t;
  }

  R.buatSuasana = (adegan) => {
    const S = { perbarui: null };
    const langit = S.langit = new T.Group(), kaca = new T.ShaderMaterial({
      uniforms: { uGbr: { value: lukisMalam() } },
      vertexShader: 'varying vec3 vW; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: `uniform sampler2D uGbr; varying vec3 vW;
        void main() { vec3 d = vW - cameraPosition; float a = atan(-d.z, max(-d.x, .001)), e = d.y / length(d.xz); vec3 c = texture(uGbr, vec2(.5 + a / ${LUAS.toFixed(4)}, clamp((e - ${BAWAH.toFixed(2)}) / ${(ATAS - BAWAH).toFixed(2)}, .002, .998))).rgb; gl_FragColor = vec4(c * c * 1.35, 1.); }`,
    });
    for (const z of R.TITIK.JENDELA) { const m = new T.Mesh(new T.PlaneGeometry(2.9, 7.5), kaca); m.position.set(-13.46, 3.72, z); m.rotation.y = Math.PI / 2; langit.add(m); } adegan.add(langit);

    /* papan LED di kaki dinding Home dan Experience, di depan meja hologram, dan di meja piala */
    const nada = new Uint8Array(48), tn = U.uMusik.value = new T.DataTexture(nada, 48, 1, T.RedFormat, T.UnsignedByteType); tn.minFilter = tn.magFilter = T.NearestFilter; tn.needsUpdate = true;
    const papan = (w, h, x, y, z, putar) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), R.bahanLed(w, h)); m.position.set(x, y, z); m.rotation.y = putar; adegan.add(m); return m; }, TX = R.TITIK.TX;
    S.papan = [papan(12.3, 1.06, -6.75, .69, -7.893, 0), papan(25.8, 1.06, 0, .69, 7.893, Math.PI), papan(9.74, .72, 6.05, .50, -6.493, 0), papan(9.04, 1.06, TX + .857, .72, 0, Math.PI / 2)];

    /* berkas lampu sorot */
    const sorot = S.sorot = new T.Group();
    for (const s of R.TITIK.PATUNG) sorot.add(R.kerucut(new V3(9.9, 8.1, s - 2.0), new V3(12.2, 1.6, s), .10, 1.25, [.70, .85, 1], .026, .9));
    for (const z of R.TITIK.PIALA) sorot.add(R.kerucut(new V3(-8.5, 8.1, z * .92), new V3(R.TITIK.TX, 1.5, z), .08, .85, [.75, .88, 1], .040, .9));
    adegan.add(sorot);

    /* layar monitor di meja proyektor */
    const lc = R.kanvas(256, 512), lg = lc.getContext('2d'); lg.fillStyle = '#000'; lg.fillRect(0, 0, 256, 512);
    for (let i = 0; i < 32; i++) { let x = 12 + 14 * Math.floor(R.acak(i) * 4); while (x < 200 * R.acak(i + 2) + 30) { const w = 10 + R.acak(x + i) * 42; lg.fillStyle = R.acak(x) > .7 ? '#dff4ff' : '#3aa8ff'; lg.globalAlpha = .4 + .6 * R.acak(x + 3); lg.fillRect(x, i * 16 + 4, w, 6); x += w + 8; } }
    const lt = R.teksturKanvas(lc); lt.wrapT = T.RepeatWrapping;
    R.TITIK.MONITOR.forEach(([x, z, r], i) => {
      const m = new T.Mesh(new T.PlaneGeometry(.80, .48), new T.ShaderMaterial({ uniforms: { uGbr: { value: lt }, uWaktu: U.uWaktu, uI: { value: i } },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
        fragmentShader: 'uniform sampler2D uGbr; uniform float uWaktu, uI; varying vec2 vUv; void main() { vec2 u = vec2(vUv.x, vUv.y * .5 - floor(uWaktu * (2. + uI)) * .03125); vec3 c = texture(uGbr, u).rgb; c = c * c * 1.3 + vec3(.004, .025, .07); float g = 1. - .6 * dot(vUv - .5, vUv - .5) * 2.; gl_FragColor = vec4(c * g * (.92 + .08 * sin(vUv.y * 300.)), 1.); }' }));
      m.position.set(x + .032 * Math.sin(r), 1.04 + .25 + .27, z + .032 * Math.cos(r)); m.rotation.y = r; adegan.add(m);
    });

    /* tinggi balok LED: dari musik yang sedang diputar, atau gelombang tenang saat musik mati */
    const kini = new Float32Array(48), baca = new Uint8Array(48);
    S.perbarui = (dt, t) => {
      const ada = R.suara && R.suara.nada(baca);
      for (let i = 0; i < 48; i++) {
        const tuju = ada ? baca[i] / 255 : .34 + .16 * Math.sin(i * .33 - t * 1.5) + .09 * Math.sin(i * .81 + t * .9);
        kini[i] = R.kejar(kini[i], tuju, tuju > kini[i] ? 26 : 7, dt); nada[i] = Math.round(R.jepit(kini[i], 0, 1) * 255);
      }
      tn.needsUpdate = true; U.uDentum.value = ada ? R.jepit((kini[1] + kini[2] + kini[3]) / 3 * 1.6 - .55, 0, 1) : 0;
    };
    return S;
  };
})();
