# Guia de Leitura dos Gráficos — A Cota de Gênero Leva Mulheres ao Poder ou Apenas ao Papel?

Este guia documenta os **8 blocos gráficos da aplicação** (`Gráfico 1` a `Gráfico 7` + `Ato 5 / Mapa em 5 Passos`) após os ajustes editoriais, de filtros e do Ato 5 em arquitetura *Martini Glass* (*scrollytelling* 35%/65% em papel claro + exploração livre na Boca da Taça).

---

## 1. Arquitetura Editorial, Paleta Semântica e Interações

* **Abertura em Plenário Dinâmico de 100 Cadeiras (Hero Esmeralda `#006247` + grade `.editorial-grid`):** traduz o argumento central logo na primeira dobra — **01 · Papel (`34,2%`) → 02 · Dinheiro (`34,4%`) → 03 · Cadeira (`17,9%`, `−16,3 p.p. na urna`)** — em um hemiciclo interativo de 5 fileiras (`14/17/20/23/26`) com piso legal de `30%`, conectado aos filtros globais e acompanhado de modal metodológico (`Fonte: TSE`).
* **Scrollytelling em split-screen (35% narrativa / 65% palco sticky):** cada gráfico evolui no mesmo `<svg>` conforme a rolagem pelos cartões `.step-card` (ou cliques nos `.step-dot`), preservando constância de objeto.
* **Paleta semântica clara ([palette.js](../src/charts/palette.js)):**
  * **Papel & tinta:** Creme `#FBF8F1`, superfície `#FFFFFF` / `#F3EFE6`, tinta `#142620`, ardósia `#4B636E`.
  * **Semântica principal (1 cor por rótulo):** Azul `#0284C7` (**exclusivo `2022`**), Laranja `#FA532E` (**exclusivo `2026`**), Cinza neutro `#94A3B8` (**Avanço da mediana no Gráfico 2**), Rosa `#D946BE` / `#FC7CE5` (**exclusivo Mulheres / Eleitas / Top 3 Eleitas**), Ardósia `#4B636E` (**Homens**), Esmeralda `#007D5B` (**Fundo Público / Proporcionalidade / `>33%` / `≥1,0×`**), Índigo `#6366F1` (**Recursos Privados**), Ouro `#F8DF4F` / `#C98A00` (**Piso `30%` / Faixa `30%–33%`**), Sálvia `#647A71` (**1. Candidatas `H5`**), Âmbar `#E5A910` (**2. Votos nominais `H5`**) e Vermelho `#DC2626` (**Déficit `H3` / Queda**).
* **Hover unificado ([tooltip.js](../src/charts/tooltip.js)):** todos os gráficos usam cartões flutuantes em HTML sem `<title>` nativo no SVG, acessíveis também via teclado (`tabindex="0"`).

---

## 2. Mapa dos 8 Gráficos Ativos

| Ato | Bloco | Tipo e O Que Mostra | Passos e Controles |
| :---: | :--- | :--- | :--- |
| **01** | **Gráfico 1 (`H1`)** | Histograma por faixa de `% mulheres` na chapa (`n ≥ 4`), linha/rótulo de piso `30%` e comparação `2022` (azul `#0284C7`) vs. `2026` (laranja `#FA532E`). | 4 passos: `2022` → `2022 vs. 2026` (revela `#legend-h1` apenas com `2022` e `2026`) → `Registradas` → `Aptas`. Clique na faixa filtra as chapas dessa faixa nos atos seguintes (mantido até o usuário limpar). |
| **02** | **Gráfico 2 (`H2`)** | Dumbbell da razão das medianas (`Mulheres ÷ Homens`, em `×`, com zoom no intervalo observado) nos Top 10 partidos (`2022` azul `#0284C7`, `2026` laranja `#FA532E`, linha conectora neutra `#94A3B8`, quadrantes `← Homens têm mediana maior` e `Mulheres têm mediana maior →`, referência `Mesma proporção (1,0×)`) + composição em 2 fontes (`H2B`), com eixos nomeados. | 4 passos: `Baseline 2022` → `2022 vs. 2026` → `Composição 2022` → `Composição 2022 vs. 2026` (responde ao filtro de partido e recorte). |
| **02** | **Gráfico 3 (`H3`)** | Dispersão quadrada `1:1` (`15%–65%` em toda a largura útil do card) de `% candidatas` × `% Fundo Público F`, com marcação de *outliers* na borda (`NOVO 0% ↓`, `UP 79% ↑`), selo `Cota mínima (30%)` e rótulos dos 5 piores por distância negativa em p.p. | 3 passos: `Cota 30%` → `Diagonal e 5 piores` → `Geral → Dep. Federal` (mesmo SVG com transição fluida; respeita cargo global quando definido). |
| **02** | **Gráfico 4 (`H4`)** | Sankey interativo em 3 colunas exclusivamente para candidaturas `APTO` com corte em `1.000` votos: `Origem (Fundo Público FEFC+FP / Recursos Privados)` → `Perfis F/M ≤1000 / >1000` → 4 destinos (`Fornecedores Compartilhados`, `Campanha Direta`, `Repasses a Candidaturas`, `Direção Partidária`). | Realce de caminhos e tooltips detalhados em todos os nós e conexões; responde aos filtros globais da barra superior / Boca da Taça. |
| **03** | **Gráfico 5 (`H5`)** | Barras agrupadas **verticais** (`% Candidatas`, `% Votos`, `% Eleitas`) por partido (até 10 maiores), ordenadas por `% de Eleitas`, com linha e rótulo `Meta legal: 30%` em camada superior sobre as colunas. | Hover completo por partido, clique para destacar/filtrar sigla e resposta aos filtros globais (sem item redundante `Meta 30%` na legenda). |
| **03** | **Gráfico 6 (`#sec-limiar`)** | **Slopegraph** comparando faixas `30%–33%` vs. `>33%` (excluindo `<30%`) em 4 painéis: `Mediana F`, `Proporcionalidade Pública`, `Distribuição Top 10%` e `Mulheres Eleitas`. | 3 passos com carga progressiva + seletores locais `Por Chapa \| Por Partido` e `2018 \| 2022 \| 2026` sincronizados com o filtro global de ano. |
| **04** | **Gráfico 7 (`H6`)** | Indicadores objetivos exclusivamente em candidaturas `APTO` com nomes descritivos: `Votação residual (≤N votos)`, `Conta zerada (R$ 0)` e `Lote padronizado (≥3 idênticos)`, cobrindo a evolução `2018 → 2022 → 2026` (Hipótese 8) e a comparação `Mulheres vs. Homens` (Hipótese 6). | 4 passos no mesmo SVG (`2018 F` → `2022 F` → `2026 F` → `F + M`) + slider `Votação residual ≤ N votos` + seletor de ano sincronizado. |
| **05** | **Ato 5 (`H9`)** | Mapa geográfico real das 27 UFs (`data/br_uf.json`) + ranking discreto lateral (recolhido no Top 10 com botão para expandir até 27 UFs), mantendo os **3 estados que mais elegeram mulheres** fixos em destaque nos 5 passos (apenas `#N` no mapa) e **Síntese & Comparador por Estado** no Passo 5. | Seletores locais de ano (`2018 \| 2022 \| 2026`) e cargo (`Todos / Estadual / Federal`), sincronização com filtros globais de UF/ano/cargo/partido e comparação direta UF A × UF B no Passo 5. |
