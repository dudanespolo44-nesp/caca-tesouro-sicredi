// Tela do mapa: canvas, laço de desenho, câmera, movimento e entrada (teclado, toque, clique).
import { h, limpar, movimentoReduzido } from './dom.js';
import { n } from './i18n-pt.js';
import { CONFIG } from './config.js';
import { tileParaTela, telaParaTile, escolherEscala, limitesMapa, seguirCamera } from './iso.js';
import {
  passoValido, motivoBloqueio, entradaEm, caminho, caminhoAteNpc, salaEm, alturaEm,
  alturaDesenho, npcEm,
} from './map.js';
import { criarAnimNpc, atualizarAnimNpc, alcanceNpc } from './npcs.js';
import { desenharCena, caixaNpc } from './render.js';

const DIRECOES = { SE: [1, 0], NO: [-1, 0], SO: [0, 1], NE: [0, -1] };
const TECLAS = {
  ArrowUp: 'NE', ArrowRight: 'SE', ArrowDown: 'SO', ArrowLeft: 'NO',
  w: 'NE', d: 'SE', s: 'SO', a: 'NO',
};

function direcaoDe(dx, dy) {
  return Object.keys(DIRECOES).find((k) => DIRECOES[k][0] === dx && DIRECOES[k][1] === dy) || 'SE';
}

/**
 * opts: { mapa, bib, liberada(sala), status(sala), indicador(npc), nomeSala(id), nomeNpc(id),
 *         ativo() -> bool, aviso(texto), aoFalar(npcId), aoEntrarSala(salaId|null) }
 */
export function criarMundo(container, opts) {
  const m = opts.mapa;
  const t = m.tile;
  const lim = limitesMapa(m.largura, m.altura, m.zMax, t);
  const anims = new Map(m.npcs.map((npc) => [npc.id, criarAnimNpc(npc.id)]));

  let pos = { ...m.inicio };
  let de = null;
  let progresso = 0;
  let fila = [];
  let proximo = null;
  let olhar = 'SE';
  let alvoNpc = null;
  let alvoTile = null;
  let quadroPasso = 0;
  let tempo = 0;
  let salaAtual = salaEm(m, pos.x, pos.y);
  let ultimoPerto = null;
  let raf = null;
  let ultimo = 0;
  let cam = null;
  let vista = { w: 320, h: 240 };
  let fonte = 10;
  let deslocamento = { x: 0, y: 0 };

  const canvas = h('canvas', { class: 'mapa-canvas', role: 'img', 'aria-label': n('mapa.canvasRotulo'), tabindex: '0' });
  const ctx = canvas.getContext('2d');
  const raizDialogo = h('div', { class: 'dialogo-raiz', hidden: true });

  // Botões de direção: andam enquanto ficam pressionados (toque ou mouse).
  // O clique pelo teclado (Enter/Espaço no botão) dá um passo.
  let repeticao = null;
  function soltar() {
    if (repeticao) { clearInterval(repeticao); repeticao = null; }
    for (const b of dpad.querySelectorAll('.pressionado')) b.classList.remove('pressionado');
  }
  function botaoDirecao(d, seta, cls) {
    const b = h('button', { type: 'button', class: `dpad ${cls}`, 'aria-label': n(`mapa.direcoes.${d}`) }, seta);
    b.addEventListener('pointerdown', (ev) => {
      ev.preventDefault();
      soltar();
      b.classList.add('pressionado');
      andarDirecao(d);
      repeticao = setInterval(() => andarDirecao(d), CONFIG.PASSO_MS);
    });
    for (const tipo of ['pointerup', 'pointercancel', 'pointerleave']) b.addEventListener(tipo, soltar);
    b.addEventListener('click', (ev) => { if (ev.detail === 0) andarDirecao(d); });
    b.addEventListener('contextmenu', (ev) => ev.preventDefault());
    return b;
  }
  const dpad = h('div', { class: 'dpad-grade', role: 'group', 'aria-label': 'Movimento' },
    botaoDirecao('NO', '↖', 'esq-cima'), botaoDirecao('NE', '↗', 'dir-cima'),
    botaoDirecao('SO', '↙', 'esq-baixo'), botaoDirecao('SE', '↘', 'dir-baixo'));
  const falar = h('button', { type: 'button', class: 'botao-falar', 'aria-label': n('mapa.conversar'), onClick: () => interagir() }, n('mapa.falar'));
  const controles = h('div', { class: 'controles-toque' }, dpad, falar);
  const janela = h('div', { class: 'mapa-janela' }, canvas, raizDialogo, controles);

  const lista = h('ul', { class: 'lista-salas', 'aria-label': n('mapa.listaSalas') });
  const botoes = new Map();
  for (const s of m.salas) {
    const b = h('button', { type: 'button', onClick: () => irParaSala(s.id) });
    botoes.set(s.id, b);
    lista.append(h('li', {}, b));
  }
  const extra = h('details', { class: 'mapa-extra' },
    h('summary', {}, n('mapa.listaSalas')),
    h('p', { class: 'dica' }, n('mapa.ajuda')),
    lista);
  // No computador, a lista já começa aberta.
  if (window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) extra.open = true;

  limpar(container);
  container.append(janela, extra);

  // ---------- Tamanho e escala ----------

  function redimensionar() {
    const dpr = window.devicePixelRatio || 1;
    const cssW = Math.max(200, janela.clientWidth);
    const cssH = Math.max(200, janela.clientHeight);
    const s = escolherEscala(cssW * dpr, cssH * dpr);
    vista = { w: Math.floor((cssW * dpr) / s), h: Math.floor((cssH * dpr) / s) };
    canvas.width = vista.w;
    canvas.height = vista.h;
    canvas.style.width = `${(vista.w * s) / dpr}px`;
    canvas.style.height = `${(vista.h * s) / dpr}px`;
    fonte = Math.max(8, Math.round((11 * dpr) / s));
    cam = null;
  }
  const observador = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => redimensionar()) : null;
  if (observador) observador.observe(janela);
  else window.addEventListener('resize', redimensionar);

  // ---------- Movimento ----------

  function zJogador() {
    if (!de) return alturaDesenho(m, pos.x, pos.y);
    const a = alturaDesenho(m, de.x, de.y);
    return a + (alturaDesenho(m, pos.x, pos.y) - a) * progresso;
  }

  function avisarBloqueio(x, y) {
    if (motivoBloqueio(m, x, y, opts.liberada) === 'trancada') {
      const g = entradaEm(m, x, y);
      opts.aviso(n('mapa.bloqueada', { sala: opts.nomeSala(g.sala) }));
    }
  }

  function tentarPasso(dx, dy) {
    const alvo = { x: pos.x + dx, y: pos.y + dy };
    olhar = direcaoDe(dx, dy);
    if (!passoValido(m, pos, alvo, opts.liberada)) {
      avisarBloqueio(alvo.x, alvo.y);
      return false;
    }
    de = { ...pos };
    pos = alvo;
    progresso = 0;
    return true;
  }

  function andarDirecao(d) {
    if (!opts.ativo()) return;
    fila = [];
    alvoNpc = null;
    alvoTile = null;
    const [dx, dy] = DIRECOES[d];
    if (de) { proximo = [dx, dy]; return; }
    tentarPasso(dx, dy);
  }

  function npcsAoAlcance() {
    if (de || m.escadas.has(`${pos.x},${pos.y}`)) return [];
    const z = alturaEm(m, pos.x, pos.y);
    return m.npcs.filter((npc) => alcanceNpc(pos, z, npc, alturaEm(m, npc.x, npc.y)));
  }

  function npcDaFrente() {
    const perto = npcsAoAlcance();
    if (!perto.length) return null;
    const [dx, dy] = DIRECOES[olhar];
    const frente = npcEm(m, pos.x + dx, pos.y + dy);
    return perto.find((p) => p === frente) || perto[0];
  }

  function chegou() {
    const sala = salaEm(m, pos.x, pos.y);
    if (sala !== salaAtual) {
      salaAtual = sala;
      opts.aoEntrarSala(sala);
      if (!opts.ativo()) return;
    }
    if (fila.length) return;
    alvoTile = null;
    if (alvoNpc) {
      const id = alvoNpc;
      alvoNpc = null;
      if (npcsAoAlcance().some((p) => p.id === id)) {
        const npc = m.npcs.find((p) => p.id === id);
        const dx = npc.x - pos.x;
        const dy = npc.y - pos.y;
        olhar = Math.abs(dx) >= Math.abs(dy) ? direcaoDe(Math.sign(dx), 0) : direcaoDe(0, Math.sign(dy));
        opts.aoFalar(id);
        return;
      }
    }
    const perto = npcDaFrente();
    if (perto && perto.id !== ultimoPerto) opts.aviso(n('mapa.npcPerto', { npc: opts.nomeNpc(perto.id) }));
    ultimoPerto = perto ? perto.id : null;
  }

  function interagir() {
    if (!opts.ativo() || de) return;
    const npc = npcDaFrente();
    if (npc) opts.aoFalar(npc.id);
    else opts.aviso(n('mapa.ninguemPerto'));
  }

  function irPara(alvo) {
    if (alvo.x === pos.x && alvo.y === pos.y) return;
    const r = caminho(m, pos, alvo, opts.liberada);
    if (!r) { avisarBloqueio(alvo.x, alvo.y); return; }
    fila = r;
    alvoTile = alvo;
    alvoNpc = null;
  }

  function irAteNpc(id) {
    const npc = m.npcs.find((p) => p.id === id);
    if (npcsAoAlcance().some((p) => p.id === id)) { opts.aoFalar(id); return; }
    const r = caminhoAteNpc(m, pos, npc, opts.liberada);
    if (!r) {
      opts.aviso(opts.liberada(npc.sala)
        ? n('mapa.semCaminho', { sala: opts.nomeSala(npc.sala) })
        : n('mapa.bloqueada', { sala: opts.nomeSala(npc.sala) }));
      return;
    }
    fila = r;
    alvoNpc = id;
    alvoTile = r[r.length - 1];
  }

  function irParaSala(id) {
    if (!opts.ativo()) return;
    if (!opts.liberada(id)) { opts.aviso(n('mapa.bloqueada', { sala: opts.nomeSala(id) })); return; }
    const npc = m.npcs.find((p) => p.sala === id);
    if (npc) { irAteNpc(npc.id); return; }
    // sala sem NPC (Cofre): vai ao tile livre da sala com o caminho mais curto
    const s = m.salas.find((r) => r.id === id);
    let melhor = null;
    for (let y = s.y; y < s.y + s.h; y++) {
      for (let x = s.x; x < s.x + s.w; x++) {
        if (salaEm(m, x, y) !== id) continue;
        const r = caminho(m, pos, { x, y }, opts.liberada);
        if (r && (!melhor || r.length < melhor.length)) melhor = r;
      }
    }
    if (!melhor) { opts.aviso(n('mapa.semCaminho', { sala: opts.nomeSala(id) })); return; }
    fila = melhor;
    alvoTile = melhor[melhor.length - 1];
    alvoNpc = null;
  }

  // ---------- Entrada ----------

  function aoTeclar(ev) {
    if (!opts.ativo() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const alvo = ev.target;
    if (alvo && /^(INPUT|TEXTAREA|SELECT)$/.test(alvo.tagName)) return;
    if (ev.key === 'Enter' && alvo && alvo.tagName === 'BUTTON') return; // o botão em foco tem prioridade
    const d = TECLAS[ev.key] || TECLAS[ev.key.toLowerCase?.()];
    if (d) { ev.preventDefault(); andarDirecao(d); return; }
    if (ev.key === 'Enter' || (ev.key === ' ' && alvo === canvas)) { ev.preventDefault(); interagir(); }
  }
  document.addEventListener('keydown', aoTeclar);

  function aoClicar(ev) {
    if (!opts.ativo()) return;
    const r = canvas.getBoundingClientRect();
    const ax = ((ev.clientX - r.left) * canvas.width) / r.width;
    const ay = ((ev.clientY - r.top) * canvas.height) / r.height;
    const wx = ax - deslocamento.x;
    const wy = ay - deslocamento.y;
    for (const npc of m.npcs) {
      const c = caixaNpc(m, t, npc);
      if (wx >= c.x0 && wx <= c.x1 && wy >= c.y0 && wy <= c.y1) { irAteNpc(npc.id); return; }
    }
    const tile = telaParaTile(wx, wy, t, (x, y) => alturaEm(m, x, y), m.zMax);
    if (!tile) return;
    const npc = npcEm(m, tile.x, tile.y);
    if (npc) irAteNpc(npc.id);
    else irPara(tile);
  }
  canvas.addEventListener('click', aoClicar);

  // ---------- Laço ----------

  function atualizar(dt) {
    tempo += dt;
    const reduzido = movimentoReduzido();
    for (const a of anims.values()) atualizarAnimNpc(a, dt, reduzido);
    if (de) {
      progresso += (dt * 1000) / CONFIG.PASSO_MS;
      if (progresso >= 1) {
        de = null;
        progresso = 0;
        quadroPasso++;
        chegou();
      }
    }
    if (!de && opts.ativo()) {
      if (proximo) {
        const [dx, dy] = proximo;
        proximo = null;
        tentarPasso(dx, dy);
      } else if (fila.length) {
        const p = fila.shift();
        if (!tentarPasso(p.x - pos.x, p.y - pos.y)) { fila = []; alvoNpc = null; alvoTile = null; }
      }
    }
  }

  function jogador() {
    const jx = de ? de.x + (pos.x - de.x) * progresso : pos.x;
    const jy = de ? de.y + (pos.y - de.y) * progresso : pos.y;
    const d = de ? Math.max(de.x + de.y, pos.x + pos.y) : pos.x + pos.y;
    return { x: jx, y: jy, z: zJogador(), d, olhar, andando: !!de, quadro: quadroPasso + (progresso > 0.5 ? 1 : 0) };
  }

  function desenhar() {
    const j = jogador();
    const alvo = tileParaTela(j.x + 0.5, j.y + 0.5, j.z, t);
    const foco = { x: alvo.sx, y: alvo.sy - 20 };
    const reduzido = movimentoReduzido();
    cam = seguirCamera(cam || foco, foco, reduzido ? 1 : 0.15, vista, lim);
    const camInt = { x: Math.round(cam.x), y: Math.round(cam.y) };
    deslocamento = { x: Math.round(vista.w / 2 - camInt.x), y: Math.round(vista.h / 2 - camInt.y) };
    desenharCena(ctx, {
      m, t, bib: opts.bib, cam: camInt, vista,
      liberada: opts.liberada, indicador: opts.indicador, anims, jogador: j,
      nomeSala: opts.nomeSala, fonte, debug: CONFIG.debugGrid, reduzido, tempo, alvo: alvoTile,
    });
  }

  function quadro(ts) {
    raf = null;
    const dt = Math.min(0.1, ultimo ? (ts - ultimo) / 1000 : 0);
    ultimo = ts;
    atualizar(dt);
    desenhar();
    if (!document.hidden) raf = requestAnimationFrame(quadro);
  }

  function iniciar() {
    if (raf) return;
    ultimo = 0;
    redimensionar();
    raf = requestAnimationFrame(quadro);
  }

  function parar() {
    soltar();
    if (raf) cancelAnimationFrame(raf);
    raf = null;
    fila = [];
    proximo = null;
    alvoNpc = null;
  }

  function aoMudarVisibilidade() {
    if (document.hidden) { if (raf) cancelAnimationFrame(raf); raf = null; }
    else if (container.isConnected && !container.closest('[hidden]')) iniciar();
  }
  document.addEventListener('visibilitychange', aoMudarVisibilidade);

  function atualizarLista() {
    const rotulos = { bloqueada: 'bloqueada', liberada: 'liberada', concluida: 'concluída' };
    const icones = { bloqueada: '■', liberada: '▶', concluida: '✓' };
    for (const s of m.salas) {
      const st = opts.status(s.id);
      const b = botoes.get(s.id);
      limpar(b);
      b.append(h('span', { 'aria-hidden': 'true' }, `${icones[st]} `), opts.nomeSala(s.id));
      b.setAttribute('aria-label', `${opts.nomeSala(s.id)}, ${rotulos[st]}`);
      b.dataset.status = st;
    }
  }

  function destruir() {
    parar();
    document.removeEventListener('keydown', aoTeclar);
    document.removeEventListener('visibilitychange', aoMudarVisibilidade);
    if (observador) observador.disconnect();
    else window.removeEventListener('resize', redimensionar);
  }

  return {
    iniciar, parar, destruir, atualizarLista, irParaSala, irAteNpc, raizDialogo,
    focar: () => canvas.focus({ preventScroll: true }),
    posicao: () => ({ ...pos }),
  };
}
