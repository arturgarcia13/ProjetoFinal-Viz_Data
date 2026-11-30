# Regras Locais do Projeto

## Commit e Push Após Alterações
- Para cada alteração realizada neste repositório (código, visualizações, estilos, HTML, testes ou documentação):
  1. Gere o bundle (`npm run build:vercel`) e execute as verificações (`./init.sh` e `E2E_ROOT=site node tests/e2e.mjs`) até todas passarem com saída `0`.
  2. Confira `git status -s` para manter arquivos auxiliares pré-existentes não solicitados (como `data/definir_corte_de_votos_para_sankey.py`) fora do stage.
  3. Realize o `git commit` com mensagem descritiva e execute `git push` para a branch remota (`origin/master`).
