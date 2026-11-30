import * as d3 from 'd3';
import { SEMANTIC_PALETTE } from './palette.js';
import { animDelay, animDur, MOTION, shouldAnimate } from './motion.js';
import { bindTooltipEvents, buildTooltipCard, createChartTooltip, fmtPct } from './tooltip.js';

const SHORT = { REPUBLICANOS: 'REPUBL.', SOLIDARIEDADE: 'SOLID.', CIDADANIA: 'CIDAD.' };

/**
 * H5 — Funil de conversão por partido (Barras Agrupadas) com constância de objeto bidirecional (step <-> prevStep).
 */
export function renderH5Conversion(
  container,
  h5Data,
  { step = 2, prevStep = 2, width = 700, selectedParty = '', onSelectParty = null, onClearParty = null, brasilSummary = null } = {},
) {
  container.innerHTML = '';
  const partyItems = (h5Data?.byParty || []).map((p) => ({
    party: p.party,
    cand: p.pctCandF * 100,
    votos: p.pctVotosF * 100,
    eleitas: p.pctEleitasF * 100,
    isRef: false,
  }));

  if (partyItems.length === 0) {
    container.innerHTML = '<p class="chart-empty">Sem partidos com cadeiras eleitas suficientes neste recorte.</p>';
    return;
  }

  const refSource = brasilSummary || h5Data;
  const parties = refSource
    ? [
        {
          party: 'BRASIL',
          cand: (refSource.pctCandF || 0) * 100,
          votos: (refSource.pctVotosF || 0) * 100,
          eleitas: (refSource.pctEleitasF || 0) * 100,
          isRef: true,
        },
        ...partyItems,
      ]
    : partyItems;

  const stages = [
    { key: 'cand', label: '1. Candidatas', color: SEMANTIC_PALETTE.funnelStart, min: 0 },
    { key: 'votos', label: '2. Votos nominais', color: SEMANTIC_PALETTE.votesStage, min: 1 },
    { key: 'eleitas', label: '3. Eleitas', color: SEMANTIC_PALETTE.female, min: 2 },
  ];

  const isCompact = width < 460;
  const margin = { top: 34, right: 14, bottom: isCompact ? 64 : 44, left: 42 };
  const W = width - margin.left - margin.right;
  const H = isCompact ? 280 : 330;
  const yMax = Math.max(44, Math.ceil((d3.max(parties, (p) => Math.max(p.cand, p.votos, p.eleitas)) + 4) / 10) * 10);

  const tipCtrl = createChartTooltip(container);
  const svg = d3.select(tipCtrl.wrap).append('svg')
    .attr('class', 'h5-conversion-svg')
    .attr('viewBox', `0 0 ${width} ${H + margin.top + margin.bottom}`)
    .attr('width', width).attr('height', H + margin.top + margin.bottom)
    .attr('role', 'img')
    .attr('aria-label', 'Conversão de candidaturas em votos e cadeiras por partido, ordenado pela taxa de eleitas')
    .style('font-family', 'Inter, system-ui, sans-serif');
  if (onClearParty) svg.on('click', (evt) => { if (selectedParty && !evt.target.closest('.h5-party-row')) onClearParty(); });
  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const x0 = d3.scaleBand().domain(parties.map((p) => p.party)).range([0, W]).paddingInner(0.28).paddingOuter(0.08);
  const x1 = d3.scaleBand().domain(stages.map((s) => s.key)).range([0, x0.bandwidth()]).padding(0.1);
  const y = d3.scaleLinear().domain([0, yMax]).range([H, 0]);

  g.append('g')
    .call(d3.axisLeft(y).ticks(5).tickSize(-W).tickFormat((d) => `${d}%`))
    .call((a) => a.select('.domain').remove())
    .call((a) => a.selectAll('.tick line').attr('stroke', SEMANTIC_PALETTE.grid))
    .call((a) => a.selectAll('.tick text').attr('fill', SEMANTIC_PALETTE.muted).attr('font-size', 11));

  const y30 = y(30);
  g.append('line').attr('x1', 0).attr('x2', W).attr('y1', H).attr('y2', H).attr('stroke', '#CBD5E1');

  const animate = shouldAnimate();
  const dur = animDur(520);

  parties.forEach((p, pIdx) => {
    const gx = x0(p.party);
    const dimmed = !p.isRef && selectedParty && selectedParty !== p.party;
    const delay = animDelay(pIdx * 22);
    const row = g.append('g')
      .attr('class', p.isRef ? 'h5-party-row h5-ref-col' : 'h5-party-row')
      .attr('data-party', p.isRef ? '' : p.party)
      .attr('transform', `translate(${gx},0)`)
      .style('cursor', !p.isRef && onSelectParty ? 'pointer' : 'default')
      .style('opacity', dimmed ? 0.3 : 1);

    if (p.isRef) {
      row.append('rect')
        .attr('x', -4)
        .attr('y', 0)
        .attr('width', x0.bandwidth() + 8)
        .attr('height', H)
        .attr('rx', 4)
        .attr('fill', SEMANTIC_PALETTE.surfaceAlt)
        .attr('stroke', '#CBD5E1')
        .attr('stroke-dasharray', '3,2');
    }

    row.append('rect').attr('x', -6).attr('y', 0).attr('width', x0.bandwidth() + 12).attr('height', H + margin.bottom - 6).attr('fill', 'transparent');

    const label = p.isRef ? 'BRASIL' : (SHORT[p.party] && x0.bandwidth() < 62 ? SHORT[p.party] : p.party);
    const lx = x0.bandwidth() / 2;
    row.append('text').attr('class', 'h5-party-label')
      .attr('x', lx).attr('y', isCompact ? H + 10 : H + 16).attr('text-anchor', isCompact ? 'end' : 'middle')
      .attr('transform', isCompact ? `rotate(-90 ${lx} ${H + 10})` : null)
      .attr('dy', isCompact ? '0.35em' : null)
      .attr('font-size', isCompact ? 9.5 : 10.5).attr('font-weight', 700)
      .attr('fill', p.isRef ? SEMANTIC_PALETTE.muted : (selectedParty === p.party ? SEMANTIC_PALETTE.female : SEMANTIC_PALETTE.ink)).text(label);

    stages.forEach((s) => {
      const wasShown = prevStep >= s.min;
      const isShown = step >= s.min;
      if (!wasShown && !isShown) return;
      const targetY = y(p[s.key]);
      const targetH = H - targetY;
      const bar = row.append('rect').attr('class', `h5-bar h5-bar-${s.key}`)
        .attr('x', x1(s.key)).attr('width', x1.bandwidth()).attr('rx', 2).attr('fill', s.color)
        .attr('y', animate ? (wasShown ? targetY : H) : (isShown ? targetY : H))
        .attr('height', animate ? (wasShown ? targetH : 0) : (isShown ? targetH : 0));
      if (animate && wasShown !== isShown) {
        bar.transition().duration(dur).delay(delay).ease(MOTION.easeOut)
          .attr('y', isShown ? targetY : H)
          .attr('height', isShown ? targetH : 0);
      }
    });

    const node = row.node();
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `${p.party}: candidatas ${fmtPct(p.cand)}, votos ${fmtPct(p.votos)}, eleitas ${fmtPct(p.eleitas)}`);
    bindTooltipEvents(node, tipCtrl, () => buildTooltipCard({
      title: p.isRef ? 'BRASIL (Referência Nacional)' : p.party,
      rows: [
        { label: '1. Candidatas', value: fmtPct(p.cand) },
        { label: '2. Votos nominais', value: fmtPct(p.votos) },
        { label: '3. Eleitas', value: fmtPct(p.eleitas), focus: true },
      ],
      hint: p.isRef ? 'Média nacional do ano e cargo selecionados' : 'Clique para destacar o partido nos demais gráficos',
    }), { focusable: true });
    if (!p.isRef && onSelectParty) {
      row.on('click', (evt) => { evt.stopPropagation(); onSelectParty(p.party); });
      row.on('keydown', (evt) => { if (evt.key === 'Enter' || evt.key === ' ') { evt.preventDefault(); onSelectParty(p.party); } });
    }
  });

  // Linha de referência e rótulo renderizados em camada superior para nunca serem cobertos pelas colunas
  const refOverlay = g.append('g').attr('class', 'h5-ref-overlay').style('pointer-events', 'none');
  refOverlay.append('line')
    .attr('x1', 0).attr('x2', W).attr('y1', y30).attr('y2', y30)
    .attr('stroke', SEMANTIC_PALETTE.highlightInk).attr('stroke-width', 2).attr('stroke-dasharray', '5,4');
  const refPillW = 94;
  const refPillH = 18;
  refOverlay.append('rect')
    .attr('x', W - refPillW - 2)
    .attr('y', y30 - refPillH - 3)
    .attr('width', refPillW)
    .attr('height', refPillH)
    .attr('rx', 9)
    .attr('fill', 'rgba(255, 248, 219, 0.96)')
    .attr('stroke', SEMANTIC_PALETTE.highlightInk)
    .attr('stroke-width', 1);
  refOverlay.append('text')
    .attr('x', W - 2 - refPillW / 2)
    .attr('y', y30 - 8)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.highlightText)
    .attr('font-size', 10.5)
    .attr('font-weight', 700)
    .text('Meta legal: 30%');
}
