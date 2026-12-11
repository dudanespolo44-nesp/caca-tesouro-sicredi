// Orquestração: telas, carga de dados, conversas, etapas, transições, configurações e tela final.
import { CONFIG } from './config.js';
import { h, limpar, focarTitulo, anunciar, ligarNarracao, narracaoDisponivel, narrar, tocarSom } from './dom.js';
import { T, definirNarrativa, n } from './i18n-pt.js';
import * as G from './game.js';
import { carregarMapa } from './map.js';
import { carregarAssets } from './assets.js';
import { criarMundo } from './mundo.js';
import { abrirCaixaDialogo } from './dialogo.js';
import { abrirCaderno, textoDaPista } from './caderno.js';
import { montarDesafio1, montarDesafioFoto } from './camera.js';
import { montarPainel } from './wires.js';
import { lerRanking, salvarNoRanking, rankingEmMemoria } from './storage.js';
import { spritePixel } from './pixel.js';

const $ = (id) => document.getElementById(id);
const TELAS = ['tela-boas-vindas', 'tela-pergaminho', 'tela-mapa', 'tela-etapa', 'tela-transicao', 'tela-final'];

let dados = null; // { quizzes, pistas, dialogos, mapa, bib }
let estado = null;
let mundo = null;
let limparEtapa = null;
let conversaAberta = false;
let privacidadeAceita = false; // vale só durante a sessão, em memória
let semTempo = false;
let narracaoLigada = false;
let ultimoNome = '';
let pistasVistas = 0;
let avisoMapa = null;
let objetivoMapa = null;
let timerToast = null;

// ---------- Utilidades ----------

function mostrar(id) {
  for (const t of TELAS) $(t).hidden = t !== id;
  $('topo').hidden = id === 'tela-boas-vindas' || id === 'tela-pergaminho';
  if (id !== 'tela-mapa' && mundo) mundo.parar();
  window.scrollTo(0, 0);
}

function toast(texto) {
  const el = $('toast');
  el.textContent = texto;
  el.hidden = false;
  clearTimeout(timerToast);
  timerToast = setTimeout(() => { el.hidden = true; }, 3500);
}

function atualizarTopo() {
  if (!estado) return;
  $('topo-nome').textContent = T.caçador(estado.nome);
  $('topo-pontos').textContent = T.pontos(estado.pontos);
  $('topo-progresso').textContent = T.progresso(G.progresso(estado));
  const q = estado.caderno.length;
  const btn = $('btn-caderno');
  btn.textContent = T.caderno(q);
  btn.setAttribute('aria-label', T.cadernoRotulo(q));
  if (q > pistasVistas) {
    pistasVistas = q;
    btn.classList.add('novidade');
    toast(n('caderno.novaPista'));
  }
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

function avisarNoMapa(texto) {
  if (avisoMapa) avisoMapa.textContent = texto;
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
    h('p', { class: 'subtitulo-jogo' }, 'Caça ao Tesouro Sicredi'),
    spritePixel('bau', 6),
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
  estado = G.criarEstado(nome, { pistas: dados.pistas });
  privacidadeAceita = false;
  pistasVistas = 0;
  $('btn-caderno').classList.remove('novidade');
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
      spritePixel('mapa', 10)),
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
  objetivoMapa = h('p', { class: 'objetivo' });
  avisoMapa = h('p', { class: 'mapa-aviso', role: 'status', 'aria-live': 'polite' });
  const corpo = h('div', { class: 'mapa-corpo' });
  tela.append(
    h('div', { class: 'mapa-cabecalho' }, h('h1', { id: 'titulo-mapa', class: 'titulo-mapa' }, n('mapa.titulo')), objetivoMapa),
    avisoMapa, corpo);

  if (mundo) mundo.destruir();
  mundo = criarMundo(corpo, {
    mapa: dados.mapa,
    bib: dados.bib,
    liberada: (sala) => G.estaDesbloqueada(estado, sala),
    status: statusSala,
    indicador: (id) => G.indicadorNpc(estado, id),
    nomeSala: (id) => n(`salas.${id}`),
    nomeNpc: (id) => n(`npcs.${id}`),
    ativo: () => !$('tela-mapa').hidden && !conversaAberta && !document.querySelector('dialog[open]'),
    aviso: avisarNoMapa,
    aoFalar: (id) => abrirConversa(id),
    aoEntrarSala: (sala) => {
      if (sala === 'cofre' && G.estaDesbloqueada(estado, 'cofre') && !G.estaConcluida(estado, 'cofre')) {
        telaFinal();
        return;
      }
      avisarNoMapa(sala ? n('mapa.voceEsta', { sala: n(`salas.${sala}`) }) : n('mapa.corredor'));
    },
  });
  mostrar('tela-mapa');
  mundo.iniciar();
  atualizarMapa();
  focarTitulo(tela);
}

function atualizarMapa() {
  const prox = proximoObjetivo();
  if (objetivoMapa) {
    objetivoMapa.textContent = prox ? n('mapa.objetivo', { sala: n(`salas.${prox}`), etapa: n(`etapas.${prox}`) }) : '';
  }
  if (mundo) mundo.atualizarLista();
  atualizarTopo();
}

function voltarAoMapa() {
  mostrar('tela-mapa');
  mundo.iniciar();
  atualizarMapa();
  mundo.focar();
}

// ---------- Conversas ----------

function abrirConversa(npcId, forcado = null) {
  if (conversaAberta) return;
  const etapa = G.ETAPA_POR_NPC[npcId];
  const tipo = forcado || G.roteiroPara(estado, npcId);
  const bloco = dados.dialogos[npcId];
  const roteiro = bloco[etapa] || {};
  const passos = (tipo === 'bloqueado' ? bloco.bloqueado : roteiro[tipo]) || roteiro.concluido || [];
  if (!passos.length) { if (forcado === 'encerramento') concluirTransicao(etapa); return; }
  const encerramento = roteiro.encerramento || [];
  const ramos = tipo === 'abertura' && G.QUIZ_POR_ETAPA[etapa]
    ? { acerto: [...(roteiro.acerto || []), ...encerramento], erro: [...(roteiro.erro || []), ...encerramento] }
    : {};
  let concluiuAqui = false;
  let abriuEtapa = false;
  conversaAberta = true;

  abrirCaixaDialogo(mundo.raizDialogo, {
    nome: bloco.nome,
    passos,
    ramos,
    vars: { nome: estado.nome },
    quizzes: dados.quizzes,
    modoDev: CONFIG.MODO_DESENVOLVIMENTO,
    responder: (idQuiz, indice) => {
      const q = dados.quizzes.find((x) => x.id === idQuiz);
      const r = G.registrarQuiz(estado, etapa, indice, q.indiceCorreto);
      concluiuAqui = true;
      atualizarMapa();
      return r.correto;
    },
    pista: (id) => {
      const p = estado.pistasDef.find((x) => x.id === id);
      G.limparFalaPendente(estado, npcId);
      atualizarMapa();
      return textoDaPista(estado, p);
    },
    resumo: () => T.acertosQuiz(estado.acertosQuiz),
    acao: (nome) => {
      if (nome === 'recepcao') {
        G.registrarRecepcao(estado);
        concluiuAqui = true;
        atualizarMapa();
        return;
      }
      abriuEtapa = true;
      iniciarEtapa(etapa);
    },
    fim: () => {
      conversaAberta = false;
      if (abriuEtapa) return;
      if (concluiuAqui || forcado === 'encerramento') { concluirTransicao(etapa); return; }
      atualizarMapa();
      mundo.focar();
    },
  });
}

// ---------- Etapas com tela própria (câmera e painel) ----------

function encerrarEtapa() {
  if (limparEtapa) { limparEtapa(); limparEtapa = null; }
}

function aoSairDaEtapa(etapa) {
  encerrarEtapa();
  mostrar('tela-mapa');
  mundo.iniciar();
  atualizarMapa();
  abrirConversa(G.NPC_POR_ETAPA[etapa], 'encerramento');
}

function iniciarEtapa(id) {
  if (!G.estaDesbloqueada(estado, id) || G.estaConcluida(estado, id)) return;
  encerrarEtapa();
  const raiz = $('tela-etapa');
  limpar(raiz);
  mostrar('tela-etapa');
  const base = { nome: estado.nome, etapaId: id, avisoPrivacidade, sair: () => aoSairDaEtapa(id) };

  if (id === 'seguranca') {
    limparEtapa = montarDesafio1(raiz, {
      ...base,
      registrar: () => { const delta = G.registrarDesafio1(estado); atualizarTopo(); return { delta }; },
    });
  } else if (id === 'reunioes' || id === 'atendimento') {
    limparEtapa = montarDesafioFoto(raiz, {
      ...base,
      registrar: (via) => { const delta = G.registrarDesafioFoto(estado, id, via); atualizarTopo(); return { delta }; },
    }, id);
  } else if (id === 'painel') {
    limparEtapa = montarPainel(raiz, {
      ...base,
      semTempo: () => semTempo,
      pistasDoCaderno: () => G.pistasDoCaderno(estado),
      fiosDescartados: () => G.fiosDescartados(estado),
      ajudaUsada: () => estado.ajudaUsada,
      tentativasRestantes: () => G.tentativasRestantes(estado),
      pedirAjuda: () => { const r = G.pedirAjuda(estado); atualizarTopo(); return r; },
      cortar: (fio) => { const r = G.cortarFio(estado, fio); atualizarTopo(); return r; },
    });
  }
}

// ---------- Transição narrativa ----------

function concluirTransicao(id) {
  const tela = $('tela-transicao');
  limpar(tela);
  const texto = n(`transicao.${id}.texto`, { nome: estado.nome });
  tela.append(h('div', { class: 'painel-etapa transicao' },
    h('h1', { id: 'titulo-transicao' }, n(`transicao.${id}.titulo`)),
    h('p', { class: 'narrativa' }, texto),
    h('button', { type: 'button', class: 'primario', onClick: voltarAoMapa }, T.voltarMapa)));
  mostrar('tela-transicao');
  focarTitulo(tela);
  narrar(texto);
  atualizarTopo();
}

// ---------- Tela final ----------

function telaFinal() {
  G.concluirEtapa(estado, 'cofre');
  if (mundo) mundo.parar();
  atualizarTopo();
  salvarNoRanking(estado.nome, estado.pontos);
  const des = G.desafiosConcluidos(estado);
  const tela = $('tela-final');
  limpar(tela);
  const moedas = Array.from({ length: 16 }, (_, i) => {
    const m = spritePixel('moeda', 4, 'moeda');
    m.style.setProperty('--i', i);
    m.style.setProperty('--esq', `${(i * 37) % 92}%`);
    return m;
  });
  tela.append(h('div', { class: 'painel-etapa final' },
    h('div', { class: 'cofre-cena', 'aria-hidden': 'true' },
      h('div', { class: 'brilho' }),
      h('div', { class: 'cofre' }, spritePixel('bauAberto', 7)),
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
}

function jogarNovamente() {
  encerrarEtapa();
  if (mundo) { mundo.destruir(); mundo = null; }
  estado = null;
  conversaAberta = false;
  $('topo').hidden = true;
  telaBoasVindas(ultimoNome);
}

// ---------- Diálogos modais ----------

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
  const nomes = ['narrative', 'quizzes', 'clues', 'map', 'dialogos'];
  const [narrativa, quizzes, pistas, mapaJson, dialogos] = await Promise.all(nomes.map((nome) =>
    fetch(`data/${nome}.json`, { cache: 'no-cache' }).then((r) => {
      if (!r.ok) throw new Error(`${nome}: ${r.status}`);
      return r.json();
    })));
  definirNarrativa(narrativa);
  const mapa = carregarMapa(mapaJson, G.ETAPAS, Object.values(G.NPC_POR_ETAPA));
  const bib = await carregarAssets('assets/');
  dados = { quizzes, pistas, dialogos, mapa, bib };
}

function ligarTopo() {
  $('btn-config').addEventListener('click', abrirConfig);
  $('btn-caderno').addEventListener('click', () => {
    if (!estado) return;
    $('btn-caderno').classList.remove('novidade');
    abrirCaderno($('dlg-caderno'), estado);
  });
  const btn = $('btn-narracao');
  btn.addEventListener('click', () => {
    if (!narracaoDisponivel()) { anunciar('Seu navegador não oferece narração em áudio.'); return; }
    narracaoLigada = !narracaoLigada;
    ligarNarracao(narracaoLigada);
    btn.setAttribute('aria-pressed', String(narracaoLigada));
    btn.setAttribute('aria-label', narracaoLigada ? 'Desativar narração em áudio' : 'Ativar narração em áudio');
    btn.textContent = narracaoLigada ? T.narracaoOn : T.narracaoOff;
  });
  // ao fechar um modal, devolve o foco ao mapa
  for (const id of ['dlg-config', 'dlg-equipe', 'dlg-ranking', 'dlg-caderno']) {
    $(id).addEventListener('close', () => { if (mundo && !$('tela-mapa').hidden) mundo.focar(); });
  }
}

async function iniciar() {
  ligarTopo();
  try {
    await carregar();
  } catch (e) {
    const tela = $('tela-boas-vindas');
    limpar(tela);
    tela.append(h('h1', { id: 'titulo-boas-vindas' }, 'Caça ao Tesouro Sicredi'),
      h('p', { class: 'erro', role: 'alert' }, T.erroCarga),
      h('p', { class: 'nota' }, String(e.message || e)));
    return;
  }
  telaBoasVindas();
}

iniciar();
