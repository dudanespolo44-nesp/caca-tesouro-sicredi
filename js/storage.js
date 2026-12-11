// Ranking local (top 10). Usa localStorage quando existe e funciona;
// caso contrário, guarda só em memória. Nunca guarda imagens.

const CHAVE = 'cacaTesouroSicredi.ranking.v1';
let memoria = [];
let usaMemoria = false;

function storageDisponivel() {
  try {
    const s = globalThis.localStorage;
    if (!s) return null;
    const t = '__teste__';
    s.setItem(t, '1');
    s.removeItem(t);
    return s;
  } catch {
    return null;
  }
}

function sanear(lista) {
  if (!Array.isArray(lista)) return [];
  return lista
    .filter((r) => r && typeof r.nome === 'string' && Number.isFinite(r.pontos))
    .map((r) => ({ nome: r.nome.slice(0, 20), pontos: Math.trunc(r.pontos), data: String(r.data || '') }))
    .sort((a, b) => b.pontos - a.pontos)
    .slice(0, 10);
}

export function lerRanking() {
  const s = storageDisponivel();
  if (!s) { usaMemoria = true; return sanear(memoria); }
  try {
    return sanear(JSON.parse(s.getItem(CHAVE) || '[]'));
  } catch {
    return [];
  }
}

export function salvarNoRanking(nome, pontos, data = new Date().toISOString().slice(0, 10)) {
  const lista = sanear([...lerRanking(), { nome, pontos, data }]);
  const s = storageDisponivel();
  if (!s) {
    usaMemoria = true;
    memoria = lista;
    return lista;
  }
  try {
    s.setItem(CHAVE, JSON.stringify(lista));
  } catch {
    usaMemoria = true;
    memoria = lista;
  }
  return lista;
}

export function rankingEmMemoria() {
  return usaMemoria || !storageDisponivel();
}

export function limparMemoriaParaTeste() {
  memoria = [];
  usaMemoria = false;
}
