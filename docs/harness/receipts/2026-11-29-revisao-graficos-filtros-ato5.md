# Recibo — Revisão de Gráficos (1, 2, 5, 7, −8), Filtros e Novo Ato 5

- **Data:** 2026-11-29
- **Commit base:** `ec76df9` (`HEAD -> master`)

## O que mudou

1. **Gráfico 1 (`H1` — [h1Histogram.js](../../src/charts/h1Histogram.js), [public/index.html](../../public/index.html)):**
   - Removida a legenda `"Zona crítica (30%–33%)"` de `#legend-h1` (rótulo já exibido no SVG).
   - Corrigido o filtro por clique na faixa (`state.h1BinFilter`): agora filtra pelas chapas exatas da faixa (`slateKeys` em [src/data.js](../../src/data.js) e [src/indicators.js](../../src/indicators.js)), não é apagado ao rolar (`initScrolly`/`onExitBlock` em [src/main.js](../../src/main.js)), e ignora `slateKeys` apenas em `2018` (preservando o Passo 1 de `H6` e seleções de `2018`).
2. **Gráfico 2 (`H2` — [h2Dumbbell.js](../../src/charts/h2Dumbbell.js), [src/main.js](../../src/main.js)):**
   - Substituído `"Paridade"` por `"Mesma proporção (1,0×)"` no eixo de referência, tooltips e textos.
   - Cores fixas: `2022` em **azul (`#0284C7`)**, `2026` em **laranja (`#FA532E`)**, linhas conectoras neutras (`#94A3B8`, sem setas/cores por status) e apenas 2 itens na legenda (`2022` e `2026`).
   - Eixos nomeados no Dumbbell (`Partido` e `Razão da receita mediana (Mulheres ÷ Homens)`) e na Composição (`Gênero / Ano` e `Participação na receita total (%)`), aplicando `state.party` também no gráfico e tooltip de Composição.
3. **Gráfico 5 (`H5` — [h5Conversion.js](../../src/charts/h5Conversion.js), [public/index.html](../../public/index.html)):**
   - Linha e pílula `Meta legal: 30%` movidas para `.h5-ref-overlay` renderizada após as colunas (sem cobertura pelas barras); item redundante `Meta 30%` removido da legenda HTML.
4. **Gráfico 7 (`H6` — [h6Signals.js](../../src/charts/h6Signals.js), [public/index.html](../../public/index.html)) e Remoção do Gráfico 8 (`H8`):**
   - Retirados `"Sinal A/B/C"`, substituídos por `Votação residual (≤N votos)`, `Conta zerada (R$ 0)` e `Lote padronizado (≥3 idênticos)` no gráfico, slider, textos, tooltips e readout, mantendo a narrativa temporal `2018 → 2022 → 2026` (H8) + comparação por gênero (H6).
   - Removidos `#sec-h8`, `src/charts/h8Temporal.js` e chamadas em [src/main.js](../../src/main.js).
5. **Remoção de marcações sem propósito em todos os gráficos:**
   - Removidas todas as tags `.step-tag` (`Passo X de Y · ...`), `#ato5-active-pill` (`Passo 1/5 · ...` → `Mapa · Ato 5`), `#legend-h4`, `yrWatermark` de `H6` e título interno duplicado da Composição `H2`.
6. **Revisão completa de filtros ([src/main.js](../../src/main.js), [public/styles.css](../../public/styles.css)):**
   - Sincronizados `#filter-year` com `limiarYear` (incluindo botão `2018`), `h6Year` e `ato5Year`; `#filter-cargo` com `h3Cargo` (sem sobrescrever quando `state.cargo !== 'all'`) e `ato5Cargo`; `#filter-uf` com `ato5SelectedUf`/`ato5CompareB`; `#filter-party` restrito às siglas presentes no recorte ativo; adicionado `color-scheme: dark` em `<select>`.
7. **Novo Ato 5 (`H9` — [src/indicators.js](../../src/indicators.js), [src/charts/h9MapAndParallel.js](../../src/charts/h9MapAndParallel.js)):**
   - Passo 1 destaca os **Top 3 estados que mais elegeram mulheres** (fixos nos 5 passos); Passos 2–4 exibem rankings discretos por **Orçamento de Mediana (`medF`)**, **Proporcionalidade do FEFC (`fefcSaldo`)** e **Chapas Além do Piso (`>33%`, `pctGt33`)**; Passo 5 apresenta **Síntese & Comparador por Estado** com garantia `ufA !== ufB`.
8. **Correção de regressão pré-existente no Hero ([public/styles.css](../../public/styles.css), [public/index.html](../../public/index.html)):**
   - Ajustado `#hemicycle-kpi-val` (`34px`, `y="198"`) eliminando a colisão com a cadeira interna.

## Evidências

- `npm run build:vercel` → `dist/app.js 290.4kb`, `site/: 18 files (11.45 MB)`
- `./init.sh` → `18 passed in 30.04s` (saída `0`)
- `E2E_ROOT=site node tests/e2e.mjs` → `E2E OK`, `stepTagsCount: 0`, `step1Top3Ufs: ['AP', 'DF', 'MA']`, `step2MedFirst: 'TO'`, `overflowX: false`, `errors: []`
- Auditoria adversarial independente em contexto frio (`d14a1651-4c90-417e-bb73-0946405a47d2`) → **`APROVADO`** (`./init.sh` `18 passed in 28.20s`, `sha256sum` sincronizado, `E2E_ROOT=site node tests/e2e.mjs` verde).

## Riscos residuais

- Em `data/definir_corte_de_votos_para_sankey.py` há um arquivo não rastreado anterior a esta sessão (mantido intacto).
- Push/deploy no Vercel aguarda aprovação do usuário.
