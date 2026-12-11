// Textos de interface (pt-BR) e acesso aos textos de narrative.json.

export const T = {
  avancar: 'Avançar',
  continuar: 'Continuar',
  pular: 'Pular',
  voltarMapa: 'Voltar ao mapa',
  fechar: 'Fechar',
  nomeRotulo: 'Digite seu nome',
  nomeVazio: 'Todo caçador precisa de um nome! Qual é o seu?',
  pontos: (n) => `Pontos: ${n}`,
  progresso: (x) => `progresso: ${x}/9 etapas`,
  caçador: (n) => `Caçador: ${n}`,
  narracaoOff: '🔇 Narração',
  narracaoOn: '🔊 Narração',
  salaBloqueada: (s) => `${s} está bloqueada. Conclua a etapa anterior.`,
  salaConcluida: (s) => `${s}: etapa já concluída.`,
  salaEntrando: (s) => `Entrando: ${s}`,
  listaSalas: 'Salas do escritório',
  mapaAjuda: 'Use as setas do teclado, os botões de direção ou clique em uma sala para andar.',
  pularPergaminho: 'Pular animação',
  ativarCamera: 'Ativar câmera',
  iniciarContagem: 'Iniciar contagem',
  continuarSemCamera: 'Continuar',
  semFotoBotao: 'Prefiro não fotografar',
  usarFoto: 'Usar esta foto',
  tirarOutra: 'Tirar outra',
  tirarFoto: 'Tirar foto',
  enviarResposta: 'Enviar resposta',
  verPistas: 'Ver pistas',
  ocultarPistas: 'Ocultar pistas',
  pedirAjuda: 'Pedir ajuda (-50 pontos)',
  cortarFio: 'Cortar fio',
  jogarNovamente: 'Jogar novamente',
  verRanking: 'Ver ranking',
  rankingVazio: 'Ainda não há registros neste dispositivo.',
  rankingMemoria: 'O armazenamento do navegador está indisponível. O ranking vale só até fechar a página.',
  semTempo: 'Modo sem tempo',
  semTempoDesc: 'Pausa o cronômetro do painel de desarme.',
  configTitulo: 'Configurações',
  areaEquipe: 'Área da equipe',
  pinRotulo: 'PIN da equipe',
  darBonus: 'Conceder +50 (criatividade, Desafio 2)',
  bonusConcedido: 'Bônus de criatividade concedido: +50.',
  bonusIndisponivel: 'O Desafio 2 ainda não foi concluído ou o bônus já foi concedido.',
  pinErrado: 'PIN incorreto.',
  conteudoPendente: 'DESENVOLVIMENTO: conteúdo pendente de validação pela equipe Sicredi. Não publicar.',
  erroCarga: 'Não foi possível carregar os dados do jogo. Abra o jogo por um servidor estático (por exemplo, npx serve).',
  tempo: (s) => `Tempo: ${s}s`,
  semTempoAtivo: 'Modo sem tempo ativo',
  tempoEsgotado: 'Tempo esgotado! O cronômetro foi reiniciado, sem penalidade.',
  tentativasRestantes: (n) => (n === 1 ? 'Resta 1 tentativa.' : `Restam ${n} tentativas.`),
  tentarDeNovo: 'Tentar de novo',
  irCofre: 'Ir ao cofre',
  entendi: 'Entendi, quero continuar',
  ajudaUsada: 'Ajuda usada: a pista 3 está completa.',
  ajudaJaUsada: 'A ajuda já foi usada.',
  pistaNaoDisponivel: 'Seu caderno ainda não tem pistas.',
  caderno: (q) => `📓 Caderno (${q})`,
  cadernoRotulo: (q) => `Abrir caderno do caçador, ${q} ${q === 1 ? 'pista' : 'pistas'}`,
  conversar: 'Conversar',
  descartado: 'descartado pelas pistas',
  fioSelecionado: (f) => `Fio ${f} selecionado.`,
  escolhaFio: 'Escolha um fio antes de cortar.',
  acertosQuiz: (x) => `O cofre se abriu! Você respondeu corretamente ${x} de 3 perguntas.`,
  respostaCorreta: (l) => `Resposta correta: ${l}`,
  letras: ['A', 'B', 'C', 'D'],
  textoCurto: (min) => `Escreva pelo menos ${min} caracteres.`,
  desafiosConcluidos: (x, y) => `Desafios concluídos: ${x}/${y}`,
  pontuacaoTotal: (p) => `Pontuação total: ${p}`,
  tempoTotal: (t) => `Tempo total da missão: ${t}`,
  ganhou: (d) => (d >= 0 ? `+${d} pontos` : `${d} pontos`),
};

let narrativa = {};
export function definirNarrativa(obj) { narrativa = obj || {}; }

export function fmt(modelo, vars = {}) {
  return String(modelo).replace(/\{(\w+)\}/g, (_, k) => (vars[k] ?? `{${k}}`));
}

// n('desafio1.sucesso', {nome}) -> texto com variáveis substituídas
export function n(chave, vars = {}) {
  const v = chave.split('.').reduce((o, k) => (o == null ? undefined : o[k]), narrativa);
  if (v === undefined) return `[texto ausente: ${chave}]`;
  return typeof v === 'string' ? fmt(v, vars) : v;
}
