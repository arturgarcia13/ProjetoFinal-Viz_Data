import 'd3-transition';
import { loadAppData, filterCandidates, UF_NAMES, CARGO_LABEL } from './data.js';
import {
  computeAto5Geography,
  computeH1,
  computeH2,
  computeH2GapEvolution,
  computeH2PublicVsPrivate,
  computeH2SourceRatios,
  computeH3,
  computeH4Sankey1000,
  computeH5,
  computeH6Series,
  computeH9AndParallel,
  computeThresholdBandComparison,
  countSignals,
} from './indicators.js';
import { initHeroPlenario, updateHeroPlenario } from './charts/heroPlenario.js';
import { tweenPctText } from './charts/motion.js';
import { computeH1EightBins, renderH1Histogram } from './charts/h1Histogram.js';
import { renderH2Dumbbell } from './charts/h2Dumbbell.js';
import { renderH2SourceRatioDiff } from './charts/h2SourceRatioDiff.js';
import { renderH3Scatter } from './charts/h3Scatter.js';
import { renderH4Sankey } from './charts/h4SankeyNetwork.js';
import { renderH5Conversion } from './charts/h5Conversion.js';
import { renderH6Signals } from './charts/h6Signals.js';
import { renderThresholdCompare } from './charts/h6ThresholdCompare.js';
import {
  ATO5_STEPS,
  highlightAto5UF,
  renderAto5MapStage,
  renderAto5StepCards,
} from './charts/h9MapAndParallel.js';
import { initScrolly, isStaticMode, stepOf } from './components/scrolly.js';

const state = {
  year: 2022,
  cargo: 'all',
  uf: '',
  party: '',
  threshold: 10,
  h1Mode: 'reg',
  h1PrevMode: 'reg',
  h1UserLocked: false,
  h1BinFilter: null,
  h2DiffYear: 2022,
  h3Cargo: 'all',
  h3CargoLocked: false,
  h4Year: 2022,
  h5Year: 2022,
  h6Year: 2026,
  h6UserLocked: false,
  limiarUnit: 'chapa',
  limiarYear: 2022,
  ato5Year: 2022,
  ato5Cargo: 'all',
  ato5HoveredUf: null,
  ato5SelectedUf: '',
  ato5CompareA: '',
  ato5CompareB: '',
  ato5RankingExpanded: false,
  ato5View: 'rankings',
  ato5ViewLocked: false,
  ato5CritPanel: 'uf',
};

let h1AutoTimer = null;

const R = {};
let APP_DATA = null;

function fmtPct(v, digits = 1) {
  return `${(v * 100).toFixed(digits).replace('.', ',')}%`;
}

function fmtPctDirect(v, digits = 1) {
  return `${Number(v || 0).toFixed(digits).replace('.', ',')}%`;
}

function fmtCompactBrl(v) {
  const abs = Math.abs(v || 0);
  if (abs >= 1e6) return `R$ ${(abs / 1e6).toFixed(1).replace('.', ',')}M`;
  if (abs >= 1e3) return `R$ ${Math.round(abs / 1e3).toLocaleString('pt-BR')} mil`;
  return `R$ ${Math.round(abs).toLocaleString('pt-BR')}`;
}

function setText(id, text) {
  const el = document.getElementById(id);
  if (el) el.textContent = text;
}

function renderVerdictPill(id, verdict) {
  const slot = document.getElementById(id);
  if (!slot || !verdict) return;
  const cls = verdict.status === 'funcionou'
    ? 'diag-funciona'
    : (verdict.status === 'inconclusivo' ? 'diag-inconclusivo' : 'diag-vaza');
  slot.innerHTML = `<span class="diag-pill ${cls}" title="${verdict.reason || ''}">Diagnóstico: ${verdict.label}</span>`;
}

function getCanvasWidth(el, fallback = 700) {
  return Math.min(760, Math.max(290, el?.clientWidth || fallback));
}

function syncBarHeightVar() {
  const bar = document.querySelector('.top-editorial-bar');
  if (bar) {
    document.documentElement.style.setProperty('--bar-h', `${bar.offsetHeight}px`);
  }
}

function getScopedRows({
  year = state.year,
  cargo = state.cargo,
  ignoreUF = false,
  ignoreParty = false,
  ignoreH1Bin = false,
} = {}) {
  const binSlates = !ignoreH1Bin && year !== 2018 && state.h1BinFilter?.slateKeys?.size > 0
    ? state.h1BinFilter.slateKeys
    : null;
  return filterCandidates(APP_DATA.candidates, {
    year,
    cargo,
    uf: ignoreUF ? null : (state.uf || null),
    party: ignoreParty ? null : (state.party || null),
    slateKeys: binSlates,
  });
}

function toggleParty(p) {
  state.party = state.party === p ? '' : p;
  const sel = document.getElementById('filter-party');
  if (sel) sel.value = state.party;
  update();
}

function clearParty() {
  if (!state.party) return;
  state.party = '';
  const sel = document.getElementById('filter-party');
  if (sel) sel.value = '';
  update();
}

function toggleUF(uf) {
  state.uf = state.uf === uf ? '' : uf;
  const sel = document.getElementById('filter-uf');
  if (sel) sel.value = state.uf;
  update();
}

function clearUF() {
  if (!state.uf) return;
  state.uf = '';
  const sel = document.getElementById('filter-uf');
  if (sel) sel.value = '';
  update();
}

function buildSegmentedControls(containerId, groups) {
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = '';
  if (!groups || groups.length === 0) return;
  const list = Array.isArray(groups[0]) ? groups : [groups];
  for (const grpItems of list) {
    const grp = document.createElement('div');
    grp.className = 'segmented-group';
    for (const item of grpItems) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `segmented-btn${item.active ? ' active' : ''}`;
      btn.setAttribute('aria-pressed', item.active ? 'true' : 'false');
      btn.textContent = item.label;
      btn.addEventListener('click', item.onClick);
      grp.appendChild(btn);
    }
    el.appendChild(grp);
  }
}

function renderCoverageTable(coverage) {
  const tbody = document.getElementById('coverage-tbody');
  if (!tbody || !coverage?.years) return;
  const roles = { '2018': 'Auxiliar (Coligações)', '2022': 'Baseline (Consolidado)', '2026': 'Comparação' };

  tbody.innerHTML = ['2018', '2022', '2026'].map((yr) => {
    const y = coverage.years[yr];
    if (!y) return '';
    const tot = y.population?.total_cands || 0;
    const apto = y.population?.apto_cands || 0;
    const fem = y.population?.gender_apto?.F || 0;
    const chapas = y.population?.chapas_reg?.total || 0;
    const micro = y.population?.chapas_reg?.micro_lt4 || 0;
    const fin = y.tp_prestacao_apto?.FINAL || 0;
    const hubs = y.hubs_summary?.hubs_count || 0;
    return `<tr>
      <td><strong>${yr}</strong></td>
      <td>${roles[yr] || ''}</td>
      <td>${tot.toLocaleString('pt-BR')}</td>
      <td>${apto.toLocaleString('pt-BR')}</td>
      <td>${fem.toLocaleString('pt-BR')} (${fmtPct(fem / (apto || 1))})</td>
      <td>${chapas.toLocaleString('pt-BR')} (${micro.toLocaleString('pt-BR')})</td>
      <td>${fmtPct(fin / (apto || 1))} (${y.dt_geracao?.receitas || '—'})</td>
      <td>${hubs.toLocaleString('pt-BR')}</td>
    </tr>`;
  }).join('');
}

function populateSelects() {
  const ufSel = document.getElementById('filter-uf');
  const curUf = ufSel.value;
  ufSel.innerHTML = '<option value="">Brasil (27 UFs)</option>';
  Object.keys(UF_NAMES).sort().forEach((uf) => {
    const opt = document.createElement('option');
    opt.value = uf;
    opt.textContent = `${UF_NAMES[uf]} (${uf})`;
    ufSel.appendChild(opt);
  });
  ufSel.value = UF_NAMES[curUf] ? curUf : '';

  const pSel = document.getElementById('filter-party');
  const curParty = state.party || pSel.value;
  const partyCounts = new Map();
  for (const c of APP_DATA.candidates) {
    if (c.y !== state.year) continue;
    if (state.cargo !== 'all' && c.cargo !== state.cargo) continue;
    if (state.uf && c.uf !== state.uf) continue;
    partyCounts.set(c.p, (partyCounts.get(c.p) || 0) + 1);
  }
  const parties = [...partyCounts.entries()].sort((a, b) => b[1] - a[1]).map(([p]) => p);
  pSel.innerHTML = '<option value="">Todos os Partidos</option>';
  parties.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p;
    opt.textContent = p;
    pSel.appendChild(opt);
  });
  const nextParty = parties.includes(curParty) ? curParty : '';
  pSel.value = nextParty;
  state.party = nextParty;
}

function syncStepControlsVisibility(chartKey, idx) {
  if (chartKey === 'h1') {
    document.getElementById('controls-h1')?.classList.toggle('is-hidden', idx < 2);
    document.getElementById('legend-h1')?.classList.toggle('is-hidden', idx < 2);
  }
  if (chartKey === 'h3') {
    const cargoGroup = document.getElementById('cargo-h3-group');
    if (cargoGroup) cargoGroup.classList.toggle('is-hidden', idx < 2);
    if (!state.h3CargoLocked) {
      state.h3Cargo = (idx === 2 && state.cargo === 'all') ? '6' : state.cargo;
      document.querySelectorAll('[data-h3-cargo]').forEach((b) => {
        b.classList.toggle('active', b.dataset.h3Cargo === state.h3Cargo);
      });
    }
  }
  if (chartKey === 'h4') {
    document.getElementById('controls-h4')?.classList.toggle('is-hidden', idx < 1);
  }
  if (chartKey === 'h6') {
    const ctrl = document.getElementById('controls-h6');
    const menLeg = document.getElementById('legend-h6-men');
    if (ctrl) ctrl.classList.toggle('is-hidden', idx < 3);
    if (menLeg) menLeg.classList.toggle('is-hidden', idx < 3);
    if (idx < 3) {
      if (!state.h6UserLocked) {
        state.h6Year = idx === 0 ? 2018 : (idx === 1 ? 2022 : 2026);
      }
    } else if (!state.h6UserLocked) {
      state.h6Year = state.year;
    }
    document.querySelectorAll('[data-h6-year]').forEach((b) => {
      b.classList.toggle('active', Number(b.dataset.h6Year) === state.h6Year);
    });
  }
}

function syncRecorteChip() {
  const strip = document.getElementById('active-filter-strip');
  const tagsEl = document.getElementById('active-filter-tags');
  if (!strip || !tagsEl) {
    syncBarHeightVar();
    return;
  }

  const activeItems = [];
  if (state.year !== 2022) {
    activeItems.push({ key: 'year', label: `Ano: ${state.year}` });
  }
  if (state.cargo !== 'all') {
    activeItems.push({ key: 'cargo', label: `Cargo: ${CARGO_LABEL[state.cargo]}` });
  }
  if (state.uf) {
    activeItems.push({ key: 'uf', label: `UF: ${UF_NAMES[state.uf] || state.uf} (${state.uf})` });
  }
  if (state.party) {
    activeItems.push({ key: 'party', label: `Partido: ${state.party}` });
  }
  if (state.h1BinFilter) {
    activeItems.push({ key: 'h1', label: `Faixa H1: ${state.h1BinFilter.range}` });
  }

  const isDefault = activeItems.length === 0;
  strip.hidden = isDefault;

  if (isDefault) {
    tagsEl.innerHTML = '';
    syncBarHeightVar();
    return;
  }

  tagsEl.innerHTML = activeItems.map((item) => `
    <button type="button" class="active-filter-tag" data-clear-filter="${item.key}" aria-label="Remover filtro ${item.label}">
      <span>${item.label}</span>
      <span class="active-filter-tag-x" aria-hidden="true">×</span>
    </button>
  `).join('');

  tagsEl.querySelectorAll('[data-clear-filter]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const k = btn.dataset.clearFilter;
      if (k === 'year') {
        state.year = 2022;
        state.h2DiffYear = 2022;
        state.h4Year = 2022;
        state.h5Year = 2022;
        state.ato5Year = 2022;
        state.limiarYear = 2022;
        state.h6Year = 2026;
        state.h6UserLocked = false;
        const ySel = document.getElementById('filter-year');
        if (ySel) ySel.value = '2022';
        document.querySelectorAll('[data-h2-diff-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h2DiffYear) === 2022));
        document.querySelectorAll('[data-h4-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h4Year) === 2022));
        document.querySelectorAll('[data-h5-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h5Year) === 2022));
        document.querySelectorAll('[data-ato5-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.ato5Year) === 2022));
        document.querySelectorAll('[data-limiar-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.limiarYear) === 2022));
        document.querySelectorAll('[data-h6-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h6Year) === 2026));
        populateSelects();
      } else if (k === 'cargo') {
        state.cargo = 'all';
        state.h3Cargo = 'all';
        state.h3CargoLocked = false;
        state.ato5Cargo = 'all';
        const cSel = document.getElementById('filter-cargo');
        if (cSel) cSel.value = 'all';
        document.querySelectorAll('[data-h3-cargo]').forEach((b) => b.classList.toggle('active', b.dataset.h3Cargo === 'all'));
        document.querySelectorAll('[data-ato5-cargo]').forEach((b) => b.classList.toggle('active', b.dataset.ato5Cargo === 'all'));
        populateSelects();
      } else if (k === 'uf') {
        state.uf = '';
        state.ato5SelectedUf = '';
        const uSel = document.getElementById('filter-uf');
        if (uSel) uSel.value = '';
        populateSelects();
      } else if (k === 'party') {
        state.party = '';
        const pSel = document.getElementById('filter-party');
        if (pSel) pSel.value = '';
      } else if (k === 'h1') {
        state.h1BinFilter = null;
      }
      update();
    });
  });

  syncBarHeightVar();
}

function update() {
  if (!APP_DATA) return;

  // Reconcilia H1 e o filtro de faixa antes de calcular statsRows, Hero, Boca da Taça e #active-filter-strip
  const h1Data = computeH1EightBins(APP_DATA.candidates, {
    cargo: state.cargo,
    uf: state.uf,
    party: state.party,
  });
  if (state.h1BinFilter) {
    const matchedBin = h1Data.bins.find((b) => b.id === state.h1BinFilter.id);
    const list = matchedBin ? (state.h1Mode === 'apto' ? matchedBin.slatesApto : matchedBin.slatesReg) : null;
    if (list && list.length > 0) {
      state.h1BinFilter.slateKeys = new Set(list);
    } else {
      state.h1BinFilter = null;
    }
  }
  const binSlates = state.h1BinFilter?.slateKeys?.size > 0 ? state.h1BinFilter.slateKeys : null;

  const statsRows = getScopedRows({ year: state.year });
  const statsH3 = computeH3(statsRows);
  const statsH5 = computeH5(statsRows);
  const femApto = statsRows.filter((c) => c.apto && c.g === 'F');
  const femAlerts = femApto.filter((c) => countSignals(c, state.threshold).total >= 2).length;
  const pctAlerts = femApto.length > 0 ? femAlerts / femApto.length : 0;

  // Hero (Plenário 100 Cadeiras) & Boca da Taça Readouts
  const extraBin = state.h1BinFilter ? ` · H1 ${state.h1BinFilter.range}` : '';
  const isDefaultHero = state.year === 2022 && state.cargo === 'all' && !state.uf && !state.party && !state.h1BinFilter;
  const heroBadgeText = isDefaultHero
    ? 'Eleições 2022 · 27 UFs'
    : `Eleições ${state.year} · ${state.uf || '27 UFs'}${state.cargo !== 'all' ? ` · ${CARGO_LABEL[state.cargo]}` : ''}${state.party ? ` · ${state.party}` : ''}${extraBin}`;
  setText('hero-kicker-scope', state.uf
    ? `MULHERES NA POLÍTICA · ${UF_NAMES[state.uf].toUpperCase()} (${state.uf})`
    : 'MULHERES NA POLÍTICA · 27 UFs');
  setText('hero-scope-cargo', state.cargo === '6'
    ? 'CÂMARA DOS DEPUTADOS'
    : (state.cargo === '7' ? 'ASSEMBLEIAS ESTADUAIS' : 'CÂMARA & ASSEMBLEIAS'));
  updateHeroPlenario({
    cand: statsH5.pctCandF * 100,
    verba: statsH3.pctPubF * 100,
    eleitas: statsH5.pctEleitasF * 100,
    badgeText: heroBadgeText,
  });

  tweenPctText(document.getElementById('readout-cand'), statsH5.pctCandF);
  tweenPctText(document.getElementById('readout-verba'), statsH3.pctPubF);
  tweenPctText(document.getElementById('readout-votos'), statsH5.pctVotosF);
  tweenPctText(document.getElementById('readout-eleitas'), statsH5.pctEleitasF);
  tweenPctText(document.getElementById('readout-alertas'), pctAlerts);

  const recorteLabel = `${state.year} · ${CARGO_LABEL[state.cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil (27 UFs)'}${state.party ? ` · ${state.party}` : ''}${extraBin}`;
  const h1RecorteLabel = `2022 vs. 2026 · ${CARGO_LABEL[state.cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil (27 UFs)'}${state.party ? ` · ${state.party}` : ''}${state.year === 2018 ? ' · (2018 fora: coligações ≠ federações)' : ''}`;
  setText('methodology-recorte-val', recorteLabel);
  setText('recorte-h1-label', h1RecorteLabel);
  document.querySelectorAll('.active-recorte-text').forEach((el) => { el.textContent = recorteLabel; });
  setText('scope-summary', `${recorteLabel} · ${statsRows.length.toLocaleString('pt-BR')} candidaturas no recorte selecionado.`);
  syncRecorteChip();

  // H1
  const h1Classic = computeH1(getScopedRows({ year: state.year, ignoreH1Bin: true }));
  renderVerdictPill('verdict-h1', h1Classic.verdict);
  const qBin = h1Data.bins.find((b) => b.isQuota);
  const lt30Bins = h1Data.bins.filter((b) => b.zone === 'below');
  const gt33Bins = h1Data.bins.filter((b) => b.zone === 'above');
  const isApto = state.h1Mode === 'apto';
  const qVal22 = qBin ? (isApto ? qBin.a22.pct : qBin.r22.pct) : 0;
  const qVal26 = qBin ? (isApto ? qBin.a26.pct : qBin.r26.pct) : 0;
  const gt33Cur26 = gt33Bins.reduce((s, b) => s + (isApto ? b.a26.pct : b.r26.pct), 0);
  const lt30Reg22 = lt30Bins.reduce((s, b) => s + b.r22.pct, 0);
  const lt30Reg26 = lt30Bins.reduce((s, b) => s + b.r26.pct, 0);
  const lt30Apto22 = lt30Bins.reduce((s, b) => s + b.a22.pct, 0);
  const lt30Apto26 = lt30Bins.reduce((s, b) => s + b.a26.pct, 0);
  const lt30Cur22 = isApto ? lt30Apto22 : lt30Reg22;
  const lt30Cur26 = isApto ? lt30Apto26 : lt30Reg26;
  const leadYr = state.year === 2026 ? 2026 : 2022;
  const leadQ = leadYr === 2026 ? qVal26 : qVal22;
  const leadLt30 = leadYr === 2026 ? lt30Cur26 : lt30Cur22;

  const syncH1Title = (stepIdx) => {
    const isCustomScope = Boolean(state.uf || state.party || state.cargo !== 'all');
    const scopeSuffix = isCustomScope
      ? ` (${CARGO_LABEL[state.cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil'}${state.party ? ` · ${state.party}` : ''})`
      : '';
    if (stepIdx === 0) {
      setText('title-h1', `As chapas devem registrar no mínimo 30% de mulheres${scopeSuffix}`);
    } else if (stepIdx === 1) {
      setText('title-h1', qVal22 > 50 && !isCustomScope && !isApto
        ? 'Mais da metade das chapas para colada no piso, entre 30% e 33%'
        : `${fmtPctDirect(qVal22, 1)} das chapas ficam entre 30% e 33% em 2022 (${isApto ? 'Aptas' : 'Registradas'})${scopeSuffix}`);
    } else if (stepIdx === 2) {
      const isDefaultScope = !state.uf && !state.party && state.cargo === 'all';
      setText('title-h1', isDefaultScope && Math.round(qVal26 / 10) === 4
        ? `Em 2026, mais chapas rompem os 33% (${fmtPctDirect(gt33Cur26, 1)}), mas 4 a cada 10 chapas ainda param no piso`
        : `Em 2026, mais chapas rompem os 33% (${fmtPctDirect(gt33Cur26, 1)}), mas ${fmtPctDirect(qVal26, 1)} ainda param no piso${scopeSuffix}`);
    } else {
      setText('title-h1', `Depois da análise do TSE, chapas abaixo dos 30% sobem em 2022 (${fmtPctDirect(lt30Reg22, 1)} → ${fmtPctDirect(lt30Apto22, 1)}) e ficam em ${fmtPctDirect(lt30Apto26, 1)} em 2026${scopeSuffix}`);
    }
  };
  syncH1Title(stepOf('h1'));

  const cH1 = document.getElementById('canvas-h1');
  R.h1 = (step = stepOf('h1'), prevStep = stepOf('h1')) => {
    syncH1Title(step);
    renderH1Histogram(cH1, h1Data, {
      step,
      prevStep,
      width: getCanvasWidth(cH1),
      mode: state.h1Mode,
      prevMode: state.h1PrevMode,
      selectedBinId: state.h1BinFilter?.id || null,
      onSelectBin: (bin) => {
        if (!bin || state.h1BinFilter?.id === bin.id) {
          state.h1BinFilter = null;
        } else {
          const list = state.h1Mode === 'apto' ? bin.slatesApto : bin.slatesReg;
          if (list && list.length > 0) {
            state.h1BinFilter = { id: bin.id, range: bin.range, slateKeys: new Set(list) };
          }
        }
        update();
      },
    });
  };
  R.h1();
  state.h1PrevMode = state.h1Mode;

  // H2
  const h2Gap = computeH2GapEvolution(APP_DATA.candidates, {
    cargo: state.cargo,
    uf: state.uf || null,
    slateKeys: binSlates,
    selectedParty: state.party,
    limit: 10,
  });
  const h2b22Rows = getScopedRows({ year: 2022 });
  const h2b26Rows = getScopedRows({ year: 2026 });
  const h2b22 = computeH2PublicVsPrivate(computeH2(h2b22Rows), { selectedParty: state.party });
  const h2b26 = computeH2PublicVsPrivate(computeH2(h2b26Rows), { selectedParty: state.party });
  renderVerdictPill('verdict-h2', h2Gap.verdict);
  const ratioValid = h2Gap.rows.filter((r) => r.medM2026 > 0 && r.medF2022 !== null);
  const belowParity22Count = ratioValid.filter((r) => r.medF2022 < r.medM2022).length;
  const belowParity26Count = ratioValid.filter((r) => r.medF2026 < r.medM2026).length;

  const h2ScopeSuffix = `${CARGO_LABEL[state.cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil'}${extraBin}`;
  const h2CompScope = state.party ? `${state.party} · ${h2ScopeSuffix}` : `Todos os Partidos · ${h2ScopeSuffix}`;
  const isCustomH2 = Boolean(state.party || state.uf || state.cargo !== 'all' || state.h1BinFilter);
  const h2TitleScope = isCustomH2 ? ` (${h2CompScope})` : '';
  const syncH2UI = (stepIdx) => {
    const legEl = document.getElementById('legend-h2');
    const recEl = document.getElementById('recorte-h2-label');
    if (stepIdx >= 3) {
      setText('title-h2', `Em 2026${h2TitleScope}, ${fmtPct(h2b26.pubShareF)} da verba das mulheres ainda vem do fundo público versus ${fmtPct(h2b26.pubShareM)} dos homens`);
      if (recEl) recEl.textContent = `${h2CompScope} · Composição da Receita (2022 vs. 2026)`;
      if (legEl) {
        legEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:#007D5B"></i> Fundo Público (FEFC/FP)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:#6366F1;border:1px solid #4338CA"></i> Recursos Privados / Próprios</span>
        `;
      }
    } else if (stepIdx === 2) {
      setText('title-h2', `Em 2022${h2TitleScope}, ${fmtPct(h2b22.pubShareF)} da verba das mulheres veio do fundo público versus ${fmtPct(h2b22.pubShareM)} dos homens`);
      if (recEl) recEl.textContent = `${h2CompScope} · Composição da Receita (2022)`;
      if (legEl) {
        legEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch" style="background:#007D5B"></i> Fundo Público (FEFC/FP)</span>
          <span class="legend-item"><i class="legend-swatch" style="background:#6366F1;border:1px solid #4338CA"></i> Recursos Privados / Próprios</span>
        `;
      }
    } else if (stepIdx === 0) {
      setText('title-h2', ratioValid.length > 0
        ? `Em 2022, a mediana de repasses para candidatas foi menor que a dos candidatos em ${belowParity22Count} dos ${ratioValid.length} maiores partidos`
        : 'Sem partidos com amostra mínima (≥5 candidatas e ≥5 candidatos em 2022 e 2026) neste recorte');
      if (recEl) recEl.textContent = `${ratioValid.length} Maiores Partidos · ${h2ScopeSuffix}`;
      if (legEl) {
        legEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch is-circle" style="background:#0284C7"></i> 2022</span>
          <span class="legend-item"><i class="legend-swatch is-circle" style="background:#FA532E"></i> 2026</span>
        `;
      }
    } else {
      setText('title-h2', ratioValid.length > 0
        ? `Em 2026, ${belowParity26Count} dos ${ratioValid.length} grandes partidos ainda dão menos verba proporcional às mulheres`
        : 'Sem partidos com amostra mínima (≥5 candidatas e ≥5 candidatos em 2022 e 2026) neste recorte');
      if (recEl) recEl.textContent = `${ratioValid.length} Maiores Partidos · ${h2ScopeSuffix} · Razão 2022 → 2026`;
      if (legEl) {
        legEl.innerHTML = `
          <span class="legend-item"><i class="legend-swatch is-circle" style="background:#0284C7"></i> 2022</span>
          <span class="legend-item"><i class="legend-swatch is-circle" style="background:#FA532E"></i> 2026</span>
        `;
      }
    }
  };

  const cH2 = document.getElementById('canvas-h2');
  R.h2 = (step = stepOf('h2'), prevStep = stepOf('h2')) => {
    syncH2UI(step);
    renderH2Dumbbell(cH2, h2Gap, h2b22, h2b26, {
      step,
      prevStep,
      width: getCanvasWidth(cH2),
      selectedParty: state.party,
      onSelectParty: toggleParty,
      onClearParty: clearParty,
    });
  };
  R.h2();

  // H2C — Diferença entre razão da mediana Pública e Privada por partido (ano de referência 2022 ou 2026)
  const h2DiffData = computeH2SourceRatios(APP_DATA.candidates, {
    cargo: state.cargo,
    uf: state.uf || null,
    selectedParty: state.party || '',
    slateKeys: binSlates,
    year: state.h2DiffYear,
    limit: 10,
  });
  const h2DiffParties = h2DiffData.partyRows || [];
  const fmtDiffInline = (v) => (v !== null && Number.isFinite(v) ? `${v >= 0 ? '+' : '−'}${Math.abs(v).toFixed(2).replace('.', ',')}` : '—');
  const privBelowCount = h2DiffParties.filter((r) => r.privRatio !== null && Number(r.privRatio.toFixed(2)) < 1.0).length;
  const pubGe1Count = h2DiffParties.filter((r) => r.pubRatio !== null && Number(r.pubRatio.toFixed(2)) >= 1.0).length;
  const posDiffCount = h2DiffParties.filter((r) => r.diff !== null && r.diff > 0).length;
  const topDiffParty = h2DiffParties[0] || null;
  setText(
    'recorte-h2-diff-label',
    `${state.h2DiffYear} · ${h2DiffParties.length} Maiores Partidos · ${h2ScopeSuffix} (Candidaturas aptas)`,
  );
  const cH2Diff = document.getElementById('canvas-h2-diff');
  R.h2diff = (step = stepOf('h2diff'), prevStep = stepOf('h2diff')) => {
    const legDiffEl = document.getElementById('legend-h2-diff');
    if (legDiffEl) {
      legDiffEl.innerHTML = `<span class="legend-item"><i class="legend-swatch is-circle" style="background:#6366F1"></i> Recursos Privados / Próprios (F÷M)</span>
         <span class="legend-item"><i class="legend-swatch is-circle" style="background:#007D5B"></i> Fundo Público FEFC+FP (F÷M)</span>
         <span class="legend-item"><i class="legend-swatch is-circle" style="background:#142620"></i> Diferença (Púb − Priv)</span>`;
    }
    if (!h2DiffData.hasPartyData) {
      setText('title-h2-diff', `Sem amostra suficiente neste recorte (${state.h2DiffYear} · ${h2ScopeSuffix}) para calcular razões pública e privada por partido`);
    } else if (privBelowCount === h2DiffParties.length) {
      setText(
        'title-h2-diff',
        `Em ${state.h2DiffYear}, mulheres ficam atrás dos homens nos Recursos Privados em todos os ${h2DiffParties.length} maiores partidos, mas igualam ou superam no Fundo Público em ${pubGe1Count}`,
      );
    } else {
      setText(
        'title-h2-diff',
        `Em ${state.h2DiffYear}, mulheres igualam ou superam homens no Fundo Público em ${pubGe1Count} de ${h2DiffParties.length} maiores partidos, mas ficam atrás no Privado em ${privBelowCount}`,
      );
    }
    renderH2SourceRatioDiff(cH2Diff, h2DiffData, {
      step: 1,
      prevStep: prevStep < 0 ? -1 : 1,
      width: getCanvasWidth(cH2Diff),
      selectedParty: state.party,
      onSelectParty: toggleParty,
      onClearParty: clearParty,
    });
  };
  R.h2diff();

  // H3 (escala 1:1 15%–65%, rotulando apenas os 5 piores por distância em p.p., transição fluida Geral -> Federal)
  const cH3 = document.getElementById('canvas-h3');
  R.h3 = (step = stepOf('h3'), prevStep = stepOf('h3')) => {
    const h3Rows = getScopedRows({ year: state.year, cargo: state.h3Cargo, ignoreParty: true });
    const h3 = computeH3(h3Rows);
    renderVerdictPill('verdict-h3', h3.verdict);
    setText('recorte-h3-label', `${state.year} · ${CARGO_LABEL[state.h3Cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil'}`);
    if (h3.parties.length === 0) {
      setText('title-h3', `Sem partidos com amostra mínima neste recorte (${state.year})`);
    } else if (step === 0) {
      setText('title-h3', 'Mulheres devem receber ao menos 30% do fundo público e o repasse precisa acompanhar o peso delas na chapa');
    } else {
      setText('title-h3', h3.subfinancedCount > 0
        ? `Em ${h3.subfinancedCount} de ${h3.parties.length} partidos, o repasse do fundo público às mulheres fica abaixo da proporção de candidatas`
        : `Todas as ${h3.parties.length} legendas analisadas em ${state.year} alcançam proporcionalidade no Fundo Público (razão ${h3.equityRatio.toFixed(2).replace('.', ',')}×)`);
    }
    renderH3Scatter(cH3, h3, {
      step,
      prevStep,
      width: getCanvasWidth(cH3),
      selectedParty: state.party,
      onSelectParty: toggleParty,
      onClearParty: clearParty,
    });
  };
  R.h3();

  // H4 (Sankey interativo em 3 colunas: Origem -> Gênero -> Destinos separados)
  const h4Rows = getScopedRows({ year: state.h4Year });
  const h4Sankey = computeH4Sankey1000(h4Rows);
  const h4F = (h4Sankey.profiles || []).find((n) => n.id === 'f');
  const h4M = (h4Sankey.profiles || []).find((n) => n.id === 'm');
  const h4FPubPct = h4F && h4F.recTotal > 0 ? (h4F.pub / h4F.recTotal) * 100 : 0;
  const h4MPubPct = h4M && h4M.recTotal > 0 ? (h4M.pub / h4M.recTotal) * 100 : 0;
  const h4FSharedPct = h4F && h4F.expTotal > 0 ? (h4F.shared / h4F.expTotal) * 100 : 0;
  const h4MSharedPct = h4M && h4M.expTotal > 0 ? (h4M.shared / h4M.expTotal) * 100 : 0;
  setText('recorte-h4-label', `${state.h4Year} · Candidaturas Aptas · Origem → Gênero → Destino · Prestação de Contas TSE`);

  const cH4 = document.getElementById('canvas-h4');
  R.h4 = (step = stepOf('h4'), prevStep = stepOf('h4')) => {
    syncStepControlsVisibility('h4', step);
    if (h4Sankey.totRec <= 0 || h4Sankey.totExp <= 0) {
      setText('title-h4', `Sem dados financeiros suficientes de candidaturas aptas neste recorte (${state.h4Year})`);
    } else if (step === 0) {
      setText('title-h4', `Em ${state.h4Year}, ${fmtPctDirect(h4FPubPct, 1)} da receita das candidatas aptas vem do Fundo Público, contra ${fmtPctDirect(h4MPubPct, 1)} entre homens`);
    } else {
      setText('title-h4', `Entre candidaturas aptas (${state.h4Year}), ${fmtPctDirect(h4Sankey.sharedPct, 1)} dos gastos vão para fornecedores compartilhados — em proporção quase igual entre mulheres (${fmtPctDirect(h4FSharedPct, 1)}) e homens (${fmtPctDirect(h4MSharedPct, 1)})`);
    }
    renderH4Sankey(cH4, h4Sankey, { step, prevStep, width: getCanvasWidth(cH4) });
  };
  R.h4();

  // H5
  const h5Rows = getScopedRows({ year: state.h5Year, ignoreParty: true });
  const h5 = computeH5(h5Rows, { selectedParty: state.party });
  const brasilH5 = computeH5(filterCandidates(APP_DATA.candidates, { year: state.h5Year, cargo: state.cargo }));
  renderVerdictPill('verdict-h5', h5.verdict);
  setText('recorte-h5-label', `${state.h5Year} · ${CARGO_LABEL[state.cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil (27 UFs)'}`);
  setText('h5-s0-year', String(state.h5Year));
  setText('h5-s2-year', String(state.h5Year));
  if (h5.byParty.length > 0) {
    const minCand = Math.min(...h5.byParty.map((p) => p.pctCandF));
    const maxCand = Math.max(...h5.byParty.map((p) => p.pctCandF));
    const meanDropUrnaPP = (h5.byParty.reduce((acc, p) => acc + (p.pctCandF - p.pctVotosF), 0) / h5.byParty.length) * 100;
    const finalDropPP = Math.abs((h5.pctVotosF - h5.pctEleitasF) * 100);
    setText('h5-s0-range', `${fmtPct(minCand)} e ${fmtPct(maxCand)}`);
    setText('h5-s1-drop', `${meanDropUrnaPP.toFixed(1).replace('.', ',')} p.p.`);
    setText('h5-s2-eleitas', fmtPct(h5.pctEleitasF));
    setText('h5-s2-cand', fmtPct(h5.pctCandF));
    setText('h5-s2-finaldrop', `${finalDropPP.toFixed(1).replace('.', ',')} p.p.`);
  }
  const dropVoteCount = h5.byParty.filter((p) => p.pctVotosF < p.pctCandF * 0.78).length;
  const elect30Count = h5.byParty.filter((p) => p.pctEleitasF >= 0.30).length;
  const syncH5Title = (stepIdx) => {
    const allStartAbove30 = h5.byParty.every((p) => p.pctCandF >= 0.30);
    if (h5.byParty.length === 0) {
      setText('title-h5', `Sem partidos com cadeiras eleitas suficientes neste recorte (${state.h5Year})`);
    } else if (stepIdx === 0) {
      setText('title-h5', allStartAbove30
        ? `Nos ${h5.byParty.length} maiores partidos, as candidatas largam acima dos 30%`
        : `Nos ${h5.byParty.length} maiores partidos (${state.h5Year}), as candidatas largam com média de ${fmtPct(h5.pctCandF)}`);
    } else if (stepIdx === 1) {
      setText('title-h5', `Em ${state.h5Year}, a participação feminina despenca em ${dropVoteCount} dos ${h5.byParty.length} maiores partidos já nos votos nominais`);
    } else {
      setText('title-h5', elect30Count === 0
        ? `Em ${state.h5Year}, nenhum dos ${h5.byParty.length} maiores partidos elegeu 30% de mulheres`
        : `Em ${state.h5Year}, apenas ${elect30Count} de ${h5.byParty.length} maiores partidos atingem 30% entre eleitos`);
    }
  };

  const cH5 = document.getElementById('canvas-h5');
  R.h5 = (step = stepOf('h5'), prevStep = stepOf('h5')) => {
    syncH5Title(step);
    renderH5Conversion(cH5, h5, {
      step,
      prevStep,
      width: getCanvasWidth(cH5),
      selectedParty: state.party,
      brasilSummary: brasilH5,
      onSelectParty: toggleParty,
      onClearParty: clearParty,
    });
  };
  R.h5();

  // H6 (Votação residual, Conta zerada e Lote padronizado em candidaturas APTAS: 2018 F -> 2022 F -> 2026 F -> F+M)
  const h6Series = computeH6Series(APP_DATA.candidates, {
    cargo: state.cargo,
    uf: state.uf || null,
    party: state.party || null,
    slateKeys: binSlates,
    voteThreshold: state.threshold,
  });

  const cH6 = document.getElementById('canvas-h6');
  R.h6 = (step = stepOf('h6'), prevStep = stepOf('h6')) => {
    const activeYr = step === 0 ? 2018 : (step === 1 ? 2022 : (step === 2 ? 2026 : state.h6Year));
    const yObj = h6Series.byYear[activeYr] || h6Series.byYear[2026];
    const fS6 = yObj?.summary?.F || { n: 1, sigA: 0, sigB: 0, sigC: 0 };
    const mS6 = yObj?.summary?.M || { n: 1, sigA: 0, sigB: 0, sigC: 0 };
    const fA = fS6.sigA / (fS6.n || 1);
    const fB = fS6.sigB / (fS6.n || 1);
    const fC = fS6.sigC / (fS6.n || 1);
    const mA = mS6.sigA / (mS6.n || 1);
    const mC = mS6.sigC / (mS6.n || 1);
    const h6Verdict = {
      status: 'inconclusivo',
      label: 'Inconclusivo',
      reason: `Em ${activeYr}, votação residual (${fmtPct(fA)} F vs. ${fmtPct(mA)} M), conta zerada (${fmtPct(fB)} vs. ${fmtPct(mS6.sigB / (mS6.n || 1))}) e lote padronizado (${fmtPct(fC)} vs. ${fmtPct(mC)}) têm taxas próximas entre gêneros.`,
    };
    renderVerdictPill('verdict-h6', h6Verdict);
    setText('recorte-h6-label', step >= 3
      ? `${activeYr} · Apenas candidaturas aptas · Mulheres vs. Homens`
      : `${activeYr} · Apenas candidaturas aptas · Somente Mulheres`);
    const h6CardTitle = document.getElementById('h6-step3-title');
    const h6CardText = document.getElementById('h6-step3-text');
    if (h6CardTitle && h6CardText) {
      const cardYr = state.h6Year;
      if (cardYr === 2018) {
        h6CardTitle.textContent = 'Votação residual era muito mais comum entre mulheres';
        h6CardText.innerHTML = 'Ao comparar candidaturas aptas em 2018, contas zeradas (6,2% vs. 6,3%) e repasses padronizados (28,0% vs. 23,0%) já apareciam em patamares parecidos entre os gêneros — mas a votação mínima (até 10 votos) era 5,3 vezes mais frequente entre as mulheres (3,2% contra 0,6%). Sem registros de atos de campanha na rua, o dado financeiro isolado ainda é inconclusivo. <em>(Alterne entre os anos para ver a evolução.)</em>';
      } else if (cardYr === 2022) {
        h6CardTitle.textContent = 'Os indicadores começam a convergir entre os gêneros';
        h6CardText.innerHTML = 'Na eleição de 2022, homens e mulheres já registram taxas muito próximas: 3,6% vs. 3,0% na votação até 10 votos, 5,5% vs. 6,9% nas contas zeradas e 35,6% vs. 33,8% nos repasses idênticos em lote. A vantagem desproporcional da votação residual feminina recua drasticamente, mas a falta de dados de campanha efetiva mantém o diagnóstico inconclusivo.';
      } else {
        h6CardTitle.textContent = 'Os indicadores se mantêm próximos entre os gêneros';
        h6CardText.innerHTML = 'Em 2026, os registros masculinos e femininos ficam muito próximos: 2,1% vs. 1,6% na votação até 10 votos, 4,5% vs. 6,0% nas contas zeradas e exatos 39,0% para ambos nos repasses padronizados. Como a contabilidade passou a seguir o mesmo padrão nos dois grupos, os indicadores sozinhos são inconclusivos sem observar o terceiro critério da Súmula 73: a presença real de campanha na rua.';
      }
    }
    if (step >= 3) {
      const ratioA = mA > 0 ? fA / mA : 0;
      if (activeYr === 2018) {
        setText('title-h6', ratioA >= 1.5
          ? `Em 2018, mulheres têm ${ratioA.toFixed(1).replace('.', ',')}× mais casos de votação mínima que homens (${fmtPct(fA)} contra ${fmtPct(mA)})`
          : `Em 2018, votação mínima marca ${fmtPct(fA)} entre mulheres contra ${fmtPct(mA)} entre homens`);
      } else if (activeYr === 2022) {
        setText('title-h6', 'Em 2022, diferença entre mulheres e homens diminui nos três sinais de alerta');
      } else {
        setText('title-h6', Math.abs(fC - mC) < 0.002
          ? `Em 2026, mulheres e homens empatam nos repasses em lote (${fmtPct(fC)}) e têm taxas muito próximas nos demais sinais`
          : `Em 2026, mulheres e homens ficam próximos nos repasses em lote (${fmtPct(fC)} vs. ${fmtPct(mC)}) e nos demais sinais`);
      }
    } else if (step === 0) {
      setText('title-h6', `Em 2018, ${fmtPct(fC)} das candidatas receberam repasses idênticos e ${fmtPct(fA)} tiveram até ${state.threshold} votos`);
    } else if (step === 1) {
      setText('title-h6', `Em 2022, repasses idênticos sobem para ${fmtPct(fC)}, enquanto contas zeradas (${fmtPct(fB)}) recuam`);
    } else {
      setText('title-h6', `Em 2026, ${fmtPct(fC)} das candidatas recebem repasses padronizados; contas zeradas recuam a ${fmtPct(fB)}`);
    }
    renderH6Signals(cH6, h6Series, {
      step,
      prevStep,
      width: getCanvasWidth(cH6),
      year: state.h6Year,
    });
  };
  R.h6();

  // Slopegraph Comparativo 30%–33% vs. >33%, excluindo <30%
  const limiarRows = getScopedRows({ year: state.limiarYear, ignoreParty: state.limiarUnit === 'party' });
  const limiarData = computeThresholdBandComparison(limiarRows, { unit: state.limiarUnit });
  renderVerdictPill('verdict-limiar', limiarData.verdict);
  const unitNameLimiar = state.limiarUnit === 'party' ? 'Por Partido' : 'Por Chapa';
  const unitPluralLimiar = state.limiarUnit === 'party' ? 'Partidos' : 'Chapas';
  setText('recorte-limiar-label', `${state.limiarYear} · ${unitNameLimiar} (exclui <30%)`);
  const syncLimiarTitle = (stepIdx) => {
    if (limiarData.inconclusive) {
      setText('title-limiar', `${unitNameLimiar} (${state.limiarYear}): amostra insuficiente neste recorte`);
      return;
    }
    if (stepIdx === 0) {
      const medLift = limiarData.floor.medF > 0
        ? Math.round(((limiarData.above.medF - limiarData.floor.medF) / limiarData.floor.medF) * 100)
        : 0;
      setText('title-limiar', `${unitPluralLimiar} acima de 33% garantem investimento mediano ${medLift >= 0 ? `${medLift}% maior` : `${Math.abs(medLift)}% menor`} e mais fundo público às candidatas`);
    } else if (stepIdx === 1) {
      setText('title-limiar', `Chapas presas ao piso concentram mais verba no topo: ${fmtPctDirect(limiarData.floor.concTop10Pct, 1)} do fundo feminino fica com apenas 10% das candidatas contra ${fmtPctDirect(limiarData.above.concTop10Pct, 1)} acima de 33%`);
    } else {
      setText('title-limiar', `Chapas acima de 33% elegem ${fmtPctDirect(limiarData.above.pctEleitasF, 1)} de mulheres contra ${fmtPctDirect(limiarData.floor.pctEleitasF, 1)} nas que estacionam no piso mínimo`);
    }
  };

  const cLimiar = document.getElementById('canvas-limiar');
  R.limiar = (step = stepOf('limiar'), prevStep = stepOf('limiar')) => {
    syncLimiarTitle(step);
    renderThresholdCompare(cLimiar, limiarData, {
      step,
      prevStep,
      width: getCanvasWidth(cLimiar),
      year: state.limiarYear,
    });
  };
  R.limiar();

  // Ato 5 — Onde a Cota Vira Voto (Top 3 Eleitas fixo + Rankings + Comparador + Etapa Crítica)
  const ato5Data = computeAto5Geography(APP_DATA.candidates, {
    year: state.ato5Year,
    cargo: state.ato5Cargo,
    party: state.party || '',
    slateKeys: binSlates,
    ufList: Object.keys(UF_NAMES).sort(),
  });
  const ato5CritData = computeH9AndParallel(getScopedRows({
    year: state.ato5Year,
    cargo: state.ato5Cargo,
    ignoreUF: true,
    ignoreParty: true,
  }));
  renderVerdictPill('verdict-h9', ato5CritData.verdict);

  const cargoTagAto5 = state.ato5Cargo === 'all' ? 'Todos os cargos' : CARGO_LABEL[state.ato5Cargo];
  const partyTagAto5 = state.party ? ` · ${state.party}` : '';
  setText('ato5-context-tag', `${state.ato5Year} · ${cargoTagAto5}${partyTagAto5} · Dados reais TSE`);
  setText('ato5-eligible-note', `${ato5Data.eligibleCount} de 27 UFs com amostra válida · contorno geográfico real (IBGE)`);

  const eligibleAto5 = ato5Data.rows.filter((r) => r.validSample);
  const topLeaderAto5 = (key) => [...eligibleAto5].sort((a, b) => (b[key] - a[key]) || a.uf.localeCompare(b.uf))[0];
  const top3Text = ato5Data.top3Eleitas.map((d) => `#${d.top3Rank} ${d.uf} (${fmtPctDirect(d.eleitasPct, 1)})`).join(', ') || 'sem amostra';
  const medRatioTop = topLeaderAto5('medRatio');

  // Síntese (#recap-1..5) totalmente sincronizada com os filtros ativos
  const r6Yr = h6Series.byYear[state.year] || h6Series.byYear[2022];
  const r6F = r6Yr?.summary?.F || { n: 1, sigA: 0, sigB: 0, sigC: 0 };
  const r6M = r6Yr?.summary?.M || { n: 1, sigA: 0, sigB: 0, sigC: 0 };
  setText('recap-1', state.year === 2018
    ? `Série estrutural de chapas (${CARGO_LABEL[state.cargo]} · ${state.uf ? UF_NAMES[state.uf] : 'Brasil'}): 2022 registra ${fmtPctDirect(qVal22, 1)} em 30%–33% (${fmtPctDirect(lt30Cur22, 1)} abaixo de 30%) e 2026 registra ${fmtPctDirect(qVal26, 1)}.`
    : `Em ${leadYr} (${recorteLabel}), ${fmtPctDirect(leadQ, 1)} das chapas ficam entre 30% e 33% (${fmtPctDirect(leadLt30, 1)} abaixo de 30%): o piso funciona como teto.`);
  const privShareF26 = Math.max(0, 1 - (h2b26.pubShareF || 0));
  const privShareM26 = Math.max(0, 1 - (h2b26.pubShareM || 0));
  const privContrastText = h2DiffData.hasPartyData
    ? ` No contraste por origem (${state.h2DiffYear}), elas igualam ou superam homens no Fundo Público em ${pubGe1Count} de ${h2DiffParties.length} siglas, mas ficam atrás nos Recursos Privados/Próprios em ${privBelowCount} (${fmtPct(privShareF26)} do caixa feminino vs. ${fmtPct(privShareM26)} dos homens em 2026).`
    : ` Já os Recursos Privados/Próprios somam apenas ${fmtPct(privShareF26)} do caixa feminino em 2026 contra ${fmtPct(privShareM26)} entre homens.`;
  setText('recap-2', ratioValid.length > 0
    ? `Em ${belowParity26Count} de ${ratioValid.length} maiores partidos (2026), mulheres seguem com mediana menor; o Fundo Público soma ${fmtPct(h2b22.pubShareF)} (2022) e ${fmtPct(h2b26.pubShareF)} (2026) entre mulheres.${privContrastText}`
    : `Sem partidos com amostra mínima em 2022–2026 para o dumbbell; o Fundo Público soma ${fmtPct(h2b22.pubShareF)} (2022) e ${fmtPct(h2b26.pubShareF)} (2026) entre mulheres.${privContrastText}`);
  setText('recap-3', `Em ${state.year}, mulheres são ${fmtPct(statsH5.pctCandF)} das candidatas, ${fmtPct(statsH5.pctVotosF)} dos votos e ${fmtPct(statsH5.pctEleitasF)} das eleitas; no recorte ${state.limiarYear}, >33% atinge ${fmtPctDirect(limiarData.above.pctEleitasF, 1)} vs. ${fmtPctDirect(limiarData.floor.pctEleitasF, 1)} em 30%–33%.`);
  setText('recap-4', `Em ${state.year} (≤${state.threshold} votos): votação residual ${fmtPct(r6F.sigA / (r6F.n || 1))} F vs. ${fmtPct(r6M.sigA / (r6M.n || 1))} M; conta zerada ${fmtPct(r6F.sigB / (r6F.n || 1))} vs. ${fmtPct(r6M.sigB / (r6M.n || 1))}; lote padronizado ${fmtPct(r6F.sigC / (r6F.n || 1))} vs. ${fmtPct(r6M.sigC / (r6M.n || 1))}.`);
  setText('recap-5', `Em ${state.ato5Year} (${cargoTagAto5}), lideram em eleitas ${top3Text}; na razão da mediana lidera ${medRatioTop ? `${medRatioTop.uf} (${medRatioTop.medRatio.toFixed(2).replace('.', ',')}×)` : '—'}.`);

  const mapResetBtn = document.getElementById('btn-map-reset-uf');
  if (mapResetBtn) {
    mapResetBtn.hidden = !state.ato5SelectedUf;
    if (state.ato5SelectedUf) mapResetBtn.textContent = `Limpar ${state.ato5SelectedUf} ×`;
  }

  const cAto5Steps = document.getElementById('ato5-steps-col');
  const cAto5Map = document.getElementById('canvas-h9-map');
  const cAto5Callouts = document.getElementById('ato5-compact-callouts');

  const syncAto5StepUI = (stepIdx) => {
    const stepMeta = ATO5_STEPS[Math.max(0, Math.min(ATO5_STEPS.length - 1, stepIdx))];
    const isCritView = state.ato5View === 'critica';
    setText('title-h9', `${(isCritView ? ATO5_STEPS[5] : stepMeta).title} (${state.ato5Year} · ${cargoTagAto5})`);

    document.querySelectorAll('[data-ato5-view]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ato5View === state.ato5View);
    });
    const critPanelGrp = document.getElementById('ato5-crit-panel-group');
    if (critPanelGrp) critPanelGrp.classList.toggle('is-hidden', !isCritView);
    document.querySelectorAll('[data-ato5-crit-panel]').forEach((b) => {
      b.classList.toggle('active', b.dataset.ato5CritPanel === state.ato5CritPanel);
    });

    const legWrap = document.getElementById('ato5-legend-wrap');
    if (legWrap) {
      legWrap.hidden = isCritView;
      if (!isCritView) {
        legWrap.innerHTML = `<span class="legend-item"><i class="legend-swatch" style="background:#D946BE"></i> <span id="ato5-legend-top3">Top 3 Mulheres Eleitas (fixo)</span></span>
           <span class="legend-item"><i class="legend-swatch" style="background:#B8D8C9;border:1px solid #86B39F"></i> Ranking (27 UFs)</span>`;
      }
    }
    const critLegend = document.getElementById('ato5-crit-legend');
    if (critLegend) critLegend.hidden = !isCritView;
  };

  const handleHoverAto5 = (uf) => {
    state.ato5HoveredUf = uf;
    highlightAto5UF(cAto5Map, cAto5Callouts, cAto5Steps, state.ato5HoveredUf || state.ato5SelectedUf);
  };

  const handleSelectAto5 = (uf) => {
    const nextUf = state.ato5SelectedUf === uf ? '' : uf;
    state.ato5SelectedUf = nextUf;
    if (nextUf && nextUf !== state.ato5CompareA) state.ato5CompareB = nextUf;
    update();
  };

  R.h9 = (step = stepOf('h9'), prevStep = step) => {
    syncAto5StepUI(step);
    renderAto5StepCards(cAto5Steps, ato5Data, {
      activeStep: step,
      prevStep,
      selectedUF: state.ato5SelectedUf,
      compareUfA: state.ato5CompareA,
      compareUfB: state.ato5CompareB,
      critData: ato5CritData,
      onHoverUF: handleHoverAto5,
      onSelectUF: handleSelectAto5,
      onChangeCompare: (a, b) => {
        state.ato5CompareA = a;
        state.ato5CompareB = b;
        update();
      },
    });
    renderAto5MapStage(cAto5Map, cAto5Callouts, APP_DATA.brUf, ato5Data, {
      step,
      prevStep,
      width: Math.min(500, Math.max(300, cAto5Map?.clientWidth || 440)),
      hoveredUF: state.ato5HoveredUf,
      selectedUF: state.ato5SelectedUf,
      rankingExpanded: state.ato5RankingExpanded,
      viewMode: state.ato5View,
      critPanel: state.ato5CritPanel,
      critData: ato5CritData,
      selectedParty: state.party,
      onHoverUF: handleHoverAto5,
      onSelectUF: handleSelectAto5,
      onClearUF: () => {
        state.ato5SelectedUf = '';
        update();
      },
      onToggleRanking: () => {
        state.ato5RankingExpanded = !state.ato5RankingExpanded;
        const curStep = cAto5Map?.__ato5State?.currentStep ?? stepOf('h9');
        if (R.h9) R.h9(curStep, curStep);
      },
      onSelectParty: toggleParty,
    });
  };
  R.h9();
}

function syncH1ModeButtons() {
  document.querySelectorAll('[data-h1-mode]').forEach((b) => {
    b.classList.toggle('active', b.dataset.h1Mode === state.h1Mode);
  });
}

function bindEvents() {
  // Controles locais dos gráficos
  document.querySelectorAll('[data-h1-mode]').forEach((btn) => {
    btn.addEventListener('click', () => {
      clearTimeout(h1AutoTimer);
      state.h1UserLocked = true;
      state.h1PrevMode = state.h1Mode;
      state.h1Mode = btn.dataset.h1Mode;
      syncH1ModeButtons();
      update();
    });
  });

  document.querySelectorAll('[data-h2-diff-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.h2DiffYear = Number(btn.dataset.h2DiffYear);
      document.querySelectorAll('[data-h2-diff-year]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
      if (R.h2diff) R.h2diff(stepOf('h2diff'), -1);
    });
  });

  document.querySelectorAll('[data-h3-cargo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.h3Cargo = btn.dataset.h3Cargo;
      state.h3CargoLocked = true;
      document.querySelectorAll('[data-h3-cargo]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
  });

  document.querySelectorAll('[data-h4-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.h4Year = Number(btn.dataset.h4Year);
      document.querySelectorAll('[data-h4-year]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
  });

  document.querySelectorAll('[data-h5-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.h5Year = Number(btn.dataset.h5Year);
      document.querySelectorAll('[data-h5-year]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
  });

  document.querySelectorAll('[data-h6-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.h6Year = Number(btn.dataset.h6Year);
      state.h6UserLocked = true;
      document.querySelectorAll('[data-h6-year]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
  });

  document.querySelectorAll('[data-limiar-unit]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.limiarUnit = btn.dataset.limiarUnit;
      document.querySelectorAll('[data-limiar-unit]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
      if (R.limiar) R.limiar(stepOf('limiar'), -1);
    });
  });

  document.querySelectorAll('[data-limiar-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.limiarYear = Number(btn.dataset.limiarYear);
      document.querySelectorAll('[data-limiar-year]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
      if (R.limiar) R.limiar(stepOf('limiar'), -1);
    });
  });

  document.querySelectorAll('[data-ato5-view]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ato5View = btn.dataset.ato5View;
      state.ato5ViewLocked = true;
      const cur = stepOf('h9');
      if (R.h9) R.h9(cur, cur);
    });
  });

  document.querySelectorAll('[data-ato5-crit-panel]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ato5CritPanel = btn.dataset.ato5CritPanel;
      state.ato5View = 'critica';
      state.ato5ViewLocked = true;
      const cur = stepOf('h9');
      if (R.h9) R.h9(cur, cur);
    });
  });

  document.querySelectorAll('[data-ato5-cargo]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ato5Cargo = btn.dataset.ato5Cargo;
      document.querySelectorAll('[data-ato5-cargo]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
  });

  document.querySelectorAll('[data-ato5-year]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.ato5Year = Number(btn.dataset.ato5Year);
      document.querySelectorAll('[data-ato5-year]').forEach((b) => b.classList.toggle('active', b === btn));
      update();
    });
  });

  document.getElementById('filter-threshold')?.addEventListener('input', (e) => {
    state.threshold = Number(e.target.value);
    setText('threshold-out', String(state.threshold));
    update();
  });

  // Filtros da Boca da Taça
  document.getElementById('filter-year')?.addEventListener('change', (e) => {
    state.year = Number(e.target.value);
    if (state.year === 2022 || state.year === 2026) {
      state.h2DiffYear = state.year;
      state.h4Year = state.year;
      state.h5Year = state.year;
      state.limiarYear = state.year;
      document.querySelectorAll('[data-h2-diff-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h2DiffYear) === state.h2DiffYear));
      document.querySelectorAll('[data-h4-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h4Year) === state.h4Year));
      document.querySelectorAll('[data-h5-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h5Year) === state.h5Year));
      document.querySelectorAll('[data-limiar-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.limiarYear) === state.limiarYear));
    }
    state.ato5Year = state.year;
    state.h6Year = state.year;
    state.h6UserLocked = true;
    document.querySelectorAll('[data-ato5-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.ato5Year) === state.ato5Year));
    document.querySelectorAll('[data-h6-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h6Year) === state.h6Year));
    populateSelects();
    update();
  });

  document.getElementById('filter-cargo')?.addEventListener('change', (e) => {
    state.cargo = e.target.value;
    state.h3Cargo = state.cargo;
    state.h3CargoLocked = false;
    state.ato5Cargo = state.cargo;
    document.querySelectorAll('[data-h3-cargo]').forEach((b) => b.classList.toggle('active', b.dataset.h3Cargo === state.h3Cargo));
    document.querySelectorAll('[data-ato5-cargo]').forEach((b) => b.classList.toggle('active', b.dataset.ato5Cargo === state.ato5Cargo));
    populateSelects();
    update();
  });

  document.getElementById('filter-uf')?.addEventListener('change', (e) => {
    state.uf = e.target.value;
    state.ato5SelectedUf = state.uf;
    state.ato5CompareB = state.uf && state.uf !== state.ato5CompareA ? state.uf : '';
    populateSelects();
    update();
  });

  document.getElementById('filter-party')?.addEventListener('change', (e) => {
    state.party = e.target.value;
    update();
  });

  const resetAll = () => {
    clearTimeout(h1AutoTimer);
    state.year = 2022;
    state.cargo = 'all';
    state.uf = '';
    state.party = '';
    state.threshold = 10;
    state.h1Mode = 'reg';
    state.h1PrevMode = 'reg';
    state.h1UserLocked = false;
    state.h1BinFilter = null;
    state.h2DiffYear = 2022;
    state.h3Cargo = 'all';
    state.h3CargoLocked = false;
    state.h4Year = 2022;
    state.h5Year = 2022;
    state.h6Year = 2026;
    state.h6UserLocked = false;
    state.limiarUnit = 'chapa';
    state.limiarYear = 2022;
    state.ato5Year = 2022;
    state.ato5Cargo = 'all';
    state.ato5SelectedUf = '';
    state.ato5CompareA = '';
    state.ato5CompareB = '';
    state.ato5RankingExpanded = false;
    state.ato5View = 'rankings';
    state.ato5ViewLocked = false;
    state.ato5CritPanel = 'uf';
    document.getElementById('filter-year').value = '2022';
    document.getElementById('filter-cargo').value = 'all';
    document.getElementById('filter-uf').value = '';
    document.getElementById('filter-party').value = '';
    const thr = document.getElementById('filter-threshold');
    if (thr) thr.value = '10';
    setText('threshold-out', '10');
    syncH1ModeButtons();
    ['h1', 'h3', 'h4', 'h6'].forEach((k) => syncStepControlsVisibility(k, stepOf(k)));
    document.querySelectorAll('[data-h2-diff-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h2DiffYear) === 2022));
    document.querySelectorAll('[data-h4-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h4Year) === 2022));
    document.querySelectorAll('[data-h5-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.h5Year) === 2022));
    document.querySelectorAll('[data-limiar-unit]').forEach((b) => b.classList.toggle('active', b.dataset.limiarUnit === 'chapa'));
    document.querySelectorAll('[data-limiar-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.limiarYear) === 2022));
    document.querySelectorAll('[data-ato5-cargo]').forEach((b) => b.classList.toggle('active', b.dataset.ato5Cargo === 'all'));
    document.querySelectorAll('[data-ato5-year]').forEach((b) => b.classList.toggle('active', Number(b.dataset.ato5Year) === 2022));
    populateSelects();
    update();
  };

  document.getElementById('btn-reset-filters')?.addEventListener('click', resetAll);
  document.getElementById('btn-recorte-chip')?.addEventListener('click', resetAll);
  document.getElementById('btn-map-reset-uf')?.addEventListener('click', () => {
    state.ato5SelectedUf = '';
    update();
  });

  // Modal de Metodologia (Fonte: TSE e Metodologia →)
  const methodDialog = document.getElementById('methodology-modal');
  if (methodDialog) {
    const openModal = () => {
      if (typeof methodDialog.showModal === 'function') {
        if (!methodDialog.open) methodDialog.showModal();
      } else {
        methodDialog.setAttribute('open', '');
      }
    };
    document.getElementById('btn-fonte-tse')?.addEventListener('click', openModal);
    document.getElementById('btn-hero-metodologia')?.addEventListener('click', openModal);
    document.getElementById('btn-close-methodology')?.addEventListener('click', () => methodDialog.close());
    document.getElementById('btn-goto-annex')?.addEventListener('click', () => {
      methodDialog.close();
      const annexDetails = document.querySelector('#metodologia details');
      if (annexDetails) annexDetails.open = true;
    });

    // Fallback de light-dismiss para navegadores sem suporte nativo a <dialog closedby="any">
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      const outside = (e) => {
        const r = methodDialog.getBoundingClientRect();
        return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
      };
      let pressedOutside = false;
      methodDialog.addEventListener('pointerdown', (e) => { pressedOutside = outside(e); });
      methodDialog.addEventListener('pointerup', (e) => {
        if (pressedOutside && outside(e)) methodDialog.close();
      });
    }
  }

  // Scrollspy & barra de progresso da página
  const sectionIds = ['topo', 'ato-01', 'ato-02', 'ato-03', 'ato-04', 'ato-05', 'sintese', 'boca-da-taca'];
  const secs = sectionIds.map((id) => document.getElementById(id)).filter(Boolean);
  const progressEl = document.getElementById('story-progress-bar');
  const jumpBtn = document.querySelector('.btn-jump-filters');
  let ticking = false;

  const onScroll = () => {
    ticking = false;
    const y = window.scrollY;
    const vh = window.innerHeight;
    let cur = 0;
    secs.forEach((el, i) => {
      if (el.getBoundingClientRect().top <= vh * 0.35) cur = i;
    });
    const curId = secs[cur]?.id;
    document.querySelectorAll('.act-pill').forEach((p) => {
      const isAct = p.dataset.act === curId;
      p.classList.toggle('active', isAct);
      p.setAttribute('aria-current', isAct ? 'true' : 'false');
    });
    if (progressEl) {
      const maxScroll = Math.max(1, document.documentElement.scrollHeight - vh);
      const ratio = Math.max(0, Math.min(1, y / maxScroll));
      progressEl.style.transform = `scaleX(${ratio})`;
    }
    if (jumpBtn) jumpBtn.classList.toggle('is-ready', cur >= 6);
  };

  window.addEventListener('scroll', () => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(onScroll);
    }
  }, { passive: true });
  onScroll();

  let resizeTimer = null;
  window.addEventListener('resize', () => {
    syncBarHeightVar();
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => update(), 120);
  });
}

async function init() {
  syncBarHeightVar();
  initHeroPlenario();
  APP_DATA = await loadAppData();

  document.getElementById('data-status-dot')?.classList.add('is-live');
  setText('data-status-label', 'Fonte: TSE');

  populateSelects();
  renderCoverageTable(APP_DATA.coverage);

  initScrolly((key, idx, prevIdx) => {
    const stepChanged = idx !== prevIdx;
    const prevH3Cargo = state.h3Cargo;

    if (stepChanged) {
      if (key === 'h1') state.h1UserLocked = false;
      if (key === 'h3') state.h3CargoLocked = false;
      if (key === 'h6') state.h6UserLocked = false;
      if (key === 'h9') state.ato5ViewLocked = false;
    }

    syncStepControlsVisibility(key, idx);

    // Ato 1 (H1): passo 3 (2022 vs 2026 em Registradas) e passo 4 (transição Registradas -> Aptas)
    if (key === 'h1') {
      clearTimeout(h1AutoTimer);
      if (stepChanged && idx < 3 && state.h1Mode !== 'reg') {
        state.h1PrevMode = state.h1Mode;
        state.h1Mode = 'reg';
        syncH1ModeButtons();
        update();
        return;
      }
      if (idx === 3 && !state.h1UserLocked && state.h1Mode === 'reg') {
        h1AutoTimer = setTimeout(() => {
          state.h1PrevMode = state.h1Mode;
          state.h1Mode = 'apto';
          syncH1ModeButtons();
          update();
        }, 320);
      }
    }
    if (key === 'h3' && state.h3Cargo !== prevH3Cargo) {
      update();
      return;
    }
    if (key === 'h9' && !state.ato5ViewLocked) {
      state.ato5View = idx === 5 ? 'critica' : 'rankings';
    }

    if (R[key]) R[key](idx, prevIdx);
  }, {
    onEnterBlock: (key) => {
      if (key === 'h4' && stepOf('h4') === 0 && R.h4) {
        R.h4(0, -1);
      }
      if (key === 'limiar' && stepOf('limiar') === 0 && R.limiar) {
        R.limiar(0, -1);
      }
    },
    onExitBlock: (key) => {
      if (key === 'h1') {
        clearTimeout(h1AutoTimer);
      }
    },
  });

  ['h1', 'h3', 'h6'].forEach((k) => syncStepControlsVisibility(k, stepOf(k)));
  bindEvents();
  update();
}

init().catch((err) => {
  console.error(err);
  const banner = document.getElementById('error-banner');
  if (banner) banner.hidden = false;
  setText('data-status-label', 'Erro nos dados');
});
