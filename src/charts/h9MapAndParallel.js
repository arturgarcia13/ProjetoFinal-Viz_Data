import * as d3 from 'd3';
import gsap from 'gsap';
import { IBGE_TO_UF, UF_NAMES } from '../data.js';
import { SEMANTIC_PALETTE } from './palette.js';
import { shouldAnimate } from './motion.js';
import { bindTooltipEvents, buildTooltipCard, createChartTooltip, fmtCompactBrl, fmtInt, fmtPct } from './tooltip.js';

const UF_REGIONS = {
  AC: 'Norte', AP: 'Norte', AM: 'Norte', PA: 'Norte', RO: 'Norte', RR: 'Norte', TO: 'Norte',
  AL: 'Nordeste', BA: 'Nordeste', CE: 'Nordeste', MA: 'Nordeste', PB: 'Nordeste', PE: 'Nordeste', PI: 'Nordeste', RN: 'Nordeste', SE: 'Nordeste',
  DF: 'Centro-Oeste', GO: 'Centro-Oeste', MT: 'Centro-Oeste', MS: 'Centro-Oeste',
  ES: 'Sudeste', MG: 'Sudeste', RJ: 'Sudeste', SP: 'Sudeste',
  PR: 'Sul', RS: 'Sul', SC: 'Sul',
};

export const COMPACT_UFS = ['RN', 'PB', 'PE', 'AL', 'SE', 'DF', 'ES', 'RJ'];
const COMPACT_SET = new Set(COMPACT_UFS);

const STAGE_SHORT = {
  Receita: 'Rec',
  FEFC: 'FEFC',
  Votos: 'Vot',
  Eleição: 'Elei',
};

function fmtRatio(val) {
  return Number.isFinite(val) && val > 0 ? `${val.toFixed(2).replace('.', ',')}×` : '0,00×';
}

function fmtSaldo(val) {
  if (!Number.isFinite(val)) return '—';
  return `${val >= 0 ? '+' : '−'}${Math.abs(val).toFixed(1).replace('.', ',')} p.p.`;
}

export function leakIntensityFill(row) {
  if (!row || !row.validSample || !Number.isFinite(row.leakCount)) {
    return { fill: '#D7E3DD', textColor: '#3D524A', stroke: 'rgba(255,255,255,0.75)' };
  }
  if (row.leakCount === 0) {
    return { fill: '#E6EEEA', textColor: SEMANTIC_PALETTE.ink, stroke: 'rgba(255,255,255,0.75)' };
  }
  if (row.leakCount >= 4) {
    return { fill: SEMANTIC_PALETTE.highlightInk, textColor: SEMANTIC_PALETTE.ink, stroke: 'rgba(255, 255, 255, 0.65)' };
  }
  if (row.leakCount === 3) {
    return { fill: SEMANTIC_PALETTE.votesStage, textColor: SEMANTIC_PALETTE.ink, stroke: 'rgba(255, 255, 255, 0.7)' };
  }
  if (row.leakCount === 2) {
    return { fill: SEMANTIC_PALETTE.highlight, textColor: SEMANTIC_PALETTE.ink, stroke: 'rgba(255, 255, 255, 0.75)' };
  }
  return { fill: '#FEF3C7', textColor: SEMANTIC_PALETTE.ink, stroke: 'rgba(255, 255, 255, 0.85)' };
}

export const ATO5_STEPS = [
  {
    index: 0,
    badge: 'Razão da Mediana de Receita (F÷M)',
    title: 'Mediana de receita feminina fica abaixo da masculina em parte dos estados',
    buildTitle: (geoData) => {
      const n = geoData?.leakSummary?.med ?? 0;
      const tot = geoData?.eligibleCount ?? 27;
      return n > 0
        ? `Em ${n} de ${tot} estados, a mediana de receita feminina fica abaixo da masculina (< 1,00×)`
        : `Nenhum dos ${tot} estados tem mediana de receita feminina abaixo da masculina`;
    },
    metricKey: 'medRatio',
    rankKey: 'medRank',
    leakKey: 'leakMed',
    isLeakSummary: false,
    formatVal: (v) => fmtRatio(v),
    shortVal: (v) => fmtRatio(v),
    legendLeak: () => 'Vazou (< 1,00×)',
    legendOk: () => 'Não vazou (≥ 1,00×)',
  },
  {
    index: 1,
    badge: 'Proporcionalidade do FEFC',
    title: 'Repasse do FEFC às mulheres fica abaixo da sua fatia nas chapas em parte dos estados',
    buildTitle: (geoData) => {
      const n = geoData?.leakSummary?.fefc ?? 0;
      const tot = geoData?.eligibleCount ?? 27;
      return n > 0
        ? `Em ${n} de ${tot} estados, o repasse do FEFC às mulheres fica abaixo da sua fatia nas chapas (< 0 p.p.)`
        : `Em todos os ${tot} estados, o repasse do FEFC acompanha a fatia feminina nas chapas`;
    },
    metricKey: 'fefcSaldo',
    rankKey: 'fefcRank',
    leakKey: 'leakFefc',
    isLeakSummary: false,
    formatVal: (v) => fmtSaldo(v),
    shortVal: (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')} p.p.`,
    legendLeak: () => 'Vazou (< 0,0 p.p.)',
    legendOk: () => 'Não vazou (≥ 0,0 p.p.)',
  },
  {
    index: 2,
    badge: 'Razão da Mediana de Votos (F÷M)',
    title: 'Mediana de votos feminina cai abaixo da razão nacional na maior parte do país',
    buildTitle: (geoData) => {
      const n = geoData?.leakSummary?.votes ?? 0;
      const tot = geoData?.eligibleCount ?? 27;
      const ref = fmtRatio(geoData?.national?.votesRatio);
      return `Em ${n} de ${tot} estados, a razão da mediana de votos (F÷M) fica abaixo da marca nacional (${ref})`;
    },
    metricKey: 'votesRatio',
    rankKey: 'votesRank',
    leakKey: 'leakVotes',
    isLeakSummary: false,
    formatVal: (v) => fmtRatio(v),
    shortVal: (v) => fmtRatio(v),
    legendLeak: (nat) => `Vazou (< ${fmtRatio(nat?.votesRatio)} nacional)`,
    legendOk: (nat) => `Não vazou (≥ ${fmtRatio(nat?.votesRatio)})`,
  },
  {
    index: 3,
    badge: 'Razão da Taxa de Eleição (F÷M)',
    title: 'Conversão relativa em cadeiras (F÷M) fica abaixo da razão nacional na maioria dos estados',
    buildTitle: (geoData) => {
      const n = geoData?.leakSummary?.eleicao ?? 0;
      const tot = geoData?.eligibleCount ?? 27;
      const ref = fmtRatio(geoData?.national?.elRateRatio);
      return `Em ${n} de ${tot} estados, a razão da taxa de eleição (F÷M) fica abaixo da marca nacional (${ref})`;
    },
    metricKey: 'elRateRatio',
    rankKey: 'elRateRank',
    leakKey: 'leakEleicao',
    isLeakSummary: false,
    formatVal: (v) => fmtRatio(v),
    shortVal: (v) => fmtRatio(v),
    legendLeak: (nat) => `Vazou (< ${fmtRatio(nat?.elRateRatio)} nacional)`,
    legendOk: (nat) => `Não vazou (≥ ${fmtRatio(nat?.elRateRatio)})`,
  },
  {
    index: 4,
    badge: 'Etapas com Vazamento (0 a 4)',
    title: 'A quase totalidade dos estados vaza em ao menos uma das 4 etapas',
    buildTitle: (geoData) => {
      const ls = geoData?.leakSummary || { anyLeak: 0, noLeak: 0, byCount: {} };
      const tot = geoData?.eligibleCount ?? 27;
      const c4 = ls.byCount?.[4] || 0;
      const c3Plus = (ls.byCount?.[3] || 0) + c4;
      const tail = c4 > 0
        ? `${c4} falha${c4 === 1 ? '' : 'm'} nas 4 etapas`
        : `${c3Plus} falha${c3Plus === 1 ? '' : 'm'} em 3+ etapas`;
      return `${ls.anyLeak} de ${tot} estados vazam em ao menos 1 etapa — ${tail} e só ${ls.noLeak} não vaza${ls.noLeak === 1 ? '' : 'm'}`;
    },
    metricKey: 'leakCount',
    rankKey: null,
    leakKey: null,
    isLeakSummary: true,
    formatVal: (v) => `${v ?? 0}/4 etapas`,
    shortVal: (v) => `${v ?? 0}/4`,
    legendLeak: () => 'Vazou',
    legendOk: () => 'Sem vazamento',
  },
];

function sortedForStep(rows, stepMeta) {
  const eligible = rows.filter((r) => r.validSample);
  if (stepMeta.isLeakSummary) {
    return [...eligible].sort((a, b) => ((b.leakCount || 0) - (a.leakCount || 0)) || a.uf.localeCompare(b.uf));
  }
  return [...eligible].sort((a, b) => (b[stepMeta.metricKey] - a[stepMeta.metricKey]) || a.uf.localeCompare(b.uf));
}

function buildStateTooltipCard(d, stepIdx, geoData) {
  const name = UF_NAMES[d.uf] || d.uf;
  const region = UF_REGIONS[d.uf] || '';
  const totalUfs = geoData?.eligibleCount || 27;
  const nat = geoData?.national || {};

  const metricRows = [
    {
      idx: 0,
      label: '1. Mediana Receita (F÷M)',
      val: fmtRatio(d.medRatio),
      rank: d.medRank,
      leak: d.leakMed,
      sub: `F: ${fmtCompactBrl(d.medF)} · M: ${fmtCompactBrl(d.medM)} · corte < 1,00×`,
    },
    {
      idx: 1,
      label: '2. Prop. FEFC (saldo)',
      val: fmtSaldo(d.fefcSaldo),
      rank: d.fefcRank,
      leak: d.leakFefc,
      sub: 'corte < 0,0 p.p.',
    },
    {
      idx: 2,
      label: '3. Mediana Votos (F÷M)',
      val: fmtRatio(d.votesRatio),
      rank: d.votesRank,
      leak: d.leakVotes,
      sub: `F: ${fmtInt(d.medVotosF)} · M: ${fmtInt(d.medVotosM)} · nac.: ${fmtRatio(nat.votesRatio)}`,
    },
    {
      idx: 3,
      label: '4. Taxa Eleição (F÷M)',
      val: fmtRatio(d.elRateRatio),
      rank: d.elRateRank,
      leak: d.leakEleicao,
      sub: `F: ${fmtPct(d.elRateF)} · M: ${fmtPct(d.elRateM)} · nac.: ${fmtRatio(nat.elRateRatio)}`,
    },
  ];

  const leakBadge = !d.validSample
    ? 'Amostra reduzida'
    : (d.leakCount === 0
        ? 'Sem vazamento (0/4)'
        : `Vazou em ${d.leakCount}/4 etapa${d.leakCount === 1 ? '' : 's'}`);

  return buildTooltipCard({
    title: `${name} (${d.uf}) · ${region}`,
    badge: leakBadge,
    badgeTone: !d.validSample ? 'neutral' : (d.leakCount === 0 ? 'above' : 'below'),
    rows: metricRows.map((r) => ({
      label: r.label,
      value: `${r.val}${r.leak ? ' · vazou' : ''}${r.rank ? ` (#${r.rank}/${totalUfs})` : ''}`,
      sub: r.sub,
      focus: stepIdx === 4 ? r.leak : r.idx === stepIdx,
    })),
    hint: d.leakStages?.length
      ? `Etapas com vazamento: ${d.leakStages.join(', ')} · Clique para comparar no Passo 5`
      : 'Nenhuma etapa com vazamento · Clique para comparar no Passo 5',
  });
}

/**
 * Renderiza o conteúdo dinâmico dos 5 cards narrativos do Ato 5,
 * mantendo o Comparador por Estado (recolhido por padrão) no Passo 5.
 */
export function renderAto5StepCards(container, geoData, {
  activeStep = 0,
  prevStep = activeStep,
  selectedUF = '',
  compareUfA = '',
  compareUfB = '',
  onChangeCompare = null,
} = {}) {
  if (!container || !geoData) return;
  container.__ato5Handlers = { onChangeCompare };
  const rows = geoData.rows || [];
  const byUf = new Map(rows.map((r) => [r.uf, r]));
  const eligible = rows
    .filter((r) => r.validSample)
    .sort((a, b) => ((b.leakCount || 0) - (a.leakCount || 0)) || a.uf.localeCompare(b.uf));

  const defaultA = eligible[0]?.uf || 'MS';
  const defaultB = (selectedUF && selectedUF !== defaultA && byUf.has(selectedUF))
    ? selectedUF
    : (eligible[eligible.length - 1]?.uf || eligible[1]?.uf || 'SE');
  const ufA = byUf.has(compareUfA) ? compareUfA : defaultA;
  let ufB = byUf.has(compareUfB) ? compareUfB : defaultB;
  if (ufB === ufA && eligible.length >= 2) {
    ufB = eligible.find((r) => r.uf !== ufA)?.uf || ufB;
  }

  const rowDigest = rows.map((r) => `${r.uf}:${r.leakCount}:${r.medRatio}:${r.fefcSaldo}:${r.votesRatio}:${r.elRateRatio}`).join(';');
  const dataSig = `${geoData.year}|${geoData.cargo}|${geoData.party || ''}|${geoData.eligibleCount}|${ufA}|${ufB}|${rowDigest}`;
  const needsRebuild = container.dataset.ato5Sig !== dataSig;

  if (needsRebuild) {
    container.dataset.ato5Sig = dataSig;
    const nat = geoData.national || {};
    const ls = geoData.leakSummary || { med: 0, fefc: 0, votes: 0, eleicao: 0, byCount: {}, anyLeak: 0, noLeak: 0 };

    ATO5_STEPS.forEach((step, sIdx) => {
      const card = container.querySelector(`.step-card[data-step="${sIdx}"]`);
      if (!card) return;

      const prevCompOpen = card.querySelector('.ato5-collapse-comp')?.open || false;
      let dynamicHtml = '';

      if (sIdx === 0) {
        dynamicHtml = `<div class="ato5-step-stat"><strong>${ls.med} de ${geoData.eligibleCount} UFs</strong> vazam nesta etapa (razão &lt; 1,00× em ${geoData.year}).</div>`;
      } else if (sIdx === 1) {
        dynamicHtml = `<div class="ato5-step-stat"><strong>${ls.fefc} de ${geoData.eligibleCount} UFs</strong> vazam nesta etapa (saldo do FEFC &lt; 0,0 p.p. em ${geoData.year}).</div>`;
      } else if (sIdx === 2) {
        dynamicHtml = `<div class="ato5-step-stat">Referência nacional (${geoData.year}): <strong>${fmtRatio(nat.votesRatio)}</strong> (mediana ${fmtInt(nat.medVotosF)} F vs. ${fmtInt(nat.medVotosM)} M). <strong>${ls.votes} de ${geoData.eligibleCount} UFs</strong> ficam abaixo e vazam nesta etapa.</div>`;
      } else if (sIdx === 3) {
        dynamicHtml = `<div class="ato5-step-stat">Referência nacional (${geoData.year}): <strong>${fmtRatio(nat.elRateRatio)}</strong> (taxa ${fmtPct(nat.elRateF)} F vs. ${fmtPct(nat.elRateM)} M). <strong>${ls.eleicao} de ${geoData.eligibleCount} UFs</strong> ficam abaixo e vazam nesta etapa.</div>`;
      } else if (step.isLeakSummary) {
        const dA = byUf.get(ufA) || eligible[0];
        const dB = byUf.get(ufB) || eligible[1] || eligible[0];
        const totalElig = Math.max(1, geoData.eligibleCount || eligible.length);
        const bc = ls.byCount || {};

        const optsHtml = (cur) => eligible
          .map((r) => `<option value="${r.uf}"${r.uf === cur ? ' selected' : ''}>${r.uf} — ${UF_NAMES[r.uf] || r.uf} (${r.leakCount}/4)</option>`)
          .join('');

        const compMetrics = dA && dB ? [
          {
            label: 'Mediana Receita (F÷M)',
            aVal: fmtRatio(dA.medRatio),
            aLeak: dA.leakMed,
            bVal: fmtRatio(dB.medRatio),
            bLeak: dB.leakMed,
          },
          {
            label: 'Prop. FEFC (p.p.)',
            aVal: fmtSaldo(dA.fefcSaldo),
            aLeak: dA.leakFefc,
            bVal: fmtSaldo(dB.fefcSaldo),
            bLeak: dB.leakFefc,
          },
          {
            label: 'Mediana Votos (F÷M)',
            aVal: fmtRatio(dA.votesRatio),
            aLeak: dA.leakVotes,
            bVal: fmtRatio(dB.votesRatio),
            bLeak: dB.leakVotes,
          },
          {
            label: 'Taxa Eleição (F÷M)',
            aVal: fmtRatio(dA.elRateRatio),
            aLeak: dA.leakEleicao,
            bVal: fmtRatio(dB.elRateRatio),
            bLeak: dB.leakEleicao,
          },
          {
            label: 'Etapas com vazamento',
            aVal: `${dA.leakCount}/4`,
            aLeak: (dA.leakCount || 0) > 0,
            bVal: `${dB.leakCount}/4`,
            bLeak: (dB.leakCount || 0) > 0,
          },
        ] : [];

        const n4 = bc[4] || 0;
        dynamicHtml = `
          <div class="ato5-crit-summary">
            <div><strong>Resumo (${geoData.year}):</strong> ${n4} ${n4 === 1 ? 'UF vaza' : 'UFs vazam'} em 4/4 · ${bc[3] || 0} em 3/4 · ${bc[2] || 0} em 2/4 · ${bc[1] || 0} em 1/4 · ${bc[0] || 0} sem vazamento.</div>
          </div>
          <details class="ato5-collapse ato5-collapse-comp">
            <summary>Comparador por Estado (de ${totalElig} UFs)</summary>
            <div class="ato5-comparator">
              <div class="ato5-comparator-selects">
                <select class="ato5-comp-select" id="ato5-comp-a" aria-label="Selecionar primeiro estado para comparação">${optsHtml(ufA)}</select>
                <span class="ato5-comp-vs">vs.</span>
                <select class="ato5-comp-select" id="ato5-comp-b" aria-label="Selecionar segundo estado para comparação">${optsHtml(ufB)}</select>
              </div>
              <table class="ato5-comp-table">
                <thead>
                  <tr>
                    <th>Indicador</th>
                    <th>${dA?.uf || '—'}</th>
                    <th>${dB?.uf || '—'}</th>
                  </tr>
                </thead>
                <tbody>
                  ${compMetrics.map((m) => `
                    <tr>
                      <td>${m.label}</td>
                      <td><strong class="${m.aLeak ? 'is-leak-val' : ''}">${m.aVal}</strong></td>
                      <td><strong class="${m.bLeak ? 'is-leak-val' : ''}">${m.bVal}</strong></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </details>
        `;
      }

      let slot = card.querySelector('.ato5-card-dynamic');
      if (!dynamicHtml) {
        if (slot) slot.remove();
        return;
      }
      if (!slot) {
        slot = document.createElement('div');
        slot.className = 'ato5-card-dynamic';
        card.appendChild(slot);
      }
      slot.innerHTML = dynamicHtml;

      const compEl = slot.querySelector('.ato5-collapse-comp');
      if (compEl && prevCompOpen) compEl.open = true;

      if (step.isLeakSummary) {
        const selA = slot.querySelector('#ato5-comp-a');
        const selB = slot.querySelector('#ato5-comp-b');
        selA?.addEventListener('change', (e) => container.__ato5Handlers?.onChangeCompare?.(e.target.value, selB?.value || ufB));
        selB?.addEventListener('change', (e) => container.__ato5Handlers?.onChangeCompare?.(selA?.value || ufA, e.target.value));
      }
    });
  }

  if (shouldAnimate() && (activeStep !== prevStep || needsRebuild)) {
    const activeCard = container.querySelector(`.step-card[data-step="${activeStep}"]`);
    const dyn = activeCard?.querySelector('.ato5-card-dynamic');
    if (dyn) {
      if (container.__ato5CardTl) container.__ato5CardTl.kill();
      container.__ato5CardTl = gsap.fromTo(
        dyn,
        { y: 6, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.28, ease: 'power2.out', clearProps: 'transform,opacity' },
      );
    }
  }
}

/**
 * Renderiza o Mapa Geográfico Real do Brasil (data/br_uf.json) nos 5 passos do Ato 5:
 * Passos 1–4: mapa binário em 2 cores (Amarelo #F8DF4F = vazou; Cinza #E6EEEA = não vazou).
 * Passo 5: intensidade de vazamentos (0 a 4 etapas em escala âmbar) + lista ordenada de 4/4 até 0/4.
 */
export function renderAto5MapStage(
  mapContainer,
  calloutsContainer,
  brUfGeo,
  geoData,
  {
    step = 0,
    prevStep = step,
    width = 480,
    hoveredUF = null,
    selectedUF = '',
    rankingExpanded = false,
    onHoverUF = null,
    onSelectUF = null,
    onClearUF = null,
    onToggleRanking = null,
  } = {},
) {
  if (!mapContainer || !brUfGeo || !geoData) return;

  const svgW = Math.max(320, width);
  const svgH = Math.round(svgW * 0.9);
  const clampedStep = Math.max(0, Math.min(ATO5_STEPS.length - 1, step));
  const stepMeta = ATO5_STEPS[clampedStep];
  const rows = geoData.rows || [];
  const byUf = new Map(rows.map((r) => [r.uf, r]));

  const geoSig = `${svgW}|${geoData.year}|${geoData.cargo}|${geoData.party || ''}`;
  let st = mapContainer.__ato5State;
  const isFreshMount = !st || st.geoSig !== geoSig || !mapContainer.querySelector('svg.ato5-map-svg');

  if (isFreshMount) {
    if (st?.tl) st.tl.kill();
    mapContainer.innerHTML = '';

    const mapRight = svgW - 18;
    const projection = d3.geoMercator().fitExtent([[10, 10], [mapRight - 14, svgH - 12]], brUfGeo);
    const pathGen = d3.geoPath(projection);

    const tipCtrl = createChartTooltip(mapContainer, { wrapClass: 'ato5-map-wrap' });
    const svg = d3.select(tipCtrl.wrap).append('svg')
      .attr('class', 'h9-map-svg ato5-map-svg')
      .attr('viewBox', `0 0 ${svgW} ${svgH}`)
      .attr('width', svgW)
      .attr('height', svgH)
      .attr('role', 'img')
      .attr('aria-label', `Mapa geográfico das 27 UFs: ${stepMeta.badge}`)
      .style('font-family', 'Inter, system-ui, sans-serif');

    const polyLayer = svg.append('g').attr('class', 'ato5-poly-layer');
    const labelLayer = svg.append('g').attr('class', 'ato5-label-layer').style('pointer-events', 'none');

    const polyEls = new Map();
    const labelEls = new Map();

    st = {
      geoSig,
      svg,
      tipCtrl,
      polyEls,
      labelEls,
      currentStep: clampedStep,
      prevStep: clampedStep,
      currentData: geoData,
      byUf,
      selectedUF,
      tl: null,
      onHoverUF,
      onSelectUF,
      onClearUF,
    };
    mapContainer.__ato5State = st;

    svg.on('click', (evt) => {
      if (st.selectedUF && !evt.target.closest('.ato5-state-path') && st.onClearUF) {
        st.onClearUF();
      }
    });

    brUfGeo.features.forEach((feat) => {
      const uf = IBGE_TO_UF[String(feat.properties.codarea)];
      if (!uf) return;
      const centroid = pathGen.centroid(feat);

      const p = polyLayer.append('path')
        .datum(feat)
        .attr('d', pathGen)
        .attr('data-uf', uf)
        .attr('class', 'ato5-state-path')
        .attr('fill', '#E6EEEA')
        .attr('stroke', '#B9CAC2')
        .attr('stroke-width', 0.9)
        .attr('stroke-linejoin', 'round')
        .style('cursor', 'pointer');
      polyEls.set(uf, p.node());

      if ((!COMPACT_SET.has(uf) || uf === 'DF') && Number.isFinite(centroid[0]) && Number.isFinite(centroid[1])) {
        if (uf === 'DF') {
          const lx = Math.round(svgW * 0.835);
          const ly = Math.round(centroid[1] + svgW * 0.028);
          const targetX = centroid[0] - lx;
          const targetY = centroid[1] - ly;
          const lineStartX = -4;
          const lineStartY = 0;
          const ang = Math.atan2(targetY - lineStartY, targetX - lineStartX);
          const tipX = targetX - Math.cos(ang) * 4;
          const tipY = targetY - Math.sin(ang) * 4;
          const headLen = 5.5;
          const p1x = tipX - headLen * Math.cos(ang - 0.48);
          const p1y = tipY - headLen * Math.sin(ang - 0.48);
          const p2x = tipX - headLen * Math.cos(ang + 0.48);
          const p2y = tipY - headLen * Math.sin(ang + 0.48);

          const lblG = labelLayer.append('g')
            .attr('class', 'ato5-df-callout')
            .attr('transform', `translate(${lx}, ${ly})`);
          lblG.append('line')
            .attr('class', 'ato5-df-arrow-line')
            .attr('x1', lineStartX)
            .attr('y1', lineStartY)
            .attr('x2', tipX)
            .attr('y2', tipY)
            .attr('stroke', SEMANTIC_PALETTE.ink)
            .attr('stroke-width', 1.35)
            .attr('stroke-linecap', 'round');
          lblG.append('polygon')
            .attr('class', 'ato5-df-arrow-head')
            .attr('points', `${tipX.toFixed(1)},${tipY.toFixed(1)} ${p1x.toFixed(1)},${p1y.toFixed(1)} ${p2x.toFixed(1)},${p2y.toFixed(1)}`)
            .attr('fill', SEMANTIC_PALETTE.ink);
          lblG.append('circle')
            .attr('cx', targetX)
            .attr('cy', targetY)
            .attr('r', 2.4)
            .attr('fill', SEMANTIC_PALETTE.ink)
            .attr('stroke', '#FFFFFF')
            .attr('stroke-width', 0.8);
          const ufTxt = lblG.append('text')
            .attr('class', 'ato5-lbl-uf')
            .attr('text-anchor', 'start')
            .attr('x', 0)
            .attr('dy', '3')
            .attr('font-size', svgW < 380 ? 8.8 : 10)
            .attr('font-weight', 800)
            .attr('fill', SEMANTIC_PALETTE.ink)
            .attr('paint-order', 'stroke')
            .attr('stroke', 'rgba(255,255,255,0.95)')
            .attr('stroke-width', 3)
            .text('DF');
          labelEls.set(uf, { g: lblG.node(), uf: ufTxt.node(), isCallout: true });
        } else {
          const lblG = labelLayer.append('g')
            .attr('transform', `translate(${centroid[0]}, ${centroid[1]})`);
          const ufTxt = lblG.append('text')
            .attr('class', 'ato5-lbl-uf')
            .attr('text-anchor', 'middle')
            .attr('dy', '3')
            .attr('font-size', svgW < 380 ? 8.5 : 9.5)
            .attr('font-weight', 700)
            .attr('fill', SEMANTIC_PALETTE.ink)
            .attr('paint-order', 'stroke')
            .attr('stroke', 'rgba(255,255,255,0.75)')
            .attr('stroke-width', 2)
            .text(uf);
          labelEls.set(uf, { g: lblG.node(), uf: ufTxt.node(), isCallout: false });
        }
      }

      const node = p.node();
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button');
      bindTooltipEvents(node, tipCtrl, () => {
        const curD = st.byUf.get(uf);
        return curD ? buildStateTooltipCard(curD, st.currentStep, st.currentData) : '';
      }, {
        focusable: true,
        onEnter: () => { if (st.onHoverUF) st.onHoverUF(uf); },
        onLeave: () => { if (st.onHoverUF) st.onHoverUF(null); },
      });

      p.on('click', (evt) => {
        evt.stopPropagation();
        if (st.onSelectUF) st.onSelectUF(uf);
      });
      p.on('keydown', (evt) => {
        if (evt.key === 'Enter' || evt.key === ' ') {
          evt.preventDefault();
          if (st.onSelectUF) st.onSelectUF(uf);
        }
      });
    });
  }

  st.currentStep = clampedStep;
  st.prevStep = prevStep;
  st.currentData = geoData;
  st.byUf = byUf;
  st.selectedUF = selectedUF;
  st.onHoverUF = onHoverUF;
  st.onSelectUF = onSelectUF;
  st.onClearUF = onClearUF;
  st.svg.attr('aria-label', `Mapa geográfico das 27 UFs: ${stepMeta.badge}`);

  const animate = shouldAnimate();
  const focusUF = hoveredUF || selectedUF;

  if (clampedStep !== prevStep) st.tipCtrl.hide();
  if (st.tl) st.tl.kill();
  const tl = gsap.timeline();
  st.tl = tl;

  rows.forEach((d) => {
    const uf = d.uf;
    const polyNode = st.polyEls.get(uf);
    if (!polyNode) return;

    let targetFill;
    let textColor;
    let textStroke;
    let baseStroke = '#B9CAC2';

    if (stepMeta.isLeakSummary) {
      const ls = leakIntensityFill(d);
      targetFill = ls.fill;
      textColor = ls.textColor;
      textStroke = ls.stroke;
      baseStroke = d.leakCount > 0 ? SEMANTIC_PALETTE.highlightText : '#B9CAC2';
    } else {
      const isLeak = Boolean(stepMeta.leakKey && d[stepMeta.leakKey]);
      targetFill = isLeak ? SEMANTIC_PALETTE.highlight : '#E6EEEA';
      textColor = SEMANTIC_PALETTE.ink;
      textStroke = isLeak ? 'rgba(255, 255, 255, 0.7)' : 'rgba(255,255,255,0.75)';
      baseStroke = isLeak ? SEMANTIC_PALETTE.highlightInk : '#B9CAC2';
    }

    const isFocused = focusUF && focusUF === uf;
    const isDimmed = Boolean(focusUF && focusUF !== uf);
    const targetOpacity = isDimmed ? 0.38 : 1;
    const targetStroke = isFocused ? SEMANTIC_PALETTE.ink : baseStroke;
    const targetStrokeW = isFocused ? 2.4 : 0.95;

    const ariaDetail = stepMeta.isLeakSummary
      ? (d.leakCount === 0 ? 'Sem vazamento (0/4)' : `Vazou em ${d.leakCount} de 4 etapas (${d.leakStages.join(', ')})`)
      : `${stepMeta.formatVal(d[stepMeta.metricKey])}${d[stepMeta.leakKey] ? ' · vazou' : ' · não vazou'}`;
    polyNode.setAttribute('aria-label', `${UF_NAMES[uf] || uf}: ${ariaDetail}`);
    polyNode.style.fillOpacity = '';

    if (animate) {
      tl.to(polyNode, {
        attr: { fill: targetFill, 'fill-opacity': targetOpacity, stroke: targetStroke, 'stroke-width': targetStrokeW },
        duration: 0.36,
        ease: 'power2.inOut',
      }, 0);
    } else {
      polyNode.setAttribute('fill', targetFill);
      polyNode.setAttribute('fill-opacity', String(targetOpacity));
      polyNode.setAttribute('stroke', targetStroke);
      polyNode.setAttribute('stroke-width', String(targetStrokeW));
    }

    const lbl = st.labelEls.get(uf);
    if (lbl) {
      lbl.uf.setAttribute('dy', '3');
      lbl.uf.setAttribute('fill', lbl.isCallout ? SEMANTIC_PALETTE.ink : textColor);
      lbl.uf.setAttribute('stroke', lbl.isCallout ? 'rgba(255,255,255,0.92)' : textStroke);
      lbl.g.style.opacity = isDimmed ? '0.38' : '1';
    }
  });

  if (calloutsContainer) {
    const rankHead = document.getElementById('ato5-ranking-head');
    const toggleBtn = document.getElementById('ato5-ranking-toggle');
    const orderedRows = sortedForStep(rows, stepMeta);
    const showAll = Boolean(rankingExpanded);
    const visibleRows = showAll ? orderedRows : orderedRows.slice(0, 10);

    if (rankHead) {
      if (stepMeta.isLeakSummary) {
        rankHead.textContent = showAll || orderedRows.length <= 10
          ? `Vazamentos por Estado (${orderedRows.length} UFs)`
          : `Vazamentos · Top 10 de ${orderedRows.length} UFs`;
      } else {
        rankHead.textContent = showAll || orderedRows.length <= 10
          ? `Ranking · ${stepMeta.badge} (${orderedRows.length})`
          : `Ranking · Top 10 de ${orderedRows.length}`;
      }
    }

    calloutsContainer.classList.toggle('is-expanded', showAll);

    if (visibleRows.length === 0) {
      calloutsContainer.innerHTML = '<p class="chart-empty">Sem estados com amostra válida neste recorte.</p>';
    } else if (stepMeta.isLeakSummary) {
      calloutsContainer.innerHTML = visibleRows.map((d) => {
        const uf = d.uf;
        const isFocused = focusUF === uf;
        const cls = [
          'ato5-callout-pill',
          'is-summary-row',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        const stageChips = d.leakStages.length > 0
          ? d.leakStages.map((s) => `<span class="ato5-leak-chip">${STAGE_SHORT[s] || s}</span>`).join('')
          : '<span class="ato5-leak-chip is-none">Sem vazam.</span>';

        return `
          <button
            type="button"
            class="${cls}"
            data-uf="${uf}"
            data-leak-count="${d.leakCount}"
            aria-pressed="${selectedUF === uf ? 'true' : 'false'}"
            aria-label="${UF_NAMES[uf] || uf} (${uf}): ${d.leakCount} de 4 etapas com vazamento${d.leakStages.length ? ` (${d.leakStages.join(', ')})` : ''}"
          >
            <span class="ato5-callout-left">
              <strong>${uf}</strong>
              <span class="ato5-leak-chips">${stageChips}</span>
            </span>
            <span class="ato5-crit-count">${d.leakCount}/4</span>
          </button>
        `;
      }).join('');
    } else {
      calloutsContainer.innerHTML = visibleRows.map((d, idx) => {
        const uf = d.uf;
        const stepRank = d[stepMeta.rankKey] || (idx + 1);
        const isLeak = Boolean(stepMeta.leakKey && d[stepMeta.leakKey]);
        const isFocused = focusUF === uf;

        const cls = [
          'ato5-callout-pill',
          isLeak ? 'is-leak' : '',
          isFocused ? 'is-focused' : '',
        ].filter(Boolean).join(' ');

        return `
          <button
            type="button"
            class="${cls}"
            data-uf="${uf}"
            data-is-leak="${isLeak ? '1' : '0'}"
            aria-pressed="${selectedUF === uf ? 'true' : 'false'}"
            aria-label="#${stepRank} ${UF_NAMES[uf] || uf} (${uf}): ${stepMeta.formatVal(d[stepMeta.metricKey])}${isLeak ? ' (vazou)' : ''}"
          >
            <span class="ato5-callout-left">
              <span class="ato5-callout-pos">#${stepRank}</span>
              <strong>${uf}</strong>
              ${isLeak ? '<span class="ato5-leak-tag">vazou</span>' : ''}
            </span>
            <span class="ato5-callout-val tabular">${stepMeta.shortVal(d[stepMeta.metricKey])}</span>
          </button>
        `;
      }).join('');
    }

    if (toggleBtn) {
      const canExpand = orderedRows.length > 10;
      toggleBtn.hidden = !canExpand;
      toggleBtn.setAttribute('aria-expanded', showAll ? 'true' : 'false');
      toggleBtn.textContent = showAll
        ? 'Recolher para Top 10 ↑'
        : `Ver todos (${orderedRows.length}) ↓`;
      toggleBtn.onclick = () => {
        if (onToggleRanking) onToggleRanking();
      };
    }

    calloutsContainer.querySelectorAll('.ato5-callout-pill').forEach((btn) => {
      const uf = btn.dataset.uf;
      const d = byUf.get(uf);
      if (!d) return;
      bindTooltipEvents(btn, st.tipCtrl, () => buildStateTooltipCard(d, st.currentStep, st.currentData), {
        focusable: true,
        onEnter: () => { if (st.onHoverUF) st.onHoverUF(uf); },
        onLeave: () => { if (st.onHoverUF) st.onHoverUF(null); },
      });
      btn.addEventListener('click', (evt) => {
        evt.stopPropagation();
        if (st.onSelectUF) st.onSelectUF(uf);
      });
    });
  }
}

export function highlightAto5UF(mapContainer, calloutsContainer, _stepsContainer, targetUF) {
  const st = mapContainer?.__ato5State;
  const stepMeta = ATO5_STEPS[st?.currentStep ?? 0];
  if (mapContainer) {
    let focusedPoly = null;
    mapContainer.querySelectorAll('.ato5-state-path').forEach((el) => {
      const uf = el.dataset.uf;
      const d = st?.byUf?.get(uf);
      const isLeak = stepMeta?.isLeakSummary
        ? Boolean(d && (d.leakCount || 0) > 0)
        : Boolean(d && stepMeta?.leakKey && d[stepMeta.leakKey]);
      const isTarget = Boolean(targetUF && uf === targetUF);
      el.style.fillOpacity = '';
      el.setAttribute('fill-opacity', !targetUF || isTarget ? '1' : '0.32');
      el.setAttribute('stroke', isTarget ? SEMANTIC_PALETTE.ink : (isLeak ? SEMANTIC_PALETTE.highlightInk : '#B9CAC2'));
      el.setAttribute('stroke-width', isTarget ? '2.5' : '0.95');
      if (isTarget) focusedPoly = el;
    });
    if (focusedPoly?.parentNode) {
      focusedPoly.parentNode.appendChild(focusedPoly);
    }
    if (st?.labelEls) {
      st.labelEls.forEach((lbl, uf) => {
        lbl.g.style.opacity = targetUF && uf !== targetUF ? '0.32' : '1';
      });
    }
  }
  if (calloutsContainer) {
    calloutsContainer.querySelectorAll('.ato5-callout-pill').forEach((el) => {
      const key = el.dataset.uf;
      el.classList.toggle('is-focused', targetUF === key);
      el.style.opacity = targetUF && targetUF !== key ? '0.55' : '1';
    });
  }
}
