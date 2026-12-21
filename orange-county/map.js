(() => {
  const D = window.OC_DATA;
  const NS = 'http://www.w3.org/2000/svg';
  const $ = (s, el = document) => el.querySelector(s);
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- projection (lon/lat -> svg user units) ---------- */
  const LON0 = -118.14, LAT0 = 33.97, K = 1500, COS = Math.cos(33.7 * Math.PI / 180);
  const proj = ([lon, lat]) => [(lon - LON0) * COS * K, (LAT0 - lat) * K];

  /* ---------- real boundaries (OpenStreetMap, clipped to shoreline) ---------- */
  const SH = window.OC_SHAPES;
  const centroidless = rings => rings.map(r => r.map(proj));
  const bboxOf = pts => {
    const xs = pts.map(p => p[0]), ys = pts.map(p => p[1]);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  };
  const sites = D.cities.map(c => {
    const sh = SH.cities[c.id], rings = centroidless(sh.rings);
    return { ...c, rings, c: proj(sh.label), bb: bboxOf(rings[0]) };
  });
  const wildRings = centroidless(SH.county);
  sites.push({ ...D.wild, rings: wildRings, c: proj(D.wild.ll), bb: bboxOf(wildRings[0]) });
  const outline = wildRings[0];
  const cityById = Object.fromEntries(sites.map(s => [s.id, s]));
  const regionById = Object.fromEntries(D.regions.map(r => [r.id, r]));
  D.regions.forEach(r => {
    r.cities = D.cities.filter(c => c.region === r.id);
    const bbs = r.cities.map(c => cityById[c.id].bb);
    r.bb = { x0: Math.min(...bbs.map(b => b.x0)), y0: Math.min(...bbs.map(b => b.y0)), x1: Math.max(...bbs.map(b => b.x1)), y1: Math.max(...bbs.map(b => b.y1)) };
  });
  const countyBB = bboxOf(outline);
  const places = D.places.map(pl => ({ ...pl, p: proj(pl.ll), region: cityById[pl.city].region }));
  const placeById = Object.fromEntries(places.map(p => [p.id, p]));
  places.forEach(p => { p.kids = places.filter(k => k.parent === p.id); });
  const RAD = p => (p.tier === 1 ? 19 : p.tier === 4 ? 11 : 14);
  const pip = (pt, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) if (((poly[i][1] > pt[1]) !== (poly[j][1] > pt[1])) && (pt[0] < (poly[j][0] - poly[i][0]) * (pt[1] - poly[i][1]) / (poly[j][1] - poly[i][1]) + poly[i][0])) c = !c; return c; };
  const parks = SH.parks.map(pk => {
    const rings = pk.rings.map(r => r.map(proj)), c = proj(pk.label);
    const home = D.cities.find(ct => pip(c, cityById[ct.id].rings[0]));
    return { ...pk, name: D.parkShort[pk.id] || pk.name, rings, c, bb: bboxOf(rings.flat()), city: home && home.id, region: home && home.region, note: D.parkNotes[pk.id] };
  });
  const parkById = Object.fromEntries(parks.map(p => [p.id, p]));
  const villages = Object.entries(SH.hoods || {}).flatMap(([cid, hs]) => hs.map(v => ({ ...v, city: cid, rings: v.rings.map(r => r.map(proj)), c: proj(v.label) })));
  const villageById = Object.fromEntries(villages.map(v => [v.id, v]));
  const layers = { spots: true, hwy: true, parks: true, lib: true, mall: true, beach: true, food: true, event: true };

  /* ---------- build the SVG ---------- */
  const svg = $('#map');
  const el = (tag, attrs = {}, parent) => {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  };
  const path = rings => rings.map(pts => 'M' + pts.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L') + 'Z').join('');

  const gWaves = el('g', { class: 'waves' }, svg);
  const gLand = el('g', { class: 'land' }, svg);
  const gWater = el('g', { class: 'fine-water' }, svg);
  const gParks = el('g', { class: 'parks' }, svg);
  const gVillages = el('g', { class: 'villages' }, svg);
  const gHwy = el('g', { class: 'highways' }, svg);
    const gLabels = el('g', { class: 'labels' }, svg);
  const gPlaces = el('g', { class: 'places' }, svg);

  // static coastline ripples
  const coastLines = SH.coast.map(l => l.map(proj));
  coastLines.forEach(coastPts => [14, 32].forEach(d => {
    const pts = coastPts.map(([x, y]) => [x - d * 0.8, y + d * 0.55]);
    el('path', { class: 'swell', d: 'M' + pts.map(p => p.join(' ')).join('L') }, gWaves);
  }));

  // territories (big first so enclaves like Villa Park stay on top)
  sites.slice().sort((a, b) => b.area - a.area).forEach(s => {
    const isWild = s.id === 'wild';
    const g = el('g', { class: 'cell' + (isWild ? ' wild' : ''), 'data-id': s.id }, gLand);
    const r = regionById[s.region];
    const shade = isWild ? 0 : ((s.id.charCodeAt(0) + s.id.length) % 5) * 3 - 6;
    const p = el('path', { d: path(s.rings), class: 'cell-shape', 'fill-rule': 'evenodd' }, g);
    p.style.setProperty('--fill', isWild ? '#c3c1ba' : r.color);
    p.style.setProperty('--shade', shade + '%');
    s.node = g;
    if (!isWild) {
      g.addEventListener('click', () => go({ level: 2, region: s.region, city: s.id }));
      g.addEventListener('mouseenter', () => hover(s.id));
      g.addEventListener('mouseleave', () => hover(null));
    }
  });

  const gLeaders = el('g', { class: 'leaders' }, svg);
  const gYou = el('g', { class: 'you-g' }, svg);

  // fine water (bays, harbors, islands) painted over the land so channels and islands read clearly
  const wdefs = el('defs', {}, svg), wclip = el('clipPath', { id: 'landclip' }, wdefs);
  el('path', { d: path(wildRings), 'clip-rule': 'evenodd' }, wclip);
  gWater.setAttribute('clip-path', 'url(#landclip)');
  Object.values(window.OC_WATER || {}).forEach(list => list.forEach(rings => el('path', { d: path(rings.map(r => r.map(proj))), class: 'fine-w', 'fill-rule': 'evenodd' }, gWater)));

  // parks: green fill with a visible border
  parks.forEach(pk => {
    pk.node = el('path', { d: path(pk.rings), class: 'park-shape' + (pk.kind === 'forest' ? ' forest' : '') }, gParks);
    pk.node.addEventListener('click', e => { e.stopPropagation(); openPark(pk.id); });
    pk.label = el('text', { class: 'park-label hide', x: pk.c[0], y: pk.c[1] }, gLabels);
    pk.label.textContent = pk.name;
    const t = el('title', {}, pk.node); t.textContent = pk.name;
  });

  // neighborhoods / villages (shown only while their city is open)
  villages.forEach(v => {
    v.node = el('path', { d: path(v.rings), class: 'village-shape' }, gVillages);
    v.node.addEventListener('click', e => { e.stopPropagation(); openVillage(v.id); });
    v.label = el('text', { class: 'village-label hide', x: v.c[0], y: v.c[1] }, gLabels);
    v.label.textContent = v.name;
    const t = el('title', {}, v.node); t.textContent = v.name + ' (' + (v.city === 'irvine' ? 'village of ' : 'neighborhood of ') + cityById[v.city].name + ')';
  });

  // highways: casing + fill, with route shields
  const gShields = el('g', { class: 'shields' }, svg);
  const hwys = Object.entries(SH.highways).map(([ref, lines]) => {
    const pts = lines.map(l => l.map(proj));
    const d = pts.map(l => 'M' + l.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')).join('');
    el('path', { d, class: 'hwy-casing' }, gHwy); el('path', { d, class: 'hwy' }, gHwy);
    const len = l => l.reduce((a, p, i) => i ? a + Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) : 0, 0);
    // shield sits at the midpoint of the longest stretch
    const longest = pts.slice().sort((a, b) => len(b) - len(a))[0];
    let acc = 0, half = len(longest) / 2, pos = longest[0];
    for (let i = 1; i < longest.length; i++) { const sl = Math.hypot(longest[i][0] - longest[i - 1][0], longest[i][1] - longest[i - 1][1]); if (acc + sl >= half) { const t = (half - acc) / sl; pos = [longest[i - 1][0] + t * (longest[i][0] - longest[i - 1][0]), longest[i - 1][1] + t * (longest[i][1] - longest[i - 1][1])]; break; } acc += sl; }
    const w = ref.length * 6.2 + 10, interstate = ref.startsWith('I-');
    const g = el('g', { class: 'shield', transform: `translate(${pos[0].toFixed(1)} ${pos[1].toFixed(1)})` }, gShields);
    const inner = el('g', { class: 'pi' }, g);
    inner.innerHTML = `<rect x="${-w / 2}" y="-8" width="${w}" height="16" rx="${interstate ? 5 : 8}" class="${interstate ? 'sh-i' : 'sh-s'}"/><text y="4" class="sh-t ${interstate ? 'on-i' : ''}">${ref}</text>`;
    return { ref, pos, w, node: g };
  });

  // city labels
  sites.forEach(s => {
    if (s.id === 'wild') {
      s.label = el('text', { class: 'wild-label', x: s.c[0], y: s.c[1] }, gLabels);
      s.label.textContent = 'Unincorporated';
      return;
    }
    s.label = el('text', { class: 'city-label', x: s.c[0], y: s.c[1] }, gLabels);
    s.label.textContent = s.name;
  });

  /* ---------- animated place icons ---------- */
  const ICONS = window.OC_ICONS;
  places.forEach(pl => {
    const g = el('g', { class: 'place t' + pl.tier + (pl.kids.length ? ' deep' : ''), 'data-id': pl.id, transform: `translate(${pl.p[0].toFixed(1)} ${pl.p[1].toFixed(1)})` }, gPlaces);
    const inner = el('g', { class: 'pi' }, g);
    inner.innerHTML = `<circle r="${RAD(pl)}" class="disc"/><g transform="scale(${pl.tier === 1 ? 1 : pl.tier === 4 ? 0.55 : 0.74})">${ICONS[pl.icon]}</g>`;
    const t = el('text', { class: 'place-label', y: RAD(pl) + 8 }, inner);
    t.textContent = pl.name;
    pl.node = g; pl.label = t;
    pl.lead = { line: el('path', { class: 'leader' }, gLeaders), dot: el('circle', { class: 'leader-dot', style: 'display:none' }, gLeaders) };
    g.addEventListener('click', e => { e.stopPropagation(); openPlace(pl.id); });
    const title = el('title', {}, g); title.textContent = pl.name;
  });

  /* ---------- camera ---------- */
  let vb = { x: 0, y: 0, w: 1000, h: 1000, rot: 0 };
  let anim = 0, customCam = false;
  const D2R = Math.PI / 180;
  // world group is rotated about the centre of the viewBox; labels and icons counter-rotate to stay upright
  const gWorld = el('g', { class: 'world' }, svg);
  [gWaves, gLand, gWater, gParks, gVillages, gHwy, gLeaders, gLabels, gYou, gPlaces].forEach(g => gWorld.appendChild(g));
  const gShieldsLayer = $('.shields', svg); if (gShieldsLayer) gWorld.appendChild(gShieldsLayer);
  const upright = [];
  const collectUpright = () => { upright.length = 0; gWorld.querySelectorAll('.labels text').forEach(t => upright.push(t)); };
  const compassNeedle = $('#needle');
  function applyRot() {
    const r = vb.rot || 0;
    svg.style.setProperty('--unrot', (-r).toFixed(2) + 'deg');
    for (const t of upright) t.setAttribute('transform', r ? `rotate(${(-r).toFixed(2)} ${t.getAttribute('x')} ${t.getAttribute('y')})` : '');
    if (compassNeedle) compassNeedle.style.transform = `rotate(${r.toFixed(2)}deg)`;
    app.classList.toggle('rotated', Math.abs(r) > 0.5);
  }
  const applyVB = () => {
    svg.setAttribute('viewBox', `${vb.x} ${vb.y} ${vb.w} ${vb.h}`);
    svg.style.setProperty('--s', (vb.w / svg.clientWidth).toFixed(4));
    gWorld.setAttribute('transform', vb.rot ? `rotate(${vb.rot.toFixed(2)} ${vb.x + vb.w / 2} ${vb.y + vb.h / 2})` : '');
    applyRot();
  };
  // fit a world-space bbox into the viewport, honoring the current heading
  const fit = (bb, pad = 0.1) => {
    const W = svg.clientWidth, H = svg.clientHeight, rot = vb.rot || 0;
    const cx = (bb.x0 + bb.x1) / 2, cy = (bb.y0 + bb.y1) / 2;
    const hw = (bb.x1 - bb.x0) / 2, hh = (bb.y1 - bb.y0) / 2, c = Math.abs(Math.cos(rot * D2R)), s = Math.abs(Math.sin(rot * D2R));
    const bw = 2 * (hw * c + hh * s) * (1 + pad * 2), bh = 2 * (hw * s + hh * c) * (1 + pad * 2);
    const sc = Math.max(bw / W, bh / H), w = W * sc, h = H * sc;
    return { x: cx - w / 2, y: cy - h / 2, w, h, rot };
  };
  const ease = t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
  function flyTo(target, ms = 900) {
    cancelAnimationFrame(anim);
    if (reduceMotion || ms === 0) { vb = { rot: 0, ...target }; applyVB(); return; }
    const from = { rot: 0, ...vb }, t0 = performance.now();
    let dr = (target.rot || 0) - from.rot; dr = ((dr + 540) % 360) - 180;       // shortest way round
    const step = now => {
      const t = Math.min(1, (now - t0) / ms), k = ease(t);
      // interpolate zoom (log-space) so the motion feels even
      const w = Math.exp(Math.log(from.w) + (Math.log(target.w) - Math.log(from.w)) * k);
      const h = w * (target.h / target.w);
      const cx = from.x + from.w / 2 + (target.x + target.w / 2 - from.x - from.w / 2) * k;
      const cy = from.y + from.h / 2 + (target.y + target.h / 2 - from.y - from.h / 2) * k;
      vb = { x: cx - w / 2, y: cy - h / 2, w, h, rot: t < 1 ? from.rot + dr * k : (target.rot || 0) }; applyVB();
      if (t < 1) anim = requestAnimationFrame(step);
    };
    anim = requestAnimationFrame(step);
  }

  /* ---------- state + view ---------- */
  let view = { level: 0, region: null, city: null };
  let selectedPlace = null, selectedPark = null, selectedVillage = null, lastTarget = null;
  let mode = null;                      // null | 'trip' | 'near'
  let me = null, nearFilter = 'all';    // user position {ll,p} for Near me
  const app = $('#app');

  function targetVB(v) {
    if (v.level === 0) return fit(countyBB, 0.04);
    if (v.level === 1) return fit(regionById[v.region].bb, 0.12);
    const bb = cityById[v.city].bb;
    if (v.city === 'irvine') return fit(bb, 0.06);
    const ps = places.filter(p => p.city === v.city).map(p => p.p);
    if (!ps.length) return fit(bb, 0.2);
    // frame the city's places (with a minimum span) so detail is readable
    const pb = bboxOf(ps), m = 45;
    return fit({ x0: pb.x0 - m, y0: pb.y0 - m, x1: pb.x1 + m, y1: pb.y1 + m }, 0.25);
  }

  let nearSet = null;
  const inTarget = (pt, t) => { const rr = (t.rot || 0) * D2R, cx = t.x + t.w / 2, cy = t.y + t.h / 2, dx = pt[0] - cx, dy = pt[1] - cy, x = cx + dx * Math.cos(rr) - dy * Math.sin(rr), y = cy + dx * Math.sin(rr) + dy * Math.cos(rr); return x > t.x && x < t.x + t.w && y > t.y && y < t.y + t.h; };
  const nearList = () => places.filter(p => p.tier < 4).filter(p => nearFilter === 'all' || (p.cat || 'landmark') === nearFilter).map(p => ({ p, d: miles(me.ll, p.ll) })).sort((a, b) => a.d - b.d).slice(0, 12);
  // a place's "deep dive" spots show while it (or one of its spots) is selected, or when you zoom right in on it
  const focusParent = () => { const sp = selectedPlace && placeById[selectedPlace]; return sp ? (sp.parent || (sp.kids.length ? sp.id : null)) : null; };
  function visiblePlaces(v, target) {
    if (mode === 'near' && nearSet) return nearSet;
    const fp = focusParent(), deep = target && target.w < 330;
    return places.filter(p => {
      if (p.tier === 4) {
        if (!layers.spots) return false;
        const par = placeById[p.parent];
        if (!(p.parent === fp || (deep && v.level === 2 && par.city === v.city && target && target.x !== undefined && inTarget(par.p, target)))) return false;
        return true;
      }
      if ((p.cat === 'library' && !layers.lib) || (p.cat === 'mall' && !layers.mall) || (p.cat === 'beach' && !layers.beach) || (p.cat === 'food' && !layers.food) || (p.cat === 'event' && !layers.event)) return false;
      if (v.level === 0) return p.tier === 1;
      if (v.level === 1) return p.region === v.region && p.tier <= 2;
      return p.city === v.city;
    });
  }

  // label culling so names never overlap
  function layoutLabels(v, target) {
    const s = target.w / svg.clientWidth, fs = 11 * s;
    const rr = (target.rot || 0) * D2R, cs = Math.cos(rr), sn = Math.sin(rr), ccx = target.x + target.w / 2, ccy = target.y + target.h / 2;
    const fwd = p => { const dx = p[0] - ccx, dy = p[1] - ccy; return [ccx + dx * cs - dy * sn, ccy + dx * sn + dy * cs]; };
    const inv = q => { const dx = q[0] - ccx, dy = q[1] - ccy; return [ccx + dx * cs + dy * sn, ccy - dx * sn + dy * cs]; };
    const inView = pt => { const [x, y] = fwd(pt); return x > target.x && x < target.x + target.w && y > target.y && y < target.y + target.h; };
    const boxes = [];
    const fits = b => !boxes.some(o => b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
    const take = b => (boxes.push(b), true);
    const vis = new Set(visiblePlaces(v, target).map(p => p.id));
    const iconBox = {};
    // highway shields are obstacles too
    hwys.forEach(h => {
      const on = layers.hwy && inView(h.pos);
      h.node.classList.toggle('hide', !on);
      if (on) { const q = fwd(h.pos); boxes.push({ x0: q[0] - h.w / 2 * s, x1: q[0] + h.w / 2 * s, y0: q[1] - 8 * s, y1: q[1] + 8 * s }); }
    });
    // place icons are obstacles; place labels are placed next
    // nudge overlapping markers apart (tier-1 icons stay put; smaller ones move)
    const vp = places.filter(p => vis.has(p.id));
    vp.forEach(p => (p.dp = fwd(p.p)));
    for (let it = 0; it < 12; it++) vp.forEach(a => vp.forEach(b => {
      if (a === b) return;
      const min = (RAD(a) + RAD(b) + 2) * s;
      let dx = b.dp[0] - a.dp[0], dy = b.dp[1] - a.dp[1], d = Math.hypot(dx, dy);
      if (d >= min) return;
      if (!d) { dx = 1; dy = 0; d = 1; }
      const push = (min - d) / d, wa = a.tier === 1 ? 0 : 1, wb = b.tier === 1 ? 0 : 1, t = wa + wb || 1;
      a.dp[0] -= dx * push * wa / t; a.dp[1] -= dy * push * wa / t;
      b.dp[0] += dx * push * wb / t; b.dp[1] += dy * push * wb / t;
    }));
    places.forEach(p => {
      const q = vis.has(p.id) ? inv(p.dp) : p.p;
      p.node.setAttribute('transform', `translate(${q[0].toFixed(1)} ${q[1].toFixed(1)})`);
      // leader: a dot at the true spot and a line to the nudged marker, so every landmark keeps its identity
      const off = vis.has(p.id) ? Math.hypot(q[0] - p.p[0], q[1] - p.p[1]) : 0, show = off > 6 * s;
      p.lead.line.setAttribute('d', show ? `M${p.p[0].toFixed(1)} ${p.p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}` : '');
      p.lead.dot.setAttribute('cx', p.p[0].toFixed(1)); p.lead.dot.setAttribute('cy', p.p[1].toFixed(1)); p.lead.dot.setAttribute('r', (4 * s).toFixed(2));
      p.lead.dot.style.display = show ? '' : 'none';
    });
    places.forEach(p => {
      const on = vis.has(p.id);
      p.node.classList.toggle('on', on);
      if (on) { const r = RAD(p) * s; iconBox[p.id] = { x0: p.dp[0] - r, x1: p.dp[0] + r, y0: p.dp[1] - r, y1: p.dp[1] + r }; boxes.push(iconBox[p.id]); }
    });
    places.filter(p => vis.has(p.id)).sort((a, b) => a.tier - b.tier).forEach(p => {
      const w = p.name.length * fs * 0.56, y0 = p.dp[1] + (RAD(p) + 8) * s - fs;
      const b = { x0: p.dp[0] - w / 2, x1: p.dp[0] + w / 2, y0, y1: y0 + fs * 1.3 };
      const ok = !boxes.some(o => o !== iconBox[p.id] && b.x0 < o.x1 && b.x1 > o.x0 && b.y0 < o.y1 && b.y1 > o.y0);
      if (ok) take(b);
      p.label.classList.toggle('hide', !ok);
    });
    // Irvine village names
    villages.forEach(vl => {
      const showV = v.level === 2 && v.city === vl.city;
      vl.node.classList.toggle('on', showV);
      let ok = false, pos = vl.c;
      const f = fs * 0.95, w = vl.name.length * f * 0.54;
      if (showV && inView(vl.c)) {
        for (const [tx, ty] of [[0, 0], [0, -1.3], [0, 1.3], [-.55, 0], [.55, 0]]) {
          const q0 = fwd(vl.c), x = q0[0] + tx * w, y = q0[1] + ty * f, b = { x0: x - w / 2, x1: x + w / 2, y0: y - f * .8, y1: y + f * .5 };
          if (fits(b)) { take(b); ok = true; pos = inv([x, y]); break; }
        }
      }
      vl.label.setAttribute('x', pos[0]); vl.label.setAttribute('y', pos[1]);
      vl.label.classList.toggle('hide', !ok);
    });
    // park names: major ones at county level, all of them once you zoom in
    parks.forEach(pk => {
      let ok = false, pos = pk.c;
      const f = fs * 0.95, w = pk.name.length * f * 0.54;
      if (layers.parks && inView(pk.c) && (v.level > 0 || pk.major)) {
        for (const [tx, ty] of [[0, 0], [0, -1.3], [0, 1.3], [-.55, 0], [.55, 0]]) {
          const q0 = fwd(pk.c), x = q0[0] + tx * w, y = q0[1] + ty * f, b = { x0: x - w / 2, x1: x + w / 2, y0: y - f * .8, y1: y + f * .5 };
          if (fits(b)) { take(b); ok = true; pos = inv([x, y]); break; }
        }
      }
      pk.label.setAttribute('x', pos[0]); pk.label.setAttribute('y', pos[1]);
      pk.label.classList.toggle('hide', !ok);
    });
    const order = sites.filter(c => c.id !== 'wild').sort((a, b) => (b.id === v.city) - (a.id === v.city) || b.area - a.area);
    order.forEach(c => {
      const focus = v.level === 0 || (v.level === 1 && c.region === v.region) || v.level === 2;
      const big = c.id === v.city;
      const f = big ? fs * 1.45 : fs;
      const w = c.name.length * f * 0.56;
      let ok = false, pos = c.c;
      if (focus && inView(c.c)) {
        // try the centroid first, then nudge around so labels dodge icons and each other
        const tries = [[0, 0], [0, -1.3], [0, 1.3], [-.55, 0], [.55, 0], [-.5, -1.3], [.5, -1.3], [-.5, 1.3], [.5, 1.3], [0, -2.6], [0, 2.6]];
        for (const [tx, ty] of tries) {
          const q0 = fwd(c.c), x = q0[0] + tx * w, y = q0[1] + ty * f;
          const b = { x0: x - w / 2, x1: x + w / 2, y0: y - f * .8, y1: y + f * .5 };
          if (fits(b)) { take(b); ok = true; pos = inv([x, y]); break; }
        }
        if (!ok && big) ok = true;
      }
      c.label.setAttribute('x', pos[0]); c.label.setAttribute('y', pos[1]);
      c.label.classList.toggle('hide', !ok);
      c.label.classList.toggle('sel', big);
      c.label.classList.toggle('dimmed', v.level === 2 && !big);
    });
    cityById.wild.label.classList.toggle('hide', v.level === 2);
    applyRot();
  }

  function go(v, { instant = false, keepPlace = false } = {}) {
    if (!keepPlace) selectedPlace = null;
    mode = null;
    selectedPark = null; selectedVillage = null;
    view = v;
    customCam = false; lastTarget = targetVB(v);
    const target = targetVB(v);
    layoutLabels(v, target);
    flyTo(target, instant ? 0 : 900);
    // styling hooks
    app.dataset.level = v.level;
    sites.forEach(s => {
      const n = s.node.classList;
      n.toggle('active', v.level === 2 && s.id === v.city);
      n.toggle('dim', (v.level === 1 && s.region !== v.region) || (v.level === 2 && s.id !== v.city));
    });
    document.querySelectorAll('.rk').forEach(b => b.classList.toggle('hide', v.level !== 0));
    render();
    location.hash = v.level === 0 ? '' : v.level === 1 ? v.region : v.city;
  }

  function openPlace(id) {
    const pl = placeById[id];
    mode = null;
    const needCity = view.level !== 2 || view.city !== pl.city;
    selectedPlace = id;
    if (needCity) go({ level: 2, region: pl.region, city: pl.city }, { keepPlace: true });
    else render();
    const par = pl.parent ? placeById[pl.parent] : pl;
    if (par.kids.length) {          // deep dive: frame the place and everything around it
      const bb = bboxOf([par.p, ...par.kids.map(k => k.p)]), m = 2;
      customCam = true; const t = fit({ x0: bb.x0 - m, y0: bb.y0 - m, x1: bb.x1 + m, y1: bb.y1 + m }, 0.5); lastTarget = t;
      layoutLabels(view, t); flyTo(t, needCity ? 1100 : 800); setTimeout(relayout, 1150);
    } else layoutLabels(view, lastTarget || vb);
    document.querySelectorAll('.place').forEach(n => n.classList.toggle('sel', n.dataset.id === id));
  }

  function openPark(id) {
    selectedPark = id; selectedPlace = null; mode = null;
    document.querySelectorAll('.place').forEach(n => n.classList.remove('sel'));
    parks.forEach(p => p.node.classList.toggle('sel', p.id === id));
    setCollapsed(false); render();
  }

  function openVillage(id) {
    selectedVillage = id; selectedPlace = null; selectedPark = null; mode = null;
    document.querySelectorAll('.place').forEach(n => n.classList.remove('sel'));
    villages.forEach(v => v.node.classList.toggle('sel', v.id === id));
    setCollapsed(false); render();
  }

  function hover(id) {
    sites.forEach(s => s.node.classList.toggle('hover', s.id === id));
    document.querySelectorAll('.chip').forEach(c => c.classList.toggle('hover', c.dataset.city === id));
  }

  /* ---------- side panel ---------- */
  const panel = $('#panel'), crumbs = $('#crumbs');
  const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const chip = c => `<button class="chip" data-city="${c.id}" data-region="${c.region}">${esc(c.name)}</button>`;
  const placeRow = p => `<button class="prow" data-place="${p.id}"><svg class="rico" viewBox="-16 -16 32 32">${ICONS[p.icon]}</svg><span><b>${esc(p.name)}</b><small>${esc(cityById[p.city].name)}</small></span></button>`;

  const CAT = { landmark: 'Landmark', library: 'Library', mall: 'Shopping', beach: 'Beach', food: 'Food', event: 'Annual event' };
  const defaultBlurb = p => p.cat === 'library' ? `Public library in ${cityById[p.city].name}.` : p.cat === 'mall' ? `Shopping center in ${cityById[p.city].name}.` : p.cat === 'beach' ? `Beach in ${cityById[p.city].name}.` : '';
  const TAGMAP = { swim: 'Swimming', surf: 'Surfing', family: 'Family-friendly', dog: 'Dog-friendly', 'tide pools': 'Tide pools', snorkel: 'Snorkeling', bonfires: 'Bonfire pits' };
  const mapsLink = p => `https://www.google.com/maps/search/?api=1&query=${p.ll[1]},${p.ll[0]}`;
  const TRIP_KEY = 'oc-trip';
  let trip = (() => { try { return JSON.parse(localStorage.getItem(TRIP_KEY) || '[]').filter(id => placeById[id]); } catch (e) { return []; } })();
  const saveTrip = () => { localStorage.setItem(TRIP_KEY, JSON.stringify(trip)); updTripBtn(); };
  const updTripBtn = () => { const b = $('#tripbtn'); if (b) b.querySelector('b').textContent = trip.length; };
  const toggleTrip = id => { const i = trip.indexOf(id); if (i < 0) trip.push(id); else trip.splice(i, 1); saveTrip(); render(); };
  const miles = (a, b) => { const R = 3958.8, r = x => x * D2R, dLat = r(b[1] - a[1]), dLon = r(b[0] - a[0]); const h = Math.sin(dLat / 2) ** 2 + Math.cos(r(a[1])) * Math.cos(r(b[1])) * Math.sin(dLon / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
  const dirLink = () => {
    const pts = trip.map(id => placeById[id]).map(p => `${p.ll[1]},${p.ll[0]}`);
    if (pts.length < 2) return '';
    const mid = pts.slice(1, -1).slice(0, 9);
    return `https://www.google.com/maps/dir/?api=1&origin=${pts[0]}&destination=${pts[pts.length - 1]}${mid.length ? '&waypoints=' + mid.join('|') : ''}`;
  };
  const shareLink = () => location.origin + location.pathname + '?trip=' + trip.join(',');
  const groupPlaces = ps => [['landmark', 'Places'], ['beach', 'Beaches'], ['food', 'Food & culture'], ['event', 'Annual events'], ['mall', 'Shopping'], ['library', 'Libraries']].map(([k, title]) => {
    const g = ps.filter(p => (p.cat || 'landmark') === k);
    return g.length ? `<h3>${title}</h3><div class="plist">${g.map(placeRow).join('')}</div>` : '';
  }).join('');
  const parkList = ps => ps.length ? `<h3>Parks & open space</h3><div class="plist">${ps.map(p => `<button class="prow" data-park="${p.id}"><svg class="rico" viewBox="-16 -16 32 32">${ICONS.tree}</svg><span><b>${esc(p.name)}</b><small>${esc(p.kind)}</small></span></button>`).join('')}</div>` : '';

  const tripHTML = () => {
    let h = `<button class="linkback" data-mode="">← Back to the map</button><h1>Your trip</h1>`;
    if (!trip.length) return h + `<p class="empty">Nothing saved yet. Open any place and tap “Save to trip” — your list is kept on this device.</p>`;
    h += `<p class="lede">${trip.length} stop${trip.length > 1 ? 's' : ''}. Stops are in the order you saved them.</p><div class="plist">${trip.map((id, i) => { const p = placeById[id]; return `<div class="trow"><button class="prow" data-place="${id}"><svg class="rico" viewBox="-16 -16 32 32">${ICONS[p.icon]}</svg><span><b>${i + 1}. ${esc(p.name)}</b><small>${esc(cityById[p.city].name)}</small></span></button><button class="x" data-up="${i}" title="Move up">↑</button><button class="x" data-trip="${id}" title="Remove">✕</button></div>`; }).join('')}</div>`;
    const dl = dirLink();
    h += `<div class="actions col">${dl ? `<a class="act on" target="_blank" rel="noopener" href="${dl}">Get directions in Google Maps ↗${trip.length > 11 ? ' (first 11 stops)' : ''}</a>` : '<small class="fine">Add a second stop to get directions.</small>'}<button class="act" data-copy="1">Copy share link</button><button class="act" data-clear="1">Clear trip</button></div>`;
    return h;
  };
  const NEAR_FILTERS = [['all', 'All'], ['landmark', 'Landmarks'], ['beach', 'Beaches'], ['food', 'Food'], ['event', 'Events'], ['mall', 'Shopping'], ['library', 'Libraries']];
  const nearHTML = () => {
    let h = `<button class="linkback" data-mode="">← Back to the map</button><h1>Near you</h1>`;
    if (!me) return h + `<p class="empty">Locating…</p>`;
    if (me.err) return h + `<p class="empty">${esc(me.err)}</p>`;
    h += `<div class="chips nf">${NEAR_FILTERS.map(([k, n]) => `<button class="chip ${nearFilter === k ? 'act-chip' : ''}" data-nf="${k}">${n}</button>`).join('')}</div>`;
    const list = nearList();
    h += `<div class="plist">${list.map(({ p, d }) => `<button class="prow" data-place="${p.id}"><svg class="rico" viewBox="-16 -16 32 32">${ICONS[p.icon]}</svg><span><b>${esc(p.name)}</b><small>${d.toFixed(1)} mi · ${esc(cityById[p.city].name)}</small></span></button>`).join('')}</div>`;
    return h;
  };
  function render() {
    const v = view;
    // breadcrumbs
    const parts = [`<button data-go="0">Orange County</button>`];
    if (v.level >= 1) parts.push(`<button data-go="1" data-region="${v.region}">${regionById[v.region].name}</button>`);
    if (v.level >= 2) parts.push(`<span>${esc(cityById[v.city].name)}</span>`);
    crumbs.innerHTML = parts.join('<i>›</i>');

    let h = '';
    if (mode === 'trip') { panel.innerHTML = tripHTML(); return; }
    if (mode === 'near') { nearSet = me && !me.err ? nearList().map(x => x.p) : null; panel.innerHTML = nearHTML(); layoutLabels(view, lastTarget || vb); return; }
    const sel = selectedPlace && placeById[selectedPlace];
    if (sel) {
      const inTrip = trip.includes(sel.id);
      const ph = (window.OC_PHOTOS || {})[sel.id];
      const par = sel.parent && placeById[sel.parent];
      h += `${par ? `<button class="linkback" data-place="${par.id}">← ${esc(par.name)}</button>` : ''}<div class="card place-card">${ph ? `<figure class="photo"><img src="${esc(ph.src)}" alt="${esc(sel.name)}" loading="lazy" onerror="this.closest('figure').remove()"><figcaption>${esc(ph.credit)} · <a href="${esc(ph.url)}" target="_blank" rel="noopener">${esc(ph.license)}</a></figcaption></figure>` : ''}<div class="eyebrow">${esc(sel.kind || CAT[sel.cat || 'landmark'])} · ${esc(par ? par.name : cityById[sel.city].name)}</div><h2><svg class="rico big" viewBox="-16 -16 32 32">${ICONS[sel.icon]}</svg>${esc(sel.name)}</h2>
        ${sel.when ? `<div class="when">📅 ${esc(sel.when)}</div>` : ''}<p>${esc(sel.blurb || defaultBlurb(sel))}</p>
        ${sel.vibe ? `<p class="vibe">${esc(sel.vibe)}</p>` : ''}
        ${sel.tags ? `<div class="tags">${sel.tags.map(t => `<span class="tag">${esc(TAGMAP[t] || t)}</span>`).join('')}</div>` : ''}
        ${sel.when ? `<p class="fine">${esc(D.eventNote)}</p>` : ''}
        ${sel.kids.length ? `<h3 class="inner">Around here</h3><div class="plist">${sel.kids.map(k => `<button class="prow" data-place="${k.id}"><svg class="rico" viewBox="-16 -16 32 32">${ICONS[k.icon]}</svg><span><b>${esc(k.name)}</b><small>${esc(k.kind || '')}</small></span></button>`).join('')}</div>` : ''}
        <div class="actions"><button class="act ${inTrip ? 'on' : ''}" data-trip="${sel.id}">${inTrip ? '★ In your trip' : '☆ Save to trip'}</button><a class="act" target="_blank" rel="noopener" href="${mapsLink(sel)}">Open in Google Maps ↗</a></div></div>`;
    }
    const vl = selectedVillage && villageById[selectedVillage];
    if (vl) h += `<div class="card place-card village"><div class="eyebrow">${vl.city === 'irvine' ? 'Village' : 'Neighborhood'} · ${esc(cityById[vl.city].name)}</div><h2>${esc(vl.name)}</h2><p>${vl.city === 'irvine' ? 'One of Irvine’s planned villages.' : `A neighborhood of ${esc(cityById[vl.city].name)}.`}</p></div>`;
    const pk = selectedPark && parkById[selectedPark];
    if (pk) {
      h += `<div class="card place-card park"><div class="eyebrow">${esc(pk.kind)}${pk.city ? ' · ' + esc(cityById[pk.city].name) : ''}</div><h2><svg class="rico big" viewBox="-16 -16 32 32">${ICONS.tree}</svg>${esc(pk.name)}</h2><p>${esc(pk.note || 'Public open space.')}</p></div>`;
    }
    if (v.level === 0) {
      h += `<h1>Orange County</h1><p class="lede">34 cities in four regions. Pick a region to zoom in — or a city to go straight there.</p>`;
      h += D.regions.map(r => `<section class="region" style="--rc:${r.color}">
        <button class="rhead" data-region="${r.id}"><span class="sw"></span><b>${r.name}</b><em>${r.cities.length} cities</em></button>
        <div class="chips">${r.cities.map(chip).join('')}</div></section>`).join('');
    } else if (v.level === 1) {
      const r = regionById[v.region];
      h += `<h1 style="--rc:${r.color}"><span class="sw big"></span>${r.name}</h1><p class="lede">${r.blurb}</p>`;
      h += `<h3>Cities</h3><div class="chips">${r.cities.map(chip).join('')}</div>`;
      h += groupPlaces(places.filter(p => p.region === r.id && p.tier <= 2));
      h += parkList(parks.filter(p => p.region === r.id));
    } else {
      const c = cityById[v.city], r = regionById[c.region];
      const ps = places.filter(p => p.city === c.id && p.tier < 4);
      h += `<h1 style="--rc:${r.color}"><span class="sw big"></span>${esc(c.name)}</h1><div class="eyebrow">${r.name}</div>`;
      h += `<p class="brief">${esc(D.briefs[c.id] || '')}</p>`;
      h += ps.length ? groupPlaces(ps) : `<p class="empty">No places added for ${esc(c.name)} yet.</p>`;
      h += parkList(parks.filter(p => p.city === c.id));
      const hs = villages.filter(x => x.city === c.id);
      if (hs.length) h += `<h3>${c.id === 'irvine' ? 'Villages' : 'Neighborhoods'}</h3><div class="chips">${hs.map(v => `<button class="chip vchip" data-village="${v.id}">${esc(v.name)}</button>`).join('')}</div>`;
    }
    panel.innerHTML = h;
  }

  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return;
    if (b.dataset.trip) return toggleTrip(b.dataset.trip);
    if (b.dataset.up) { const i = +b.dataset.up; if (i > 0) { [trip[i - 1], trip[i]] = [trip[i], trip[i - 1]]; saveTrip(); render(); } return; }
    if (b.dataset.clear) { trip = []; saveTrip(); return render(); }
    if (b.dataset.copy) { const t = shareLink(); (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => (b.textContent = 'Link copied ✓'), () => prompt('Copy this link', t)); return; }
    if (b.dataset.mode !== undefined) { mode = b.dataset.mode || null; nearSet = null; layoutLabels(view, lastTarget || vb); return render(); }
    if (b.dataset.nf) { nearFilter = b.dataset.nf; return render(); }
    if (b.id === 'tripbtn') { mode = 'trip'; nearSet = null; layoutLabels(view, lastTarget || vb); setCollapsed(false); return render(); }
    if (b.id === 'nearbtn') return nearMe();
    if (b.dataset.place) return openPlace(b.dataset.place);
    if (b.dataset.park) return openPark(b.dataset.park);
    if (b.dataset.village) return openVillage(b.dataset.village);
    if (b.dataset.layer) return toggleLayer(b.dataset.layer, b);
    if (b.id === 'toggle') return setCollapsed(!app.classList.contains('collapsed'));
    if (b.classList.contains('chip')) return go({ level: 2, region: b.dataset.region, city: b.dataset.city });
    if (b.classList.contains('rhead')) return go({ level: 1, region: b.dataset.region });
    if (b.dataset.go === '0') return go({ level: 0 });
    if (b.dataset.go === '1') return go({ level: 1, region: b.dataset.region });
    if (b.id === 'back') return up();
    if (b.id === 'reset') return go({ level: 0 });
  });
  document.addEventListener('mouseover', e => {
    const c = e.target.closest('.chip'); if (c) hover(c.dataset.city);
    const vc = e.target.closest('.vchip'); if (vc) villageById[vc.dataset.village].node.classList.add('hover');
  });
  document.addEventListener('mouseout', e => { if (e.target.closest('.chip')) hover(null); villages.forEach(v => v.node.classList.remove('hover')); });
  function toggleLayer(k, btn) {
    layers[k] = !layers[k];
    btn.classList.toggle('off', !layers[k]);
    btn.setAttribute('aria-pressed', layers[k]);
    app.classList.toggle('no-' + k, !layers[k]);
    layoutLabels(view, lastTarget || vb); render();
  }
  const up = () => {
    if (view.level === 2) go({ level: 1, region: view.region });
    else if (view.level === 1) go({ level: 0 });
  };
  document.addEventListener('keydown', e => { if (e.key === 'Escape') up(); });
  // click a region's empty area / region label zooms the region; click ocean goes back up
  svg.addEventListener('click', e => { if (e.target === svg) up(); });
  gLand.addEventListener('click', e => {
    // at county level, clicking a city zooms to its *region* first
    const g = e.target.closest('.cell'); if (!g) return;
    const s = cityById[g.dataset.id]; if (!s || s.id === 'wild') return;
    e.stopImmediatePropagation();
    if (view.level === 0) go({ level: 1, region: s.region });
    else if (view.level === 1 && view.region === s.region) go({ level: 2, region: s.region, city: s.id });
    else if (view.level === 1) go({ level: 1, region: s.region });
    else go({ level: 2, region: s.region, city: s.id });
  }, true);

  /* ---------- boot ---------- */
  const fromHash = () => {
    const h = location.hash.slice(1);
    if (regionById[h]) return { level: 1, region: h };
    if (cityById[h] && h !== 'wild') return { level: 2, region: cityById[h].region, city: h };
    return { level: 0 };
  };
  const boot = () => { vb = targetVB(fromHash()); applyVB(); go(fromHash(), { instant: true }); };
  // the map re-fits whenever its box changes (window resize, panel drag, panel collapse)
  new ResizeObserver(() => {
    if (!svg.clientWidth) return;
    cancelAnimationFrame(anim);
    if (customCam) {                       // keep the user's centre, heading and scale
      const s = vb.w / (vb.wPx || svg.clientWidth), cx = vb.x + vb.w / 2, cy = vb.y + vb.h / 2;
      const w = s * svg.clientWidth, h = s * svg.clientHeight;
      vb = { ...vb, x: cx - w / 2, y: cy - h / 2, w, h };
    } else vb = lastTarget = { ...targetVB(view) };
    vb.wPx = svg.clientWidth; applyVB(); layoutLabels(view, vb);
  }).observe(svg);

  /* ---------- panel: collapse + drag to resize ---------- */
  function setCollapsed(c) {
    app.classList.toggle('collapsed', c);
    $('#toggle').setAttribute('aria-expanded', !c);
    $('#toggle').title = c ? 'Show panel' : 'Hide panel';
    localStorage.setItem('oc-collapsed', c ? '1' : '');
  }
  const setWidth = w => { w = Math.max(240, Math.min(Math.round(innerWidth * 0.7), w)); app.style.setProperty('--pw', w + 'px'); return w; };
  const saved = +localStorage.getItem('oc-pw'); if (saved) setWidth(saved);
  if (localStorage.getItem('oc-collapsed')) setCollapsed(true);
  const handle = $('#resizer');
  handle.addEventListener('pointerdown', e => {
    e.preventDefault(); handle.setPointerCapture(e.pointerId); app.classList.add('dragging');
    const move = ev => setWidth(innerWidth - ev.clientX);
    const stop = ev => {
      handle.removeEventListener('pointermove', move); handle.removeEventListener('pointerup', stop);
      app.classList.remove('dragging'); localStorage.setItem('oc-pw', parseInt(getComputedStyle(app).getPropertyValue('--pw')) || '');
    };
    handle.addEventListener('pointermove', move); handle.addEventListener('pointerup', stop);
  });
  handle.addEventListener('dblclick', () => { setWidth(360); localStorage.setItem('oc-pw', 360); });
  handle.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { const cur = parseInt(getComputedStyle(app).getPropertyValue('--pw')) || 360; localStorage.setItem('oc-pw', setWidth(cur + (e.key === 'ArrowLeft' ? 24 : -24))); }
  });
  addEventListener('hashchange', () => {
    const v = fromHash(), same = v.level === view.level && v.region === view.region && v.city === view.city;
    if (!same) go(v);
  });
  /* ---------- near me ---------- */
  function nearMe() {
    if (view.level) go({ level: 0 }, { instant: true });
    mode = 'near'; me = null; setCollapsed(false); render();
    if (!navigator.geolocation) { me = { err: 'Your browser can’t share its location.' }; return render(); }
    navigator.geolocation.getCurrentPosition(pos => {
      const ll = [pos.coords.longitude, pos.coords.latitude];
      if (ll[0] < -118.15 || ll[0] > -117.4 || ll[1] < 33.38 || ll[1] > 33.96) { me = { err: 'You seem to be outside Orange County, so there’s nothing nearby to show.' }; return render(); }
      me = { ll, p: proj(ll) };
      gYou.innerHTML = '';
      el('circle', { class: 'you-pulse', cx: me.p[0], cy: me.p[1], r: 10 }, gYou); el('circle', { class: 'you-dot', cx: me.p[0], cy: me.p[1], r: 5 }, gYou);
      gYou.querySelectorAll('circle').forEach(c => c.setAttribute('r', (+c.getAttribute('r') * (vb.w / svg.clientWidth)).toFixed(2)));
      const near = places.map(p => ({ p, d: miles(ll, p.ll) })).sort((a, b) => a.d - b.d).slice(0, 5).map(x => x.p.p);
      const bb = bboxOf([me.p, ...near]), m = 30;
      customCam = true; lastTarget = fit({ x0: bb.x0 - m, y0: bb.y0 - m, x1: bb.x1 + m, y1: bb.y1 + m }, 0.2); const t = lastTarget;
      layoutLabels(view, t); flyTo(t, 900); setTimeout(() => { sizeYou(); relayout(); }, 950);
      render();
    }, err => { me = { err: err.code === 1 ? 'Location permission was denied. You can still browse by city.' : 'Couldn’t get your location.' }; render(); }, { timeout: 10000 });
  }
  const sizeYou = () => { const k = vb.w / svg.clientWidth; const [a, b] = gYou.querySelectorAll('circle'); if (a) { a.setAttribute('r', (10 * k).toFixed(2)); b.setAttribute('r', (5 * k).toFixed(2)); } };

  /* ---------- search ---------- */
  const searchIdx = [
    ...D.regions.map(r => ({ k: 'Region', name: r.name, go: () => go({ level: 1, region: r.id }) })),
    ...D.cities.map(c => ({ k: 'City', name: c.name, go: () => go({ level: 2, region: c.region, city: c.id }) })),
    ...places.map(p => ({ k: CAT[p.cat || 'landmark'], name: p.name, sub: cityById[p.city].name, go: () => openPlace(p.id) })),
    ...parks.map(p => ({ k: 'Park', name: p.name, sub: p.city ? cityById[p.city].name : '', go: () => { if (p.city) go({ level: 2, region: p.region, city: p.city }); openPark(p.id); } })),
    ...villages.map(v => ({ k: v.city === 'irvine' ? 'Village' : 'Neighborhood', name: v.name, sub: cityById[v.city].name, go: () => { go({ level: 2, region: cityById[v.city].region, city: v.city }); openVillage(v.id); } })),
  ].map(x => ({ ...x, q: x.name.toLowerCase().replace(/[’']/g, '') }));
  const sInput = $('#search'), sList = $('#sresults');
  let sSel = -1, sHits = [];
  const doSearch = () => {
    const q = sInput.value.trim().toLowerCase().replace(/[’']/g, '');
    sHits = q ? searchIdx.filter(x => x.q.includes(q)).sort((a, b) => (b.q.startsWith(q) - a.q.startsWith(q)) || a.name.length - b.name.length).slice(0, 8) : [];
    sSel = sHits.length ? 0 : -1;
    sList.innerHTML = sHits.map((h, i) => `<li role="option" data-i="${i}" class="${i === sSel ? 'on' : ''}"><b>${esc(h.name)}</b><small>${h.k}${h.sub ? ' · ' + esc(h.sub) : ''}</small></li>`).join('') || (q ? '<li class="none">No matches</li>' : '');
    sList.hidden = !q;
  };
  const pick = i => { const h = sHits[i]; if (!h) return; sInput.value = ''; sList.hidden = true; sInput.blur(); h.go(); };
  sInput.addEventListener('input', doSearch);
  sInput.addEventListener('keydown', e => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); sSel = (sSel + (e.key === 'ArrowDown' ? 1 : -1) + sHits.length) % (sHits.length || 1); [...sList.children].forEach((li, i) => li.classList.toggle('on', i === sSel)); }
    else if (e.key === 'Enter') pick(Math.max(0, sSel)); else if (e.key === 'Escape') { sInput.value = ''; sList.hidden = true; e.stopPropagation(); sInput.blur(); }
  });
  sList.addEventListener('mousedown', e => { const li = e.target.closest('li[data-i]'); if (li) { e.preventDefault(); pick(+li.dataset.i); } });
  sInput.addEventListener('blur', () => setTimeout(() => (sList.hidden = true), 120));
  addEventListener('keydown', e => { if (e.key === '/' && !e.target.closest('input,textarea')) { e.preventDefault(); sInput.focus(); } });

  /* ---------- region key (replaces the old watermarks) ---------- */
  const rkey = $('#rkey');
  rkey.innerHTML = D.regions.map(r => `<button class="rk" data-region="${r.id}" style="--rc:${r.color}"><i></i>${r.name}</button>`).join('');
  rkey.addEventListener('click', e => { const b = e.target.closest('.rk'); if (b) { e.stopPropagation(); go({ level: 1, region: b.dataset.region }); } });
  // ambient animation pauses while you pan / zoom
  let quietT = 0;
  const busy = () => { app.classList.add('interacting'); clearTimeout(quietT); quietT = setTimeout(() => app.classList.remove('interacting'), 220); };

  // a shared trip link (?trip=a,b,c) loads straight into the trip view
  const urlTrip = new URLSearchParams(location.search).get('trip');
  let startTrip = false;
  if (urlTrip) { trip = urlTrip.split(',').filter(id => placeById[id]); saveTrip(); startTrip = true; }
  updTripBtn();
  collectUpright();
  boot();
  if (startTrip) { mode = 'trip'; render(); }

  /* ---------- camera interaction: pinch/scroll zoom, drag pan, rotate, compass ---------- */
  const MIN_W = 8, MAX_W = 4200;
  let relayoutQueued = false;
  const relayout = () => { if (relayoutQueued) return; relayoutQueued = true; requestAnimationFrame(() => { relayoutQueued = false; lastTarget = { ...vb }; layoutLabels(view, vb); sizeYou(); }); };
  const rinv = (dx, dy) => { const r = (vb.rot || 0) * D2R; return [dx * Math.cos(r) + dy * Math.sin(r), -dx * Math.sin(r) + dy * Math.cos(r)]; };
  const userCam = () => { cancelAnimationFrame(anim); customCam = true; vb.wPx = svg.clientWidth; busy(); };
  function zoomAt(k, px, py) {                       // k > 1 zooms out; (px,py) is a screen point that stays put
    userCam();
    const W = svg.clientWidth, H = svg.clientHeight, w = Math.max(MIN_W, Math.min(MAX_W, vb.w * k)), kk = w / vb.w;
    const s = vb.w / W, ux = (px - W / 2) * s, uy = (py - H / 2) * s;
    const [ox, oy] = rinv(ux * (1 - kk), uy * (1 - kk));
    const cx = vb.x + vb.w / 2 + ox, cy = vb.y + vb.h / 2 + oy, h = w * (vb.h / vb.w);
    vb = { ...vb, x: cx - w / 2, y: cy - h / 2, w, h }; applyVB(); relayout();
  }
  function panBy(dxPx, dyPx) {
    userCam(); const s = vb.w / svg.clientWidth, [ox, oy] = rinv(-dxPx * s, -dyPx * s);
    vb = { ...vb, x: vb.x + ox, y: vb.y + oy }; applyVB(); relayout();
  }
  function rotateBy(deg) { userCam(); vb = { ...vb, rot: (((vb.rot || 0) + deg) % 360 + 360) % 360 }; applyVB(); relayout(); }
  function setHeading(deg) { userCam(); vb = { ...vb, rot: deg }; applyVB(); relayout(); }
  const norm180 = d => ((d + 540) % 360) - 180;
  function resetNorth() { userCam(); const t = { ...vb, rot: 0 }; vb = { ...vb, rot: norm180(vb.rot || 0) }; flyTo(t, 500); setTimeout(relayout, 520); }

  // Trackpad pinch arrives as ctrl+wheel; a classic mouse wheel is zoom too; two-finger scroll pans.
  svg.addEventListener('wheel', e => {
    e.preventDefault();
    const r = svg.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
    if (e.ctrlKey) zoomAt(Math.exp(e.deltaY * 0.012), px, py);
    else if (e.deltaMode === 1 || (e.deltaX === 0 && Number.isInteger(e.deltaY) && Math.abs(e.deltaY) >= 40)) zoomAt(Math.exp(Math.sign(e.deltaY) * 0.18), px, py);
    else panBy(-e.deltaX, -e.deltaY);
  }, { passive: false });
  // Safari trackpad pinch / twist
  let gs = null;
  svg.addEventListener('gesturestart', e => { e.preventDefault(); gs = { scale: 1, rot: 0 }; });
  svg.addEventListener('gesturechange', e => {
    e.preventDefault(); if (!gs) return;
    const r = svg.getBoundingClientRect(), px = (e.clientX ?? r.width / 2 + r.left) - r.left, py = (e.clientY ?? r.height / 2 + r.top) - r.top;
    zoomAt(gs.scale / e.scale, px, py); rotateBy(e.rotation - gs.rot); gs.scale = e.scale; gs.rot = e.rotation;
  });
  svg.addEventListener('gestureend', () => (gs = null));

  // pointers: drag to pan, shift-drag to rotate, two fingers to pinch + twist
  const ptrs = new Map(); let drag = null, suppressClick = false;
  svg.addEventListener('pointerdown', e => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, rotate: e.shiftKey || e.altKey };
  });
  svg.addEventListener('pointermove', e => {
    if (!ptrs.has(e.pointerId)) return;
    const prev = ptrs.get(e.pointerId), cur = { x: e.clientX, y: e.clientY };
    if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()], other = [...ptrs.entries()].find(([id]) => id !== e.pointerId)[1];
      const d0 = Math.hypot(a.x - b.x, a.y - b.y), a0 = Math.atan2(b.y - a.y, b.x - a.x);
      ptrs.set(e.pointerId, cur);
      const [c, d] = [...ptrs.values()], d1 = Math.hypot(c.x - d.x, c.y - d.y), a1 = Math.atan2(d.y - c.y, d.x - c.x);
      const r = svg.getBoundingClientRect();
      if (d0 > 8 && d1 > 8) { zoomAt(d0 / d1, (c.x + d.x) / 2 - r.left, (c.y + d.y) / 2 - r.top); rotateBy(norm180((a1 - a0) / D2R)); }
      suppressClick = true; return;
    }
    ptrs.set(e.pointerId, cur);
    if (!drag || drag.id !== e.pointerId) return;
    if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 5) return;
    if (!drag.moved) { drag.moved = true; svg.setPointerCapture(e.pointerId); svg.classList.add('panning'); }
    if (drag.rotate) rotateBy((e.clientX - drag.lx) * 0.4); else panBy(e.clientX - drag.lx, e.clientY - drag.ly);
    drag.lx = e.clientX; drag.ly = e.clientY;
  });
  const endPtr = e => {
    ptrs.delete(e.pointerId);
    if (drag && drag.id === e.pointerId) { if (drag.moved) { suppressClick = true; setTimeout(() => (suppressClick = false), 0); } drag = null; }
    if (!ptrs.size) { svg.classList.remove('panning'); setTimeout(() => (suppressClick = false), 0); }
  };
  svg.addEventListener('pointerup', endPtr); svg.addEventListener('pointercancel', endPtr);
  svg.addEventListener('click', e => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);

  // compass: drag round it to spin the map, click (or press N / Home) to face north
  const compass = $('#compass');
  if (compass) {
    let cd = null;
    const ang = e => { const r = compass.getBoundingClientRect(); return Math.atan2(e.clientX - (r.left + r.width / 2), -(e.clientY - (r.top + r.height / 2))) / D2R; };
    compass.addEventListener('pointerdown', e => { e.preventDefault(); compass.setPointerCapture(e.pointerId); cd = { a0: ang(e), r0: vb.rot || 0, moved: false }; });
    compass.addEventListener('pointermove', e => {
      if (!cd) return; const da = norm180(ang(e) - cd.a0);
      if (!cd.moved && Math.abs(da) < 4) return; cd.moved = true; setHeading(((cd.r0 + da) % 360 + 360) % 360);
    });
    compass.addEventListener('pointerup', () => { if (cd && !cd.moved) resetNorth(); cd = null; });
    compass.addEventListener('dblclick', resetNorth);
    compass.addEventListener('keydown', e => {
      if (e.key === 'ArrowLeft') rotateBy(-15); else if (e.key === 'ArrowRight') rotateBy(15);
      else if (e.key === 'Home' || e.key === 'Enter' || e.key === ' ' || e.key.toLowerCase() === 'n') { e.preventDefault(); resetNorth(); }
    });
  }
  $('#zin').addEventListener('click', () => zoomAt(1 / 1.5, svg.clientWidth / 2, svg.clientHeight / 2));
  $('#zout').addEventListener('click', () => zoomAt(1.5, svg.clientWidth / 2, svg.clientHeight / 2));
  addEventListener('keydown', e => {
    if (e.target.closest && e.target.closest('input,textarea')) return;
    if (e.key === '[') rotateBy(-15); else if (e.key === ']') rotateBy(15);
    else if (e.key === '+' || e.key === '=') zoomAt(1 / 1.3, svg.clientWidth / 2, svg.clientHeight / 2);
    else if (e.key === '-') zoomAt(1.3, svg.clientWidth / 2, svg.clientHeight / 2);
  });
  addEventListener('resize', sizeYou);
  window.OC = { go, places, sites, cityById, parks, hwys };
})();
