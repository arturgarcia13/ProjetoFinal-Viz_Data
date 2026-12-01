import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.woff2': 'font/woff2',
  '.svg': 'image/svg+xml',
};

const rootDir = process.env.E2E_ROOT ? path.resolve(process.env.E2E_ROOT) : null;
const cwd = process.cwd();

function resolveRequestPath(urlPath) {
  if (rootDir) return path.join(rootDir, urlPath);
  if (urlPath.startsWith('/dist/')) return path.join(cwd, urlPath);
  if (urlPath.startsWith('/data/') && !urlPath.startsWith('/data/raw/')) return path.join(cwd, urlPath);
  return path.join(cwd, 'public', urlPath);
}

const server = http.createServer((req, res) => {
  const cleanUrl = req.url.split('?')[0];
  const urlPath = cleanUrl === '/' ? '/index.html' : cleanUrl;
  const filePath = resolveRequestPath(urlPath);
  if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    res.writeHead(404);
    res.end('Not found');
    return;
  }
  res.writeHead(200, { 'Content-Type': mime[path.extname(filePath)] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const browser = await puppeteer.launch({ headless: true, args: ['--no-sandbox'] });
const page = await browser.newPage();
await page.setViewport({ width: 1280, height: 820 });

const errors = [];
page.on('pageerror', (e) => errors.push(`PAGEERROR: ${e.message}`));
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(`CONSOLE_ERROR: ${m.text()}`);
});

await page.goto(`http://127.0.0.1:${port}/?steps=full`, { waitUntil: 'networkidle0' });
await page.waitForSelector('#canvas-h1 svg');
await page.evaluate(() => document.fonts.ready);

// 0. Shell Nova Capa, Paleta Editorial, Plenário 100 Cadeiras & Modal de Metodologia
const shellCheck = await page.evaluate(() => {
  const bodyS = getComputedStyle(document.body);
  const h1S = getComputedStyle(document.querySelector('h1'));
  const h1SpanS = getComputedStyle(document.querySelector('h1 .hero-hl-30'));
  const skip = document.querySelector('a.skip-link');
  const topBar = document.querySelector('.top-editorial-bar').getBoundingClientRect();
  const navActLinks = [...document.querySelectorAll('.act-pills a')].map((a) => a.getAttribute('href'));
  const seatsCount = document.querySelectorAll('#hemicycle-seats circle.hemicycle-seat').length;
  const filledInit = document.querySelectorAll('#hemicycle-seats circle.hemicycle-seat.is-filled').length;
  const plenarioTabs = document.querySelectorAll('.plenario-tabs [role="tab"]').length;
  const stepDotsGroups = document.querySelectorAll('.step-dots').length;
  const stepTagsCount = document.querySelectorAll('.step-tag').length;
  const covRows = document.querySelectorAll('#coverage-tbody tr').length;
  const readouts = [...document.querySelectorAll('.readout-box strong')].map((el) => el.textContent.trim());
  const heroVals = ['plenario-pct-0', 'plenario-pct-1', 'plenario-pct-2'].map((id) => document.getElementById(id)?.textContent?.trim() || '');
  return {
    bodyBg: bodyS.backgroundColor,
    h1Color: h1S.color,
    h1SpanColor: h1SpanS.color,
    h1Font: h1S.fontFamily,
    heroBodyFont: getComputedStyle(document.querySelector('.hero-lead')).fontFamily,
    bodyFont: bodyS.fontFamily,
    skipHref: skip?.getAttribute('href'),
    skipIsFirst: document.body.firstElementChild === skip,
    topBarH: topBar.height,
    navActLinks,
    seatsCount,
    filledInit,
    plenarioTabs,
    scopeItems: document.querySelectorAll('.hero-scope-item').length,
    noRoadmap: document.querySelectorAll('.roadmap').length === 0,
    noSilhouettes: document.querySelectorAll('.hero-silhouettes-bg').length === 0,
    stepDotsGroups,
    stepTagsCount,
    chartCodePills: document.querySelectorAll('.chart-code-pill').length,
    covRows,
    readouts,
    heroVals,
    dataStatus: document.getElementById('data-status-label')?.textContent?.trim(),
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
  };
});

if (
  shellCheck.bodyBg !== 'rgb(251, 248, 241)'
  || shellCheck.h1Color !== 'rgb(251, 248, 241)'
  || shellCheck.h1SpanColor !== 'rgb(248, 223, 79)'
  || !shellCheck.h1Font.includes('Fraunces')
  || !shellCheck.heroBodyFont.includes('Inter')
  || !shellCheck.bodyFont.includes('Inter')
  || shellCheck.skipHref !== '#main-content'
  || !shellCheck.skipIsFirst
  || shellCheck.topBarH > 72
  || shellCheck.navActLinks.join(',') !== '#ato-01,#ato-02,#ato-03,#ato-04,#ato-05'
  || shellCheck.seatsCount !== 100
  || shellCheck.filledInit !== 34
  || shellCheck.plenarioTabs !== 3
  || shellCheck.scopeItems !== 3
  || !shellCheck.noRoadmap
  || !shellCheck.noSilhouettes
  || shellCheck.stepDotsGroups !== 9
  || shellCheck.stepTagsCount !== 0
  || shellCheck.chartCodePills !== 0
  || shellCheck.covRows !== 3
  || shellCheck.readouts.some((v) => !v.endsWith('%'))
  || shellCheck.heroVals.some((v) => !v.endsWith('%'))
  || shellCheck.dataStatus !== 'Fonte: TSE'
  || shellCheck.overflowX
) {
  throw new Error(`Shell/UX check falhou: ${JSON.stringify(shellCheck)}`);
}

// 0b. Interatividade do Plenário (3 etapas + pausa manual + badge de queda) e Modal de Metodologia
await page.click('#plenario-tab-2');
const plenarioStage2 = await page.evaluate(() => ({
  kpi: document.getElementById('hemicycle-kpi-val')?.textContent?.trim(),
  filled: document.querySelectorAll('#hemicycle-seats circle.hemicycle-seat.is-filled').length,
  dropVisible: document.getElementById('plenario-drop-badge')?.classList.contains('is-visible'),
  dropText: document.getElementById('plenario-drop-badge')?.textContent?.trim(),
  playing: document.getElementById('plenario-play-btn')?.getAttribute('aria-pressed'),
}));
if (
  plenarioStage2.kpi !== '17,9%'
  || plenarioStage2.filled !== 18
  || !plenarioStage2.dropVisible
  || !plenarioStage2.dropText?.includes('16,3')
  || plenarioStage2.playing !== 'false'
) {
  throw new Error(`Plenário etapa 3 inválida: ${JSON.stringify(plenarioStage2)}`);
}
await page.click('#plenario-play-btn');
const resumedPlaying = await page.$eval('#plenario-play-btn', (el) => el.getAttribute('aria-pressed'));
if (resumedPlaying !== 'true') throw new Error('Botão Play deveria retomar ciclo automático');
await page.click('#plenario-tab-0');

const hemicycleCollisionCount = await page.evaluate(() => {
  const svg = document.getElementById('hemicycle-svg').getBoundingClientRect();
  const seats = [...document.querySelectorAll('#hemicycle-seats circle')].map((c) => ({
    cx: Number(c.getAttribute('cx')),
    cy: Number(c.getAttribute('cy')),
    r: c.getBoundingClientRect(),
  }));
  const texts = [...document.querySelectorAll('#hemicycle-svg text')].map((t) => t.getBoundingClientRect());
  let hits = 0;
  for (const t of texts) {
    if (t.left < svg.left - 1 || t.right > svg.right + 1 || t.top < svg.top - 1 || t.bottom > svg.bottom + 1) hits += 1;
    for (const s of seats) {
      if (t.left < s.r.right && t.right > s.r.left && t.top < s.r.bottom && t.bottom > s.r.top) {
        hits += 1;
        break;
      }
    }
  }
  const line = document.querySelector('#hemicycle-threshold line');
  const lx1 = Number(line.getAttribute('x1'));
  const ly1 = Number(line.getAttribute('y1'));
  const lx2 = Number(line.getAttribute('x2'));
  const ly2 = Number(line.getAttribute('y2'));
  const lLen = Math.hypot(lx2 - lx1, ly2 - ly1);
  for (const s of seats) {
    const tProj = ((s.cx - lx1) * (lx2 - lx1) + (s.cy - ly1) * (ly2 - ly1)) / (lLen * lLen);
    const px = lx1 + Math.max(0, Math.min(1, tProj)) * (lx2 - lx1);
    const py = ly1 + Math.max(0, Math.min(1, tProj)) * (ly2 - ly1);
    if (Math.hypot(s.cx - px, s.cy - py) < 7.0) hits += 1;
  }
  const pill = document.querySelector('#hemicycle-threshold rect');
  const pillCenterX = Number(pill.getAttribute('x')) + Number(pill.getAttribute('width')) / 2;
  const pillBottomY = Number(pill.getAttribute('y')) + Number(pill.getAttribute('height'));
  if (Math.abs(pillCenterX - lx2) > 1 || Math.abs(pillBottomY - ly2) > 1) hits += 1;
  return hits;
});
if (hemicycleCollisionCount !== 0) throw new Error(`Hemiciclo com ${hemicycleCollisionCount} colisões/clippings de texto`);

await page.click('#btn-fonte-tse');
const modalOpened1 = await page.$eval('#methodology-modal', (el) => el.open);
if (!modalOpened1) throw new Error('Botão Fonte: TSE deveria abrir o modal de metodologia');
await page.keyboard.press('Escape');
const modalClosedEsc = await page.$eval('#methodology-modal', (el) => !el.open);
if (!modalClosedEsc) throw new Error('Escape deveria fechar o modal de metodologia');

// Helper de hover unificado
async function assertUnifiedHover(targetSelector, containerSelector, wrapIndex = 0) {
  const forbiddenCount = await page.$$eval(
    `${containerSelector} svg title, ${containerSelector} svg g[aria-label="tip"]`,
    (els) => els.length,
  );
  if (forbiddenCount !== 0) {
    throw new Error(`Encontrados ${forbiddenCount} tooltips nativos em ${containerSelector}`);
  }
  await page.$eval(targetSelector, (el) => el.scrollIntoView({ behavior: 'instant', block: 'center' }));
  await page.hover(targetSelector);
  const tipInfo = await page.evaluate((cSel, idx) => {
    const wraps = document.querySelectorAll(`${cSel} .chart-wrap`);
    const wrap = wraps[idx];
    const tip = wrap?.querySelector('.chart-tooltip');
    if (!wrap || !tip) return { ok: false, reason: 'Tooltip/wrap ausente' };
    const wr = wrap.getBoundingClientRect();
    const tr = tip.getBoundingClientRect();
    const hasHead = Boolean(tip.querySelector('.chart-tip-head'));
    const hasTable = Boolean(tip.querySelector('.chart-tip-table'));
    return {
      ok: !tip.hidden && hasHead && hasTable && tip.textContent.trim().length > 0,
      insideX: tr.left >= wr.left - 4 && tr.right <= wr.right + 4,
      insideY: tr.top >= wr.top - 4 && tr.bottom <= wr.bottom + 4,
    };
  }, containerSelector, wrapIndex);
  if (!tipInfo.ok || !tipInfo.insideX || !tipInfo.insideY) {
    throw new Error(`Hover padronizado falhou em ${targetSelector}: ${JSON.stringify(tipInfo)}`);
  }
}

async function checkSvgGeometry(svgSelector, { textSelector = 'text', checkBounds = true } = {}) {
  return page.evaluate((sSel, tSel, doBounds) => {
    const svgs = [...document.querySelectorAll(sSel)];
    if (svgs.length === 0) return { missing: true, overlaps: [], clipped: [] };
    const overlaps = [];
    const clipped = [];
    for (const svg of svgs) {
      const sr = svg.getBoundingClientRect();
      const labels = [...svg.querySelectorAll(tSel)].map((el) => {
        const b = el.getBoundingClientRect();
        return { t: el.textContent.trim(), l: b.left, r: b.right, top: b.top, bot: b.bottom };
      }).filter((b) => b.t.length > 0 && b.r > b.l);
      for (let i = 0; i < labels.length; i += 1) {
        const a = labels[i];
        if (doBounds && (a.l < sr.left - 4 || a.r > sr.right + 4 || a.top < sr.top - 4 || a.bot > sr.bottom + 4)) {
          clipped.push(a.t);
        }
        for (let j = i + 1; j < labels.length; j += 1) {
          const b = labels[j];
          if (a.l < b.r && a.r > b.l && a.top < b.bot && a.bot > b.top) {
            overlaps.push([a.t, b.t]);
          }
        }
      }
    }
    return { missing: false, overlaps, clipped };
  }, svgSelector, textSelector, checkBounds);
}

// 1. Verifica todos os gráficos renderizados (9 blocos: H1, H2, H2Diff, H3, H4, H5, Limiar, H6, Ato 5; H7 e H8 removidos)
if (await page.$('#sec-h7') || await page.$('#sec-h8')) {
  throw new Error('H7 e H8 deveriam ter sido removidos do DOM');
}
for (const cid of ['#canvas-h1', '#canvas-h2', '#canvas-h2-diff', '#canvas-h3', '#canvas-h4', '#canvas-h5', '#canvas-limiar', '#canvas-h6', '#canvas-h9-map']) {
  const hasSvg = await page.$(`${cid} svg`);
  if (!hasSvg) throw new Error(`SVG ausente em ${cid}`);
}

// 2. H1: Inicia em Todas Registradas, sem legenda "Zona crítica", zero textos internos, 2022 em azul (#0284C7), alternância para Aptas + filtro coordenado
const h1Dots = await page.$$('#sec-h1 .step-dot');
await h1Dots[1].click(); // Passo 2: apenas 2022
const h1Step2Check = await page.evaluate(() => ({
  bar22Fill: document.querySelector('#canvas-h1 .h1-col[data-bin="30-33"] .bar-2022')?.getAttribute('fill'),
  legendHidden: document.getElementById('legend-h1')?.classList.contains('is-hidden'),
}));
if (h1Step2Check.bar22Fill?.toUpperCase() !== '#0284C7' || !h1Step2Check.legendHidden) {
  throw new Error(`H1 Passo 2 inválido (esperado #0284C7 e legenda oculta): ${JSON.stringify(h1Step2Check)}`);
}
await h1Dots[3].click(); // Restaura Passo 4
const h1InitialMode = await page.$eval('#controls-h1 button.active', (el) => el.dataset.h1Mode);
if (h1InitialMode !== 'reg') throw new Error(`H1 deveria iniciar em 'reg', obteve ${h1InitialMode}`);
const h1DirectNotes = await page.$$eval('#canvas-h1 svg .direct-annotation', (els) => els.length);
if (h1DirectNotes !== 0) throw new Error(`H1 não deveria ter textos internos (.direct-annotation), obteve ${h1DirectNotes}`);
const h1LegendCheck = await page.evaluate(() => ({
  hidden: document.getElementById('legend-h1')?.classList.contains('is-hidden'),
  items: [...document.querySelectorAll('#legend-h1 .legend-item')].map((el) => el.textContent.trim()),
}));
if (h1LegendCheck.hidden || h1LegendCheck.items.join(',') !== '2022,2026') {
  throw new Error(`Legenda de H1 deveria conter apenas 2022 e 2026: ${JSON.stringify(h1LegendCheck)}`);
}
await assertUnifiedHover('#canvas-h1 .h1-col[data-bin="30-33"] .h1-col-hit', '#canvas-h1', 0);
const h1SvgBefore = await page.evaluate(() => {
  window.__h1SvgRef = document.querySelector('#canvas-h1 svg.h1-vertical-svg');
  return Boolean(window.__h1SvgRef);
});
await page.click('#controls-h1 button[data-h1-mode="apto"]');
const h1SvgPreserved = await page.evaluate(() => window.__h1SvgRef === document.querySelector('#canvas-h1 svg.h1-vertical-svg'));
if (!h1SvgBefore || !h1SvgPreserved) throw new Error('H1 deveria preservar o mesmo <svg> ao transitar Registradas -> Aptas');
await page.click('#controls-h1 button[data-h1-mode="reg"]');
// Mover para o Passo 3 e voltar ao Passo 4 deve retornar automaticamente para "Aptas"
await h1Dots[2].click();
await h1Dots[3].click();
await page.waitForFunction(() => document.querySelector('#controls-h1 button.active')?.dataset.h1Mode === 'apto', { timeout: 2000 });
await page.click('#controls-h1 button[data-h1-mode="reg"]');
await page.click('#canvas-h1 .h1-col[data-bin="30-33"]');
await page.waitForFunction(() => !document.getElementById('active-filter-strip').hidden);
await page.$$('#sec-h6 .step-dot').then((dots) => dots[0].click()); // Passo 1 (2018) de H6 não deve zerar com h1BinFilter ativo
const h1FilterApplied = await page.evaluate(() => ({
  stripText: document.getElementById('active-filter-tags')?.textContent || '',
  eleitasReadout: document.getElementById('readout-eleitas')?.textContent || '',
  h3Title: document.getElementById('title-h3')?.textContent || '',
  h6HasSvg2018: Boolean(document.querySelector('#canvas-h6 svg.h6-series-svg')),
}));
if (!h1FilterApplied.stripText.includes('30–33%') || h1FilterApplied.eleitasReadout === '17,9%' || !h1FilterApplied.h6HasSvg2018) {
  throw new Error(`Filtro de faixa do H1 (30-33%) inválido: ${JSON.stringify(h1FilterApplied)}`);
}
await page.$$('#sec-h6 .step-dot').then((dots) => dots[3].click());
await page.click('#btn-recorte-chip');
await page.waitForFunction(() => document.getElementById('active-filter-strip').hidden);

// Regressão: selecionar faixa H1 (<24%) e depois UF sem chapas nessa faixa (RR) deve reconciliar a faixa no mesmo ciclo
await page.click('#canvas-h1 .h1-col[data-bin="lt24"]');
await page.waitForFunction(() => (document.getElementById('active-filter-tags')?.textContent || '').includes('<24%'));
await page.select('#filter-uf', 'RR');
const rrAfterLt24 = await page.evaluate(() => ({
  tagsText: document.getElementById('active-filter-tags')?.textContent || '',
  scopeSummary: document.getElementById('scope-summary')?.textContent || '',
}));
if (rrAfterLt24.tagsText.includes('<24%') || rrAfterLt24.scopeSummary.includes('0 candidaturas')) {
  throw new Error(`Reconciliação de faixa H1 falhou ao mudar UF para RR: ${JSON.stringify(rrAfterLt24)}`);
}
await page.click('#btn-recorte-chip');
await page.waitForFunction(() => document.getElementById('active-filter-strip').hidden);

// 3. H2 (4 passos): Composição (eixos nomeados, sem título duplicado) e Dumbbell (azul 2022, laranja 2026, linha neutra, "Mesma proporção", eixos nomeados)
const h2Comp4 = await page.evaluate(() => ({
  rows: document.querySelectorAll('#canvas-h2 .h2-row').length,
  y22: document.querySelectorAll('#canvas-h2 .h2b-yr-2022').length,
  y26: document.querySelectorAll('#canvas-h2 .h2b-yr-2026').length,
  y22TagFill: document.querySelector('#canvas-h2 .h2b-yr-2022 .h2b-year-tag')?.getAttribute('fill')?.toUpperCase(),
  y26TagFill: document.querySelector('#canvas-h2 .h2b-yr-2026 .h2b-year-tag')?.getAttribute('fill')?.toUpperCase(),
  legendItems: document.querySelectorAll('#legend-h2 .legend-item').length,
  barColors: [...new Set([...document.querySelectorAll('#canvas-h2 .h2b-src-bar rect')].map((el) => el.getAttribute('fill')?.toUpperCase()))],
  innerBarLabels: [...document.querySelectorAll('#canvas-h2 .h2b-src-bar text')].filter((el) => !el.classList.contains('h2b-year-tag')).length,
  svgText: document.querySelector('#canvas-h2 svg')?.textContent || '',
}));
if (
  h2Comp4.rows !== 0
  || h2Comp4.y22 !== 2
  || h2Comp4.y26 !== 2
  || h2Comp4.y22TagFill !== '#0284C7'
  || h2Comp4.y26TagFill !== '#FA532E'
  || h2Comp4.legendItems !== 2
  || h2Comp4.barColors.length !== 2
  || !h2Comp4.barColors.includes('#007D5B')
  || !h2Comp4.barColors.includes('#6366F1')
  || h2Comp4.innerBarLabels !== 0
  || !h2Comp4.svgText.includes('Gênero / Ano')
  || !h2Comp4.svgText.includes('Participação na receita total (%)')
) {
  throw new Error(`H2 Passo 4 inválido: ${JSON.stringify(h2Comp4)}`);
}
await assertUnifiedHover('#canvas-h2 .h2b-src-bar', '#canvas-h2', 0);

const h2Dots = await page.$$('#sec-h2 .step-dot');
await h2Dots[2].click(); // Passo 3: apenas 2022
const h2Comp3 = await page.evaluate(() => ({
  rows: document.querySelectorAll('#canvas-h2 .h2-row').length,
  y22: document.querySelectorAll('#canvas-h2 .h2b-yr-2022').length,
  y26: document.querySelectorAll('#canvas-h2 .h2b-yr-2026').length,
}));
if (h2Comp3.rows !== 0 || h2Comp3.y22 !== 2 || h2Comp3.y26 !== 0) {
  throw new Error(`H2 Passo 3 deveria exibir apenas composição 2022, obteve ${JSON.stringify(h2Comp3)}`);
}

await h2Dots[0].click(); // Passo 1: sem "Baseline 2022 (F÷M)" e com legenda 2022/2026
const h2Step1Ui = await page.evaluate(() => ({
  recorte: document.getElementById('recorte-h2-label')?.textContent?.trim() || '',
  legendItems: [...document.querySelectorAll('#legend-h2 .legend-item')].map((el) => el.textContent.trim()),
}));
if (h2Step1Ui.recorte.includes('Baseline 2022') || !h2Step1Ui.recorte.includes('Maiores Partidos') || h2Step1Ui.legendItems.join(',') !== '2022,2026') {
  throw new Error(`H2 Passo 1 inválido: ${JSON.stringify(h2Step1Ui)}`);
}

await h2Dots[1].click(); // Passo 2: Dumbbell
const h2RowsCount = await page.$$eval('#canvas-h2 .h2-row', (els) => els.length);
if (h2RowsCount < 8) throw new Error(`H2 deveria ter ≥8 partidos, obteve ${h2RowsCount}`);
const h2Extras = await page.evaluate(() => {
  const ql = document.querySelector('#canvas-h2 .h2-quadrant-left')?.getBoundingClientRect();
  const qr = document.querySelector('#canvas-h2 .h2-quadrant-right')?.getBoundingClientRect();
  const qLine = [...document.querySelectorAll('#canvas-h2 .h2-quadrants line')][0]?.getBoundingClientRect();
  return {
    annotations: document.querySelectorAll('#canvas-h2 svg .direct-annotation').length,
    dashed: document.querySelectorAll('#canvas-h2 svg [stroke-dasharray]').length,
    ticks: [...document.querySelectorAll('#canvas-h2 .h2-x-axis .tick text')].map((el) => el.textContent.trim()),
    dot22Colors: [...new Set([...document.querySelectorAll('#canvas-h2 .h2-dot-2022')].map((el) => el.getAttribute('fill')?.toUpperCase()))],
    dot26Colors: [...new Set([...document.querySelectorAll('#canvas-h2 .h2-dot-2026')].map((el) => el.getAttribute('fill')?.toUpperCase()))],
    lineColors: [...new Set([...document.querySelectorAll('#canvas-h2 .h2-connector-line')].map((el) => el.getAttribute('stroke')?.toUpperCase()))],
    valColorsOk: [...document.querySelectorAll('#canvas-h2 .h2-val-badge')].every((badge) => {
      const txt = badge.querySelector('.h2-val-label');
      const pill = badge.querySelector('.h2-val-pill');
      const num = Number((txt?.textContent || '').replace('×', '').replace(',', '.'));
      const txtFill = txt?.getAttribute('fill')?.toUpperCase();
      const pillFill = pill?.getAttribute('fill')?.toUpperCase();
      return Number.isFinite(num) && pill && (num >= 1
        ? (pillFill === '#007D5B' && txtFill === '#FFFFFF')
        : (pillFill === '#F1F5F9' && txtFill === '#4B636E'));
    }),
    quadLeft: document.querySelector('#canvas-h2 .h2-quadrant-left')?.textContent || '',
    quadRight: document.querySelector('#canvas-h2 .h2-quadrant-right')?.textContent || '',
    quadBoundsOk: Boolean(ql && qr && qLine && ql.right <= qLine.left + 1 && qr.left >= qLine.right - 1),
    svgText: document.querySelector('#canvas-h2 svg')?.textContent || '',
    hasGlobalRef: Boolean(document.querySelector('#canvas-h2 svg .h2-global-ref')),
    globalRefLabel: document.querySelector('#canvas-h2 svg .h2-global-ref text')?.textContent?.trim() || '',
    hasUniverseFooter: Boolean(document.querySelector('#canvas-h2 svg .h2-universe-footer')),
  };
});
if (
  h2Extras.annotations !== 0
  || h2Extras.dashed !== 0
  || !h2Extras.hasGlobalRef
  || !h2Extras.globalRefLabel.startsWith('Geral')
  || h2Extras.hasUniverseFooter
  || h2Extras.ticks.includes('0,0×')
  || h2Extras.dot22Colors.join(',') !== '#0284C7'
  || h2Extras.dot26Colors.join(',') !== '#FA532E'
  || h2Extras.lineColors.join(',') !== '#94A3B8'
  || !h2Extras.valColorsOk
  || !h2Extras.quadLeft.includes('Homens têm')
  || !h2Extras.quadLeft.includes('mediana maior')
  || !h2Extras.quadRight.includes('Mulheres têm')
  || !h2Extras.quadRight.includes('mediana maior')
  || !h2Extras.quadBoundsOk
  || !h2Extras.svgText.includes('Mesma proporção (1,0×)')
  || h2Extras.svgText.includes('Paridade')
  || !h2Extras.svgText.includes('Partido')
  || !h2Extras.svgText.includes('Razão da receita mediana')
) {
  throw new Error(`H2 Dumbbell inválido: ${JSON.stringify(h2Extras)}`);
}
await assertUnifiedHover('#canvas-h2 .h2-row', '#canvas-h2', 0);
const h2Geo = await checkSvgGeometry('#canvas-h2 svg', { checkBounds: true });
if (h2Geo.overlaps.length > 0 || h2Geo.clipped.length > 0) {
  throw new Error(`H2 textos sobrepostos ou cortados: ${JSON.stringify(h2Geo)}`);
}
await page.click('#canvas-h2 .h2-row[data-party="PT"]');
if ((await page.$eval('#filter-party', (el) => el.value)) !== 'PT') {
  throw new Error('Clique em PT em H2 não atualizou #filter-party');
}
await page.click('#canvas-h2 .h2-row[data-party="PT"]');
await h2Dots[3].click(); // Restaura Passo 4 para checagem mobile

// 3b. H2C: Razão Público vs Privado desagregada por partido (2022 e 2026) com aresta neutra e seletor de ano
const h2DiffCheck = await page.evaluate(() => ({
  stepsCount: document.querySelectorAll('#sec-h2-diff .step-card').length,
  cardTitle: document.querySelector('#sec-h2-diff .step-card h3')?.textContent?.trim() || '',
  rows: document.querySelectorAll('#canvas-h2-diff .h2-diff-row').length,
  connColors: [...new Set([...document.querySelectorAll('#canvas-h2-diff .h2-diff-connector')].map((el) => el.getAttribute('stroke')?.toUpperCase()))],
  svgText: document.querySelector('#canvas-h2-diff svg')?.textContent || '',
  recorte: document.getElementById('recorte-h2-diff-label')?.textContent?.trim() || '',
  title: document.getElementById('title-h2-diff')?.textContent?.trim() || '',
}));
if (
  h2DiffCheck.stepsCount !== 1
  || !h2DiffCheck.cardTitle.includes('O abismo entre a verba pública e o dinheiro privado nas chapas')
  || h2DiffCheck.rows !== 10
  || h2DiffCheck.connColors.join(',') !== '#94A3B8'
  || h2DiffCheck.svgText.toLowerCase().includes('distância:')
  || !h2DiffCheck.svgText.includes('Partido')
  || !h2DiffCheck.svgText.includes('Diferença')
  || !h2DiffCheck.svgText.includes('Mesma proporção (1,0×)')
  || !h2DiffCheck.svgText.includes('PSB')
  || !h2DiffCheck.svgText.includes('PL')
  || !h2DiffCheck.recorte.includes('2022')
  || !h2DiffCheck.recorte.includes('Maiores Partidos')
) {
  throw new Error(`H2Diff (Público vs Privado por partido - 2022) inválido: ${JSON.stringify(h2DiffCheck)}`);
}
await assertUnifiedHover('#canvas-h2-diff .h2-diff-row', '#canvas-h2-diff', 0);
const h2DiffGeo = await checkSvgGeometry('#canvas-h2-diff svg', { checkBounds: true });
if (h2DiffGeo.overlaps.length > 0 || h2DiffGeo.clipped.length > 0) {
  throw new Error(`H2Diff (2022) textos sobrepostos ou cortados: ${JSON.stringify(h2DiffGeo)}`);
}
await page.click('#controls-h2-diff-year [data-h2-diff-year="2026"]');
const h2Diff26Check = await page.evaluate(() => ({
  rows: document.querySelectorAll('#canvas-h2-diff .h2-diff-row').length,
  svgText: document.querySelector('#canvas-h2-diff svg')?.textContent || '',
  recorte: document.getElementById('recorte-h2-diff-label')?.textContent?.trim() || '',
}));
if (
  h2Diff26Check.rows !== 10
  || !h2Diff26Check.recorte.includes('2026')
  || !h2Diff26Check.svgText.includes('PT')
  || !h2Diff26Check.svgText.includes('PSDB')
) {
  throw new Error(`H2Diff (2026) inválido após troca de ano: ${JSON.stringify(h2Diff26Check)}`);
}
const h2DiffGeo26 = await checkSvgGeometry('#canvas-h2-diff svg', { checkBounds: true });
if (h2DiffGeo26.overlaps.length > 0 || h2DiffGeo26.clipped.length > 0) {
  throw new Error(`H2Diff (2026) textos sobrepostos ou cortados: ${JSON.stringify(h2DiffGeo26)}`);
}
await page.click('#controls-h2-diff-year [data-h2-diff-year="2022"]');
await page.click('#canvas-h2-diff .h2-diff-row[data-party="PL"]');
if ((await page.$eval('#filter-party', (el) => el.value)) !== 'PL') {
  throw new Error('Clique em PL em H2Diff não atualizou #filter-party');
}
await page.click('#canvas-h2-diff .h2-diff-row[data-party="PL"]');

// 4. H3: Escala 1:1 (15%–65%), selo Cota mínima (30%), quadrantes novos, máx. 5 piores rotulados + transição fluida Geral -> Federal
if (await page.$('#zoom-h3-group')) {
  throw new Error('H3 não deveria mais exibir controle de zoom');
}
const h3InitCheck = await page.evaluate(() => ({
  recorte: document.getElementById('recorte-h3-label')?.textContent?.trim(),
  annotations: document.querySelectorAll('#canvas-h3 svg .direct-annotation').length,
  worstLabels: document.querySelectorAll('#canvas-h3 svg g[aria-label="text"] text[data-worst5="1"]').length,
  allText: document.querySelector('#canvas-h3 svg')?.textContent || '',
  legendText: document.getElementById('legend-h3')?.textContent || '',
  hasY30Line: Boolean(document.querySelector('#canvas-h3 svg .h3-y30-line')),
  y30Label: document.querySelector('#canvas-h3 svg .h3-y30-label')?.textContent?.trim() || '',
  yBandCount: document.querySelectorAll('#canvas-h3 svg .h3-y-band').length,
  hasLockedBadge: Boolean(document.querySelector('#canvas-h3 svg .h3-locked-badge')),
  hasSvgRef: Boolean(window.__h3SvgRef = document.querySelector('#canvas-h3 svg.h3-scatter-svg')),
}));
if (
  !h3InitCheck.recorte?.includes('Deputado Federal')
  || h3InitCheck.annotations !== 0
  || h3InitCheck.worstLabels > 5
  || !h3InitCheck.hasY30Line
  || !h3InitCheck.y30Label.includes('Piso 30% (Y)')
  || h3InitCheck.yBandCount !== 0
  || h3InitCheck.hasLockedBadge
  || h3InitCheck.allText.includes('travados')
  || !h3InitCheck.allText.includes('Cota mínima (30%)')
  || !h3InitCheck.allText.includes('↑ Repasse proporcional (ou acima)')
  || !h3InitCheck.allText.includes('↓ Repasse menor que o peso na chapa')
  || !h3InitCheck.legendText.includes('Tamanho da bola')
) {
  throw new Error(`H3 configuração inválida: ${JSON.stringify(h3InitCheck)}`);
}
const h3Dots = await page.$$('#sec-h3 .step-dot');
await h3Dots[1].click(); // Passo 2 (Geral)
const h3Step2Check = await page.evaluate(() => ({
  recorte: document.getElementById('recorte-h3-label')?.textContent?.trim(),
  sameSvg: window.__h3SvgRef === document.querySelector('#canvas-h3 svg.h3-scatter-svg'),
}));
if (!h3Step2Check.recorte?.includes('Federal + Estadual') || !h3Step2Check.sameSvg) {
  throw new Error(`H3 transição Passo 3->2 falhou: ${JSON.stringify(h3Step2Check)}`);
}
await h3Dots[2].click(); // Volta ao Passo 3 (Federal)
await assertUnifiedHover('#canvas-h3 .party-bubble', '#canvas-h3', 0);
const h3Geo = await checkSvgGeometry('#canvas-h3 svg', { textSelector: 'g[aria-label="text"] text', checkBounds: true });
if (h3Geo.overlaps.length > 0 || h3Geo.clipped.length > 0) {
  throw new Error(`H3 rótulos colidiram ou saíram do SVG: ${JSON.stringify(h3Geo)}`);
}

// 5. H4 (Sankey 3 colunas: Origem -> Gênero -> Destinos) + H5 + H6 + Limiar
if (await page.$('#cohort-h4-group')) {
  throw new Error('H4 não deveria mais exibir seletor Todas vs Sem Top 10%');
}
const h4Check = await page.evaluate(() => ({
  nodes: document.querySelectorAll('#canvas-h4 .h4-node').length,
  links01: document.querySelectorAll('#canvas-h4 .h4-link-01').length,
  links12: document.querySelectorAll('#canvas-h4 .h4-link-12').length,
  hubs: document.querySelectorAll('#canvas-h4 .h4-hub').length,
  privFill: document.querySelector('#canvas-h4 .h4-node[data-node-id="priv"]')?.getAttribute('fill')?.toUpperCase(),
  fFill: document.querySelector('#canvas-h4 .h4-node[data-node-id="f"]')?.getAttribute('fill')?.toUpperCase(),
  mFill: document.querySelector('#canvas-h4 .h4-node[data-node-id="m"]')?.getAttribute('fill')?.toUpperCase(),
  sharedFill: document.querySelector('#canvas-h4 .h4-node[data-node-id="shared"]')?.getAttribute('fill')?.toUpperCase(),
  directFill: document.querySelector('#canvas-h4 .h4-node[data-node-id="direct"]')?.getAttribute('fill')?.toUpperCase(),
  svgText: document.querySelector('#canvas-h4 svg')?.textContent || '',
  hasSvgRef: Boolean(window.__h4SvgRef = document.querySelector('#canvas-h4 svg.h4-sankey-svg')),
}));
if (
  h4Check.nodes !== 8
  || h4Check.links01 !== 4
  || h4Check.links12 !== 8
  || h4Check.hubs !== 0
  || h4Check.privFill !== '#6366F1'
  || h4Check.fFill !== '#D946BE'
  || h4Check.mFill !== '#4B636E'
  || h4Check.sharedFill !== '#B45309'
  || h4Check.directFill !== '#0E8C93'
  || !h4Check.svgText.includes('2. Gênero')
  || h4Check.svgText.includes('1.000')
  || !h4Check.hasSvgRef
) {
  throw new Error(`H4 Sankey só gênero inválido: ${JSON.stringify(h4Check)}`);
}
const h4Dots = await page.$$('#sec-h4 .step-dot');
await h4Dots[0].click(); // Passo 0: Coluna 3 oculta no mesmo SVG e toggle de ano oculto
const h4Step0 = await page.evaluate(() => ({
  sameSvg: window.__h4SvgRef === document.querySelector('#canvas-h4 svg.h4-sankey-svg'),
  col3Hidden: document.querySelector('#canvas-h4 .h4-col3-links')?.getAttribute('aria-hidden') === 'true',
  col3Tabindex: document.querySelector('#canvas-h4 .h4-link-12')?.getAttribute('tabindex'),
  yearToggleHidden: document.getElementById('controls-h4')?.classList.contains('is-hidden'),
  hasVerdict: Boolean(document.getElementById('verdict-h4')),
}));
if (!h4Step0.sameSvg || !h4Step0.col3Hidden || h4Step0.col3Tabindex !== '-1' || !h4Step0.yearToggleHidden || h4Step0.hasVerdict) {
  throw new Error(`H4 Passo 1 (step 0) inválido: ${JSON.stringify(h4Step0)}`);
}
await h4Dots[1].click(); // Volta ao Passo 2 (step 1): toggle 2022/2026 visível
await page.click('[data-h4-year="2026"]');
const h4Year26 = await page.evaluate(() => ({
  toggleVisible: !document.getElementById('controls-h4')?.classList.contains('is-hidden'),
  title: document.getElementById('title-h4')?.textContent?.trim() || '',
  recorte: document.getElementById('recorte-h4-label')?.textContent?.trim() || '',
}));
if (!h4Year26.toggleVisible || !h4Year26.title.includes('2026') || !h4Year26.recorte.includes('2026')) {
  throw new Error(`H4 toggle 2026 no último card inválido: ${JSON.stringify(h4Year26)}`);
}
await page.click('[data-h4-year="2022"]');
await assertUnifiedHover('#canvas-h4 .h4-link-12[data-source="f"][data-target="direct"]', '#canvas-h4', 0);
await assertUnifiedHover('#canvas-h4 .h4-link-12[data-source="m"][data-target="direct"]', '#canvas-h4', 0);
await assertUnifiedHover('#canvas-h4 .h4-node[data-node-id="party"]', '#canvas-h4', 0);
const h4Geo = await checkSvgGeometry('#canvas-h4 svg', { checkBounds: true });
if (h4Geo.overlaps.length > 0 || h4Geo.clipped.length > 0) {
  throw new Error(`H4 textos sobrepostos ou cortados: ${JSON.stringify(h4Geo)}`);
}
if (await page.$('#view-h5-group')) {
  throw new Error('H5 não deveria mais exibir controle de Slopegraph');
}
const h5Check = await page.evaluate(() => ({
  annotations: document.querySelectorAll('#canvas-h5 svg .direct-annotation').length,
  legendItems: document.querySelectorAll('#sec-h5 .inline-legend .legend-item').length,
  stepCards: document.querySelectorAll('#sec-h5 .step-card').length,
  votosBars: document.querySelectorAll('#canvas-h5 .h5-bar-votos').length,
  refIsLast: document.querySelector('#canvas-h5 svg > g')?.lastElementChild?.classList.contains('h5-ref-overlay'),
  brasilColCount: document.querySelectorAll('#canvas-h5 .h5-ref-col').length,
  firstPartyLabel: document.querySelector('#canvas-h5 .h5-party-label')?.textContent?.trim() || '',
  hasHeaderLossPill: Boolean(document.querySelector('#sec-h5 .h5-loss-pill')),
  eleitasFill: document.querySelector('#canvas-h5 .h5-bar-eleitas')?.getAttribute('fill')?.toUpperCase(),
  titleText: document.getElementById('title-h5')?.textContent || '',
}));
if (
  h5Check.annotations !== 0
  || h5Check.legendItems !== 2
  || h5Check.stepCards !== 2
  || h5Check.votosBars !== 0
  || !h5Check.refIsLast
  || h5Check.brasilColCount !== 1
  || h5Check.firstPartyLabel !== 'BRASIL'
  || h5Check.hasHeaderLossPill
  || h5Check.eleitasFill !== '#D946BE'
  || !h5Check.titleText.includes('elegeu 30%')
) {
  throw new Error(`H5 inválido (2 etapas Candidatas/Eleitas, 2 passos, coluna BRASIL fixa, referência sobre colunas, Eleitas rosa #D946BE, legenda e título): ${JSON.stringify(h5Check)}`);
}
await assertUnifiedHover('#canvas-h5 .h5-party-row', '#canvas-h5', 0);
await page.click('[data-h5-year="2026"]');
const h5Year26 = await page.evaluate(() => ({
  recorte: document.getElementById('recorte-h5-label')?.textContent?.trim() || '',
  title: document.getElementById('title-h5')?.textContent?.trim() || '',
  s2Year: document.getElementById('h5-s2-year')?.textContent?.trim() || '',
  barsCount: document.querySelectorAll('#canvas-h5 .h5-party-row').length,
}));
if (!h5Year26.recorte.includes('2026') || !h5Year26.title.includes('2026') || h5Year26.s2Year !== '2026' || h5Year26.barsCount < 5) {
  throw new Error(`H5 toggle 2026 inválido: ${JSON.stringify(h5Year26)}`);
}
await page.click('[data-h5-year="2022"]');

// H6 (Gráfico 7): sem "Sinal A/B/C", APTO explícito, 4 passos 2018(F)->2022(F)->2026(F)->2026(F+M) no mesmo SVG
const h6Init = await page.evaluate(() => ({
  groups: document.querySelectorAll('#canvas-h6 .h6-signal-group').length,
  hasTwoPlus: Boolean(document.querySelector('#canvas-h6 .h6-signal-group[data-signal="twoPlus"]')),
  svgText: document.querySelector('#canvas-h6 svg')?.textContent || '',
  secText: document.getElementById('sec-h6')?.textContent || '',
  menOp: Number(document.querySelector('#canvas-h6 .h6-dot-M')?.getAttribute('opacity') || 0),
  annotations: document.querySelectorAll('#canvas-h6 svg .direct-annotation').length,
  hasSvgRef: Boolean(window.__h6SvgRef = document.querySelector('#canvas-h6 svg.h6-series-svg')),
}));
if (
  h6Init.groups !== 3
  || h6Init.hasTwoPlus
  || h6Init.secText.includes('Sinal A')
  || h6Init.secText.includes('Sinal B')
  || h6Init.secText.includes('Sinal C')
  || !h6Init.svgText.includes('Votação residual')
  || !h6Init.svgText.includes('Conta zerada')
  || !h6Init.svgText.includes('Lote padronizado')
  || h6Init.menOp !== 1
  || h6Init.annotations !== 0
) {
  throw new Error(`H6 Passo 4 inválido: ${JSON.stringify(h6Init)}`);
}
const h6Dots = await page.$$('#sec-h6 .step-dot');
for (const [stepIdx, yrStr] of [[0, '2018'], [1, '2022'], [2, '2026']]) {
  await h6Dots[stepIdx].click();
  const sCheck = await page.evaluate(() => ({
    menOp: Number(document.querySelector('#canvas-h6 .h6-dot-M')?.getAttribute('opacity') || 0),
    ghostCount: document.querySelectorAll('#canvas-h6 .h6-prev-ghost').length,
    dashedCount: document.querySelectorAll('#canvas-h6 svg [stroke-dasharray]').length,
    recorte: document.getElementById('recorte-h6-label')?.textContent || '',
    sameSvg: window.__h6SvgRef === document.querySelector('#canvas-h6 svg.h6-series-svg'),
  }));
  if (
    sCheck.menOp !== 0
    || !sCheck.recorte.includes(yrStr)
    || !sCheck.sameSvg
    || sCheck.ghostCount !== 0
    || sCheck.dashedCount !== 0
  ) {
    throw new Error(`H6 Passo ${stepIdx + 1} (${yrStr} somente mulheres) inválido: ${JSON.stringify(sCheck)}`);
  }
}
await h6Dots[3].click(); // Volta ao Passo 4 (2026 Mulheres + Homens)
await assertUnifiedHover('#canvas-h6 .h6-dot', '#canvas-h6', 0);
await page.click('[data-h6-year="2022"]');
await page.click('[data-h6-year="2026"]');

// Ato 2 contém sec-h2, sec-h2-diff, sec-h3, sec-h4; Ato 3 contém sec-h5, sec-limiar; Ato 4 contém sec-h6; sem pílulas numeradas
const actsOrderOk = await page.evaluate(() => {
  const ato2 = [...document.querySelectorAll('#ato-02 .scrolly-block')].map((el) => el.id).join(',');
  const ato3 = [...document.querySelectorAll('#ato-03 .scrolly-block')].map((el) => el.id).join(',');
  const ato4 = [...document.querySelectorAll('#ato-04 .scrolly-block')].map((el) => el.id).join(',');
  const pills = [...document.querySelectorAll('.scrolly-block .chart-code-pill')].map((el) => el.textContent.trim());
  return { ato2, ato3, ato4, pills };
});
if (
  actsOrderOk.ato2 !== 'sec-h2,sec-h2-diff,sec-h3,sec-h4'
  || actsOrderOk.ato3 !== 'sec-h5,sec-limiar'
  || actsOrderOk.ato4 !== 'sec-h6'
  || actsOrderOk.pills.length !== 0
) {
  throw new Error(`Ordem/numeração inválida: ${JSON.stringify(actsOrderOk)}`);
}

const limiarDots = await page.$$('#sec-limiar .step-dot');
await limiarDots[0].click(); // Passo 1: 4 frames visíveis, mas apenas Mediana e Proporcionalidade com dados carregados
const slopeStep1 = await page.evaluate(() => ({
  totalFrames: document.querySelectorAll('#canvas-limiar .limiar-panel').length,
  loadedPanels: [...document.querySelectorAll('#canvas-limiar .limiar-panel[data-loaded="true"]')].map((el) => el.getAttribute('data-panel-id')),
  lines: document.querySelectorAll('#canvas-limiar .limiar-slope-line').length,
  dots: document.querySelectorAll('#canvas-limiar .limiar-slope-dot').length,
}));
if (slopeStep1.totalFrames !== 4 || slopeStep1.loadedPanels.join(',') !== 'mediana,proporcionalidade' || slopeStep1.lines !== 2 || slopeStep1.dots !== 4) {
  throw new Error(`Gráfico 6 Passo 1 deveria mostrar os 4 cards com dados apenas nos 2 primeiros: ${JSON.stringify(slopeStep1)}`);
}

await limiarDots[1].click(); // Passo 2: carrega Distribuição
const slopeStep2 = await page.evaluate(() => ({
  totalFrames: document.querySelectorAll('#canvas-limiar .limiar-panel').length,
  loadedPanels: [...document.querySelectorAll('#canvas-limiar .limiar-panel[data-loaded="true"]')].map((el) => el.getAttribute('data-panel-id')),
  lines: document.querySelectorAll('#canvas-limiar .limiar-slope-line').length,
  dots: document.querySelectorAll('#canvas-limiar .limiar-slope-dot').length,
}));
if (slopeStep2.totalFrames !== 4 || slopeStep2.loadedPanels.join(',') !== 'mediana,proporcionalidade,distribuicao' || slopeStep2.lines !== 3 || slopeStep2.dots !== 6) {
  throw new Error(`Gráfico 6 Passo 2 deveria carregar Distribuição apenas aqui: ${JSON.stringify(slopeStep2)}`);
}

await limiarDots[2].click(); // Passo 3: carrega Eleitas (todos os 4)
const slopeCheck = await page.evaluate(() => ({
  panels: document.querySelectorAll('#canvas-limiar .limiar-panel[data-loaded="true"]').length,
  lines: document.querySelectorAll('#canvas-limiar .limiar-slope-line').length,
  dots: document.querySelectorAll('#canvas-limiar .limiar-slope-dot').length,
}));
if (slopeCheck.panels !== 4 || slopeCheck.lines !== 4 || slopeCheck.dots !== 8) {
  throw new Error(`Gráfico 6 (Slopegraph) inválido: ${JSON.stringify(slopeCheck)}`);
}
await assertUnifiedHover('#canvas-limiar .limiar-panel', '#canvas-limiar', 0);
const limiarCtrlCheck = await page.evaluate(() => ({
  hasUnitCtrl: Boolean(document.getElementById('controls-limiar-unit')),
  has2018Btn: Boolean(document.querySelector('[data-limiar-year="2018"]')),
  diagSlotsCount: document.querySelectorAll('.diag-slot, .diag-pill').length,
}));
if (limiarCtrlCheck.hasUnitCtrl || limiarCtrlCheck.has2018Btn || limiarCtrlCheck.diagSlotsCount !== 0) {
  throw new Error(`Controles de Limiar ou remoção global de selos Diagnóstico inválidos: ${JSON.stringify(limiarCtrlCheck)}`);
}
await limiarDots[1].click();
const limiarTitleStep2 = await page.$eval('#title-limiar', (el) => el.textContent.trim());
if (!limiarTitleStep2.includes('Chapas presas ao piso')) {
  throw new Error(`Concordância de gênero no Passo 2 do Limiar inválida: ${limiarTitleStep2}`);
}
await page.click('[data-limiar-year="2026"]');
await page.click('[data-limiar-year="2022"]');
await limiarDots[2].click();

// 6. Ato 5 ("Onde a Cota Vira Voto"): 27 UFs reais, 6 passos (Rankings + Etapa Crítica), Síntese & Comparador recolhidos por padrão, e transição para Etapa Crítica por UF e por Partido
const h9Check = await page.evaluate(() => ({
  ufPaths: document.querySelectorAll('#canvas-h9-map svg path.ato5-state-path').length,
  rankingRows: document.querySelectorAll('#ato5-compact-callouts .ato5-callout-pill').length,
  toggleVisible: !document.getElementById('ato5-ranking-toggle')?.hidden,
  rankingHead: document.getElementById('ato5-ranking-head')?.textContent?.trim() || '',
  rankingFirstUf: document.querySelector('#ato5-compact-callouts .ato5-callout-pill')?.getAttribute('data-uf') || '',
  stepsCount: document.querySelectorAll('#sec-h9 .step-card').length,
  navPills: document.querySelectorAll('#ato5-nav-pills, #sec-h9 .ato5-nav-pill').length,
  hasSynthesis: Boolean(document.querySelector('#sec-h9 .ato5-synthesis-box')),
  hasComparator: Boolean(document.querySelector('#sec-h9 .ato5-comparator')),
  synthOpen: Boolean(document.querySelector('#sec-h9 .ato5-collapse-synth')?.open),
  compOpen: Boolean(document.querySelector('#sec-h9 .ato5-collapse-comp')?.open),
  step1Top3Ufs: [...document.querySelectorAll('#sec-h9 .step-card[data-step="0"] .ato5-podium-card')].map((el) => el.getAttribute('data-podium-uf')),
  midStepCardRankCount: [1, 2, 3].reduce((acc, idx) => acc + document.querySelectorAll(`#sec-h9 .step-card[data-step="${idx}"] .ato5-podium-card`).length, 0),
  missingLblTransforms: [...document.querySelectorAll('#canvas-h9-map .ato5-label-layer g')]
    .filter((g) => !/^translate\(/.test(g.getAttribute('transform') || ''))
    .length,
}));
  if (
  h9Check.ufPaths !== 27
  || h9Check.rankingRows !== 10
  || !h9Check.toggleVisible
  || !h9Check.rankingHead.includes('Ranking · Top 10 de 27')
  || h9Check.rankingHead.toLowerCase().includes('discreto')
  || h9Check.stepsCount !== 6
  || h9Check.navPills !== 0
  || !h9Check.hasSynthesis
  || !h9Check.hasComparator
  || h9Check.synthOpen
  || h9Check.compOpen
  || h9Check.step1Top3Ufs.join(',') !== 'AP,DF,MA'
  || h9Check.midStepCardRankCount !== 0
  || h9Check.missingLblTransforms !== 0
) {
  throw new Error(`Ato 5 inválido: ${JSON.stringify(h9Check)}`);
}
const dfCalloutCheck = await page.evaluate(() => ({
  hasDfGroup: Boolean(document.querySelector('#canvas-h9-map .ato5-df-callout')),
  hasDfLine: Boolean(document.querySelector('#canvas-h9-map .ato5-df-arrow-line')),
  dfText: document.querySelector('#canvas-h9-map .ato5-df-callout .ato5-lbl-uf')?.textContent?.trim(),
}));
if (!dfCalloutCheck.hasDfGroup || !dfCalloutCheck.hasDfLine || dfCalloutCheck.dfText !== 'DF') {
  throw new Error(`Seta para DF ausente no mapa do Ato 5: ${JSON.stringify(dfCalloutCheck)}`);
}
const h9MapGeo = await checkSvgGeometry('#canvas-h9-map svg', { checkBounds: true });
if (h9MapGeo.overlaps.length > 0 || h9MapGeo.clipped.length > 0) {
  throw new Error(`Rótulos do mapa Ato 5 (incl. DF) sobrepostos ou cortados: ${JSON.stringify(h9MapGeo)}`);
}
await assertUnifiedHover('#canvas-h9-map svg path.ato5-state-path[data-uf="SP"]', '#canvas-h9-map', 0);
await page.hover('#sec-h9 .step-card[data-step="0"] .ato5-podium-card[data-podium-uf="AP"]');
const h9PodiumHover = await page.evaluate(() => {
  const ap = document.querySelector('#canvas-h9-map path.ato5-state-path[data-uf="AP"]');
  const rj = document.querySelector('#canvas-h9-map path.ato5-state-path[data-uf="RJ"]');
  return {
    apOp: getComputedStyle(ap).fillOpacity,
    apStroke: ap.getAttribute('stroke'),
    apStrokeW: ap.getAttribute('stroke-width'),
    rjOp: Number(getComputedStyle(rj).fillOpacity),
  };
});
if (h9PodiumHover.apOp !== '1' || h9PodiumHover.apStroke !== '#142620' || Number(h9PodiumHover.apStrokeW) < 2 || h9PodiumHover.rjOp >= 0.5) {
  throw new Error(`Hover em card Top 3 do Ato 5 não destacou estado no mapa: ${JSON.stringify(h9PodiumHover)}`);
}
await page.mouse.move(10, 10);
await page.click('#sec-h9 .ato5-collapse-comp summary');
await page.select('#ato5-comp-b', 'TO');
const compText = await page.$eval('.ato5-comp-table', (el) => el.textContent);
if (!compText.includes('TO')) throw new Error('Comparador do Ato 5 não atualizou para TO');
await page.click('#sec-h9 .ato5-collapse-comp summary'); // Fecha novamente para manter estado recolhido
await page.click('#ato5-compact-callouts .ato5-callout-pill[data-uf="DF"]');
await page.waitForFunction(() => !document.getElementById('btn-map-reset-uf').hidden);
await page.click('#btn-map-reset-uf');
await page.waitForFunction(() => document.getElementById('btn-map-reset-uf').hidden);
const h9Dots = await page.$$('#sec-h9 .step-dot');
await h9Dots[1].click();
const ato5Step2Collapsed = await page.evaluate(() => ({
  rows: document.querySelectorAll('#ato5-compact-callouts .ato5-callout-pill').length,
  firstUf: document.querySelector('#ato5-compact-callouts .ato5-callout-pill')?.getAttribute('data-uf') || '',
  mapSubLabels: [...document.querySelectorAll('#canvas-h9-map .ato5-lbl-sub')]
    .map((el) => el.textContent.trim())
    .filter(Boolean),
}));
if (
  ato5Step2Collapsed.rows !== 10
  || ato5Step2Collapsed.firstUf !== 'SE'
  || ato5Step2Collapsed.mapSubLabels.length < 2
  || ato5Step2Collapsed.mapSubLabels.some((lbl) => !/^#\d+$/.test(lbl))
) {
  throw new Error(`Ranking/rótulos do Ato 5 no Passo 2 inválidos: ${JSON.stringify(ato5Step2Collapsed)}`);
}
await page.click('#ato5-ranking-toggle');
const ato5Step2Expanded = await page.evaluate(() => ({
  head: document.getElementById('ato5-ranking-head')?.textContent?.trim() || '',
  rows: document.querySelectorAll('#ato5-compact-callouts .ato5-callout-pill').length,
  top3Count: document.querySelectorAll('#ato5-compact-callouts .ato5-callout-pill.is-top5').length,
  firstVal: document.querySelector('#ato5-compact-callouts .ato5-callout-val')?.textContent?.trim() || '',
}));
if (!ato5Step2Expanded.head.includes('Razão da Mediana') || ato5Step2Expanded.rows !== 27 || ato5Step2Expanded.top3Count !== 3 || !ato5Step2Expanded.firstVal.endsWith('×')) {
  throw new Error(`Expansão do ranking lateral do Ato 5 falhou: ${JSON.stringify(ato5Step2Expanded)}`);
}
await page.click('#ato5-ranking-toggle');
if ((await page.$$eval('#ato5-compact-callouts .ato5-callout-pill', (els) => els.length)) !== 10) {
  throw new Error('Recolher do ranking lateral do Ato 5 não voltou para Top 10');
}
await h9Dots[5].click();
const ato5CritCheck = await page.evaluate(() => {
  const critLegend = document.getElementById('ato5-crit-legend');
  const mapSvg = document.querySelector('#canvas-h9-map svg');
  const bar = critLegend?.querySelector('.ato5-crit-bar');
  const legRect = critLegend?.getBoundingClientRect();
  const mapRect = mapSvg?.getBoundingClientRect();
  const barRect = bar?.getBoundingClientRect();
  return {
    critBtnActive: document.querySelector('[data-ato5-view="critica"]')?.classList.contains('active'),
    panelVisible: !document.getElementById('ato5-crit-panel-group')?.classList.contains('is-hidden'),
    head: document.getElementById('ato5-ranking-head')?.textContent?.trim() || '',
    subLabelsCount: [...document.querySelectorAll('#canvas-h9-map .ato5-lbl-sub')].map((e) => e.textContent.trim()).filter(Boolean).length,
    topLegendHidden: Boolean(document.getElementById('ato5-legend-wrap')?.hidden),
    sideLegendVisible: Boolean(critLegend && !critLegend.hidden),
    sideLegendLeftOfMap: Boolean(legRect && mapRect && legRect.left <= mapRect.left + 20 && legRect.right <= mapRect.left + mapRect.width * 0.45),
    barIsVertical: Boolean(barRect && barRect.height > barRect.width * 3),
    sideLegendText: critLegend?.textContent?.replace(/\s+/g, ' ').trim() || '',
    critCountBadges: document.querySelectorAll('#ato5-compact-callouts .ato5-crit-count').length,
    stageDefsCount: document.querySelectorAll('#sec-h9 .ato5-stage-defs li').length,
  };
});
if (
  !ato5CritCheck.critBtnActive
  || !ato5CritCheck.panelVisible
  || !ato5CritCheck.head.includes('Etapa Crítica')
  || ato5CritCheck.subLabelsCount !== 0
  || !ato5CritCheck.topLegendHidden
  || !ato5CritCheck.sideLegendVisible
  || !ato5CritCheck.sideLegendLeftOfMap
  || !ato5CritCheck.barIsVertical
  || !ato5CritCheck.sideLegendText.includes('Vazamento')
  || !ato5CritCheck.sideLegendText.includes('3+')
  || !ato5CritCheck.sideLegendText.includes('Sem Vazamento')
  || ato5CritCheck.critCountBadges !== 10
  || ato5CritCheck.stageDefsCount !== 5
) {
  throw new Error(`Passo 6 (Etapa Crítica) do Ato 5 inválido: ${JSON.stringify(ato5CritCheck)}`);
}
await page.click('[data-ato5-crit-panel="party"]');
const ato5PartyCheck = await page.evaluate(() => ({
  head: document.getElementById('ato5-ranking-head')?.textContent?.trim() || '',
  partyRows: document.querySelectorAll('#ato5-compact-callouts .ato5-callout-pill[data-crit-party]').length,
}));
if (!ato5PartyCheck.head.includes('Partidos') || ato5PartyCheck.partyRows < 15) {
  throw new Error(`Painel de Partidos na Etapa Crítica inválido: ${JSON.stringify(ato5PartyCheck)}`);
}
await page.click('[data-ato5-crit-panel="uf"]');
await page.click('[data-ato5-view="rankings"]');
// Navegar para fora e voltar ao Passo 6 deve reativar automaticamente "Etapa Crítica"
await h9Dots[4].click();
await h9Dots[5].click();
const ato5AutoCrit = await page.$eval('[data-ato5-view="critica"]', (el) => el.classList.contains('active'));
if (!ato5AutoCrit) {
  throw new Error('Ato 5 Passo 6 não reativou automaticamente Etapa Crítica após clique manual em Rankings');
}
await page.click('[data-ato5-view="rankings"]');
await h9Dots[4].click();
await page.click('[data-ato5-year="2026"]');
await page.click('[data-ato5-cargo="6"]');
await page.click('[data-ato5-year="2022"]');
await page.click('[data-ato5-cargo="all"]');

// 7. Boca da Taça: filtros sincronizados (ano, cargo, UF, partido), faixa de destaque (Proposta 1), cards hardcoded e títulos dinâmicos
const baselineSnap = await page.evaluate(() => ({
  cand: document.getElementById('readout-cand')?.textContent || '',
  h1Card0: document.querySelector('#sec-h1 .step-card[data-step="1"] p')?.textContent || '',
  titleH1: document.getElementById('title-h1')?.textContent || '',
  titleH5: document.getElementById('title-h5')?.textContent || '',
  recap1: document.getElementById('recap-1')?.textContent || '',
  recap5: document.getElementById('recap-5')?.textContent || '',
}));
await page.select('#filter-year', '2026');
await page.waitForFunction((prev) => document.getElementById('readout-cand').textContent !== prev, {}, baselineSnap.cand);
const filter26Sync = await page.evaluate(() => ({
  stripHidden: document.getElementById('active-filter-strip')?.hidden,
  tagsText: document.getElementById('active-filter-tags')?.textContent || '',
  limiar: document.getElementById('recorte-limiar-label')?.textContent || '',
  h6: document.getElementById('recorte-h6-label')?.textContent || '',
  ato5: document.getElementById('ato5-context-tag')?.textContent || '',
  h1Card0: document.querySelector('#sec-h1 .step-card[data-step="1"] p')?.textContent || '',
  titleH5: document.getElementById('title-h5')?.textContent || '',
  recap1: document.getElementById('recap-1')?.textContent || '',
  recap5: document.getElementById('recap-5')?.textContent || '',
}));
if (
  filter26Sync.stripHidden
  || !filter26Sync.tagsText.includes('Ano: 2026')
  || !filter26Sync.limiar.includes('2026')
  || !filter26Sync.h6.includes('2026')
  || !filter26Sync.ato5.includes('2026')
  || filter26Sync.h1Card0 !== baselineSnap.h1Card0
  || filter26Sync.titleH5 === baselineSnap.titleH5
  || filter26Sync.recap1 === baselineSnap.recap1
  || filter26Sync.recap5 === baselineSnap.recap5
) {
  throw new Error(`Filtro de ano 2026 não sincronizou faixa/gráficos/cards hardcoded: ${JSON.stringify({ baselineSnap, filter26Sync })}`);
}
await page.select('#filter-cargo', '7');
await page.select('#filter-uf', 'CE');
const filterCargoUf = await page.evaluate(() => ({
  h3: document.getElementById('recorte-h3-label')?.textContent || '',
  tagsText: document.getElementById('active-filter-tags')?.textContent || '',
  ato5BtnHidden: document.getElementById('btn-map-reset-uf')?.hidden,
}));
if (
  !filterCargoUf.h3.includes('Estadual')
  || !filterCargoUf.h3.includes('Ceará')
  || !filterCargoUf.tagsText.includes('UF: Ceará (CE)')
  || filterCargoUf.ato5BtnHidden
) {
  throw new Error(`Filtros de cargo/UF não sincronizaram H3/faixa/Ato 5: ${JSON.stringify(filterCargoUf)}`);
}
await page.click('[data-clear-filter="uf"]');
const afterClearUf = await page.evaluate(() => ({
  ufVal: document.getElementById('filter-uf')?.value,
  tagsText: document.getElementById('active-filter-tags')?.textContent || '',
}));
if (afterClearUf.ufVal !== '' || !afterClearUf.tagsText.includes('Ano: 2026')) {
  throw new Error(`Remoção individual do chip UF falhou: ${JSON.stringify(afterClearUf)}`);
}
await page.select('#filter-uf', 'AP');
const compAp = await page.evaluate(() => ({
  a: document.getElementById('ato5-comp-a')?.value,
  b: document.getElementById('ato5-comp-b')?.value,
}));
if (!compAp.a || !compAp.b || compAp.a === compAp.b) {
  throw new Error(`Comparador do Ato 5 repetiu estado ao selecionar líder #1 (AP): ${JSON.stringify(compAp)}`);
}
await page.click('#btn-reset-filters');
await page.waitForFunction((prev) => document.getElementById('readout-cand').textContent === prev, {}, baselineSnap.cand);

// 8. Breakpoints 1440px, 768px e Mobile 390x844 sem overflow horizontal e sem clipping nos gráficos
for (const vp of [{ width: 1440, height: 900 }, { width: 768, height: 1024 }]) {
  await page.setViewport(vp);
  await new Promise((r) => setTimeout(r, 120));
  const vpOverflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  if (vpOverflow) throw new Error(`Overflow horizontal em ${vp.width}x${vp.height}`);
}
await page.setViewport({ width: 390, height: 844 });
await new Promise((r) => setTimeout(r, 250));
const mobileCheck = await page.evaluate(() => {
  const navClip = [...document.querySelectorAll('.top-bar-inner a, .top-bar-inner button')]
    .filter((el) => getComputedStyle(el).display !== 'none' && !el.hidden)
    .some((el) => el.getBoundingClientRect().right > window.innerWidth + 1);
  return {
    overflowX: document.documentElement.scrollWidth > window.innerWidth,
    navClip,
    h5Count: document.querySelectorAll('#canvas-h5 .h5-party-label').length,
  };
});
const mobIssues = {};
for (const sel of ['#canvas-h1 svg', '#canvas-h2 svg', '#canvas-h2-diff svg', '#canvas-h3 svg', '#canvas-h4 svg', '#canvas-limiar svg', '#canvas-h6 svg', '#canvas-h9-map svg']) {
  const g = await checkSvgGeometry(sel, {
    textSelector: sel.includes('h3') ? 'g[aria-label="text"] text' : 'text',
    checkBounds: true,
  });
  if (g.missing || g.clipped.length > 0) mobIssues[sel] = g;
}
await page.select('#filter-year', '2026');
const mobFilterStripVisible = await page.evaluate(() => {
  const strip = document.getElementById('active-filter-strip');
  return Boolean(strip && !strip.hidden && getComputedStyle(strip).display !== 'none' && document.documentElement.scrollWidth <= window.innerWidth);
});
await page.click('#btn-recorte-chip');
if (!mobFilterStripVisible || mobileCheck.overflowX || mobileCheck.navClip || mobileCheck.h5Count < 8 || Object.keys(mobIssues).length > 0) {
  throw new Error(`Falha layout mobile 390px: ${JSON.stringify({ mobFilterStripVisible, mobileCheck, mobIssues })}`);
}

console.log('E2E OK:', { shellCheck, h2RowsCount, h9Check, mobileCheck, errors });
await browser.close();
server.close();
if (errors.length > 0) process.exit(1);
