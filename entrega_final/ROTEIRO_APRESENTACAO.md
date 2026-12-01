# Roteiro de Apresentação (10–15 minutos)

**Data:** 07/12/2026 (segunda-feira), 16h, online — **Grupo #8**  
**Equipe:** Artur Garcia (554042) e Letícia Frota (552539)  
**Meta de tempo:** **12 min 30 s** (margem segura dentro da janela obrigatória de **10 a 15 minutos** — apresentar abaixo de 10 min ou acima de 15 min desconta pontos).  
**Regra da disciplina:** ambos os integrantes devem apresentar, demonstrar o site ao vivo (sem passar pelos screenshots estáticos durante a demo), explicitar perguntas/hipóteses e comentar as descobertas.

---

## Preparação 5 minutos antes
1. Abrir `entrega_final/apresentacao.pdf` em tela cheia (ou janela limpa).
2. Abrir a aplicação rodando ao vivo em uma segunda aba (`npm run serve` → `http://localhost:8000` ou link publicado na Vercel), resetada no padrão **2022 · Federal + Estadual · Brasil**.
3. Deixar um cronômetro visível para controlar os marcos de **4 min**, **8 min** e **12 min**.

---

## Cronograma Minuto a Minuto (Divisão 50% / 50%)

| Tempo | Duração | Quem fala | Slide / Tela | Pontos-Chave para Falar |
| :---: | :---: | :---: | :--- | :--- |
| **0:00 – 1:15** | 1m15s | **Letícia** | **Slides 1 e 2** (Capa + Tema) | Apresentar o título e o paradoxo central de 2022 (**34,2%** candidatas aptas → **34,4%** do fundo público → **17,9%** eleitas). Contextualizar brevemente Lei 9.504/97 (30%), ADI 5617 e Súmula 73, e apresentar a estrutura *Martini Glass* em 5 atos com os 3 selos de diagnóstico (*Funciona*, *Vaza*, *Inconclusivo*). |
| **1:15 – 2:45** | 1m30s | **Artur** | **Slides 3 e 4** (Dados + Tecnologias) | Mostrar a volumetria real do TSE (2018 auxiliar, **2022 baseline**, 2026 comparativo: **73 mil** candidaturas, **24,1M** linhas de votação, **5,87M** lançamentos contábeis). Destacar ETL em Python+DuckDB com **zero inflação nos joins** (R$ 0,00 e 0 votos de diferença) e base sem PII (LGPD). Citar a stack 100% em **D3.js v7** (6 tipos de gráficos básicos + 3 especiais + visões coordenadas) e testes automatizados (`pytest` + Puppeteer). |
| **2:45 – 3:20** | 0m35s | **Letícia** | **Slide 5** (Divisão do Trabalho) | Explicar que o trabalho foi desenvolvido **integralmente em par (50% / 50%)** em todas as etapas — da modelagem de dados e validação estatística ao design editorial, D3.js e testes. |
| **3:20 – 4:50** | 1m30s | **Letícia** | **Slides 6 e 7** (P1/H1 e P2/H2–H4) | **P1/H1:** confirmar que a cota vira teto burocrático (**54,2%** das chapas em 30%–33% em 2022; indeferimentos elevam `<30%` de 4,1% para 7,1%). **P2/H2–H4:** mostrar a grande descoberta do dinheiro — no Fundo Público mulheres superam homens (**1,42× → 1,51×**), mas no **Recurso Privado** o caixa seca (**0,01× → 0,26×**); 14 de 32 legendas subfinanciam o FEFC (5 piores retêm R$ 22,5M); Sankey mostra o fluxo Origem → Gênero → Destinos. |
| **4:50 – 6:30** | 1m40s | **Artur** | **Slides 8 e 9** (P3/H5–H7 e P4/H6–H8) | **P3/H5:** queda brusca ocorre **na urna** (−14,5 p.p. nos grandes partidos), e apenas −3,0 p.p. nas sobras. **H7 (Slopegraph):** romper 33% eleva a mediana feminina em **+77%** (R$ 40k → R$ 70k) e eleitas de **14,0% → 23,0%**. **P4/H6–H8:** migração tática em 2018→2026 (contas zeradas caem 6,2%→4,5%; lotes padronizados sobem 28,0%→39,0%) e convergência entre gêneros; explicar por que o selo é **Inconclusivo** (faltam dados de atos de campanha na rua). |
| **6:30 – 7:15** | 0m45s | **Letícia** | **Slide 10** (P5/H9 — Transição para Demo) | Apresentar P5/H9 (AP, DF e MA lideram eleitas em 2022 com perfis distintos nos rankings; vazamento heterogêneo por UF/partido) e anunciar a **troca de tela para a demonstração ao vivo**. |
| **7:15 – 11:15** | **4m00s** | **Artur (2m) + Letícia (2m)** | **SITE AO VIVO** (`localhost:8000` / Vercel) | **Artur (7:15–9:15):** 1) Hero com **Plenário de 100 Cadeiras** alternando `01 Papel → 02 Dinheiro → 03 Cadeira`; 2) **Ato 1 (H1):** alternar `Registradas → Aptas` e **clicar na barra `30%–33%`** mostrando a faixa de filtro ativo no topo e o recálculo coordenado; limpar o chip; 3) **Ato 2 (H4):** passar o mouse no **Sankey** destacando os fluxos de Mulheres vs. Homens.<br>**Letícia (9:15–11:15):** 4) **Ato 4 (H6):** mover o **slider de votos** (10 → 30 votos) e alternar `2018 | 2022 | 2026`; 5) **Ato 5 (H9):** mostrar **Mapa em Rankings** (destacando AP, DF, MA e seta do DF) e alternar para **Etapa Crítica** (`UFs` → `Partidos`); 6) **Boca da Taça:** aplicar filtro global **UF = Ceará (CE)** + **Cargo = Deputado Federal**, mostrar o readout recalculado e subir para um gráfico provando as **visões coordenadas**. |
| **11:15 – 12:30** | 1m15s | **Artur + Letícia** | **Slide 11** (Dificuldades, Lições e Encerramento) | **Artur (35s):** desafios técnicos (~42 GB do TSE, joins sem inflação, 2018 coligações vs. 2022/2026 federações, postura LGPD/não acusatória). **Letícia (40s):** lições de visualização (padronização em D3.js v7, evolução Grafo → Sankey e Boxplot → Slopegraph) e conclusão final respondendo à pergunta do título. |

---

## Dicas de Contingência
- **Se estiver perto de 11 minutos ainda na Demo:** pular o passo do slider no Ato 4 e ir direto do Mapa (Ato 5) para o filtro global `UF = CE` na Boca da Taça, deixando 1 min para o Slide 11.
- **Se sobrar tempo (abaixo de 10 minutos):** no Ato 2 (H3), alternar o controle `Geral → Federal → Estadual` mostrando a inversão de proporcionalidade do FEFC (32,0% vs. 39,4%) e expandir o **Comparador por Estado** no Ato 5 comparando **CE vs. AP**.
