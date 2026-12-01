# Auditoria Final do Projeto — Visualização de Dados 2026.2 (UFC)

**Título:** A Cota de Gênero Leva Mulheres ao Poder ou Apenas ao Papel?  
**Equipe:** Artur Garcia (554042) e Letícia Frota (552539) — trabalho realizado integralmente em conjunto (50% / 50%).  
**Apresentação:** 07/12 (segunda-feira), 16h, online (Grupo #8 · duração obrigatória entre 10 e 15 minutos).  
**Repositório GitHub:** `https://github.com/arturgarcia13/ProjetoFinal-Viz_Data`  
**Data da auditoria:** 01/12/2026  

---

## 1. Resumo Executivo e Verificação Técnica

A aplicação implementada em `src/` e empacotada em `site/` **atende integralmente aos requisitos mínimos da disciplina** (`Instruções_ProjetoFinal2026.2.md`) e responde às **5 perguntas de partida (P1–P5)** e às **9 hipóteses (H1–H9)** da proposta original (`docs/proposta_projeto_final.md`), com evoluções editoriais e visuais justificadas abaixo.

| Verificação Executada | Comando | Resultado |
| :--- | :--- | :--- |
| Sanidade do ambiente + ETL + Indicadores (`pytest`) | `./init.sh` | **PASSOU** (`18 passed in 28.04s`, saída `0`) |
| Teste End-to-End no bundle estático (`site/`) | `E2E_ROOT=site node tests/e2e.mjs` | **PASSOU** (`errors: []`, `overflowX: false` em desktop e mobile, 27 UFs, 9 blocos ativos, 100 cadeiras no Hero) |
| Integridade financeira e de votos (zero inflação em joins 1:N) | `docs/relatorio_cobertura_2022.md` | **Diferença R$ 0,00 e 0 votos** em 2018, 2022 e 2026 |

---

## 2. Auditoria contra `Instruções_ProjetoFinal2026.2.md`

| Requisito Oficial | Status | Evidência no Projeto / Entrega |
| :--- | :---: | :--- |
| **1. Código-fonte submetido (GitHub ou `.zip`, nunca `.rar`) + README** | **Atendido** | Repositório público no GitHub (`arturgarcia13/ProjetoFinal-Viz_Data`) com `README.md` detalhando build (`npm install && npm run build && npm run serve`), testes (`./init.sh`) e reprodução opcional do ETL (JSONs processados já versionados em `data/`). |
| **2. Apresentação em PDF com os 6 tópicos obrigatórios** | **Atendido** | `entrega_final/apresentacao.pdf` (gerada a partir de `entrega_final/apresentacao.html`) contendo: introdução, dados, tecnologias, divisão do trabalho (50/50), dificuldades/lições aprendidas e perguntas/hipóteses respondidas com números reais. |
| **3. Screenshots comprovando requisitos mínimos** | **Atendido** | **34 capturas de alta resolução** em `entrega_final/screenshots/` (Capa/Plenário, 1 screenshot individual para cada um dos **31 cards** dos 9 blocos visuais, comprovação de filtros coordenados e explorador livre). |
| **Tecnologias Web permitidas (D3, Vega ou Vega-Lite)** | **Atendido** | **100% das visualizações implementadas em D3.js v7** (`d3`, `d3-sankey`, `topojson-client`, `gsap`, empacotado com `esbuild`). Nenhum uso de Tableau Public. |
| **Gráficos interativos e visões coordenadas** | **Atendido** | Filtros globais (`Ano`, `Cargo`, `UF`, `Partido`) + filtro interativo por faixa em `H1` + clique em partido (`H2`, `H5`) + clique em UF (`Ato 5`) + slider de votos (`Ato 4`). Faixa `#active-filter-strip` exibe chips ativos e recalcula todos os gráficos e o painel da Boca da Taça (ver `screenshots/32_visoes_coordenadas_ce_federal.png` e `33_boca_da_taca_explorador.png`). |
| **Mínimo de 3 tipos de gráficos básicos** | **Superado (6)** | 1) Histograma (`H1`); 2) Dumbbell (`H2` e `#sec-h2-diff`); 3) Barras empilhadas 100% (`H2` passos 2–3); 4) Scatter plot / Bolhas (`H3`); 5) Barras agrupadas em 3 etapas (`H5`) e comparativas temporais (`H6/H8`); 6) Slopegraph multipainel (`#sec-limiar`). |
| **Mínimo de 2 tipos de gráficos especiais** | **Superado (3)** | 1) **Plenário / Hemiciclo dinâmico de 100 cadeiras** (`heroPlenario.js`); 2) **Diagrama de Sankey interativo** em 3 colunas (`h4SankeyNetwork.js`); 3) **Mapa Coroplético real das 27 UFs** com contornos IBGE e seta do DF (`h9MapAndParallel.js`). |
| **Apresentação de 10 a 15 minutos com ambos os membros** | **Planejado** | `entrega_final/ROTEIRO_APRESENTACAO.md` cronometrado para **12–13 minutos**, dividido meio a meio entre Artur Garcia e Letícia Frota, incluindo 4–5 minutos de demonstração ao vivo. |

---

## 3. Auditoria contra `docs/proposta_projeto_final.md`

### 3.1. Bases de Dados do TSE (Cobertura Real vs. Proposta)

| Dimensão | Proposta Original | Implementação Real (`docs/relatorio_cobertura_2022.md`) | Status |
| :--- | :--- | :--- | :---: |
| **Recorte temporal** | 2018, 2022 e 2026 (2022 como baseline principal; 2018/2026 condicionais) | **2022** (baseline consolidado), **2026** (comparativo direto) e **2018** (referência histórica/controle no Ato 3, Ato 4, Ato 5 e Explorador). | **Atendido** |
| **Cadastro de Candidaturas** | ~50k registros | **73.045 candidaturas** em Cargos 6+7 somando os 3 ciclos: 26.580 (2018), 27.367 (2022) e 19.098 (2026). | **Atendido** |
| **Votação Nominal por Zona** | ~1,2M linhas/pleito | **24,1 milhões de linhas** em Cargos 6+7: 8,44M (2018), 9,18M (2022) e 6,53M (2026), agregadas por `SQ_CANDIDATO` antes do join. | **Superado** |
| **Prestação de Contas** | ~3,5M lançamentos | **5,87 milhões de lançamentos** (receitas + despesas contratadas nos 3 ciclos), com precedência de `TP_PRESTACAO_CONTAS` e exclusão de contas internas (`20330000`/`20340000`). | **Superado** |
| **Privacidade (LGPD) e Integridade** | Não detalhado na proposta | Base exportada (`data/analytical_base.json`) **sem PII** (sem CPF/CNPJ/nome pessoal) e checagem automática de zero inflação (`R$ 0,00` e `0` votos de diferença). | **Superado** |

### 3.2. Perguntas de Partida (P1–P5), Hipóteses (H1–H9) e Visualizações

| Pergunta / Hipótese | Visualização Proposta | Implementação Final (`src/charts/`) | Diagnóstico Real nos Dados | Status |
| :--- | :--- | :--- | :--- | :---: |
| **P1 / H1** (Teto burocrático 30%–33%) | Histograma com linha de 30% | `h1Histogram.js` (`#sec-h1`): Histograma 2022 vs. 2026 + toggle Registradas/Aptas + clique na faixa filtrando gráficos seguintes. | **Vaza nesta etapa:** 54,2% das chapas (2022) e 42,3% (2026) estacionam entre 30%–33%; chapas `<30%` sobem de 4,1% para 7,1% após indeferimentos (2022). | **Atendido** |
| **P2 / H2** (Mediana F vs. M; Público vs. Privado) | Dumbbell por partido + barras empilhadas | `h2Dumbbell.js` (`#sec-h2`, dumbbell 2022→2026 + barras empilhadas 100%) **+ novo bloco** `h2SourceRatioDiff.js` (`#sec-h2-diff`) isolando razão Pública vs. Privada. | **Vaza nesta etapa / no recurso privado:** 8 de 10 grandes partidos terminam 2026 com razão `<1,0×`; no Fundo Público F÷M é `1,42× → 1,51×`, mas no Privado cai para `0,01× → 0,26×`. | **Superado** |
| **P2 / H3** (Fundo travado em 30% mesmo com >30% cand.) | Scatter plot (% cand. × % Fundo Público, `Y=X` e 30%) | `h3Scatter.js` (`#sec-h3`): Dispersão 1:1 com tamanho proporcional ao fundo, 5 piores partidos rotulados e filtro Geral/Federal/Estadual. | **A Cota Funciona (no agregado), mas 14/32 siglas subfinanciam:** 5 piores retiveram R$ 22,5M; em Dep. Federal, 32,0% do fundo vai para 35,3% de candidatas. | **Atendido** |
| **P2 / H4** (Fluxo da verba e fornecedores compartilhados) | Sankey Interativo + Grafo Bipartido | `h4SankeyNetwork.js` (`#sec-h4`): Sankey interativo em 3 colunas (Origem → Gênero → 4 Destinos incluindo Fornecedores Compartilhados). *(Grafo bipartido mantido no ETL em `network_hubs.json`, removido da UI principal — ver Seção 4.)* | **Fluxo desigual por gênero:** evidencia a forte assimetria de entrada privada e a distribuição dos gastos entre fornecedores compartilhados, campanha direta, repasses e direção partidária. | **Adaptado** |
| **P3 / H5** (Gargalo na urna vs. sobras) | Barras agrupadas em 3 etapas por partido | `h5Conversion.js` (`#sec-h5`): Barras agrupadas (`% Candidatas → % Votos → % Eleitas`) nos 10 maiores partidos + coluna fixa `BRASIL`. | **Gargalo crítico na urna:** queda de 34,2% → 20,8% (−14,5 p.p. nos grandes partidos) já nos votos nominais; dos votos às cadeiras (17,9%), recuo de apenas 3,0 p.p. | **Atendido** |
| **P4 / H6** (3 sinais de alerta: voto, conta zerada, atos) | Barras agrupadas por gênero vs. sinais | `h6Signals.js` (`#sec-h6`): Barras agrupadas de 3 sinais objetivos (`Votação residual`, `Conta zerada`, `Lote padronizado ≥3`) + slider de votos (`0–50`) + abas `2018/2022/2026`. | **Inconclusivo:** votação residual era 5,3× maior em mulheres em 2018 (3,2% vs. 0,6%), mas converge em 2022/2026; ausência de atos de campanha na rua impede veredito conclusivo. | **Atendido** |
| **P4 / H7** (Chapas 30%–33% concentram distorções) | Boxplot (faixas × sinais) e mapa por UF | `h6ThresholdCompare.js` (`#sec-limiar`): Slopegraph multipainel comparando `30%–33%` vs. `>33%` em Mediana F, Proporcionalidade Pública, Concentração Top 10% e % Eleitas (2018/2022/2026, por chapa ou partido). | **Teto 30%–33% limita retorno:** romper 33% eleva mediana F de R$ 40k para R$ 70k (+77%), reduz concentração no topo (63,5%→58,6%) e sobe eleitas de 14,0% para 23,0%. | **Adaptado** |
| **P4 / H8** (Queda de contas zeradas e alta de lotes em 2026) | Barras agrupadas comparativo temporal | Unificado em `h6Signals.js` (`#sec-h6`, passos 0–3): compara 2018 → 2022 → 2026 para Mulheres e Homens. | **Confirmada a migração tática:** contas zeradas caem (6,2% → 5,5% → 4,5%), enquanto repasses padronizados em lote sobem (28,0% → 35,6% → 39,0%). | **Atendido** |
| **P5 / H9** (Vazamento heterogêneo por UF e partido) | Mapa de UFs colorido pela etapa de maior perda | `h9MapAndParallel.js` (`#sec-h9`): Mapa real das 27 UFs (IBGE) com seta do DF, modo **Rankings** (Top 3 Eleitas fixo + 3 rankings) + **Síntese & Comparador** + modo **Etapa Crítica** (Vazamento vs. Sem Vazamento por UF e por Top 20 Partidos). | **Desigualdade estrutural por UF:** AP, DF e MA lideram eleitas em 2022, enquanto cada UF/partido apresenta combinações distintas de etapas críticas (`N/5`). | **Atendido** |

---

## 4. Desvios e Evoluções em Relação à Proposta (Transparência para a Banca)

Estes pontos não prejudicam nenhum requisito da disciplina — pelo contrário, refletem decisões conscientes de design, privacidade e rigor estatístico que enriquecem a apresentação na seção de **Dificuldades / Lições Aprendidas**:

1. **Padronização em D3.js v7 (sem Vega-Lite na UI final):** A proposta previa misturar D3.js, Vega-Lite e Observable Plot. Durante o desenvolvimento, padronizamos todos os 9 blocos em **D3.js v7** puro (com `d3-sankey`, `topojson-client` e `gsap`) para garantir constância de objeto no *scrollytelling*, transições contínuas no mesmo `<svg>`, paleta semântica única e tooltips acessíveis via teclado.
2. **Remoção do Grafo Bipartido da UI principal (H4):** O ETL continua gerando `data/network_hubs.json` (157 hubs em 2022, 60 em 2026), mas a visualização de rede de fornecedores gerava poluição visual e risco interpretativo de acusação individual (incompatível com a Súmula 73/TSE e LGPD). O fluxo de **Fornecedores Compartilhados** foi integrado diretamente ao **Sankey interativo em 3 colunas**.
3. **Evolução de Boxplot (H7) para Slopegraph multipainel (`#sec-limiar`):** Em vez de um boxplot isolado de sinais, o comparativo `30%–33%` vs. `>33%` em 4 indicadores encadeados (Mediana → Proporcionalidade → Concentração Top 10% → Eleitas) conectou diretamente o teto burocrático ao desempenho eleitoral no Ato 3.
4. **Substituição de Coordenadas Paralelas pelo Mapa com 2 Modos + Comparador (Ato 5):** O modo dual (`Rankings` + `Etapa Crítica` por UF e por Partido) combinado ao comparador direto entre estados revelou-se mais legível que um gráfico denso de coordenadas paralelas.
5. **Observação menor de documentação no `README.md`:** Os itens 2 e 5 da lista inicial do `README.md` ainda citam brevemente "rede de fornecedores-hub" e "coordenadas paralelas" (enquanto `docs/guia_dos_graficos.md` já está 100% sincronizado com a versão final). Como optamos por não alterar o repositório durante esta auditoria, vale mencionar oralmente ou atualizar em um commit rápido antes da submissão, se desejarem.

---

## 5. Checklist Final de Submissão (Google Sala de Aula)

- [x] **Link do GitHub pronto e atualizado:** `https://github.com/arturgarcia13/ProjetoFinal-Viz_Data` (branch `master`, build e testes verdes).
- [x] **Apresentação em PDF gerada:** `entrega_final/apresentacao.pdf` (revisar visualmente antes do envio).
- [x] **Screenshots comprobatórios gerados:** 34 imagens (1 por card + capa + visões coordenadas + explorador) em `entrega_final/screenshots/`.
- [x] **Roteiro cronometrado (10–15 min) preparado:** `entrega_final/ROTEIRO_APRESENTACAO.md`.
- [ ] **Ação manual da dupla:** Apenas **um membro** da equipe (Artur ou Letícia) faz a submissão no Google Sala de Aula com:
  1. Link do repositório GitHub (+ link do site hospedado na Vercel, se ativo);
  2. Arquivo `entrega_final/apresentacao.pdf`;
  3. Pasta/arquivos de `entrega_final/screenshots/` (ou `.zip` apenas dos screenshots, se o Classroom pedir anexo único).
- [ ] **Ensaio pré-apresentação (07/12, 16h):** Rodar um ensaio cronometrado de 12–13 minutos com a demonstração ao vivo aberta.
