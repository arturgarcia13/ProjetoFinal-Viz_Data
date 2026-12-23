# Da Cota à Cadeira

[![CI](https://github.com/arturgarcia13/ProjetoFinal-Viz_Data/actions/workflows/ci-cd.yml/badge.svg)](https://github.com/arturgarcia13/ProjetoFinal-Viz_Data/actions/workflows/ci-cd.yml)

Visualização interativa sobre a cota de 30% de mulheres nas eleições para deputado federal e estadual. O site cruza dados do TSE de 2018, 2022 e 2026 e mostra o caminho entre registrar uma candidatura e conquistar uma cadeira.

**Abra o site:** [viz-data-phi.vercel.app](https://viz-data-phi.vercel.app)

[![Página inicial com o retrato do plenário em 100 cadeiras](docs/screenshots/00_hero_plenario.png)](https://viz-data-phi.vercel.app)

*In English: an interactive data story about Brazil's 30% gender quota, from candidate lists to elected seats, built with D3.js and a DuckDB pipeline over official electoral data.*

## O que os dados mostram

| Brasil, candidaturas aptas | 2022 | 2026 |
|---|---:|---:|
| Candidaturas analisadas | 24.729 | 17.712 |
| Mulheres entre as candidaturas | 34,2% | 35,9% |
| Dinheiro público recebido por mulheres | 34,4% | 36,6% |
| Mulheres entre os eleitos | 17,9% | 20,6% |

As listas passam dos 30%, e o dinheiro público acompanha. A queda aparece no resultado da eleição.

Outra comparação separa as listas de partidos que registraram de 30% a um terço de mulheres das que registraram mais. Nas listas acima de um terço, as mulheres são 23,0% dos eleitos em 2022, contra 14,0% nas demais. Em 2026, são 24,0% contra 16,7%.

**Essa diferença não prova uma causa.** Quando comparo só listas da mesma sigla, ela cai para 4,3 pontos em 2022 e 2,9 em 2026. Parte do efeito vem de quais partidos estão em cada grupo.

Para recalcular esses números sem usar o código do site: `python scripts/conferir_numeros.py`.

## O percurso do site

1. **No papel:** quantas listas param perto do mínimo legal.
2. **No dinheiro:** origem, divisão e destino dos recursos.
3. **Na urna:** da candidatura à cadeira.
4. **Sinais de alerta:** votação residual, contas zeradas e repasses idênticos. São indícios, não provas de fraude.
5. **No território:** comparação entre os 27 estados.

Os gráficos são ligados: um clique em uma faixa, partido ou estado filtra os outros.

## Como foi feito

```mermaid
flowchart LR
    A["CSVs do TSE, cerca de 10 GB"] --> B["DuckDB e Python"]
    B --> C["Base de 73.045 candidaturas, sem dados pessoais"]
    C --> D["Indicadores em JavaScript"]
    D --> E["Gráficos em D3.js"]
```

- **Dados:** o ETL compara a soma de votos, receitas e despesas antes e depois dos cruzamentos. A diferença é zero. ([relatório de cobertura](docs/relatorio_cobertura_2022.md))
- **Privacidade:** a base publicada não tem nome, CPF nem e-mail de candidatos.
- **Testes:** a CI confere os dados, os indicadores e o site em um navegador, inclusive em tela de celular.

## Como executar

Requisito: Node.js 22. A base já processada está no repositório.

```bash
git clone https://github.com/arturgarcia13/ProjetoFinal-Viz_Data.git
cd ProjetoFinal-Viz_Data
npm ci
npm run serve          # http://localhost:8000
```

Testes:

```bash
pip install pytest
python -m pytest tests          # pula os testes que exigem os CSVs brutos
node tests/e2e.mjs              # testes no navegador
```

Para refazer a base a partir dos arquivos do TSE, veja [como reprocessar os dados](docs/reprocessar_dados.md).

## Estrutura

```
public/     página, estilos e fontes
src/        indicadores e gráficos
etl/        processamento dos dados do TSE
data/       base processada
tests/      testes de dados, indicadores e navegador
docs/       plano de dados, cobertura, apresentação e capturas de tela
```

## Limitações

- A análise descreve associações. Ela não mede o efeito da cota.
- As contas de 2026 foram baixadas em 20/11/2026. O TSE pode atualizar os valores.
- Gênero segue o registro do TSE. A tabela exclui as 4 candidaturas aptas de 2022 sem gênero divulgado.

## Origem

Projeto final da disciplina Visualização de Dados, na Universidade Federal do Ceará (2026.2). Fonte dos dados: Tribunal Superior Eleitoral.
