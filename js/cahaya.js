/* Bahan dan cahaya: lightmap hasil Blender, benda bergerak, hologram, papan LED, garis lapangan, pantulan lantai, dan efek layar. */
(function () {
  'use strict';
  const T = THREE, R = Ruang, V3 = T.Vector3;

  /* Nilai bersama untuk semua bahan */
  const U = R.U = {
    uWaktu: { value: 0 },
    uAmbien: { value: new V3(0.46, 0.56, 0.74) },
    uNeon: { value: new V3(0.028, 0.170, 0.60) },
    uSorot: { value: new V3(0.74, 0.90, 1.12) },
    uKedip: { value: 1 },
    uRumah: { value: 1 }, /* lampu ruangan, naik perlahan saat masuk */
    uMusik: { value: null }, /* 48 pita nada untuk papan LED */
    uDentum: { value: 0 },
    uGaris: { value: new T.Vector2(1, 1) }, /* garis lapangan: bagian dalam, garis tepi */
    uAtap: { value: 1 },
    uLingkungan: { value: null },
    uLingkunganKuat: { value: 0 },
    uDetail: { value: null },
    uPantul: { value: null },
    uPantulMat: { value: new T.Matrix4() },
    uPantulKuat: { value: 0 },
    uSenter: { value: 0 },
  };

  const DERAU = /* glsl */`
    float acak1(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    float acak2(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }`;
  /* satu piksel yang hitungannya rusak (bukan angka) tidak boleh menyebar menjadi lingkaran putih lewat efek pendar */
  const UTUH = /* glsl */`
    float utuh1(float x) { return isnan(x) || isinf(x) || !(x >= 0.) ? 0. : min(x, 60.); }
    vec3 utuh(vec3 c) { return vec3(utuh1(c.r), utuh1(c.g), utuh1(c.b)); }`;
  R.GLSL = { DERAU, UTUH };

  /* ---------- bahan ruangan ---------- */
  const ALBEDO = { bilah: .30, dinding: .30, panel: .34, plafon: .22, balok: .34, lantai: .17, logam: .40, batu: .60, marmer: .34, kayu: .42, kain: .52, kertas: .8, karet: .3, cat: .5, lampu: .9, emas: .55, perunggu: .5, pita: .55, kaca2: .2 };
  const LOGAM = { emas: [1.0, .66, .20, .16], perunggu: [.86, .42, .19, .24], logam: [.55, .62, .72, .42], cat: [.16, .18, .22, .12], marmer: [.10, .11, .13, .12], kaca2: [.3, .32, .36, .05] };
  R.bahanPeta = (kelas, peta) => {
    const L = LOGAM[kelas], lantai = kelas === 'lantai', atap = kelas === 'plafon' || kelas === 'balok';
    const serat = kelas === 'kayu' ? 1 : 0, noda = /dinding|panel|lantai|plafon|balok|bilah/.test(kelas) ? 1 : 0;
    return new T.ShaderMaterial({
      name: kelas,
      defines: { KILAP: L ? 1 : 0, LANTAI: lantai ? 1 : 0, BILAH: kelas === 'bilah' ? 1 : 0, ATAP: atap ? 1 : 0, SERAT: serat, NODA: noda, MULIA: /emas|perunggu/.test(kelas) ? 1 : 0, BATU: kelas === 'batu' ? 1 : 0, BESI: kelas === 'logam' ? 1 : 0, HALUS: /emas|perunggu|cat|marmer|kaca2/.test(kelas) ? 1 : 0 },
      uniforms: {
        ...U, uPeta: { value: peta }, uAlb: { value: ALBEDO[kelas] ?? .4 }, uF0: { value: new T.Vector4(...(L || [0, 0, 0, 1])) },
      },
      vertexShader: /* glsl */`
        attribute vec2 peta; attribute vec3 warna;
        varying vec3 vW, vN, vC; varying vec2 vL; 
        #if LANTAI
        uniform mat4 uPantulMat; varying vec4 vP;
        #endif
        void main() {
          vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vC = pow(warna, vec3(2.2)); vL = vec2(peta.x, 1. - peta.y);
          #if LANTAI
          vP = uPantulMat * w;
          #endif
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        precision highp float;
        uniform sampler2D uPeta, uDetail, uPantul; uniform samplerCube uLingkungan;
        uniform vec3 uAmbien, uNeon, uSorot; uniform vec4 uF0; uniform vec2 uGaris;
        uniform float uKedip, uRumah, uDentum, uAlb, uAtap, uLingkunganKuat, uPantulKuat, uSenter;
        varying vec3 vW, vN, vC; varying vec2 vL;
        #if LANTAI
        varying vec4 vP;
        #endif
        ${DERAU}
        void main() {
          #if ATAP
          if (uAtap < .999 && acak2(gl_FragCoord.xy) > uAtap) discard;
          #endif
          vec3 n = normalize(vN), v = normalize(cameraPosition - vW);
          vec3 L = pow(texture(uPeta, vL).rgb, vec3(2.6)) * vec3(4., 12., 5.);
          L.g *= .45 + .55 * L.g / (L.g + .15);
          vec3 cahaya = (L.r * uAmbien + L.b * uSorot) * uRumah + L.g * uNeon * uKedip;
          #if BATU
            cahaya += vec3(.62, .70, .82) * uSenter * (.12 + .88 * max(dot(n, v), 0.));
            cahaya = mix(cahaya, vec3(dot(cahaya, vec3(.30, .42, .28))) * vec3(1., 1.03, 1.08) * 1.12, .60) * 1.12; /* batu tetap terbaca abu-abu di bawah cahaya biru */
          #endif
          #if MULIA
            cahaya = mix(cahaya, vec3(dot(cahaya, vec3(.3, .4, .3))) * 1.25, .85);
          #endif
          vec3 an = abs(n); vec2 q = an.y > .6 ? vW.xz : (an.x > .6 ? vW.zy : vW.xy);
          vec3 D = texture(uDetail, q * .42).rgb;
          float alb = uAlb;
          #if SERAT
            alb *= .45 + 1.1 * texture(uDetail, q.yx * vec2(.35, .35)).g;
          #elif NODA
            alb *= .93 + .14 * D.r;
          #elif !HALUS
            alb *= .80 + .4 * D.r;
          #endif
          vec3 c = vC * alb * cahaya;
          #if BILAH
            /* bilah tegak setengah bundar */
            if (an.y < .5) { float u = (an.x > .6 ? vW.z : vW.x) / .15, f = fract(u), lb = fwidth(u); float bl = pow(max(sin(f * 3.14159), 0.), .55); float kl = smoothstep(.55, .95, sin(f * 3.14159 + .35)) * .35;
              c *= mix(.12 + 1.05 * bl + kl, .95, smoothstep(.25, .7, lb)); }
          #endif
          #if LANTAI
            /* ubin besar yang mengilap */
            vec2 u = vW.xz / 2.; vec2 f = abs(fract(u) - .5); float sb = 1. - smoothstep(.4950, .4985, max(f.x, f.y)); c *= mix(.6, 1., sb);
            float fr = .085 + .60 * pow(max(1. - max(dot(n, v), 0.), 0.), 3.4);
            vec2 pu = vP.xy / vP.w, g = (D.rb - .5) * .0035; vec3 pr = texture(uPantul, pu + g).rgb * .4; float k = .0014;
            pr += texture(uPantul, pu + g + vec2(k, k * 2.)).rgb * .15 + texture(uPantul, pu + g + vec2(-k, k * 2.)).rgb * .15;
            pr += texture(uPantul, pu + g + vec2(k, -k * 3.)).rgb * .15 + texture(uPantul, pu + g + vec2(-k, -k * 3.)).rgb * .15;
            c += min(pr, vec3(6.)) * fr * uPantulKuat;
            /* garis lapangan bola */
            vec2 p = vW.xz, a = abs(p); float px = fwidth(vW.x) + fwidth(vW.z), w = .028;
            #define GRS(d) (1. - smoothstep(w, w + px, abs(d)))
            float tepi = max(a.x - 10.4, a.y - 4.5), dalam = 1. - step(0., tepi), kotak = max(8. - a.x, a.y - 2.6), titikP = length(vec2(a.x - 8.7, p.y));
            float gl = GRS(tepi), gd = max(max(GRS(p.x), GRS(length(p) - 2.35)), max(GRS(kotak), GRS(max(9.6 - a.x, a.y - 1.3))));
            gd = max(gd, GRS(titikP - 1.55) * step(a.x, 8.)); gd = max(gd, 1. - smoothstep(.07, .07 + px, min(length(p), titikP))); gd = max(gd, GRS(length(a - vec2(10.4, 4.5)) - .45)); gd *= dalam;
            float hl = exp(-abs(tepi) * 9.) * uGaris.y + exp(-min(abs(p.x), abs(length(p) - 2.35)) * 9.) * dalam * uGaris.x;
            c += vec3(.30, .72, 1.35) * (max(gl * uGaris.y, gd * uGaris.x) * (.62 + .25 * uDentum) + hl * .035) * uKedip;
          #endif
          #if KILAP
            vec3 r = reflect(-v, n); float kasar = uF0.w;
            vec3 e = textureLod(uLingkungan, r, kasar * 7.).rgb * uLingkunganKuat;
            #if MULIA
              e = mix(e, vec3(dot(e, vec3(.3, .4, .3))) * 1.5, .7);
            #endif
            float fre = pow(max(1. - max(dot(n, v), 0.), 0.), 5.);
            vec3 F = mix(uF0.rgb, vec3(1.), fre * (1. - kasar));
            vec3 h = normalize(normalize(vec3(.45 * sign(-vW.x), .85, 0.)) + v);
            float sp = pow(max(dot(n, h), 0.), mix(220., 24., kasar)) * (1.2 - kasar);
            c = c * uF0.rgb * (MULIA == 1 ? .50 : .9) + (e * (MULIA == 1 ? 2.3 : 1.6) + sp * 2.6 * L.b * uSorot) * F
            #if BESI
              * vC * 1.5
            #endif
            ;
          #endif
          gl_FragColor = vec4(c, 1.);
        }`,
    });
  };

  /* cahaya yang memancar sendiri: tabung neon, tulisan nama, alas hologram, cairan */
  const PIJAR = { neon: [.10, .52, 1.6, 3.2], atap: [.66, .86, 1.12, 3.0], nama: [.14, .58, 1.7, 2.6], putih: [.62, .92, 1.25, 3.4], holo: [.16, .85, 1.4, 1.6], ceruk: [.10, .50, 1.5, 2.6], cair: [.05, .55, 1.0, .9] };
  R.bahanPijar = (kelas) => {
    const p = PIJAR[kelas];
    return new T.ShaderMaterial({
      name: kelas, uniforms: { ...U, uWarna: { value: new V3(p[0] * p[3], p[1] * p[3], p[2] * p[3]) }, uTeras: { value: kelas === 'cair' ? .1 : .9 } },
      vertexShader: 'varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: /* glsl */`
        uniform vec3 uWarna; uniform float uKedip, uTeras; varying vec3 vW, vN;
        void main() { float f = max(dot(normalize(vN), normalize(cameraPosition - vW)), 0.);
          if (cameraPosition.z > 8.2 && vW.z > 7.4 && vW.y > 6.7 && vW.y < 8.) discard; /* tulisan di dinding belakang tidak terlihat dari baliknya */
          gl_FragColor = vec4((uWarna * (.35 + .65 * f) + vec3(uTeras) * uWarna.b * .42 * pow(f, 3.)) * uKedip, 1.); }`,
    });
  };
  R.bahanKaca = () => new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    vertexShader: 'varying vec3 vW, vN; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: 'varying vec3 vW, vN; void main() { float f = max(1. - abs(dot(normalize(vN), normalize(cameraPosition - vW))), 0.); gl_FragColor = vec4(vec3(.10, .32, .60) * (pow(f, 2.5) * 1.6 + .03), 1.); }',
  });

  /* ---------- benda bergerak (bingkai, badge, plakat) ---------- */
  R.bahanBenda = (o = {}) => new T.ShaderMaterial({
    defines: { PAKAI_GBR: o.gambar ? 1 : 0 },
    side: o.sisi || T.FrontSide,
    uniforms: {
      ...U, uWarna: { value: new V3(...(o.warna || [.2, .22, .26])) }, uF0: { value: new T.Vector4(...(o.kilap || [.04, .04, .045, .5])) },
      uGbr: { value: o.gambar || null }, uGbrPijar: { value: o.gambarPijar || 0 }, uDasar: { value: new V3(...(o.dasar || [0, 0, 0])) },
      uAtas: { value: o.atas ?? .9 }, uTerang: { value: 1 },
    },
    vertexShader: 'varying vec3 vW, vN; varying vec2 vUv; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
      precision highp float;
      uniform samplerCube uLingkungan; uniform sampler2D uGbr, uDetail; uniform vec3 uWarna, uSorot, uNeon, uAmbien, uDasar; uniform vec4 uF0; uniform float uLingkunganKuat, uKedip, uRumah, uGbrPijar, uAtas, uTerang;
      varying vec3 vW, vN; varying vec2 vUv;
      void main() {
        vec3 n = normalize(vN), v = normalize(cameraPosition - vW); if (dot(n, v) < 0. && !gl_FrontFacing) n = -n;
        vec3 am = textureLod(uLingkungan, n, 6.).rgb * uLingkunganKuat * 1.5 + uAmbien * .10;
        vec3 ls = normalize(vec3(-vW.x * .03, 1., -vW.z * .09)); float at = max(dot(n, ls), 0.) * .8 + max(dot(n, normalize(ls * .6 + v)), 0.) * .35;
        vec3 cahaya = (am + uSorot * at * uAtas) * uRumah;
        vec3 alb = uWarna, pj = uDasar;
        #if PAKAI_GBR
          vec4 g = texture(uGbr, vUv); alb *= g.rgb * g.rgb * (1. - uGbrPijar); pj += g.rgb * g.rgb * uGbrPijar;
        #endif
        vec3 r = reflect(-v, n); float fre = pow(max(1. - max(dot(n, v), 0.), 0.), 5.);
        vec3 e = textureLod(uLingkungan, r, uF0.w * 7.).rgb * uLingkunganKuat;
        vec3 h = normalize(ls + v); float sp = pow(max(dot(n, h), 0.), mix(180., 16., uF0.w)) * (1.1 - uF0.w);
        gl_FragColor = vec4((alb * cahaya + (e * 1.5 + sp * uSorot * uAtas) * mix(uF0.rgb, vec3(1.), fre * (1. - uF0.w))) * uTerang + pj * uTerang, 1.);
      }`,
  });
  /* teks atau gambar yang menyala, digabung dengan penjumlahan cahaya */
  R.bahanTeks = (tex, warna, kuat) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    uniforms: { uGbr: { value: tex }, uWarna: { value: new V3(...warna) }, uKuat: { value: kuat } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: 'uniform sampler2D uGbr; uniform vec3 uWarna; uniform float uKuat; varying vec2 vUv; void main() { vec4 g = texture(uGbr, vUv); gl_FragColor = vec4(g.rgb * g.a * uWarna * uKuat, 1.); }',
  });

  /* ---------- hologram ---------- */
  R.bahanHolo = (benih) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, depthFunc: T.LessEqualDepth,
    uniforms: { ...U, uBenih: { value: benih }, uKuat: { value: 1 }, uRusak: { value: 1 }, uTinggi: { value: 1.35 }, uGeser: { value: 0 } },
    vertexShader: /* glsl */`
      uniform float uWaktu, uBenih, uRusak; varying vec3 vW, vN; varying float vY;
      ${DERAU}
      void main() {
        vec4 w = modelMatrix * vec4(position, 1.);
        float pita = floor(position.y * 11.), k = floor(uWaktu * 13. + uBenih * 7.);
        float kena = step(.93 - .10 * uRusak, acak2(vec2(pita, k))) * step(.55, acak1(floor(uWaktu * 1.9 + uBenih)));
        w.x += (acak2(vec2(k, pita + 3.)) - .5) * .34 * kena * uRusak;
        w.y += (acak1(k + 9.) - .5) * .03 * step(.9, acak1(k));
        vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vY = position.y;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */`
      precision highp float;
      uniform float uWaktu, uBenih, uKuat, uRusak, uTinggi; varying vec3 vW, vN; varying float vY;
      ${DERAU}
      void main() {
        float f = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        float tepi = pow(max(1. - f, 0.), 1.7);
        float garis = .74 + .26 * sin(vW.y * 150. - uWaktu * 7.);
        float sapu = (1. - smoothstep(0., .10, abs(fract(vW.y * .55 - uWaktu * .23 + uBenih) - .5))) * .7;
        float k = floor(uWaktu * 16. + uBenih * 31.);
        float hilang = step(.955 - .05 * uRusak, acak2(vec2(floor(vW.y * 26.), k)));
        float kd = mix(1., .30 + .5 * acak1(k), step(.86, acak1(floor(uWaktu * 7. + uBenih * 13.))) * uRusak);
        float bawah = smoothstep(-.05, .30, vY);
        vec3 c = mix(vec3(.03, .30, .95), vec3(.30, .92, 1.25), tepi + sapu * .6);
        float rata = mix(1., .30, smoothstep(.55, .95, abs(normalize(vN).y)));
        float a = (.13 + tepi * 1.10 + sapu * .50) * rata * garis * (1. - hilang * .85) * kd * (.45 + .55 * bawah);
        gl_FragColor = vec4(c * a * uKuat * 1.25, 1.);
      }`,
  });
  /* garis tepi yang menyala */
  R.garisHolo = (bahan) => new T.ShaderMaterial({
    uniforms: bahan.uniforms, vertexShader: bahan.vertexShader.replace('normalize(mat3(modelMatrix) * normal)', 'vec3(0.)'), transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    fragmentShader: `precision highp float; uniform float uWaktu, uBenih, uKuat, uRusak; varying vec3 vW, vN; varying float vY; ${DERAU}
      void main() { float k = floor(uWaktu * 16. + uBenih * 31.); float hilang = step(.955 - .05 * uRusak, acak2(vec2(floor(vW.y * 26.), k)));
        gl_FragColor = vec4(vec3(.16, .78, 1.5) * uKuat * .95 * (1. - hilang * .8) * (.5 + .5 * smoothstep(-.05, .30, vY)), 1.); }`,
  });
  R.kedalamanHolo = (bahan) => {
    /* isi kedalaman saja, supaya sisi belakang hologram tidak ikut terlihat bertumpuk */
    return new T.ShaderMaterial({ uniforms: bahan.uniforms, vertexShader: bahan.vertexShader, fragmentShader: 'void main() { gl_FragColor = vec4(0.); }', side: T.DoubleSide, blending: T.NoBlending, colorWrite: false, depthWrite: true });
  };
  /* kerucut cahaya: proyektor hologram dan lampu sorot */
  R.bahanKerucut = (warna, kuat, pangkat = 1.6) => new T.ShaderMaterial({
    transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending,
    uniforms: { ...U, uWarna: { value: new V3(...warna) }, uKuat: { value: kuat }, uPangkat: { value: pangkat } },
    vertexShader: 'varying vec3 vW, vN; varying vec2 vUv; void main() { vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv; gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: /* glsl */`
      uniform vec3 uWarna; uniform float uKuat, uPangkat, uWaktu; varying vec3 vW, vN; varying vec2 vUv;
      void main() { float f = abs(dot(normalize(vN), normalize(cameraPosition - vW)));
        float dekat = smoothstep(.2, 1.6, distance(cameraPosition, vW));
        float a = pow(min(f, 1.), 2.2) * pow(clamp(vUv.y, 0., 1.), uPangkat) * smoothstep(0., .12, vUv.y) * dekat;
        gl_FragColor = vec4(uWarna * a * uKuat * (.9 + .1 * sin(uWaktu * 1.3 + vW.x)), 1.); }`,
  });

  /* ---------- papan LED di kaki dinding, bergerak mengikuti musik ---------- */
  R.bahanLed = (lebar, tinggi) => new T.ShaderMaterial({
    uniforms: { ...U, uUkur: { value: new T.Vector2(lebar, tinggi) } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }',
    fragmentShader: /* glsl */`
      precision highp float; uniform sampler2D uMusik; uniform vec2 uUkur; uniform float uKedip, uDentum; varying vec2 vUv;
      void main() {
        vec2 p = vec2((vUv.x - .5) * uUkur.x, vUv.y * uUkur.y), sel = vec2(.105, .066), k = p / sel, f = abs(fract(k) - .5), lb = fwidth(k);
        float i = floor(k.x), baris = floor(uUkur.y / sel.y) - 1., b = floor(k.y);
        float m = abs(mod(i + 48., 96.) - 47.5); /* nada rendah di tengah, berulang tiap 10 meter */
        float v = texture(uMusik, vec2((m + .5) / 48., .5)).r, isi = v * (baris - 1.);
        float bentuk = (1. - smoothstep(.40 - lb.x, .40 + lb.x, f.x)) * (1. - smoothstep(.36 - lb.y, .36 + lb.y, f.y)); bentuk = mix(bentuk, .56, smoothstep(.45, 1.1, max(lb.x, lb.y)));
        float nyala = step(b, isi) * step(1., b) * step(b, baris - 1.), puncak = nyala * step(isi - 1., b), t = clamp(b / baris, 0., 1.);
        vec3 c = mix(vec3(.02, .20, .95), vec3(.22, .80, 1.45), t) * nyala * (.95 + .5 * t) + vec3(.55, .75, .85) * puncak;
        c = c * bentuk * .85 * uKedip + vec3(.0022, .0050, .0115) * (.4 + bentuk);
        gl_FragColor = vec4(c, 1.); }`,
  });

  /* ---------- pantulan lantai ---------- */
  R.buatPantulan = (penggambar) => {
    const rt = new T.WebGLRenderTarget(8, 8, { type: R.tipeHDR, depthBuffer: true }); rt.texture.generateMipmaps = false;
    const cam = new T.PerspectiveCamera(), bid = new T.Plane(), q = new T.Vector4(), klip = new T.Vector4();
    const geser = new T.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1);
    U.uPantul.value = rt.texture;
    const balik = new T.Matrix4().makeScale(1, -1, 1);
    return {
      rt,
      ukuran: (w, h) => rt.setSize(Math.max(8, Math.round(w)), Math.max(8, Math.round(h))),
      gambar: (adegan, kamera) => {
        /* kamera cermin: dunia dibalik terhadap y = 0, lalu sumbu x layar dibalik agar sisi depan tetap depan */
        cam.matrixAutoUpdate = false; cam.matrixWorldAutoUpdate = false;
        cam.matrixWorld.copy(balik).multiply(kamera.matrixWorld);
        cam.matrixWorld.multiply(new T.Matrix4().makeScale(1, -1, 1));
        cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
        cam.projectionMatrix.copy(kamera.projectionMatrix);
        const e = cam.projectionMatrix.elements; e[9] = -e[9];
        U.uPantulMat.value.copy(geser).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
        /* potong semua yang berada di bawah lantai */
        bid.setComponents(0, 1, 0, 0.002).applyMatrix4(cam.matrixWorldInverse); klip.set(bid.normal.x, bid.normal.y, bid.normal.z, bid.constant);
        q.x = (Math.sign(klip.x) + e[8]) / e[0]; q.y = (Math.sign(klip.y) + e[9]) / e[5]; q.z = -1; q.w = (1 + e[10]) / e[14];
        klip.multiplyScalar(2 / klip.dot(q)); e[2] = klip.x; e[6] = klip.y; e[10] = klip.z + 1; e[14] = klip.w;
        cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
        const lantai = R.bagian['A:lantai']; lantai.visible = false;
        penggambar.setRenderTarget(rt); penggambar.clear(); penggambar.render(adegan, cam); penggambar.setRenderTarget(null); lantai.visible = true;
      },
      cam,
    };
  };

  /* ---------- efek layar ---------- */
  R.buatLayar = (penggambar) => {
    const kam = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), adg = new T.Scene();
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
    const kotak = new T.Mesh(g); kotak.frustumCulled = false; adg.add(kotak);
    const VS = 'varying vec2 vUv; void main() { vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 0., 1.); }';
    const buat = (uniforms, fs) => new T.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: 'precision highp float; varying vec2 vUv;' + fs, depthTest: false, depthWrite: false });
    let utama = null, tingkat = [];
    const sub = buat({ uA: { value: null }, uP: { value: new T.Vector2() }, uAmbang: { value: 0 } }, /* glsl */`
      uniform sampler2D uA; uniform vec2 uP; uniform float uAmbang;
      ${UTUH}
      void main() { vec3 c = min((utuh(texture(uA, vUv + uP * vec2(-.5, -.5)).rgb) + utuh(texture(uA, vUv + uP * vec2(.5, -.5)).rgb) + utuh(texture(uA, vUv + uP * vec2(-.5, .5)).rgb) + utuh(texture(uA, vUv + uP * vec2(.5, .5)).rgb)) * .25, vec3(12.));
        if (uAmbang > 0.) { float m = max(c.r, max(c.g, c.b)); c *= smoothstep(uAmbang * .6, uAmbang * 1.7, m); }
        gl_FragColor = vec4(c, 1.); }`);
    const kabur = buat({ uA: { value: null }, uP: { value: new T.Vector2() } }, /* glsl */`
      uniform sampler2D uA; uniform vec2 uP;
      void main() { vec3 c = texture(uA, vUv).rgb * .227; 
        c += (texture(uA, vUv + uP * 1.3846).rgb + texture(uA, vUv - uP * 1.3846).rgb) * .3162; c += (texture(uA, vUv + uP * 3.2308).rgb + texture(uA, vUv - uP * 3.2308).rgb) * .0703; gl_FragColor = vec4(c, 1.); }`);
    const akhir = buat({
      uA: { value: null }, uB0: { value: null }, uB1: { value: null }, uB2: { value: null }, uWaktu: U.uWaktu, uUkur: { value: new T.Vector2() },
      uGelap: { value: 0 }, uPecah: { value: 0 }, uButir: { value: 1 }, uTerang: { value: 1 }, uTepi: { value: 1 },
    }, /* glsl */`
      uniform sampler2D uA, uB0, uB1, uB2; uniform vec2 uUkur; uniform float uWaktu, uGelap, uPecah, uButir, uTerang, uTepi;
      ${DERAU}
      ${UTUH}
      vec3 nada(vec3 x) { x = max(x, 0.); return clamp((x * (2.35 * x + .05)) / (x * (2.25 * x + .62) + .16), 0., 1.); }
      void main() {
        vec2 u = vUv, d = u - .5; float r2 = dot(d, d);
        /* warna sedikit merenggang di tepi saat berpindah dinding */
        vec2 ca = d * (r2 * .0030 + uPecah * .010 * (.3 + r2));
        vec3 c = utuh(vec3(texture(uA, u + ca).r, texture(uA, u).g, texture(uA, u - ca).b));
        vec3 b = texture(uB0, u).rgb * .34 + texture(uB1, u).rgb * .30 + texture(uB2, u).rgb * .30;
        c = c + b * .40;
        float pk = max(c.r, max(c.g, c.b)); c *= pk / (pk + .010);
        c *= uTerang * mix(1., 1. - smoothstep(.14, .70, r2 * 1.25) * .36, uTepi);
        c = nada(c * 1.12);
        /* bayangan condong ke biru gelap */
        float l = dot(c, vec3(.2126, .7152, .0722)); c = mix(vec3(l), c, 1.10); c += vec3(.0, .0016, .0055) * (1. - l);
        c = pow(max(c, 0.), vec3(1. / 2.2));
        c += (acak2(gl_FragCoord.xy + fract(uWaktu * 7.) * 91.) - .5) * (.012 * uButir) + (acak2(gl_FragCoord.yx + 3.) - .5) / 255.;
        gl_FragColor = vec4(c * (1. - uGelap), 1.);
      }`);
    const gambar = (bahan, ke) => { kotak.material = bahan; penggambar.setRenderTarget(ke); penggambar.render(adg, kam); };
    return {
      akhir: akhir.uniforms,
      ukuran(w, h, sampel) {
        utama && utama.dispose(); tingkat.forEach((t) => t.forEach((x) => x.dispose()));
        utama = new T.WebGLRenderTarget(w, h, { type: R.tipeHDR, samples: sampel, depthBuffer: true }); utama.texture.generateMipmaps = false;
        tingkat = [4, 10, 26].map((s) => [0, 1].map(() => { const t = new T.WebGLRenderTarget(Math.max(4, Math.round(w / s)), Math.max(4, Math.round(h / s)), { type: R.tipeHDR, depthBuffer: false }); t.texture.generateMipmaps = false; return t; }));
        akhir.uniforms.uUkur.value.set(w, h);
      },
      get target() { return utama; },
      selesai(ke = null) {
        let dari = utama;
        tingkat.forEach(([a, b], i) => {
          sub.uniforms.uA.value = dari.texture; sub.uniforms.uP.value.set(1 / a.width, 1 / a.height); sub.uniforms.uAmbang.value = i ? 0 : 1.0; gambar(sub, a);
          for (let n = 0; n < (i ? 2 : 1); n++) {
            kabur.uniforms.uA.value = a.texture; kabur.uniforms.uP.value.set(1 / a.width, 0); gambar(kabur, b);
            kabur.uniforms.uA.value = b.texture; kabur.uniforms.uP.value.set(0, 1 / a.height); gambar(kabur, a);
          }
          dari = a; akhir.uniforms['uB' + i].value = a.texture;
        });
        akhir.uniforms.uA.value = utama.texture; gambar(akhir, ke);
      },
    };
  };
})();
