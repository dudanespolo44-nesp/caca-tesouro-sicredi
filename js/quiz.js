// Tela de quiz: uma pergunta por vez, 4 alternativas, feedback imediato.
import { h, limpar, focarTitulo, narrar, tocarSom } from './dom.js';
import { T, n } from './i18n-pt.js';

export function perguntaDoQuiz(quizzes, numero) {
  return quizzes.find((q) => q.quiz === numero);
}

export function montarQuiz(raiz, ctx, numero, quizzes) {
  const q = perguntaDoQuiz(quizzes, numero);
  limpar(raiz);
  if (!q) {
    raiz.append(h('p', { class: 'erro', role: 'alert' }, `Quiz ${numero} não encontrado em quizzes.json.`));
    raiz.append(h('button', { type: 'button', class: 'primario', onClick: () => ctx.sair() }, T.voltarMapa));
    return () => {};
  }

  const pendente = q.status === 'PENDENTE_VALIDACAO';
  const botoes = [];
  const feedback = h('div', { class: 'feedback', role: 'status' });
  const acoes = h('div', { class: 'acoes' });

  const aviso = pendente && ctx.modoDev
    ? h('p', { class: 'aviso-dev', role: 'note' }, `⚠ ${T.conteudoPendente}`)
    : null;

  const lista = h('div', { class: 'alternativas', role: 'group', 'aria-labelledby': 'quiz-pergunta' });
  q.alternativas.forEach((texto, i) => {
    const b = h('button', {
      type: 'button',
      class: 'alternativa',
      'aria-label': `Alternativa ${T.letras[i]}: ${texto}`,
      onClick: () => responder(i),
    }, h('span', { class: 'letra', 'aria-hidden': 'true' }, `${T.letras[i]})`), ' ', texto);
    botoes.push(b);
    lista.append(b);
  });

  raiz.append(h('div', { class: 'painel-etapa' },
    h('h2', {}, n(`etapas.${ctx.etapaId}`)),
    aviso,
    h('p', { class: 'nota' }, n('quiz.instrucao')),
    h('p', { id: 'quiz-pergunta', class: 'pergunta' }, q.pergunta),
    lista, feedback, acoes));
  focarTitulo(raiz);
  narrar(q.pergunta);

  let respondida = false;
  function responder(i) {
    if (respondida) return;
    respondida = true;
    const { correto, delta } = ctx.registrar(i, q.indiceCorreto);
    botoes.forEach((b, k) => {
      b.disabled = true;
      if (k === q.indiceCorreto) { b.classList.add('certa'); b.prepend('✔ '); }
      else if (k === i) { b.classList.add('errada'); b.prepend('✖ '); }
    });
    const texto = correto ? q.feedbackAcerto : q.feedbackErro;
    feedback.append(
      h('p', {}, texto),
      correto ? null : h('p', { class: 'nota' }, T.respostaCorreta(T.letras[q.indiceCorreto])),
      h('p', { class: 'pontos-ganhos' }, correto ? n('quiz.pontosAcerto') : n('quiz.erroSemPontos')),
      numero === 3 ? h('p', { class: 'destaque' }, T.acertosQuiz(ctx.acertosTotal())) : null);
    const cont = h('button', { type: 'button', class: 'primario', onClick: () => ctx.sair() }, T.continuar);
    acoes.append(cont);
    cont.focus();
    narrar(texto);
    tocarSom(correto ? 'ok' : 'erro');
  }

  return () => {};
}
