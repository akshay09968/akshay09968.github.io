(() => {
  'use strict';

  const canvases = [...document.querySelectorAll('[data-particle-network]')];
  if (!canvases.length) return;

  const TAU = Math.PI * 2;
  const mobile = window.matchMedia('(max-width: 700px)');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smooth = value => { const t = Math.max(0, Math.min(1, value)); return t * t * (3 - 2 * t); };
  const normalize = v => { const length = Math.hypot(...v); return v.map(n => n / length); };
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const basis = axis => {
    const u = normalize(cross(axis, Math.abs(axis[1]) < .9 ? [0, 1, 0] : [1, 0, 0]));
    return [u, cross(axis, u)];
  };

  // Each model has its own seeded point cloud, so dust always returns to its shape.
  // Point kinds: surface (0), edge (1), ambient dust (2), signal (3), neuron (4).
  function makeModel(model, compact) {
    let seed = { infrastructure: 7219, neural: 19301, loop: 35117, layers: 48731,
      milestones: 52711, trophy: 63929, compass: 71069, book: 82837, racket: 91331, gpu: 102001 }[model] || 19301;
    const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
    const points = [];
    const quality = compact ? .28 : mobile.matches ? .5 : 1;
    const point = (position, normal, brightness, kind = 0) => points.push(...position, ...normal, brightness, random(), kind);

    function sphere(center, radius, count, brightness = 1, kind = 0) {
      for (let i = 0; i < count * quality; i++) {
        const y = random() * 2 - 1, angle = random() * TAU, r = Math.sqrt(1 - y * y);
        const n = [r * Math.cos(angle), y, r * Math.sin(angle)];
        point(center.map((v, j) => v + n[j] * radius), n, brightness * (.62 + random() * .38), kind);
      }
    }

    function tube(a, b, radius, count, brightness = 1, kind = 1) {
      const delta = b.map((v, i) => v - a[i]);
      const [u, v] = basis(normalize(delta));
      for (let i = 0; i < count * quality; i++) {
        const t = random(), angle = random() * TAU;
        const n = u.map((value, j) => value * Math.cos(angle) + v[j] * Math.sin(angle));
        point(a.map((value, j) => value + delta[j] * t + n[j] * radius), n, brightness * (.85 + random() * .15), kind);
      }
    }

    function curve(path, count, radius = .0025, brightness = 1) {
      for (let i = 0; i < count * quality; i++) {
        const t = random(), angle = random() * TAU;
        const center = path(t), before = path(t - .0001), after = path(t + .0001);
        const [u, v] = basis(normalize(after.map((value, axis) => value - before[axis])));
        const normal = u.map((value, axis) => value * Math.cos(angle) + v[axis] * Math.sin(angle));
        point(center.map((value, axis) => value + normal[axis] * radius), normal, brightness, 1);
      }
    }

    function outline(vertices, brightness = 1, radius = .0025, count = 300) {
      vertices.forEach((a, i) => tube(a, vertices[(i + 1) % vertices.length], radius, count, brightness));
    }

    function cuboid(center, size, brightness = .2) {
      for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3, v = (axis + 2) % 3;
        for (const side of [-1, 1]) {
          const normal = [0, 0, 0]; normal[axis] = side;
          for (let i = 0; i < 550 * quality; i++) {
            const p = [...center];
            p[axis] += side * size[axis] / 2;
            p[u] += (random() - .5) * size[u];
            p[v] += (random() - .5) * size[v];
            point(p, normal, brightness * (.7 + random() * .3));
          }
        }
        for (const sideU of [-1, 1]) for (const sideV of [-1, 1]) {
          const a = [...center], b = [...center];
          a[axis] -= size[axis] / 2; b[axis] += size[axis] / 2;
          a[u] += sideU * size[u] / 2; b[u] = a[u];
          a[v] += sideV * size[v] / 2; b[v] = a[v];
          tube(a, b, .002, Math.max(65, size[axis] * 1100), .9);
        }
      }
    }

    function cube(center, size, controller = false) {
      const half = size / 2;
      // Quiet stippled faces and bright edges keep separate containers legible.
      for (let axis = 0; axis < 3; axis++) {
        const u = (axis + 1) % 3, v = (axis + 2) % 3;
        for (const side of [-1, 1]) {
          const normal = [0, 0, 0];
          normal[axis] = side;
          for (let i = 0; i < 500 * quality; i++) {
            const p = [...center];
            p[axis] += side * half;
            p[u] += (random() - .5) * size;
            p[v] += (random() - .5) * size;
            point(p, normal, .18 + random() * .18);
          }
        }
        for (const sideU of [-1, 1]) for (const sideV of [-1, 1]) {
          const a = [...center], b = [...center];
          a[axis] -= half;
          b[axis] += half;
          a[u] += sideU * half;
          b[u] += sideU * half;
          a[v] += sideV * half;
          b[v] += sideV * half;
          tube(a, b, .0017, 220);
        }
      }

      // Server slots and tiny indicator lights on both faces survive a full turn.
      for (const side of [-1, 1]) {
        for (let row = -1; row <= 1; row++) {
          const y = center[1] + row * size * .21;
          const z = center[2] + side * (half + .001);
          tube([center[0] - size * .29, y, z], [center[0] + size * .17, y, z], .0013, 110, .72);
          sphere([center[0] + size * .30, y, z], .003, 35, 1);
        }
      }
      if (controller) {
        const y = center[1] + half + .001;
        const corners = [[-.035, -.035], [.035, -.035], [.035, .035], [-.035, .035]];
        corners.forEach(([x, z], i) => {
          const next = corners[(i + 1) % corners.length];
          tube([center[0] + x, y, center[2] + z], [center[0] + next[0], y, center[2] + next[1]], .0015, 90, .8);
        });
      }
    }

    function infrastructure() {
      const nodes = [
        { center: [0, .33, 0], size: .18 },
        { center: [-.25, .06, .06], size: .145 },
        { center: [.23, .06, .12], size: .145 },
        { center: [.01, .06, -.23], size: .145 },
        { center: [-.20, -.26, .11], size: .16 },
        { center: [.22, -.26, -.12], size: .16 },
        { center: [.01, -.26, .27], size: .145 },
      ];
      nodes.forEach(({ center, size }, index) => cube(center, size, index === 0));
      // Route connections from face to face through a shared horizontal plane.
      [[0, 1], [0, 2], [0, 3], [1, 4], [2, 5], [2, 6], [3, 5]].forEach(([from, to]) => {
        const a = [...nodes[from].center], b = [...nodes[to].center];
        a[1] -= nodes[from].size / 2;
        b[1] += nodes[to].size / 2;
        const level = (a[1] + b[1]) / 2;
        const path = [a, [a[0], level, a[2]], [b[0], level, b[2]], b];
        for (let i = 0; i < path.length - 1; i++) {
          tube(path[i], path[i + 1], .0022, 260, .7);
        }
      });
    }

    function neuralNetwork() {
      const layers = [
        { count: 2, y: .35 }, { count: 3, y: .12 },
        { count: 3, y: -.12 }, { count: 2, y: -.35 },
      ].map(({ count, y }) => {
        const nodes = [];
        for (let x = 0; x < count; x++) for (let z = 0; z < count; z++) {
          const center = [(x - (count - 1) / 2) * .19, y, (z - (count - 1) / 2) * .19];
          nodes.push(center);
          sphere(center, .023, 650, .95, 4);
        }
        // A faint frame separates each layer from the fine signal paths.
        const half = (count - 1) * .095 + .045;
        const corners = [[-half, y, -half], [half, y, -half], [half, y, half], [-half, y, half]];
        corners.forEach((corner, i) => tube(corner, corners[(i + 1) % 4], .0009, 260, .32));
        return nodes;
      });
      for (let layer = 0; layer < layers.length - 1; layer++) {
        layers[layer].forEach((a, from) => {
          layers[layer + 1].forEach((b, to) => {
            if ((from * 3 + to * 7 + layer) % 5 > 1) return;
            const length = Math.hypot(...a.map((value, i) => value - b[i]));
            tube(a, b, .0013, Math.round(length * 850), .82, 3);
          });
        });
      }
    }

    function deliveryLoop() {
      // A continuous ribbon crosses in depth, so the two loops never intersect.
      const curve = t => [.32 * Math.sin(t), .18 * Math.sin(2 * t), .09 * Math.cos(t)];
      for (let i = 0; i < 19000 * quality; i++) {
        const t = random() * TAU, angle = random() * TAU;
        const center = curve(t);
        const tangent = normalize([.32 * Math.cos(t), .36 * Math.cos(2 * t), -.09 * Math.sin(t)]);
        const [u, v] = basis(tangent);
        const normal = u.map((value, axis) => value * Math.cos(angle) + v[axis] * Math.sin(angle));
        point(center.map((value, axis) => value + normal[axis] * .024), normal, .7 + random() * .3, 1);
      }
    }

    function platformLayers() {
      [.30, .10, -.10, -.30].forEach((y, index) => {
        const half = index === 0 || index === 3 ? .22 : .28;
        const thickness = .014;
        for (const side of [-1, 1]) {
          const level = y + side * thickness;
          for (let i = 0; i < 1000 * quality; i++) {
            point([(random() * 2 - 1) * half, level, (random() * 2 - 1) * half], [0, side, 0], .2 + random() * .15);
          }
          const corners = [[-half, level, -half], [half, level, -half], [half, level, half], [-half, level, half]];
          corners.forEach((corner, i) => tube(corner, corners[(i + 1) % 4], .0022, 420, .9));
        }
        for (const x of [-half, half]) for (const z of [-half, half]) {
          tube([x, y - thickness, z], [x, y + thickness, z], .0022, 65, .8);
        }
        // Sparse lines give the floating planes the feel of a working platform.
        for (const offset of [-.5, 0, .5]) {
          tube([-half, y + thickness, offset * half], [half, y + thickness, offset * half], .001, 150, .3);
          tube([offset * half, y + thickness, -half], [offset * half, y + thickness, half], .001, 150, .3);
        }
      });
    }

    function milestones() {
      const steps = Array.from({ length: 4 }, (_, i) => [-.27 + i * .18, -.26 + i * .15, 0]);
      steps.forEach((center, i) => {
        cuboid(center, [.14, .065, .21], .3);
        const marker = [center[0], center[1] + .09, .035];
        sphere(marker, .022, 650);
        tube([center[0], center[1] + .033, .035], marker, .002, 100, .6);
        if (i) tube([steps[i - 1][0], steps[i - 1][1] + .09, .035], marker, .003, 500, .85);
      });
      tube([.27, .28, .035], [.34, .36, .035], .004, 350);
      tube([.34, .36, .035], [.26, .35, .035], .004, 230);
      tube([.34, .36, .035], [.345, .28, .035], .004, 230);
    }

    function trophy() {
      cuboid([0, -.30, 0], [.26, .06, .18], .35);
      cuboid([0, -.245, 0], [.17, .05, .12], .3);
      tube([0, -.22, 0], [0, .045, 0], .023, 2600, .8);
      for (let i = 0; i < 7000 * quality; i++) {
        const t = random(), angle = random() * TAU;
        const radius = .045 + .13 * Math.sqrt(t);
        const normal = normalize([Math.cos(angle), -.25 / Math.sqrt(t + .05), Math.sin(angle)]);
        point([radius * Math.cos(angle), .035 + t * .25, radius * Math.sin(angle)], normal, .55);
      }
      curve(t => [.175 * Math.cos(t * TAU), .285, .175 * Math.sin(t * TAU)], 2200, .004);
      for (const side of [-1, 1]) {
        curve(t => [side * (.125 + .14 * Math.sin(t * Math.PI)), .155 + .115 * Math.cos(t * Math.PI), 0], 2200, .009, .85);
      }
      const star = Array.from({ length: 10 }, (_, i) => {
        const angle = Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? .018 : .04;
        return [Math.cos(angle) * r, .17 + Math.sin(angle) * r, .148];
      });
      outline(star, .95, .002, 100);
    }

    function compass() {
      for (const z of [-.024, .024]) {
        for (const r of [.28, .315]) curve(t => [Math.cos(t * TAU) * r, Math.sin(t * TAU) * r, z], 2300, .003);
      }
      for (let i = 0; i < 32; i++) {
        const angle = i / 32 * TAU, inner = i % 4 ? .252 : .225;
        tube([Math.cos(angle) * inner, Math.sin(angle) * inner, .027], [Math.cos(angle) * .275, Math.sin(angle) * .275, .027], .0018, i % 4 ? 65 : 120, .75);
      }
      const needle = [[.045, .225, .035], [.065, -.015, .035], [-.045, -.225, .035], [-.065, .015, .035]];
      outline(needle, 1, .004, 450);
      tube(needle[0], needle[2], .0025, 600, .7);
      sphere([0, 0, .04], .023, 700);
      const north = [[-.025, .345, 0], [-.025, .39, 0], [.025, .345, 0], [.025, .39, 0]];
      for (let i = 1; i < north.length; i++) tube(north[i - 1], north[i], .002, 100, .8);
    }

    function openBook() {
      const surface = (side, u, v, depth = 0) => [side * .31 * u, (v * 2 - 1) * (.24 - .025 * u), .02 + .12 * u + .04 * Math.sin(Math.PI * u) + depth];
      for (const side of [-1, 1]) {
        for (let i = 0; i < 3500 * quality; i++) {
          const u = random(), v = random();
          point(surface(side, u, v), normalize([-side * .4, 0, 1]), .3 + random() * .12);
        }
        for (const depth of [-.03, -.015, 0]) {
          curve(t => surface(side, t, 1, depth), 600, .002, .8);
          curve(t => surface(side, t, 0, depth), 600, .002, .8);
          curve(t => surface(side, 1, t, depth), 700, .002, .8);
        }
        for (let line = 0; line < 7; line++) {
          const v = .2 + line * .095;
          curve(t => surface(side, .14 + t * (line === 6 ? .45 : .72), v, .003), 300, .0016, .6);
        }
      }
      tube([0, -.25, .015], [0, .25, .015], .004, 1000);
      outline([[.20, -.06, .17], [.24, -.06, .17], [.24, -.29, .17], [.22, -.27, .17], [.20, -.29, .17]], .75, .002, 160);
    }

    function tableTennis() {
      cuboid([0, -.24, 0], [.065, .26, .035], .6);
      for (let i = 0; i < 6; i++) {
        const y = -.15 - i * .035;
        tube([-.032, y, .019], [.032, y, .019], .0015, 100, .65);
      }
      for (const side of [-1, 1]) {
        for (let i = 0; i < 4200 * quality; i++) {
          const angle = random() * TAU, r = Math.sqrt(random());
          point([Math.cos(angle) * .19 * r, .12 + Math.sin(angle) * .24 * r, side * .018], [0, 0, side], .55 + random() * .3);
        }
        curve(t => [.19 * Math.cos(t * TAU), .12 + .24 * Math.sin(t * TAU), side * .018], 2200, .0045);
      }
      for (let i = 0; i < 1400 * quality; i++) {
        const angle = random() * TAU;
        point([.19 * Math.cos(angle), .12 + .24 * Math.sin(angle), (random() - .5) * .036], [Math.cos(angle), Math.sin(angle), 0], .9, 1);
      }
      // Give the paddle a natural diagonal pose, leaving the ball separate.
      const c = Math.cos(.32), s = Math.sin(.32);
      for (let i = 0; i < points.length; i += 9) {
        for (const offset of [0, 3]) {
          const x = points[i + offset], y = points[i + offset + 1];
          points[i + offset] = x * c - y * s;
          points[i + offset + 1] = x * s + y * c;
        }
      }
      sphere([.265, .245, .07], .047, 1500, .9);
    }

    function graphicsCard() {
      cuboid([0, 0, 0], [.77, .29, .09], .2);
      cuboid([-.4, 0, 0], [.025, .35, .12], .3);
      for (const x of [-.25, 0, .25]) {
        for (const r of [.096, .105]) curve(t => [x + Math.cos(t * TAU) * r, Math.sin(t * TAU) * r, .052], 1400, .0025, .9);
        sphere([x, 0, .055], .025, 650, .9);
        for (let blade = 0; blade < 9; blade++) {
          const angle = blade * TAU / 9;
          curve(t => {
            const r = .028 + .063 * t, a = angle + t * .52;
            return [x + Math.cos(a) * r, Math.sin(a) * r, .055];
          }, 240, .004, .8);
        }
      }
      // Card-edge contacts, heatsink fins and a small RTX marking.
      for (let i = 0; i < 15; i++) {
        const x = -.20 + i * .027;
        tube([x, -.145, 0], [x, -.185, 0], .003, 120, .9);
      }
      for (let i = 0; i < 22; i++) {
        const x = -.33 + i * .031;
        tube([x, -.105, -.048], [x, .105, -.048], .0013, 140, .4);
      }
      const letters = [
        [[0, 0], [0, 1], [.65, 1], [.65, .55], [0, .55], [.7, 0]],
        [[1, 1], [1.8, 1]], [[1.4, 1], [1.4, 0]],
        [[2.05, 1], [2.8, 0]], [[2.05, 0], [2.8, 1]],
      ];
      letters.forEach(path => {
        for (let i = 1; i < path.length; i++) {
          const a = path[i - 1], b = path[i];
          tube([-.055 + a[0] * .035, .107 + a[1] * .03, .052], [-.055 + b[0] * .035, .107 + b[1] * .03, .052], .0014, 80);
        }
      });
    }

    const models = { infrastructure, neural: neuralNetwork, loop: deliveryLoop, layers: platformLayers,
      milestones, trophy, compass, book: openBook, racket: tableTennis, gpu: graphicsCard };
    (models[model] || neuralNetwork)();
    for (let i = 0; i < (compact ? 500 : 1800) * quality; i++) {
      const y = random() * 1.8 - .8;
      point([(random() - .5) * (1.3 - y * .45), y, random() - .5], [0, 0, 1], .1 + random() * .25, 2);
    }
    return new Float32Array(points);
  }

  const vertexSource = `
    attribute vec3 aPosition;
    attribute vec3 aNormal;
    attribute vec3 aData;
    uniform vec2 uResolution;
    uniform float uScale;
    uniform float uTime;
    uniform float uAngle;
    uniform float uDissolve;
    uniform float uPixelRatio;
    varying float vAlpha;
    mat3 rotation(float yaw, float tilt) {
      float c = cos(yaw), s = sin(yaw), ct = cos(tilt), st = sin(tilt);
      return mat3(c, s * st, -s * ct, 0., ct, st, s, -c * st, c * ct);
    }
    void main() {
      float seed = aData.y;
      mat3 turn = rotation(uAngle, .24);
      vec3 p = turn * aPosition;
      vec3 n = turn * aNormal;
      float scatter = smoothstep(seed * .18, .82 + seed * .18, uDissolve);
      // Gaussian destinations have no outer shell and forget the source geometry.
      // Uneven drift breaks up the cloud; edge fading below avoids canvas clipping.
      float radius = sqrt(-2. * log(max(.0001, fract(seed * 73.137 + .17))));
      float theta = fract(seed * 179.413 + .29) * 6.283185;
      vec2 extent = uResolution / (2. * uScale);
      vec3 dust = vec3(radius * cos(theta) * extent.x * .85,
        radius * sin(theta) * extent.y * .85, (fract(seed * 93.7) - .5) * .6);
      dust.x += sin(uTime * .38 + seed * 127.1 + dust.y * 2.) * .12;
      dust.y += cos(uTime * .31 + seed * 311.7 + dust.x * 2.) * .14;
      p = mix(p, dust, scatter);
      float facing = .20 + .80 * max(0., n.z);
      float rim = pow(1. - abs(n.z), 4.);
      vAlpha = aData.x * (.28 + .65 * facing + .45 * rim);
      if (aData.z > .5) vAlpha = aData.x * (.7 + .3 * abs(n.z));
      float pulse = 0.;
      if (aData.z > 2.5) {
        float wave = fract((.35 - aPosition.y) * .94 - uTime * .25 + 1.);
        float distance = min(wave, 1. - wave);
        pulse = exp(-distance * distance * 420.);
        vAlpha *= (aData.z > 3.5 ? .65 : .24) + pulse * .85;
      }
      vAlpha *= 1. - scatter * .96;
      if (aData.z > 1.5 && aData.z < 2.5) {
        p = aPosition;
        p.x += sin(uTime * .15 + seed * 30.) * .025;
        p.y = mod(p.y + uTime * .013 + .8, 1.8) - .8;
        vAlpha = aData.x * .55;
      }
      float perspective = 2.8 / (2.8 - p.z);
      vec2 screen = p.xy * perspective * uScale;
      vec2 clip = screen / uResolution * 2.;
      vec2 edgeFade = 1. - smoothstep(vec2(.58), vec2(.98), abs(clip));
      float fadeWeight = aData.z > 1.5 && aData.z < 2.5 ? 1. : min(1., scatter * 3.);
      vAlpha *= mix(1., edgeFade.x * edgeFade.y, fadeWeight);
      gl_Position = vec4(clip, 0., 1.);
      gl_PointSize = uPixelRatio * (.75 + seed * .40 + pulse * .25 * (1. - scatter)) * clamp(perspective, .7, 1.3);
    }
  `;
  const fragmentSource = `
    precision mediump float;
    uniform vec3 uColor;
    varying float vAlpha;
    void main() {
      float radius = length(gl_PointCoord - .5);
      float edge = 1. - smoothstep(.30, .5, radius);
      float alpha = clamp(vAlpha * edge, 0., 1.);
      gl_FragColor = vec4(uColor * alpha, alpha);
    }
  `;

  function webglRenderer(canvas, geometry) {
    const gl = canvas.getContext('webgl', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true, powerPreference: 'low-power' });
    if (!gl) return null;
    const shaders = [], buffers = [];
    let program;
    const dispose = () => {
      buffers.forEach(buffer => gl.deleteBuffer(buffer));
      shaders.forEach(shader => gl.deleteShader(shader));
      if (program) gl.deleteProgram(program);
    };
    try {
      const compile = (type, source) => {
        const shader = gl.createShader(type);
        shaders.push(shader);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('Particle shader unavailable');
        return shader;
      };
      program = gl.createProgram();
      gl.attachShader(program, compile(gl.VERTEX_SHADER, vertexSource));
      gl.attachShader(program, compile(gl.FRAGMENT_SHADER, fragmentSource));
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error('Particle renderer unavailable');
      gl.useProgram(program);
      const buffer = gl.createBuffer();
      buffers.push(buffer);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      gl.bufferData(gl.ARRAY_BUFFER, geometry, gl.STATIC_DRAW);
      ['aPosition', 'aNormal', 'aData'].forEach((name, index) => {
        const attribute = gl.getAttribLocation(program, name);
        gl.enableVertexAttribArray(attribute);
        gl.vertexAttribPointer(attribute, 3, gl.FLOAT, false, 36, index * 12);
      });
      const uniforms = Object.fromEntries(['uResolution', 'uScale', 'uTime', 'uAngle', 'uDissolve', 'uPixelRatio', 'uColor'].map(name => [name, gl.getUniformLocation(program, name)]));
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
      gl.clearColor(0, 0, 0, 0);
      return {
        dispose,
        draw({ width, height, ratio, scale, time, angle, dissolve, dark }) {
          gl.viewport(0, 0, canvas.width, canvas.height);
          gl.clear(gl.COLOR_BUFFER_BIT);
          gl.uniform2f(uniforms.uResolution, width, height);
          gl.uniform1f(uniforms.uScale, scale);
          gl.uniform1f(uniforms.uTime, time);
          gl.uniform1f(uniforms.uAngle, angle);
          gl.uniform1f(uniforms.uDissolve, dissolve);
          gl.uniform1f(uniforms.uPixelRatio, ratio);
          const color = dark ? .97 : .12;
          gl.uniform3f(uniforms.uColor, color, color, color);
          gl.drawArrays(gl.POINTS, 0, geometry.length / 9);
        },
      };
    } catch {
      dispose();
      return null;
    }
  }

  // A lower density canvas rendering keeps the effect available without WebGL.
  function canvasRenderer(canvas, geometry) {
    const context = canvas.getContext('2d');
    if (!context) return null;
    return {
      dispose() {},
      draw({ width, height, ratio, scale, time, angle, dissolve, dark }) {
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
        context.clearRect(0, 0, width, height);
        context.fillStyle = dark ? '#f7f7f7' : '#202020';
        const c = Math.cos(angle), s = Math.sin(angle), ct = Math.cos(.24), st = Math.sin(.24);
        for (let i = 0; i < geometry.length; i += 36) {
          const seed = geometry[i + 7], kind = geometry[i + 8];
          const scatter = smooth((dissolve - seed * .18) / .82);
          let x = geometry[i] * c + geometry[i + 2] * s;
          const z0 = -geometry[i] * s + geometry[i + 2] * c;
          let y = geometry[i + 1] * ct - z0 * st;
          let z = geometry[i + 1] * st + z0 * ct;
          const radius = Math.sqrt(-2 * Math.log(Math.max(.0001, (seed * 73.137 + .17) % 1)));
          const theta = ((seed * 179.413 + .29) % 1) * TAU;
          let dustX = radius * Math.cos(theta) * width / (2 * scale) * .85;
          let dustY = radius * Math.sin(theta) * height / (2 * scale) * .85;
          const dustZ = ((seed * 93.7) % 1 - .5) * .6;
          dustX += Math.sin(time * .38 + seed * 127.1 + dustY * 2) * .12;
          dustY += Math.cos(time * .31 + seed * 311.7 + dustX * 2) * .14;
          x += (dustX - x) * scatter;
          y += (dustY - y) * scatter;
          z += (dustZ - z) * scatter;
          let alpha = geometry[i + 6] * (1 - scatter * .96);
          if (kind > 2.5) {
            const wave = ((.35 - geometry[i + 1]) * .94 - time * .25 + 1) % 1;
            const wrapped = (wave + 1) % 1;
            const distance = Math.min(wrapped, 1 - wrapped);
            alpha *= (kind > 3.5 ? .65 : .24) + Math.exp(-distance * distance * 420) * .85;
          }
          if (kind > 1.5 && kind < 2.5) {
            x = geometry[i] + Math.sin(time * .15 + seed * 30) * .025;
            y = (geometry[i + 1] + time * .013 + .8) % 1.8 - .8;
            z = geometry[i + 2];
            alpha = geometry[i + 6] * .55;
          }
          const perspective = 2.8 / (2.8 - z);
          const clipX = x * perspective * scale * 2 / width;
          const clipY = y * perspective * scale * 2 / height;
          const edgeFade = (1 - smooth((Math.abs(clipX) - .58) / .4)) * (1 - smooth((Math.abs(clipY) - .58) / .4));
          const fadeWeight = kind > 1.5 && kind < 2.5 ? 1 : Math.min(1, scatter * 3);
          alpha *= 1 + (edgeFade - 1) * fadeWeight;
          context.globalAlpha = Math.max(0, Math.min(1, alpha));
          context.fillRect(width / 2 + x * perspective * scale, height / 2 - y * perspective * scale, .8, .8);
        }
        context.globalAlpha = 1;
      },
    };
  }

  const scenes = canvases.map(original => {
    const compact = Boolean(original.closest('.particle-accent'));
    const geometry = makeModel(original.dataset.model, compact);
    let canvas = original;
    let renderer = webglRenderer(canvas, geometry);
    if (!renderer) {
      canvas = original.cloneNode();
      original.replaceWith(canvas);
      renderer = canvasRenderer(canvas, geometry);
    }
    const scene = {
      canvas, renderer, compact, direction: Number(canvas.dataset.direction),
      modelScale: { infrastructure: .96, neural: 1.04, loop: 1.12, layers: 1 }[canvas.dataset.model] || 1,
      width: 0, height: 0, ratio: 1, visible: false, elapsed: 0,
    };
    // Recover to Canvas 2D if the browser evicts a GPU context.
    canvas.addEventListener('webglcontextlost', event => {
      event.preventDefault();
      scene.renderer?.dispose();
      const replacement = scene.canvas.cloneNode();
      scene.canvas.replaceWith(replacement);
      scene.canvas = replacement;
      scene.renderer = canvasRenderer(replacement, geometry);
      resize();
    }, { once: true });
    return scene;
  });

  let lastFrame = 0, frame = 0;
  let dark = document.documentElement.dataset.theme === 'dark';

  function draw(visibleOnly = false) {
    scenes.forEach(scene => {
      if (!scene.renderer || !scene.width || !scene.height || (visibleOnly && !scene.visible)) return;
      // Accents pause independently, so the end-of-page shape starts formed.
      const time = scene.elapsed * (scene.compact ? .7 : 1);
      const cycle = time % 18;
      const dissolve = cycle < 8 ? 0 : cycle < 12 ? smooth((cycle - 8) / 4)
        : cycle < 14 ? 1 : 1 - smooth((cycle - 14) / 4);
      scene.renderer.draw({
        ...scene, dark, time, dissolve,
        angle: scene.direction * (time * .19 + .55),
        scale: Math.min(scene.width * 1.08, scene.height * .91) * scene.modelScale,
      });
    });
  }

  function shouldAnimate() {
    return !reducedMotion.matches && !document.hidden && scenes.some(scene => scene.visible && scene.renderer);
  }

  function animate(now) {
    frame = 0;
    if (!shouldAnimate()) { lastFrame = 0; return; }
    if (lastFrame) {
      const delta = Math.min((now - lastFrame) / 1000, .1);
      scenes.forEach(scene => { if (scene.visible) scene.elapsed += delta; });
    }
    lastFrame = now;
    draw(true);
    frame = requestAnimationFrame(animate);
  }

  function syncPlayback() {
    if (shouldAnimate()) {
      if (!frame) { lastFrame = 0; frame = requestAnimationFrame(animate); }
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      lastFrame = 0;
    }
  }

  function resize() {
    scenes.forEach(scene => {
      const bounds = scene.canvas.parentElement.getBoundingClientRect();
      scene.width = bounds.width;
      scene.height = bounds.height;
      scene.ratio = Math.min(window.devicePixelRatio || 1, 2);
      scene.canvas.width = Math.round(bounds.width * scene.ratio);
      scene.canvas.height = Math.round(bounds.height * scene.ratio);
    });
    draw();
  }

  const resizeObserver = new ResizeObserver(resize);
  const visibilityObserver = new IntersectionObserver(entries => {
    entries.forEach(entry => {
      const scene = scenes.find(item => item.canvas.parentElement === entry.target);
      if (scene) scene.visible = entry.isIntersecting;
    });
    syncPlayback();
  });
  scenes.forEach(scene => {
    resizeObserver.observe(scene.canvas.parentElement);
    visibilityObserver.observe(scene.canvas.parentElement);
  });
  const themeObserver = new MutationObserver(() => {
    dark = document.documentElement.dataset.theme === 'dark';
    draw();
  });
  themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  reducedMotion.addEventListener('change', () => {
    if (reducedMotion.matches) scenes.forEach(scene => { scene.elapsed = 0; });
    draw();
    syncPlayback();
  });
  document.addEventListener('visibilitychange', syncPlayback);
  window.addEventListener('resize', resize);
  window.addEventListener('pagehide', event => {
    cancelAnimationFrame(frame);
    frame = 0;
    if (event.persisted) return;
    resizeObserver.disconnect();
    visibilityObserver.disconnect();
    themeObserver.disconnect();
    scenes.forEach(scene => scene.renderer?.dispose());
  });
  window.addEventListener('pageshow', syncPlayback);
  resize();
  syncPlayback();
})();
