// Print posters: ?p=county or ?p=irvine. Static SVG, 24 x 36 in portrait (1800 x 2700 units).
(() => {
  const D = window.OC_DATA, SH = window.OC_SHAPES, ICONS = window.OC_ICONS, IRV = window.OC_IRV || {};
  const NS = 'http://www.w3.org/2000/svg';
  const KIND = new URLSearchParams(location.search).get('p') === 'irvine' ? 'irvine' : 'county';
  const PW = 1800, PH = 2700;
  const LON0 = -118.14, LAT0 = 33.97, K = 1500, COS = Math.cos(33.7 * Math.PI / 180);
  const proj = ([lon, lat]) => [(lon - LON0) * COS * K, (LAT0 - lat) * K];
  const svg = document.getElementById('poster');
  svg.setAttribute('viewBox', `0 0 ${PW} ${PH}`);
  const el = (tag, attrs = {}, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const txt = (parent, s, attrs) => { const t = el('text', attrs, parent); t.textContent = s; return t; };
  const bboxOf = pts => ({ x0: Math.min(...pts.map(p => p[0])), y0: Math.min(...pts.map(p => p[1])), x1: Math.max(...pts.map(p => p[0])), y1: Math.max(...pts.map(p => p[1])) });
  const pip = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (((poly[i][1] > pt[1]) !== (poly[j][1] > pt[1])) && (pt[0] < (poly[j][0] - poly[i][0]) * (pt[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0])) c = !c; return c; };

  /* ---------- data in world units ---------- */
  const cityRings = {};
  D.cities.forEach(c => (cityRings[c.id] = SH.cities[c.id].rings.map(r => r.map(proj))));
  const countyRings = SH.county.map(r => r.map(proj));
  const cityBB = id => bboxOf(cityRings[id][0]);
  const regionById = Object.fromEntries(D.regions.map(r => [r.id, r]));
  const placeById = Object.fromEntries(D.places.map(p => [p.id, { ...p, p: proj(p.ll) }]));
  const pathOf = rings => rings.map(pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z').join('');
  const lineOf = pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L');

  /* ---------- poster frame ---------- */
  const M = 80;
  const FR = KIND === 'county' ? { x: M, y: 330, w: PW - 2 * M, h: 1500 } : { x: M, y: 330, w: PW - 2 * M, h: 1750 };
  const view = KIND === 'county'
    ? (() => { const b = bboxOf(countyRings[0]); return { x0: b.x0 - 8, y0: b.y0 - 8, x1: b.x1 + 8, y1: b.y1 + 8 }; })()
    : (() => { const b = cityBB('irvine'); return { x0: b.x0 - 14, y0: b.y0 - 10, x1: b.x1 + 14, y1: b.y1 + 10 }; })();
  const k = Math.min(FR.w / (view.x1 - view.x0), FR.h / (view.y1 - view.y0));
  const ox = FR.x + (FR.w - (view.x1 - view.x0) * k) / 2 - view.x0 * k, oy = FR.y + (FR.h - (view.y1 - view.y0) * k) / 2 - view.y0 * k;
  const P = pt => [ox + pt[0] * k, oy + pt[1] * k];
  const inFrame = (q, pad = 0) => q[0] > FR.x + pad && q[0] < FR.x + FR.w - pad && q[1] > FR.y + pad && q[1] < FR.y + FR.h - pad;

  /* ---------- defs ---------- */
  const defs = el('defs', {}, svg);
  const frameClip = el('clipPath', { id: 'frame' }, defs); el('rect', { x: FR.x, y: FR.y, width: FR.w, height: FR.h, rx: 6 }, frameClip);
  const landClip = el('clipPath', { id: 'land' }, defs);
  el('path', { d: pathOf(countyRings), 'clip-rule': 'evenodd' }, landClip);
  const irvClip = el('clipPath', { id: 'irvc' }, defs); el('path', { d: pathOf(cityRings.irvine), 'clip-rule': 'evenodd' }, irvClip);
  const sea = el('linearGradient', { id: 'sea', x1: 0, y1: 1, x2: 0.4, y2: 0 }, defs);
  el('stop', { offset: 0, 'stop-color': '#9ccfe6' }, sea); el('stop', { offset: 1, 'stop-color': '#cfeaf5' }, sea);
  const sh = el('filter', { id: 'shadow', x: '-5%', y: '-5%', width: '110%', height: '110%' }, defs);
  el('feDropShadow', { dx: 0, dy: 5, stdDeviation: 7, 'flood-color': '#1e506e', 'flood-opacity': .3 }, sh);

  /* ---------- page ---------- */
  el('rect', { width: PW, height: PH, fill: '#fbf7ec' }, svg);
  el('rect', { x: 30, y: 30, width: PW - 60, height: PH - 60, fill: 'none', stroke: '#1d2433', 'stroke-width': 3 }, svg);
  el('rect', { x: 42, y: 42, width: PW - 84, height: PH - 84, fill: 'none', stroke: '#1d2433', 'stroke-width': 1 }, svg);
  const g = el('g', { 'clip-path': 'url(#frame)' }, svg);
  el('rect', { x: FR.x, y: FR.y, width: FR.w, height: FR.h, fill: 'url(#sea)' }, g);
  const world = el('g', { transform: `translate(${ox} ${oy}) scale(${k})` }, g);
  const NS_ = { 'vector-effect': 'non-scaling-stroke' };

  // coast ripples
  SH.coast.forEach(l => [10, 24, 44].forEach((d, i) => {
    const pts = l.map(proj).map(([x, y]) => [x - d * 0.8 / k * 2.2, y + d * 0.55 / k * 2.2]);
    el('path', { d: lineOf(pts), fill: 'none', stroke: '#fff', 'stroke-width': 2.2 - i * 0.5, opacity: .55 - i * .12, ...NS_ }, world);
  }));

  // land: cities coloured by region, unincorporated grey
  const landG = el('g', { filter: 'url(#shadow)' }, world);
  el('path', { d: pathOf(countyRings), fill: '#cbc9c2', 'fill-rule': 'evenodd' }, landG);
  const shade = id => ((id.charCodeAt(0) + id.length) % 5) * 3 - 6;
  const irv = KIND === 'irvine';
  D.cities.forEach(c => {
    const col = irv ? (c.id === 'irvine' ? '#f4ecc4' : '#e9e4d6') : regionById[c.region].color;
    const p = el('path', { d: pathOf(cityRings[c.id]), fill: col, stroke: '#fffdf8', 'stroke-width': irv && c.id === 'irvine' ? 3 : 1.6, 'stroke-linejoin': 'round', 'fill-rule': 'evenodd', ...NS_ }, world);
    if (!irv) p.style.filter = `brightness(${100 + shade(c.id)}%)`;
  });

  // terrain
  const HILL = KIND === 'county' ? { f: 'county_hill.webp', m: { x: 12.479, y: 15.0, w: 910.99, h: 885.0 } } : { f: 'irvine_hill.webp', m: { x: 299.503, y: 255.0, w: 349.42, h: 345.0 } };
  const hg = el('g', { 'clip-path': 'url(#land)' }, world);
  el('image', { href: HILL.f, x: HILL.m.x, y: HILL.m.y, width: HILL.m.w, height: HILL.m.h, preserveAspectRatio: 'none', opacity: irv ? 0.95 : 0.9 }, hg);

  // fine water: bays, harbors and islands
  const waterG = el('g', { 'clip-path': 'url(#land)' }, world);
  Object.values(window.OC_WATER || {}).forEach(list => list.forEach(rings => el('path', { d: pathOf(rings.map(r => r.map(proj))), fill: '#a9d4e8', stroke: '#fff', 'stroke-width': 1.2, 'fill-rule': 'evenodd', 'stroke-linejoin': 'round', opacity: 1, ...NS_ }, waterG)));

  // contour lines (Irvine poster)
  if (irv && IRV.contours) {
    const cg = el('g', { 'clip-path': 'url(#land)', fill: 'none' }, world);
    IRV.contours.minor.forEach(c => el('path', { d: lineOf(c.p.map(proj)), stroke: '#8a6a3b', 'stroke-width': .45, opacity: .5, ...NS_ }, cg));
    IRV.contours.major.forEach(c => el('path', { d: lineOf(c.p.map(proj)), stroke: '#6b4a1f', 'stroke-width': 1, opacity: .75, ...NS_ }, cg));
  }

  // parks
  const parks = SH.parks.map(pk => ({ ...pk, rings: pk.rings.map(r => r.map(proj)), c: proj(pk.label), name: D.parkShort[pk.id] || pk.name }));
  const pg = el('g', { 'clip-path': 'url(#land)' }, world);
  parks.forEach(pk => el('path', { d: pathOf(pk.rings), fill: pk.kind === 'forest' ? 'rgba(110,170,100,.14)' : 'rgba(110,190,100,.42)', stroke: '#1f6b2e', 'stroke-width': pk.kind === 'forest' ? 1.2 : 1.6, 'stroke-dasharray': pk.kind === 'forest' ? '8 4' : '', ...NS_, 'stroke-linejoin': 'round' }, pg));

  // neighborhoods / villages
  const hoods = (SH.hoods && SH.hoods.irvine || []).map(v => ({ ...v, rings: v.rings.map(r => r.map(proj)), c: proj(v.label) }));
  if (irv) hoods.forEach(v => el('path', { d: pathOf(v.rings), fill: 'none', stroke: '#5b4a9a', 'stroke-width': 1.3, 'stroke-dasharray': '7 4', opacity: .8, ...NS_ }, world));

  // detail layers from the Irvine data bundle
  if (irv && IRV.water) IRV.water.forEach(w => el('path', { d: pathOf([w.map(proj)]), fill: '#a8d5ea', stroke: '#7db8d6', 'stroke-width': 1, ...NS_ }, world));
  if (irv && IRV.trails) {
    const tg = el('g', { fill: 'none', 'clip-path': 'url(#land)' }, world);
    IRV.trails.forEach(t => t.lines.forEach(l => el('path', { d: lineOf(l.map(proj)), stroke: '#7a3f12', 'stroke-width': 1.5, 'stroke-dasharray': '4 3', 'stroke-linecap': 'round', opacity: .9, ...NS_ }, tg)));
  }
  const streetLabels = [];
  if (irv && IRV.streets) {
    const ranked = IRV.streets.slice();
    ranked.forEach(s => { s.pts = s.lines.map(l => l.map(proj)); });
    [['', .4], ['url(#irvc)', 1]].forEach(([clip, op]) => {
      const sg = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', opacity: op, ...(clip ? { 'clip-path': clip } : {}) }, world);
      ranked.forEach(s => s.pts.forEach(l => el('path', { d: lineOf(l), stroke: '#7d756a', 'stroke-width': s.hw === 'secondary' ? 3.2 : 4.4, ...NS_ }, sg)));
      ranked.forEach(s => s.pts.forEach(l => el('path', { d: lineOf(l), stroke: '#fffdf6', 'stroke-width': s.hw === 'secondary' ? 1.8 : 2.8, ...NS_ }, sg)));
    });
    streetLabels.push(...ranked);
  }

  // highways with casing
  const hwyG = el('g', { fill: 'none', 'stroke-linecap': 'round', 'stroke-linejoin': 'round' }, world);
  const hwys = Object.entries(SH.highways).map(([ref, lines]) => ({ ref, lines: lines.map(l => l.map(proj)) }));
  const hw = irv ? [9, 5.6] : [7, 4];
  hwys.forEach(h => h.lines.forEach(l => el('path', { d: lineOf(l), stroke: '#7c3a06', 'stroke-width': hw[0], ...NS_ }, hwyG)));
  hwys.forEach(h => h.lines.forEach(l => el('path', { d: lineOf(l), stroke: '#f08a24', 'stroke-width': hw[1], ...NS_ }, hwyG)));

  /* ---------- poster-space annotations (collision managed) ---------- */
  const A = el('g', { 'clip-path': 'url(#frame)' }, svg);
  const boxes = [];
  const hit = b => b.x0 < FR.x + 10 || b.x1 > FR.x + FR.w - 10 || b.y0 < FR.y + 10 || b.y1 > FR.y + FR.h - 10 || boxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
  const FONT = 'Georgia, "Times New Roman", serif';
  const halo = (fs, extra = {}) => ({ 'font-family': FONT, 'font-size': fs, 'paint-order': 'stroke', stroke: 'rgba(255,253,246,.92)', 'stroke-width': fs * 0.28, 'stroke-linejoin': 'round', 'text-anchor': 'middle', ...extra });
  const tryPlace = (cx, cy, w, h, offs) => {
    for (const [tx, ty] of offs) { const b = { x0: cx + tx * w - w / 2, x1: cx + tx * w + w / 2, y0: cy + ty * h - h * .8, y1: cy + ty * h + h * .3 }; if (!hit(b)) { boxes.push(b); return [cx + tx * w, cy + ty * h]; } }
    return null;
  };

  boxes.push({ x0: FR.x, x1: FR.x + (irv ? 2 : 10) * (k * 1500 / 69) + 60, y0: FR.y + FR.h - 100, y1: FR.y + FR.h }, { x0: FR.x + FR.w - 170, x1: FR.x + FR.w, y0: FR.y, y1: FR.y + 200 });
  // shields (obstacles first)
  hwys.forEach(h => {
    const longest = h.lines.slice().sort((a, b) => b.length - a.length)[0];
    let best = null;
    for (let i = Math.floor(longest.length * .35); i < longest.length * .75; i += 3) { const q = P(longest[i]); if (inFrame(q, 40) && !boxes.some(o => q[0] > o.x0 && q[0] < o.x1 && q[1] > o.y0 && q[1] < o.y1)) { best = q; break; } }
    if (!best) return;
    const w = h.ref.length * (irv ? 15 : 12) + 14, ht = irv ? 30 : 24, i2 = h.ref.startsWith('I-');
    const sg = el('g', { transform: `translate(${best[0].toFixed(1)} ${best[1].toFixed(1)})` }, A);
    el('rect', { x: -w / 2, y: -ht / 2, width: w, height: ht, rx: i2 ? 8 : 12, fill: i2 ? '#2456b8' : '#fff', stroke: i2 ? '#fff' : '#333', 'stroke-width': 2 }, sg);
    txt(sg, h.ref, { y: ht * .18, 'text-anchor': 'middle', 'font-family': 'system-ui, sans-serif', 'font-weight': 800, 'font-size': ht * .56, fill: i2 ? '#fff' : '#222' });
    boxes.push({ x0: best[0] - w / 2, x1: best[0] + w / 2, y0: best[1] - ht / 2, y1: best[1] + ht / 2 });
  });

  // markers (nudged + leader lines)
  const SERIOUS = KIND === 'county'
    ? ['disneyland', 'dca', 'knotts', 'angel-stadium', 'honda-center', 'segerstrom', 'bowers', 'nixon-library', 'great-park', 'spectrum', 'uci', 'south-coast-plaza', 'fashion-island', 'hb-pier', 'bolsa-chica', 'newport-harbor', 'balboa-island', 'back-bay', 'crystal-cove', 'main-beach', 'irvine-bowl', 'dana-harbor', 'doheny', 'mission-sjc', 'sc-pier', 'oc-fair', 'little-saigon', 'old-towne-orange', 'packing-district', 'tustin-hangars', 'seal-pier']
    : ['great-park', 'spectrum', 'uci', 'tustin-hangars', 'the-district-at-tustin-legacy', 'san-joaquin-sanctuary', 'irvine-fine-art', 'gp-carousel', 'gp-sports', 'gp-hangar', 'gp-wild-rivers', 'sp-wheel', 'uci-aldrich', 'uci-langson', 'uci-bren', 'uci-barclay', 'uci-arboretum', 'irvine-ranch-historic', 'heritage-hill', 'fashion-island', 'back-bay', 'crystal-cove', 'old-town-tustin', 'south-coast-plaza', 'bolsa-chica'];
  const marks = SERIOUS.map(id => placeById[id]).filter(Boolean).map(p => ({ ...p, q: P(p.p) })).filter(m => inFrame(m.q, 30));
  const R = KIND === 'county' ? (m => (m.tier === 1 ? 34 : 27)) : (m => (m.tier === 4 ? 20 : m.tier === 1 ? 34 : 26));
  marks.forEach(m => (m.d = m.q.slice()));
  for (let it = 0; it < 80; it++) marks.forEach(a => marks.forEach(b => {
    if (a === b) return;
    const min = R(a) + R(b) + 26; let dx = b.d[0] - a.d[0], dy = b.d[1] - a.d[1], d = Math.hypot(dx, dy);
    if (d >= min) return; if (!d) { dx = 1; dy = 0; d = 1; }
    const f = (min - d) / d / 2; a.d[0] -= dx * f; a.d[1] -= dy * f; b.d[0] += dx * f; b.d[1] += dy * f;
  }));
  marks.forEach(m => { const r = R(m) + 12; m.d[0] = Math.max(FR.x + r, Math.min(FR.x + FR.w - r, m.d[0])); m.d[1] = Math.max(FR.y + r, Math.min(FR.y + FR.h - r, m.d[1])); });
  const leaderG = el('g', {}, A), markG = el('g', {}, A);
  marks.forEach(m => {
    const r = R(m), off = Math.hypot(m.d[0] - m.q[0], m.d[1] - m.q[1]);
    if (off > 10) { el('path', { d: `M${m.q[0]} ${m.q[1]}L${m.d[0]} ${m.d[1]}`, stroke: '#1d2433', 'stroke-width': 2, opacity: .7 }, leaderG); el('circle', { cx: m.q[0], cy: m.q[1], r: 4.5, fill: '#1d2433', stroke: '#fff', 'stroke-width': 1.6 }, leaderG); }
    boxes.push({ x0: m.d[0] - r, x1: m.d[0] + r, y0: m.d[1] - r, y1: m.d[1] + r });
  });
  marks.forEach(m => {
    const r = R(m), s = r / 19, mg = el('g', { transform: `translate(${m.d[0].toFixed(1)} ${m.d[1].toFixed(1)})` }, markG);
    el('circle', { r, fill: '#fffdf6', stroke: '#1d2433', 'stroke-width': 2.4 }, mg);
    el('g', { transform: `scale(${s * (m.tier === 4 ? 1 : 0.95)})`, class: 'icg' }, mg).innerHTML = ICONS[m.icon];
    m.mg = mg;
  });
  marks.slice().sort((a, b) => a.tier - b.tier).forEach(m => {
    const fs = m.tier === 1 ? 25 : m.tier === 4 ? 17 : 21, w = m.name.length * fs * 0.6, h = fs * 1.15, r = R(m);
    const pos = tryPlace(m.d[0], m.d[1] + r + fs * 0.95, w, h, [[0, 0], [0, 1.1], [-0.62, -0.7 - r / h], [0.62, -0.7 - r / h], [0, -1.7 - r / h]]);
    if (!pos) return;
    txt(A, m.name, halo(fs, { x: pos[0], y: pos[1], 'font-weight': 700, fill: '#1d2433' }));
  });

  // street names along the road
  if (streetLabels.length) {
    const nameDefs = el('g', {}, defs); let n = 0;
    const lenOf = l => l.reduce((a, p, i) => i ? a + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0);
    const done = new Set();
    streetLabels.map(s => ({ s, L: s.pts.map(l => l.map(P)).sort((a, b) => lenOf(b) - lenOf(a))[0] })).sort((a, b) => lenOf(b.L) - lenOf(a.L)).forEach(({ s, L }) => {
      if (done.has(s.name) || !L) return;
      const need = s.name.length * 8.2 + 20; if (lenOf(L) < need) return;
      // take a window in the middle of the longest run
      const tot = lenOf(L); let a0 = (tot - need) / 2, acc = 0, win = [];
      for (let i = 1; i < L.length; i++) { const sl = Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]); if (acc + sl > a0 && acc < a0 + need) win.push(L[i - 1], L[i]); acc += sl; }
      if (win.length < 2) return;
      const pts = win.filter((p, i) => !i || p !== win[i - 1]); if (pts[pts.length - 1][0] < pts[0][0]) pts.reverse();
      if (!pts.every(p => inFrame(p, 30))) return;
      const bb = bboxOf(pts), b = { x0: bb.x0 - 6, x1: bb.x1 + 6, y0: bb.y0 - 9, y1: bb.y1 + 9 };
      if (hit(b)) return; boxes.push(b); done.add(s.name);
      const id = 'sn' + n++; el('path', { id, d: lineOf(pts) }, nameDefs);
      const t = el('text', { 'font-family': 'system-ui, sans-serif', 'font-size': 13, 'font-weight': 600, fill: '#3a352c', 'letter-spacing': .5, 'paint-order': 'stroke', stroke: 'none' }, A);
      el('textPath', { href: '#' + id, startOffset: '50%', 'text-anchor': 'middle', dy: 4.5 }, t).textContent = s.name;
    });
  }

  // schools and colleges (Irvine poster)
  if (irv && IRV.schools) {
    const sg = el('g', {}, A);
    IRV.schools.forEach(sc => {
      const q = P(proj(sc.ll)); if (!inFrame(q, 30)) return;
      const big = sc.kind === 'college', fs = big ? 18 : 15, w = sc.name.length * fs * .5, h = fs * 1.15;
      if (hit({ x0: q[0] - 12, x1: q[0] + 12, y0: q[1] - 12, y1: q[1] + 12 })) return;
      const pos = tryPlace(q[0], q[1] + 22, w, h, [[0, 0], [0, -1.8]]); if (!pos) return;
      boxes.push({ x0: q[0] - 12, x1: q[0] + 12, y0: q[1] - 12, y1: q[1] + 12 });
      const mg = el('g', { transform: `translate(${q[0]} ${q[1]})` }, sg);
      el('circle', { r: big ? 13 : 10, fill: big ? '#1d4ed8' : '#2f6fd6', stroke: '#fff', 'stroke-width': 2 }, mg);
      el('g', { transform: `scale(${big ? .5 : .4})` }, mg).innerHTML = '<path d="M0 -9 13 -3 0 3-13-3Z" fill="#fff"/><path d="M-7 0v6c3 3 11 3 14 0V0" fill="#fff"/>';
      txt(sg, sc.name, halo(fs, { x: pos[0], y: pos[1], fill: '#1e3a8a', 'font-weight': 700 }));
    });
  }

  // parks, villages and city names
  const placeText = (list, fs, style, filter = () => true) => list.filter(filter).forEach(it => {
    const q = P(it.c); if (!inFrame(q, 30)) return;
    const up = it.name === it.name.toUpperCase(), w = it.name.length * fs * (up ? .82 : .56), h = fs * 1.2;
    const pos = tryPlace(q[0], q[1], w, h, [[0, 0], [0, -1.2], [0, 1.2], [-.55, 0], [.55, 0]]); if (!pos) return;
    txt(A, it.name, halo(fs, { x: pos[0], y: pos[1], ...style }));
  });
  if (irv) placeText(hoods, 19, { fill: '#3d2f78', 'font-weight': 700, 'letter-spacing': .6 });
  const markNames = new Set(marks.map(m => m.name.toLowerCase()));
  placeText(parks, irv ? 18 : 16, { fill: '#1b5a26', 'font-style': 'italic', 'font-weight': 600 }, pk => !markNames.has(pk.name.toLowerCase()) && (irv ? pk.rings[0] && bboxOf(pk.rings[0]).x1 > 0 : pk.major));
  const sites = D.cities.map(c => ({ name: c.name.toUpperCase(), c: proj(SH.cities[c.id].label), id: c.id }));
  placeText(sites, irv ? 17 : 19, { fill: '#2a2f3f', 'font-weight': 700, 'letter-spacing': irv ? 2.5 : 1.5 }, s => !irv || s.id !== 'irvine');
  if (false) { const q = P(proj(SH.cities.irvine.label)); txt(A, 'IRVINE', { x: q[0], y: q[1] - 5, 'text-anchor': 'middle', 'font-family': FONT, 'font-size': 70, 'font-weight': 700, 'letter-spacing': 22, fill: 'rgba(29,36,51,.55)', 'paint-order': 'stroke', stroke: 'rgba(255,253,246,.6)', 'stroke-width': 7 }); }

  // frame border
  el('rect', { x: FR.x, y: FR.y, width: FR.w, height: FR.h, rx: 6, fill: 'none', stroke: '#1d2433', 'stroke-width': 3 }, svg);

  /* ---------- header / footer ---------- */
  const H = el('g', { 'font-family': FONT, fill: '#1d2433' }, svg);
  txt(H, irv ? 'IRVINE' : 'ORANGE COUNTY', { x: PW / 2, y: 190, 'text-anchor': 'middle', 'font-size': 124, 'font-weight': 700, 'letter-spacing': 22 });
  txt(H, irv ? 'A planned city, a village at a time · California' : 'California · 34 cities · four regions', { x: PW / 2, y: 265, 'text-anchor': 'middle', 'font-size': 38, 'font-style': 'italic', fill: '#5d6678' });
  el('path', { d: `M${PW / 2 - 260} 292h520`, stroke: '#1d2433', 'stroke-width': 2 }, svg);

  // compass + scale
  const cmp = el('g', { transform: `translate(${FR.x + FR.w - 90} ${FR.y + 100})` }, svg);
  el('circle', { r: 56, fill: 'rgba(255,253,246,.9)', stroke: '#1d2433', 'stroke-width': 2 }, cmp);
  el('path', { d: 'M0 -48 12 0H-12Z', fill: '#d6342c' }, cmp); el('path', { d: 'M0 48 12 0H-12Z', fill: '#8f95a3' }, cmp);
  txt(cmp, 'N', { y: -62, 'text-anchor': 'middle', 'font-size': 26, 'font-weight': 700, 'font-family': FONT });
  const mi = k * (1 / 1500) * 69.0 * 1500 / 1500; // px per mile: 1 unit = 1/1500 deg lat = 69/1500 mi
  const pxPerMile = k * 1500 / 69.0;
  const sbMi = irv ? 2 : 10, sb = el('g', { transform: `translate(${FR.x + 40} ${FR.y + FR.h - 50})` }, svg);
  el('rect', { x: -14, y: -34, width: sbMi * pxPerMile + 28, height: 64, rx: 8, fill: 'rgba(255,253,246,.88)' }, sb);
  el('path', { d: `M0 0h${sbMi * pxPerMile}M0 -8v16M${sbMi * pxPerMile} -8v16M${sbMi * pxPerMile / 2} -5v10`, stroke: '#1d2433', 'stroke-width': 3 }, sb);
  txt(sb, sbMi + ' miles', { x: sbMi * pxPerMile / 2, y: 26, 'text-anchor': 'middle', 'font-size': 22, 'font-family': FONT });

  // legend panel under the map
  const LY = FR.y + FR.h + 50;
  const L = el('g', { 'font-family': FONT }, svg);
  txt(L, 'HOW TO READ THIS MAP', { x: M + 10, y: LY + 30, 'font-size': 26, 'font-weight': 700, 'letter-spacing': 6, fill: '#5d6678' });
  const swatch = (x, y, label, draw) => { draw(el('g', { transform: `translate(${x} ${y})` }, L)); txt(L, label, { x: x + 62, y: y + 8, 'font-size': 27, fill: '#1d2433' }); };
  const items = [
    ['Highway', g => { el('path', { d: 'M0 0h48', stroke: '#7c3a06', 'stroke-width': 9, 'stroke-linecap': 'round' }, g); el('path', { d: 'M0 0h48', stroke: '#f08a24', 'stroke-width': 5.6, 'stroke-linecap': 'round' }, g); }],
    ['Park / open space', g => el('rect', { x: 0, y: -12, width: 48, height: 24, rx: 4, fill: 'rgba(110,190,100,.5)', stroke: '#1f6b2e', 'stroke-width': 2 }, g)],
    ['Unincorporated land', g => el('rect', { x: 0, y: -12, width: 48, height: 24, rx: 4, fill: '#cbc9c2' }, g)],
  ];
  if (irv) items.push(['Trail', g => el('path', { d: 'M0 0h48', stroke: '#7a3f12', 'stroke-width': 3, 'stroke-dasharray': '6 4' }, g)], ['Village boundary', g => el('rect', { x: 0, y: -12, width: 48, height: 24, fill: 'none', stroke: '#5b4a9a', 'stroke-width': 2, 'stroke-dasharray': '7 4' }, g)], ['School / college', g => el('circle', { cx: 24, r: 12, fill: '#2f6fd6' }, g)], ['Elevation contour', g => el('path', { d: 'M0 6Q12 -12 24 0T48 -4', fill: 'none', stroke: '#6b4a1f', 'stroke-width': 2 }, g)]);
  else D.regions.forEach(r => items.push([r.name, g => el('rect', { x: 0, y: -12, width: 48, height: 24, rx: 4, fill: r.color, stroke: 'rgba(0,0,0,.2)' }, g)]));
  items.forEach((it, i) => swatch(M + 20 + (i % 4) * 420, LY + 90 + Math.floor(i / 4) * 54, it[0], it[1]));
  const credit = 'Boundaries, roads, parks and places: © OpenStreetMap contributors (ODbL). Terrain: Mapzen/AWS Terrain Tiles. Photos and pictograms are original; no affiliation with any attraction.';
  txt(L, credit, { x: PW / 2, y: PH - 70, 'text-anchor': 'middle', 'font-size': 20, fill: '#5d6678', 'font-style': 'italic' });
  // landmark key
  const kx = M + 20, ky = LY + 90 + (Math.ceil(items.length / 4)) * 54 + 30;
  const list = marks.filter(m => m.tier !== 4).slice(0, 32);
  txt(L, KIND === 'county' ? 'MAJOR ATTRACTIONS' : 'PLACES TO KNOW', { x: kx - 10, y: ky, 'font-size': 26, 'font-weight': 700, 'letter-spacing': 6, fill: '#5d6678' });
  list.forEach((m, i) => {
    const col = i % 4, row = Math.floor(i / 4), x = kx + col * 410, y = ky + 56 + row * 52;
    const ig = el('g', { transform: `translate(${x + 24} ${y})` }, L);
    el('circle', { r: 22, fill: '#fffdf6', stroke: '#1d2433', 'stroke-width': 2 }, ig); el('g', { transform: 'scale(.74)' }, ig).innerHTML = ICONS[m.icon];
    txt(L, m.name, { x: x + 58, y: y + 8, 'font-size': 23, fill: '#1d2433' });
  });
  window.__posterReady = true;
})();
