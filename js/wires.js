// Painel de desarme: fios, pistas, ajuda, cronômetro e explosão cartunesca.
import { h, limpar, focarTitulo, anunciar, narrar, tocarSom } from './dom.js';
import { T, n } from './i18n-pt.js';
import { CONFIG } from './config.js';

const FIOS = ['vermelho', 'azul', 'amarelo', 'verde'];

// Passo puro do cronômetro (testável): ao zerar, reinicia sem penalidade.
export function avancarCronometro(restante, duracao) {
  const prox = restante - 1;
  if (prox <= 0) return { restante: duracao, esgotou: true };
  return { restante: prox, esgotou: false };
}

export function criarCronometro({ duracao, semTempo, aoTick, aoEsgotar }) {
  let restante = duracao;
  let id = null;
  const parar = () => { if (id) { clearInterval(id); id = null; } };
  const iniciar = () => {
    parar();
    restante = duracao;
    aoTick(restante, semTempo());
    id = setInterval(() => {
      if (semTempo()) { aoTick(restante, true); return; }
      const r = avancarCronometro(restante, duracao);
      restante = r.restante;
      aoTick(restante, false);
      if (r.esgotou) aoEsgotar();
    }, 1000);
  };
  return { iniciar, parar };
}

export function montarPainel(raiz, ctx) {
  let ativo = true;
  let selecionado = null;
  let cron = null;
  let pistasVisiveis = false;

  function pararCron() { if (cron) { cron.parar(); cron = null; } }

  // ---- Aviso de conteúdo antes do painel ----
  function telaAviso() {
    limpar(raiz);
    raiz.append(h('div', { class: 'painel-etapa' },
      h('h2', {}, n('painel.avisoTitulo')),
      h('p', { role: 'note' }, '⚠ ', n('painel.avisoTexto')),
      h('button', { type: 'button', class: 'primario', onClick: telaPainel }, T.entendi)));
    focarTitulo(raiz);
    narrar(n('painel.avisoTexto'));
  }

  // ---- Painel ----
  function telaPainel() {
    if (!ativo) return;
    selecionado = null;
    pistasVisiveis = false;
    const descartados = ctx.fiosDescartados();

    const timerEl = h('p', { class: 'cronometro', role: 'timer', 'aria-live': 'off' });
    const msg = h('p', { class: 'mensagem', role: 'status' });

    const botoesFio = new Map();
    const fios = h('div', { class: 'fios', role: 'group', 'aria-label': 'Fios do painel' });
    for (const f of FIOS) {
      const desc = descartados.includes(f);
      const info = n(`fios.${f}`);
      const b = h('button', {
        type: 'button', class: `fio fio-${f}${desc ? ' descartado' : ''}`,
        'aria-pressed': 'false',
        'aria-label': `Fio ${info.nome.toLowerCase()}: ${info.etiqueta}${desc ? `, ${T.descartado}` : ''}`,
        onClick: () => escolher(f),
      },
      h('span', { class: 'fio-cabo', 'aria-hidden': 'true' }),
      h('span', { class: 'fio-texto' },
        h('strong', {}, info.nome),
        h('span', {}, info.etiqueta),
        desc ? h('em', {}, T.descartado) : null));
      botoesFio.set(f, b);
      fios.append(b);
    }

    const painelPistas = h('div', { class: 'pistas', id: 'painel-pistas', hidden: true });
    const btnPistas = h('button', {
      type: 'button', class: 'secundario', 'aria-expanded': 'false', 'aria-controls': 'painel-pistas', onClick: alternarPistas,
    }, T.verPistas);
    const btnAjuda = h('button', { type: 'button', class: 'secundario', onClick: ajuda }, T.pedirAjuda);
    const btnCortar = h('button', { type: 'button', class: 'perigo', onClick: cortar }, T.cortarFio);
    if (ctx.ajudaUsada()) btnAjuda.disabled = true;

    limpar(raiz);
    raiz.append(h('div', { class: 'painel-etapa painel-desarme' },
      h('h2', {}, n('painel.titulo')),
      timerEl,
      h('p', {}, n('painel.instrucao')),
      h('p', { class: 'tentativas' }, T.tentativasRestantes(ctx.tentativasRestantes())),
      fios,
      h('div', { class: 'acoes' }, btnPistas, btnAjuda, btnCortar),
      painelPistas, msg));
    focarTitulo(raiz);

    function desenharPistas() {
      limpar(painelPistas);
      painelPistas.append(h('h3', {}, n('painel.pistasTitulo')));
      const lib = ctx.pistasDoCaderno(); // o painel usa só o caderno do caçador
      if (!lib.length) painelPistas.append(h('p', {}, T.pistaNaoDisponivel));
      const lista = h('ul', {});
      for (const p of lib) {
        const completo = !p.textoParcial || ctx.ajudaUsada();
        lista.append(h('li', {}, completo ? p.texto : p.textoParcial,
          completo ? null : h('small', { class: 'nota' }, ` ${n('painel.pistaParcialDica')}`)));
      }
      painelPistas.append(lista);
    }

    function alternarPistas() {
      pistasVisiveis = !pistasVisiveis;
      painelPistas.hidden = !pistasVisiveis;
      btnPistas.setAttribute('aria-expanded', String(pistasVisiveis));
      btnPistas.textContent = pistasVisiveis ? T.ocultarPistas : T.verPistas;
      if (pistasVisiveis) desenharPistas();
    }

    function ajuda() {
      const r = ctx.pedirAjuda();
      if (!r.aplicada) { msg.textContent = T.ajudaJaUsada; return; }
      btnAjuda.disabled = true;
      pistasVisiveis = true;
      painelPistas.hidden = false;
      btnPistas.setAttribute('aria-expanded', 'true');
      btnPistas.textContent = T.ocultarPistas;
      desenharPistas();
      msg.textContent = `${T.ajudaUsada} ${T.ganhou(r.delta)}`;
    }

    function escolher(f) {
      selecionado = f;
      for (const [k, b] of botoesFio) b.setAttribute('aria-pressed', String(k === f));
      msg.textContent = T.fioSelecionado(n(`fios.${f}.nome`).toLowerCase());
    }

    function cortar() {
      if (!selecionado) { msg.textContent = T.escolhaFio; return; }
      pararCron();
      const r = ctx.cortar(selecionado);
      if (r.resultado === 'acerto') telaAcerto(r.delta);
      else telaExplosao(r);
    }

    // Cronômetro
    cron = criarCronometro({
      duracao: CONFIG.CRONOMETRO_SEGUNDOS,
      semTempo: () => ctx.semTempo(),
      aoTick: (s, sem) => {
        timerEl.textContent = sem ? T.semTempoAtivo : T.tempo(s);
        if (!sem && (s === 30 || s === 10)) anunciar(T.tempo(s));
      },
      aoEsgotar: () => { msg.textContent = T.tempoEsgotado; anunciar(T.tempoEsgotado); },
    });
    cron.iniciar();
  }

  function telaAcerto(delta) {
    const texto = n('painel.acerto');
    limpar(raiz);
    raiz.append(h('div', { class: 'painel-etapa sucesso' },
      h('h2', {}, n('painel.titulo')),
      h('p', { role: 'status' }, '✅ ', texto),
      h('p', { class: 'pontos-ganhos' }, T.ganhou(delta)),
      h('button', { type: 'button', class: 'primario', onClick: () => ctx.sair() }, T.continuar)));
    focarTitulo(raiz);
    narrar(texto);
    tocarSom('ok');
  }

  function telaExplosao(r) {
    const final = r.encerrado;
    const texto = n(final ? 'painel.erroFinal' : 'painel.erro');
    limpar(raiz);
    raiz.append(h('div', { class: 'painel-etapa erro-painel' },
      h('h2', {}, n('painel.titulo')),
      h('div', { class: 'explosao', role: 'img', 'aria-label': n('painel.explosaoAlt') },
        h('span', { class: 'explosao-nuvem', 'aria-hidden': 'true' }, '💥'),
        h('span', { class: 'explosao-texto', 'aria-hidden': 'true' }, 'BOOM!')),
      h('p', { role: 'status' }, texto),
      h('p', { class: 'pontos-ganhos' }, T.ganhou(r.delta)),
      final ? null : h('p', {}, T.tentativasRestantes(r.restantes)),
      h('button', {
        type: 'button', class: 'primario',
        onClick: () => (final ? ctx.sair() : telaPainel()),
      }, final ? T.irCofre : T.tentarDeNovo)));
    focarTitulo(raiz);
    narrar(texto);
    tocarSom('erro');
  }

  telaAviso();
  return () => { ativo = false; pararCron(); };
}
