// Assets de pixel art com placeholders coloridos.
// Só são carregados os arquivos listados em assets/manifest.json. Assim, um asset que
// ainda não existe não gera requisição 404 nem erro no console: o jogo usa o placeholder.

export const PLACEHOLDERS = Object.freeze({
  'chao.pedra': '#9a958a',
  'chao.madeira': '#b98a56',
  'chao.ouro': '#d9b44a',
  'borda.pedra': '#6f6a61',
  escada: '#a8a294',
  'porta.dupla': '#6b3f1f',
  cadeado: '#f2b705',
  bau: '#8a5a2b',
  selo: '#c9a227',
  mesa: '#7b5a3a',
  telas: '#3fa7d6',
  cacador: '#1b6b2f',
  indicadores: '#e6e6e6',
  'npc.helena': '#c2185b',
  'npc.otavio': '#283593',
  'npc.marta': '#00838f',
  'npc.bruno': '#6d4c41',
  'npc.rafael': '#ef6c00',
  'npc.camila': '#7b1fa2',
  'npc.ana': '#2e7d32',
  'npc.estevao': '#455a64',
});

export function criarBiblioteca() {
  return { imagens: new Map() };
}

/**
 * Carrega o manifesto e as imagens listadas.
 * manifesto: { "arquivos": { "chave": { "arquivo": "tiles/pedra.png", "quadro": [64, 32], "quadros": 1 } } }
 */
export async function carregarAssets(base = 'assets/', { buscar = globalThis.fetch, Imagem = globalThis.Image } = {}) {
  const bib = criarBiblioteca();
  let manifesto = { arquivos: {} };
  try {
    const r = await buscar(`${base}manifest.json`, { cache: 'no-cache' });
    if (r.ok) manifesto = await r.json();
  } catch { /* sem manifesto: tudo vira placeholder */ }
  const entradas = Object.entries(manifesto.arquivos || {});
  await Promise.all(entradas.map(([chave, info]) => new Promise((resolve) => {
    if (!Imagem) { resolve(); return; }
    const img = new Imagem();
    img.onload = () => {
      bib.imagens.set(chave, { img, quadro: info.quadro || [img.width, img.height], quadros: info.quadros || 1 });
      resolve();
    };
    img.onerror = () => {
      console.info(`Asset "${chave}" (${info.arquivo}) indisponível; usando placeholder.`);
      resolve();
    };
    img.src = `${base}${info.arquivo}`;
  })));
  return bib;
}

export function resolverAsset(bib, chave) {
  const a = bib?.imagens.get(chave);
  if (a) return { tipo: 'imagem', ...a };
  return { tipo: 'placeholder', cor: PLACEHOLDERS[chave] || '#ff00ff' };
}

// Desenha o quadro `i` de uma folha horizontal com o ponto (ax, ay) do quadro na posição (x, y).
export function desenharQuadro(ctx, asset, i, x, y, ax = 0, ay = 0, espelhar = false) {
  const [w, hq] = asset.quadro;
  const q = i % asset.quadros;
  if (espelhar) {
    ctx.save();
    ctx.translate(Math.round(x), 0);
    ctx.scale(-1, 1);
    ctx.drawImage(asset.img, q * w, 0, w, hq, -ax, Math.round(y - ay), w, hq);
    ctx.restore();
    return;
  }
  ctx.drawImage(asset.img, q * w, 0, w, hq, Math.round(x - ax), Math.round(y - ay), w, hq);
}
