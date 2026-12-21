# Respira · 21/12/2026

Atualizado o Vite transitivo para 8.4.5. O Serwist 9.6.0 fixa semver 7.8.5. Aplicada exceção de versão restrita a @serwist/next para usar semver 7.8.6 até a atualização do pacote.

A auditoria npm passou de um alerta crítico e dois moderados para zero. O limite de severidade da CI permanece alto.

Validação local em Node 22.23.4 aprovada com npm ci, npm audit --audit-level=high, lint, 29 testes e build de produção. Pendente a validação em CI com Node 24 após abertura de PR.
