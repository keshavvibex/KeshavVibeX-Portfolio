// Isometric desk scene. mountHeroScene draws into `stage` and returns a cleanup function.
export function mountHeroScene(stage, read) {
  const events = new AbortController(), { signal } = events;
  let raf = 0;
  stage.replaceChildren();
  const NS = 'http://www.w3.org/2000/svg';
  const mk = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); p && p.appendChild(e); return e };
  const svg = mk('svg', { viewBox: '0 0 400 320', 'aria-hidden': 'true', style: 'display:block;width:100%;touch-action:pan-y' }, stage);
  const S = 1.15, P = (x, y, z = 0) => [138 + (x - y) * .866 * S, 162 + ((x + y) / 2 - z) * S];
  const pts = a => a.map(p => P(...p).map(n => n.toFixed(1)).join()).join(' ');
  /* f>0 lightens, f<0 darkens: one light source, from the upper left */
  const shade = (c, f) => '#' + [1, 3, 5].map(i => { const v = parseInt(c.slice(i, i + 2), 16); return Math.round(f > 0 ? v + (255 - v) * f : v * (1 + f)).toString(16).padStart(2, '0') }).join('');
  const face = (g, a, fill, extra = {}) => mk('polygon', { points: pts(a), fill, stroke: fill, 'stroke-width': .6, 'stroke-linejoin': 'round', ...extra }, g);
  function box(g, x, y, z, w, d, h, c) {
    const X = x + w, Y = y + d, Z = z + h;
    face(g, [[x, Y, z], [X, Y, z], [X, Y, Z], [x, Y, Z]], c);
    face(g, [[X, y, z], [X, Y, z], [X, Y, Z], [X, y, Z]], shade(c, -.3));
    face(g, [[x, y, Z], [X, y, Z], [X, Y, Z], [x, Y, Z]], shade(c, .22));
  }
  function disc(g, x, y, z, r, fill, extra = {}) { const [cx, cy] = P(x, y, z); return mk('ellipse', { cx, cy, rx: r * S * 1.22, ry: r * S * .71, fill, ...extra }, g) }
  function cyl(g, x, y, z, r, h, c, r2 = r) {
    const [a, b] = P(x, y, z), [, t] = P(x, y, z + h), k = S * 1.22, q = S * .71;
    mk('path', { d: `M${a - r * k} ${b}A${r * k} ${r * q} 0 0 0 ${a + r * k} ${b}L${a + r2 * k} ${t}H${a - r2 * k}Z`, fill: shade(c, -.18) }, g);
    disc(g, x, y, z + h, r2, shade(c, .2));
  }
  const blur = mk('filter', { id: 'soft', x: '-60%', y: '-60%', width: '220%', height: '220%' }, mk('defs', {}, svg));
  mk('feGaussianBlur', { stdDeviation: 5 }, blur);
  mk('ellipse', { cx: 185, cy: 262, rx: 175, ry: 54, fill: '#ff8a4c', opacity: .13 }, svg);
  const floor = mk('g', { filter: 'url(#soft)', opacity: .22 }, svg);
  [[72, 36, 52], [62, 88, 24], [167, 11, 18], [-42, 44, 24]].forEach(([x, y, r]) => disc(floor, x, y, 0, r, '#8a3a12'));

  const parts = [];
  function part(name) { const g = mk('g', {}, svg); parts.push({ name, g, x: 0, y: 0, vx: 0, vy: 0, tx: 0, ty: 0 }); return g }
  let g = part('flow');
  const link = (a, b) => mk('polyline', { points: pts([a, [b[0], a[1], a[2]], b]), fill: 'none', stroke: '#c4c3cb', 'stroke-width': 1.4 }, g);
  const nodes = [[46, 152, '#e9e6df'], [64, 152, '#e9e6df'], [52, 134, '#f2a63b'], [84, 142, '#ff4d1f'], [78, 118, '#5b8def'], [112, 126, '#f2a63b'], [116, 104, '#ff4d1f']];
  [[0, 2], [1, 3], [2, 4], [3, 5], [4, 6], [5, 6]].forEach(([a, b]) => link([nodes[a][0] + 7, -8, nodes[a][1] + 4], [nodes[b][0] + 7, -8, nodes[b][1] + 4]));
  nodes.forEach(([x, z, c]) => box(g, x, -10, z, 15, 5, 8, c));
  g = part('books'); parts[parts.length - 1].fixed = true;
  const sb = (x, y, z, w, d, h, c) => box(g, y - 92, x + 74, z, d, w, h, c);
  sb(-50, 40, 0, 40, 2, 80, '#c97f3e'); sb(-50, 40, 0, 3, 18, 80, '#eda45c');
  ['#c9442a', '#f2a63b', '#5b8def', '#3f9e6b', '#e9e6df', '#8b6bb1'].forEach((c, i, all) => {
    if (i < 3) {
      const z = i * 26; sb(-47, 42, z, 34, 16, 3, '#de9450');
      for (let n = 0; n < 6; n++)if (!(i === 1 && n === 3)) sb(-45 + n * 5.2, 44, z + 3, 4.4, 11, 16 + (n * 5 + i * 3) % 6, all[(n + i * 2) % 6]);
    }
  });
  sb(-13, 40, 0, 3, 18, 80, '#eda45c'); sb(-50, 40, 78, 40, 18, 3, '#f3b06a');

  /* tall floor lamp behind the desk */
  g = part('lamp'); parts[parts.length - 1].fixed = true;
  const [lx, ly] = P(0, -16, 118);
  const grad = mk('linearGradient', { id: 'beam', x1: 0, y1: 0, x2: 0, y2: 1 }, mk('defs', {}, g));
  mk('stop', { offset: 0, 'stop-color': '#ffe680', 'stop-opacity': .7 }, grad); mk('stop', { offset: 1, 'stop-color': '#ffe680', 'stop-opacity': 0 }, grad);
  const beam = mk('path', { d: `M${lx - 17} ${ly + 3}L${lx - 48} ${ly + 112}H${lx + 48}L${lx + 17} ${ly + 3}Z`, fill: 'url(#beam)' }, g);
  cyl(g, 0, -16, 0, 13, 4, '#3a4050'); cyl(g, 0, -16, 4, 2, 110, '#8b8f9c');
  const bulb = disc(g, 0, -16, 112, 10, '#777');
  const hood = mk('g', {}, g); cyl(hood, 0, -16, 112, 14, 17, '#e4492c', 7);
  function lamp(lit) {
    bulb.setAttribute('fill', lit ? '#fff3a0' : '#6b6f7a'); beam.setAttribute('opacity', lit ? 1 : 0);
    hood.style.filter = lit ? 'brightness(1.25) drop-shadow(0 0 8px #ffd84d)' : '';
  }
  beam.style.transition = 'opacity .3s'; hood.style.transition = 'filter .3s';
  lamp(false);
  g = part('desk');
  [[3, 3], [121, 3], [3, 53], [121, 53]].forEach(([x, y]) => box(g, x, y, 0, 6, 6, 44, '#de9450'));
  box(g, 0, 0, 44, 130, 62, 3, '#f3b06a'); box(g, 4, 4, 47, 122, 54, 1, '#4a5878');
  const screens = [];
  function monitor(name, x, w, h) {
    const m = part(name), y = 13;
    box(m, x + w / 2 - 10, y - 2, 48, 20, 13, 2, '#cfd4e0'); box(m, x + w / 2 - 3, y, 50, 6, 3, 12, '#aeb3c0');
    box(m, x, y + 3, 58, w, 4, h, '#262b38');
    const Y = y + 7.1;
    face(m, [[x + 3, Y, 61], [x + w - 3, Y, 61], [x + w - 3, Y, 55 + h], [x + 3, Y, 55 + h]], '#111a30');
    for (let i = 0; i * 5 < h - 12; i++) {
      const u = x + 6 + [0, 4, 8, 8, 4][i % 5], z = 52 + h - i * 5, len = Math.min(w - (u - x) - 6, 12 + (i * 13) % 31);
      screens.push({ Y, u, z, len, el: mk('line', { stroke: ['#ff8a5c', '#7fd6a8', '#8fb4ff', '#cfd4e0'][i % 4], 'stroke-width': 1.6, 'stroke-linecap': 'round' }, m) });
    }
    face(m, [[x + 3, Y, 61], [x + w * .35, Y, 61], [x + w * .6, Y, 55 + h], [x + 3, Y, 55 + h]], '#fff', { opacity: .06 });
  }
  monitor('screen', 18, 52, 56); monitor('side screen', 76, 48, 40);
  g = part('keys');
  box(g, 38, 36, 48, 42, 16, 2.5, '#cfd4e0');
  for (let r = 0; r < 3; r++)for (let c = 0; c < 9; c++)box(g, 40 + c * 4.4, 38 + r * 4.4, 50.5, 3.2, 3, .8, '#f3f2ef');
  box(g, 86, 42, 48, 7, 10, 3, '#e9e6df');
  g = part('mug');
  mk('circle', { cx: P(112, 40, 55)[0] + 9, cy: P(112, 40, 55)[1], r: 4, fill: 'none', stroke: '#cfcac0', 'stroke-width': 2.5 }, g);
  cyl(g, 112, 40, 48, 6, 13, '#e9e6df'); disc(g, 112, 40, 60.5, 4.5, '#5a3a24');
  const [ux, uy] = P(112, 44, 54);
  mk('text', { x: ux - 2, y: uy, 'text-anchor': 'middle', fill: '#4a5878', style: 'font:700 6px ui-monospace,monospace' }, g).textContent = '</>';
  box(g, 96, 44, 48, 16, 9, 1.5, '#262b38');
  cyl(g, 120, 16, 48, 5, 9, '#e4602c', 7);
  const [dx0, dy0] = P(120, 16, 58);
  [[-7, -6, -50], [6, -8, 40], [0, -13, 0], [-4, -11, -20], [5, -3, 75], [-8, -1, -80]].forEach(([x, y, a], i) => mk('ellipse', { cx: dx0 + x, cy: dy0 + y, rx: 3.4, ry: 7, fill: i % 2 ? '#3f9e5f' : '#2b7d46', transform: `rotate(${a} ${dx0 + x} ${dy0 + y})` }, g));
  g = part('plant'); parts[parts.length - 1].fixed = true;
  const leaves = [], flowers = [];
  const pd = mk('defs', {}, g);
  function ramp(tag, id, stops, attrs) { const gr = mk(tag, { id, ...attrs }, pd); stops.forEach(([o, c]) => mk('stop', { offset: o, 'stop-color': c }, gr)); return `url(#${id})` }
  const clay = ramp('linearGradient', 'pot', [[0, '#f4f2ef'], [.35, '#ffffff'], [1, '#c9c4bd']]);
  const greens = [['#1f7a3f', '#0f4f2a'], ['#2f9e4f', '#176338'], ['#4cb862', '#1f7a3f']].map(([a, b], i) => ramp('linearGradient', 'leaf' + i, [[0, a], [1, b]], { x1: 0, y1: 0, x2: 1, y2: 1 }));
  const [qx, qy] = P(167, 9, 0);
  /* saucer, tapered pot, rim, soil */
  mk('ellipse', { cx: qx, cy: qy + 1, rx: 19, ry: 8, fill: '#d3cec7' }, g);
  mk('path', { d: `M${qx - 18} ${qy - 33}L${qx - 12} ${qy - 3}Q${qx} ${qy + 7} ${qx + 12} ${qy - 3}L${qx + 18} ${qy - 33}Z`, fill: clay }, g);
  mk('path', { d: `M${qx - 20} ${qy - 37}V${qy - 31}Q${qx} ${qy - 18} ${qx + 20} ${qy - 31}V${qy - 37}Z`, fill: clay }, g);
  mk('ellipse', { cx: qx, cy: qy - 37, rx: 20, ry: 9, fill: '#ffffff' }, g);
  mk('ellipse', { cx: qx, cy: qy - 36, rx: 16, ry: 6.5, fill: '#35221a' }, g);
  mk('path', { d: `M${qx - 13} ${qy - 27}L${qx - 9} ${qy - 7}`, stroke: '#fff', 'stroke-opacity': .35, 'stroke-width': 3, 'stroke-linecap': 'round', fill: 'none' }, g);

  /* split leaf, base at 0,0 and tip at 0,-34 */
  const HALF = 'M0 0C9 3 17-2 18-9L8-12L19-15C19-19 18-21 16-23L7-20L13-27C9-31 4-33 0-34Z';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  /* [dx, dy from soil, turn, size, tone], back leaves first */
  [[-2, -78, -8, 1.05, 0], [-18, -62, -48, .95, 0], [20, -64, 42, 1, 0], [-24, -34, -82, .9, 1], [24, -36, 78, .95, 1],
  [9, -60, 18, 1, 1], [-11, -48, -28, 1.05, 1], [17, -22, 108, .75, 2], [-15, -18, -112, .7, 2], [3, -38, 8, .9, 2]]
    .forEach(([dx, dy, rot, size, tone], i) => {
      const x = qx + dx, y = qy - 36 + dy;
      mk('path', { d: `M${qx + dx * .15} ${qy - 36}Q${qx + dx * .1} ${y + 6} ${x} ${y}`, fill: 'none', stroke: '#3d7a4c', 'stroke-width': 2.4, 'stroke-linecap': 'round' }, g);
      const l = mk('g', {}, g), w = mk('g', {}, l);
      mk('path', { d: HALF, fill: greens[tone] }, w);
      mk('path', { d: HALF, fill: greens[tone], transform: 'scale(-1 1)' }, w);
      mk('path', { d: HALF, fill: '#000', opacity: .16, transform: 'scale(-1 1)' }, w);
      mk('path', { d: 'M0 0Q1-17 0-31M0-7L11-12M0-7L-11-12M0-15L11-21M0-15L-11-21M0-23L7-28M0-23L-7-28', fill: 'none', stroke: '#c5efc9', 'stroke-opacity': .6, 'stroke-width': .7, 'stroke-linecap': 'round' }, w);
      if (!calm) mk('animateTransform', { attributeName: 'transform', type: 'rotate', values: '-2.5;2.5;-2.5', dur: 3.5 + i % 4 * .7 + 's', repeatCount: 'indefinite' }, w);
      leaves.push({ l, x, y, rot, size });
    });
  for (const [i, n] of [0, 1, 2, 5, 6, 4, 3].entries()) {
    const f = leaves[n], a = f.rot * Math.PI / 180, x = f.x + Math.sin(a) * 32 * f.size, y = f.y - Math.cos(a) * 32 * f.size;
    const el = mk('g', {}, g), [outer, inner] = [['#f2557f', '#ffa8bd'], ['#f58a1f', '#ffcb6b'], ['#e8e4ff', '#fff']][i % 3];
    for (const [turn, len, fill] of [[0, 8, outer], [36, 5.5, inner]])
      for (let k = 0; k < 5; k++)mk('path', { d: `M0 0C-${len * .8}-${len * .5}-${len * .5}-${len * 1.2} 0-${len}C${len * .5}-${len * 1.2} ${len * .8}-${len * .5} 0 0Z`, fill, transform: `rotate(${turn + k * 72})` }, el);
    mk('circle', { r: 2.4, fill: '#ffd23f' }, el);
    for (let k = 0; k < 5; k++)mk('circle', { cx: Math.cos(k * 1.26) * 3, cy: Math.sin(k * 1.26) * 3, r: .7, fill: '#8a4a00' }, el);
    flowers.push({ el, x, y, delay: i * .06 });
  }
  function setBloom(k) {
    for (const f of leaves) f.l.setAttribute('transform', `translate(${f.x} ${f.y}) rotate(${f.rot * (1 + .1 * k)}) scale(${f.size * 1.14 * (1 + .15 * k)})`);
    for (const f of flowers) {
      const n = Math.max(0, Math.min(1, (k - f.delay) / .6));
      f.el.setAttribute('transform', `translate(${f.x} ${f.y}) scale(${n}) rotate(${90 * n})`);
    }
  }
  setBloom(0);
  function limb(m, c, w, ...j) {
    const a = { points: pts(j), fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    mk('polyline', { ...a, stroke: shade(c, -.3), 'stroke-width': w * S }, m);
    mk('polyline', { ...a, stroke: c, 'stroke-width': w * S * .68, transform: 'translate(-1 -1)' }, m);
  }
  g = part('developer');
  const seat = g; parts[parts.length - 1].fixed = true; /* man + chair: never scatters */
  function sitter(angle) {
    seat.replaceChildren();
    const C = Math.cos(angle), N = Math.sin(angle);
    const R = ([x, y, z]) => [62 + (x - 62) * C - (y - 88) * N, 88 + (x - 62) * N + (y - 88) * C, z];
    const depth = (...j) => j.map(R).reduce((n, q) => n + q[0] + q[1], 0) / j.length;
    const mid = 150;
    const line = (c, w, ...j) => limb(seat, c, w, ...j.map(R));
    function block(x, y, z, w, d, h, c) {
      const q = [[x, y], [x + w, y], [x + w, y + d], [x, y + d]].map(([u, v]) => R([u, v, 0]));
      q.forEach((m, i) => {
        const n = q[(i + 1) % 4], nx = n[1] - m[1], ny = m[0] - n[0];
        if (nx + ny > 0) face(seat, [[m[0], m[1], z], [n[0], n[1], z], [n[0], n[1], z + h], [m[0], m[1], z + h]], shade(c, nx > ny ? -.3 : 0));
      });
      face(seat, q.map(m => [m[0], m[1], z + h]), shade(c, .22));
    }
    const ball = (at, r, fill) => { const [cx, cy] = P(...R(at)); mk('circle', { cx, cy, r: r * S, fill }, seat) };
    /* wheels and stem, back ones first */
    [0, 1, 2, 3, 4].map(i => [62 + 18 * Math.cos(i * 1.257), 88 + 18 * Math.sin(i * 1.257)]).sort((m, n) => depth([...m, 0]) - depth([...n, 0]))
      .forEach(([x, y]) => { line('#2a3044', 4, [62, 88, 7], [x, y, 5]); disc(seat, ...R([x, y, 2]), 3, '#15171f') });
    cyl(seat, 62, 88, 7, 3, 22, '#aeb3c0');
    const shin = x => {
      line('#2f4470', 10.5, [x, 62, 37], [x, 62.5, 24]); line('#2f4470', 8.5, [x, 62.5, 24], [x, 62, 10]);
      line('#1f2f52', 7, [x, 62, 12], [x, 62, 10.5]); /* cuff */
      line('#f3f2ef', 9, [x, 64, 6], [x, 54, 5]); line('#c9442a', 2.2, [x, 63, 7], [x, 57, 7]); line('#8b8f9c', 2.5, [x, 65, 2], [x, 53, 2]);
    };
    const legs = [53, 71].sort((m, n) => depth([m, 62, 0]) - depth([n, 62, 0]));
    const hidden = x => depth([x, 62, 0]) < mid;
    legs.filter(hidden).forEach(shin);
    block(46, 74, 29, 32, 28, 6, '#3a4766');
    line('#2f4470', 17, [55, 85, 39], [69, 85, 39]); /* hips */
    legs.forEach(x => line('#3b5488', 12, [x < 62 ? 56 : 68, 84, 39], [x, 73, 39], [x, 62, 37]));
    legs.filter(x => !hidden(x)).forEach(shin);
    const arm = (sx, ex, hx) => () => {
      line('#1e2433', 11, [sx, 80, 67], [(sx + ex) / 2, 75, 59]); line('#171c28', 8.5, [(sx + ex) / 2, 75, 59], [ex, 70, 54]);
      line('#d9a07a', 5.6, [ex, 70, 54], [hx, 53, 52]); line('#141824', 7, [ex, 70, 54], [ex + (hx - ex) * .14, 67.5, 53.7]);
      line('#d9a07a', 6.5, [hx, 53, 52], [hx, 50, 51.5]);
      for (const d of [-2, 0, 2]) line('#d9a07a', 2, [hx + d, 50, 51.5], [hx + d, 46, 51]);
      line('#262b38', 2.6, [hx + (ex - hx) * .1, 54.7, 52.2], [hx + (ex - hx) * .14, 56, 52.4]); /* watch band */
    };
    const torso = () => {
      line('#141824', 21, [57, 83, 44.5], [67, 83, 44.5]); /* ribbed hem */
      line('#1e2433', 21, [57, 83, 46.5], [67, 83, 46.5]);
      line('#1e2433', 23, [62, 83, 47], [62, 80, 60]);
      line('#1e2433', 15, [52, 80, 66], [62, 79, 68], [72, 80, 66]);
      if (depth([62, 95, 60]) > depth([62, 75, 60])) { /* clean back seam */
        line('#141824', 1.2, [62, 93, 44], [62, 90, 62]);
      } else {
        line('#ff4d1f', 2.5, [57, 72, 70], [62, 70, 66], [67, 72, 70]);
        line('#ff4d1f', 1.4, [59.5, 71, 67], [59.5, 70.5, 57]); line('#ff4d1f', 1.4, [64.5, 71, 67], [64.5, 70.5, 57]); /* drawstrings */
      }
    };
      const upper = [
        [depth([47, 70, 54]), arm(50, 44, 54)],
        [depth([80, 70, 54]), arm(74, 81, 71)],
        [depth([62, 81, 54]), torso],
        [depth([62, 105, 54]), () => { block(59, 101, 32, 6, 3, 14, '#2a3044'); block(47, 103, 42, 30, 5, 26, '#46557a') }]
      ];
      upper.sort((m, n) => m[0] - n[0]).forEach(u => u[1]());

      /* head: face looks toward -y */
      line('#c98d68', 7.5, [62, 78, 70], [62, 77, 79]);
      const centre = depth([62, 76, 87]), ears = [51.8, 72.2];
      const phone = x => { ball([x, 76.5, 86], 5, '#262b38'); ball([x < 62 ? x - .8 : x + .8, 76.5, 86], 2.6, '#5b8def') };
      ears.filter(x => depth([x, 76, 87]) < centre).forEach(phone);
      const hair = '#18181b', shine = '#32323a';
      if (depth([62, 86, 87]) > centre) { /* back of head */
        ball([62, 76, 86], 10, '#d9a07a'); ball([62, 78, 89], 10.8, hair); ball([62, 77, 94.5], 9.6, hair);
        ball([58, 76, 95.5], 5.4, hair); ball([66, 76, 95.5], 5.2, hair); ball([59, 79, 95], 3.6, shine);
      } else {
        ball([62, 79, 88], 10.8, hair); ball([62, 76, 85.5], 9.4, '#e0a981');
        ball([62, 75, 95.5], 7.4, hair); ball([56.5, 73.5, 94.5], 5.4, hair); ball([66.5, 73.5, 95], 4.8, hair); ball([61, 72.5, 96.5], 4.2, hair); ball([60, 73, 97], 2.2, shine);
        for (const x of [58, 66]) if (depth([x, 69, 86]) > centre) {
          ball([x, 68, 86], 1.2, '#1c1412'); line(hair, 1.4, [x - 2.2, 68, 89.6], [x + 2.2, 68, 90]);
          const [gx, gy] = P(x, 67.2, 86); mk('circle', { cx: gx, cy: gy, r: 4.2, fill: 'none', stroke: '#1c202b', 'stroke-width': 1.4 }, seat); /* glasses lens */
        }
        if (depth([62, 67.2, 86]) > centre) line('#1c202b', 1.3, [60.5, 67.2, 86.2], [63.5, 67.2, 86.2]); /* glasses bridge */
        if (depth([62, 66.8, 84]) > centre) line('#c98d68', 1.2, [62, 67, 85.2], [62, 66.4, 83.2]); /* nose */
        if (depth([62, 67, 82]) > centre) line('#9c5a48', 1.2, [59.5, 68, 80.8], [62, 67.5, 79.8], [64.5, 68, 80.8]); /* smile */
      }
      ears.filter(x => depth([x, 76, 87]) >= centre).forEach(phone);
      line('#262b38', 3.2, [51.8, 76.5, 88], [54, 77, 96], [62, 78, 99.5], [70, 77, 96], [72.2, 76.5, 88]);
    }
    sitter(0);
    g = part('cat'); parts[parts.length - 1].fixed = true;
    const FUR = '#fffaf4', DARK = '#c9a084', CREAM = '#ffffff', GINGER = '#f59a45';
    /* soft scalloped coat: each bump is a curve pushed outward */
    function fluff(to, cx, cy, rx, ry, n) {
      const at = (i, k) => { const a = i / n * Math.PI * 2; return `${(cx + Math.cos(a) * rx * k).toFixed(1)} ${(cy + Math.sin(a) * ry * k).toFixed(1)}` };
      let d = 'M' + at(0, 1);
      for (let i = 0; i < n; i++)d += `Q${at(i + .5, 1.2)} ${at(i + 1, 1)}`;
      return mk('path', { d, fill: FUR, stroke: DARK, 'stroke-width': .7 }, to);
    }
    const cat = mk('g', { transform: 'translate(174 282) scale(1.22)' }, g);
    mk('ellipse', { cx: 0, cy: 5, rx: 27, ry: 7, fill: '#000', opacity: .3 }, cat);

    const path = (to, d, fill, extra = {}) => mk('path', { d, fill, ...extra }, to);
    const stroke = (w, c = FUR) => ({ stroke: c, 'stroke-width': w, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    const loop = (el, a) => { if (!calm) mk('animate', { repeatCount: 'indefinite', ...a }, el) };
    /* one cat, never swapped or faded: every part is a number that glides between poses */
    const limbPair = () => [path(cat, '', 'none', stroke(8, DARK)), path(cat, '', 'none', stroke(6.6))];
    const tail = [path(cat, '', 'none', stroke(11.4, DARK)), path(cat, '', 'none', stroke(10, GINGER))];
    const hind = [limbPair(), limbPair()];
    const body = path(cat, '', FUR, { stroke: DARK, 'stroke-width': .8, 'stroke-linejoin': 'round' });
    /* ginger patches, clipped to the body so they follow every pose */
    const clipBody = mk('path', {}, mk('clipPath', { id: 'catclip' }, mk('defs', {}, cat)));
    const patches = mk('g', { 'clip-path': 'url(#catclip)' }, cat);
    const patch = [mk('ellipse', { rx: 13, ry: 11, fill: GINGER }, patches), mk('ellipse', { rx: 7, ry: 6, fill: GINGER }, patches)];
    const front = [limbPair(), limbPair()];
    const h = mk('g', {}, cat);
    for (const k of [-1, 1]) { path(h, `M${k * 12} -4Q${k * 13} -16 ${k * 4} -11Z`, GINGER, stroke(.7, DARK)); path(h, `M${k * 10.5} -7Q${k * 11} -13 ${k * 6} -10Z`, '#f6b7b0') }
    fluff(h, 0, 0, 13, 11, 18);
    for (const k of [-1, 1]) path(h, `M${k * 2} -10.5Q${k * 9} -12 ${k * 12.5} -3Q${k * 8} -2 ${k * 4} -5Z`, GINGER);
    for (const k of [-3, 3]) mk('ellipse', { cx: k, cy: 3.8, rx: 4, ry: 3, fill: CREAM }, h);
    const eyes = [-5, 5].map(x => { const e = mk('g', {}, h); mk('circle', { r: 3, fill: '#6b4226' }, e); mk('circle', { r: 1.6, fill: '#10202e' }, e); mk('circle', { cx: -1, cy: -1, r: .8, fill: '#fff' }, e); return { x, e, lid: path(h, `M${x - 2.8} -1.5q2.8 2.6 5.6 0`, 'none', stroke(1, '#4a2a12')) } });
    const mouth = mk('ellipse', { cx: 0, cy: 6, fill: '#c45a68' }, h);
    path(h, 'M-1.6 1H1.6L0 2.8Z', '#e8828c');
    path(h, 'M-5 4L-15 2M-5 5.5L-14 7M5 4L15 2M5 5.5L14 7', 'none', stroke(.5, '#b9b5ae'));
    const bub = mk('g', {}, cat);
    [['z', 10, -25, 9], ['Z', 19, -32, 12], ['Z', 30, -41, 15]].forEach(([c, x, y, size], i) => {
      const t = mk('text', { x, y, fill: 'currentColor', style: `font:700 ${size}px system-ui,sans-serif` }, bub); t.textContent = c;
      loop(t, { attributeName: 'opacity', values: '.35;1;.35', dur: '1.8s', begin: i * .35 + 's' });
    });

    /* pose: 12 body points, head, tail base and two angles, 4 legs, eyes, yawn, bubble */
    const make = (o) => [...o.body, ...o.head, ...o.tail, ...o.legs, o.eyes, o.yawn, o.bub];
    const sleep = {
      body: [-19, 2, -21, -7, -15, -15, -5, -19, 6, -19, 16, -15, 23, -8, 23, 0, 16, 5, 5, 6, -6, 6, -14, 5],
      head: [-13, -4], tail: [20, -4, 1.7, 3.35], legs: [-10, 0, -13, 4, -3, 1, -5, 5, 12, -6, 8, 2, 16, -6, 13, 2], eyes: 0, yawn: 0, bub: 1
    };
    const STIR = make({ ...sleep, head: [-14, -11], eyes: .55, bub: 0 });
    const SLEEP = make(sleep);
    const STRETCH = make({
      body: [-18, 3, -22, -3, -15, -9, -6, -14, 3, -22, 13, -30, 23, -27, 24, -15, 18, -6, 8, -6, -2, 1, -10, 5],
      head: [-15, -12], tail: [20, -25, -1.35, -.6], legs: [-12, -4, -31, 1, -9, 0, -29, 5, 13, -18, 10, 3, 20, -18, 18, 3], eyes: 0, yawn: 1, bub: 0
    });
    const SIT = make({
      body: [-11, 3, -12, -8, -11, -18, -6, -25, 2, -25, 9, -20, 13, -11, 15, -2, 13, 5, 5, 6, -2, 6, -8, 5],
      head: [-1, -30], tail: [8, 1, .25, -2.05], legs: [-7, -10, -7, 3, 3, -10, 3, 3, 8, -4, 8, 2, 10, -4, 11, 2], eyes: 1, yawn: 0, bub: 0
    });
    let cur = SLEEP.slice(), from = cur, queue = [], start = 0, catAwake = false;
    const f1 = n => n.toFixed(1);
    function drawCat(now) {
      while (queue.length) {
        const [to, ms, wait] = queue[0], k = ms ? Math.max(0, Math.min(1, (now - start - wait) / ms)) : 1;
        const e = k * k * k * (k * (6 * k - 15) + 10); /* no jerk at either end */
        cur = from.map((v, i) => v + (to[i] - v) * e);
        if (k < 1) break;
        queue.shift(); from = cur; start = now;
      }
      const sec = now / 1000, [hx, hy, tx, ty, a0, a1] = cur.slice(24, 30), [eye, yawn, zz] = cur.slice(46);
      const breathe = calm ? 0 : Math.sin(sec * 2) * zz;
      /* body, with a fur bump between each pair of points */
      const pt = Array.from({ length: 12 }, (_, i) => [cur[i * 2], cur[i * 2 + 1] - (cur[i * 2 + 1] < 0 ? breathe * .8 : 0)]);
      const cx = pt.reduce((n, q) => n + q[0], 0) / 12, cy = pt.reduce((n, q) => n + q[1], 0) / 12;
      body.setAttribute('d', pt.reduce((d, q, i) => {
        const n = pt[(i + 1) % 12];
        return d + `Q${f1(cx + ((q[0] + n[0]) / 2 - cx) * 1.18)} ${f1(cy + ((q[1] + n[1]) / 2 - cy) * 1.18)} ${f1(n[0])} ${f1(n[1])}`
      }, `M${f1(pt[0][0])} ${f1(pt[0][1])}`) + 'Z');
      clipBody.setAttribute('d', body.getAttribute('d'));
      [[4, -1], [7, 3]].forEach(([i], n) => { patch[n].setAttribute('cx', f1(pt[i][0] - (n ? -2 : -4))); patch[n].setAttribute('cy', f1(pt[i][1] + (n ? 0 : 4))) });
      [...front, ...hind].forEach((pair, i) => { const [x, y, u, v] = cur.slice(30 + i * 4, 34 + i * 4); for (const el of pair) el.setAttribute('d', `M${f1(x)} ${f1(y)}L${f1(u)} ${f1(v)}`) });
      /* tail: a travelling wave that grows as she sits up */
      let x = tx, y = ty, d = `M${f1(x)} ${f1(y)}`;
      for (let i = 1; i <= 16; i++) {
        const f = i / 16, a = a0 + (a1 - a0) * f * f + (calm ? 0 : Math.sin(sec * 2.4 - f * 3.4) * (.08 + .9 * f * f) * eye);
        x += Math.cos(a) * 3; y += Math.sin(a) * 3; d += `L${f1(x)} ${f1(Math.min(y, 6))}`;
      }
      for (const el of tail) el.setAttribute('d', d);
      h.setAttribute('transform', `translate(${f1(hx)} ${f1(hy - breathe * .5)})`);
      for (const q of eyes) {
        q.e.setAttribute('transform', `translate(${q.x} -1.5) scale(1 ${eye.toFixed(2)})`);
        q.e.style.display = eye > .08 ? '' : 'none'; q.lid.style.display = eye > .08 ? 'none' : '';
      }
      mouth.setAttribute('rx', f1(2.5 * yawn)); mouth.setAttribute('ry', f1(3.2 * yawn));
      bub.setAttribute('transform', `translate(10 -22) scale(${zz.toFixed(2)}) translate(-10 22)`);
    }
    function wakeCat(on) {
      if (on === catAwake) return;
      catAwake = on; from = cur.slice(); start = performance.now();
      /* [pose, duration, pause before it] in milliseconds */
      queue = calm ? [[on ? SIT : SLEEP, 0, 0]] : on ? [[STIR, 600, 0], [STRETCH, 1100, 100], [SIT, 1100, 700]] : [[SLEEP, 1200, 0]];
      if (calm) drawCat(start);
    }
    drawCat(0);
    g = part('code tag');
    box(g, -12, 58, 124, 30, 4, 26, '#e4492c');
    face(g, [[-6, 62.1, 124], [2, 62.1, 124], [-7, 62.1, 115]], '#e4492c');
    const [tx, ty] = P(3, 62.2, 137);
    mk('text', { transform: `matrix(.866 .5 0 1 ${tx} ${ty})`, 'text-anchor': 'middle', 'dominant-baseline': 'central', fill: '#fff', style: 'font:700 14px ui-monospace,monospace' }, g).textContent = '</>';

    /* the pulled book: slides out of the shelf, then opens */
    const book = mk('g', {}, svg);
    function openBook(k, sec = 0) {
      book.replaceChildren();
      const slide = Math.min(1, k / .35), o = Math.max(0, (k - .35) / .65);
      if (!o) { box(book, -48 + 22 * slide, 44.6, 29, 11, 4.4, 21, '#c9442a'); return }
      /* rises above the shelf while the covers fall open */
      const cx = -20 + 8 * o, cy = 47 + 5 * o, cz = 40 + 62 * o, open = (88 - 76 * o) * Math.PI / 180;
      const leaf = (a, len, w, fill, text) => {
        const at = (f, x) => [cx + x, cy + w * f * Math.cos(a), cz + w * f * Math.sin(a)];
        face(book, [at(0, -len), at(1, -len), at(1, len), at(0, len)], fill, { stroke: '#8d8a80' });
        if (text) for (let f = .25; f < .9; f += .16)mk('polyline', { points: pts([at(f, -len + 4), at(f, len - 4)]), stroke: '#8d8a80', 'stroke-width': .9 }, book);
      };
      const L = open, R = Math.PI - open;
      leaf(R, 16, 25, '#c9442a'); leaf(L, 16, 25, '#c9442a');
      leaf(R, 14, 23, '#f3efe2', true); leaf(L, 14, 23, '#fbf8ec', true);
      if (o < .9) return;
      /* five pages turning one after another; the more upright, the later drawn */
      [0, 1, 2, 3, 4].map(i => L + (R - L) * (still.matches ? i / 4 : .5 - .5 * Math.cos(Math.PI * ((sec * .7 + i / 5) % 1))))
        .sort((m, n) => Math.sin(m) - Math.sin(n))
        .forEach(a => leaf(a, 14, 23, '#fffdf4', true));
    }
    openBook(0);

    for (const p of parts) { const b = p.g.getBBox(); p.cx = b.x + b.width / 2; p.cy = b.y + b.height / 2 }
    const still = matchMedia('(prefers-reduced-motion: reduce)');
    let t = 0, last = performance.now(), spin = -1, over = false, bloom = 0, bloomTo = 0, page = 0, pageTo = 0;
    const SPIN = 1.4; /* seconds per turn */
    function frame(now) {
      const dt = Math.min(.033, (now - last) / 1000); last = now; t += dt * 40;
      let left = still.matches ? 1e9 : t % (screens.reduce((n, s) => n + s.len, 0) + 90);
      for (const s of screens) {
        const n = Math.max(0, Math.min(s.len, left)); left -= s.len;
        const [a, b] = P(s.u, s.Y, s.z), [c, d] = P(s.u + n, s.Y, s.z);
        for (const [k, v] of Object.entries({ x1: a, y1: b, x2: c, y2: d, opacity: n ? 1 : 0 })) s.el.setAttribute(k, v);
      }
      if (spin >= 0) {
        spin += dt / SPIN;
        const k = Math.min(spin, 1);
        sitter(Math.PI * 2 * (k < .5 ? 4 * k * k * k : 1 - Math.pow(2 - 2 * k, 3) / 2));
        if (k === 1) spin = -1;
      }
      const ease = (v, to, speed) => still.matches || Math.abs(to - v) < .002 ? to : v + (to - v) * Math.min(1, dt * speed);
      if (bloom !== bloomTo) setBloom(bloom = ease(bloom, bloomTo, 4));
      if (page !== pageTo || (page === 1 && !still.matches)) openBook(page = ease(page, pageTo, 3), now / 1000);
      drawCat(now);
      for (const p of parts) {
        if (p.fixed) continue;
        if (still.matches) { p.g.removeAttribute('transform'); continue }
        p.vx += ((p.tx - p.x) * 100 - p.vx * 16) * dt; p.vy += ((p.ty - p.y) * 100 - p.vy * 16) * dt;
        p.x += p.vx * dt; p.y += p.vy * dt;
        p.g.setAttribute('transform', `translate(${p.x.toFixed(2)} ${p.y.toFixed(2)})`);
      }
      raf = requestAnimationFrame(frame);
    }
    raf = requestAnimationFrame(frame);
    const onPoint = e => {
      const r = svg.getBoundingClientRect(), mx = (e.clientX - r.left) / r.width * 400, my = (e.clientY - r.top) / r.height * 320;
      let near, best = 1e9;
      for (const p of parts) {
        const dx = p.cx - mx, dy = p.cy - my, d = Math.hypot(dx, dy) || 1, k = 22 * Math.exp(-d * d / 7000);
        if (p.fixed) continue;
        p.tx = dx / d * k; p.ty = dy / d * k; if (d < best) { best = d; near = p }
      }
      /* spin once each time the pointer arrives on the man or chair */
      const [x0, y0] = P(62, 88, 100), [, y1] = P(62, 88, 0);
      const on = Math.abs(mx - x0) < 34 && my > y0 && my < y1 + 14;
      if (on && (!over || e.type === 'pointerdown') && spin < 0 && !still.matches) spin = 0;
      over = on;
      const [px, py] = P(167, 9, 0);
      const onPlant = Math.abs(mx - px) < 34 && my > py - 115 && my < py + 14;
      const onLamp = Math.hypot(mx - lx, my - (ly - 6)) < 26 || (Math.abs(mx - lx) < 8 && my > ly && my < 40);
      const onBook = !on && !onLamp && mx > 20 && mx < 92 && my > 40 && my < 188;
      const onCat = !on && Math.abs(mx - 172) < 36 && my > 240 && my < 300;
      wakeCat(onCat);
      bloomTo = onPlant ? 1 : 0; pageTo = onBook ? 1 : 0; lamp(onLamp);
      if (read) read.textContent = on ? 'developer' : onCat ? 'cat' : onPlant ? 'plant' : onLamp ? 'lamp' : onBook ? 'bookshelf' : near.name;
    };
    stage.addEventListener('pointermove', onPoint, { signal });
    stage.addEventListener('pointerdown', onPoint, { signal });
    stage.addEventListener('pointerleave', () => { over = false; bloomTo = pageTo = 0; lamp(false); wakeCat(false); for (const p of parts) p.tx = p.ty = 0; if (read) read.textContent = '' }, { signal });
    return () => { cancelAnimationFrame(raf); events.abort(); stage.replaceChildren(); };
  }
