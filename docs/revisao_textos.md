# Revisão Editorial dos Textos

Auditoria dos textos voltados ao leitor em quatro arquivos do projeto: `public/index.html`, `entrega_final/apresentacao.html`, `entrega_final/ROTEIRO_APRESENTACAO.md` e `entrega_final/AUDITORIA.md` (além de checagem rápida em `src/main.js` e `README.md`).

Nenhum arquivo original foi alterado ainda. Abaixo estão apenas os trechos com problemas concretos (excesso de travessões, voz passiva, estrutura repetitiva entre cards, preenchimento retórico e uma contradição de postura jurídica na meta tag `og:description`). Todos os números, siglas e referências legais foram preservados intactos.

## Resumo dos achados

- **Travessões em excesso:** 23 ocorrências no texto corrido somando os quatro arquivos; a maioria funciona melhor com ponto e vírgula, dois-pontos, parênteses ou divisão em duas frases.
- **Paralelismo mecânico no Ato 5 (`public/index.html`):** cinco cards seguidos abrem com o mesmo molde verbal em 1ª pessoa descrevendo a mecânica da interface (`Destacamos...`, `Ordenamos...`, `Medimos...`, `Ranqueamos...`, `Consolidamos...`), em vez de variar o ritmo e focar no que o dado responde.
- **Contradição na `og:description` (`public/index.html`):** o trecho "onde a fraude se reinventa" afirma fraude, o que conflita com a salvaguarda da Súmula 73 no Ato 4 (diagnóstico *Inconclusivo*).
- **Voz passiva e autoelogio na apresentação e na auditoria:** expressões como "honestamente marcado", "decisões conscientes... que enriquecem" e "Testes automatizados salvam a entrega" soam artificiais e podem ser trocadas por formulações diretas.

---

## 1. `public/index.html`

### Meta tag `og:description` (linha 9)
- **Antes:** A partir dos microdados oficiais do TSE (2018–2026), rastreamos as cinco etapas da disputa para mostrar onde a cota funciona, onde o dinheiro vaza e onde a fraude se reinventa.
- **Depois:** Com os microdados oficiais do TSE (2018–2026), acompanhamos as cinco etapas da disputa proporcional para ver onde a cota funciona e onde a representação feminina perde fôlego.
- **Motivo:** Remove a afirmação "a fraude se reinventa" (incompatível com o tom não acusatório do Ato 4) e quebra a tríade retórica repetida no Hero.

### Lead do Hero (linha 139)
- **Antes:** A lei garante a reserva mínima nas chapas. A partir dos microdados oficiais do TSE, rastreamos cinco etapas da disputa para mostrar onde a cota funciona, onde o dinheiro vaza e onde a cadeira se fecha.
- **Depois:** A lei garante 30% das vagas nas chapas, mas não resolve o resto da disputa. Cruzamos os microdados do TSE em cinco etapas para mostrar onde a regra sustenta a chapa e onde o funil fecha antes da posse.
- **Motivo:** Fica mais concreto ("30% das vagas") e elimina a tríade "onde X, onde Y e onde Z".

### Ato 2 · H2 · Passo 0 (linha 374)
- **Antes:** Foram analisadas apenas as 10 maiores legendas de 2026, os partidos com mais candidaturas aptas e receita declarada, desde que tivessem ao menos 5 mulheres e 5 homens disputando em 2022 e em 2026.
- **Depois:** Entram aqui só as 10 maiores legendas de 2026 (mais candidaturas aptas com receita declarada), desde que tenham lançado ao menos 5 mulheres e 5 homens em 2022 e em 2026.
- **Motivo:** Troca a voz passiva ("Foram analisadas") por construção ativa, coerente com o "Analisamos" do Ato 1.

### Ato 2 · H2 · Passo 3 (linha 396)
- **Antes:** O cenário de 2022 praticamente se repete em 2026: o financiamento público (FEFC + Fundo Partidário) segue respondendo por quase todo o caixa feminino, enquanto os homens mantêm mais que o dobro de espaço nos recursos privados e próprios (23,1% contra 9,5%).
- **Depois:** Em 2026, quase nada muda: o financiamento público (FEFC + Fundo Partidário) continua sustentando a maior parte do caixa feminino, e os homens preservam mais que o dobro de fatia nos recursos privados e próprios (23,1% contra 9,5%).
- **Motivo:** Corta o substantivo genérico "O cenário" e a abertura hesitante "praticamente se repete".

### Ato 2 · Público vs. Privado · Passo 0 (linha 424)
- **Antes:** Ao separar a origem da receita, a razão da mediana (Mulher ÷ Homem) no Fundo Público (FEFC + FP) supera 1,0× em 2022 (1,42×) e em 2026 (1,51×) — mas nos Recursos Privados e Próprios cai para apenas 0,01× em 2022 e 0,26× em 2026.
- **Depois:** Ao separar a origem da receita, a razão da mediana (Mulher ÷ Homem) no Fundo Público (FEFC + FP) supera 1,0× em 2022 (1,42×) e em 2026 (1,51×); nos Recursos Privados e Próprios, porém, despenca para 0,01× em 2022 e 0,26× em 2026.
- **Motivo:** Substitui o travessão antes de "mas" por ponto e vírgula.

### Ato 2 · H3 · Passo 1 (linha 467)
- **Antes:** Quase metade das legendas (14 de 32) fica abaixo da linha de divisão proporcional. Rotulamos os 5 piores partidos em distância negativa (em p.p.) abaixo da diagonal — somadas, essas 5 siglas (NOVO, PSTU, PMB, AVANTE e MDB) retiveram R$ 22,5 milhões das candidatas.
- **Depois:** Quase metade das legendas (14 de 32) fica abaixo da linha de divisão proporcional. Os 5 piores partidos em distância negativa (NOVO, PSTU, PMB, AVANTE e MDB) aparecem rotulados no gráfico; juntos, retiveram R$ 22,5 milhões das candidatas.
- **Motivo:** Elimina o travessão e reduz a repetição de "5 piores / essas 5 siglas".

### Ato 3 · Lead de abertura (linha 546)
- **Antes:** Sem estrutura real de campanha, a cota perde força na hora do voto: a presença feminina encolhe pela metade entre o registro e a cadeira, com o maior afunilamento acontecendo logo nos votos diretos. Ao comparar chapas presas ao piso de 30%–33% com aquelas que superam 33%, fica evidente o preço do cumprimento mínimo: quem ultrapassa essa barreira garante campanhas mais bem financiadas e elege proporcionalmente mais mulheres.
- **Depois:** Sem estrutura de campanha, a cota perde força na urna: a presença feminina cai pela metade entre o registro e a posse, e o maior corte acontece já nos votos diretos. Chapas que rompem a faixa de 30%–33% financiam melhor suas candidatas e elegem proporcionalmente mais mulheres.
- **Motivo:** Corta a frase de efeito genérica ("fica evidente o preço do cumprimento mínimo") e enxuga o lead.

### Ato 3 · H5 · Passo 0 (linha 555)
- **Antes:** Em 2022, os 10 maiores partidos registraram entre 32,4% e 37,5% de candidatas. A exigência legal é atendida no papel — mas o que acontece quando a disputa chega às urnas?
- **Depois:** Em 2022, os 10 maiores partidos registraram entre 32,4% e 37,5% de candidatas. No papel, a lei funciona; o problema começa quando a disputa chega às urnas.
- **Motivo:** Remove a voz passiva ("é atendida") e o travessão.

### Ato 3 · Limiar · Passo 2 (linha 613)
- **Antes:** O último gráfico confirma o impacto das três etapas acima: quando os partidos superam os 33%, garantem campanhas mais bem financiadas (R$ 70 mil vs. R$ 40 mil), mais proporcionais (37,8% vs. 31,6%) e mais bem distribuídas (58,6% vs. 63,5% no topo). O reflexo aparece direto na conquista de vagas, com a fatia de mulheres eleitas saltando de 14,0% para 23,0%.
- **Depois:** Esse dinheiro mais bem distribuído se traduz em cadeiras: nas chapas acima de 33%, a fatia de mulheres eleitas sobe de 14,0% para 23,0%.
- **Motivo:** Quebra a tríade artificial ("mais bem financiadas, mais proporcionais e mais bem distribuídas") e evita repetir números já apresentados nos dois cards anteriores.

### Ato 4 · H6 · Passo 0 (linha 673)
- **Antes:** ...O terceiro critério da súmula — falta de atos de campanha na rua — não aparece nos dados financeiros.
- **Depois:** ...O terceiro critério da súmula (falta de atos de campanha na rua) não aparece nos dados financeiros.
- **Motivo:** Troca o par de travessões por parênteses.

### Ato 4 · H6 · Passo 2 (linha 687)
- **Antes:** O movimento iniciado em 2022 se consolida em 2026: quase nenhuma candidatura fica sem movimentação financeira (4,5%), a votação residual cai para 2,1% e o repasse em lote atinge 39,0%.
- **Depois:** Em 2026, a tendência se acentua: as contas zeradas recuam para 4,5%, a votação residual cai para 2,1% e o repasse em lote chega a 39,0%.
- **Motivo:** Evita o sujeito abstrato ("O movimento... se consolida") e nomeia direto "as contas zeradas".

### Ato 4 · H6 · Passo 3 (linha 694)
- **Antes:** ...e em 2026 empatam em 39,0% nos repasses padronizados — sem atos de campanha na rua, o diagnóstico contábil isolado segue inconclusivo.
- **Depois:** ...e em 2026 empatam em 39,0% nos repasses padronizados. Sem registro dos atos de campanha na rua, o diagnóstico contábil isolado continua inconclusivo.
- **Motivo:** Separa em duas frases em vez de emendar com travessão.

### Ato 5 · Lead e Passos 0 a 5 (linhas 731–775)
- **Problema geral:** O lead tem 47 palavras em uma só frase com dois travessões; os passos 0 a 4 repetem exatamente a mesma abertura (`Destacamos...`, `Ordenamos...`, `Medimos...`, `Ranqueamos...`, `Consolidamos...`); o passo 3 e o título do passo 5 usam travessões extras.
- **Lead (linha 731):**
  - **Depois:** Os três estados que mais elegeram mulheres servem de referência ao longo do mapa. A cada passo, comparamos onde eles ficam na razão da mediana, na proporcionalidade do FEFC e nas chapas acima de 33%, antes de mapear onde cada UF e partido vaza.
- **Passo 0 (linha 740):**
  - **Depois:** Em 2022, Amapá, Distrito Federal e Maranhão lideraram o percentual de mulheres eleitas na Câmara e nas Assembleias. Os três permanecem destacados nos próximos passos como referência.
- **Passo 1 (linha 747):**
  - **Depois:** Aqui o mapa e a lista ordenam as UFs válidas pela razão da mediana de receita (Mulher ÷ Homem), permitindo ver se os três líderes de cadeiras também estão entre os estados mais paritários no caixa.
- **Passo 2 (linha 754):**
  - **Depois:** Qual estado repassa o FEFC de forma proporcional? Este passo mede a diferença, em pontos percentuais, entre a fatia do fundo recebida pelas mulheres e o peso delas nas chapas.
- **Passo 3 (linha 761):**
  - **Depois:** Chapas acima de 33% nem sempre coincidem com os estados que mais elegem. O ranking mostra onde a abertura além do mínimo legal acompanha os líderes da urna e onde se descola deles.
- **Passo 4 (linha 768):**
  - **Depois:** Os quatro indicadores aparecem reunidos por UF. Expanda o painel abaixo para consultar a tabela completa ou colocar dois estados lado a lado.
- **Passo 5 · título (linha 773):**
  - **Antes:** Onde cada estado e partido vaza — e em quantas etapas
  - **Depois:** Onde cada estado e partido vaza (e em quantas etapas)

### Síntese · Ato 5 (linha 847)
- **Antes:** Os três líderes em mulheres eleitas revelam caminhos regionais distintos entre mediana, proporcionalidade do FEFC e chapas acima de 33%.
- **Depois:** AP, DF e MA lideram em mulheres eleitas, mas ocupam posições bem diferentes em receita mediana, FEFC e chapas acima de 33%.
- **Motivo:** Troca a expressão vaga "revelam caminhos regionais distintos" pelos estados reais.

### Boca da Taça · subtítulo (linha 854)
- **Antes:** Escolha ano, cargo, estado ou partido. Os números abaixo e todos os gráficos da história são recalculados com os microdados reais do TSE para a sua escolha.
- **Depois:** Escolha ano, cargo, estado ou partido para recalcular os números abaixo e todos os gráficos da história com os microdados do TSE.
- **Motivo:** Voz ativa e menos repetição ("escolha / sua escolha").

### Notas Metodológicas · Salvaguarda Jurídica (linha 953)
- **Antes:** ...lote padronizado em ≥3 candidaturas — estes dois últimos mutuamente exclusivos; ausência de atos de campanha não consta nos CSVs...
- **Depois:** ...lote padronizado em ≥3 candidaturas; estes dois últimos são mutuamente exclusivos, e a ausência de atos de campanha não consta nos CSVs...
- **Motivo:** Remove o travessão dentro dos parênteses.

---

## 2. `entrega_final/apresentacao.html`

> Se aplicar estas mudanças, regere `entrega_final/apresentacao.pdf` para manter o PDF sincronizado.

### Slide 2 · título e Ato 4 (linhas 468 e 500)
- **Linha 468 (antes):** Onde a cota de gênero funciona — e onde ela vaza?
- **Linha 468 (depois):** Onde a cota de gênero funciona e onde ela vaza?
- **Linha 500 (antes):** O que os dados contábeis mostram — e o que não conseguem provar — sobre candidaturas fictícias?
- **Linha 500 (depois):** O que os dados contábeis mostram (e o que não provam) sobre candidaturas fictícias?
- **Motivo:** Elimina três travessões no mesmo slide.

### Slide 3 · título (linha 519)
- **Antes:** Microdados Oficiais do TSE (2018, 2022 e 2026) — Volume e Tratamento
- **Depois:** Microdados Oficiais do TSE (2018, 2022 e 2026): Volume e Tratamento
- **Motivo:** Dois-pontos funciona melhor como separador de subtítulo.

### Slide 5 · Divisão do Trabalho (linha 654)
- **Antes:** Artur Garcia (554042) e Letícia Frota (552539) desenvolveram o projeto integralmente em conjunto, meio a meio, alternando pilotagem e revisão em todas as frentes — desde a formulação das hipóteses até a depuração final das visualizações e da narrativa.
- **Depois:** Artur Garcia (554042) e Letícia Frota (552539) conduziram o projeto em par, 50% / 50%, revezando implementação e revisão na formulação das hipóteses, no ETL, nos gráficos e na narrativa.
- **Motivo:** Remove o travessão e o molde "desde X até Y".

### Slide 7 · H4 (linha 754)
- **Antes:** Rastreia Origem → Gênero → Destino (Fornecedores Compartilhados, Campanha Direta, Repasses e Direção Partidária), expondo a dependência quase exclusiva da verba pública entre mulheres.
- **Depois:** Rastreia Origem → Gênero → Destino (Fornecedores Compartilhados, Campanha Direta, Repasses e Direção Partidária) e mostra como o caixa feminino depende quase só da verba pública.
- **Motivo:** Substitui a cauda no gerúndio ("expondo...") por coordenação direta.

### Slide 8 · H5 (linha 790)
- **Antes:** Dos votos às cadeiras (17,9%), o recuo é de apenas 3,0 p.p. — o funil fecha na urna, não nas sobras.
- **Depois:** Dos votos às cadeiras (17,9%), o recuo é de apenas 3,0 p.p.: o funil fecha na urna, não nas sobras.
- **Motivo:** Dois-pontos prepara melhor a conclusão da linha.

### Slide 9 · H6 & H8 (linha 837)
- **Antes:** Rigor metodológico: o 3º critério da Súmula 73 (ausência de atos de campanha na rua) não existe nos CSVs do TSE — logo, o diagnóstico contábil isolado é honestamente marcado como Inconclusivo.
- **Depois:** Limite da base: o 3º critério da Súmula 73 (ausência de atos de campanha na rua) não consta nos CSVs do TSE; sem ele, classificamos o diagnóstico contábil como Inconclusivo.
- **Motivo:** Remove autoelogio ("Rigor metodológico", "honestamente marcado"), voz passiva e travessão.

### Slide 11 · Dificuldades e Lições Aprendidas (linhas 903, 904 e 913)
- **Linha 903 (antes):** Mudança de regra entre ciclos: 2018 usava coligações proporcionais, enquanto 2022/2026 usam federações — exigindo separação metodológica clara.
- **Linha 903 (depois):** Mudança de regra entre ciclos: 2018 ainda tinha coligações proporcionais, enquanto 2022 e 2026 operam sob federações, o que exigiu separar os dois regimes.
- **Linha 904 (antes):** ...evitar acusação individual exigiu anonimização completa na base web e rotulagem honesta de estados Inconclusivos.
- **Linha 904 (depois):** ...evitar acusação individual exigiu anonimizar toda a base web e manter o selo Inconclusivo quando faltam dados de campanha na rua.
- **Linha 913 (antes):** Testes automatizados salvam a entrega: pytest + Puppeteer E2E garantiram zero regressão visual e responsividade até a versão final.
- **Linha 913 (depois):** Testes automatizados desde cedo: pytest e Puppeteer E2E impediram regressões nos cálculos e no layout em desktop e mobile.
- **Motivo:** Corta travessão, autoelogio ("rotulagem honesta") e tom promocional ("salvam a entrega").

---

## 3. `entrega_final/ROTEIRO_APRESENTACAO.md`

### Meta de tempo (linha 5)
- **Antes:** (margem segura dentro da janela obrigatória de 10 a 15 minutos — apresentar abaixo de 10 min ou acima de 15 min desconta pontos).
- **Depois:** (dentro da janela obrigatória de 10 a 15 minutos; sair dessa faixa desconta pontos).
- **Motivo:** Mais enxuto e sem travessão dentro de parênteses.

### Slide 5 no cronograma (linha 23)
- **Antes:** Explicar que o trabalho foi desenvolvido integralmente em par (50% / 50%) em todas as etapas — da modelagem de dados e validação estatística ao design editorial, D3.js e testes.
- **Depois:** Explicar que o trabalho foi feito em par (50% / 50%) em todas as etapas: modelagem de dados, validação estatística, design, D3.js e testes.
- **Motivo:** Tira o travessão e o molde "da X ao Y".

### Slides 6 e 7 no cronograma (linha 24)
- **Antes:** mostrar a grande descoberta do dinheiro — no Fundo Público mulheres superam homens (1,42× → 1,51×)...
- **Depois:** mostrar o contraste no dinheiro: no Fundo Público mulheres superam homens (1,42× → 1,51×)...
- **Motivo:** Remove o exagero ("grande descoberta") e o travessão.

---

## 4. `entrega_final/AUDITORIA.md`

### Tabela P2 / H4 (linha 57)
- **Antes:** evidencia a forte assimetria de entrada privada e a distribuição dos gastos...
- **Depois:** mostra a diferença na entrada privada e a distribuição dos gastos...
- **Motivo:** Verbo mais simples e menos rebuscado ("evidencia" → "mostra").

### Abertura da Seção 4 (linha 68)
- **Antes:** Estes pontos não prejudicam nenhum requisito da disciplina — pelo contrário, refletem decisões conscientes de design, privacidade e rigor estatístico que enriquecem a apresentação na seção de Dificuldades / Lições Aprendidas:
- **Depois:** Nenhuma dessas adaptações compromete os requisitos da disciplina; são escolhas técnicas de privacidade e legibilidade que valem entrar na seção de Dificuldades e Lições Aprendidas:
- **Motivo:** Corta travessão, tríade abstrata ("design, privacidade e rigor estatístico") e autoelogio ("decisões conscientes... que enriquecem").

### Item 4 da Seção 4 (linha 73)
- **Antes:** revelou-se mais legível que um gráfico denso de coordenadas paralelas.
- **Depois:** ficou mais legível que um gráfico denso de coordenadas paralelas.
- **Motivo:** Construção mais direta.

---

## 5. Observações rápidas (sem urgência)

- **`src/main.js`:** os títulos dinâmicos dos gráficos e os textos de `#recap-1..5` estão objetivos e presos aos números. O único ajuste cosmético seria trocar o travessão da linha 418 (`${recorteLabel} — ${statsRows.length}...`) por `·`, para acompanhar o separador usado nas demais faixas.
- **`README.md`:** os itens 2 e 5 da lista inicial (linhas 6 e 9) ainda citam "rede de fornecedores-hub" e "coordenadas paralelas", recursos substituídos na versão final pelo Sankey em 3 colunas e pelo mapa dual do Ato 5.
