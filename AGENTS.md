# Regras de trabalho do projeto

## Commits automáticos

- Ao concluir uma solicitação que altere arquivos, valide as mudanças em proporção ao risco e crie um commit Git automaticamente.
- Faça o commit somente depois que a implementação solicitada estiver completa e as verificações relevantes tiverem passado.
- Inclua apenas os arquivos relacionados à solicitação atual. Preserve e não versione alterações preexistentes ou não relacionadas.
- Nunca inclua caches, logs, credenciais, variáveis de ambiente, artefatos temporários ou arquivos gerados apenas para inspeção.
- Use uma mensagem de commit curta, descritiva e no padrão Conventional Commits quando aplicável.
- Se a validação falhar, não crie o commit; corrija o problema ou informe claramente o bloqueio.
- Não execute `git push` automaticamente. Envie ao remoto somente quando o usuário solicitar explicitamente.
- Ao finalizar, informe o hash e a mensagem do commit criado.

## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:
- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).
