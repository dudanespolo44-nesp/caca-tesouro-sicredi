// Animação dos NPCs (digitação, telas e pausas) e alcance de conversa. Módulo puro.

const DIGITACAO_S = 0.25;
const TELA_S = 0.4;
const QUADROS_TELA = 4;

// Gerador pseudoaleatório com semente (mulberry32), para os testes serem reprodutíveis.
export function gerador(semente) {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function sementeDe(texto) {
  let h = 2166136261;
  for (const c of texto) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
}

const proximaPausa = (rand) => 20 + rand() * 20; // 20 a 40 s
const duracaoPausa = (rand) => 2 + rand() * 2; // 2 a 4 s

export function criarAnimNpc(id, semente = sementeDe(id)) {
  const rand = gerador(semente);
  return {
    id, rand, estado: 'digitando', t: 0, proxPausa: proximaPausa(rand), duracao: 0,
    quadroDigitacao: 0, quadroTela: Math.floor(rand() * QUADROS_TELA), tDig: 0, tTela: 0,
  };
}

// dt em segundos. Com movimento reduzido, tudo fica no primeiro quadro.
export function atualizarAnimNpc(a, dt, reduzido = false) {
  if (reduzido) {
    a.estado = 'digitando';
    a.quadroDigitacao = 0;
    a.quadroTela = 0;
    return a;
  }
  a.tTela += dt;
  while (a.tTela >= TELA_S) { a.tTela -= TELA_S; a.quadroTela = (a.quadroTela + 1) % QUADROS_TELA; }
  a.t += dt;
  if (a.estado === 'digitando') {
    a.tDig += dt;
    while (a.tDig >= DIGITACAO_S) { a.tDig -= DIGITACAO_S; a.quadroDigitacao ^= 1; }
    if (a.t >= a.proxPausa) {
      a.estado = a.rand() < 0.5 ? 'levantado' : 'girando';
      a.duracao = duracaoPausa(a.rand);
      a.t = 0;
    }
  } else if (a.t >= a.duracao) {
    a.estado = 'digitando';
    a.t = 0;
    a.proxPausa = proximaPausa(a.rand);
  }
  return a;
}

// Até 1 tile de distância (8 vizinhos), no mesmo nível.
export function alcanceNpc(pos, zPos, npc, zNpc) {
  const dx = Math.abs(pos.x - npc.x);
  const dy = Math.abs(pos.y - npc.y);
  return zPos === zNpc && Math.max(dx, dy) <= 1 && (dx || dy) > 0;
}
