import * as d3 from 'd3';
import { SEMANTIC_PALETTE } from './palette.js';
import { animDelay, animDur, MOTION, shouldAnimate } from './motion.js';
import { bindTooltipEvents, buildTooltipCard, createChartTooltip, fmtCompactBrl, fmtPct, fmtRatio } from './tooltip.js';

const SHORT = { REPUBLICANOS: 'REPUBL.', SOLIDARIEDADE: 'SOLID.', CIDADANIA: 'CIDAD.' };

// Cores semânticas centralizadas: 2022 azul, 2026 laranja, conector neutro único
const H2_COLORS = {
  y2022: SEMANTIC_PALETTE.y2022,
  y2026: SEMANTIC_PALETTE.y2026,
  connector: SEMANTIC_PALETTE.connector,
  refLine: SEMANTIC_PALETTE.emerald,
  pub: SEMANTIC_PALETTE.fefc,
  priv: SEMANTIC_PALETTE.privFill,
  privStroke: SEMANTIC_PALETTE.privStroke,
};

/**
 * H2 — Gráfico 2:
 * - Passos 0 e 1: Dumbbell da Razão da Mediana (Mulheres ÷ Homens, 2022 → 2026) nos 10 maiores partidos.
 * - Passo 2: Apenas Composição da Receita (2022 · Todos os partidos).
 * - Passo 3: Composição da Receita comparando 2022 vs. 2026 (mesmas duas cores: Fundo Público vs. Privado).
 */
export function renderH2Dumbbell(
  container,
  gapData,
  h2b22,
  h2b26,
  {
    step = 3,
    prevStep = 3,
    width = 720,
    selectedParty = '',
    onSelectParty = null,
    onClearParty = null,
  } = {},
) {
  container.innerHTML = '';

  const isCompositionOnly = step >= 2;
  const isCompact = width < 480;

  if (isCompositionOnly) {
    renderCompositionChart(container, h2b22, h2b26, { step, prevStep, width, isCompact, selectedParty });
    return;
  }

  const rows = (gapData?.rows || [])
    .filter((r) => r.medM2022 > 0 && r.medM2026 > 0 && r.medF2022 !== null)
    .map((r) => ({
      ...r,
      r22: r.medF2022 / r.medM2022,
      r26: r.medF2026 / r.medM2026,
    }))
    .sort((a, b) => a.r26 - b.r26);

  if (rows.length === 0) {
    container.innerHTML = '<p class="chart-empty">Sem partidos com amostra mínima (≥5 candidatas e ≥5 candidatos em 2022 e 2026) neste recorte.</p>';
    return;
  }

  const minDataRatio = d3.min(rows, (r) => Math.min(r.r22, r.r26)) ?? 0;
  const maxDataRatio = d3.max(rows, (r) => Math.max(r.r22, r.r26)) ?? 1.2;
  const activeGlobalRatio = step >= 1 ? gapData?.h2_26?.medRatio : gapData?.h2_22?.medRatio;
  const span = Math.max(0.25, maxDataRatio - minDataRatio);
  const pad = span * 0.06;
  const xMin = Math.min(0.85, Math.max(0, minDataRatio - pad));
  const xMax = Math.max(maxDataRatio + pad, 1.08, Number.isFinite(activeGlobalRatio) ? activeGlobalRatio + pad : 1.08);
  const approxW = width - (isCompact ? 86 : 114) - (isCompact ? 62 : 74);
  const tmpScale = d3.scaleLinear().domain([xMin, xMax]).range([0, Math.max(100, approxW)]);
  const approxParityX = Math.max(0, Math.min(approxW, tmpScale(1.0)));
  const useTopQuadHeader = isCompact || approxParityX < 150 || (approxW - approxParityX) < 105;

  // Margem direita reservada para coluna alinhada de valores (sem colisão com pontos/linha 1,0×)
  const valColW = isCompact ? 50 : 62;
  const margin = {
    top: useTopQuadHeader ? (isCompact ? 72 : 60) : 46,
    right: valColW + 12,
    bottom: 44,
    left: isCompact ? 86 : 114,
  };
  const rowH = isCompact ? 24 : 27;
  const bandTopPad = useTopQuadHeader ? 8 : 30;
  const dbH = Math.max(228, rows.length * rowH + bandTopPad);
  const svgW = width;
  const svgH = margin.top + dbH + margin.bottom;
  const W = svgW - margin.left - margin.right;

  const x = d3.scaleLinear().domain([xMin, xMax]).range([0, W]);
  const y = d3.scalePoint().domain(rows.map((r) => r.party)).range([bandTopPad + 10, dbH - 12]).padding(0.45);

  const tipCtrl = createChartTooltip(container, { wrapClass: 'h2-wrap', tooltipClass: 'h2-tooltip' });
  const svg = d3.select(tipCtrl.wrap).append('svg')
    .attr('class', 'h2-gap-svg')
    .attr('viewBox', `0 0 ${svgW} ${svgH}`)
    .attr('width', svgW)
    .attr('height', svgH)
    .attr('role', 'img')
    .attr('aria-label', 'Razão da mediana de financiamento Mulheres ÷ Homens nos 10 maiores partidos (2022 para 2026)')
    .style('font-family', 'Inter, system-ui, sans-serif');

  if (onClearParty) {
    svg.on('click', (evt) => {
      if (selectedParty && !evt.target.closest('.h2-row')) onClearParty();
    });
  }

  const getRowStyle = (d) => {
    if (d.r26 >= 1.0) return { status: 'Mesma proporção (≥ 1,0×)', tone: 'above' };
    if (d.r26 < d.r22) return { status: 'Afastou-se em 2026', tone: 'below' };
    return { status: 'Aproximou-se (< 1,0×)', tone: 'neutral' };
  };

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  // Eixo X inferior ajustado ao menor e maior valor (sem colisão de ticks no mobile ou em outliers)
  g.append('g')
    .attr('class', 'h2-x-axis')
    .attr('transform', `translate(0,${dbH})`)
    .call(d3.axisBottom(x).ticks(isCompact ? 4 : 6).tickFormat((d) => {
      const decimals = Math.abs(d * 10 - Math.round(d * 10)) < 1e-6 ? 1 : 2;
      return `${d.toFixed(decimals).replace('.', ',')}×`;
    }))
    .call((a) => a.select('.domain').attr('stroke', '#CBD5E1'))
    .call((a) => a.selectAll('.tick text').attr('fill', SEMANTIC_PALETTE.muted).style('font-size', '11px'));

  g.append('text')
    .attr('class', 'h2-x-label')
    .attr('x', W / 2)
    .attr('y', dbH + 34)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', '10.5px')
    .style('font-weight', '600')
    .text('Razão da receita mediana (Mulheres ÷ Homens)');

  // Eixo Y nomeado e sem linhas pontilhadas
  g.append('text')
    .attr('class', 'h2-y-label')
    .attr('x', -10)
    .attr('y', -14)
    .attr('text-anchor', 'end')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', '10px')
    .style('font-weight', '700')
    .text('Partido');

  g.append('g')
    .call(d3.axisLeft(y).tickSize(0).tickFormat((d) => (isCompact && SHORT[d] ? SHORT[d] : d)))
    .call((a) => a.select('.domain').remove())
    .call((a) => a.selectAll('.tick text').attr('fill', SEMANTIC_PALETTE.ink).style('font-size', isCompact ? '10px' : '11px').style('font-weight', '700'));

  // Quadrantes nomeados em torno da linha de mesma proporção (1,0×) sem invadir o lado oposto
  const parityX = Math.max(0, Math.min(W, x(1.0)));
  const leftW = Math.max(0, parityX);
  const rightW = Math.max(0, W - parityX);

  const quadG = g.append('g').attr('class', 'h2-quadrants');
  if (leftW > 0) {
    quadG.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', leftW)
      .attr('height', dbH)
      .attr('fill', 'rgba(75, 99, 110, 0.045)');
  }
  if (rightW > 0) {
    quadG.append('rect')
      .attr('x', parityX)
      .attr('y', 0)
      .attr('width', rightW)
      .attr('height', dbH)
      .attr('fill', 'rgba(0, 125, 91, 0.08)');
  }

  if (!useTopQuadHeader) {
    const leftQuadTxt = quadG.append('text')
      .attr('class', 'h2-quadrant-label h2-quadrant-left')
      .attr('x', 6)
      .attr('y', 13)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.male)
      .style('font-size', '9.8px')
      .style('font-weight', '700');

    if (leftW >= 185) {
      leftQuadTxt.text('← Homens têm mediana maior');
    } else {
      leftQuadTxt.append('tspan').attr('x', 6).attr('dy', 0).text('← Homens têm');
      leftQuadTxt.append('tspan').attr('x', 6).attr('dy', 10.5).text('mediana maior');
    }

    const rightQuadTxt = quadG.append('text')
      .attr('class', 'h2-quadrant-label h2-quadrant-right')
      .attr('x', W - 6)
      .attr('y', 13)
      .attr('text-anchor', 'end')
      .attr('fill', H2_COLORS.refLine)
      .style('font-size', '9.8px')
      .style('font-weight', '700');

    if (rightW >= 185) {
      rightQuadTxt.text('Mulheres têm mediana maior →');
    } else {
      rightQuadTxt.append('tspan').attr('x', W - 6).attr('dy', 0).text('Mulheres têm');
      rightQuadTxt.append('tspan').attr('x', W - 6).attr('dy', 10.5).text('mediana maior →');
    }
  } else if (isCompact) {
    const row1X = -margin.left + 4;
    quadG.append('rect').attr('x', row1X).attr('y', -62).attr('width', 8).attr('height', 8).attr('rx', 1.5)
      .attr('fill', 'rgba(75, 99, 110, 0.28)').attr('stroke', SEMANTIC_PALETTE.male).attr('stroke-width', 0.8);
    quadG.append('text')
      .attr('class', 'h2-quadrant-label h2-quadrant-left')
      .attr('x', row1X + 12)
      .attr('y', -54.5)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.male)
      .style('font-size', '9.2px')
      .style('font-weight', '700')
      .text('< 1,0×: Homens têm mediana maior');

    quadG.append('rect').attr('x', row1X).attr('y', -49).attr('width', 8).attr('height', 8).attr('rx', 1.5)
      .attr('fill', 'rgba(0, 125, 91, 0.25)').attr('stroke', H2_COLORS.refLine).attr('stroke-width', 0.8);
    quadG.append('text')
      .attr('class', 'h2-quadrant-label h2-quadrant-right')
      .attr('x', row1X + 12)
      .attr('y', -41.5)
      .attr('text-anchor', 'start')
      .attr('fill', H2_COLORS.refLine)
      .style('font-size', '9.2px')
      .style('font-weight', '700')
      .text('> 1,0×: Mulheres têm mediana maior');
  } else {
    const startX = -margin.left + 4;
    const endX = W + valColW;
    quadG.append('rect').attr('x', startX).attr('y', -52).attr('width', 9).attr('height', 9).attr('rx', 2)
      .attr('fill', 'rgba(75, 99, 110, 0.25)').attr('stroke', SEMANTIC_PALETTE.male).attr('stroke-width', 0.8);
    quadG.append('text')
      .attr('class', 'h2-quadrant-label h2-quadrant-left')
      .attr('x', startX + 13)
      .attr('y', -44)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.male)
      .style('font-size', '10px')
      .style('font-weight', '700')
      .text('← < 1,0×: Homens têm mediana maior');

    quadG.append('text')
      .attr('class', 'h2-quadrant-label h2-quadrant-right')
      .attr('x', endX)
      .attr('y', -44)
      .attr('text-anchor', 'end')
      .attr('fill', H2_COLORS.refLine)
      .style('font-size', '10px')
      .style('font-weight', '700')
      .text('> 1,0×: Mulheres têm mediana maior →');
  }

  // Linha de referência de mesma proporção (1,0×) sólida e discreta
  if (xMin <= 1.0 && xMax >= 1.0) {
    quadG.append('line')
      .attr('x1', parityX)
      .attr('x2', parityX)
      .attr('y1', -18)
      .attr('y2', dbH)
      .attr('stroke', H2_COLORS.refLine)
      .attr('stroke-opacity', 0.55)
      .attr('stroke-width', 1.6);

    const refAnchor = parityX < 75 ? 'start' : (parityX > W - 75 ? 'end' : 'middle');
    const refLabelX = parityX < 75 ? Math.max(2, parityX) : (parityX > W - 75 ? Math.min(W, parityX) : parityX);
    quadG.append('text')
      .attr('x', refLabelX)
      .attr('y', -27)
      .attr('text-anchor', refAnchor)
      .attr('fill', H2_COLORS.refLine)
      .style('font-size', isCompact ? '9.5px' : '10.2px')
      .style('font-weight', '700')
      .text('Mesma proporção (1,0×)');
  }

  const show26 = step >= 1;
  const prevShow26 = prevStep >= 1 && prevStep < 2;
  const animate = shouldAnimate();
  const dur = animDur(560);

  // Linha de referência "Geral" do recorte completo (todos os partidos) sem rodapé extra
  if (Number.isFinite(activeGlobalRatio) && activeGlobalRatio >= xMin && activeGlobalRatio <= xMax) {
    const gx = x(activeGlobalRatio);
    const gTop = useTopQuadHeader ? 2 : 20;
    const gTxt = isCompact
      ? `Geral ${fmtRatio(activeGlobalRatio)}`
      : `Geral: ${fmtRatio(activeGlobalRatio)}`;
    const gPillW = gTxt.length * (isCompact ? 5.6 : 6.1) + 14;
    const gPillX = Math.max(2, Math.min(W - gPillW - 2, gx - gPillW / 2));
    const gRef = g.append('g').attr('class', 'h2-global-ref').style('pointer-events', 'none');
    gRef.append('line')
      .attr('x1', gx)
      .attr('x2', gx)
      .attr('y1', -2)
      .attr('y2', dbH)
      .attr('stroke', SEMANTIC_PALETTE.femaleText)
      .attr('stroke-opacity', 0.65)
      .attr('stroke-width', 1.5);
    gRef.append('rect')
      .attr('x', gPillX)
      .attr('y', -17)
      .attr('width', gPillW)
      .attr('height', 15)
      .attr('rx', 7.5)
      .attr('fill', '#FDF4FF')
      .attr('stroke', SEMANTIC_PALETTE.female)
      .attr('stroke-width', 1);
    gRef.append('text')
      .attr('x', gPillX + gPillW / 2)
      .attr('y', -6.5)
      .attr('text-anchor', 'middle')
      .attr('fill', SEMANTIC_PALETTE.femaleText)
      .style('font-size', isCompact ? '8.5px' : '9.2px')
      .style('font-weight', '700')
      .text(gTxt);
    void gTop;
  }

  // Cabeçalho da coluna de valores à direita
  g.append('text')
    .attr('x', W + valColW)
    .attr('y', -14)
    .attr('text-anchor', 'end')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', '10px')
    .style('font-weight', '700')
    .text(show26 ? '2026 (F÷M)' : '2022 (F÷M)');

  const tracksG = g.append('g');

  rows.forEach((d, idx) => {
    const st = getRowStyle(d);
    const cy = y(d.party);
    const dimmed = Boolean(selectedParty && selectedParty !== d.party);
    const delay = animDelay(idx * 24);
    const row = tracksG.append('g')
      .attr('class', 'h2-row')
      .attr('data-party', d.party)
      .style('cursor', onSelectParty ? 'pointer' : 'default')
      .style('opacity', dimmed ? 0.28 : 1);

    row.append('rect')
      .attr('x', -margin.left)
      .attr('y', cy - rowH / 2)
      .attr('width', svgW)
      .attr('height', rowH)
      .attr('fill', 'transparent');

    // Guia horizontal contínua muito sutil
    row.append('line')
      .attr('x1', 0)
      .attr('x2', W)
      .attr('y1', cy)
      .attr('y2', cy)
      .attr('stroke', '#EEF2F0')
      .attr('stroke-width', 1);

    const x22 = x(d.r22);
    const x26 = x(d.r26);

    const startX = animate && prevShow26 ? x26 : x22;
    const endX = show26 ? x26 : x22;

    const line = row.append('line')
      .attr('class', 'h2-connector-line')
      .attr('y1', cy)
      .attr('y2', cy)
      .attr('x1', x22)
      .attr('x2', animate ? startX : endX)
      .attr('stroke', H2_COLORS.connector)
      .attr('stroke-width', 2.2);

    if (animate && startX !== endX) {
      line.transition().duration(dur).delay(delay).ease(MOTION.easeOut).attr('x2', endX);
    }

    // Ponto de 2022 sempre em azul (#0284C7)
    row.append('circle')
      .attr('class', 'h2-dot-2022')
      .attr('cx', x22)
      .attr('cy', cy)
      .attr('r', 5.5)
      .attr('fill', H2_COLORS.y2022)
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.2);

    const dotStartX = animate && prevShow26 ? x26 : x22;
    const dot26 = row.append('circle')
      .attr('class', 'h2-dot-2026')
      .attr('cx', animate ? dotStartX : (show26 ? x26 : x22))
      .attr('cy', cy)
      .attr('r', animate ? (prevShow26 ? 6 : 0) : (show26 ? 6 : 0))
      .attr('fill', H2_COLORS.y2026)
      .attr('stroke', '#FFFFFF')
      .attr('stroke-width', 1.2);

    if (animate) {
      dot26.transition().duration(dur).delay(delay).ease(MOTION.easeOut)
        .attr('cx', show26 ? x26 : x22)
        .attr('r', show26 ? 6 : 0);
    }

    // Valor numérico alinhado na coluna direita em pílula de alto contraste (< 1,0× ardósia suave vs ≥ 1,0× esmeralda sólido)
    const activeRatio = show26 ? d.r26 : d.r22;
    const isAtLeastParity = activeRatio >= 1.0;
    const valText = fmtRatio(activeRatio);
    const pillW = Math.min(valColW + 6, Math.max(isCompact ? 46 : 52, valText.length * 6.4 + 12));
    const pillH = isCompact ? 17 : 19;
    const pillX = W + valColW - pillW;

    const valBadge = row.append('g')
      .attr('class', 'h2-val-badge')
      .style('opacity', animate && show26 && !prevShow26 ? 0 : 1);

    valBadge.append('rect')
      .attr('class', 'h2-val-pill')
      .attr('x', pillX)
      .attr('y', cy - pillH / 2)
      .attr('width', pillW)
      .attr('height', pillH)
      .attr('rx', pillH / 2)
      .attr('fill', isAtLeastParity ? H2_COLORS.refLine : '#F1F5F9')
      .attr('stroke', isAtLeastParity ? H2_COLORS.refLine : '#CBD5E1')
      .attr('stroke-width', 1);

    valBadge.append('text')
      .attr('class', 'h2-val-label')
      .attr('x', pillX + pillW / 2)
      .attr('y', cy + 3.5)
      .attr('text-anchor', 'middle')
      .style('font-size', isCompact ? '9.5px' : '10.2px')
      .style('font-weight', '700')
      .style('font-variant-numeric', 'tabular-nums')
      .attr('fill', isAtLeastParity ? '#FFFFFF' : SEMANTIC_PALETTE.male)
      .text(valText);

    if (animate && show26 && !prevShow26) {
      valBadge.transition().duration(260).delay(delay + 240).style('opacity', 1);
    }

    const node = row.node();
    node.setAttribute('tabindex', '0');
    node.setAttribute('role', 'button');
    node.setAttribute('aria-label', `${d.party}: razão 2022 ${fmtRatio(d.r22)}, 2026 ${fmtRatio(d.r26)}`);
    bindTooltipEvents(node, tipCtrl, () => buildTooltipCard({
      title: d.party,
      badge: show26 ? st.status : 'Baseline 2022',
      badgeTone: show26 ? st.tone : 'neutral',
      rows: [
        { label: 'Razão 2022 (F ÷ M)', value: fmtRatio(d.r22), focus: !show26 },
        { label: 'Razão 2026 (F ÷ M)', value: fmtRatio(d.r26), focus: show26 },
        { label: 'Mediana F (2026)', value: fmtCompactBrl(d.medF2026) },
        { label: 'Mediana M (2026)', value: fmtCompactBrl(d.medM2026) },
      ],
      hint: onSelectParty ? 'Clique para destacar este partido nos demais gráficos' : '',
    }), { focusable: true });

    if (onSelectParty) {
      row.on('click', (evt) => {
        evt.stopPropagation();
        onSelectParty(d.party);
      });
      row.on('keydown', (evt) => {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          onSelectParty(d.party);
        }
      });
    }
  });
}

function renderCompositionChart(container, h2b22, h2b26, { step, prevStep, width, isCompact, selectedParty = '' }) {
  const show2026 = step >= 3;
  const was2026 = prevStep >= 3;
  const animate = shouldAnimate();
  const dur = animDur(540);

  const pub22F = (h2b22?.pubShareF ?? 0) * 100;
  const pub22M = (h2b22?.pubShareM ?? 0) * 100;
  const pub26F = (h2b26?.pubShareF ?? 0) * 100;
  const pub26M = (h2b26?.pubShareM ?? 0) * 100;

  const makeBar = (year, pub) => ({
    year,
    pub,
    priv: Math.max(0, 100 - pub),
    pubCol: H2_COLORS.pub,
    privCol: H2_COLORS.priv,
    privStroke: H2_COLORS.privStroke,
    tagCol: year === 2022 ? H2_COLORS.y2022 : H2_COLORS.y2026,
  });

  const groups = [
    {
      label: 'Mulheres',
      bars: [
        makeBar(2022, pub22F),
        ...(show2026 ? [makeBar(2026, pub26F)] : []),
      ],
    },
    {
      label: 'Homens',
      bars: [
        makeBar(2022, pub22M),
        ...(show2026 ? [makeBar(2026, pub26M)] : []),
      ],
    },
  ];

  const margin = { top: 32, right: isCompact ? 16 : 24, bottom: 48, left: isCompact ? 94 : 114 };
  const barH = 26;
  const barGap = 8;
  const groupH = show2026 ? barH * 2 + barGap + 24 : barH + 26;
  const svgW = width;
  const svgH = margin.top + groups.length * groupH + margin.bottom;
  const W = svgW - margin.left - margin.right;

  const tipCtrl = createChartTooltip(container, { wrapClass: 'h2-wrap h2-comp-wrap', tooltipClass: 'h2-tooltip' });
  const svg = d3.select(tipCtrl.wrap).append('svg')
    .attr('class', 'h2-comp-svg')
    .attr('viewBox', `0 0 ${svgW} ${svgH}`)
    .attr('width', svgW)
    .attr('height', svgH)
    .attr('role', 'img')
    .attr('aria-label', show2026
      ? 'Composição da receita em 2022 e 2026: Fundo Público vs. Recursos Privados'
      : 'Composição da receita em 2022: Fundo Público vs. Recursos Privados')
    .style('font-family', 'Inter, system-ui, sans-serif');

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  g.append('text')
    .attr('x', -margin.left + 4)
    .attr('y', -12)
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', '10px')
    .style('font-weight', '700')
    .text('Gênero / Ano');

  const xSrc = d3.scaleLinear().domain([0, 100]).range([0, W]);
  const chartH = groups.length * groupH - 8;

  g.append('g')
    .attr('transform', `translate(0,${chartH})`)
    .call(d3.axisBottom(xSrc).ticks(5).tickFormat((d) => `${d}%`))
    .call((a) => a.select('.domain').attr('stroke', '#CBD5E1'))
    .call((a) => a.selectAll('.tick text').attr('fill', SEMANTIC_PALETTE.muted).style('font-size', '10.5px'));

  g.append('text')
    .attr('x', W / 2)
    .attr('y', chartH + 34)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', '10.5px')
    .style('font-weight', '600')
    .text('Participação na receita total (%)');

  groups.forEach((grp, gIdx) => {
    const gy = gIdx * groupH;
    const grpG = g.append('g').attr('transform', `translate(0,${gy})`);

    grpG.append('text')
      .attr('x', -margin.left + 4)
      .attr('y', show2026 ? barH + 5 : barH / 2 + 4)
      .attr('fill', SEMANTIC_PALETTE.ink)
      .style('font-size', isCompact ? '11px' : '12px')
      .style('font-weight', '700')
      .text(grp.label);

    grp.bars.forEach((b, bIdx) => {
      const yPos = bIdx * (barH + barGap);
      const isNew2026 = animate && b.year === 2026 && !was2026;
      const delay = animDelay(gIdx * 80 + bIdx * 60);

      const barRow = grpG.append('g')
        .attr('class', `h2b-src-bar h2b-yr-${b.year}`)
        .attr('tabindex', 0)
        .style('cursor', 'pointer');

      // Etiqueta do ano à esquerda da barra
      barRow.append('text')
        .attr('class', 'h2b-year-tag')
        .attr('x', -10)
        .attr('y', yPos + barH / 2 + 4)
        .attr('text-anchor', 'end')
        .attr('fill', b.tagCol)
        .style('font-size', '10.5px')
        .style('font-weight', '700')
        .text(String(b.year));

      const pubW = Math.max(0, xSrc(b.pub));
      const privStart = xSrc(b.pub) + 2;
      const privW = Math.max(0, xSrc(b.priv) - 2);

      const pubRect = barRow.append('rect')
        .attr('class', 'h2b-rect-pub')
        .attr('x', 0)
        .attr('y', yPos)
        .attr('width', isNew2026 ? 0 : pubW)
        .attr('height', barH)
        .attr('rx', 4)
        .attr('fill', b.pubCol);

      const privRect = barRow.append('rect')
        .attr('class', 'h2b-rect-priv')
        .attr('x', isNew2026 ? 2 : privStart)
        .attr('y', yPos)
        .attr('width', isNew2026 ? 0 : privW)
        .attr('height', barH)
        .attr('rx', 4)
        .attr('fill', b.privCol)
        .attr('stroke', b.privStroke)
        .attr('stroke-width', 0.8);

      if (isNew2026) {
        pubRect.transition().duration(dur).delay(delay).ease(MOTION.easeOut).attr('width', pubW);
        privRect.transition().duration(dur).delay(delay + 120).ease(MOTION.easeOut)
          .attr('x', privStart)
          .attr('width', privW);
      }

      bindTooltipEvents(barRow.node(), tipCtrl, () => buildTooltipCard({
        title: `${grp.label} · ${b.year}`,
        badge: selectedParty || 'Todos os partidos',
        badgeTone: grp.label === 'Mulheres' ? 'below' : 'neutral',
        rows: [
          { label: 'Fundo Público (FEFC + FP)', value: fmtPct(b.pub), focus: true },
          { label: 'Recursos Privados / Próprios', value: fmtPct(b.priv) },
        ],
      }), { focusable: true });
    });
  });
}
