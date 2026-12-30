# CHANGELOG

## 2026-12-29 · Banco independente do Respira
- Corrige o destino das contribuições coletivas para o projeto Supabase próprio do Respira, mantendo intactos o cofre, os códigos e a contagem técnica.
- Migração e painel administrativo no projeto correto; nenhuma integração Respira com MYAPPS.

## 2026-12-29 · Seus dados e contribuição coletiva
- Configurações diferencia armazenamento neste aparelho, ativação da nuvem e entrada pelo código.
- Resumo de categorias de saúde revisável, voluntário e independente da nuvem; autorização específica a cada envio.
- Esquema separado com contagens mensais, recibos sem vínculo individual, API restrita a escrita validada e painel administrativo com supressão de pequenas amostras.
- Registro de tratamento também contempla outros apoios e acompanhamento.

All notable changes to Respira will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/).

---

## 29/12/2026 · Plano pessoal e acompanhamento

- Configurações no topo, Meu plano na barra inferior.
- Orientações locais por contexto e horário, com critérios mínimos de registros e sem inferência causal.
- Plano, tratamento já orientado por profissional, diário de consumo/sintomas, relatório local de 7/30/90 dias com impressão/PDF.
- Migração v3 e novos registros cifrados na nuvem opcional; métricas Vercel restritas à abertura.

## [Unreleased]

### Added (2026-12-29, diário que aprende com a pessoa)
- Histórico único, filtrável e paginado, com vontades e recaídas sem duplicar os dois registros do mesmo evento.
- Padrões locais dos últimos 30 dias, apresentados quando a situação se repete em no mínimo três dias distintos; ações tentadas e feedback explícito no diário e no SOS.
- Aviso de horário recorrente no Início e alertas de padrões opcionais, no máximo um por dia, sem informações do diário na notificação.

### Fixed (2026-12-29)
- Registrar e recomeçar funciona mesmo sem preencher detalhes opcionais. O contador só reinicia depois de salvar; erros aparecem junto ao botão.
- O atalho Registrar gatilho abre diretamente o formulário. Sair do SOS sem registrar não aumenta o total de vontades resistidas.
- Intensidade, contexto e ações não informados não geram novos dados fictícios de análise. Dados anteriores permanecem preservados; registros novos incluem campos opcionais compatíveis com o esquema existente.


### Added (2026-12-29, Salvar na nuvem)
- "Salvar na nuvem" em Config e "Entrar" na entrada (o formulário explica o código de acesso): os registros abrem em qualquer aparelho, sem cadastro, cifrados com o código da pessoa.

### Changed (2026-12-29)
- "Apagar dados da nuvem" apaga da nuvem e deste aparelho. Com a nuvem desligada, o botão é "Apagar meus dados".
- Exportar e importar backup saíram de Config. Quem já tem um arquivo antigo abre em `/recovery`.
- Textos da entrada mais curtos.

### Added (2026-12-28, contagem anônima)
- Banco próprio com o número de aparelhos, aparelhos ativos por dia e instalações. Nenhum registro da pessoa é enviado; a tela de entrada explica.

### Changed (2026-12-28, identidade Pulmão)
- Símbolo novo: duas folhas como pulmões e, embaixo, o cigarro quebrado. O cigarro só aparece no ícone e na marca, nunca no Início nem no SOS, para não despertar vontade.
- Início claro: os pulmões enchem até a próxima marca de dias (1, 3, 7, 14, 21, 30...). Tempo, economia, evitados, vontades vencidas, próxima conquista, SOS e as duas ações continuam.
- SOS em azul-escuro, com pulmões que crescem ao inspirar e a tela "Que alívio." no fim.
- Cores agora têm nome em `src/app/globals.css` (`fundo`, `tinta`, `coral`...); a classe `.noite` troca a paleta do SOS.
- Fonte Urbanist dentro do projeto, sem depender do Google Fonts. Ícones e favicon novos em `public/icons/pulmao*`.
- Link "Mais apps" ao lado do @jamesoliveiramg.

### Changed (2026-12-16, tela única)
- Início cabe inteiro no celular (testado em 360×740 e 390×844), sem rolar: tempo sem fumar, economia, cigarros evitados, vontades vencidas, barra da próxima conquista, botão SOS e duas ações. Inspirado no painel do Quit Tracker.
- Saíram do Início os botões repetidos "Estou com vontade" (é o SOS) e "Ver progresso" (está na barra). O crédito foi para Config.
- SOS e Progresso: menos espaço vazio; o círculo da respiração se ajusta à altura da tela e "Avançar sem timer" não fica mais atrás da barra.

### Changed (2026-12-16)
- SOS: o passo de dicas virou "Escolha uma ação para agora" (beber água, mudar de ambiente, andar), com frase de apoio
- Next.js atualizado para a versão sem as falhas de segurança (build local volta a funcionar)

### Added
- Initial project scaffold (Next.js 15 + TypeScript + TailwindCSS)
- Design system: dark mode, Respira color palette, animations
- TypeScript types: UserProfile, CravingLog, RelapseLog, AppSettings
- Storage layer: saveAppData / loadAppData / clearAppData (local-first)
- Stats calculator: smoke-free time, money saved, cigarettes avoided
- Backup: export and import JSON
- Motivational phrases (personal, from James)
- Default triggers and moods
- PWA manifest and service worker
- Onboarding flow
- Home screen (brutal simplicity)
- SOS Vontade screen (the core feature)
- Trigger diary
- Progress screen
- Relapse without blame screen
- Settings screen
- Donation screen (discrete, settings only)
- PRODUCT_MEMORY.md — product decisions document

---

## [1.0.0] — TBD

First public release.

> "Uma vontade de cada vez."


## [1.0.1] — 2026-10-29

### Restaurado
- Reativa a página inicial e redireciona para o onboarding ou para a Home conforme os dados locais.
- Restaura os metadados da PWA e o vínculo com o manifest.
- Adiciona lembrete diário opcional com permissão explícita, horário configurável e notificação local.
- Preserva todos os dados no armazenamento do navegador e mantém o backup JSON.
- Corrige o link para o repositório real.
- Alinha o CI ao Node.js 24, sincroniza o lockfile e usa `npm ci` para instalação reproduzível.
- Migra o service worker para Serwist, com fallback offline e tratamento seguro de cliques em notificações.
- Adiciona auditoria de dependências e verificação do service worker gerado no CI.
- Atualiza as actions do GitHub para execução nativa no Node.js 24 e desativa telemetria do Next.js durante o build do CI.
