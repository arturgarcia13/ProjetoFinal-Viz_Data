import * as d3 from 'd3';
import { SEMANTIC_PALETTE } from './palette.js';
import { animDelay, animDur, MOTION, shouldAnimate } from './motion.js';
import { bindTooltipEvents, buildTooltipCard, createChartTooltip, fmtCompactBrl, fmtRatio } from './tooltip.js';

/**
 * Gráfico comparativo da razão da mediana (F ÷ M) no Fundo Público vs. Recursos Privados (2022 e 2026)
 * e a diferença entre ambas as razões (Público − Privado).
 */
export function renderH2SourceRatioDiff(
  container,
  ratioData,
  {
    step = 1,
    prevStep = 1,
    width = 720,
  } = {},
) {
  container.innerHTML = '';

  const rows = (ratioData?.rows || []).filter((r) => r.pubRatio !== null || r.privRatio !== null);
  if (rows.length === 0) {
    container.innerHTML = '<p class="chart-empty">Sem dados financeiros suficientes (mediana masculina positiva) neste recorte para 2022 e 2026.</p>';
    return;
  }

  const isCompact = width < 480;
  const maxVal = d3.max(rows, (r) => Math.max(r.pubRatio || 0, r.privRatio || 0, 1.0)) ?? 1.6;
  const xMin = 0;
  const xMax = Math.max(1.65, maxVal * 1.12);

  const valColW = isCompact ? 62 : 86;
  const pillW = Math.min(valColW, isCompact ? 54 : 64);
  const pillH = isCompact ? 20 : 22;
  const margin = {
    top: isCompact ? 76 : 56,
    right: valColW + 12,
    bottom: 50,
    left: isCompact ? 48 : 60,
  };
  const rowH = isCompact ? 56 : 64;
  const chartH = rows.length * rowH + 16;
  const svgW = width;
  const svgH = margin.top + chartH + margin.bottom;
  const W = Math.max(150, svgW - margin.left - margin.right);
  const pillX = W + valColW - pillW;
  const pillCenterX = pillX + pillW / 2;

  const x = d3.scaleLinear().domain([xMin, xMax]).range([0, W]);
  const y = d3.scalePoint().domain(rows.map((r) => String(r.year))).range([24, chartH - 18]).padding(0.35);

  const tipCtrl = createChartTooltip(container, { wrapClass: 'h2-diff-wrap', tooltipClass: 'h2-diff-tooltip' });
  const svg = d3.select(tipCtrl.wrap).append('svg')
    .attr('class', 'h2-diff-svg')
    .attr('viewBox', `0 0 ${svgW} ${svgH}`)
    .attr('width', svgW)
    .attr('height', svgH)
    .attr('role', 'img')
    .attr('aria-label', 'Comparação entre razão da mediana do Fundo Público e dos Recursos Privados em 2022 e 2026')
    .style('font-family', 'Inter, system-ui, sans-serif');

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
    quadG.append('text')
      .attr('x', 0)
      .attr('y', -56)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.privStroke)
      .style('font-size', '9.2px')
      .style('font-weight', '700')
      .text('< 1,0×: Homens têm mediana maior');
    quadG.append('text')
      .attr('x', 0)
      .attr('y', -43)
      .attr('text-anchor', 'start')
      .attr('fill', SEMANTIC_PALETTE.emerald)
      .style('font-size', '9.2px')
      .style('font-weight', '700')
      .text('> 1,0×: Mulheres têm mediana maior');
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
    .attr('y1', isCompact ? -16 : -26)
    .attr('y2', chartH)
    .attr('stroke', SEMANTIC_PALETTE.emerald)
    .attr('stroke-opacity', 0.6)
    .attr('stroke-width', 1.6);

  const refAnchor = parityX < 75 ? 'start' : (parityX > W - 75 ? 'end' : 'middle');
  const refLabelX = parityX < 75 ? Math.max(2, parityX) : (parityX > W - 75 ? Math.min(W, parityX) : parityX);
  quadG.append('text')
    .attr('x', refLabelX)
    .attr('y', isCompact ? -24 : -34)
    .attr('text-anchor', refAnchor)
    .attr('fill', SEMANTIC_PALETTE.emerald)
    .style('font-size', isCompact ? '9.2px' : '10px')
    .style('font-weight', '700')
    .text('Mesma proporção (1,0×)');

  // Cabeçalho da coluna esquerda (Ano) alinhado à mesma linha-base dos rótulos de coluna
  g.append('text')
    .attr('x', isCompact ? -10 : -12)
    .attr('y', isCompact ? -10 : -14)
    .attr('text-anchor', 'end')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', isCompact ? '9px' : '10px')
    .style('font-weight', '700')
    .text('Ano');

  // Eixo X
  g.append('g')
    .attr('class', 'h2-diff-x-axis')
    .attr('transform', `translate(0,${chartH})`)
    .call(d3.axisBottom(x).ticks(isCompact ? 4 : 6).tickFormat((d) => `${d.toFixed(1).replace('.', ',')}×`))
    .call((a) => a.select('.domain').attr('stroke', '#CBD5E1'))
    .call((a) => a.selectAll('.tick text').attr('fill', SEMANTIC_PALETTE.muted).style('font-size', '10.5px'));

  g.append('text')
    .attr('x', W / 2)
    .attr('y', chartH + 36)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', isCompact ? '9.8px' : '10.5px')
    .style('font-weight', '600')
    .text('Razão da mediana por origem (Mulheres ÷ Homens)');

  // Cabeçalho da coluna direita (Diferença) centralizado exatamente sobre as pílulas
  g.append('text')
    .attr('x', pillCenterX)
    .attr('y', isCompact ? -10 : -14)
    .attr('text-anchor', 'middle')
    .attr('fill', SEMANTIC_PALETTE.muted)
    .style('font-size', isCompact ? '9px' : '10px')
    .style('font-weight', '700')
    .text(isCompact ? 'Dif. (Púb−Priv)' : 'Diferença');

  const animate = shouldAnimate();
  const dur = animDur(540);
  const showDiffCol = step >= 1;
  const wasDiffCol = prevStep >= 1;

  rows.forEach((d, idx) => {
    const cy = y(String(d.year));
    const yrColor = d.year === 2022 ? SEMANTIC_PALETTE.y2022 : SEMANTIC_PALETTE.y2026;
    const delay = animDelay(idx * 90);

    const row = g.append('g')
      .attr('class', 'h2-diff-row')
      .attr('data-year', d.year)
      .attr('tabindex', 0)
      .style('cursor', 'pointer');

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
      .attr('class', 'h2-diff-year-label')
      .attr('x', isCompact ? -10 : -12)
      .attr('y', cy + 4)
      .attr('text-anchor', 'end')
      .attr('fill', yrColor)
      .style('font-size', isCompact ? '12px' : '13.5px')
      .style('font-weight', '800')
      .text(String(d.year));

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
        .attr('stroke-width', 2.6)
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
        .attr('r', isCompact ? 6 : 7)
        .attr('fill', SEMANTIC_PALETTE.privFill)
        .attr('stroke', '#FFFFFF')
        .attr('stroke-width', 1.5);

      const privPos = xPriv < 34
        ? { x: 2, anchor: 'start' }
        : (xPriv > W - 34 ? { x: W - 2, anchor: 'end' } : { x: xPriv, anchor: 'middle' });

      row.append('text')
        .attr('class', 'h2-diff-val-priv')
        .attr('x', privPos.x)
        .attr('y', cy + (isCompact ? 18 : 20))
        .attr('text-anchor', privPos.anchor)
        .attr('fill', SEMANTIC_PALETTE.privStroke)
        .style('font-size', isCompact ? '9.5px' : '10.8px')
        .style('font-weight', '700')
        .text(`${fmtRatio(d.privRatio)} Priv.`);
    }

    if (hasPub) {
      row.append('circle')
        .attr('class', 'h2-diff-dot-pub')
        .attr('cx', xPub)
        .attr('cy', cy)
        .attr('r', isCompact ? 6 : 7)
        .attr('fill', SEMANTIC_PALETTE.emerald)
        .attr('stroke', '#FFFFFF')
        .attr('stroke-width', 1.5);

      const pubPos = xPub < 34
        ? { x: 2, anchor: 'start' }
        : (xPub > W - 34 ? { x: W - 2, anchor: 'end' } : { x: xPub, anchor: 'middle' });

      row.append('text')
        .attr('class', 'h2-diff-val-pub')
        .attr('x', pubPos.x)
        .attr('y', cy - (isCompact ? 11 : 13))
        .attr('text-anchor', pubPos.anchor)
        .attr('fill', SEMANTIC_PALETTE.emerald)
        .style('font-size', isCompact ? '9.5px' : '10.8px')
        .style('font-weight', '700')
        .text(`${fmtRatio(d.pubRatio)} Púb.`);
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
        .attr('y', cy + 3.8)
        .attr('text-anchor', 'middle')
        .attr('fill', showDiffCol ? '#FFFFFF' : SEMANTIC_PALETTE.ink)
        .style('font-size', isCompact ? '10px' : '11px')
        .style('font-weight', '700')
        .style('font-variant-numeric', 'tabular-nums')
        .text(diffTxt);

      if (animate && showDiffCol && !wasDiffCol) {
        diffBadge.transition().duration(animDur(300)).delay(delay + 120).style('opacity', 1);
      }
    }

    bindTooltipEvents(row.node(), tipCtrl, () => buildTooltipCard({
      title: `Razão Público vs. Privado · ${d.year}`,
      badge: d.diff !== null ? `Diferença ${d.diff >= 0 ? '+' : '−'}${Math.abs(d.diff).toFixed(2).replace('.', ',')}` : 'Amostra parcial',
      badgeTone: 'neutral',
      rows: [
        { label: 'Razão Fundo Público (F÷M)', value: hasPub ? fmtRatio(d.pubRatio) : '—', focus: true },
        { label: 'Mediana Púb. F / M', value: `${fmtCompactBrl(d.medPubF)} / ${fmtCompactBrl(d.medPubM)}` },
        { label: 'Razão Privado (F÷M)', value: hasPriv ? fmtRatio(d.privRatio) : '—', focus: true },
        { label: 'Mediana Priv. F / M', value: `${fmtCompactBrl(d.medPrivF)} / ${fmtCompactBrl(d.medPrivM)}` },
      ],
    }), { focusable: true });
  });
}
