// Regras do jogo: progressão, pontuação e desarme. Módulo puro (sem DOM).

export const ETAPAS = Object.freeze([
  'recepcao', 'seguranca', 'cooperativismo', 'reunioes', 'copa',
  'atendimento', 'csc', 'painel', 'cofre',
]);

export const PONTOS = Object.freeze({
  desafio1: 100,
  quiz: 100,
  fotoDesafio: 150,
  alternativo: 100,
  bonusCriatividade: 50,
  ajuda: -50,
  fioErrado: -100,
  desarme: 200,
  bonusSemAjuda: 100,
});

export const FIOS = Object.freeze(['vermelho', 'azul', 'amarelo', 'verde']);
export const FIO_CORRETO = 'amarelo';
export const MAX_TENTATIVAS = 2;

// Etapa de quiz -> número do quiz
export const QUIZ_POR_ETAPA = Object.freeze({ cooperativismo: 1, copa: 2, csc: 3 });

export function criarEstado(nome = '', agora = Date.now()) {
  return {
    nome,
    pontos: 0,
    concluidas: [],
    acertosQuiz: 0,
    respostasQuiz: {},
    caminho: {},
    bonusCriatividade: false,
    ajudaUsada: false,
    tentativas: 0,
    desarmado: false,
    desarmeEncerrado: false,
    inicio: agora,
    fim: null,
    eventos: [],
  };
}

function aplicar(e, tipo, delta, etapa) {
  e.pontos += delta;
  e.eventos.push({ tipo, delta, etapa });
  return delta;
}

export function somaEventos(e) {
  return e.eventos.reduce((s, ev) => s + ev.delta, 0);
}

// ---- Progressão ----

export function indiceEtapa(id) {
  const i = ETAPAS.indexOf(id);
  if (i < 0) throw new Error(`Etapa desconhecida: ${id}`);
  return i;
}

export function estaConcluida(e, id) {
  return e.concluidas.includes(id);
}

export function estaDesbloqueada(e, id) {
  const i = indiceEtapa(id);
  return i === 0 || estaConcluida(e, ETAPAS[i - 1]);
}

export function concluirEtapa(e, id) {
  if (!estaDesbloqueada(e, id)) throw new Error(`Etapa bloqueada: ${id}`);
  if (estaConcluida(e, id)) throw new Error(`Etapa já concluída: ${id}`);
  e.concluidas.push(id);
  if (id === 'cofre') e.fim = Date.now();
}

export function progresso(e) {
  return e.concluidas.length;
}

// ---- Etapas pontuadas ----

export function registrarRecepcao(e) {
  concluirEtapa(e, 'recepcao');
}

// Câmera ou fallback manual: os 100 pontos valem nos dois casos.
export function registrarDesafio1(e) {
  concluirEtapa(e, 'seguranca');
  return aplicar(e, 'desafio1', PONTOS.desafio1, 'seguranca');
}

export function registrarQuiz(e, id, indiceEscolhido, indiceCorreto) {
  if (!(id in QUIZ_POR_ETAPA)) throw new Error(`Etapa não é quiz: ${id}`);
  concluirEtapa(e, id);
  const correto = indiceEscolhido === indiceCorreto;
  e.respostasQuiz[QUIZ_POR_ETAPA[id]] = correto;
  if (correto) {
    e.acertosQuiz += 1;
    aplicar(e, 'quiz', PONTOS.quiz, id);
  }
  return { correto, delta: correto ? PONTOS.quiz : 0 };
}

// via: 'foto' (150) ou 'alternativo' (100)
export function registrarDesafioFoto(e, id, via) {
  if (id !== 'reunioes' && id !== 'atendimento') throw new Error(`Etapa não é desafio de foto: ${id}`);
  if (via !== 'foto' && via !== 'alternativo') throw new Error(`Caminho inválido: ${via}`);
  concluirEtapa(e, id);
  e.caminho[id] = via;
  const delta = via === 'foto' ? PONTOS.fotoDesafio : PONTOS.alternativo;
  return aplicar(e, via === 'foto' ? 'desafioFoto' : 'desafioAlternativo', delta, id);
}

// Bônus manual da equipe. Nunca é chamado automaticamente.
export function podeConcederBonusCriatividade(e) {
  return estaConcluida(e, 'reunioes') && !e.bonusCriatividade;
}

export function concederBonusCriatividade(e) {
  if (!podeConcederBonusCriatividade(e)) return 0;
  e.bonusCriatividade = true;
  return aplicar(e, 'bonusCriatividade', PONTOS.bonusCriatividade, 'reunioes');
}

// ---- Desarme ----

export function painelAtivo(e) {
  return estaDesbloqueada(e, 'painel') && !estaConcluida(e, 'painel');
}

export function pedirAjuda(e) {
  if (!painelAtivo(e)) throw new Error('Painel indisponível');
  if (e.ajudaUsada) return { aplicada: false, delta: 0 };
  e.ajudaUsada = true;
  return { aplicada: true, delta: aplicar(e, 'ajuda', PONTOS.ajuda, 'painel') };
}

export function tentativasRestantes(e) {
  return MAX_TENTATIVAS - e.tentativas;
}

export function cortarFio(e, fio) {
  if (!FIOS.includes(fio)) throw new Error(`Fio inválido: ${fio}`);
  if (!painelAtivo(e)) throw new Error('Painel indisponível');

  if (fio === FIO_CORRETO) {
    let delta = aplicar(e, 'desarme', PONTOS.desarme, 'painel');
    if (!e.ajudaUsada) delta += aplicar(e, 'bonusSemAjuda', PONTOS.bonusSemAjuda, 'painel');
    e.desarmado = true;
    e.desarmeEncerrado = true;
    concluirEtapa(e, 'painel');
    return { resultado: 'acerto', delta, encerrado: true };
  }

  e.tentativas += 1;
  const delta = aplicar(e, 'fioErrado', PONTOS.fioErrado, 'painel');
  const encerrado = e.tentativas >= MAX_TENTATIVAS;
  if (encerrado) {
    e.desarmeEncerrado = true;
    concluirEtapa(e, 'painel');
  }
  return { resultado: 'erro', delta, encerrado, restantes: tentativasRestantes(e) };
}

// ---- Pistas ----

export function pistasLiberadas(e, pistas) {
  return pistas.filter((p) => estaConcluida(e, p.disponivelApos));
}

// Fios escurecidos automaticamente (só pistas 1 e 2 descartam fios).
export function fiosDescartados(e, pistas) {
  const set = new Set();
  for (const p of pistasLiberadas(e, pistas)) (p.fiosDescartados || []).forEach((f) => set.add(f));
  return [...set];
}

// ---- Resumo final ----

export function desafiosConcluidos(e) {
  const lista = ['seguranca', 'reunioes', 'atendimento'].filter((id) => estaConcluida(e, id)).length;
  const total = 4;
  return { feitos: lista + (e.desarmado ? 1 : 0), total };
}

export function formatarTempo(ms) {
  const s = Math.max(0, Math.round(ms / 1000));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}

export function tempoTotalMs(e, agora = Date.now()) {
  return (e.fim ?? agora) - e.inicio;
}
