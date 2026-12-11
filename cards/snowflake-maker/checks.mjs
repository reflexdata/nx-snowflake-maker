// The snowflake-maker card's own claims, run by `rx card verify` after the shared ones (installs, lints clean, a save, the renders,
// rx check, the exported reader). Scaffolded by `rx card new plus/snowflake-maker` from what the plugin registered when it loaded;
// add the plugin's own behaviour where it says TODO (ctx: claim, page, load, fresh, service, exportSvg, pdfText, texts, snapshot).

export default async function (ctx) {
  const { claim, page } = ctx
  // ── its shapes, drawn ──
  const drawn = await page.ev(`(() => ["snowflake-maker-1"].map(id => { const n = document.querySelector('[data-svg-ed-id="' + id + '"]'); if (!n) return [id, 0, 0]; const b = n.getBBox ? n.getBBox() : n.getBoundingClientRect(); return [id, Math.round(b.width), n.querySelectorAll('*').length] }))()`)
  claim('each shape inserted from the palette draws something (a box, marks inside it)', drawn.every(([, w, n]) => w > 0 && n > 0), drawn)
  // (the nx-snowflake type describes no properties — lint and agents cannot check a page's values: worth a schema)
  // ── delivery ──
  const svg = await ctx.exportSvg(page)
  claim('exported SVG: a drawing comes out', /<svg[\s>]/.test(svg) && svg.length > 200, { length: svg.length })

  // TODO: the plugin's own behaviour — what it computes, what it refuses (said where), what a save keeps,
  // what text a reader can find (ctx.pdfText(page) → the PDF's text, or null without pdftotext).
}

export async function reader(ctx, { tab }) {
  const got = await tab.ev(`(() => ({ svg: document.querySelectorAll('svg').length, layers: (window.__app.getDoc().layers || []).length }))()`)
  ctx.claim('exported reader: the page drawn', got.svg > 0 && got.layers === 1, got)
}
