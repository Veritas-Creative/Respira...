<p align="center"><img src="public/icons/pulmao-192.png" width="96" alt="Ícone do Respira"></p>

# Respira

**Uma vontade de cada vez.** Aplicativo gratuito para apoiar pessoas que desejam parar de fumar, com ferramentas de acompanhamento pessoal e apoio no momento da vontade.

[Abrir o aplicativo](https://respirabr.vercel.app) · [Reportar um problema](https://github.com/jamesismos/Respira.../issues) · [Histórico de alterações](CHANGELOG.md)

## O que você encontra

- Contador desde o último cigarro, estimativas de economia e cigarros evitados.
- SOS Vontade com respiração guiada e ações curtas.
- Diário unificado de vontades e recaídas, com filtros, contexto e intensidade opcionais, ações tentadas e avaliação do que ajudou.
- Padrões dos últimos 30 dias (horários, gatilhos, emoções e ambientes recorrentes), lembretes do que a pessoa relatou ter ajudado e alertas preventivos opcionais.
- Progresso, sequências, marcos, edição do perfil e "Salvar na nuvem" com código, sem cadastro.
- Instalação como PWA, recursos offline conforme o cache e lembrete diário opcional.
- Orientação para encontrar apoio profissional gratuito.

## Tecnologias

Next.js, React, TypeScript, Tailwind CSS, Serwist e Vitest. O aplicativo é local-first: o progresso fica no navegador e, se a pessoa quiser, também na nuvem, cifrado.

## Privacidade e limites

Não há conta. Perfil, registros de tabagismo, gatilhos, recaídas, humor e progresso ficam no armazenamento local e só saem do aparelho de forma integral se a pessoa ligar "Salvar na nuvem". Uma segunda escolha, separada e voluntária, permite enviar apenas categorias selecionadas para contagens coletivas (veja abaixo). Nesse caso são cifrados no próprio navegador (AES-GCM) com uma chave tirada do código dela: o banco guarda conteúdo que não consegue abrir, e código perdido não tem recuperação. Lembretes e alertas ficam em cada aparelho. Os padrões pessoais são calculados localmente, sem IA externa. São observações do diário em pelo menos três dias distintos, não diagnósticos nem previsões. Os novos campos são opcionais e os registros antigos continuam legíveis; atualize o app nos aparelhos que sincronizam antes de registrar as novas informações. Código em `src/lib/nuvem/` (cópia do modelo comum; `registros.ts` é o que é próprio do Respira). O Vercel Web Analytics é limitado às páginas de abertura e pode registrar essas visitas e informações agregadas do visitante; não registra as rotas privadas de acompanhamento ou relatório. Não há eventos personalizados configurados.

Uma contagem própria (banco Supabase `respira`, em São Paulo) guarda quantos aparelhos usam e instalaram o app. O aparelho envia no máximo uma vez por dia: um número sorteado nele mesmo, o tipo (Android, iOS, computador) e se está instalado. O banco guarda só o hash desse número, o primeiro e o último dia e totais por dia; nenhum registro da pessoa vai junto. Quem liga "Não rastrear" ou GPC no navegador não é contado, e apagar os dados, em Configurações, apaga o número do aparelho. No iPhone, o app salvo na tela de início conta como outro aparelho. Código em `src/lib/contagem.ts`, banco em `supabase/migrations/`. O robô `.github/workflows/banco.yml` consulta o banco três vezes por dia para reduzir o risco de pausa.

Para trocar de navegador ou aparelho, use "Salvar na nuvem" e digite o código no outro. Arquivos de backup antigos ainda abrem em `/recovery`. Notificações são opcionais e dependem da permissão e do navegador. Os alertas de padrões são discretos e limitados a um por dia; não mostram detalhes do diário na tela bloqueada. Sem push remoto, não há garantia de lembrete com o aplicativo totalmente fechado. A disponibilidade offline também depende do cache.

**Respira não substitui acompanhamento profissional de saúde.** Consulte as orientações do [INCA](https://www.gov.br/inca/pt-br/assuntos/causas-e-prevencao-do-cancer/tabagismo/como-parar-de-fumar) e da [SES-MG](https://www.saude.mg.gov.br/vidasaudavel/tabagismo/).

## Desenvolvimento local

Requisitos: Node.js 24 ou versão compatível com Next.js.

```bash
npm ci
npm run dev
```

Abra http://localhost:3000.

```bash
npm run lint
npx tsc --noEmit
npm test
npm run build
```

Testes automatizados cobrem cálculos, persistência e migração, datas, nuvem, SOS, histórico, padrões, registro de recaída, onboarding e metadados PWA. Instalação, offline e notificações também precisam de validação em dispositivos reais.

## Desenvolvimento assistido por IA

Projeto independente conduzido por James Oliveira, com apoio de ferramentas de inteligência artificial para pesquisa, definição de requisitos, implementação, investigação de problemas e documentação. O processo envolve direcionamento humano, formulação de prompts, avaliação crítica das respostas, testes e revisão das soluções geradas.

A utilização de IA é parte do método de desenvolvimento, não uma substituição da verificação técnica.

## Manutenção

Projeto independente de James Oliveira. Sugestões e relatos de problemas são bem-vindos por meio das issues; não envie informações pessoais ou de saúde. O apoio ao projeto é opcional e está disponível nas configurações do app.

## Licença

O código está sob a [licença MIT](LICENSE).

## Meu plano, acompanhamento e relatório

A barra inferior tem Início, SOS, Diário, Progresso e Meu plano. Configurações fica no botão superior direito das telas principais.

- Meu plano: data escolhida, motivos, rede de apoio, próxima consulta, ações para gatilhos, exercícios educativos, medicamentos/apoios anotados pela pessoa, quantidade diária de cigarros e sintomas relatados.
- Progresso: associações locais dos últimos 30 dias, com pelo menos cinco registros em três dias distintos e dois episódios de fumar. Comparações exigem também registros de outros contextos informados; não provam causas, diagnóstico ou previsão. O app mostra quantos dias têm quantidade de cigarros preenchida e não estima os dias ausentes.
- Relatório: períodos de 7, 30 e 90 dias, visualização antes de compartilhar e impressão/Salvamento como PDF pelo navegador. O nome e as observações pessoais são opcionais e ficam desmarcados por padrão. Não é laudo médico.
- O esquema local migra para v3, preservando os registros antigos. Plano, tratamento e acompanhamento ficam no navegador e, se a nuvem estiver ativa, seguem como registros independentes cifrados. Atualize todos os aparelhos antes de usar as novas funções. Não são enviados a uma IA externa nem ao Vercel Analytics; a medição de navegação Vercel fica restrita às páginas de abertura. O PDF é gerado no navegador e não é enviado por padrão.
- Medicamentos: o app apenas registra uso e orientações já recebidas; não sugere doses, horários, início, troca ou interrupção. Procure uma UBS ou profissional para acompanhamento. Lembretes continuam opcionais no aparelho e podem não funcionar com o app fechado.

Referências das orientações educativas (consultadas em 29/12/2026): [INCA, Como parar de fumar](https://www.gov.br/inca/pt-br/assuntos/causas-e-prevencao-do-cancer/tabagismo/como-parar-de-fumar), [Ministério da Saúde, planejamento terapêutico](https://linhasdecuidado.saude.gov.br/portal/tabagismo/atencao-especializada/planejamento-terapeutico/), [NCI, Smokefree](https://smokefree.gov/challenges-when-quitting/cravings-triggers/how-manage-cravings) e [OMS, diretriz de cessação (2024)](https://www.who.int/publications/i/item/9789240096431). O Respira não substitui tratamento profissional.

## Contribuições coletivas (opcionais)

Em **Configurações → Ajude a melhorar o Respira**, o aparelho prepara um resumo do mês atual. Antes de enviar, a pessoa pode desmarcar qualquer categoria e deve confirmar autorização específica. Não há envio automático, mesmo com a nuvem ligada. Sem adesão, o uso do app continua igual. As categorias enumeradas são: gatilhos, faixas de seis horas, sentimentos, tipos de ambiente, ações tentadas/avaliadas e tipos gerais de tratamento ou apoio com datas informadas. Não enviamos frequência individual, nomes de medicamentos, textos, datas/horários exatos, dados de perfil, ID do aparelho ou código de acesso. O mês é calculado no fuso de São Paulo; a faixa do horário usa a hora local do aparelho. O provedor pode registrar metadados técnicos de conexão.

O projeto MYAPPS (organização jamesAPPPS) usa o esquema separado `respira_coletivo`, sem vínculo com o cofre cifrado ou a contagem técnica, que permanecem no banco original do Respira para preservar os códigos existentes. As migrações para MYAPPS ficam em `supabase/myapps/migrations/`; as antigas continuam em `supabase/migrations/` e não devem ser reaplicadas ao outro projeto. A API só aceita categorias de uma lista fechada (cada uma conta uma vez). Um recibo aleatório mensal, armazenado como hash no banco e sem vínculo com as categorias, evita duplicação por tentativa; não é identificador de usuário. O cliente só envia após autorização explícita, e não há fila automática. Recibos de meses encerrados são removidos na primeira contribuição posterior. Após agregar o resumo, não é possível recuperar ou excluir uma contribuição individual; essa consequência é informada antes do envio. A seleção pode ser cancelada antes de enviar.

O painel administrativo privado no Supabase consulta somente meses encerrados, e mostra uma categoria apenas quando houver pelo menos 10 contribuições para ela. As contagens são **contribuições**, não pessoas únicas, nem ensaios clínicos. Uma contribuição pode marcar várias categorias; não usar somas ou razões como prevalência populacional ou prova de eficácia. O limite de 30.000 envios mensais e a confirmação por recibo restringem abuso, mas não garantem representatividade ou proteção contra fraude. Apagar os dados do navegador pode permitir nova contribuição. Nenhum usuário público pode consultar as tabelas ou o painel. Sem chaves administrativas no frontend. A contagem técnica de visitas/instalações continua separada.
