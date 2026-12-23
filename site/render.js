    // ===== RENDER CORE (site/render.js) =====
    // Voxels are drawn by one small shader: sun with soft shadows, a sky whose colours follow the time of day, darker corners
    // (ambient occlusion worked out per vertex), light that spreads from glowing colours, and a faint edge line per voxel.
    // Everything is worked out in linear light and turned back into screen colours at the end, so a picked colour in the sun
    // looks like the picked colour.
    const c3 = $('tc'), ren = new THREE.WebGLRenderer({ canvas: c3, antialias: true, preserveDrawingBuffer: true }); ren.setPixelRatio(Math.min(devicePixelRatio, 2)); ren.setClearColor(0x08090d, 1);
    const GL2 = ren.capabilities.isWebGL2;
    const scn = new THREE.Scene(), cam = new THREE.PerspectiveCamera(45, 1, .1, 500);
    const dl1 = new THREE.DirectionalLight(0xffffff, .7); scn.add(dl1); scn.add(dl1.target); scn.add(new THREE.AmbientLight(0xffffff, .65));   // the ambient light is only seen by previews and flying pieces
    dl1.castShadow = true; dl1.shadow.bias = -.0006; dl1.shadow.normalBias = .05; dl1.shadow.radius = 1.6; dl1.shadow.mapSize.set(2048, 2048); dl1.layers.enable(1);
    ren.shadowMap.enabled = true; ren.shadowMap.type = THREE.PCFShadowMap; ren.shadowMap.autoUpdate = false;
    const vG = new THREE.Group(); scn.add(vG); let gG = null; const bxG = new THREE.BoxGeometry(.96, .96, .96);

    // ---------- light: everything the view needs to know about the sky, set by applyLight() ----------
    // env 'sky': the hour (0–24) decides sun, colours and stars · env 'studio': neutral light in front of the chosen background colour
    // plain: no sky and no floor, just the background colour (used while a video is being composed)
    const LIGHT = { env: 'sky', t: 15, glow: 1, q: 2, plain: false };
    const GLOW = new Set();                                             // colours that shine, as '#rrggbb'
    const v3c = (a = 0, b = 0, c = 0) => ({ value: new THREE.Vector3(a, b, c) }), f1 = (v) => ({ value: v });
    const LU = { uSunDir: v3c(0, 1, 0), uSunCol: v3c(1, 1, 1), uSkyCol: v3c(.5, .5, .5), uGndCol: v3c(.3, .3, .3), uZen: v3c(), uHor: v3c(), uFloor: v3c(.5, .5, .5), uStar: f1(0), uCloud: f1(0), uTime: f1(0), uEdge: f1(.16),
      uLG: f1(null), uLGo: v3c(), uLGs: v3c(1, 1, 1), uBlk: f1(1), uGlowK: f1(1.6), uGlowOnly: f1(0), uFlat: f1(0), uFog: f1(0), uMid: v3c(), uFade: { value: new THREE.Vector2(20, 60) }, uPool: f1(0),
      uPt: { value: new THREE.Vector4(0, 0, 0, 0) }, uPtC: v3c(1, .7, .4) };   // one moving light (a torch, the flash of a blast): position and strength, colour
    const LL = THREE.UniformsUtils.clone(THREE.UniformsLib.lights);
    const GLSL_SKY = `
      uniform vec3 uZen, uHor, uSunDir, uSunCol, uFloor; uniform float uStar, uCloud, uTime;
      float h21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
      float vnoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(h21(i), h21(i + vec2(1., 0.)), f.x), mix(h21(i + vec2(0., 1.)), h21(i + vec2(1., 1.)), f.x), f.y); }
      vec3 skyBase(vec3 d) {
        float h = max(d.y, 0.); vec3 c = mix(uHor, uZen, 1. - exp(-h * 3.4));
        float s = max(dot(d, uSunDir), 0.); c += uSunCol * (pow(s, 6.) * .09 * (1. - .6 * h) + pow(s, 70.) * .22) * step(.001, uCloud + uStar);
        return d.y < 0. ? mix(c, uFloor, 1. - exp(d.y * 5.)) : c;
      }
      vec3 skyFull(vec3 d) {
        vec3 c = skyBase(d); if (d.y <= 0.) return c;
        float s = dot(d, uSunDir);
        if (uCloud > 0.) { vec2 p = d.xz / (d.y + .12) * 1.5 + uTime * .01; float n = vnoise(p) * .5 + vnoise(p * 2.1 + 7.) * .27 + vnoise(p * 4.3 + 3.) * .15 + vnoise(p * 8.7) * .08;
          float k = smoothstep(.52, .8, n) * uCloud * smoothstep(.02, .22, d.y); c = mix(c, uHor * .55 + uSunCol * (.38 + .5 * pow(max(s, 0.), 5.)) + .05, k * .8); }
        if (uStar > 0.) { vec3 q = d * 90.; vec3 i = floor(q); float r = h21(i.xy + i.z * 17.3); vec3 f = fract(q) - .5; c += uStar * step(.985, r) * smoothstep(.34, .0, length(f)) * vec3(.75, .85, 1.) * (.4 + 6. * (r - .985) / .015 * .2) * smoothstep(0., .25, d.y); }
        c += uSunCol * smoothstep(.9988, .9994, s) * (uStar > .5 ? 2. : 5.) * step(.001, uCloud + uStar);
        return c;
      }`;
    const GLSL_OUT = `
      vec3 outC(vec3 c) { vec3 hi = .8 + .2 * (1. - exp(-(c - .8) / .2)); c = mix(c, hi, step(vec3(.8), c)); return pow(max(c, 0.), vec3(1. / 2.2)); }
      float dith(vec2 p) { return (fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453) - .5) / 255.; }`;
    const GLSL_LIT = `
      ${GL2 ? 'precision highp sampler3D; uniform sampler3D uLG;' : ''}
      uniform vec3 uSkyCol, uGndCol, uLGo, uLGs, uPtC; uniform vec4 uPt; uniform float uBlk, uFlat;
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      vec4 gridAt(vec3 p) { vec4 g = vec4(0., 0., 0., 1.);
        ${GL2 ? 'vec3 q = (p - uLGo) / uLGs; vec3 e = smoothstep(vec3(0.), .5 / uLGs * 4., min(q, 1. - q)); float k = e.x * e.z * step(0., q.y) * step(q.y, 1.); if (k > 0. && uLGs.x > 1.) { g = texture(uLG, q); g.rgb *= 2. * k; g.a = mix(1., g.a, k); }' : ''}
        return g; }
      vec3 lightAt(vec3 p, vec3 n, float ao) {
        if (uFlat > .5) return vec3(.62 + .3 * n.y + .1 * n.z);
        vec3 pt = vec3(0.); if (uPt.w > 0.) { vec3 d = uPt.xyz - p; float r2 = dot(d, d); pt = uPtC * uPt.w * (.25 + .75 * max(dot(n, d) / sqrt(r2 + .01), 0.)) / (1. + r2 * .06); }
        vec4 g = gridAt(p + n * .55); float nl = max(dot(n, uSunDir), 0.), sh = nl > 0. ? getShadowMask() : 1.;
        return mix(uGndCol, uSkyCol, n.y * .5 + .5) * ao * g.a + uSunCol * nl * sh * mix(1., ao, .3) + g.rgb * uBlk * (.4 + .6 * ao) + pt * ao;
      }`;
    const VS_LIT = `
      attribute vec4 aC; attribute vec4 aN; attribute float aG; varying vec4 vC;
      #ifdef INSTV
        attribute vec4 iC;
      #endif
      varying vec4 vN; varying vec3 vP;
      #include <common>
      #include <shadowmap_pars_vertex>
      void main() {
        vec4 lp = vec4(position, 1.);
        #if defined(SMOOTHV)
          vC = vec4(color, aG); vN = vec4(normal, 1.); vec3 nn = normal;
        #elif defined(INSTV)
          lp = instanceMatrix * lp; vC = iC; vec3 nn = normalize(mat3(instanceMatrix) * normal + 1e-6); vN = vec4(nn, 1.);
        #else
          vC = aC; vN = aN; vec3 nn = aN.xyz;
        #endif
        vec3 transformedNormal = normalMatrix * nn; vec4 worldPosition = modelMatrix * lp; vP = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
        #include <shadowmap_vertex>
      }`;
    const FS_LIT = `
      varying vec4 vC; varying vec4 vN; varying vec3 vP; uniform float uAlpha, uEdge, uGlowK, uGlowOnly, uFog;
      ${GLSL_SKY} ${GLSL_LIT} ${GLSL_OUT}
      void main() {
        vec3 alb = pow(vC.rgb, vec3(2.2)); float glow = vC.a;
        if (uGlowOnly > .5) { gl_FragColor = vec4(alb * smoothstep(.3, .9, glow), 1.); return; }
        vec3 n = normalize(vN.xyz); vec3 c = alb * lightAt(vP, n, vN.w);
        c = mix(c, alb * uGlowK + .12 * uGlowK * alb.g, smoothstep(.3, .9, glow));
        #if !defined(SMOOTHV) && !defined(INSTV)
          vec3 f = fract(vP), e = min(f, 1. - f) + abs(n) * 2.; float w = max(fwidth(vP.x), max(fwidth(vP.y), fwidth(vP.z))); float d = min(e.x, min(e.y, e.z));
          c *= 1. - uEdge * (1. - smoothstep(.02, .035 + w * 1.2, d)) * (1. - smoothstep(.12, .5, w)) * (1. - .7 * glow);
        #endif
        vec3 v = vP - cameraPosition; float dist = length(v); if (uFog > 0.) c = mix(c, skyBase(normalize(v) * vec3(1., .2, 1.)), 1. - exp(-dist * uFog));
        gl_FragColor = vec4(outC(c) + dith(gl_FragCoord.xy), uAlpha);
      }`;
    const litMat = (extra = {}, alpha = 255) => new THREE.ShaderMaterial({ uniforms: { ...LL, ...LU, uAlpha: f1(alpha / 255) }, vertexShader: VS_LIT, fragmentShader: FS_LIT, lights: true, extensions: { derivatives: true }, transparent: alpha < 255, depthWrite: alpha >= 255, ...extra });

    // the sky, always behind everything, and the floor the model stands on (it fades into the sky)
    const skyM = new THREE.Mesh(new THREE.BoxGeometry(20, 20, 20), new THREE.ShaderMaterial({ uniforms: LU, side: THREE.BackSide, depthTest: false, depthWrite: false,
      vertexShader: 'varying vec3 vD; void main() { vD = position; gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.); }',
      fragmentShader: `varying vec3 vD; ${GLSL_SKY} ${GLSL_OUT} void main() { gl_FragColor = vec4(outC(skyFull(normalize(vD))) + dith(gl_FragCoord.xy), 1.); }` }));
    skyM.frustumCulled = false; skyM.renderOrder = -100; scn.add(skyM);
    const stage = new THREE.Mesh(new THREE.CircleGeometry(1, 72).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ uniforms: { ...LL, ...LU }, lights: true, transparent: true, depthWrite: true,
      vertexShader: `varying vec3 vP;
        #include <common>
        #include <shadowmap_pars_vertex>
        void main() { vec3 transformedNormal = normalMatrix * vec3(0., 1., 0.); vec4 worldPosition = modelMatrix * vec4(position, 1.); vP = worldPosition.xyz; gl_Position = projectionMatrix * viewMatrix * worldPosition;
          #include <shadowmap_vertex>
        }`,
      fragmentShader: `varying vec3 vP; uniform vec3 uMid; uniform vec2 uFade; uniform float uGlowOnly, uPool; ${GLSL_SKY} ${GLSL_LIT} ${GLSL_OUT}
        void main() { float r = length(vP.xz - uMid.xz), k = 1. - smoothstep(uFade.x, uFade.y, r); if (k <= 0.) discard; if (uGlowOnly > .5) { gl_FragColor = vec4(0., 0., 0., 1.); return; }
          vec3 L = lightAt(vP, vec3(0., 1., 0.), 1.), full = uSkyCol + uSunCol * max(uSunDir.y, 0.), base = uFloor;
          base += uPool * exp(-r * r / (uFade.x * uFade.x) * 1.4); vec3 c = base * (L / max(full, vec3(.02))) ;
          vec3 far = skyBase(normalize(vP - cameraPosition)); gl_FragColor = vec4(outC(mix(far, c, k)) + dith(gl_FragCoord.xy), k); }` }));
    stage.position.y = -.02; stage.renderOrder = -50; stage.receiveShadow = true; stage.layers.enable(1); scn.add(stage);

    // the day in key moments: hour, sun (colour × strength), sky top, horizon, light from above, light from below, stars, clouds
    const lin3 = (hex, k = 1) => { const n = parseInt(hex, 16); return [n >> 16, (n >> 8) & 255, n & 255].map(v => Math.pow(v / 255, 2.2) * k) };
    const DAY = [
      [0, lin3('9fb6ff', .34), lin3('0a1330'), lin3('27355f'), [.085, .11, .2], [.025, .03, .05], 1, .1],
      [4.6, lin3('9fb6ff', .22), lin3('121b42'), lin3('4a4775'), [.1, .11, .2], [.04, .04, .06], .8, .15],
      [6, lin3('ff9a66', .5), lin3('3a569a'), lin3('ffb08a'), [.24, .24, .34], [.13, .1, .1], .1, .5],
      [7.5, lin3('ffd0a0', 1), lin3('4a86d0'), lin3('ffe0c0'), [.36, .39, .48], [.2, .17, .14], 0, .55],
      [10, lin3('fff0dc', 1), lin3('3f86dc'), lin3('cfe6f8'), [.45, .5, .58], [.25, .23, .2], 0, .55],
      [15, lin3('ffecd2', 1.02), lin3('3d82d8'), lin3('d5e8f5'), [.44, .49, .57], [.25, .23, .2], 0, .6],
      [16.8, lin3('ffc27a', 1.12), lin3('4a78c0'), lin3('ffd9a8'), [.36, .37, .44], [.22, .18, .14], 0, .6],
      [18, lin3('ff8246', .95), lin3('38458c'), lin3('ff9a62'), [.24, .21, .32], [.15, .1, .09], .05, .7],
      [19, lin3('ff6a4a', .0), lin3('18204f'), lin3('8a5a86'), [.14, .15, .27], [.06, .05, .07], .5, .4],
      [20.5, lin3('9fb6ff', .3), lin3('0b1434'), lin3('2c3868'), [.09, .115, .21], [.028, .032, .055], .95, .15],
      [24, lin3('9fb6ff', .34), lin3('0a1330'), lin3('27355f'), [.085, .11, .2], [.025, .03, .05], 1, .1]];
    function sunAt(t) {   // the sun climbs over the far right, passes in front of the default view and sets on the left; at night a moon takes its place
      const E = new THREE.Vector3(.86, 0, -.5), S = new THREE.Vector3(.32, .86, .4), d = (a) => E.clone().multiplyScalar(Math.cos(a)).addScaledVector(S, Math.sin(a)).normalize();
      if (t > 5.2 && t < 19) return d((t - 5.2) / 13.8 * Math.PI); return new THREE.Vector3(-.5, .72, .48).normalize();
    }
    function applyLight() {
      const set = (k, a) => LU[k].value.set(a[0], a[1], a[2]); needR = true;
      if (LIGHT.env === 'studio') {
        const b1 = new THREE.Color(bg.c1), b2 = new THREE.Color(bg.type === 'solid' ? bg.c1 : bg.c2), L = (c) => [c.r, c.g, c.b].map(v => Math.pow(v, 2.2));
        LU.uSunDir.value.set(-.42, .72, .55).normalize(); set('uSunCol', [.78, .76, .72]); set('uSkyCol', [.5, .52, .56]); set('uGndCol', [.26, .26, .27]); set('uZen', L(b2)); set('uHor', L(b1)); set('uFloor', L(b1)); LU.uStar.value = LU.uCloud.value = 0; LU.uPool.value = .035;
        LU.uBlk.value = .9;
      } else {
        const t = ((LIGHT.t % 24) + 24) % 24; let i = 0; while (i < DAY.length - 2 && DAY[i + 1][0] <= t) i++; const A = DAY[i], B = DAY[i + 1], u = (t - A[0]) / (B[0] - A[0]), mx = (a, b) => a.map((v, j) => v + (b[j] - v) * u);
        const sun = mx(A[1], B[1]), hor = mx(A[3], B[3]), zen = mx(A[2], B[2]), sky = mx(A[4], B[4]), night = A[6] + (B[6] - A[6]) * u;
        LU.uSunDir.value.copy(sunAt(t)); set('uSunCol', sun); set('uZen', zen); set('uHor', hor); set('uSkyCol', sky); set('uGndCol', mx(A[5], B[5])); LU.uStar.value = night; LU.uCloud.value = A[7] + (B[7] - A[7]) * u;
        set('uFloor', hor.map((h, j) => (h * .42 + zen[j] * .2 + .3 * (sky[j] + sun[j] * Math.max(0, LU.uSunDir.value.y))) * (.94 - .3 * night))); LU.uPool.value = 0; LU.uBlk.value = 1.05 + .25 * night;
      }
      LU.uFlat.value = LIGHT.q < 1 ? 1 : 0; ren.shadowMap.enabled = LIGHT.q > 0;
      const c = LU.uSunCol.value, m = Math.max(c.x, c.y, c.z, .001); dl1.color.setRGB(c.x / m, c.y / m, c.z / m); dl1.intensity = Math.min(1, m) * .8;
      const img = !!bg3dTexture; skyM.visible = !LIGHT.plain && !img; stage.visible = !LIGHT.plain && !img && LIGHT.q > 0;
      shDirty = true;
    }

    // ---------- voxel mesh ----------
    // The model is split into 16³ chunks. Each chunk is one geometry per opacity holding only the faces that can be seen
    // (a face between two solid voxels is skipped). Edits mark their chunk dirty; dirty chunks are rebuilt once, right before the next render.
    // occ: 0 empty, 255 solid, 1–254 see-through (its alpha) · colI: the colour as 0xRRGGBB
    const CS = 16, chunks = new Map(), dirty = new Set(), vMats = new Map(), rgbC = new Map(); let needR = true, shDirty = true;
    let occ = new Uint8Array(0), colI = new Uint32Array(0), occW = 0, occH = 0, occD = 0;
    const inB = (x, y, z) => x >= 0 && y >= 0 && z >= 0 && x < occW && y < occH && z < occD;
    // any colour the app may hold ('#rgb', '#rrggbb', a name) as a number
    function rgbI(c) { let n = rgbC.get(c); if (n === undefined) { const s = String(c); n = /^#[0-9a-f]{6}$/i.test(s) ? parseInt(s.slice(1), 16) : new THREE.Color(s).getHex(); if (rgbC.size > 70000) rgbC.clear(); rgbC.set(c, n) } return n }
    const hex6 = (c) => c.length === 7 ? c : '#' + rgbI(c).toString(16).padStart(6, '0');
    const glowI = new Set();                                            // GLOW as numbers, for the mesher
    function vMat(a) { let m = vMats.get(a); if (!m) { m = litMat({ wireframe: wire }, a); vMats.set(a, m) } return m }
    function sizeOcc() { if (occW !== W || occH !== H || occD !== D) { occW = W; occH = H; occD = D; occ = new Uint8Array(W * H * D); colI = new Uint32Array(W * H * D); return true } return false }
    const ckI = (x, y, z) => (x >> 4) + 64 * ((y >> 4) + 64 * (z >> 4));
    function chunkOf(x, y, z) { const k = ckI(x, y, z); let c = chunks.get(k); if (!c) { c = { n: 0, x: x >> 4, y: y >> 4, z: z >> 4, meshes: [] }; chunks.set(k, c) } return c }
    // mark a voxel (and the chunks next to it, whose faces and corner shading may change) for rebuilding
    function touch(x, y, z) { const lx = x & 15, ly = y & 15, lz = z & 15, X = lx === 0 ? [0, -1] : lx === 15 ? [0, 1] : [0], Y = ly === 0 ? [0, -1] : ly === 15 ? [0, 1] : [0], Z = lz === 0 ? [0, -1] : lz === 15 ? [0, 1] : [0]; for (const a of X) for (const b of Y) for (const c of Z) if (inB(x + a, y + b, z + c)) dirty.add(ckI(x + a, y + b, z + c)); needR = true }
    function addM(x, y, z, c, a = 255) { if (sizeOcc()) { rebMesh(); return } if (!inB(x, y, z)) return; const i = x + occW * (y + occH * z); if (!occ[i]) chunkOf(x, y, z).n++; occ[i] = (a || 255) >= 255 ? 255 : Math.max(1, a); colI[i] = rgbI(c); touch(x, y, z) }
    function remM(x, y, z) { if (!inB(x, y, z)) return; const i = x + occW * (y + occH * z); if (!occ[i]) return; const c = chunks.get(ckI(x, y, z)); if (c) c.n--; occ[i] = 0; touch(x, y, z) }
    // [dx, dy, dz, the face's 4 corners]
    const FACES = [[1, 0, 0, [[1, 0, 1], [1, 0, 0], [1, 1, 0], [1, 1, 1]]], [-1, 0, 0, [[0, 0, 0], [0, 0, 1], [0, 1, 1], [0, 1, 0]]], [0, 1, 0, [[0, 1, 1], [1, 1, 1], [1, 1, 0], [0, 1, 0]]], [0, -1, 0, [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]]], [0, 0, 1, [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]]], [0, 0, -1, [[1, 0, 0], [0, 0, 0], [0, 1, 0], [1, 1, 0]]]];
    // a chunk with a one-voxel border, and for each face corner the three neighbours that shade it
    const PD = new Uint16Array(18 * 18 * 18), PO = (x, y, z) => x + 18 * (y + 18 * z), AOL = [48, 76, 102, 127];
    const FO = FACES.map(([dx, dy, dz]) => PO(dx, dy, dz)), AOO = FACES.map(([dx, dy, dz, cs]) => cs.map(([cx, cy, cz]) => { const s = [cx * 2 - 1, cy * 2 - 1, cz * 2 - 1], ax = dx ? 0 : dy ? 1 : 2, u = (ax + 1) % 3, v = (ax + 2) % 3, a = [dx, dy, dz], b = [dx, dy, dz], c = [dx, dy, dz]; a[u] = s[u]; b[v] = s[v]; c[u] = s[u]; c[v] = s[v]; return [PO(...a), PO(...b), PO(...c)] }));
    class FaceBuf {
      constructor() { this.q = 0; this.cap = 0; this.grow(256) }
      grow(n) { const o = this, p = new Uint16Array(n * 16), c = new Uint8Array(n * 16), m = new Int8Array(n * 16); if (o.cap) { p.set(o.p); c.set(o.c); m.set(o.m) } o.p = p; o.c = c; o.m = m; o.cap = n }
    }
    const fbs = new Map(); let quadI = new Uint32Array(0);
    function buildChunk(k) {
      const c = chunks.get(k); if (!c) return;
      c.meshes.forEach(m => { vG.remove(m); m.geometry.dispose() }); c.meshes = [];
      if (!c.n) { chunks.delete(k); return }
      const bx = c.x * 16, by = c.y * 16, bz = c.z * 16, mx = Math.min(16, occW - bx), my = Math.min(16, occH - by), mz = Math.min(16, occD - bz);
      for (let z = -1, i = 0; z < 17; z++) for (let y = -1; y < 17; y++) { const gz = bz + z, gy = by + y, row = gz >= 0 && gz < occD && gy >= 0 && gy < occH ? occW * (gy + occH * gz) : -1; for (let x = -1; x < 17; x++, i++) { const gx = bx + x; PD[i] = gy < 0 ? 256 : row < 0 || gx < 0 || gx >= occW ? 0 : occ[row + gx] } }
      fbs.forEach(b => b.q = 0); const hasGlow = glowI.size > 0; const ao = [0, 0, 0, 0];
      for (let z = 0; z < mz; z++) for (let y = 0; y < my; y++) { const row = bx + occW * (by + y + occH * (bz + z)); for (let x = 0; x < mx; x++) {
        const a = occ[row + x]; if (!a) continue; const i = PO(x + 1, y + 1, z + 1); let b = null;
        for (let f = 0; f < 6; f++) {
          const o = PD[i + FO[f]]; if (o === 255 || (a < 255 && o === a)) continue;   // hidden behind a solid voxel, or inside the same glass
          if (!b) { b = fbs.get(a); if (!b) { b = new FaceBuf(); fbs.set(a, b) } } if (b.q === b.cap) b.grow(b.cap * 2);
          const F = FACES[f], cs = F[3], rgb = colI[row + x], gl = hasGlow && glowI.has(rgb) ? 255 : 0;
          for (let j = 0; j < 4; j++) { const O = AOO[f][j], s1 = PD[i + O[0]] >= 255 ? 1 : 0, s2 = PD[i + O[1]] >= 255 ? 1 : 0, s3 = PD[i + O[2]] >= 255 ? 1 : 0; ao[j] = s1 && s2 ? 0 : 3 - s1 - s2 - s3 }
          const st = ao[0] + ao[2] < ao[1] + ao[3] ? 1 : 0;           // turn the quad so its diagonal follows the shading
          for (let j = 0, w = b.q * 16; j < 4; j++, w += 4) { const J = (j + st) & 3, C = cs[J]; b.p[w] = bx + x + C[0]; b.p[w + 1] = by + y + C[1]; b.p[w + 2] = bz + z + C[2]; b.c[w] = rgb >> 16; b.c[w + 1] = (rgb >> 8) & 255; b.c[w + 2] = rgb & 255; b.c[w + 3] = gl; b.m[w] = F[0] * 127; b.m[w + 1] = F[1] * 127; b.m[w + 2] = F[2] * 127; b.m[w + 3] = AOL[ao[J]] }
          b.q++;
        }
      } }
      for (const [a, b] of fbs) {
        if (!b.q) continue; const nq = b.q;
        if (quadI.length < nq * 6) { quadI = new Uint32Array(Math.max(nq, 4096) * 6); for (let i = 0, o = 0; o < quadI.length; i++, o += 6) { const s = i * 4; quadI[o] = s; quadI[o + 1] = s + 1; quadI[o + 2] = s + 2; quadI[o + 3] = s; quadI[o + 4] = s + 2; quadI[o + 5] = s + 3 } }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(b.p.slice(0, nq * 16), 4)); g.setAttribute('aC', new THREE.BufferAttribute(b.c.slice(0, nq * 16), 4, true)); g.setAttribute('aN', new THREE.BufferAttribute(b.m.slice(0, nq * 16), 4, true));
        g.setIndex(new THREE.BufferAttribute(nq * 4 > 65535 ? quadI.slice(0, nq * 6) : Uint16Array.from(quadI.subarray(0, nq * 6)), 1));
        g.boundingBox = new THREE.Box3(new THREE.Vector3(bx, by, bz), new THREE.Vector3(bx + mx, by + my, bz + mz)); g.boundingSphere = g.boundingBox.getBoundingSphere(new THREE.Sphere());
        const m = new THREE.Mesh(g, vMat(a)); m.matrixAutoUpdate = false; m.receiveShadow = true; m.castShadow = a >= 160; m.layers.enable(1); if (a < 255) m.renderOrder = 1; vG.add(m); c.meshes.push(m);
      }
    }
    function vCount() { let n = 0; chunks.forEach(c => n += c.n); return n }
    let meshVer = 0; function flushMesh() { if (!dirty.size) return; for (const k of dirty) buildChunk(k); dirty.clear(); meshVer++; shDirty = true; LG.dirty = true; LG.at = performance.now(); needR = true }
    function togWire() { wire = !wire; vMats.forEach(m => m.wireframe = wire); needR = true }
    function rebMesh() {
      chunks.forEach(c => c.meshes.forEach(m => { vG.remove(m); m.geometry.dispose() })); chunks.clear(); dirty.clear();
      if (!sizeOcc()) occ.fill(0);
      glowI.clear(); GLOW.forEach(c => glowI.add(rgbI(c)));
      const v = V();
      for (const k in v) {
        let i = 0, n = 0, x = 0, y = 0; for (let q = 0; q < k.length; q++) { const ch = k.charCodeAt(q); if (ch === 44) { if (i++) y = n; else x = n; n = 0 } else n = n * 10 + ch - 48 } const z = n;   // "x,y,z"
        if (!inB(x, y, z)) continue; const d = v[k], a = d.a || 255, j = x + occW * (y + occH * z); occ[j] = a >= 255 ? 255 : Math.max(1, a); colI[j] = rgbI(d.c); chunkOf(x, y, z).n++;
      }
      chunks.forEach((c, k) => dirty.add(k)); shDirty = true; LG.dirty = true; LG.at = 0; needR = true;
    }

    // ---------- light grid ----------
    // One cell per voxel plus a margin, kept as a small 3D texture: how much sky each empty cell sees (alpha) and how much light
    // reaches it from glowing voxels (rgb). Both spread from cell to cell and stop at solid ones, so a room is dark until a lamp is lit.
    const LG = { dirty: true, at: 0, tex: null, w: 0, h: 0, d: 0, glow: 0 };
    function buildLG() {
      LG.dirty = false; if (!GL2 || LIGHT.q < 1) return; const P = 7, full = (occW + 2 * P) * (occH + P) * (occD + 2 * P), s = full > 5e6 ? 2 : 1, w = Math.ceil((occW + 2 * P) / s), h = Math.ceil((occH + P) / s), d = Math.ceil((occD + 2 * P) / s), N = w * h * d, wh = w * h, p = P / s | 0, off = p * s;
      if (!LG.tex || LG.w !== w || LG.h !== h || LG.d !== d) {
        if (LG.tex) LG.tex.dispose(); Object.assign(LG, { w, h, d, S: new Uint8Array(N), V: new Uint8Array(N), T: new Uint8Array(N), q: new Int32Array(N), src: null, out: new Uint8Array(N * 4) });
        const t = new THREE.DataTexture3D(LG.out, w, h, d); t.format = THREE.RGBAFormat; t.type = THREE.UnsignedByteType; t.minFilter = t.magFilter = THREE.LinearFilter; t.unpackAlignment = 1; LG.tex = t; LU.uLG.value = t;
        LU.uLGo.value.set(-off, 0, -off); LU.uLGs.value.set(w * s, h * s, d * s);
      }
      const { S, V: L, T, q, out } = LG; S.fill(0); const lamps = new Map();
      for (let z = 0, i = 0; z < occD; z++) for (let y = 0; y < occH; y++) { const row = p + (x => x)(0) + w * ((y / s | 0) + h * ((z / s | 0) + p)); for (let x = 0; x < occW; x++, i++) { const o = occ[i]; if (!o) continue; const g = row + (x / s | 0); if (o === 255) S[g]++; if (glowI.size && glowI.has(colI[i])) { let l = lamps.get(colI[i]); if (!l) lamps.set(colI[i], l = []); l.push(g) } } }
      const need = s === 1 ? 1 : 4; for (let i = 0; i < N; i++) S[i] = S[i] >= need ? 1 : 0;
      // sky: straight down from above, then sideways, a little weaker with every step
      L.fill(0); let qe = 0, qs = 0; const step = s;
      for (let z = 0; z < d; z++) for (let x = 0; x < w; x++) for (let y = h - 1, i = x + w * (y + h * z); y >= 0; y--, i -= w) { if (S[i]) break; L[i] = 15 }
      for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0, i = w * (y + h * z); x < w; x++, i++) { if (L[i] !== 15) continue; if ((x > 0 && !L[i - 1] && !S[i - 1]) || (x < w - 1 && !L[i + 1] && !S[i + 1]) || (z > 0 && !L[i - wh] && !S[i - wh]) || (z < d - 1 && !L[i + wh] && !S[i + wh])) q[qe++] = i }
      while (qs < qe) { const i = q[qs++], v = L[i] - step; if (v <= 0) continue; const x = i % w, y = (i / w | 0) % h, z = i / wh | 0;
        if (x > 0 && !S[i - 1] && L[i - 1] < v) { L[i - 1] = v; q[qe++] = i - 1 } if (x < w - 1 && !S[i + 1] && L[i + 1] < v) { L[i + 1] = v; q[qe++] = i + 1 } if (y > 0 && !S[i - w] && L[i - w] < v) { L[i - w] = v; q[qe++] = i - w } if (y < h - 1 && !S[i + w] && L[i + w] < v) { L[i + w] = v; q[qe++] = i + w } if (z > 0 && !S[i - wh] && L[i - wh] < v) { L[i - wh] = v; q[qe++] = i - wh } if (z < d - 1 && !S[i + wh] && L[i + wh] < v) { L[i + wh] = v; q[qe++] = i + wh }
        if (qe > N - 6) break }
      // how closed in a cell is (solid cells among the 27 around it, the floor counts as solid), then sky × openness
      const A = T; for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0, i = w * (y + h * z); x < w; x++, i++) A[i] = S[i] + (x > 0 ? S[i - 1] : 0) + (x < w - 1 ? S[i + 1] : 0);
      const VIS = []; for (let i = 0; i <= 15; i++) VIS[i] = .1 + .9 * Math.pow(i / 15, 1.7);
      for (let z = 0; z < d; z++) for (let y = 0; y < h; y++) for (let x = 0, i = w * (y + h * z); x < w; x++, i++) {
        const j = i * 4; out[j] = out[j + 1] = out[j + 2] = 0; if (S[i]) { out[j + 3] = 90; continue }
        let n = 0; for (let b = -1; b <= 1; b++) { if (y + b < 0) { n += 9; continue } if (y + b >= h) continue; const r = i + b * w; n += A[r] + (z > 0 ? A[r - wh] : 0) + (z < d - 1 ? A[r + wh] : 0) }
        out[j + 3] = 255 * VIS[L[i]] * Math.max(.2, Math.min(1, 1.42 - n / 27 * 1.2)) }
      // glowing voxels: each colour floods outwards; the strength falls with the distance to the lamp it came from
      LG.glow = lamps.size; if (lamps.size) { if (!LG.src) LG.src = new Int32Array(N); const src = LG.src, R = 13 / s, seen = T; let tag = 0; seen.fill(0);
        for (const [rgb, list] of [...lamps].sort((a, b) => b[1].length - a[1].length).slice(0, 24)) {
          tag++; qs = 0; qe = 0; const c = [16, 8, 0].map(b => Math.pow(((rgb >> b) & 255) / 255, 1.8)), m = Math.max(...c, .2); for (const g of list) if (seen[g] !== tag) { seen[g] = tag; src[g] = g; q[qe++] = g }
          const put = (i, from) => { if (seen[i] === tag || S[i]) return; const o = src[from], dx = i % w - o % w, dy = (i / w | 0) % h - (o / w | 0) % h, dz = (i / wh | 0) - (o / wh | 0), r = Math.sqrt(dx * dx + dy * dy + dz * dz) / R; seen[i] = tag; if (r >= 1) return; src[i] = o; if (qe < N) q[qe++] = i; const k = (1 - r) * (1 - r) / (1 + 5 * r) * 235, j = i * 4; out[j] = Math.min(255, out[j] + c[0] / m * k); out[j + 1] = Math.min(255, out[j + 1] + c[1] / m * k); out[j + 2] = Math.min(255, out[j + 2] + c[2] / m * k) };
          while (qs < qe) { const i = q[qs++], x = i % w, y = (i / w | 0) % h, z = i / wh | 0; if (x > 0) put(i - 1, i); if (x < w - 1) put(i + 1, i); if (y > 0) put(i - w, i); if (y < h - 1) put(i + w, i); if (z > 0) put(i - wh, i); if (z < d - 1) put(i + wh, i) }
        } }
      LG.tex.needsUpdate = true; needR = true;
    }

    // ---------- sun shadows: the map covers exactly the model ----------
    function fitSun() {
      shDirty = false; const bb = new THREE.Box3(); chunks.forEach(c => c.meshes.forEach(m => bb.union(m.geometry.boundingBox))); if (bb.isEmpty()) bb.set(new THREE.Vector3(0, 0, 0), new THREE.Vector3(W, 1, D));
      const c = bb.getCenter(new THREE.Vector3()), r = bb.getSize(new THREE.Vector3()).length() / 2 + 1, dir = LU.uSunDir.value, sc = dl1.shadow.camera;
      dl1.target.position.copy(c); dl1.position.copy(c).addScaledVector(dir, r * 2); dl1.target.updateMatrixWorld(); dl1.updateMatrixWorld();
      sc.left = sc.bottom = -r; sc.right = sc.top = r; sc.near = .1; sc.far = r * 2 + Math.min(r * 14, (c.y + r) / Math.max(.08, dir.y) + r); sc.updateProjectionMatrix();
      dl1.shadow.bias = -.02 / sc.far - .0002; dl1.shadow.normalBias = Math.max(.03, r / 1024 * 1.5); dl1.shadow.radius = Math.min(2.4, Math.max(.8, .07 / (r / 1024))); ren.shadowMap.needsUpdate = true;
      const M = Math.max(W, D, H * .6); LU.uMid.value.set(W / 2, 0, D / 2); LU.uFade.value.set(M * .75, M * 3.4); stage.position.set(W / 2, -.02, D / 2); stage.scale.set(M * 3.5, 1, M * 3.5); stage.updateMatrixWorld();
    }

    // ---------- glow: the shining colours alone, blurred at two sizes and added on top ----------
    const BLOOM = { on: true, rt: null, k: .55 };
    { const mk = (fs, u) => new THREE.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: 'varying vec2 vU; ' + fs });
      BLOOM.blur = mk('uniform sampler2D t; uniform vec2 d; void main() { vec3 c = texture2D(t, vU).rgb * .227; c += (texture2D(t, vU + d * 1.385).rgb + texture2D(t, vU - d * 1.385).rgb) * .316; c += (texture2D(t, vU + d * 3.231).rgb + texture2D(t, vU - d * 3.231).rgb) * .0702; gl_FragColor = vec4(c, 1.); }', { t: f1(null), d: { value: new THREE.Vector2() } });
      BLOOM.add = mk('uniform sampler2D a, b; uniform float k; void main() { vec3 c = texture2D(a, vU).rgb * .5 + texture2D(b, vU).rgb * .95; c = c / (1. + dot(c, vec3(.5))); gl_FragColor = vec4(pow(c, vec3(1. / 1.6)) * k, 1.); }', { a: f1(null), b: f1(null), k: f1(1) }); BLOOM.add.blending = THREE.CustomBlending; BLOOM.add.blendSrc = THREE.OneFactor; BLOOM.add.blendDst = THREE.OneMinusSrcColorFactor; BLOOM.add.transparent = true;
      BLOOM.scn = new THREE.Scene(); BLOOM.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), BLOOM.blur); BLOOM.quad.frustumCulled = false; BLOOM.scn.add(BLOOM.quad); BLOOM.cam = new THREE.Camera() }
    let fxHot = false;                                                  // something outside the model is glowing (sparks, fire)
    const ren0 = ren.render.bind(ren);
    function pass(mat, target, u) { for (const k in u) mat.uniforms[k].value = u[k]; BLOOM.quad.material = mat; ren.setRenderTarget(target); ren0(BLOOM.scn, BLOOM.cam) }
    function bloom(c) {
      const sz = ren.getDrawingBufferSize(new THREE.Vector2()), w = Math.max(8, sz.x >> 2), h = Math.max(8, sz.y >> 2);
      if (!BLOOM.rt || BLOOM.w !== w || BLOOM.h !== h) { if (BLOOM.rt) BLOOM.rt.forEach(r => r.dispose()); const o = { depthBuffer: true, stencilBuffer: false }, s = { depthBuffer: false, stencilBuffer: false }; BLOOM.rt = [new THREE.WebGLRenderTarget(w, h, o), new THREE.WebGLRenderTarget(w, h, s), new THREE.WebGLRenderTarget(w >> 2, h >> 2, s), new THREE.WebGLRenderTarget(w >> 2, h >> 2, s)]; BLOOM.w = w; BLOOM.h = h }
      const [A, B, C, E] = BLOOM.rt, cc = ren.getClearColor(new THREE.Color()).clone(), ca = ren.getClearAlpha(), sb = scn.background, mask = c.layers.mask, V2 = (x, y) => new THREE.Vector2(x, y), au = ren.autoClear;
      scn.background = null; ren.setClearColor(0, 1); c.layers.set(1); LU.uGlowOnly.value = 1; ren.setRenderTarget(A); ren0(scn, c); LU.uGlowOnly.value = 0; c.layers.mask = mask; scn.background = sb;
      pass(BLOOM.blur, B, { t: A.texture, d: V2(1 / w, 0) }); pass(BLOOM.blur, A, { t: B.texture, d: V2(0, 1 / h) });
      pass(BLOOM.blur, C, { t: A.texture, d: V2(4 / w, 0) }); pass(BLOOM.blur, E, { t: C.texture, d: V2(0, 4 / h) }); pass(BLOOM.blur, C, { t: E.texture, d: V2(6 / w, 0) }); pass(BLOOM.blur, E, { t: C.texture, d: V2(0, 6 / h) });
      ren.autoClear = false; pass(BLOOM.add, null, { a: A.texture, b: E.texture, k: BLOOM.k * (.55 + .45 * LU.uStar.value) * LIGHT.glow }); ren.autoClear = au; ren.setClearColor(cc, ca);
    }
    ren.render = (s, c) => {
      if (s !== scn) return ren0(s, c);
      flushMesh(); if (LG.dirty && (occ.length < 160000 || performance.now() - LG.at > 110)) buildLG(); if (shDirty) fitSun();
      needR = LG.dirty; ren0(s, c); if ((LG.glow || fxHot) && BLOOM.on && LIGHT.q > 0 && LIGHT.glow > 0) bloom(c);
    };

    const ghostG = new THREE.Group(); scn.add(ghostG); let ghostMs = [];
    // preview of what a tool will place: one instanced draw however many cells
    function showGhost(pts, c) {
      clearGhost(); const ps = pts.filter(([x, y, z]) => !(x < 0 || y < 0 || z < 0 || x >= W || y >= H || z >= D)); if (!ps.length) return;
      const m = new THREE.InstancedMesh(bxG, new THREE.MeshLambertMaterial({ color: c || color, transparent: true, opacity: .4 }), ps.length), t = new THREE.Matrix4();
      ps.forEach(([x, y, z], i) => m.setMatrixAt(i, t.makeTranslation(x + .5, y + .5, z + .5))); ghostG.add(m); ghostMs.push(m)
    }
    function clearGhost() { if (ghostMs.length) needR = true; ghostMs.forEach(m => { ghostG.remove(m); m.material.dispose(); if (m.dispose) m.dispose() }); ghostMs = [] }

    // glowing colours and the light travel with the project
    function lightMeta() { const o = {}; if (GLOW.size) o.gl = [...GLOW]; if (LIGHT.env !== 'sky' || LIGHT.t !== 15) o.lt = { e: LIGHT.env, t: Math.round(LIGHT.t * 100) / 100 }; return o }
    function applyMeta(d, light = true) { GLOW.clear(); (d.gl || []).forEach(c => GLOW.add(hex6(String(c)).toLowerCase())); if (light) { LIGHT.env = d.lt && d.lt.e === 'studio' ? 'studio' : 'sky'; LIGHT.t = d.lt && isFinite(d.lt.t) ? +d.lt.t : 15; applyLight(); if (window.onLight) onLight() } }
    // a flat background for a while (video and thumbnail composing)
    function plainView(v) { LIGHT.plain = v; applyLight() }
    applyLight();
