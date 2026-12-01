import * as d3 from 'd3';
import { SEMANTIC_PALETTE } from './palette.js';
import { animDelay, animDur, MOTION, shouldAnimate } from './motion.js';
import { bindTooltipEvents, buildTooltipCard, createChartTooltip, fmtCompactBrl, fmtRatio } from './tooltip.js';

const SHORT = {
  REPUBLICANOS: 'REPUBL.',
  SOLIDARIEDADE: 'SOLID.',
  CIDADANIA: 'CIDAD.',
  PATRIOTA: 'PATRIOTA',
};

/**
 * Gráfico de halteres (dumbbell) comparando a razão da mediana (Mulheres ÷ Homens)
 * no Fundo Público (FEFC+FP) vs. Recursos Privados/Próprios por partido,
 * com a coluna de Diferença (Público − Privado) à direita.
 */
export function renderH2SourceRatioDiff(
  container,
  ratioData,
  {
    step = 1,
    prevStep = 1,
    width = 720,
    selectedParty = '',
    onSelectParty = null,
    onClearParty = null,
  } = {},
) {
  container.innerHTML = '';

  const year = ratioData?.year || 2022;
  const rows = (ratioData?.partyRows || []).filter((r) => r.pubRatio !== null || r.privRatio !== null);
  if (rows.length === 0) {
    container.innerHTML = `<p class="chart-empty">Sem partidos com amostra financeira suficiente (mediana masculina positiva em recursos públicos e privados) neste recorte para ${year}.</p>`;
    return;
  }

  const isCompact = width < 480;
  const maxVal = d3.max(rows, (r) => Math.max(r.pubRatio || 0, r.privRatio || 0, 1.0)) ?? 1.6;
  const xMin = 0;
  const xMax = Math.max(1.65, maxVal * 1.08);

  const leftMargin = isCompact ? 86 : 114;
  const valColW = isCompact ? 56 : 74;
  const pillW = Math.min(valColW, isCompact ? 52 : 62);
  const pillH = isCompact ? 18 : 20;
  const approxW = Math.max(120, width - leftMargin - (valColW + 12));
  const tmpScale = d3.scaleLinear().domain([xMin, xMax]).range([0, approxW]);
  const approxParityX = Math.max(0, Math.min(approxW, tmpScale(1.0)));
  const useTopQuadHeader = isCompact || approxParityX < 165 || (approxW - approxParityX) < 165;

  const margin = {
    top: useTopQuadHeader ? (isCompact ? 78 : 68) : 56,
    right: valColW + 12,
    bottom: 48,
    left: leftMargin,
  };
  const rowH = isCompact ? 26 : 29;
  const chartH = Math.max(210, rows.length * rowH + 16);
  const svgW = width;
  const svgH = margin.top + chartH + margin.bottom;
  const W = Math.max(120, svgW - margin.left - margin.right);
  const pillX = W + valColW - pillW;
  const pillCenterX = pillX + pillW / 2;

  const x = d3.scaleLinear().domain([xMin, xMax]).range([0, W]);
  const y = d3.scalePoint().domain(rows.map((r) => r.party)).range([18, chartH - 16]).padding(0.42);

  const tipCtrl = createChartTooltip(container, { wrapClass: 'h2-diff-wrap', tooltipClass: 'h2-diff-tooltip' });
  const svg = d3.select(tipCtrl.wrap).append('svg')
    .attr('class', 'h2-diff-svg')
    .attr('viewBox', `0 0 ${svgW} ${svgH}`)
    .attr('width', svgW)
    .attr('height', svgH)
    .attr('role', 'img')
    .attr('aria-label', `Comparação por partido entre razão da mediana do Fundo Público e dos Recursos Privados em ${year}`)
    .style('font-family', 'Inter, system-ui, sans-serif');

  if (onClearParty) {
    svg.on('click', (evt) => {
      if (selectedParty && !evt.target.closest('.h2-diff-row')) onClearParty();
    });
  }

  const g = svg.append('g').attr('transform', `translate(${margin.left},${margin.top})`);

  const parityX = Math.max(0, Math.min(W, x(1.0)));
  const leftW = Math.max(0, parityX);
  const rightW = Math.max(0, W - parityX);

  const quadG = g.append('g').attr('class', 'h2-diff-quadrants');
  if (leftW > 0) {
    quadG.append('rect')
      .attr('x', 0)
      .attr('y', 0)
      .attr('width', leftW)
      .attr('height', chartH)
      .attr('fill', 'rgba(99, 102, 241, 0.05)');
  }
  if (rightW > 0) {
    quadG.append('rect')
      .attr('x', parityX)
      .attr('y', 0)
      .attr('width', rightW)
      .attr('height', chartH)
      .attr('fill', 'rgba(0, 125, 91, 0.07)');
  }

  if (isCompact) {
    const headerX = -margin.left + 4;
    quadG.append('text')
      .attr('x', headerX)
      .attr('y', -62)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.privStroke)
      .style('font-size', '9.2px')
      .style('font-weight', '700')
      .text('< 1,0×: Homens têm mediana maior');
    quadG.append('text')
      .attr('x', headerX)
      .attr('y', -49)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.emerald)
      .style('font-size', '9.2px')
      .style('font-weight', '700')
      .text('> 1,0×: Mulheres têm mediana maior');
  } else if (useTopQuadHeader) {
    const startX = -margin.left + 4;
    const endX = W + valColW;
    quadG.append('text')
      .attr('x', startX)
      .attr('y', -50)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.privStroke)
      .style('font-size', '10px')
      .style('font-weight', '700')
      .text('← < 1,0×: Homens têm mediana maior');
    quadG.append('text')
      .attr('x', endX)
      .attr('y', -50)
      .attr('text-anchor', 'end')
      .attr('fill', SEMANTIC_PALETTE.emerald)
      .style('font-size', '10px')
      .style('font-weight', '700')
      .text('> 1,0×: Mulheres têm mediana maior →');
  } else {
    quadG.append('text')
      .attr('x', 6)
      .attr('y', -14)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.privStroke)
      .style('font-size', '10px')
      .style('font-weight', '700')
      .text('← Homens têm mediana maior');
    quadG.append('text')
      .attr('x', W - 6)
      .attr('y', -14)
      .attr('text-anchor', 'end')
      .attr('fill', SEMANTIC_PALETTE.emerald)
      .style('font-size', '10px')
      .style('font-weight', '700')
      .text('Mulheres têm mediana maior →');
  }

  // Linha vertical 1,0×
  quadG.append('line')
    .attr('x1', parityX)
    .attr('x2', parityX)
    .attr('y1', useTopQuadHeader ? -18 : -26)
    .attr('y2', chartH)
    .attr('stroke', SEMANTIC_PALETTE.emerald)
    .attr('stroke-opacity', 0.6)
    .attr('stroke-width', 1.6);

  const refAnchor = parityX < 75 ? 'start' : (parityX > W - 75 ? 'end' : 'middle');
  const refLabelX = parityX < 75 ? Math.max(2, parityX) : (parityX > W - 75 ? Math.min(W, parityX) : parityX);
  quadG.append('text')
    .attr('x', refLabelX)
    .attr('y', useTopQuadHeader ? (isCompact ? -27 : -30) : -34)
    .attr('text-anchor', refAnchor)
    .attr('fill', SEMANTIC_PALETTE.emerald)
    .style('font-size', isCompact ? '9.2px' : '10px')
    .style('font-weight', '700')
    .text('Mesma proporção (1,0×)');

  // Cabeçalho da coluna esquerda (Partido)
  g.append('text')
    .attr('class', 'h2-diff-y-header')
    .attr('x', isCompact ? -10 : -12)
    .attr('y', useTopQuadHeader ? -10 : -14)
    .attr('text-anchor', 'end')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', isCompact ? '9.2px' : '10px')
    .style('font-weight', '700')
    .text('Partido');

  // Eixo X
  g.append('g')
    .attr('class', 'h2-diff-x-axis')
    .attr('transform', `translate(0,${chartH})`)
    .call(d3.axisBottom(x).ticks(isCompact ? 4 : 6).tickFormat((d) => {
      const decimals = Math.abs(d * 10 - Math.round(d * 10)) < 1e-6 ? 1 : 2;
      return `${d.toFixed(decimals).replace('.', ',')}×`;
    }))
    .call((a) => a.select('.domain').attr('stroke', '#CBD5E1'))
    .call((a) => a.selectAll('.tick text').attr('fill', SEMANTIC_PALETTE.muted).style('font-size', '10.5px'));

  g.append('text')
    .attr('x', W / 2)
    .attr('y', chartH + 35)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', isCompact ? '9.6px' : '10.5px')
    .style('font-weight', '600')
    .text('Razão da mediana por origem (Mulheres ÷ Homens)');

  // Cabeçalho da coluna direita (Diferença) centralizado sobre as pílulas
  g.append('text')
    .attr('class', 'h2-diff-col-header')
    .attr('x', pillCenterX)
    .attr('y', useTopQuadHeader ? -10 : -14)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', isCompact ? '9.2px' : '10px')
    .style('font-weight', '700')
    .text('Diferença');

  const animate = shouldAnimate();
  const dur = animDur(500);
  const showDiffCol = step >= 1;
  const wasDiffCol = prevStep >= 1;

  rows.forEach((d, idx) => {
    const cy = y(d.party);
    const dimmed = Boolean(selectedParty && selectedParty !== d.party);
    const delay = animDelay(idx * 24);

    const row = g.append('g')
      .attr('class', 'h2-diff-row')
      .attr('data-party', d.party)
      .attr('data-year', d.year)
      .attr('tabindex', 0)
      .attr('role', onSelectParty ? 'button' : 'group')
      .attr('aria-label', `${d.party} (${d.year}): Fundo Público ${fmtRatio(d.pubRatio)}, Privado ${fmtRatio(d.privRatio)}, diferença ${d.diff !== null ? (d.diff >= 0 ? '+' : '−') + Math.abs(d.diff).toFixed(2).replace('.', ',') : 'indisponível'}`)
      .style('cursor', 'pointer')
      .style('opacity', dimmed ? 0.28 : 1);

    row.append('rect')
      .attr('x', -margin.left)
      .attr('y', cy - rowH / 2)
      .attr('width', svgW)
      .attr('height', rowH)
      .attr('fill', 'transparent');

    row.append('line')
      .attr('x1', 0)
      .attr('x2', W)
      .attr('y1', cy)
      .attr('y2', cy)
      .attr('stroke', '#EEF2F0')
      .attr('stroke-width', 1);

    row.append('text')
      .attr('class', 'h2-diff-party-label')
      .attr('x', isCompact ? -10 : -12)
      .attr('y', cy + 3.8)
      .attr('text-anchor', 'end')
      .attr('fill', SEMANTIC_PALETTE.ink)
      .style('font-size', isCompact ? '10px' : '11px')
      .style('font-weight', '700')
      .text(isCompact && SHORT[d.party] ? SHORT[d.party] : d.party);

    const hasPriv = d.privRatio !== null && Number.isFinite(d.privRatio);
    const hasPub = d.pubRatio !== null && Number.isFinite(d.pubRatio);
    const xPriv = hasPriv ? x(d.privRatio) : null;
    const xPub = hasPub ? x(d.pubRatio) : null;

    if (hasPriv && hasPub) {
      const conn = row.append('line')
        .attr('class', 'h2-diff-connector')
        .attr('y1', cy)
        .attr('y2', cy)
        .attr('x1', xPriv)
        .attr('x2', animate && prevStep < 0 ? xPriv : xPub)
        .attr('stroke', SEMANTIC_PALETTE.connector)
        .attr('stroke-width', 2.4)
        .attr('stroke-linecap', 'round');

      if (animate && prevStep < 0) {
        conn.transition().duration(dur).delay(delay).ease(MOTION.easeOut).attr('x2', xPub);
      }
    }

    if (hasPriv) {
      row.append('circle')
        .attr('class', 'h2-diff-dot-priv')
        .attr('cx', xPriv)
        .attr('cy', cy)
        .attr('r', isCompact ? 5.2 : 5.8)
        .attr('fill', SEMANTIC_PALETTE.privFill)
        .attr('stroke', '#FFFFFF')
        .attr('stroke-width', 1.3);
    }

    if (hasPub) {
      row.append('circle')
        .attr('class', 'h2-diff-dot-pub')
        .attr('cx', xPub)
        .attr('cy', cy)
        .attr('r', isCompact ? 5.2 : 5.8)
        .attr('fill', SEMANTIC_PALETTE.emerald)
        .attr('stroke', '#FFFFFF')
        .attr('stroke-width', 1.3);
    }

    if (d.diff !== null && Number.isFinite(d.diff)) {
      const diffTxt = `${d.diff >= 0 ? '+' : '−'}${Math.abs(d.diff).toFixed(2).replace('.', ',')}`;

      const diffBadge = row.append('g')
        .attr('class', 'h2-diff-badge')
        .style('opacity', animate && showDiffCol && !wasDiffCol ? 0 : (showDiffCol ? 1 : 0.45));

      diffBadge.append('rect')
        .attr('x', pillX)
        .attr('y', cy - pillH / 2)
        .attr('width', pillW)
        .attr('height', pillH)
        .attr('rx', pillH / 2)
        .attr('fill', showDiffCol ? '#142620' : '#F1F5F9')
        .attr('stroke', showDiffCol ? '#142620' : '#CBD5E1')
        .attr('stroke-width', 1);

      diffBadge.append('text')
        .attr('x', pillCenterX)
        .attr('y', cy + 3.5)
        .attr('text-anchor', 'middle')
        .attr('fill', showDiffCol ? '#FFFFFF' : SEMANTIC_PALETTE.ink)
        .style('font-size', isCompact ? '9.5px' : '10.2px')
        .style('font-weight', '700')
        .style('font-variant-numeric', 'tabular-nums')
        .text(diffTxt);

      if (animate && showDiffCol && !wasDiffCol) {
        diffBadge.transition().duration(animDur(260)).delay(delay + 100).style('opacity', 1);
      }
    }

    bindTooltipEvents(row.node(), tipCtrl, () => buildTooltipCard({
      title: `${d.party} · ${d.year}`,
      badge: d.diff !== null ? `Diferença ${d.diff >= 0 ? '+' : '−'}${Math.abs(d.diff).toFixed(2).replace('.', ',')}` : 'Amostra parcial',
      badgeTone: d.privRatio !== null && d.privRatio < 1.0 ? 'below' : 'neutral',
      rows: [
        { label: 'Razão Fundo Público (F÷M)', value: hasPub ? fmtRatio(d.pubRatio) : '—', focus: true },
        { label: 'Mediana Púb. F / M', value: `${fmtCompactBrl(d.medPubF)} / ${fmtCompactBrl(d.medPubM)}` },
        { label: 'Razão Privado (F÷M)', value: hasPriv ? fmtRatio(d.privRatio) : '—', focus: true },
        { label: 'Mediana Priv. F / M', value: `${fmtCompactBrl(d.medPrivF)} / ${fmtCompactBrl(d.medPrivM)}` },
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
