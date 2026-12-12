// The snowflake-maker card's own claims, run by `rx card verify cards/snowflake-maker/snowflake-maker.card.json` after the
// shared ones (installs, lints clean, a save, the render, rx check, the exported reader).
//
// The page (example.page.json) holds eight snowflakes: one seed ("frost-2026") drawn Stellar, Fern and Simple with three
// centres; "Surprise me" on another seed; the Stellar one again smaller and turned 30°; a sparse one (2 levels, spread 0.4)
// and a dense one (8 levels, spread 1, thin lines); and one in a wide box. What each should be is worked out here from
// what the plugin says of itself (six identical arms, each mirrored about its axis and inside its 60° sector; branches
// a level: 2, 4 with a stellar spur, 6 with fern twigs; a seed gives the same pattern every time; proportions kept in
// any box) and read off the drawn SVG. Then what it does with bad saved values (it has no lint), the palette's insert,
// New snowflake, undo, Edit… with Cancel and Apply, a reload, the exported SVG and a reader.

const sleep = ms => `await new Promise(r => setTimeout(r, ${ms}));`
const EMPTY = { id: 'drawing', type: 'vector-edit', config: { title: 'Drawing', doc: { meta: { width: 800, height: 600 }, defs: [], layers: [{ id: 'l1', label: 'Layer 1', visible: true, locked: false, elements: [] }] } } }
const withElements = (ctx, elements) => ctx.load({ meta: { title: 'snowflake check', plugins: ctx.doc.meta.plugins.map(({ full, id }) => ({ full, id })) },
  layers: [{ ...EMPTY, config: { ...EMPTY.config, doc: { ...EMPTY.config.doc, layers: [{ ...EMPTY.config.doc.layers[0], elements }] } } }] })

// what each nx-snowflake drew: its group's transform and style, its arms (path data, rotation), its centre
const drawn = p => p.ev(`(async () => { ${sleep(500)}
  const out = {};
  for (const n of document.querySelectorAll('[data-svg-ed-id]')) {
    const root = n.matches('g.nx-snowflake') ? n : n.querySelector('g.nx-snowflake'); if (!root) continue;
    const g = root.querySelector(':scope > g'), id = n.getAttribute('data-svg-ed-id');
    out[id] = { transform: g.getAttribute('transform'), stroke: g.getAttribute('stroke'), width: g.getAttribute('stroke-width'), fill: g.getAttribute('fill'), label: root.getAttribute('aria-label'),
      arms: [...g.querySelectorAll('.nx-snowflake-arm')].map(a => ({ d: a.getAttribute('d'), rot: a.getAttribute('transform') })),
      centre: g.querySelector('.nx-snowflake-center')?.getAttribute('d') || null };
  }
  return out; })()`)

const segsOf = d => [...String(d).matchAll(/M([-\d.e]+) ([-\d.e]+)L([-\d.e]+) ([-\d.e]+)/g)].map(m => m.slice(1, 5).map(Number))
const ptsOf = d => [...String(d).matchAll(/[ML]([-\d.e]+) ([-\d.e]+)/g)].map(m => [+m[1], +m[2]])
const tf = t => { const m = /^translate\(([-\d.]+) ([-\d.]+)\) scale\(([-\d.e]+)\) rotate\(([-\d.]+)\)$/.exec(t || ''); return m ? { x: +m[1], y: +m[2], s: +m[3], rot: +m[4] } : null }
const PER = { simple: 2, stellar: 4, fern: 6 }
// mirrored: every segment has its reflection across the arm's axis (x → −x); inside the arm's 60° sector and radius 100
const mirrored = segs => segs.every(s => segs.some(t => Math.abs(t[0] + s[0]) < 0.002 && Math.abs(t[1] - s[1]) < 0.002 && Math.abs(t[2] + s[2]) < 0.002 && Math.abs(t[3] - s[3]) < 0.002))
const inSector = segs => segs.every(s => [[s[0], s[1]], [s[2], s[3]]].every(([x, y]) => Math.hypot(x, y) <= 100.01 && Math.abs(x) <= -y * Math.tan(Math.PI / 6) + 0.01))

export default async function (ctx) {
  const { claim, page } = ctx
  const els = ctx.doc.layers[0].config.doc.layers[0].elements, P = Object.fromEntries(els.map(e => [e.id, e.properties])), ids = els.map(e => e.id)
  const D = await drawn(page)
  claim('eight snowflakes drawn, each of six arms with one and the same path, turned 0°, 60° … 300°', ids.every(id => D[id]?.arms.length === 6 && D[id].arms.every((a, i) => a.d === D[id].arms[0].d && a.rot === `rotate(${i * 60})`)), ids.map(id => D[id]?.arms.length))

  // ── the arm: mirrored, in its sector, its branches by shape and levels ──
  const S = Object.fromEntries(ids.map(id => [id, segsOf(D[id].arms[0].d)]))
  claim('each arm is mirrored about its own axis (every line has its reflection) and stays inside its 60° sector, within its radius', ids.every(id => mirrored(S[id]) && inSector(S[id])), Object.fromEntries(ids.map(id => [id, S[id].length])))
  const want = id => 1 + +P[id].detail * PER[P[id].style]
  claim('an arm is its spine and, at each branch level, 2 branches (Simple), 4 with a stellar spur each (Stellar), 6 with two fern twigs each (Fern): 21, 31, 11 lines at 5 levels; 9 at 2; 49 at 8',
    ids.filter(id => P[id].style !== 'random').every(id => S[id].length === want(id)), Object.fromEntries(ids.map(id => [id, `${S[id].length}${P[id].style !== 'random' ? '/' + want(id) : ''}`])))
  const sp = S.surprise.length
  claim('Surprise me picks one of the three shapes from the seed: "winter" draws an arm of one of them (1 + 5 × 2, 4 or 6 lines)', [11, 21, 31].includes(sp) && P.surprise.style === 'random', sp)
  claim('the spine runs from the centre to the tip (0, −100); branch spread 0.4 keeps the branches nearer the spine than spread 1 does',
    ids.every(id => S[id][0].join() === '0,0,0,-100') && Math.max(...S.sparse.map(s => Math.abs(s[2]))) < Math.max(...S.dense.map(s => Math.abs(s[2]))) * 0.6, { sparse: Math.max(...S.sparse.map(s => Math.abs(s[2]))), dense: Math.max(...S.dense.map(s => Math.abs(s[2]))) })

  // ── the seed ──
  claim('one seed, one pattern: "frost-2026" Stellar draws the same arm in a 230 box and a 150 box turned 30° (sizes and angles do not reseed)', D['small-turned'].arms[0].d === D.stellar.arms[0].d, null)
  claim('…and the same seed under another shape (Fern, Simple) draws a different arm', new Set([D.stellar.arms[0].d, D.fern.arms[0].d, D.simple.arms[0].d]).size === 3, null)

  // ── the centre ──
  const hex = ptsOf(D.stellar.centre), star = ptsOf(D.fern.centre), rad = p => Math.hypot(p[0], p[1])
  claim('Centre: Hexagon is 6 corners on one circle, Star 12 alternating out and in (in at 0.55 of out), None no centre at all',
    hex.length === 6 && hex.every(p => Math.abs(rad(p) / rad(hex[0]) - 1) < 0.001) && star.length === 12 && star.every((p, i) => Math.abs(rad(p) / rad(star[0]) - (i % 2 ? 0.55 : 1)) < 0.002) && D.simple.centre === null, { hex: hex.length, star: star.length, none: D.simple.centre })

  // ── in its box ──
  const T = Object.fromEntries(ids.map(id => [id, tf(D[id].transform)]))
  claim('centred in its box: the drawing\'s centre is the box\'s centre', ids.every(id => T[id] && Math.abs(T[id].x - (+P[id].x + +P[id].width / 2)) < 0.01 && Math.abs(T[id].y - (+P[id].y + +P[id].height / 2)) < 0.01), Object.fromEntries(ids.map(id => [id, D[id].transform])))
  claim('proportions kept: one scale for both directions, by the box\'s shorter side — the 150 box at 150/230 of the 230 boxes, the 230 × 160 box as a 160 one',
    ids.every(id => T[id]) && Math.abs(T['small-turned'].s / T.stellar.s - 150 / 230) < 0.001 && Math.abs(T['wide-box'].s / T.stellar.s - 160 / 230) < 0.001, { stellar: T.stellar?.s, small: T['small-turned']?.s, wide: T['wide-box']?.s })
  claim('the flake fits inside its box (its six tips at most 100 from the centre, drawn smaller than half the shorter side)', ids.every(id => 100 * T[id].s < Math.min(+P[id].width, +P[id].height) / 2), Object.fromEntries(ids.map(id => [id, +(100 * T[id].s).toFixed(1)])))
  claim('rotation, colour and line width as set: the small one turned 30°, each in its colour, unfilled; the simple one 2.4 wide, the dense one 0.8',
    T['small-turned'].rot === 30 && T.stellar.rot === 0 && ids.every(id => D[id].stroke === P[id].color && D[id].fill === 'none') && D.simple.width === '2.4' && D.dense.width === '0.8', { rot: T['small-turned'].rot, simple: D.simple.width, dense: D.dense.width })

  // ── what a save keeps ──
  const saved = JSON.parse(await ctx.snapshot(page)), sv = Object.fromEntries((saved.layers?.find(l => l.type === 'vector-edit')?.config?.doc?.layers || []).flatMap(l => l.elements || []).map(e => [e.id, e.properties]))
  claim('a save keeps each snowflake\'s seed and settings, as text, and no geometry: the arms are drawn again from the seed', ids.every(id => ['seed', 'style', 'detail', 'spread', 'stroke-width', 'color', 'center', 'rotation'].every(k => sv[id]?.[k] === P[id][k]) && !('d' in sv[id])), Object.keys(sv))

  // ── delivery: the exported SVG ──
  const svg = await ctx.exportSvg(page)
  claim('exported SVG: plain paths (48 arms and the 7 centres: every one but None), no nx-snowflake element left', /<svg[\s>]/.test(svg) && (svg.match(/class="nx-snowflake-arm"/g) || []).length === 48 && (svg.match(/class="nx-snowflake-center"/g) || []).length === 7 && !/<nx-snowflake/.test(svg) && svg.includes(D.dense.arms[0].d), { length: svg.length, arms: (svg.match(/class="nx-snowflake-arm"/g) || []).length, centres: (svg.match(/class="nx-snowflake-center"/g) || []).length, dense: svg.includes(D.dense.arms[0].d) })

  // ── a reload draws the same ──
  const again = await drawn(await ctx.load(ctx.doc))
  claim('opened again, every snowflake draws exactly the same paths (nothing random at draw time)', ids.every(id => again[id]?.arms[0].d === D[id].arms[0].d && again[id]?.centre === D[id].centre), null)

  // ── bad saved values: no lint, put in range ──
  const odd = await withElements(ctx, [{ tagName: 'nx-snowflake', id: 'odd', properties: { seed: 'frost-2026', style: 'bogus', detail: '99', spread: '-5', 'stroke-width': 'thick', color: '#287ca6', center: 'moon', rotation: 'x', x: '100', y: '100', width: '200', height: '200' }, children: [] }])
  const lint = (await ctx.lint(odd)).filter(l => /snowflake|odd/i.test(JSON.stringify(l))), DO = await drawn(odd), so = segsOf(DO.odd?.arms[0].d), to = tf(DO.odd?.transform)
  claim('bad saved values are put in range, not refused: levels 99 → 8, an unknown shape → Surprise me, an unknown centre → Hexagon, line width "thick" → 1.6, angle "x" → 0',
    [17, 33, 49].includes(so.length) && ptsOf(DO.odd?.centre).length === 6 && DO.odd?.width === '1.6' && to?.rot === 0 && mirrored(so) && inSector(so), { lines: so.length, width: DO.odd?.width, rot: to?.rot })
  claim('…and nothing says so: the plugin has no lint (and its type declares no property schema)', lint.length === 0, lint)

  // ── the editor: the palette's Random snowflake, New snowflake, undo, Edit… ──
  const p1 = await withElements(ctx, [])
  const ui = await p1.ev(`(async () => { const inst = window.__app.getLayer('drawing'), ed = inst.editor, layer = ed.getActiveLayerId();
    inst.insertTool('snowflake-maker:add', { x: 300, y: 300 }); ${sleep(300)} inst.insertTool('snowflake-maker:add', { x: 650, y: 300 }); ${sleep(500)}
    const all = ed.getDoc().layers.flatMap(l => l.elements), [a, b] = all, id = a.id;
    const arm = () => document.querySelector('[data-svg-ed-id="' + id + '"] .nx-snowflake-arm')?.getAttribute('d'), props = () => ({ ...ed.findElement(id).properties });
    const inserted = { n: all.length, seeds: [a.properties.seed, b.properties.seed], box: [a.properties.x, a.properties.y, a.properties.width, a.properties.height], style: a.properties.style };
    ed.setSelection(id, layer); for (let i = 0; i < 30 && !document.querySelector('.nx-snowflake-randomize'); i++) ${sleep(100)}
    const before = props(), d0 = arm(), doc0 = JSON.stringify(ed.getDoc());
    document.querySelector('.nx-snowflake-randomize').click(); ${sleep(400)}
    const after = props(), d1 = arm();
    window.__app.undo(); ${sleep(400)}
    const undone = JSON.stringify(ed.getDoc()) === doc0 && arm() === d0;
    ed.setSelection(id, layer); for (let i = 0; i < 30 && !document.querySelector('.inspector-edit-btn'); i++) ${sleep(100)}
    const open = async () => { document.querySelector('.inspector-edit-btn').click(); for (let i = 0; i < 30 && !document.querySelector('dialog.elem-dialog[open] .nx-snowflake-seed'); i++) ${sleep(100)} };
    const change = (k, v) => { const n = document.querySelector('dialog.elem-dialog .nx-snowflake-' + k); n.value = v; n.dispatchEvent(new Event('change', { bubbles: true })); };
    await open(); change('seed', 'card-crystal'); change('style', 'fern'); change('color', '#8844aa'); ${sleep(600)}
    const stage = document.querySelector('dialog.elem-dialog .elem-dialog-stage')?.shadowRoot, preview = !!stage?.querySelector('[stroke="#8844aa"]'), untouched = JSON.stringify(ed.getDoc()) === doc0;
    document.querySelector('dialog.elem-dialog .attrs-dialog-cancel').click(); ${sleep(400)}
    const cancelled = JSON.stringify(ed.getDoc()) === doc0 && !document.querySelector('dialog.elem-dialog[open]');
    ed.setSelection(id, layer); for (let i = 0; i < 30 && !document.querySelector('.inspector-edit-btn'); i++) ${sleep(100)}
    await open(); change('seed', 'card-crystal'); change('style', 'fern'); change('detail', '12'); ${sleep(400)}
    document.querySelector('dialog.elem-dialog .attrs-dialog-apply').click(); ${sleep(500)}
    const applied = props(); window.__app.undo(); ${sleep(400)}
    return { inserted, before, after, changed: d1 !== d0, undone, preview, untouched, cancelled, applied, undoneEdit: JSON.stringify(ed.getDoc()) === doc0 }; })()`)
  const [bx, by, bw, bh] = ui.inserted.box.map(Number)
  claim('the palette\'s Random snowflake inserts a square snowflake centred where it is put (280 × 280 at zoom 1, sized to the view), each insert with a fresh seed, Surprise me',
    ui.inserted.n === 2 && ui.inserted.seeds[0] !== ui.inserted.seeds[1] && bw === bh && Math.abs(bx + bw / 2 - 300) < 0.01 && Math.abs(by + bh / 2 - 300) < 0.01 && ui.inserted.style === 'random', ui.inserted)
  claim('New snowflake changes only the seed (and so the pattern): shape, colour, levels stay; one undo brings back the snowflake exactly',
    ui.changed && ui.after.seed !== ui.before.seed && ['style', 'color', 'detail', 'spread', 'center'].every(k => ui.after[k] === ui.before[k]) && ui.undone, { before: ui.before.seed, after: ui.after.seed, undone: ui.undone })
  claim('Edit…: the preview shows a new seed, shape and colour while the drawing stays untouched; Cancel keeps the original', ui.preview && ui.untouched && ui.cancelled, { preview: ui.preview, untouched: ui.untouched, cancelled: ui.cancelled })
  claim('…Apply saves the draft as one step (branch levels typed 12 are kept to 8), one undo reverts it all', ui.applied.seed === 'card-crystal' && ui.applied.style === 'fern' && ui.applied.detail === '8' && ui.undoneEdit, { seed: ui.applied.seed, style: ui.applied.style, detail: ui.applied.detail })
}

export async function reader(ctx, { tab }) {
  const got = await tab.ev(`(() => { const fl = [...document.querySelectorAll('g.nx-snowflake')]; return { flakes: fl.length, arms: document.querySelectorAll('.nx-snowflake-arm').length, labels: [...new Set(fl.map(g => g.getAttribute('aria-label')))] }; })()`)
  ctx.claim('exported reader: the eight snowflakes drawn (48 arms), each labelled for screen readers ("Sixfold snowflake")', got.flakes === 8 && got.arms === 48 && got.labels.join() === 'Sixfold snowflake', got)
}
