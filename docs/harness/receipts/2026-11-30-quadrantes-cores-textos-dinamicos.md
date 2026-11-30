# Recibo — Quadrantes no Dumbbell H2, Padronização Global de Cores e Textos Dinâmicos

- **Data:** 2026-11-30
- **Commit base:** `44a298a` (`HEAD -> master`)

## O que mudou

1. **Quadrantes nomeados no Dumbbell `H2` ([h2Dumbbell.js](../../src/charts/h2Dumbbell.js)):**
   - Adicionados fundos discretos e rótulos explícitos em torno da linha de `Mesma proporção (1,0×)`:
     - `< 1,0×`: `← Homens têm mediana maior` (ardósia `#4B636E`).
     - `> 1,0×`: `Mulheres têm mediana maior →` (esmeralda `#007D5B`).
   - **Opção A na coluna de valores (`.h2-val-badge`):** pílulas de alto contraste na coluna à direita passam a diferenciar `< 1,0×` (fundo `#F1F5F9`, borda `#CBD5E1`, texto `#4B636E`) vs. `≥ 1,0×` (fundo esmeralda sólido `#007D5B`, texto `#FFFFFF`), com cabeçalho neutro (`SEMANTIC_PALETTE.muted`) e fundo do quadrante direito em `rgba(0, 125, 91, 0.08)`, mantendo pontos `2022` (`#0284C7`), `2026` (`#FA532E`) e conector (`#94A3B8`).
   - Domínio ajustado para garantir visibilidade da linha `1,0×` (`xMin <= 0.85`, `xMax >= 1.08`), ticks adaptativos no mobile (`ticks(4)` em `isCompact`) e `useTopQuadHeader` automático quando algum quadrante tem largura estreita (evitando cruzamento sobre `1,0×`, colisões e clipping em `BR`, `SP · all`, `AL · Dep. Estadual` e mobile `390px`).
2. **Padronização semântica global de cores ([palette.js](../../src/charts/palette.js), [styles.css](../../public/styles.css), [index.html](../../public/index.html), [h1Histogram.js](../../src/charts/h1Histogram.js), [h2Dumbbell.js](../../src/charts/h2Dumbbell.js), [h3Scatter.js](../../src/charts/h3Scatter.js), [h4SankeyNetwork.js](../../src/charts/h4SankeyNetwork.js), [h5Conversion.js](../../src/charts/h5Conversion.js), [h6ThresholdCompare.js](../../src/charts/h6ThresholdCompare.js), [h6Signals.js](../../src/charts/h6Signals.js), [main.js](../../src/main.js), [guia_dos_graficos.md](../guia_dos_graficos.md)):**
   - **`2022`:** unificado exclusivamente em **azul `#0284C7`** (e `#0369A1` para rótulos/texto em papel claro) em `H1`, `H2` (Dumbbell, Composição e legenda) e destaques HTML `.hl-y2022`.
   - **`2026`:** unificado exclusivamente em **laranja `#FA532E`** (e `#D93814` para rótulos/texto), corrigindo a tag `2026` da Composição `H2` (antes `#142620`) e padronizando `.hl-y2026`.
   - **Avanço da mediana no `H2`:** única cor neutra `#94A3B8` em todas as linhas conectoras `2022 → 2026`.
   - **Demais papéis unificados:** `Fundo Público` (`#007D5B`), `Recursos Privados` (`#F8DF4F` + contorno `#C98A00` em `H2` e `H4`), `Piso 30% / 30%–33%` (`#C98A00`/`#7A5200` + `#F8DF4F` em `H1`, `H3`, `H5` e `Gráfico 6`), `Campanha Direta` `H4` (`#0E8C93`, liberando `#0284C7` apenas para `2022`), `Homens` (`#4B636E`) e `1. Candidatas` `H5` (`#647A71`).
3. **Números dinâmicos em todos os textos ([index.html](../../public/index.html), [main.js](../../src/main.js)):**
   - Todos os trechos numéricos no Hero (`hero-kicker-scope`, `hero-scope-cargo`), Ato 1 (`h1-lead-pct`, `h1-lead-mode-year`, `h1-dyn-q-pair`, `h1-dyn-lt30`, `h1-dyn-apto-shift`), Ato 2 (`h2-dyn-step0`, `h2-dyn-step1`, `h2-dyn-pub`, `h2-dyn-pub-m22`, `h3-dyn-worst-heading`, `h3-dyn-worst-body`, `h3-dyn-step2`, `h4-dyn-inflow`, `h4-dyn-outflow`), Ato 3 (`h5-dyn-step0`, `h5-dyn-drop` com sinal corrigido `queda de` vs. `variação de +`, `h5-dyn-step2`, `limiar-dyn-step0..1`), Ato 4 (`h6-dyn-f18`), Ato 5 (`ato5-dyn-step0..4`) e Síntese (`recap-1..5`) agora recalculam com todos os filtros e possuem guardas para `2018` e amostras vazias (`0` partidos).
4. **Ato 5 — Ranking Discreto no lugar de Estados Compactos ([index.html](../../public/index.html), [styles.css](../../public/styles.css), [h9MapAndParallel.js](../../src/charts/h9MapAndParallel.js), [guia_dos_graficos.md](../guia_dos_graficos.md)):**
   - Substituído o painel lateral `"Estados Compactos"` pelo ranking discreto completo das UFs ordenadas pelo critério de cada passo (`#1..#27`, com Top 3 Eleitas destacados em todo o percurso e container rolável em desktop/mobile).

## Evidências

- `npm run build:vercel` → `dist/app.js  301.1kb`, `Vercel output ready in site/: 18 files (11.46 MB)` (`sha256sum` sincronizado entre origem e `site/`).
- `./init.sh` → `18 passed in 25.05s`.
- `E2E_ROOT=site node tests/e2e.mjs` → `E2E OK`, `h2Extras.quadBoundsOk: true`, `h2Extras.valColorsOk: true`, `h9Check.rankingRows: 27`, `mobileCheck: { overflowX: false, navClip: false, h5Count: 10 }`, `errors: []`.
- Auditoria adversarial independente em contexto frio (`7c2fb8ba-c09d-4357-88d6-62388bf564cb`) → **`APROVADO`** (testado em `BR · all`, `BR · Dep. Federal`, `SP · all`, `AL · Dep. Estadual` em `1280×820` e `390×844`, `2018 · RR`, `2022 · AP · Dep. Federal · PTB`, e verificação de `#h5-dyn-drop`: `"vai para 20,8% (queda de 13,5 p.p. frente às candidatas)"`).

## Riscos residuais

- Arquivo pré-existente [data/definir_corte_de_votos_para_sankey.py](../../../data/definir_corte_de_votos_para_sankey.py) mantido intacto e não rastreado.
- Commit e push/deploy aguardam aprovação humana.
