// Conversas com os NPCs: motor puro (testável) e caixa de diálogo em HTML.
import { h, limpar, narrar, tocarSom } from './dom.js';
import { T, fmt, n } from './i18n-pt.js';

// ---------- Motor (sem DOM) ----------

/**
 * passos: lista de { fala } | { pergunta: idQuiz } | { feedback: 'acerto'|'erro' }
 *         | { acao } | { pista } | { resumoQuiz: true }
 * ramos:  { acerto: [...], erro: [...] } inseridos depois da pergunta respondida.
 */
export function criarConversa(passos, ramos = {}) {
  let fila = [...passos];
  let i = 0;
  return {
    atual: () => fila[i] ?? null,
    terminou: () => i >= fila.length,
    // Esc só fecha quando não há pergunta esperando resposta.
    podeFechar() {
      const p = fila[i];
      return !(p && p.pergunta);
    },
    avancar() {
      const p = fila[i];
      if (p && p.pergunta) throw new Error('A pergunta precisa de resposta');
      i++;
      return fila[i] ?? null;
    },
    responder(correto) {
      const p = fila[i];
      if (!p || !p.pergunta) throw new Error('Não há pergunta para responder');
      const ramo = (correto ? ramos.acerto : ramos.erro) || [{ feedback: correto ? 'acerto' : 'erro' }];
      fila = [...fila.slice(0, i + 1), ...ramo, ...fila.slice(i + 1)];
      i++;
      return fila[i] ?? null;
    },
  };
}

// Se o passo usa conteúdo de quiz pendente, devolve o quiz (para mostrar o aviso em dev).
export function quizDoPasso(passo, quizAtual, quizzes) {
  if (!passo) return null;
  if (passo.pergunta) return quizzes.find((q) => q.id === passo.pergunta) || null;
  if (passo.feedback) return quizAtual;
  return null;
}

export function precisaAvisoPendente(passo, quizAtual, quizzes, modoDev) {
  const q = quizDoPasso(passo, quizAtual, quizzes);
  return !!(modoDev && q && q.status === 'PENDENTE_VALIDACAO');
}

// ---------- Caixa de diálogo (DOM) ----------

/**
 * opts: {
 *   nome, passos, ramos, vars, quizzes, modoDev,
 *   responder(idQuiz, indice) -> boolean (correto),
 *   pista(id) -> texto, resumo() -> texto, acao(nome),
 *   fim(motivo: 'fim'|'fechado'|'acao')
 * }
 */
export function abrirCaixaDialogo(raiz, opts) {
  const conversa = criarConversa(opts.passos, opts.ramos);
  let quizAtual = null;
  let fechada = false;

  const titulo = h('p', { class: 'dialogo-nome', id: 'dialogo-nome' }, opts.nome);
  const corpo = h('div', { class: 'dialogo-corpo', 'aria-live': 'polite' });
  const acoes = h('div', { class: 'dialogo-acoes' });
  const caixa = h('section', {
    class: 'caixa-dialogo', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'dialogo-nome',
  }, titulo, corpo, acoes);
  limpar(raiz);
  raiz.append(caixa);
  raiz.hidden = false;

  function aoTeclar(ev) {
    if (ev.key === 'Escape' && conversa.podeFechar()) {
      ev.preventDefault();
      fechar('fechado');
      return;
    }
    if (['ArrowDown', 'ArrowUp', 'ArrowLeft', 'ArrowRight'].includes(ev.key)) {
      const botoes = [...acoes.querySelectorAll('button')];
      const i = botoes.indexOf(document.activeElement);
      if (i < 0 || botoes.length < 2) return;
      ev.preventDefault();
      const prox = ev.key === 'ArrowDown' || ev.key === 'ArrowRight' ? i + 1 : i - 1;
      botoes[(prox + botoes.length) % botoes.length].focus();
    }
    ev.stopPropagation();
  }
  caixa.addEventListener('keydown', aoTeclar);

  function fechar(motivo) {
    if (fechada) return;
    fechada = true;
    caixa.removeEventListener('keydown', aoTeclar);
    limpar(raiz);
    raiz.hidden = true;
    opts.fim(motivo);
  }

  function botaoContinuar() {
    const b = h('button', { type: 'button', class: 'primario', onClick: () => { conversa.avancar(); desenhar(); } }, T.continuar);
    acoes.append(b);
    return b;
  }

  function aviso(passo) {
    return precisaAvisoPendente(passo, quizAtual, opts.quizzes, opts.modoDev)
      ? h('p', { class: 'aviso-dev', role: 'note' }, `⚠ ${T.conteudoPendente}`)
      : null;
  }

  function desenhar() {
    limpar(corpo);
    limpar(acoes);
    if (conversa.terminou()) { fechar('fim'); return; }
    const p = conversa.atual();
    let foco = null;
    let falado = '';

    if (p.fala) {
      falado = fmt(p.fala, opts.vars);
      corpo.append(h('p', {}, falado));
      foco = botaoContinuar();
    } else if (p.pergunta) {
      quizAtual = opts.quizzes.find((q) => q.id === p.pergunta);
      if (!quizAtual) throw new Error(`Quiz ${p.pergunta} não existe em quizzes.json`);
      falado = quizAtual.pergunta;
      corpo.append(aviso(p) || '', h('p', { class: 'pergunta' }, quizAtual.pergunta));
      const grupo = h('div', { class: 'opcoes', role: 'group', 'aria-label': 'Opções de resposta' });
      quizAtual.alternativas.forEach((texto, i) => {
        grupo.append(h('button', {
          type: 'button', class: 'opcao', 'aria-label': `Alternativa ${T.letras[i]}: ${texto}`,
          onClick: () => {
            const correto = opts.responder(quizAtual.id, i);
            tocarSom(correto ? 'ok' : 'erro');
            conversa.responder(correto);
            desenhar();
          },
        }, h('span', { class: 'letra', 'aria-hidden': 'true' }, `${T.letras[i]})`), ' ', texto));
      });
      acoes.append(grupo);
      foco = grupo.firstChild;
    } else if (p.feedback) {
      const acerto = p.feedback === 'acerto';
      const texto = acerto ? quizAtual.feedbackAcerto : quizAtual.feedbackErro;
      falado = texto;
      const certa = quizAtual.indiceCorreto;
      corpo.append(
        aviso(p) || '',
        h('p', {}, texto),
        acerto ? null : h('p', { class: 'nota' }, n('dialogo.respostaCorreta', {
          letra: T.letras[certa], texto: quizAtual.alternativas[certa],
        })),
        h('p', { class: 'pontos-ganhos' }, acerto ? n('dialogo.pontosAcerto') : n('dialogo.pontosErro')));
      foco = botaoContinuar();
    } else if (p.pista) {
      const texto = opts.pista(p.pista);
      falado = `${n('dialogo.pistaAnotada')} ${texto}`;
      corpo.append(h('p', { class: 'pista-entregue' }, h('span', { 'aria-hidden': 'true' }, '📓 '), n('dialogo.pistaAnotada'), ' ', h('em', {}, texto)));
      foco = botaoContinuar();
    } else if (p.resumoQuiz) {
      falado = opts.resumo();
      corpo.append(h('p', { class: 'destaque' }, falado));
      foco = botaoContinuar();
    } else if (p.acao) {
      const acao = p.acao;
      fechada = true;
      caixa.removeEventListener('keydown', aoTeclar);
      limpar(raiz);
      raiz.hidden = true;
      opts.acao(acao);
      opts.fim('acao');
      return;
    } else {
      conversa.avancar();
      desenhar();
      return;
    }
    if (conversa.podeFechar()) {
      acoes.append(h('button', { type: 'button', class: 'secundario', onClick: () => fechar('fechado') }, n('dialogo.fechar')));
    }
    narrar(falado);
    if (foco) foco.focus();
  }

  desenhar();
  return { fechar: () => fechar('fechado'), aberta: () => !fechada };
}
