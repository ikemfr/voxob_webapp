  // ===== VoxoB Photo: a path tracer for voxels, in the browser =====
  // Light is followed ray by ray through the grid: soft sun shadows, light bouncing between coloured walls, lamps that really
  // light the room, glass, a floor that reflects, and a lens with focus. The picture starts grainy and clears up while the view
  // stands still; a filter that knows every face keeps even the first moments readable. It draws on the same canvas as the
  // editor, so the PNG export and everything else that reads the canvas get the photo.
  (() => {
    const TXT = {
      en: { on: 'Photo', tip: 'Photo mode (P): traces real light through your model.\nDrag to look around, tap something to focus on it.', time: 'Hour', exp: 'Exposure', dof: 'Lens blur', floor: 'Floor reflection', gloss: 'Shine', lamp: 'Lamps', save: 'Save photo', size: 'Size', s0: 'As on screen', busy: (p) => `Developing… ${p}%`, stop: 'Stop', close: 'Close photo mode', no: 'This browser cannot run photo mode (WebGL 2 is needed).', focus: 'Tap the model to focus', done: 'Photo saved', rays: (n) => `${n} rays per pixel`, look: 'Look', looks: ['Natural', 'Film', 'Toy', 'Mono', 'Dream'] },
      ja: { on: '写真', tip: '写真モード（P）：作品の中を本物の光が通ります。\nドラッグで見回す、タップした所にピント。', time: '時刻', exp: '明るさ', dof: 'ボケ', floor: '床の映り込み', gloss: 'つや', lamp: '灯り', save: '写真を保存', size: '大きさ', s0: '画面のまま', busy: (p) => `現像中… ${p}%`, stop: '中止', close: '写真モードを閉じる', no: 'このブラウザでは写真モードを使えません（WebGL 2 が必要です）。', focus: 'タップした所にピントが合います', done: '写真を保存しました', rays: (n) => `1画素に光線 ${n} 本`, look: '仕上げ', looks: ['自然', 'フィルム', 'ミニチュア', 'モノクロ', '夢'] },
    };
    Object.keys(I18N).forEach(l => { if (I18N[l].PH) TXT[l] = I18N[l].PH });
    const t = (k) => (TXT[lang] || TXT.en)[k] ?? TXT.en[k];

    const P = { on: false, n: 0, max: 600, exp: 1, dof: 0, floor: .25, gloss: .15, lamp: 1, look: 0, focus: null };
    const PU = {   // the sky's uniforms are shared with the live view
      uZen: LU.uZen, uHor: LU.uHor, uSunDir: LU.uSunDir, uSunCol: LU.uSunCol, uFloor: LU.uFloor, uStar: LU.uStar, uCloud: LU.uCloud, uTime: LU.uTime, uSkyCol: LU.uSkyCol, uGndCol: LU.uGndCol, uMid: LU.uMid, uFade: LU.uFade,
      tV: { value: null }, tB: { value: null }, tL: { value: null }, uPk: { value: 256 }, uNL: { value: 0 }, uLW: { value: 1 }, uDim: { value: new THREE.Vector3(1, 1, 1) }, uRes: { value: new THREE.Vector2() }, uSeed: { value: 0 }, uN: { value: 1 }, tPrev: { value: null },
      uCam: { value: new THREE.Vector3() }, uR: { value: new THREE.Vector3() }, uU: { value: new THREE.Vector3() }, uF: { value: new THREE.Vector3() }, uLens: { value: 0 }, uFocus: { value: 10 }, uFG: { value: 0 }, uGloss: { value: 0 }, uLamp: { value: 1 }, uFA: { value: new THREE.Vector3(.5, .5, .5) }, uHasFloor: { value: 1 },
    };
    const TRACE = `
      precision highp int; precision highp sampler3D; varying vec2 vU;
      ${GLSL_SKY}
      uniform sampler3D tV, tB; uniform sampler2D tL, tPrev; uniform float uPk, uNL, uLW, uSeed, uN, uLens, uFocus, uFG, uGloss, uLamp, uHasFloor; uniform vec3 uDim, uCam, uR, uU, uF, uSkyCol, uGndCol, uFA, uMid; uniform vec2 uRes, uFade;
      uint rs; uint pcg() { rs = rs * 747796405u + 2891336453u; uint w = ((rs >> ((rs >> 28u) + 4u)) ^ rs) * 277803737u; return (w >> 22u) ^ w; } float rnd() { return float(pcg() >> 8u) / 16777216.; }
      // walk the grid from cell to cell; empty 8³ blocks are crossed in one step. Returns 0 nothing, 1 a surface, 2 a mirror-like glass surface
      int march(vec3 ro, vec3 rd, float tMax, bool shadow, inout vec3 thr, out float t, out vec3 n, out vec4 c) {
        ivec3 dim = ivec3(uDim); rd += vec3(lessThan(abs(rd), vec3(1e-6))) * 1e-6; vec3 inv = 1. / rd, a = -ro * inv, b = (uDim - ro) * inv, mn = min(a, b), mx = max(a, b); float t0 = max(max(mn.x, mn.y), mn.z), t1 = min(min(mx.x, mx.y), min(mx.z, tMax));
        t = 0.; n = -rd; c = vec4(0.); if (t1 <= max(t0, 0.)) return 0; int ax = -1; if (t0 > 0.) { t = t0; ax = t0 == mn.x ? 0 : t0 == mn.y ? 1 : 2; }
        vec3 p = ro + rd * t; ivec3 cell = clamp(ivec3(floor(p)), ivec3(0), dim - 1); if (ax >= 0) cell[ax] = rd[ax] > 0. ? 0 : dim[ax] - 1; float ing = 0.; vec3 up = vec3(greaterThan(rd, vec3(0.)));
        for (int i = 0; i < 700; i++) {
          int s = texelFetch(tB, cell >> 3, 0).r == 0. ? 8 : 1;
          if (s == 1) { vec4 v = texelFetch(tV, cell, 0);
            if (v.a > .45) { c = v; if (ax >= 0) { n = vec3(0.); n[ax] = -sign(rd[ax]); } return 1; }
            if (v.a > 0.) { float al = v.a * 2.2; if (abs(ing - al) > .004) { vec3 g = pow(v.rgb, vec3(2.2)); vec3 nn = -rd; if (ax >= 0) { nn = vec3(0.); nn[ax] = -sign(rd[ax]); }
                if (shadow) thr *= mix(vec3(1.), g, .6) * (1. - al * .85);
                else { float cs = clamp(-dot(nn, rd), 0., 1.), fr = .03 + .97 * pow(1. - cs, 5.); if (rnd() < fr) { n = nn; c = v; return 2; } if (rnd() < al * al) { n = nn; c = vec4(v.rgb, .5); return 1; } thr *= mix(vec3(1.), g, .6); } } ing = al; }
            else ing = 0.; }
          ivec3 lo = (cell / s) * s; vec3 tt = (vec3(lo) + up * float(s) - ro) * inv; float tn = min(min(tt.x, tt.y), tt.z); ax = tn == tt.x ? 0 : tn == tt.y ? 1 : 2; t = max(t, tn); if (t >= t1 && t >= tMax) return 0;
          if (s > 1) { p = ro + rd * t; cell = clamp(ivec3(floor(p)), lo, lo + s - 1); } cell[ax] = rd[ax] > 0. ? lo[ax] + s : lo[ax] - 1;
          if (cell[ax] < 0 || cell[ax] >= dim[ax]) return 0;
        } return 0; }
      vec3 basis(vec3 n, vec3 d) { float s = n.z >= 0. ? 1. : -1., a = -1. / (s + n.z), b = n.x * n.y * a; return d.x * vec3(1. + s * n.x * n.x * a, s * b, -s * n.x) + d.y * vec3(b, s + n.y * n.y * a, -n.y) + d.z * n; }
      vec3 cosDir(vec3 n) { float r = rnd(), f = 6.2831853 * rnd(); return normalize(basis(n, vec3(sqrt(r) * cos(f), sqrt(r) * sin(f), sqrt(1. - r)))); }
      vec3 envL(vec3 d) { if (d.y < 0.) return uGndCol; return min(uSkyCol * skyBase(d) / (mix(uHor, uZen, .6) + .015), vec3(6.)); }
      float floorK(vec3 p) { return 1. - smoothstep(uFade.x, uFade.y, length(p.xz - uMid.xz)); }
      vec3 lampAt(vec3 p, vec3 n) {   // pick one lamp, near and bright ones more often
        vec4 best = vec4(0.); float sw = 0., bw = 0.; vec3 bq = p;
        for (int k = 0; k < 6; k++) { float i = floor(rnd() * uNL); vec4 L = texelFetch(tL, ivec2(int(mod(i, uLW)), int(i / uLW)), 0); vec3 q = L.xyz + vec3(rnd(), rnd(), rnd()), d = q - p; float r2 = max(dot(d, d), .7), w = max(dot(normalize(d), n), 0.) / r2 + 1e-7; sw += w; if (rnd() * sw < w) { best = L; bw = w; bq = q; } }
        vec3 d = bq - p; float r = length(d), nl = dot(d / r, n); if (nl <= 0.) return vec3(0.); d /= r; vec3 tr = vec3(1.), nn; float th; vec4 c; int h = march(p, d, r + 1., true, tr, th, nn, c); if (h != 1 || c.a < .9 || th < r - 2.4) return vec3(0.);
        float cb = best.w; vec3 e = pow(vec3(floor(cb / 65536.), floor(mod(cb / 256., 256.)), mod(cb, 256.)) / 255., vec3(2.)); return e * tr * (nl / max(r * r, .7)) * (sw / 6. / bw) * uNL * 6. * uLamp; }
      vec3 path(vec3 ro, vec3 rd) {
        vec3 L = vec3(0.), thr = vec3(1.); bool spec = true;
        for (int b = 0; b < 5; b++) {
          float t; vec3 n; vec4 c; vec3 tin = thr; int h = march(ro, rd, 1e5, false, thr, t, n, c); bool fl = false;
          if (uHasFloor > .5 && rd.y < 0. && ro.y > 0.) { float tf = -ro.y / rd.y; if (h == 0 || tf < t - 1e-4) { vec3 q = ro + rd * tf; if (rnd() < floorK(q)) { h = 1; t = tf; n = vec3(0., 1., 0.); fl = true; } else h = 0; } }
          if (h == 0) { L += thr * (spec ? skyFull(rd) : envL(rd)); break; }
          vec3 p = ro + rd * t + n * 2e-3; float cs = clamp(-dot(n, rd), 0., 1.);
          if (h == 2) { rd = reflect(rd, n); rd = normalize(rd + (vec3(rnd(), rnd(), rnd()) - .5) * .03); ro = p; continue; }
          vec3 alb = fl ? uFA : pow(c.rgb, vec3(2.2)) * .97;
          if (!fl && c.a > .9) { if (spec) L += thr * (alb * 1.9 + .12 * alb.g); break; }
          float F = fl ? uFG * (.12 + .88 * pow(1. - cs, 3.)) : uGloss * (.05 + .95 * pow(1. - cs, 4.));
          if (rnd() < F) { rd = reflect(rd, n); vec3 j = (vec3(rnd(), rnd(), rnd()) - .5) * (fl ? .035 : .06); rd = normalize(rd + j); if (dot(rd, n) <= 0.) rd = reflect(rd, n); ro = p; spec = true; continue; }
          thr *= alb; vec3 sd = normalize(uSunDir + (vec3(rnd(), rnd(), rnd()) - .5) * .055); float nl = dot(sd, n);
          if (nl > 0. && uSunCol.x + uSunCol.y > .002) { vec3 tr = vec3(1.), nn; float th; vec4 cc; if (march(p, sd, 1e5, true, tr, th, nn, cc) == 0) L += thr * uSunCol * nl * tr; }
          if (uNL > .5) L += thr * lampAt(p, n);
          rd = cosDir(n); ro = p; spec = false; float q = max(thr.x, max(thr.y, thr.z)); if (b > 1) { if (rnd() > q) break; thr /= max(q, .05); }
        } return min(L, vec3(5.)); }`;
    const quadV = 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }';
    const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: quadV, fragmentShader: fs, depthTest: false, depthWrite: false });
    let mTrace = null, mGuide, mDen, mShow, vol = null, volVer = -1, set = null, key = '', movedAt = 0, strips = 1, strip = 0, lastT = 0, busy = null, glOK = GL2, FT = 0;
    // which float pictures this device can draw into: 32 bits, else 16 (older phones), else no photo mode
    P.retry = (kind) => { P.half = kind === 'half'; FT = 0; for (const o of sets.values()) o.forEach(r => r.dispose()); sets.clear(); key = '' };
    function floats() { if (FT || !GL2) return FT; const g = ren.getContext(); g.getExtension('EXT_color_buffer_float'); g.getExtension('EXT_color_buffer_half_float'); const old = ren.getRenderTarget(); for (const ty of P.half ? [THREE.HalfFloatType] : [THREE.FloatType, THREE.HalfFloatType]) { const r = new THREE.WebGLRenderTarget(2, 2, { type: ty, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false }); ren.setRenderTarget(r); const good = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE; ren.setRenderTarget(old); r.dispose(); if (good) { FT = ty; break } } PU.uPk.value = FT === THREE.HalfFloatType ? 44 : 256; P.max = FT === THREE.HalfFloatType ? Math.min(P.max, 300) : P.max; return FT }
    function mats() {
      if (mTrace) return; floats();
      mTrace = mk(`${TRACE}
        void main() { ivec2 px = ivec2(gl_FragCoord.xy); rs = uint(px.x) * 1973u + uint(px.y) * 9277u + uint(uSeed) * 26699u + 1u; pcg(); pcg();
          vec2 s = (gl_FragCoord.xy - .5 + vec2(rnd(), rnd())) / uRes * 2. - 1.; vec3 rd = uF + uR * s.x + uU * s.y, ro = uCam;
          if (uLens > 0.) { float a = 6.2831853 * rnd(), r = sqrt(rnd()) * uLens; vec3 q = ro + rd * uFocus; ro += normalize(uR) * cos(a) * r + normalize(uU) * sin(a) * r; rd = q - ro; }
          vec3 c = path(ro, normalize(rd)); vec3 o = texelFetch(tPrev, px, 0).rgb; gl_FragColor = vec4(uN < 1.5 ? c : o + (c - o) / uN, 1.); }`, PU);
      mGuide = mk(`${TRACE}
        void main() { rs = 1u; vec2 s = gl_FragCoord.xy / uRes * 2. - 1.; vec3 rd = normalize(uF + uR * s.x + uU * s.y), thr = vec3(1.), n; float t; vec4 c; int h = march(uCam, rd, 1e5, true, thr, t, n, c); vec3 a = c.rgb; float id = 0.;
          if (h == 1) { id = c.a > .9 ? 9. : 1. + dot(step(.5, abs(n)), vec3(0., 1., 2.)) * 2. + step(0., n.x + n.y + n.z); }
          if (uHasFloor > .5 && rd.y < 0. && uCam.y > 0.) { float tf = -uCam.y / rd.y; if (h == 0 || tf < t) { t = tf; id = floorK(uCam + rd * tf) > .02 ? 8. : 0.; a = pow(uFA, vec3(1. / 2.2)); } }
          if (id == 0. || id == 9.) a = vec3(1.); gl_FragColor = vec4(id, t, floor(a.r * (uPk - 1.)) + floor(a.g * (uPk - 1.)) * uPk, a.b); }`, PU);
      mDen = mk(`varying vec2 vU; uniform sampler2D t0, tG; uniform vec2 uRes; uniform float uPk, uStep, uSig, uDemod, uFirst, uLast; uniform vec3 uCam, uR, uU, uF;
        vec3 alb(vec4 g) { if (uDemod < .5) return vec3(1.); return pow(vec3(mod(g.z, uPk) / (uPk - 1.), floor(g.z / uPk) / (uPk - 1.), g.w), vec3(2.2)) + .02; }
        vec3 pos(vec2 px, float t) { vec2 s = px / uRes * 2. - 1.; return uCam + normalize(uF + uR * s.x + uU * s.y) * t; }
        vec3 get(ivec2 q, vec4 g) { vec3 c = texelFetch(t0, q, 0).rgb; return uFirst > .5 ? c / alb(g) : c; }
        void main() { ivec2 px = ivec2(gl_FragCoord.xy), mx = ivec2(uRes) - 1; vec4 g = texelFetch(tG, px, 0); vec3 c = get(px, g);
          if (uFirst > .5 && g.x > .5 && g.x < 8.5) {   // a lone speck is brought into the range of its neighbours before it can spread
            float lo = 1e9, hi = 0., se = 0., m = 0., l = dot(c, vec3(.3, .6, .1)); for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { ivec2 q = px + ivec2(i, j); if (i == 0 && j == 0 || q.x < 0 || q.y < 0 || q.x > mx.x || q.y > mx.y) continue; vec4 h = texelFetch(tG, q, 0); if (abs(h.x - g.x) > .5) continue; float v = dot(get(q, h), vec3(.3, .6, .1)); m++; lo = min(lo, v); if (v > hi) { se = hi; hi = v; } else se = max(se, v); }
            if (m > 2.5) c *= clamp(l, lo, se) / max(l, 1e-5); }
          if (g.x > .5 && g.x < 8.5) { vec3 P = pos(gl_FragCoord.xy, g.y), n = g.x > 7.5 ? vec3(0., 1., 0.) : vec3(g.x < 2.5, g.x > 2.5 && g.x < 4.5, g.x > 4.5), s = c * .25; float w = .25, l0 = dot(c, vec3(.3, .6, .1));
            for (int j = -1; j <= 1; j++) for (int i = -1; i <= 1; i++) { if (i == 0 && j == 0) continue; ivec2 q = px + ivec2(i, j) * int(uStep); if (q.x < 0 || q.y < 0 || q.x > mx.x || q.y > mx.y) continue; vec4 h = texelFetch(tG, q, 0); if (abs(h.x - g.x) > .5) continue;
              vec3 v = get(q, h); float k = (i == 0 || j == 0) ? .125 : .0625, d = abs(dot(n, pos(vec2(q) + .5, h.y) - P)), l = dot(v, vec3(.3, .6, .1)); k *= exp(-d * 1.6 - abs(l - l0) / (uSig * (.25 + l0)));
              s += v * k; w += k; } c = s / w; }
          gl_FragColor = vec4(uLast > .5 ? c * alb(g) : c, 1.); }`, { t0: { value: null }, tG: { value: null }, uRes: PU.uRes, uPk: PU.uPk, uStep: { value: 1 }, uSig: { value: 1 }, uDemod: { value: 1 }, uFirst: { value: 0 }, uLast: { value: 0 }, uCam: PU.uCam, uR: PU.uR, uU: PU.uU, uF: PU.uF });
      mShow = mk(`varying vec2 vU; uniform sampler2D tA, tD; uniform float uMix, uExp, uLook; ${GLSL_OUT}
        void main() { vec3 c = mix(texture2D(tA, vU).rgb, texture2D(tD, vU).rgb, uMix) * uExp; float l = dot(c, vec3(.25, .65, .1)); vec2 q = vU - .5; float v = dot(q, q);
          if (uLook > .5 && uLook < 1.5) { c = mix(vec3(l), c, .92); c = c * (1. + .18 * c) / (1. + .28 * c * c) * 1.04; c = mix(c, c * vec3(1.07, 1.0, .9) + vec3(0., .004, .014), .8) * (1. - .75 * v); }
          else if (uLook > 1.5 && uLook < 2.5) { c = max(mix(vec3(l), c, 1.32), 0.) * 1.05 * (1. - .5 * v); }
          else if (uLook > 2.5 && uLook < 3.5) { c = vec3(pow(l, 1.12)) * vec3(1.04, 1., .95) * (1. - .8 * v); }
          else if (uLook > 3.5) { c = mix(c, vec3(1., .82, .9) * (l * .9 + .12), .28) + .03; c = mix(c, vec3(.75, .72, 1.) * l * 1.2 + .08, .18); }
          vec3 o = outC(c); if (uLook > .5 && uLook < 1.5) o += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .03; gl_FragColor = vec4(o + dith(gl_FragCoord.xy), 1.); }`, { tA: { value: null }, tD: { value: null }, uMix: { value: 0 }, uExp: { value: 1 }, uLook: { value: 0 } });
    }
    // the model as textures: colour and kind per voxel, which 8³ blocks hold anything, and the list of lamps
    function volume() {
      flushMesh(); if (volVer === meshVer && vol) return; if (vol) vol.forEach(x => x && x.dispose()); volVer = meshVer; const N = occ.length, a = new Uint8Array(N * 4), bw = Math.ceil(W / 8), bh = Math.ceil(H / 8), bd = Math.ceil(D / 8), br = new Uint8Array(bw * bh * bd), lamps = [], open = (x, y, z) => !inB(x, y, z) || occ[x + W * (y + H * z)] < 255;
      for (let z = 0, i = 0; z < D; z++) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++, i++) { const o = occ[i]; if (!o) continue; const c = colI[i], j = i * 4; a[j] = c >> 16; a[j + 1] = (c >> 8) & 255; a[j + 2] = c & 255; br[(x >> 3) + bw * ((y >> 3) + bh * (z >> 3))] = 255;
        if (o < 255) a[j + 3] = Math.max(1, Math.round(o * .45)); else if (glowI.has(c)) { a[j + 3] = 255; if (open(x + 1, y, z) || open(x - 1, y, z) || open(x, y + 1, z) || open(x, y - 1, z) || open(x, y, z + 1) || open(x, y, z - 1)) lamps.push(x, y, z, c) } else a[j + 3] = 160 }
      const t3 = (d, w, h, dd, f) => { const q = new THREE.DataTexture3D(d, w, h, dd); q.format = f; q.type = THREE.UnsignedByteType; q.minFilter = q.magFilter = THREE.NearestFilter; q.unpackAlignment = 1; q.needsUpdate = true; return q };
      const nl = lamps.length / 4, lw = Math.min(1024, Math.max(1, nl)), lh = Math.max(1, Math.ceil(nl / lw)), la = new Float32Array(lw * lh * 4); la.set(lamps); const lt = new THREE.DataTexture(la, lw, lh, THREE.RGBAFormat, THREE.FloatType); lt.minFilter = lt.magFilter = THREE.NearestFilter; lt.needsUpdate = true;
      vol = [t3(a, W, H, D, THREE.RGBAFormat), t3(br, bw, bh, bd, THREE.RedFormat), lt]; PU.tV.value = vol[0]; PU.tB.value = vol[1]; PU.tL.value = lt; PU.uNL.value = nl; PU.uLW.value = lw; PU.uDim.value.set(W, H, D);
    }
    const sets = new Map();
    function targets(w, h) { const k = w + 'x' + h; let s = sets.get(k); if (!s) { if (sets.size > 2) { const [k0, o] = sets.entries().next().value; o.forEach(r => r.dispose()); sets.delete(k0) } const o = { type: floats(), format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false, stencilBuffer: false }, d = { ...o, type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      s = [new THREE.WebGLRenderTarget(w, h, o), new THREE.WebGLRenderTarget(w, h, o), new THREE.WebGLRenderTarget(w, h, o), new THREE.WebGLRenderTarget(w, h, d), new THREE.WebGLRenderTarget(w, h, d)]; s.w = w; s.h = h; sets.set(k, s) } return s }
    function camera(c) {
      c.updateMatrixWorld(); const e = c.matrixWorld.elements, th = Math.tan(c.fov * Math.PI / 360); PU.uCam.value.setFromMatrixPosition(c.matrixWorld); PU.uR.value.set(e[0], e[1], e[2]).multiplyScalar(th * c.aspect); PU.uU.value.set(e[4], e[5], e[6]).multiplyScalar(th); PU.uF.value.set(-e[8], -e[9], -e[10]);
      PU.uLens.value = P.dof * P.dof * Math.max(W, D) * .045; const f = P.focus || new THREE.Vector3(W / 2, H * .3, D / 2); PU.uFocus.value = Math.max(.5, f.clone().sub(PU.uCam.value).dot(PU.uF.value)); PU.uFG.value = P.floor; PU.uGloss.value = P.gloss; PU.uLamp.value = P.lamp * (.6 + .4 * LU.uStar.value); PU.uHasFloor.value = stage.visible ? 1 : 0;
      const L = LU.uSkyCol.value, S = LU.uSunCol.value, y = Math.max(0, LU.uSunDir.value.y), F = LU.uFloor.value; PU.uFA.value.set(Math.min(.85, F.x / (L.x + S.x * y + .02)), Math.min(.85, F.y / (L.y + S.y * y + .02)), Math.min(.85, F.z / (L.z + S.z * y + .02)));
    }
    const sig = (c) => c.matrixWorld.elements.map(v => v.toFixed(4)).join() + c.aspect.toFixed(3) + [volVer, P.dof, P.floor, P.gloss, P.lamp, P.focus ? P.focus.toArray() : '', LIGHT.t, LIGHT.env, LIGHT.plain, bg.c1].join();
    const quad = (m, target) => { BLOOM.quad.material = m; ren.setRenderTarget(target); ren0(BLOOM.scn, BLOOM.cam) };
    const show = (m) => { BLOOM.quad.material = m; ren.setRenderTarget(null); ren0(BLOOM.scn, BLOOM.cam) };
    // one slice of work: part of a sample, then the filtered picture so far
    function step(c, w, h, ks) {
      const s = set = targets(w, h); PU.uRes.value.set(w, h);
      if (P.n === 0 && strip === 0) { quad(mGuide, s[2]) }
      const y0 = Math.floor(h * strip / ks), y1 = Math.floor(h * (strip + 1) / ks); PU.uN.value = P.n + 1; PU.uSeed.value = (P.n * 7919 + 13) % 65521; PU.tPrev.value = s[0].texture;
      s[1].scissorTest = true; s[1].scissor.set(0, y0, w, y1 - y0); const ac = ren.autoClear; ren.autoClear = false; quad(mTrace, s[1]); ren.autoClear = ac; s[1].scissorTest = false;
      if (++strip >= ks) { strip = 0; P.n++; const a = s[0]; s[0] = s[1]; s[1] = a; return true } return false;
    }
    function develop() {   // filter and put on the canvas
      const s = set, den = P.n < 260 ? Math.min(1, (260 - P.n) / 120) : 0, U = mDen.uniforms; let src = s[0];
      if (den > 0) { const lens = P.dof > 0, it = lens ? 3 : 5; U.tG.value = s[2].texture; U.uDemod.value = lens ? 0 : 1; U.uSig.value = (lens ? 1.2 : 2.6) * (PU.uNL.value ? 1 + 2.5 * LU.uStar.value : 1) / Math.sqrt(P.n); /* many small lamps at night are the noisiest light */ for (let i = 0; i < it; i++) { U.t0.value = src.texture; U.uStep.value = [1, 2, 4, 8, 16][i]; U.uFirst.value = i === 0 ? 1 : 0; U.uLast.value = i === it - 1 ? 1 : 0; const d = s[3 + (i & 1)]; quad(mDen, d); src = d } }
      const m = mShow.uniforms; m.tA.value = s[0].texture; m.tD.value = src.texture; m.uMix.value = den; m.uExp.value = P.exp; m.uLook.value = P.look; show(mShow);
      if (GLOW.size) { flushMesh(); bloom(cam) }
    }
    const live = ren.render;
    ren.render = (s, c) => {
      if (!P.on || s !== scn || busy) return busy && s === scn ? undefined : live(s, c);
      const now = performance.now(); mats(); volume(); if (shDirty) fitSun(); camera(c); const k = sig(c); if (k !== key) { key = k; movedAt = now; P.n = 0; strip = 0; strips = 1 }
      const sz = ren.getDrawingBufferSize(new THREE.Vector2()), moving = now - movedAt < 220, q = moving ? .5 : 1; if (P.lo !== moving) { P.lo = moving; P.n = 0; strip = 0; strips = moving ? 1 : P.ks || 1 }
      // keep the page answering: a sample is cut into as many strips as this device needs
      const dt = now - lastT; lastT = now; if (P.n > 0 && !moving && dt < 1000) { if (dt > 60 && strips < 24) strips = Math.ceil(strips * 1.6); else if (dt < 22 && strips > 1 && strip === 0) strips--; P.ks = strips }
      if (P.n < P.max && step(c, Math.max(8, Math.round(sz.x * q)), Math.max(8, Math.round(sz.y * q)), strips) || P.n === 1 || P.fresh) { if (P.n) develop(); P.fresh = false }
      if (P.n < P.max) needR = true; if (P.ui) P.ui();
    };

    // ---------- the panel ----------
    const box = document.createElement('div'); box.id = 'phB'; box.innerHTML = `<div class="phr" id="phS"></div><div class="phl" id="phL"></div><div class="phb"><select class="hsel" id="phZ"></select><button class="phgo" id="phGo"></button><button class="phx" id="phX">✕</button></div><div class="phn"><i id="phP"></i><span id="phN"></span></div>`;
    const pad = document.createElement('div'); pad.id = 'phPad'; $('v3').appendChild(pad); $('v3').appendChild(box);
    const SL = [['time', 0, 24, .1, () => LIGHT.t, (v) => { LIGHT.env = 'sky'; LIGHT.t = v; applyLight(); if (window.onLight) onLight() }], ['exp', .4, 2.2, .02, () => P.exp, (v) => { P.exp = v; P.fresh = true }], ['dof', 0, 1, .02, () => P.dof, (v) => P.dof = v], ['floor', 0, 1, .02, () => P.floor, (v) => P.floor = v], ['gloss', 0, 1, .02, () => P.gloss, (v) => P.gloss = v], ['lamp', 0, 3, .05, () => P.lamp, (v) => P.lamp = v]];
    const SIZES = [['s0', 0, 0], ['1920×1080', 1920, 1080], ['1080×1920', 1080, 1920], ['2048×2048', 2048, 2048], ['3840×2160', 3840, 2160]];
    function ui() {
      const s = $('phS'); s.innerHTML = ''; SL.forEach(([id, a, b, st, get, setv]) => { const l = document.createElement('label'); l.innerHTML = `<span>${t(id)}</span><input type="range" min="${a}" max="${b}" step="${st}" data-ph="${id}">`; const r = l.querySelector('input'); r.value = get(); r.oninput = () => { setv(+r.value); needR = true }; s.appendChild(l) });
      const k = $('phL'); k.innerHTML = ''; t('looks').forEach((n, i) => { const b = document.createElement('button'); b.textContent = n; b.classList.toggle('on', P.look === i); b.setAttribute('aria-pressed', String(P.look === i)); b.onclick = () => { P.look = i; P.fresh = true; needR = true; ui(); snd('click') }; k.appendChild(b) });
      const z = $('phZ'), v = z.value; z.innerHTML = ''; SIZES.forEach(([n, sw], i) => { if (sw > 3000 && matchMedia('(pointer: coarse)').matches) return; /* half a gigabyte of buffers: not on a phone */ const o = document.createElement('option'); o.value = i; o.textContent = i ? n : t('s0'); z.appendChild(o) }); z.value = v || '0'; z.setAttribute('aria-label', t('size')); $('phGo').textContent = busy ? t('stop') : '📸 ' + t('save'); $('phX').setAttribute('aria-label', t('close')); pad.setAttribute('aria-label', t('focus'));
    }
    P.ui = () => { if (busy) return; $('phP').style.width = Math.min(100, Math.sqrt(P.n / 400) * 100) + '%'; $('phN').textContent = P.n < 4 ? t('focus') : t('rays')(P.n) };
    function toggle(v) {
      if (v === P.on) return; if (v && !(glOK && floats())) { alert(t('no')); return } if (v && playing) togPlay(); if (v && LIGHT.q < 1) { LIGHT.q = 2; applyLight() }
      P.on = v; document.body.classList.toggle('photo', v); if (window.VoxoBSmooth) VoxoBSmooth.suspend(v); key = ''; P.n = 0; P.lo = null; needR = true; clearGhost(); if (window.VoxoBDock) VoxoBDock.sync();
      if (v) { P.focus = null; ui(); snd('gen') } else { snd('click'); sets.forEach(s => s.forEach(r => r.dispose())); sets.clear(); if (vol) { vol.forEach(x => x.dispose()); vol = null } }
      onR();
    }
    $('phX').onclick = () => busy ? busy.stop() : toggle(false);
    // save at any size: the renderer is resized, the picture traced to the end, saved, and the view put back
    async function save(w, h, spp = 220) {
      if (busy) { busy.stop(); return null } let stop = false; const cvs = [c3.width, c3.height], pr = ren.getPixelRatio(), as = cam.aspect; busy = { stop: () => stop = true }; ui();
      try {
        mats(); volume(); if (shDirty) fitSun(); if (w) { ren.setPixelRatio(1); ren.setSize(w, h, false); cam.aspect = w / h; if (w / h < as) cam.fov = 45 * Math.min(1.5, Math.pow(as / (w / h), .45)); cam.updateProjectionMatrix() } else { w = cvs[0]; h = cvs[1] } camera(cam); P.n = 0; strip = 0; let ks = Math.max(1, Math.round(w * h / 5e5)); let lt = performance.now();
        while (P.n < spp && !stop) { step(cam, w, h, ks); if (strip === 0 && (P.n < 8 || P.n % 6 === 0)) develop(); await new Promise(r => setTimeout(r, 0)); const n = performance.now(), d = n - lt; lt = n; if (strip === 0) ks = Math.max(1, Math.min(64, d > 90 ? Math.ceil(ks * 1.5) : d < 25 ? ks - 1 : ks)); $('phP').style.width = P.n / spp * 100 + '%'; $('phN').textContent = t('busy')(Math.round(P.n / spp * 100)) }
        if (stop) return null; develop(); const blob = await new Promise(r => c3.toBlob(r, 'image/png')); return stampBlob(blob);
      } finally { busy = null; cam.fov = 45; cam.aspect = as; ren.setPixelRatio(pr); onR(); key = ''; P.n = 0; needR = true; ui() }
    }
    $('phGo').onclick = async () => { const [, w, h] = SIZES[+$('phZ').value], b = await save(w, h); if (!b) return; const u = URL.createObjectURL(b), a = document.createElement('a'); a.href = u; a.download = exFn() + '-photo.png'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1e4); snd('done'); if (window.vxToast) vxToast('📸 ' + t('done'), '') };

    // ---------- looking around: drag turns, two fingers or the wheel zoom, right drag / shift moves, a tap sets the focus ----------
    function lookPad(el, onTap) {
      const ps = new Map(); let mv = 0, dist = 0, mid = null;
      const mean = () => { let x = 0, y = 0; ps.forEach(p => { x += p.x; y += p.y }); return { x: x / ps.size, y: y / ps.size } };
      const pan = (dx, dy) => { const r = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), u = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1); cTgt.addScaledVector(r, -dx * cD * .0016).addScaledVector(u, dy * cD * .0016) };
      el.addEventListener('contextmenu', e => e.preventDefault());
      el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId) } catch (x) { } ps.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (ps.size === 1) mv = 0; else mv = 99; mid = mean(); dist = 0 });
      el.addEventListener('pointermove', e => { const p = ps.get(e.pointerId); if (!p) return; const dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY; mv += Math.hypot(dx, dy); if (mv < 5) return;
        if (ps.size === 1) { if (e.buttons & 2 || e.shiftKey) pan(dx, dy); else { cT -= dx * .006; cP = Math.max(.05, Math.min(Math.PI - .05, cP - dy * .006)) } }
        else { const m = mean(), a = [...ps.values()], d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y); if (mid) pan(m.x - mid.x, m.y - mid.y); if (dist > 0) cD = Math.max(1.5, Math.min(1200, cD * dist / d)); dist = d; mid = m } uCam() });
      const up = (e) => { if (!ps.delete(e.pointerId)) return; dist = 0; mid = ps.size ? mean() : null; if (!ps.size && mv < 5 && e.type === 'pointerup' && onTap) onTap(e) }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
      el.addEventListener('wheel', e => { e.preventDefault(); cD = Math.max(1.5, Math.min(1200, cD * (e.deltaY > 0 ? 1.07 : .935))); uCam() }, { passive: false });
    }
    lookPad(pad, (e) => { const h = rayAt(e); if (!h) return; P.focus = h; if (!P.dof) { P.dof = .4; ui() } needR = true; snd('click') });
    // the point of the model (or floor) under the pointer
    function rayAt(e) { const r = c3.getBoundingClientRect(), rc = new THREE.Raycaster(); rc.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), cam); const h = voxRay(rc.ray), o = rc.ray.origin, d = rc.ray.direction; if (h) { const c = new THREE.Vector3(h.ex.x + .5, h.ex.y + .5, h.ex.z + .5), s = c.clone().sub(o).dot(d); return o.clone().addScaledVector(d, s) } return d.y < 0 ? o.clone().addScaledVector(d, -o.y / d.y) : null }
    const _sl = setLang; setLang = function (l) { _sl(l); ui() }; ui();
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && P.on) { busy ? busy.stop() : toggle(false) } });
    window.VoxoBPhoto = { P, toggle, save, lookPad, get on() { return P.on } };
  })();
