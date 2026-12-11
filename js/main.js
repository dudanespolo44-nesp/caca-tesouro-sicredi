// Orquestração: telas, carga de dados, etapas, transições, configurações e tela final.
import { CONFIG } from './config.js';
import { h, limpar, focarTitulo, anunciar, ligarNarracao, narracaoDisponivel, narrar, tocarSom } from './dom.js';
import { T, definirNarrativa, n } from './i18n-pt.js';
import * as G from './game.js';
import { criarMapaView } from './map.js';
import { montarDesafio1, montarDesafioFoto } from './camera.js';
import { montarQuiz } from './quiz.js';
import { montarPainel } from './wires.js';
import { lerRanking, salvarNoRanking, rankingEmMemoria } from './storage.js';

const $ = (id) => document.getElementById(id);
const TELAS = ['tela-boas-vindas', 'tela-pergaminho', 'tela-mapa', 'tela-etapa', 'tela-transicao', 'tela-final'];

let dados = null; // { quizzes, pistas }
let estado = null;
let mapa = null;
let limparEtapa = null;
let etapaAtual = null;
let privacidadeAceita = false; // vale só durante a sessão, em memória
let semTempo = false;
let narracaoLigada = false;
let ultimoNome = '';

// ---------- Utilidades ----------

function mostrar(id) {
  for (const t of TELAS) $(t).hidden = t !== id;
  $('topo').hidden = id === 'tela-boas-vindas' || id === 'tela-pergaminho';
  window.scrollTo(0, 0);
}

function atualizarTopo() {
  if (!estado) return;
  $('topo-nome').textContent = T.caçador(estado.nome);
  $('topo-pontos').textContent = T.pontos(estado.pontos);
  $('topo-progresso').textContent = T.progresso(G.progresso(estado));
}

function statusSala(id) {
  if (G.estaConcluida(estado, id)) return 'concluida';
  return G.estaDesbloqueada(estado, id) ? 'liberada' : 'bloqueada';
}

function proximoObjetivo() {
  return G.ETAPAS.find((id) => !G.estaConcluida(estado, id));
}

function abrirDialogo(dlg, filhos) {
  limpar(dlg);
  dlg.append(...filhos.filter(Boolean));
  if (!dlg.open) dlg.showModal();
}

// ---------- Boas-vindas ----------

function telaBoasVindas(nomeInicial = '') {
  const tela = $('tela-boas-vindas');
  const campo = h('input', {
    id: 'campo-nome', type: 'text', maxlength: CONFIG.NOME_MAX, autocomplete: 'off',
    'aria-describedby': 'erro-nome', value: nomeInicial,
  });
  const erro = h('p', { id: 'erro-nome', class: 'erro', role: 'alert' });
  limpar(tela);
  tela.append(h('div', { class: 'painel-etapa boas-vindas' },
    h('h1', { id: 'titulo-boas-vindas' }, n('boasVindas.titulo')),
    h('p', {}, n('boasVindas.intro')),
    h('form', {
      novalidate: true,
      onSubmit: (ev) => {
        ev.preventDefault();
        const nome = campo.value.trim().replace(/\s+/g, ' ').slice(0, CONFIG.NOME_MAX);
        if (!nome) {
          erro.textContent = T.nomeVazio;
          campo.setAttribute('aria-invalid', 'true');
          campo.focus();
          return;
        }
        erro.textContent = '';
        iniciarJogo(nome);
      },
    },
    h('div', { class: 'campo' }, h('label', { for: 'campo-nome' }, T.nomeRotulo), campo, erro),
    h('button', { type: 'submit', class: 'primario' }, T.avancar))));
  mostrar('tela-boas-vindas');
  focarTitulo(tela);
}

function iniciarJogo(nome) {
  ultimoNome = nome;
  estado = G.criarEstado(nome);
  privacidadeAceita = false;
  atualizarTopo();
  telaPergaminho();
}

// ---------- Pergaminho ----------

function telaPergaminho() {
  const tela = $('tela-pergaminho');
  let feito = false;
  let timer = null;
  const fim = () => {
    if (feito) return;
    feito = true;
    clearTimeout(timer);
    document.removeEventListener('keydown', aoTeclar);
    telaMapa();
  };
  const aoTeclar = (ev) => {
    if (['Enter', ' ', 'Escape'].includes(ev.key)) { ev.preventDefault(); fim(); }
  };
  limpar(tela);
  tela.append(h('div', { class: 'pergaminho-cena' },
    h('h1', { id: 'titulo-pergaminho' }, n('pergaminho.titulo')),
    h('div', { class: 'pergaminho', style: `--dur:${CONFIG.DURACAO_PERGAMINHO_MS}ms`, 'aria-hidden': 'true' },
      h('div', { class: 'pergaminho-folha' }, '🗺️ ✖')),
    h('p', { class: 'nota' }, n('pergaminho.dica')),
    h('button', { type: 'button', class: 'secundario', onClick: fim }, T.pularPergaminho)));
  mostrar('tela-pergaminho');
  focarTitulo(tela);
  document.addEventListener('keydown', aoTeclar);
  timer = setTimeout(fim, CONFIG.DURACAO_PERGAMINHO_MS);
}

// ---------- Mapa ----------

function telaMapa() {
  const tela = $('tela-mapa');
  limpar(tela);
  const objetivo = h('p', { class: 'objetivo' });
  const aviso = h('p', { class: 'mapa-aviso', role: 'status' });
  const corpo = h('div', {});
  tela.append(h('h1', { id: 'titulo-mapa' }, n('mapa.titulo')), objetivo, aviso, corpo);

  if (mapa) mapa.destruir();
  mapa = criarMapaView(corpo, {
    ordem: G.ETAPAS,
    nomeSala: (id) => n(`salas.${id}`),
    status: statusSala,
    ativo: () => !$('tela-mapa').hidden,
    aviso: (t) => { aviso.textContent = t; },
    aoEntrar: (id, st) => {
      if (st === 'concluida') { aviso.textContent = T.salaConcluida(n(`salas.${id}`)); return; }
      aviso.textContent = T.salaEntrando(n(`salas.${id}`));
      iniciarEtapa(id);
    },
  });
  tela._objetivo = objetivo;
  tela._aviso = aviso;
  atualizarMapa();
  mostrar('tela-mapa');
  focarTitulo(tela);
}

function atualizarMapa() {
  const tela = $('tela-mapa');
  const prox = proximoObjetivo();
  if (tela._objetivo) {
    tela._objetivo.textContent = prox ? `Próximo objetivo: ${n(`salas.${prox}`)}, ${n(`etapas.${prox}`)}` : '';
  }
  if (mapa) mapa.atualizar();
  atualizarTopo();
}

// ---------- Etapas ----------

function encerrarEtapa() {
  if (limparEtapa) { limparEtapa(); limparEtapa = null; }
}

function contextoBase(id) {
  return {
    nome: estado.nome,
    etapaId: id,
    modoDev: CONFIG.MODO_DESENVOLVIMENTO,
    avisoPrivacidade,
    acertosTotal: () => estado.acertosQuiz,
    sair: () => { encerrarEtapa(); concluirTransicao(id); },
  };
}

function iniciarEtapa(id) {
  if (!G.estaDesbloqueada(estado, id) || G.estaConcluida(estado, id)) return;
  encerrarEtapa();
  etapaAtual = id;

  if (id === 'recepcao') {
    G.registrarRecepcao(estado);
    atualizarTopo();
    concluirTransicao(id);
    return;
  }
  if (id === 'cofre') { telaFinal(); return; }

  const raiz = $('tela-etapa');
  limpar(raiz);
  mostrar('tela-etapa');
  const base = contextoBase(id);

  if (id === 'seguranca') {
    limparEtapa = montarDesafio1(raiz, {
      ...base,
      registrar: () => { const delta = G.registrarDesafio1(estado); atualizarTopo(); return { delta }; },
    });
  } else if (G.QUIZ_POR_ETAPA[id]) {
    limparEtapa = montarQuiz(raiz, {
      ...base,
      registrar: (i, correta) => { const r = G.registrarQuiz(estado, id, i, correta); atualizarTopo(); return r; },
    }, G.QUIZ_POR_ETAPA[id], dados.quizzes);
  } else if (id === 'reunioes' || id === 'atendimento') {
    limparEtapa = montarDesafioFoto(raiz, {
      ...base,
      registrar: (via) => { const delta = G.registrarDesafioFoto(estado, id, via); atualizarTopo(); return { delta }; },
    }, id);
  } else if (id === 'painel') {
    limparEtapa = montarPainel(raiz, {
      ...base,
      semTempo: () => semTempo,
      pistasLiberadas: () => G.pistasLiberadas(estado, dados.pistas),
      fiosDescartados: () => G.fiosDescartados(estado, dados.pistas),
      ajudaUsada: () => estado.ajudaUsada,
      tentativasRestantes: () => G.tentativasRestantes(estado),
      pedirAjuda: () => { const r = G.pedirAjuda(estado); atualizarTopo(); return r; },
      cortar: (fio) => { const r = G.cortarFio(estado, fio); atualizarTopo(); return r; },
    });
  }
}

// ---------- Transição narrativa ----------

function concluirTransicao(id) {
  if (!G.estaConcluida(estado, id)) { voltarAoMapa(id); return; }
  const tela = $('tela-transicao');
  limpar(tela);
  const texto = n(`transicao.${id}.texto`, { nome: estado.nome });
  tela.append(h('div', { class: 'painel-etapa transicao' },
    h('h1', { id: 'titulo-transicao' }, n(`transicao.${id}.titulo`)),
    h('p', { class: 'narrativa' }, texto),
    h('button', { type: 'button', class: 'primario', onClick: () => voltarAoMapa(id) }, T.voltarMapa)));
  mostrar('tela-transicao');
  focarTitulo(tela);
  narrar(texto);
  atualizarTopo();
}

function voltarAoMapa(id) {
  etapaAtual = null;
  mostrar('tela-mapa');
  if (mapa) mapa.posicionarAbaixo(id);
  atualizarMapa();
  focarTitulo($('tela-mapa'));
}

// ---------- Tela final ----------

function telaFinal() {
  G.concluirEtapa(estado, 'cofre');
  atualizarTopo();
  const lista = salvarNoRanking(estado.nome, estado.pontos);
  const des = G.desafiosConcluidos(estado);
  const tela = $('tela-final');
  limpar(tela);
  const moedas = Array.from({ length: 20 }, (_, i) =>
    h('span', { class: 'moeda', 'aria-hidden': 'true', style: `--i:${i};--esq:${(i * 37) % 100}%` }, '🪙'));
  tela.append(h('div', { class: 'painel-etapa final' },
    h('div', { class: 'cofre-cena', 'aria-hidden': 'true' },
      h('div', { class: 'brilho' }),
      h('div', { class: 'cofre' }, h('span', { class: 'cofre-porta' }, '🔓'), h('span', { class: 'cofre-tesouro' }, '👑')),
      h('div', { class: 'chuva-moedas' }, moedas)),
    h('h1', { id: 'titulo-final' }, n('final.titulo')),
    h('p', { class: 'narrativa' }, n('final.parabens', { nome: estado.nome })),
    h('dl', { class: 'resumo' },
      h('dt', {}, 'Pontuação total'), h('dd', {}, String(estado.pontos)),
      h('dt', {}, 'Desafios concluídos'), h('dd', {}, `${des.feitos}/${des.total}`),
      h('dt', {}, 'Tempo total da missão'), h('dd', {}, G.formatarTempo(G.tempoTotalMs(estado))),
      h('dt', {}, 'Perguntas certas'), h('dd', {}, `${estado.acertosQuiz}/3`)),
    h('p', { class: 'nota' }, n('final.salvoRanking')),
    h('div', { class: 'acoes' },
      h('button', { type: 'button', class: 'primario', onClick: jogarNovamente }, T.jogarNovamente),
      h('button', { type: 'button', class: 'secundario', onClick: abrirRanking }, T.verRanking))));
  mostrar('tela-final');
  focarTitulo(tela);
  narrar(`${n('final.titulo')} ${n('final.parabens', { nome: estado.nome })} ${T.pontuacaoTotal(estado.pontos)}`);
  tocarSom('ok');
  void lista;
}

function jogarNovamente() {
  encerrarEtapa();
  if (mapa) { mapa.destruir(); mapa = null; }
  estado = null;
  $('topo').hidden = true;
  telaBoasVindas(ultimoNome);
}

// ---------- Diálogos ----------

function avisoPrivacidade() {
  if (privacidadeAceita) return Promise.resolve(true);
  return new Promise((resolve) => {
    const dlg = $('dlg-privacidade');
    const bloquear = (ev) => ev.preventDefault(); // só o botão fecha este aviso
    dlg.addEventListener('cancel', bloquear);
    abrirDialogo(dlg, [
      h('h2', { id: 'dlg-priv-titulo' }, n('privacidade.titulo')),
      h('p', {}, n('privacidade.texto')),
      h('button', {
        type: 'button', class: 'primario', autofocus: true,
        onClick: () => {
          privacidadeAceita = true;
          dlg.removeEventListener('cancel', bloquear);
          dlg.close();
          resolve(true);
        },
      }, n('privacidade.aceitar')),
    ]);
  });
}

function abrirConfig() {
  const dlg = $('dlg-config');
  const chk = h('input', { type: 'checkbox', id: 'chk-sem-tempo', checked: semTempo, onChange: (ev) => { semTempo = ev.target.checked; } });
  abrirDialogo(dlg, [
    h('h2', { id: 'dlg-config-titulo' }, n('config.titulo')),
    h('div', { class: 'checklist' },
      h('label', { for: 'chk-sem-tempo' }, chk, ' ', T.semTempo), h('small', {}, T.semTempoDesc)),
    h('div', { class: 'acoes' },
      estado ? h('button', { type: 'button', class: 'secundario', onClick: () => { dlg.close(); abrirEquipe(); } }, T.areaEquipe) : null,
      h('button', { type: 'button', class: 'primario', onClick: () => dlg.close() }, T.fechar)),
  ]);
}

function abrirEquipe() {
  const dlg = $('dlg-equipe');
  const pin = h('input', { id: 'campo-pin', type: 'password', autocomplete: 'off', inputmode: 'numeric' });
  const msg = h('p', { role: 'status', class: 'mensagem' });
  abrirDialogo(dlg, [
    h('h2', { id: 'dlg-equipe-titulo' }, n('equipe.titulo')),
    h('p', {}, n('equipe.intro')),
    h('div', { class: 'campo' }, h('label', { for: 'campo-pin' }, T.pinRotulo), pin),
    msg,
    h('div', { class: 'acoes' },
      h('button', {
        type: 'button', class: 'primario',
        onClick: () => {
          if (pin.value !== CONFIG.PIN_EQUIPE) { msg.textContent = T.pinErrado; return; }
          if (!estado || !G.podeConcederBonusCriatividade(estado)) { msg.textContent = T.bonusIndisponivel; return; }
          G.concederBonusCriatividade(estado);
          atualizarTopo();
          msg.textContent = T.bonusConcedido;
        },
      }, T.darBonus),
      h('button', { type: 'button', class: 'secundario', onClick: () => dlg.close() }, T.fechar)),
  ]);
}

function abrirRanking() {
  const dlg = $('dlg-ranking');
  const itens = lerRanking();
  abrirDialogo(dlg, [
    h('h2', { id: 'dlg-rank-titulo' }, 'Ranking (top 10)'),
    itens.length
      ? h('ol', { class: 'ranking' }, itens.map((r) => h('li', {}, `${r.nome}: ${r.pontos} pontos`)))
      : h('p', {}, T.rankingVazio),
    rankingEmMemoria() ? h('p', { class: 'nota' }, T.rankingMemoria) : null,
    h('button', { type: 'button', class: 'primario', onClick: () => dlg.close() }, T.fechar),
  ]);
}

// ---------- Inicialização ----------

async function carregar() {
  const [narrativa, quizzes, pistas] = await Promise.all(
    ['narrative', 'quizzes', 'clues'].map((nome) =>
      fetch(`data/${nome}.json`, { cache: 'no-cache' }).then((r) => {
        if (!r.ok) throw new Error(`${nome}: ${r.status}`);
        return r.json();
      })));
  definirNarrativa(narrativa);
  dados = { quizzes, pistas };
}

function ligarTopo() {
  $('btn-config').addEventListener('click', abrirConfig);
  const btn = $('btn-narracao');
  btn.addEventListener('click', () => {
    if (!narracaoDisponivel()) { anunciar('Seu navegador não oferece narração em áudio.'); return; }
    narracaoLigada = !narracaoLigada;
    ligarNarracao(narracaoLigada);
    btn.setAttribute('aria-pressed', String(narracaoLigada));
    btn.setAttribute('aria-label', narracaoLigada ? 'Desativar narração em áudio' : 'Ativar narração em áudio');
    btn.textContent = narracaoLigada ? T.narracaoOn : T.narracaoOff;
  });
}

async function iniciar() {
  ligarTopo();
  try {
    await carregar();
  } catch (e) {
    const tela = $('tela-boas-vindas');
    limpar(tela);
    tela.append(h('h1', { id: 'titulo-boas-vindas' }, 'Caça ao Tesouro Sicredi'), h('p', { class: 'erro', role: 'alert' }, T.erroCarga));
    return;
  }
  telaBoasVindas();
}

iniciar();
