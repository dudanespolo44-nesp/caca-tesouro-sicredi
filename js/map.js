// Mapa isométrico: leitura e validação de data/map.json, regras de movimento e A*.
// Módulo puro (sem DOM). O layout vem todo do JSON.

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const chave = (x, y) => `${x},${y}`;

export function validarMapa(json, etapas, npcsEsperados) {
  const erros = [];
  const { largura: W, altura: H } = json;
  const chao = json.camadas?.chao;
  const alt = json.camadas?.altura;
  if (!Array.isArray(chao) || chao.length !== H || chao.some((l) => l.length !== W)) erros.push(`camadas.chao deve ter ${H} linhas de ${W} caracteres`);
  if (!Array.isArray(alt) || alt.length !== H || alt.some((l) => l.length !== W)) erros.push(`camadas.altura deve ter ${H} linhas de ${W} caracteres`);
  if (erros.length) return erros;

  const temChao = (x, y) => x >= 0 && y >= 0 && x < W && y < H && json.legenda[chao[y][x]] != null;
  for (const linha of chao) for (const c of linha) if (!(c in json.legenda)) erros.push(`camadas.chao: símbolo sem legenda "${c}"`);

  const ids = (json.salas || []).map((s) => s.id);
  for (const e of etapas) if (!ids.includes(e)) erros.push(`salas: falta a sala "${e}"`);
  for (const s of json.salas || []) {
    const entradas = [...(json.escadas || []), ...(json.portas || [])].filter((g) => g.sala === s.id);
    if (!entradas.length) erros.push(`salas.${s.id}: nenhuma escada ou porta leva a esta sala`);
  }
  for (const g of [...(json.escadas || []), ...(json.portas || [])]) {
    if (!temChao(g.x, g.y)) erros.push(`entrada em (${g.x},${g.y}) sem chão`);
    if (g.sala && !ids.includes(g.sala)) erros.push(`entrada em (${g.x},${g.y}) aponta para sala inexistente "${g.sala}"`);
  }
  for (const e of json.escadas || []) {
    if (Math.abs(e.para - e.de) !== 1) erros.push(`escada em (${e.x},${e.y}) deve ligar níveis vizinhos`);
  }
  const npcIds = (json.npcs || []).map((n) => n.id);
  for (const id of npcsEsperados) if (!npcIds.includes(id)) erros.push(`npcs: falta o NPC "${id}"`);
  for (const n of json.npcs || []) {
    const s = (json.salas || []).find((r) => r.id === n.sala);
    const dentro = (p) => s && p.x >= s.x && p.y >= s.y && p.x < s.x + s.w && p.y < s.y + s.h;
    if (!dentro(n)) erros.push(`npcs.${n.id}: fora da sala "${n.sala}"`);
    if (!n.mesa || !dentro(n.mesa)) erros.push(`npcs.${n.id}: mesa ausente ou fora da sala`);
  }
  if (!json.inicio || !temChao(json.inicio.x, json.inicio.y)) erros.push('inicio: precisa estar sobre o chão');
  return erros;
}

export function carregarMapa(json, etapas, npcsEsperados) {
  const erros = validarMapa(json, etapas, npcsEsperados);
  if (erros.length) throw new Error(`map.json inválido: ${erros.join('; ')}`);
  const W = json.largura;
  const H = json.altura;
  const chao = json.camadas.chao.map((l) => [...l].map((c) => json.legenda[c]));
  const alt = json.camadas.altura.map((l) => [...l].map((c) => (/\d/.test(c) ? Number(c) : 0)));
  const escadas = new Map((json.escadas || []).map((e) => [chave(e.x, e.y), e]));
  const salas = json.salas.map((s) => ({ ...s }));
  const salaDoRetangulo = (x, y) => salas.find((s) => x >= s.x && y >= s.y && x < s.x + s.w && y < s.y + s.h);
  const portas = new Map((json.portas || []).map((p) => {
    // lado da porta: direção em que fica a sala
    const lado = DIRS.find(([dx, dy]) => salaDoRetangulo(p.x + dx, p.y + dy)?.id === p.sala) || [0, -1];
    return [chave(p.x, p.y), { ...p, lado }];
  }));
  const bloqueados = new Set();
  const objetos = [];
  for (const o of json.obstaculos || []) {
    const w = o.w || 1;
    const h = o.h || 1;
    const bloqueia = o.bloqueia !== false;
    for (let dy = 0; dy < h; dy++) for (let dx = 0; dx < w; dx++) if (bloqueia) bloqueados.add(chave(o.x + dx, o.y + dy));
    objetos.push({ ...o, w, h, bloqueia });
  }
  const npcs = json.npcs.map((n) => ({ ...n }));
  for (const n of npcs) {
    bloqueados.add(chave(n.x, n.y));
    bloqueados.add(chave(n.mesa.x, n.mesa.y));
  }
  let zMax = 0;
  for (const l of alt) for (const v of l) zMax = Math.max(zMax, v);
  for (const e of escadas.values()) zMax = Math.max(zMax, e.para, e.de);
  return {
    largura: W, altura: H, tile: json.tile, chao, alt, escadas, portas, salas, npcs, objetos, bloqueados,
    inicio: { ...json.inicio }, zMax,
  };
}

export function dentro(m, x, y) {
  return x >= 0 && y >= 0 && x < m.largura && y < m.altura;
}

export function temChao(m, x, y) {
  return dentro(m, x, y) && m.chao[y][x] != null;
}

export function alturaEm(m, x, y) {
  return temChao(m, x, y) ? m.alt[y][x] : null;
}

export function entradaEm(m, x, y) {
  const k = chave(x, y);
  return m.escadas.get(k) || m.portas.get(k) || null;
}

// Sala em que o tile fica (mesmo retângulo e mesmo nível da sala).
export function salaEm(m, x, y) {
  if (!temChao(m, x, y)) return null;
  const s = m.salas.find((r) => x >= r.x && y >= r.y && x < r.x + r.w && y < r.y + r.h);
  return s && m.alt[y][x] === s.nivel ? s.id : null;
}

/**
 * Motivo pelo qual não dá para entrar no tile, ou null se dá.
 * liberada(salaId) diz se a etapa da sala está desbloqueada.
 */
export function motivoBloqueio(m, x, y, liberada) {
  if (!temChao(m, x, y)) return 'vazio';
  if (m.bloqueados.has(chave(x, y))) return 'obstaculo';
  const g = entradaEm(m, x, y);
  if (g && g.sala && !liberada(g.sala)) return 'trancada';
  return null;
}

function niveis(m, x, y) {
  const e = m.escadas.get(chave(x, y));
  return e ? [e.de, e.para] : [m.alt[y][x]];
}

// Um passo de 1 tile nos 4 sentidos da grade.
export function passoValido(m, a, b, liberada) {
  if (Math.abs(a.x - b.x) + Math.abs(a.y - b.y) !== 1) return false;
  if (motivoBloqueio(m, b.x, b.y, liberada)) return false;
  const na = niveis(m, a.x, a.y);
  const nb = niveis(m, b.x, b.y);
  return na.some((z) => nb.includes(z));
}

// Altura usada para desenhar quem está no tile (na escada, o meio do caminho).
export function alturaDesenho(m, x, y) {
  const e = m.escadas.get(chave(x, y));
  return e ? (e.de + e.para) / 2 : (alturaEm(m, x, y) ?? 0);
}

// A* com heurística de Manhattan. Devolve os passos (sem o início) ou null.
export function caminho(m, de, para, liberada) {
  if (de.x === para.x && de.y === para.y) return [];
  if (motivoBloqueio(m, para.x, para.y, liberada)) return null;
  const h = (p) => Math.abs(p.x - para.x) + Math.abs(p.y - para.y);
  const aberto = [{ ...de, g: 0, f: h(de) }];
  const veio = new Map([[chave(de.x, de.y), null]]);
  const custo = new Map([[chave(de.x, de.y), 0]]);
  while (aberto.length) {
    let mi = 0;
    for (let i = 1; i < aberto.length; i++) if (aberto[i].f < aberto[mi].f) mi = i;
    const atual = aberto.splice(mi, 1)[0];
    if (atual.x === para.x && atual.y === para.y) {
      const rota = [];
      for (let k = chave(atual.x, atual.y); k; k = veio.get(k)) {
        const [x, y] = k.split(',').map(Number);
        rota.unshift({ x, y });
      }
      return rota.slice(1);
    }
    for (const [dx, dy] of DIRS) {
      const p = { x: atual.x + dx, y: atual.y + dy };
      if (!passoValido(m, atual, p, liberada)) continue;
      const k = chave(p.x, p.y);
      const g = atual.g + 1;
      if (custo.has(k) && custo.get(k) <= g) continue;
      custo.set(k, g);
      veio.set(k, chave(atual.x, atual.y));
      aberto.push({ ...p, g, f: g + h(p) });
    }
  }
  return null;
}

// Todos os tiles alcançáveis a partir de um ponto.
export function alcancaveis(m, de, liberada) {
  const vistos = new Set([chave(de.x, de.y)]);
  const fila = [de];
  while (fila.length) {
    const a = fila.shift();
    for (const [dx, dy] of DIRS) {
      const p = { x: a.x + dx, y: a.y + dy };
      const k = chave(p.x, p.y);
      if (vistos.has(k) || !passoValido(m, a, p, liberada)) continue;
      vistos.add(k);
      fila.push(p);
    }
  }
  return vistos;
}

// Tiles vizinhos (8 direções) de onde dá para falar com o NPC.
export function tilesDeConversa(m, npc) {
  const z = alturaEm(m, npc.x, npc.y);
  const lista = [];
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      if (!dx && !dy) continue;
      const x = npc.x + dx;
      const y = npc.y + dy;
      if (alturaEm(m, x, y) === z && !m.bloqueados.has(chave(x, y)) && !m.escadas.has(chave(x, y))) lista.push({ x, y });
    }
  }
  return lista;
}

// Caminho mais curto até algum tile de conversa do NPC.
export function caminhoAteNpc(m, de, npc, liberada) {
  let melhor = null;
  for (const alvo of tilesDeConversa(m, npc)) {
    const r = caminho(m, de, alvo, liberada);
    if (r && (!melhor || r.length < melhor.length)) melhor = r;
  }
  return melhor;
}

export function npcEm(m, x, y) {
  return m.npcs.find((n) => (n.x === x && n.y === y) || (n.mesa.x === x && n.mesa.y === y)) || null;
}
