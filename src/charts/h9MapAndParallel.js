import * as d3 from 'd3';
import gsap from 'gsap';
import { IBGE_TO_UF, UF_NAMES } from '../data.js';
import { SEMANTIC_PALETTE } from './palette.js';
import { shouldAnimate } from './motion.js';
import { bindTooltipEvents, buildTooltipCard, createChartTooltip, fmtCompactBrl, fmtPct } from './tooltip.js';

const UF_REGIONS = {
  AC: 'Norte', AP: 'Norte', AM: 'Norte', PA: 'Norte', RO: 'Norte', RR: 'Norte', TO: 'Norte',
  AL: 'Nordeste', BA: 'Nordeste', CE: 'Nordeste', MA: 'Nordeste', PB: 'Nordeste', PE: 'Nordeste', PI: 'Nordeste', RN: 'Nordeste', SE: 'Nordeste',
  DF: 'Centro-Oeste', GO: 'Centro-Oeste', MT: 'Centro-Oeste', MS: 'Centro-Oeste',
  ES: 'Sudeste', MG: 'Sudeste', RJ: 'Sudeste', SP: 'Sudeste',
  PR: 'Sul', RS: 'Sul', SC: 'Sul',
};

export const COMPACT_UFS = ['RN', 'PB', 'PE', 'AL', 'SE', 'DF', 'ES', 'RJ'];
const COMPACT_SET = new Set(COMPACT_UFS);

export const STAGE_STYLE = {
  'Urna (Votos)': {
    cls: 'is-votos',
    fill: '#F3C853',
    textColor: '#142620',
    stroke: 'rgba(255,255,255,0.78)',
    short: 'Votos',
    desc: 'Urna · Votos',
  },
  'Urna (Cadeiras)': {
    cls: 'is-cadeiras',
    fill: '#D946BE',
    textColor: '#FFFFFF',
    stroke: 'rgba(162, 28, 175, 0.5)',
    short: 'Cadeiras',
    desc: 'Urna · Cadeiras',
  },
  Dinheiro: {
    cls: 'is-dinheiro',
    fill: '#DC2626',
    textColor: '#FFFFFF',
    stroke: 'rgba(153, 27, 27, 0.55)',
    short: 'Dinheiro',
    desc: 'Dinheiro (FEFC)',
  },
  Papel: {
    cls: 'is-papel',
    fill: '#F8DF4F',
    textColor: '#142620',
    stroke: 'rgba(255,255,255,0.78)',
    short: 'Papel',
    desc: 'Papel (Cota 30%)',
  },
  Integridade: {
    cls: 'is-dinheiro',
    fill: '#DC2626',
    textColor: '#FFFFFF',
    stroke: 'rgba(153, 27, 27, 0.55)',
    short: 'Integrid.',
    desc: 'Integridade',
  },
  'Sem Vazamento Crítico': {
    cls: 'is-ok',
    fill: '#007D5B',
    textColor: '#FFFFFF',
    stroke: 'rgba(0, 90, 65, 0.5)',
    short: 'Paridade',
    desc: 'Sem Vazamento',
  },
  Inconclusivo: {
    cls: 'is-inc',
    fill: '#D7E3DD',
    textColor: '#3D524A',
    stroke: 'rgba(255,255,255,0.75)',
    short: 'Inconc.',
    desc: 'Inconclusivo',
  },
};

export function criticalIntensityFill(row) {
  if (!row || row.inconclusive) return { fill: '#D7E3DD', textColor: '#3D524A', stroke: 'rgba(255,255,255,0.75)' };
  if (row.bottleneck === 'Sem Vazamento Crítico' || row.criticalCount === 0) {
    return { fill: '#007D5B', textColor: '#FFFFFF', stroke: 'rgba(0, 90, 65, 0.5)' };
  }
  if (row.criticalCount >= 3) {
    return { fill: '#B91C1C', textColor: '#FFFFFF', stroke: 'rgba(127, 29, 29, 0.6)' };
  }
  if (row.criticalCount === 2) {
    return { fill: '#EA580C', textColor: '#FFFFFF', stroke: 'rgba(154, 52, 18, 0.5)' };
  }
  return { fill: '#FDBA74', textColor: '#142620', stroke: 'rgba(255, 255, 255, 0.85)' };
}

export const ATO5_STEPS = [
  {
    index: 0,
    badge: 'Top 3 Mulheres Eleitas',
    shortPill: '1. Top 3 Eleitas',
    title: 'Os três estados que mais elegeram mulheres seguem destacados em todo o roteiro',
    podiumHeader: 'Top 3 · % de Mulheres Eleitas (fixos nos 5 passos)',
    metricKey: 'eleitasPct',
    rankKey: 'eleitasRank',
    subPrefix: '',
    isDiscrete: false,
    isSynthesis: false,
    isCritical: false,
    formatVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}% eleitas`,
    shortVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}%`,
  },
  {
    index: 1,
    badge: 'Razão da Mediana (F÷M)',
    shortPill: '2. Razão Mediana',
    title: 'Ranking por razão da mediana de receita (Mulher ÷ Homem)',
    podiumHeader: 'Ranking · Razão da Mediana (F ÷ M)',
    metricKey: 'medRatio',
    rankKey: 'medRank',
    subPrefix: 'Med',
    isDiscrete: true,
    isSynthesis: false,
    isCritical: false,
    formatVal: (v) => fmtRatio(v),
    shortVal: (v) => fmtRatio(v),
  },
  {
    index: 2,
    badge: 'Proporcionalidade do FEFC',
    shortPill: '3. Prop. FEFC',
    title: 'Ranking por proporcionalidade do FEFC (saldo em p.p.)',
    podiumHeader: 'Ranking · Saldo do FEFC (p.p.)',
    metricKey: 'fefcSaldo',
    rankKey: 'fefcRank',
    subPrefix: 'FEFC',
    isDiscrete: true,
    isSynthesis: false,
    isCritical: false,
    formatVal: (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')} p.p.`,
    shortVal: (v) => `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(1).replace('.', ',')}`,
  },
  {
    index: 3,
    badge: 'Chapas Além do Piso (>33%)',
    shortPill: '4. Chapas >33%',
    title: 'Ranking por chapas além do piso legal (>33%)',
    podiumHeader: 'Ranking · Chapas > 33%',
    metricKey: 'pctGt33',
    rankKey: 'gt33Rank',
    subPrefix: '>33%',
    isDiscrete: true,
    isSynthesis: false,
    isCritical: false,
    formatVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}% >33%`,
    shortVal: (v) => `${Number(v || 0).toFixed(0)}%`,
  },
  {
    index: 4,
    badge: 'Síntese & Comparador',
    shortPill: '5. Síntese',
    title: 'Síntese & Comparador por Estado frente aos 3 líderes na urna',
    podiumHeader: 'Comparador direto entre estados',
    metricKey: 'eleitasPct',
    rankKey: 'eleitasRank',
    subPrefix: '',
    isDiscrete: true,
    isSynthesis: true,
    isCritical: false,
    formatVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}% eleitas`,
    shortVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}%`,
  },
  {
    index: 5,
    badge: 'Etapa Crítica de Vazamento',
    shortPill: '6. Etapa Crítica',
    title: 'Vazamento e Sem Vazamento por UF e por Partido (etapa principal e total de etapas críticas)',
    podiumHeader: 'Diagnóstico da etapa crítica por UF e Partido',
    metricKey: 'eleitasPct',
    rankKey: 'eleitasRank',
    subPrefix: '',
    isDiscrete: false,
    isSynthesis: false,
    isCritical: true,
    formatVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}% eleitas`,
    shortVal: (v) => `${Number(v || 0).toFixed(1).replace('.', ',')}%`,
  },
];

function sortedByMetric(rows, stepMeta) {
  const eligible = rows.filter((r) => (
    r.validSample
    && (stepMeta.metricKey !== 'eleitasPct' || r.elTot > 0)
    && (stepMeta.metricKey !== 'pctGt33' || r.slatesCount >= 2)
  ));
  return [...eligible].sort((a, b) => (b[stepMeta.metricKey] - a[stepMeta.metricKey]) || a.uf.localeCompare(b.uf));
}

function buildStateTooltipCard(d, stepIdx, eligibleCount) {
  const name = UF_NAMES[d.uf] || d.uf;
  const region = UF_REGIONS[d.uf] || '';
  const totalUfs = eligibleCount || 27;

  const metricRows = [
    {
      idx: 0,
      label: '1. Mulheres Eleitas',
      val: fmtPct(d.eleitasPct),
      rank: d.eleitasRank,
      sub: `${d.elF}/${d.elTot}`,
    },
    {
      idx: 1,
      label: '2. Razão da Mediana (F÷M)',
      val: fmtRatio(d.medRatio),
      rank: d.medRank,
      sub: `F: ${fmtCompactBrl(d.medF)} · M: ${fmtCompactBrl(d.medM)}`,
    },
    {
      idx: 2,
      label: '3. Prop. FEFC',
      val: `${d.fefcSaldo >= 0 ? '+' : '−'}${Math.abs(d.fefcSaldo).toFixed(1).replace('.', ',')} p.p.`,
      rank: d.fefcRank,
    },
    {
      idx: 3,
      label: '4. Chapas > 33%',
      val: fmtPct(d.pctGt33),
      rank: d.gt33Rank,
      sub: `${d.slatesCount} chapas`,
    },
  ];

  return buildTooltipCard({
    title: `${name} (${d.uf}) · ${region}`,
    badge: d.isTop3Eleitas ? `Top 3 Eleitas (#${d.top3Rank})` : (d.eleitasRank ? `#${d.eleitasRank}/${totalUfs} em eleitas` : 'Amostra reduzida'),
    badgeTone: d.isTop3Eleitas ? 'below' : (d.eleitasRank && d.eleitasRank <= 8 ? 'above' : 'neutral'),
    rows: metricRows.map((r) => ({
      label: r.label,
      value: r.rank ? `${r.val} (#${r.rank}/${totalUfs})` : r.val,
      sub: r.sub,
      focus: r.idx === stepIdx || d.isTop3Eleitas,
    })),
    hint: 'Clique no estado para fixar e comparar no Passo 5',
  });
}

function fmtRatio(val) {
  return Number.isFinite(val) && val > 0 ? `${val.toFixed(2).replace('.', ',')}×` : '—';
}

function buildCriticalTooltipCard(row, kind = 'uf', year = 2022) {
  const isUf = kind === 'uf';
  const title = isUf
    ? `${UF_NAMES[row.key] || row.key} (${row.key}) · ${UF_REGIONS[row.key] || ''}`
    : `Partido ${row.key} · ${year}`;
  const st = STAGE_STYLE[row.bottleneck] || STAGE_STYLE.Inconclusivo;
  const isClean = row.bottleneck === 'Sem Vazamento Crítico';
  const badgeTone = isClean ? 'above' : (row.inconclusive ? 'neutral' : 'below');
  const badgeText = row.inconclusive
    ? 'Inconclusivo'
    : (isClean
        ? 'Sem Vazamento'
        : `Vazamento (${row.criticalCount}/${row.evaluatedCount} · ${st.desc})`);
  const fefcSaldoStr = Number.isFinite(row.fefcSaldo)
    ? `${row.fefcSaldo >= 0 ? '+' : '−'}${Math.abs(row.fefcSaldo).toFixed(1).replace('.', ',')} p.p.`
    : '—';

  return buildTooltipCard({
    title,
    badge: badgeText,
    badgeTone,
    rows: [
      { label: 'Papel (Reg. F ÷ 30%)', value: `${fmtPct(row.inclusaoPct)} (${fmtRatio(row.inclusaoPct / 30)})`, focus: row.bottleneck === 'Papel' },
      { label: 'Dinheiro (Prop. FEFC)', value: `${fefcSaldoStr} (${fmtRatio(row.eqFefc)})`, focus: row.bottleneck === 'Dinheiro' },
      { label: 'Urna · Votos', value: fmtRatio(row.rendUrna), focus: row.bottleneck === 'Urna (Votos)' },
      { label: 'Urna · Cadeiras', value: fmtRatio(row.sucParl), focus: row.bottleneck === 'Urna (Cadeiras)' },
      { label: 'Integridade', value: row.finalRate >= 0.7 ? fmtPct(row.integridadePct) : 'Amostra PC parc.', focus: row.bottleneck === 'Integridade' },
    ],
    hint: isUf
      ? `${row.nApto} aptos · ${row.elTot} eleitos · críticas (<0,95): ${row.criticalStages?.join(', ') || 'nenhuma'}`
      : `Clique para filtrar por ${row.key} na página (${row.nApto} aptos)`,
  });
}

function discreteFillForRank(rank, totalEligible) {
  if (!rank || !totalEligible) return '#E6EEEA';
  const t = 1 - (rank - 1) / Math.max(1, totalEligible - 1);
  return d3.interpolateRgb('#EFF4F1', '#A8D3BE')(t);
}

/**
 * Renderiza os 6 cards narrativos do Ato 5 com Top 3 fixo, rankings discretos,
 * Síntese & Comparador recolhidos por padrão e transição para a Etapa Crítica.
 */
export function renderAto5StepCards(container, geoData, {
  activeStep = 0,
  prevStep = activeStep,
  selectedUF = '',
  compareUfA = '',
  compareUfB = '',
  critData = null,
  onHoverUF = null,
  onSelectUF = null,
  onChangeCompare = null,
} = {}) {
  if (!container || !geoData) return;
  container.__ato5Handlers = { onHoverUF, onSelectUF, onChangeCompare };
  const rows = geoData.rows || [];
  const byUf = new Map(rows.map((r) => [r.uf, r]));
  const top3 = geoData.top3Eleitas || [];
  const eligible = rows.filter((r) => r.validSample).sort((a, b) => (a.eleitasRank || 99) - (b.eleitasRank || 99) || a.uf.localeCompare(b.uf));

  const defaultA = top3[0]?.uf || eligible[0]?.uf || 'AP';
  const defaultB = (selectedUF && selectedUF !== defaultA && byUf.has(selectedUF))
    ? selectedUF
    : (top3[2]?.uf || top3[1]?.uf || eligible.find((r) => r.uf !== defaultA)?.uf || 'MA');
  const ufA = byUf.has(compareUfA) ? compareUfA : defaultA;
  let ufB = byUf.has(compareUfB) ? compareUfB : defaultB;
  if (ufB === ufA && eligible.length >= 2) {
    ufB = (top3.find((r) => r.uf !== ufA) || eligible.find((r) => r.uf !== ufA))?.uf || ufB;
  }

  const critDigest = critData
    ? Object.entries(critData.stageCounts || {}).map(([k, v]) => `${k}:${v}`).join(',')
    : '';
  const rowDigest = rows.map((r) => `${r.uf}:${r.eleitasPct}:${r.medF}:${r.pctGt33}`).join(';');
  const dataSig = `${geoData.year}|${geoData.cargo}|${geoData.party || ''}|${geoData.eligibleCount}|${top3.map((u) => u.uf).join(',')}|${ufA}|${ufB}|${rowDigest}|${critDigest}`;
  const needsRebuild = container.dataset.ato5Sig !== dataSig;

  if (needsRebuild) {
    container.dataset.ato5Sig = dataSig;

    ATO5_STEPS.forEach((step, sIdx) => {
      const card = container.querySelector(`.step-card[data-step="${sIdx}"]`);
      if (!card) return;

      const prevSynthOpen = card.querySelector('.ato5-collapse-synth')?.open || false;
      const prevCompOpen = card.querySelector('.ato5-collapse-comp')?.open || false;

      let dynamicHtml = '';

      if (sIdx === 0) {
        const cardsHtml = top3.map((d) => {
          const isSelected = selectedUF === d.uf;
          return `
            <button
              type="button"
              class="ato5-podium-card${isSelected ? ' is-selected' : ''}"
              data-podium-uf="${d.uf}"
              aria-pressed="${isSelected ? 'true' : 'false'}"
            >
              <span class="ato5-podium-rank${d.top3Rank === 1 ? ' is-first' : ''}">#${d.top3Rank}</span>
              <span class="ato5-podium-meta">
                <strong>${UF_NAMES[d.uf] || d.uf} <small>(${d.uf})</small></strong>
                <small>${UF_REGIONS[d.uf] || ''} · ${d.elF}/${d.elTot} cadeiras</small>
              </span>
              <span class="ato5-podium-vals tabular">
                <span class="ato5-val-pill">${step.formatVal(d.eleitasPct)}</span>
              </span>
            </button>
          `;
        }).join('');
        dynamicHtml = `
          <div class="ato5-podium-wrap">
            <div class="ato5-podium-head">${step.podiumHeader}</div>
            <div class="ato5-podium-list">${cardsHtml}</div>
          </div>
        `;
      } else if (step.isSynthesis) {
        const dA = byUf.get(ufA) || eligible[0];
        const dB = byUf.get(ufB) || eligible[1] || eligible[0];
        const totalElig = Math.max(1, geoData.eligibleCount || eligible.length);

        const summaryLines = top3.map((d) => (
          `${d.uf} (#${d.top3Rank} eleitas, ${d.eleitasPct.toFixed(1).replace('.', ',')}%): Mediana #${d.medRank || '—'}, FEFC #${d.fefcRank || '—'}, >33% #${d.gt33Rank || '—'}`
        )).join(' · ');

        const optsHtml = (cur) => rows
          .filter((r) => r.validSample)
          .sort((a, b) => (a.eleitasRank || 99) - (b.eleitasRank || 99) || a.uf.localeCompare(b.uf))
          .map((r) => `<option value="${r.uf}"${r.uf === cur ? ' selected' : ''}>${r.uf} — ${UF_NAMES[r.uf] || r.uf}${r.isTop3Eleitas ? ` (★#${r.top3Rank})` : ''}</option>`)
          .join('');

        const compMetrics = dA && dB ? [
          { label: 'Mulheres Eleitas', aVal: fmtPct(dA.eleitasPct), aRk: dA.eleitasRank, bVal: fmtPct(dB.eleitasPct), bRk: dB.eleitasRank },
          { label: 'Razão Mediana (F÷M)', aVal: fmtRatio(dA.medRatio), aRk: dA.medRank, bVal: fmtRatio(dB.medRatio), bRk: dB.medRank },
          { label: 'Proporcionalidade FEFC', aVal: `${dA.fefcSaldo >= 0 ? '+' : '−'}${Math.abs(dA.fefcSaldo).toFixed(1).replace('.', ',')} p.p.`, aRk: dA.fefcRank, bVal: `${dB.fefcSaldo >= 0 ? '+' : '−'}${Math.abs(dB.fefcSaldo).toFixed(1).replace('.', ',')} p.p.`, bRk: dB.fefcRank },
          { label: 'Chapas > 33%', aVal: fmtPct(dA.pctGt33), aRk: dA.gt33Rank, bVal: fmtPct(dB.pctGt33), bRk: dB.gt33Rank },
        ] : [];

        dynamicHtml = `
          <details class="ato5-collapse ato5-collapse-synth">
            <summary>Síntese (${geoData.year}) · Top 3 nos quatro indicadores</summary>
            <div class="ato5-synthesis-box">
              <strong>Síntese (${geoData.year}):</strong> ${summaryLines}. O contraste confirma que caminhos regionais distintos levam mulheres às cadeiras.
            </div>
          </details>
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
                      <td><strong>${m.aVal}</strong><span class="ato5-comp-rank">#${m.aRk || '—'}</span></td>
                      <td><strong>${m.bVal}</strong><span class="ato5-comp-rank">#${m.bRk || '—'}</span></td>
                    </tr>
                  `).join('')}
                </tbody>
              </table>
            </div>
          </details>
        `;
      } else if (step.isCritical && critData) {
        const leakUfs = (critData.ufRows || []).filter((u) => !u.inconclusive && u.bottleneck !== 'Sem Vazamento Crítico').length;
        const cleanUfs = (critData.ufRows || []).filter((u) => !u.inconclusive && u.bottleneck === 'Sem Vazamento Crítico').length;
        const ufCounts = Object.entries(critData.stageCounts || {})
          .sort((a, b) => b[1] - a[1])
          .map(([stage, count]) => {
            const st = STAGE_STYLE[stage] || STAGE_STYLE.Inconclusivo;
            return `<span class="ato5-stage-badge ${st.cls}">${st.desc}: ${count} UF${count === 1 ? '' : 's'}</span>`;
          })
          .join(' ');
        const partyCountsMap = {};
        (critData.partyRows || []).forEach((p) => {
          partyCountsMap[p.bottleneck] = (partyCountsMap[p.bottleneck] || 0) + 1;
        });
        const partyLine = Object.entries(partyCountsMap)
          .sort((a, b) => b[1] - a[1])
          .map(([stage, count]) => `${count} em ${stage}`)
          .join(' · ');

        dynamicHtml = `
          <div class="ato5-crit-summary">
            <div style="margin-bottom:0.35rem;"><strong>Mapa:</strong> ${leakUfs} UF${leakUfs === 1 ? '' : 's'} com vazamento · ${cleanUfs} sem vazamento.</div>
            <div style="display:flex;flex-wrap:wrap;gap:0.35rem;margin-bottom:0.4rem;">${ufCounts}</div>
            <div><strong>Top ${(critData.partyRows || []).length} partidos:</strong> ${partyLine || 'Sem dados suficientes'}. Use os botões do gráfico para alternar entre <strong>UFs (27)</strong> e <strong>Partidos (Top 20)</strong>.</div>
            <details class="ato5-collapse ato5-collapse-stages" style="margin-top:0.45rem;">
              <summary>Como cada etapa é calculada (critério &lt; 0,95)</summary>
              <ul class="ato5-stage-defs">
                <li><strong>Papel:</strong> % de candidatas registradas ÷ 30% (piso legal).</li>
                <li><strong>Dinheiro (FEFC):</strong> fatia do FEFC destinada às mulheres ÷ % de candidatas aptas (mesma base da proporcionalidade do FEFC).</li>
                <li><strong>Urna · Votos:</strong> % de votos nominais femininos ÷ % de candidatas aptas.</li>
                <li><strong>Urna · Cadeiras:</strong> % de mulheres eleitas ÷ % de votos nominais femininos.</li>
                <li><strong>Integridade:</strong> 1 − (% de candidatas aptas com ≥ 2 sinais de alerta contábil/voto).</li>
              </ul>
              <p class="ato5-stage-rule">Toda etapa com índice abaixo de <strong>0,95</strong> é contada como <strong>etapa crítica</strong> (ex.: <code>2/5</code> na barra lateral). Se nenhuma etapa fica abaixo de 0,95, o estado aparece como <strong>Sem Vazamento</strong>.</p>
            </details>
          </div>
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

      const synthEl = slot.querySelector('.ato5-collapse-synth');
      const compEl = slot.querySelector('.ato5-collapse-comp');
      if (synthEl && prevSynthOpen) synthEl.open = true;
      if (compEl && prevCompOpen) compEl.open = true;

      slot.querySelectorAll('.ato5-podium-card').forEach((btn) => {
        const uf = btn.dataset.podiumUf;
        btn.addEventListener('mouseenter', () => container.__ato5Handlers?.onHoverUF?.(uf));
        btn.addEventListener('mouseleave', () => container.__ato5Handlers?.onHoverUF?.(null));
        btn.addEventListener('focus', () => container.__ato5Handlers?.onHoverUF?.(uf));
        btn.addEventListener('blur', () => container.__ato5Handlers?.onHoverUF?.(null));
        btn.addEventListener('click', (evt) => {
          evt.stopPropagation();
          container.__ato5Handlers?.onSelectUF?.(uf);
        });
      });

      if (sIdx === 4) {
        const selA = slot.querySelector('#ato5-comp-a');
        const selB = slot.querySelector('#ato5-comp-b');
        selA?.addEventListener('change', (e) => container.__ato5Handlers?.onChangeCompare?.(e.target.value, selB?.value || ufB));
        selB?.addEventListener('change', (e) => container.__ato5Handlers?.onChangeCompare?.(selA?.value || ufA, e.target.value));
      }
    });
  }

  container.querySelectorAll('.ato5-podium-card').forEach((btn) => {
    const isSel = selectedUF === btn.dataset.podiumUf;
    btn.classList.toggle('is-selected', isSel);
    btn.setAttribute('aria-pressed', isSel ? 'true' : 'false');
  });

  if (shouldAnimate() && (activeStep !== prevStep || needsRebuild)) {
    const activeCard = container.querySelector(`.step-card[data-step="${activeStep}"]`);
    if (activeCard) {
      if (container.__ato5CardTl) container.__ato5CardTl.kill();
      const tl = gsap.timeline();
      const podiumItems = activeCard.querySelectorAll('.ato5-podium-card');
      if (podiumItems.length > 0) {
        tl.fromTo(
          podiumItems,
          { y: 10, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.34,
            stagger: 0.045,
            ease: 'power3.out',
            clearProps: 'transform,opacity',
          },
          0,
        );
      }
      const critBox = activeCard.querySelector('.ato5-crit-summary');
      if (critBox) {
        tl.fromTo(
          critBox,
          { y: 8, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.34, ease: 'power2.out', clearProps: 'transform,opacity' },
          0.08,
        );
      }
      container.__ato5CardTl = tl;
    }
  }
}

/**
 * Renderiza o Mapa Geográfico Real do Brasil (data/br_uf.json) com modo Rankings
 * (Passos 1–5) e modo Etapa Crítica por UF / Partido (Passo 6 ou botão local).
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
    viewMode = 'rankings',
    critPanel = 'uf',
    critData = null,
    selectedParty = '',
    onHoverUF = null,
    onSelectUF = null,
    onClearUF = null,
    onToggleRanking = null,
    onSelectParty = null,
  } = {},
) {
  if (!mapContainer || !brUfGeo || !geoData) return;

  const svgW = Math.max(320, width);
  const svgH = Math.round(svgW * 0.9);
  const clampedStep = Math.max(0, Math.min(ATO5_STEPS.length - 1, step));
  const stepMeta = ATO5_STEPS[clampedStep];
  const rows = geoData.rows || [];
  const byUf = new Map(rows.map((r) => [r.uf, r]));
  const top3Set = new Set((geoData.top3Eleitas || []).map((d) => d.uf));
  const isCriticalView = viewMode === 'critica' && Boolean(critData);
  const critByUf = new Map((critData?.ufRows || []).map((r) => [r.key, r]));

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
    const ringLayer = svg.append('g').attr('class', 'ato5-ring-layer').style('pointer-events', 'none');
    const labelLayer = svg.append('g').attr('class', 'ato5-label-layer').style('pointer-events', 'none');

    const polyEls = new Map();
    const ringEls = new Map();
    const labelEls = new Map();

    st = {
      geoSig,
      svg,
      tipCtrl,
      polyEls,
      ringEls,
      labelEls,
      currentStep: clampedStep,
      prevStep: clampedStep,
      currentData: geoData,
      byUf,
      critByUf,
      isCriticalView,
      top3Set,
      selectedUF,
      tl: null,
      onHoverUF,
      onSelectUF,
      onClearUF,
      onSelectParty,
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

      const ring = ringLayer.append('path')
        .datum(feat)
        .attr('d', pathGen)
        .attr('data-uf-ring', uf)
        .attr('fill', 'none')
        .attr('stroke', SEMANTIC_PALETTE.highlight)
        .attr('stroke-width', 1.8)
        .attr('stroke-linejoin', 'round')
        .attr('stroke-opacity', 0);
      ringEls.set(uf, ring.node());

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
          const subTxt = lblG.append('text')
            .attr('class', 'ato5-lbl-sub')
            .attr('text-anchor', 'start')
            .attr('x', 0)
            .attr('dy', '13')
            .attr('font-size', 8)
            .attr('font-weight', 800)
            .attr('fill', SEMANTIC_PALETTE.femaleText)
            .attr('paint-order', 'stroke')
            .attr('stroke', 'rgba(255,255,255,0.95)')
            .attr('stroke-width', 2.5)
            .text('');
          labelEls.set(uf, { g: lblG.node(), uf: ufTxt.node(), sub: subTxt.node(), isCallout: true });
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
          const subTxt = lblG.append('text')
            .attr('class', 'ato5-lbl-sub')
            .attr('text-anchor', 'middle')
            .attr('dy', '9')
            .attr('font-size', 7.6)
            .attr('font-weight', 700)
            .attr('fill', '#F8DF4F')
            .text('');
          labelEls.set(uf, { g: lblG.node(), uf: ufTxt.node(), sub: subTxt.node(), isCallout: false });
        }
      }

      const node = p.node();
      node.setAttribute('tabindex', '0');
      node.setAttribute('role', 'button');
      bindTooltipEvents(node, tipCtrl, () => {
        if (st.isCriticalView) {
          const cRow = st.critByUf.get(uf);
          if (cRow) return buildCriticalTooltipCard(cRow, 'uf', st.currentData?.year);
        }
        const curD = st.byUf.get(uf);
        return curD ? buildStateTooltipCard(curD, st.currentStep, st.currentData?.eligibleCount) : '';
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
  st.critByUf = critByUf;
  st.isCriticalView = isCriticalView;
  st.top3Set = top3Set;
  st.selectedUF = selectedUF;
  st.onHoverUF = onHoverUF;
  st.onSelectUF = onSelectUF;
  st.onClearUF = onClearUF;
  st.onSelectParty = onSelectParty;
  st.svg.attr('aria-label', isCriticalView
    ? 'Mapa geográfico das 27 UFs por etapa crítica de perda'
    : `Mapa geográfico das 27 UFs: ${stepMeta.badge}`);

  const animate = shouldAnimate();
  const focusUF = hoveredUF || selectedUF;
  const totalElig = Math.max(1, geoData.eligibleCount || 27);

  if (clampedStep !== prevStep) st.tipCtrl.hide();
  if (st.tl) st.tl.kill();
  const tl = gsap.timeline();
  st.tl = tl;

  rows.forEach((d) => {
    const uf = d.uf;
    const polyNode = st.polyEls.get(uf);
    const ringNode = st.ringEls.get(uf);
    if (!polyNode) return;

    const critRow = critByUf.get(uf);
    const critSt = criticalIntensityFill(critRow);
    const isTop3 = !isCriticalView && d.isTop3Eleitas;
    const stepRank = d[stepMeta.rankKey];

    const targetFill = isCriticalView
      ? critSt.fill
      : (isTop3
          ? (d.top3Rank === 1 ? SEMANTIC_PALETTE.femaleTop1 : SEMANTIC_PALETTE.female)
          : (stepMeta.isDiscrete && d.validSample ? discreteFillForRank(stepRank, totalElig) : '#E6EEEA'));

    const isFocused = focusUF && focusUF === uf;
    const isDimmed = Boolean(focusUF && focusUF !== uf);
    const targetOpacity = isDimmed ? 0.42 : 1;
    const targetStroke = isFocused ? SEMANTIC_PALETTE.ink : (isTop3 ? '#FFFFFF' : '#B9CAC2');
    const targetStrokeW = isFocused ? 2.4 : (isTop3 ? 1.6 : 0.9);

    polyNode.setAttribute(
      'aria-label',
      isCriticalView && critRow
        ? `${UF_NAMES[uf] || uf}: ${critRow.bottleneck === 'Sem Vazamento Crítico' ? 'Sem Vazamento' : `Vazamento (${critRow.criticalCount}/${critRow.evaluatedCount} · ${critRow.bottleneck})`}`
        : `${UF_NAMES[uf] || uf}: ${stepMeta.formatVal(d[stepMeta.metricKey])}`,
    );
    polyNode.style.fillOpacity = '';

    if (animate) {
      tl.to(polyNode, {
        attr: { fill: targetFill, 'fill-opacity': targetOpacity, stroke: targetStroke, 'stroke-width': targetStrokeW },
        duration: 0.38,
        ease: 'power2.inOut',
      }, 0);
    } else {
      polyNode.setAttribute('fill', targetFill);
      polyNode.setAttribute('fill-opacity', String(targetOpacity));
      polyNode.setAttribute('stroke', targetStroke);
      polyNode.setAttribute('stroke-width', String(targetStrokeW));
    }

    if (ringNode) {
      const ringOp = isTop3 ? (isDimmed ? 0.42 : 0.9) : 0;
      ringNode.style.strokeOpacity = '';
      if (animate) {
        tl.to(ringNode, { attr: { 'stroke-opacity': ringOp }, duration: 0.3, ease: 'power1.out' }, 0);
      } else {
        ringNode.setAttribute('stroke-opacity', String(ringOp));
      }
    }

    const lbl = st.labelEls.get(uf);
    if (lbl) {
      if (isCriticalView) {
        lbl.uf.setAttribute('dy', '3');
        lbl.uf.setAttribute('fill', lbl.isCallout ? SEMANTIC_PALETTE.ink : critSt.textColor);
        lbl.uf.setAttribute('stroke', lbl.isCallout ? 'rgba(255,255,255,0.92)' : critSt.stroke);
        lbl.sub.textContent = '';
      } else {
        const subText = isTop3 ? `#${stepRank || d.top3Rank}` : '';
        lbl.uf.setAttribute('dy', subText ? '-2.5' : '3');
        lbl.uf.setAttribute('fill', lbl.isCallout ? SEMANTIC_PALETTE.ink : (isTop3 ? '#FFFFFF' : SEMANTIC_PALETTE.ink));
        lbl.uf.setAttribute('stroke', lbl.isCallout ? 'rgba(255,255,255,0.92)' : (isTop3 ? 'rgba(162, 28, 175, 0.5)' : 'rgba(255,255,255,0.75)'));
        lbl.sub.textContent = subText;
        lbl.sub.setAttribute('fill', lbl.isCallout ? SEMANTIC_PALETTE.femaleText : '#F8DF4F');
      }
      lbl.g.style.opacity = isDimmed ? '0.4' : '1';
    }
  });

  if (calloutsContainer) {
    const rankHead = document.getElementById('ato5-ranking-head');
    const toggleBtn = document.getElementById('ato5-ranking-toggle');

    if (isCriticalView) {
      const isPartyPanel = critPanel === 'party';
      const sourceRows = isPartyPanel
        ? [...(critData.partyRows || [])].sort((a, b) => (b.nApto || 0) - (a.nApto || 0))
        : [...(critData.ufRows || [])].sort((a, b) => {
            if (a.inconclusive !== b.inconclusive) return a.inconclusive ? 1 : -1;
            const dA = byUf.get(a.key);
            const dB = byUf.get(b.key);
            return ((dA?.eleitasRank || 99) - (dB?.eleitasRank || 99)) || a.key.localeCompare(b.key);
          });

      const showAll = isPartyPanel || Boolean(rankingExpanded);
      const visibleCritRows = showAll ? sourceRows : sourceRows.slice(0, 10);

      if (rankHead) {
        rankHead.textContent = isPartyPanel
          ? `Etapa Crítica · Top ${sourceRows.length} Partidos`
          : (showAll || sourceRows.length <= 10
              ? `Etapa Crítica · ${sourceRows.length} UFs`
              : `Etapa Crítica · Top 10 de ${sourceRows.length} UFs`);
      }

      calloutsContainer.classList.toggle('is-expanded', showAll);

      if (visibleCritRows.length === 0) {
        calloutsContainer.innerHTML = '<p class="chart-empty">Sem unidades com amostra suficiente neste recorte.</p>';
      } else {
        calloutsContainer.innerHTML = visibleCritRows.map((row) => {
          const stInfo = STAGE_STYLE[row.bottleneck] || STAGE_STYLE.Inconclusivo;
          const isFocused = isPartyPanel ? (selectedParty === row.key) : (focusUF === row.key);
          const isSelected = isPartyPanel ? (selectedParty === row.key) : (selectedUF === row.key);
          const cls = ['ato5-callout-pill', isFocused ? 'is-focused' : ''].filter(Boolean).join(' ');
          const critCountLabel = Number.isFinite(row.criticalCount)
            ? `<span class="ato5-crit-count" title="${row.criticalCount} etapa(s) crítica(s) (&lt; 0,95) de ${row.evaluatedCount} avaliadas">${row.criticalCount}/${row.evaluatedCount}</span>`
            : '';
          return `
            <button
              type="button"
              class="${cls}"
              ${isPartyPanel ? `data-crit-party="${row.key}"` : `data-uf="${row.key}"`}
              data-crit-key="${row.key}"
              aria-pressed="${isSelected ? 'true' : 'false'}"
              aria-label="${isPartyPanel ? `Partido ${row.key}` : (UF_NAMES[row.key] || row.key)}: etapa crítica ${row.bottleneck}${Number.isFinite(row.criticalCount) ? `, ${row.criticalCount} de ${row.evaluatedCount} etapas críticas` : ''}"
            >
              <span class="ato5-callout-left">
                <strong>${row.key}</strong>
                ${isPartyPanel ? `<span class="ato5-callout-rank">n=${row.nApto}</span>` : ''}
              </span>
              <span class="ato5-callout-right">
                ${critCountLabel}
                <span class="ato5-stage-badge ${stInfo.cls}">${stInfo.short}</span>
              </span>
            </button>
          `;
        }).join('');
      }

      if (toggleBtn) {
        const canExpand = !isPartyPanel && sourceRows.length > 10;
        toggleBtn.hidden = !canExpand;
        toggleBtn.setAttribute('aria-expanded', showAll ? 'true' : 'false');
        toggleBtn.textContent = showAll
          ? 'Recolher para Top 10 ↑'
          : `Ver todos (${sourceRows.length}) ↓`;
        toggleBtn.onclick = () => {
          if (onToggleRanking) onToggleRanking();
        };
      }

      const critByKey = new Map(sourceRows.map((r) => [r.key, r]));
      calloutsContainer.querySelectorAll('.ato5-callout-pill').forEach((btn) => {
        const key = btn.dataset.critKey;
        const row = critByKey.get(key);
        if (!row) return;
        bindTooltipEvents(btn, st.tipCtrl, () => buildCriticalTooltipCard(row, isPartyPanel ? 'party' : 'uf', st.currentData?.year), {
          focusable: true,
          onEnter: () => { if (!isPartyPanel && st.onHoverUF) st.onHoverUF(key); },
          onLeave: () => { if (!isPartyPanel && st.onHoverUF) st.onHoverUF(null); },
        });
        btn.addEventListener('click', (evt) => {
          evt.stopPropagation();
          if (isPartyPanel) {
            if (st.onSelectParty) st.onSelectParty(key);
          } else if (st.onSelectUF) {
            st.onSelectUF(key);
          }
        });
      });
    } else {
      const rankedRows = sortedByMetric(rows, stepMeta);
      const showAll = Boolean(rankingExpanded);
      const visibleRows = showAll ? rankedRows : rankedRows.slice(0, 10);
      if (rankHead) {
        rankHead.textContent = showAll || rankedRows.length <= 10
          ? `Ranking · ${stepMeta.badge} (${rankedRows.length})`
          : `Ranking · Top 10 de ${rankedRows.length}`;
      }

      calloutsContainer.classList.toggle('is-expanded', showAll);

      if (visibleRows.length === 0) {
        calloutsContainer.innerHTML = '<p class="chart-empty">Sem estados com amostra válida neste recorte.</p>';
      } else {
        calloutsContainer.innerHTML = visibleRows.map((d, idx) => {
          const uf = d.uf;
          const isTop3 = d.isTop3Eleitas;
          const stepRank = d[stepMeta.rankKey] || (idx + 1);
          const isFocused = focusUF === uf;

          const cls = [
            'ato5-callout-pill',
            isTop3 ? 'is-top5' : '',
            isFocused ? 'is-focused' : '',
          ].filter(Boolean).join(' ');

          const top3Tag = isTop3 && stepMeta.index > 0
            ? `<span class="ato5-callout-rank">★#${d.top3Rank}</span>`
            : '';

          return `
            <button
              type="button"
              class="${cls}"
              data-uf="${uf}"
              aria-pressed="${selectedUF === uf ? 'true' : 'false'}"
              aria-label="#${stepRank} ${UF_NAMES[uf] || uf} (${uf}): ${stepMeta.formatVal(d[stepMeta.metricKey])}"
            >
              <span class="ato5-callout-left">
                <span class="ato5-callout-pos">#${stepRank}</span>
                <strong>${uf}</strong>
                ${top3Tag}
              </span>
              <span class="ato5-callout-val tabular">${stepMeta.shortVal(d[stepMeta.metricKey])}</span>
            </button>
          `;
        }).join('');
      }

      if (toggleBtn) {
        const canExpand = rankedRows.length > 10;
        toggleBtn.hidden = !canExpand;
        toggleBtn.setAttribute('aria-expanded', showAll ? 'true' : 'false');
        toggleBtn.textContent = showAll
          ? 'Recolher para Top 10 ↑'
          : `Ver todos (${rankedRows.length}) ↓`;
        toggleBtn.onclick = () => {
          if (onToggleRanking) onToggleRanking();
        };
      }

      calloutsContainer.querySelectorAll('.ato5-callout-pill').forEach((btn) => {
        const uf = btn.dataset.uf;
        const d = byUf.get(uf);
        if (!d) return;
        bindTooltipEvents(btn, st.tipCtrl, () => buildStateTooltipCard(d, st.currentStep, st.currentData?.eligibleCount), {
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
}

export function highlightAto5UF(mapContainer, calloutsContainer, stepsContainer, targetUF) {
  const st = mapContainer?.__ato5State;
  const isCrit = Boolean(st?.isCriticalView);
  if (mapContainer) {
    let focusedPoly = null;
    mapContainer.querySelectorAll('.ato5-state-path').forEach((el) => {
      const uf = el.dataset.uf;
      const isTop3 = !isCrit && (st?.top3Set?.has(uf) || false);
      const isTarget = Boolean(targetUF && uf === targetUF);
      el.style.fillOpacity = '';
      el.setAttribute('fill-opacity', !targetUF || isTarget ? '1' : '0.32');
      el.setAttribute('stroke', isTarget ? SEMANTIC_PALETTE.ink : (isTop3 ? '#FFFFFF' : '#B9CAC2'));
      el.setAttribute('stroke-width', isTarget ? '2.5' : (isTop3 ? '1.6' : '0.9'));
      if (isTarget) focusedPoly = el;
    });
    if (focusedPoly?.parentNode) {
      focusedPoly.parentNode.appendChild(focusedPoly);
    }
    mapContainer.querySelectorAll('.ato5-ring-layer path').forEach((el) => {
      const uf = el.dataset.ufRing;
      el.style.strokeOpacity = '';
      const isTop3 = !isCrit && (st?.top3Set?.has(uf) || false);
      el.setAttribute('stroke-opacity', isTop3 ? (!targetUF || uf === targetUF ? '0.9' : '0.3') : '0');
    });
    if (st?.labelEls) {
      st.labelEls.forEach((lbl, uf) => {
        lbl.g.style.opacity = targetUF && uf !== targetUF ? '0.32' : '1';
      });
    }
  }
  if (calloutsContainer) {
    calloutsContainer.querySelectorAll('.ato5-callout-pill').forEach((el) => {
      const key = el.dataset.uf || el.dataset.critKey;
      if (!el.dataset.critParty) {
        el.classList.toggle('is-focused', targetUF === key);
        el.style.opacity = targetUF && targetUF !== key ? '0.55' : '1';
      }
    });
  }
  if (stepsContainer) {
    stepsContainer.querySelectorAll('.ato5-podium-card').forEach((el) => {
      el.classList.toggle('is-focused', targetUF === el.dataset.podiumUf);
    });
  }
}
