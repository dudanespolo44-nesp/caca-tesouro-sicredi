// Mapa RPG em tiles: geometria (pura, testável) e visualização (DOM).
import { h, limpar, movimentoReduzido } from './dom.js';
import { T } from './i18n-pt.js';

export const COLUNAS = 25;
export const LINHAS = 19;
const SALA_W = 7;
const SALA_H = 5;
const ICONES = {
  recepcao: '🛎️', seguranca: '🛡️', cooperativismo: '🤝', reunioes: '🪑', copa: '☕',
  atendimento: '💬', csc: '🗂️', painel: '🔌', cofre: '🏆',
};

// ---------- Geometria (sem DOM) ----------

export function construirMapa(ordem) {
  const grid = Array.from({ length: LINHAS }, () => Array(COLUNAS).fill('.'));
  const salas = ordem.map((id, i) => {
    const r = Math.floor(i / 3);
    const c = i % 3;
    const x0 = 1 + c * 8;
    const y0 = 1 + r * 6;
    for (let y = y0; y < y0 + SALA_H; y++) {
      for (let x = x0; x < x0 + SALA_W; x++) {
        const borda = x === x0 || x === x0 + SALA_W - 1 || y === y0 || y === y0 + SALA_H - 1;
        grid[y][x] = borda ? '#' : ',';
      }
    }
    const porta = { x: x0 + 3, y: y0 + SALA_H - 1 };
    grid[porta.y][porta.x] = 'D';
    return { id, x0, y0, w: SALA_W, h: SALA_H, porta, abaixo: { x: porta.x, y: porta.y + 1 } };
  });
  return { grid, salas };
}

export function andavel(grid, x, y) {
  if (y < 0 || y >= LINHAS || x < 0 || x >= COLUNAS) return false;
  const t = grid[y][x];
  return t === '.' || t === 'D';
}

// BFS pelos corredores. A porta só pode ser o destino final.
export function caminho(grid, de, para) {
  const chave = (p) => `${p.x},${p.y}`;
  const veio = new Map([[chave(de), null]]);
  const fila = [de];
  while (fila.length) {
    const atual = fila.shift();
    if (atual.x === para.x && atual.y === para.y) {
      const rota = [];
      for (let p = atual; p; p = veio.get(chave(p))) rota.unshift(p);
      return rota.slice(1);
    }
    if (grid[atual.y][atual.x] === 'D' && !(de.x === atual.x && de.y === atual.y)) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const p = { x: atual.x + dx, y: atual.y + dy };
      if (!andavel(grid, p.x, p.y) || veio.has(chave(p))) continue;
      veio.set(chave(p), atual);
      fila.push(p);
    }
  }
  return null;
}

// ---------- Visualização ----------

/**
 * opts: {
 *   ordem, nomeSala(id), status(id) -> 'bloqueada'|'liberada'|'concluida',
 *   aoEntrar(id, status), aviso(texto), ativo() -> bool
 * }
 */
export function criarMapaView(container, opts) {
  const { grid, salas } = construirMapa(opts.ordem);
  let pos = { x: 0, y: 0 };
  let timer = null;

  const personagem = h('div', { class: 'personagem', 'aria-hidden': 'true' }, '🕵️');
  const area = h('div', { class: 'mapa-area', role: 'img', 'aria-label': 'Mapa do escritório com nove salas' });
  const elSalas = new Map();
  const botoesLista = new Map();

  for (const s of salas) {
    const rotulo = h('span', { class: 'sala-rotulo' }, opts.nomeSala(s.id));
    const icone = h('span', { class: 'sala-icone', 'aria-hidden': 'true' }, ICONES[s.id]);
    const cadeado = h('span', { class: 'sala-cadeado', 'aria-hidden': 'true' }, '🔒');
    const el = h('div', {
      class: 'sala',
      style: `--x:${s.x0};--y:${s.y0};--w:${s.w};--h:${s.h}`,
      onClick: () => irPara(s.id),
    }, icone, rotulo, cadeado);
    const porta = h('div', { class: 'porta', style: `--x:${s.porta.x};--y:${s.porta.y}`, 'aria-hidden': 'true' });
    area.append(el, porta);
    elSalas.set(s.id, el);
  }
  area.append(personagem);

  const lista = h('ul', { class: 'lista-salas', 'aria-label': T.listaSalas });
  for (const s of salas) {
    const b = h('button', { type: 'button', onClick: () => irPara(s.id) });
    botoesLista.set(s.id, b);
    lista.append(h('li', {}, b));
  }

  const dir = (rotulo, seta, dx, dy, cls) =>
    h('button', { type: 'button', class: `dpad ${cls}`, 'aria-label': rotulo, onClick: () => { parar(); mover(dx, dy); } }, seta);
  const dpad = h('div', { class: 'dpad-grade' },
    dir('Mover para cima', '▲', 0, -1, 'cima'),
    dir('Mover para a esquerda', '◀', -1, 0, 'esq'),
    dir('Mover para a direita', '▶', 1, 0, 'dir'),
    dir('Mover para baixo', '▼', 0, 1, 'baixo'));

  limpar(container);
  container.append(
    h('div', { class: 'mapa-janela' }, area),
    h('p', { class: 'dica' }, T.mapaAjuda),
    dpad,
    lista,
  );

  function desenharPos() {
    personagem.style.setProperty('--x', pos.x);
    personagem.style.setProperty('--y', pos.y);
    if (personagem.scrollIntoView) personagem.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  function atualizar() {
    for (const s of salas) {
      const st = opts.status(s.id);
      const el = elSalas.get(s.id);
      el.dataset.status = st;
      const b = botoesLista.get(s.id);
      const txt = { bloqueada: 'bloqueada', liberada: 'liberada', concluida: 'concluída' }[st];
      const icone = { bloqueada: '🔒', liberada: '➡️', concluida: '✅' }[st];
      limpar(b);
      b.append(h('span', { 'aria-hidden': 'true' }, `${icone} `), `${opts.nomeSala(s.id)}`);
      b.setAttribute('aria-label', `${opts.nomeSala(s.id)}, ${txt}`);
      b.dataset.status = st;
    }
    desenharPos();
  }

  function salaNaPorta(x, y) {
    return salas.find((s) => s.porta.x === x && s.porta.y === y);
  }

  function passo(x, y) {
    if (!andavel(grid, x, y)) return false;
    const sala = salaNaPorta(x, y);
    if (sala) {
      const st = opts.status(sala.id);
      if (st === 'bloqueada') {
        opts.aviso(T.salaBloqueada(opts.nomeSala(sala.id)));
        return false;
      }
      pos = { x, y };
      desenharPos();
      opts.aoEntrar(sala.id, st);
      return false; // para qualquer caminhada em andamento
    }
    pos = { x, y };
    desenharPos();
    return true;
  }

  function mover(dx, dy) {
    return passo(pos.x + dx, pos.y + dy);
  }

  function parar() {
    if (timer) { clearInterval(timer); timer = null; }
  }

  function irPara(id) {
    if (!opts.ativo()) return;
    parar();
    const sala = salas.find((s) => s.id === id);
    const st = opts.status(id);
    const alvo = st === 'bloqueada' ? sala.abaixo : sala.porta;
    const rota = caminho(grid, pos, alvo);
    if (!rota) return;
    if (st === 'bloqueada') opts.aviso(T.salaBloqueada(opts.nomeSala(id)));
    let i = 0;
    const intervalo = movimentoReduzido() ? 20 : 90;
    timer = setInterval(() => {
      if (i >= rota.length) { parar(); return; }
      const p = rota[i++];
      const continua = passo(p.x, p.y);
      if (!continua) parar();
    }, intervalo);
  }

  function aoTeclar(ev) {
    if (!opts.ativo() || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    if (ev.target && /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName)) return;
    if (document.querySelector('dialog[open]')) return;
    const mapa = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
      w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
    };
    const m = mapa[ev.key] || mapa[ev.key.toLowerCase()];
    if (!m) return;
    ev.preventDefault();
    parar();
    mover(m[0], m[1]);
  }
  document.addEventListener('keydown', aoTeclar);

  function posicionarAbaixo(id) {
    const sala = salas.find((s) => s.id === id);
    pos = { ...sala.abaixo };
    desenharPos();
  }

  function destruir() {
    parar();
    document.removeEventListener('keydown', aoTeclar);
  }

  atualizar();
  return { atualizar, irPara, mover, parar, posicionarAbaixo, destruir, posicao: () => ({ ...pos }) };
}
