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
