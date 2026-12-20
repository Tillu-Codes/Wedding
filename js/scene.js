/* ═══════════════════════════════════════════════════════
   HERO 3D SCENE — golden ember particles + mouse parallax
   ═══════════════════════════════════════════════════════ */
(function () {
  'use strict';

  var canvas = document.getElementById('heroCanvas');
  if (!canvas || typeof THREE === 'undefined') return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var isMobile = window.matchMedia('(pointer: coarse)').matches || window.innerWidth < 720;

  var renderer, scene, camera, particles, geometry, material;
  var COUNT = isMobile ? 550 : 1400;
  var mouse = { x: 0, y: 0, tx: 0, ty: 0 };
  var running = true;
  var clock;

  /* ── soft circular sprite via canvas ── */
  function makeSprite() {
    var s = 96;
    var cv = document.createElement('canvas');
    cv.width = cv.height = s;
    var ctx = cv.getContext('2d');
    var g = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
    g.addColorStop(0, 'rgba(255,238,190,1)');
    g.addColorStop(0.22, 'rgba(240,217,140,0.85)');
    g.addColorStop(0.55, 'rgba(212,175,55,0.28)');
    g.addColorStop(1, 'rgba(212,175,55,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, s, s);
    /* tiny bright core */
    var g2 = ctx.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 6);
    g2.addColorStop(0, 'rgba(255,255,255,0.95)');
    g2.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g2;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(cv);
    tex.needsUpdate = true;
    return tex;
  }

  function init() {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, alpha: true, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(canvas.clientWidth || window.innerWidth, canvas.clientHeight || window.innerHeight, false);

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(58, (canvas.clientWidth || window.innerWidth) / (canvas.clientHeight || window.innerHeight), 0.1, 100);
    camera.position.z = 14;

    geometry = new THREE.BufferGeometry();
    var pos = new Float32Array(COUNT * 3);
    var seed = new Float32Array(COUNT * 3);   /* x: speed, y: phase, z: size */
    var spanX = 30, spanY = 18, spanZ = 12;

    for (var i = 0; i < COUNT; i++) {
      pos[i * 3]     = (Math.random() - 0.5) * spanX;
      pos[i * 3 + 1] = (Math.random() - 0.5) * spanY;
      pos[i * 3 + 2] = (Math.random() - 0.5) * spanZ;
      seed[i * 3]     = 0.15 + Math.random() * 0.5;          /* rise speed   */
      seed[i * 3 + 1] = Math.random() * Math.PI * 2;          /* twinkle phase*/
      seed[i * 3 + 2] = 0.12 + Math.pow(Math.random(), 2) * 0.55; /* size  */
    }
    geometry.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geometry.setAttribute('aSeed', new THREE.BufferAttribute(seed, 3));

    material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime:   { value: 0 },
        uTex:    { value: makeSprite() },
        uPixel:  { value: renderer.getPixelRatio() }
      },
      vertexShader: [
        'attribute vec3 aSeed;',
        'uniform float uTime;',
        'uniform float uPixel;',
        'varying float vTw;',
        'varying float vSize;',
        'void main(){',
        '  vec3 p = position;',
        /* slow upward drift, wrapping inside the box */
        '  p.y = mod(p.y + uTime * aSeed.x + 9.0, 18.0) - 9.0;',
        /* gentle sinusoidal sway */
        '  p.x += sin(uTime * 0.35 + aSeed.y) * 0.9;',
        '  p.z += cos(uTime * 0.28 + aSeed.y * 1.7) * 0.6;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0);',
        '  vTw = 0.45 + 0.55 * sin(uTime * 1.6 + aSeed.y * 3.0);',
        '  vSize = aSeed.z;',
        '  gl_PointSize = aSeed.z * 190.0 * uPixel / max(-mv.z, 0.1);',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uTex;',
        'varying float vTw;',
        'varying float vSize;',
        'void main(){',
        '  vec4 t = texture2D(uTex, gl_PointCoord);',
        '  float a = t.a * vTw * (0.35 + vSize);',
        '  gl_FragColor = vec4(t.rgb, a);',
        '}'
      ].join('\n')
    });

    particles = new THREE.Points(geometry, material);
    scene.add(particles);

    clock = new THREE.Clock();

    if (!isMobile) {
      window.addEventListener('mousemove', onMove, { passive: true });
    }
    window.addEventListener('resize', onResize, { passive: true });

    /* pause when hero off-screen (perf) */
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        running = entries[0].isIntersecting;
        if (running) { clock.start(); loop(); }
      }, { threshold: 0.02 });
      io.observe(canvas);
    }

    document.addEventListener('visibilitychange', function () {
      if (!document.hidden && running) { clock.start(); loop(); }
    });

    loop();
  }

  var rafId = null;
  function loop() {
    if (!running || document.hidden) { rafId = null; return; }
    rafId = requestAnimationFrame(loop);
    var t = clock.getElapsedTime();
    material.uniforms.uTime.value = reduced ? 4 : t;

    /* mouse parallax on the whole field + camera */
    mouse.tx += (mouse.x - mouse.tx) * 0.045;
    mouse.ty += (mouse.y - mouse.ty) * 0.045;
    if (!reduced) {
      particles.rotation.y = mouse.tx * 0.22;
      particles.rotation.x = mouse.ty * 0.14;
      camera.position.x = mouse.tx * 1.6;
      camera.position.y = -mouse.ty * 1.1;
      camera.lookAt(0, 0, 0);
    }
    renderer.render(scene, camera);
  }

  function onMove(e) {
    mouse.x = (e.clientX / window.innerWidth) * 2 - 1;
    mouse.y = (e.clientY / window.innerHeight) * 2 - 1;
  }

  function onResize() {
    var w = canvas.clientWidth || window.innerWidth;
    var h = canvas.clientHeight || window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
    material.uniforms.uPixel.value = renderer.getPixelRatio();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
