// Conteúdo educativo, adaptado de INCA, Ministério da Saúde e NCI. Sem orientação de dose.
export const sources = [
  { label: 'INCA: Como parar de fumar', url: 'https://www.gov.br/inca/pt-br/assuntos/causas-e-prevencao-do-cancer/tabagismo/como-parar-de-fumar' },
  { label: 'Ministério da Saúde: planejamento terapêutico', url: 'https://linhasdecuidado.saude.gov.br/portal/tabagismo/atencao-especializada/planejamento-terapeutico/' },
  { label: 'NCI / Smokefree: estratégias para lidar com a vontade (inglês)', url: 'https://smokefree.gov/challenges-when-quitting/cravings-triggers/how-manage-cravings' },
  { label: 'OMS: diretriz clínica de cessação do tabagismo (2024)', url: 'https://www.who.int/publications/i/item/9789240096431' },
]
export const techniques = [
  { title: 'Prepare o ambiente', steps: ['Escolha um dia para parar e retire cigarros de fácil alcance.', 'Avise alguém de confiança e prepare alternativas para suas situações de risco.'], source: 0 },
  { title: 'Faça uma pausa antes de agir', steps: ['Ao perceber a vontade, interrompa o que está fazendo, se for seguro.', 'Respire de forma lenta e confortável. Use o SOS se quiser acompanhar o exercício.', 'Escolha outra atividade e observe como a vontade se modifica.'], source: 2, sos: true },
  { title: 'Troque a rotina', steps: ['Identifique uma situação em que costuma fumar.', 'Planeje uma ação diferente para esse momento: beber água, caminhar, mudar de ambiente ou falar com alguém.', 'Depois, registre se ajudou no diário.'], source: 2 },
  { title: 'Planeje antes do gatilho', steps: ['Escreva: quando ocorrer esta situação, vou tentar esta ação.', 'Prepare o necessário antes do horário ou da situação.', 'Se não funcionar, ajuste o plano sem culpa.'], source: 1 },
  { title: 'Recomece após fumar', steps: ['Registre o que aconteceu, sem transformar o episódio em fracasso.', 'Pense em uma ação que poderia ajudar da próxima vez e retome seu plano.', 'Se estiver difícil, procure acompanhamento na unidade de saúde.'], source: 1 },
]
export const symptoms = ['Vontade intensa', 'Irritabilidade', 'Ansiedade', 'Dificuldade para dormir', 'Dificuldade de concentração', 'Inquietação', 'Alteração no apetite']
export const treatmentKinds = { medicamento: 'Medicamento', reposicao: 'Reposição de nicotina', outro: 'Outro apoio ou acompanhamento' } as const
export const medicationLabels = { conforme: 'Conforme a orientação', parcial: 'Em parte', nao: 'Não utilizei', 'nao-informado': 'Não informado / não se aplica' } as const
export const medicalNotice = 'O Respira é uma ferramenta de apoio à cessação do tabagismo. Não diagnostica, não prescreve medicamentos e não substitui o acompanhamento de profissionais de saúde.'
