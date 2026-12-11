// Desenho do mapa isométrico em Canvas 2D (pixels de arte, sem suavização).
import { tileParaTela, compararProfundidade } from './iso.js';
import { resolverAsset, desenharQuadro } from './assets.js';
import { alturaEm, temChao } from './map.js';

const COR = {
  fundo: '#000000',
  pedra: ['#9a958a', '#6f6a61', '#5b5750'],
  madeira: ['#b98a56', '#7a5634', '#6a4a2c'],
  ouro: ['#d9b44a', '#9c7c25', '#86691d'],
  base: ['#4a463f', '#3b3833'],
  listra: '#5b5750',
  porta: '#6b3f1f', portaEsc: '#3c2610', macaneta: '#f2c94c',
  cadeado: '#f2b705', cadeadoBorda: '#3d2f00',
  bau: ['#a86f36', '#8a5a2b', '#6e4520'], faixa: '#f2c94c',
  mesa: ['#7b5a3a', '#5a4029', '#4a3421'],
  monitor: '#222831', telas: ['#3fa7d6', '#59cd90', '#fac05e', '#f79d84'],
  pele: '#f1c27d', cabelo: '#3b2a1a', cadeira: '#2b2b2b',
  texto: '#ffffff', contorno: '#111111',
  indicador: {
    neutro: { fundo: '#e6e6e6', texto: '#4d4d4d', simbolo: '...' },
    novo: { fundo: '#f2b705', texto: '#1d1d1d', simbolo: '!' },
    concluido: { fundo: '#1b6b2f', texto: '#ffffff', simbolo: '✓' },
  },
};
const CAMISAS = {
  helena: '#c2185b', otavio: '#283593', marta: '#00838f', bruno: '#6d4c41',
  rafael: '#ef6c00', camila: '#7b1fa2', ana: '#2e7d32', estevao: '#455a64',
};

function ruido(x, y, k = 0) {
  let h = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(k, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

function poligono(ctx, pts, cor, borda) {
  ctx.beginPath();
  ctx.moveTo(Math.round(pts[0][0]), Math.round(pts[0][1]));
  for (let i = 1; i < pts.length; i++) ctx.lineTo(Math.round(pts[i][0]), Math.round(pts[i][1]));
  ctx.closePath();
  ctx.fillStyle = cor;
  ctx.fill();
  if (borda) { ctx.strokeStyle = borda; ctx.lineWidth = 1; ctx.stroke(); }
}

function retangulo(ctx, x, y, w, hgt, cor) {
  ctx.fillStyle = cor;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(hgt));
}

// Ponto da grade (fracionário) em pixels de arte, com deslocamento vertical extra.
function p(t, x, y, z, dz = 0) {
  const r = tileParaTela(x, y, z, t);
  return [r.sx, r.sy - dz];
}

// Caixa isométrica de (x0,y0) a (x1,y1), da altura `base` (px) até `base + alt`.
function prisma(ctx, t, x0, y0, x1, y1, z, base, alt, cores) {
  const topo = [p(t, x0, y0, z, base + alt), p(t, x1, y0, z, base + alt), p(t, x1, y1, z, base + alt), p(t, x0, y1, z, base + alt)];
  const dir = [p(t, x1, y0, z, base + alt), p(t, x1, y1, z, base + alt), p(t, x1, y1, z, base), p(t, x1, y0, z, base)];
  const esq = [p(t, x0, y1, z, base + alt), p(t, x1, y1, z, base + alt), p(t, x1, y1, z, base), p(t, x0, y1, z, base)];
  poligono(ctx, dir, cores[1]);
  poligono(ctx, esq, cores[2]);
  poligono(ctx, topo, cores[0]);
}

// ---------- Chão, bordas e escadas ----------

function desenharTile(ctx, cena, x, y) {
  const { m, t } = cena;
  const tipo = m.chao[y][x];
  const esc = m.escadas.get(`${x},${y}`);
  const z = esc ? esc.de : m.alt[y][x];
  const cores = COR[tipo] || COR.pedra;

  // Faces laterais onde o vizinho da frente é mais baixo ou vazio (bordas irregulares).
  for (const [dx, dy, face] of [[1, 0, 1], [0, 1, 2]]) {
    const nx = x + dx;
    const ny = y + dy;
    const nz = temChao(cena.m, nx, ny) ? (m.escadas.get(`${nx},${ny}`)?.de ?? alturaEm(m, nx, ny)) : null;
    const topoZ = esc ? (esc.de + esc.para) / 2 : z;
    if (nz !== null && nz >= topoZ) continue;
    const vazio = nz === null;
    const altura = ((topoZ - (vazio ? 0 : nz)) * t.alturaNivel) + (vazio ? 10 + Math.floor(ruido(x, y, face) * 8) : 0);
    const a = face === 1 ? [x + 1, y] : [x, y + 1];
    const b = [x + 1, y + 1];
    const dzTopo = (topoZ - z) * t.alturaNivel;
    const meio = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    const j = vazio ? Math.floor(ruido(x, y, face + 7) * 6) - 3 : 0;
    const pts = [
      p(t, a[0], a[1], z, dzTopo), p(t, b[0], b[1], z, dzTopo),
      p(t, b[0], b[1], z, dzTopo - altura), p(t, meio[0], meio[1], z, dzTopo - altura - j), p(t, a[0], a[1], z, dzTopo - altura),
    ];
    poligono(ctx, pts, face === 1 ? cores[1] : cores[2]);
    if (vazio && tipo === 'pedra') {
      ctx.fillStyle = COR.base[1];
      const q = p(t, meio[0], meio[1], z, dzTopo - altura / 2);
      ctx.fillRect(Math.round(q[0]) - 3, Math.round(q[1]), 6, 1);
    }
  }

  const asset = resolverAsset(cena.bib, esc ? 'escada' : `chao.${tipo}`);
  const topo = p(t, x, y, z);
  if (asset.tipo === 'imagem') {
    const variacao = esc ? ['NE', 'SE', 'SO', 'NO'].indexOf(esc.direcao) : Math.floor(ruido(x, y) * asset.quadros);
    desenharQuadro(ctx, asset, Math.max(0, variacao), topo[0], topo[1], asset.quadro[0] / 2, 0);
    return;
  }

  if (esc) {
    const meio = ((esc.de + esc.para) / 2 - esc.de) * t.alturaNivel;
    poligono(ctx, [p(t, x, y, z, meio), p(t, x + 1, y, z, meio), p(t, x + 1, y + 1, z, meio), p(t, x, y + 1, z, meio)], COR.pedra[0]);
    // hachura: degraus perpendiculares ao sentido da escada
    ctx.strokeStyle = COR.listra;
    ctx.lineWidth = 1;
    const eixoY = esc.direcao === 'NE' || esc.direcao === 'SO';
    for (let f = 0.2; f < 1; f += 0.2) {
      const a = eixoY ? p(t, x, y + f, z, meio) : p(t, x + f, y, z, meio);
      const b = eixoY ? p(t, x + 1, y + f, z, meio) : p(t, x + f, y + 1, z, meio);
      ctx.beginPath();
      ctx.moveTo(Math.round(a[0]) + 0.5, Math.round(a[1]) + 0.5);
      ctx.lineTo(Math.round(b[0]) + 0.5, Math.round(b[1]) + 0.5);
      ctx.stroke();
    }
    return;
  }

  const variacao = (ruido(x, y, 3) - 0.5) * 0.12;
  poligono(ctx, [topo, p(t, x + 1, y, z), p(t, x + 1, y + 1, z), p(t, x, y + 1, z)], sombrear(cores[0], variacao));
  // textura simples
  ctx.fillStyle = sombrear(cores[0], -0.18);
  if (tipo === 'madeira') {
    for (const f of [0.33, 0.66]) {
      const a = p(t, x + f, y + 0.05, z);
      const b = p(t, x + f, y + 0.95, z);
      ctx.beginPath();
      ctx.strokeStyle = sombrear(cores[0], -0.15);
      ctx.moveTo(Math.round(a[0]) + 0.5, Math.round(a[1]) + 0.5);
      ctx.lineTo(Math.round(b[0]) + 0.5, Math.round(b[1]) + 0.5);
      ctx.stroke();
    }
  } else {
    for (let k = 0; k < 3; k++) {
      const q = p(t, x + 0.2 + ruido(x, y, 10 + k) * 0.6, y + 0.2 + ruido(x, y, 20 + k) * 0.6, z);
      ctx.fillRect(Math.round(q[0]), Math.round(q[1]), 2, 1);
    }
  }
}

function sombrear(hex, f) {
  const n = parseInt(hex.slice(1), 16);
  const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => Math.max(0, Math.min(255, Math.round(v * (1 + f)))));
  return `rgb(${c[0]},${c[1]},${c[2]})`;
}

// ---------- Objetos ----------

function desenharPorta(ctx, cena, porta) {
  const { t } = cena;
  const aberta = cena.liberada(porta.sala);
  const asset = resolverAsset(cena.bib, 'porta.dupla');
  const [lx, ly] = porta.lado;
  // borda do tile voltada para a sala
  let a;
  let b;
  if (ly === -1) { a = [porta.x, porta.y]; b = [porta.x + 1, porta.y]; }
  else if (ly === 1) { a = [porta.x, porta.y + 1]; b = [porta.x + 1, porta.y + 1]; }
  else if (lx === -1) { a = [porta.x, porta.y]; b = [porta.x, porta.y + 1]; }
  else { a = [porta.x + 1, porta.y]; b = [porta.x + 1, porta.y + 1]; }
  const z = cena.m.alt[porta.y][porta.x];
  if (asset.tipo === 'imagem') {
    const base = p(t, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z);
    desenharQuadro(ctx, asset, aberta ? 1 : 0, base[0], base[1], asset.quadro[0] / 2, asset.quadro[1]);
    return;
  }
  const alt = 26;
  const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  if (aberta) {
    // batentes apenas, para não esconder o caçador
    for (const q of [a, b]) {
      const pb = p(t, q[0], q[1], z);
      retangulo(ctx, pb[0] - 1, pb[1] - alt, 3, alt, COR.portaEsc);
    }
    const ta = p(t, a[0], a[1], z, alt);
    const tb = p(t, b[0], b[1], z, alt);
    poligono(ctx, [ta, tb, [tb[0], tb[1] + 3], [ta[0], ta[1] + 3]], COR.portaEsc);
    return;
  }
  for (const [q0, q1] of [[a, m], [m, b]]) {
    poligono(ctx, [p(t, q0[0], q0[1], z, alt), p(t, q1[0], q1[1], z, alt), p(t, q1[0], q1[1], z), p(t, q0[0], q0[1], z)], COR.porta, COR.portaEsc);
  }
  const k = p(t, m[0], m[1], z, alt / 2);
  retangulo(ctx, k[0] - 3, k[1], 2, 2, COR.macaneta);
  retangulo(ctx, k[0] + 1, k[1], 2, 2, COR.macaneta);
}

function desenharCadeado(ctx, cena, x, y, z) {
  const c = p(cena.t, x + 0.5, y + 0.5, z, 30);
  const asset = resolverAsset(cena.bib, 'cadeado');
  if (asset.tipo === 'imagem') { desenharQuadro(ctx, asset, 0, c[0], c[1], 8, 8); return; }
  const [cx, cy] = [Math.round(c[0]), Math.round(c[1])];
  ctx.strokeStyle = COR.cadeadoBorda;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy - 4, 4, Math.PI, 0);
  ctx.stroke();
  retangulo(ctx, cx - 6, cy - 4, 12, 10, COR.cadeadoBorda);
  retangulo(ctx, cx - 5, cy - 3, 10, 8, COR.cadeado);
  retangulo(ctx, cx - 1, cy, 2, 3, COR.cadeadoBorda);
}

function desenharBau(ctx, cena, o) {
  const { t } = cena;
  const z = alturaEm(cena.m, o.x, o.y) ?? 0;
  const asset = resolverAsset(cena.bib, 'bau');
  if (asset.tipo === 'imagem') {
    const c = p(t, o.x + 0.5, o.y + 0.5, z);
    desenharQuadro(ctx, asset, 0, c[0], c[1], asset.quadro[0] / 2, asset.quadro[1] - 4);
    return;
  }
  prisma(ctx, t, o.x + 0.22, o.y + 0.25, o.x + 0.78, o.y + 0.75, z, 0, 10, COR.bau);
  prisma(ctx, t, o.x + 0.2, o.y + 0.23, o.x + 0.8, o.y + 0.77, z, 10, 4, [sombrear(COR.bau[0], 0.1), COR.bau[1], COR.bau[2]]);
  const a = p(t, o.x + 0.8, o.y + 0.5, z, 12);
  const b = p(t, o.x + 0.5, o.y + 0.77, z, 12);
  ctx.strokeStyle = COR.faixa;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(Math.round(a[0]), Math.round(a[1]));
  ctx.lineTo(Math.round(a[0]), Math.round(a[1]) + 8);
  ctx.moveTo(Math.round(b[0]), Math.round(b[1]));
  ctx.lineTo(Math.round(b[0]), Math.round(b[1]) + 8);
  ctx.stroke();
  if (o.variante === 'tesouro') {
    const q = p(t, o.x + 0.5, o.y + 0.5, z, 16);
    retangulo(ctx, q[0] - 3, q[1] - 2, 6, 3, COR.faixa);
  }
}

function desenharSelo(ctx, cena, o) {
  const { t } = cena;
  const z = alturaEm(cena.m, o.x, o.y) ?? 0;
  const c = p(t, o.x + o.w / 2, o.y + o.h / 2, z);
  const asset = resolverAsset(cena.bib, 'selo');
  if (asset.tipo === 'imagem') { desenharQuadro(ctx, asset, 0, c[0], c[1], asset.quadro[0] / 2, asset.quadro[1] / 2); return; }
  const rx = (t.w / 2) * o.w * 0.42;
  const ry = (t.h / 2) * o.h * 0.42;
  for (const [f, cor] of [[1, '#7a5f12'], [0.88, '#c9a227'], [0.7, '#1b6b2f'], [0.5, '#2f8a43']]) {
    ctx.beginPath();
    ctx.ellipse(Math.round(c[0]), Math.round(c[1]), Math.round(rx * f), Math.round(ry * f), 0, 0, Math.PI * 2);
    ctx.fillStyle = cor;
    ctx.fill();
  }
  // estrela de cinco pontas, achatada na perspectiva
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? 0.18 : 0.42;
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    ctx.lineTo(Math.round(c[0] + Math.cos(ang) * rx * r), Math.round(c[1] + Math.sin(ang) * ry * r));
  }
  ctx.closePath();
  ctx.fillStyle = COR.macaneta;
  ctx.fill();
}

function desenharMesa(ctx, cena, npc, anim) {
  const { t } = cena;
  const { x, y } = npc.mesa;
  const z = alturaEm(cena.m, x, y) ?? 0;
  const asset = resolverAsset(cena.bib, 'mesa');
  if (asset.tipo === 'imagem') {
    const c = p(t, x + 0.5, y + 0.5, z);
    desenharQuadro(ctx, asset, 0, c[0], c[1], asset.quadro[0] / 2, asset.quadro[1] - 8);
  } else {
    prisma(ctx, t, x + 0.08, y + 0.2, x + 0.92, y + 0.8, z, 0, 12, COR.mesa);
  }
  // dois monitores na borda de trás da mesa, virados para o NPC
  const telas = resolverAsset(cena.bib, 'telas');
  for (const [i, fx] of [[0, 0.3], [1, 0.7]]) {
    const b = p(t, x + fx, y + 0.3, z, 12);
    const [bx, by] = [Math.round(b[0]), Math.round(b[1])];
    retangulo(ctx, bx - 1, by - 3, 2, 3, COR.monitor);
    if (telas.tipo === 'imagem') {
      desenharQuadro(ctx, telas, (anim.quadroTela + i) % telas.quadros, bx, by - 3, 8, 10);
      continue;
    }
    retangulo(ctx, bx - 8, by - 13, 16, 10, COR.monitor);
    const cor = COR.telas[(anim.quadroTela + i * 2) % COR.telas.length];
    retangulo(ctx, bx - 7, by - 12, 14, 8, '#0f1720');
    for (let l = 0; l < 3; l++) {
      const largura = 4 + Math.floor(ruido(l, anim.quadroTela, i) * 9);
      retangulo(ctx, bx - 6, by - 11 + l * 3, largura, 1, cor);
    }
  }
}

// Personagem de placeholder: pés em (fx, fy).
function boneco(ctx, fx, fy, camisa, opcoes = {}) {
  const { sentado = false, braco = 0, espelhar = false, chapeu = false, olharTras = false } = opcoes;
  const x = Math.round(fx);
  const y = Math.round(fy);
  const corpoY = sentado ? y - 22 : y - 28;
  if (!sentado) {
    retangulo(ctx, x - 4, y - 10, 3, 10, '#2d3142');
    retangulo(ctx, x + 1, y - 10, 3, 10, '#2d3142');
  }
  retangulo(ctx, x - 6, corpoY, 12, 14, camisa);
  // braços (digitação alterna 1 px)
  retangulo(ctx, x - 8, corpoY + 2 + braco, 2, 9, camisa);
  retangulo(ctx, x + 6, corpoY + 2 + (1 - braco), 2, 9, camisa);
  retangulo(ctx, x - 5, corpoY - 10, 10, 10, COR.pele);
  retangulo(ctx, x - 5, corpoY - 11, 10, 4, COR.cabelo);
  if (!olharTras) {
    const ox = espelhar ? -2 : 1;
    retangulo(ctx, x + ox - 1, corpoY - 6, 1, 2, COR.contorno);
    retangulo(ctx, x + ox + 2, corpoY - 6, 1, 2, COR.contorno);
  } else {
    retangulo(ctx, x - 5, corpoY - 9, 10, 6, COR.cabelo);
  }
  if (chapeu) {
    retangulo(ctx, x - 8, corpoY - 12, 16, 2, '#5b3a1a');
    retangulo(ctx, x - 5, corpoY - 17, 10, 5, '#5b3a1a');
    retangulo(ctx, x - 5, corpoY - 13, 10, 1, '#c9a227');
  }
}

function desenharNpc(ctx, cena, npc, anim) {
  const { t } = cena;
  const z = alturaEm(cena.m, npc.x, npc.y) ?? 0;
  const pes = p(t, npc.x + 0.5, npc.y + 0.55, z);
  const asset = resolverAsset(cena.bib, `npc.${npc.id}`);
  if (asset.tipo === 'imagem') {
    const base = { digitando: 0, levantado: 2, girando: 4 }[anim.estado];
    const q = anim.estado === 'digitando' ? anim.quadroDigitacao : Math.floor(anim.t * 3) % 2;
    desenharQuadro(ctx, asset, base + q, pes[0], pes[1], asset.quadro[0] / 2, asset.quadro[1]);
    return;
  }
  const camisa = CAMISAS[npc.id] || resolverAsset(null, `npc.${npc.id}`).cor;
  const girando = anim.estado === 'girando';
  const levantado = anim.estado === 'levantado';
  // cadeira
  if (!levantado) {
    retangulo(ctx, Math.round(pes[0]) - 8, Math.round(pes[1]) - 30, 16, 18, COR.cadeira);
    retangulo(ctx, Math.round(pes[0]) - 1, Math.round(pes[1]) - 12, 2, 8, COR.cadeira);
  }
  const giro = girando && Math.floor(anim.t * 3) % 2 === 1;
  boneco(ctx, pes[0], pes[1], camisa, {
    sentado: !levantado,
    braco: anim.estado === 'digitando' ? anim.quadroDigitacao : 0,
    espelhar: giro,
    olharTras: !levantado && !girando,
  });
}

function desenharJogador(ctx, cena) {
  const j = cena.jogador;
  const pes = p(cena.t, j.x + 0.5, j.y + 0.5, j.z);
  const asset = resolverAsset(cena.bib, 'cacador');
  if (asset.tipo === 'imagem') {
    const dir = { SE: 0, SO: 1, NO: 2, NE: 3 }[j.olhar] ?? 0;
    desenharQuadro(ctx, asset, dir * 4 + (j.andando ? j.quadro % 4 : 0), pes[0], pes[1], asset.quadro[0] / 2, asset.quadro[1]);
    return;
  }
  // sombra
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath();
  ctx.ellipse(Math.round(pes[0]), Math.round(pes[1]), 9, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  const passo = j.andando ? (j.quadro % 2) : 0;
  boneco(ctx, pes[0], pes[1] - passo, '#1b6b2f', {
    chapeu: true,
    espelhar: j.olhar === 'SO' || j.olhar === 'NO',
    olharTras: j.olhar === 'NE' || j.olhar === 'NO',
  });
}

function desenharIndicador(ctx, cena, npc, anim) {
  const z = alturaEm(cena.m, npc.x, npc.y) ?? 0;
  const estado = cena.indicador(npc.id);
  const estilo = COR.indicador[estado];
  const alturaCabeca = anim.estado === 'levantado' ? 52 : 46;
  const c = p(cena.t, npc.x + 0.5, npc.y + 0.55, z, alturaCabeca);
  const asset = resolverAsset(cena.bib, 'indicadores');
  const flutua = cena.reduzido ? 0 : Math.round(Math.sin(cena.tempo * 3) * 1.5);
  if (asset.tipo === 'imagem') {
    desenharQuadro(ctx, asset, ['neutro', 'novo', 'concluido'].indexOf(estado), c[0], c[1] + flutua, 8, 16);
    return;
  }
  const f = cena.fonte;
  ctx.font = `bold ${f}px ui-monospace, Consolas, monospace`;
  const largura = Math.max(f + 6, Math.ceil(ctx.measureText(estilo.simbolo).width) + 8);
  const altura = f + 6;
  const x = Math.round(c[0] - largura / 2);
  const y = Math.round(c[1] - altura + flutua);
  retangulo(ctx, x - 1, y - 1, largura + 2, altura + 2, COR.contorno);
  retangulo(ctx, x, y, largura, altura, estilo.fundo);
  poligono(ctx, [[c[0] - 3, y + altura], [c[0] + 3, y + altura], [c[0], y + altura + 4]], estilo.fundo);
  ctx.fillStyle = estilo.texto;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(estilo.simbolo, Math.round(c[0]), Math.round(y + altura / 2 + 1));
}

function desenharRotulo(ctx, cena, sala) {
  const [rx, ry] = sala.rotulo || [sala.x + sala.w / 2, sala.y + sala.h - 1];
  const c = p(cena.t, rx, ry, sala.nivel, -6);
  const texto = cena.nomeSala(sala.id);
  ctx.font = `bold ${cena.fonte}px ui-monospace, Consolas, monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const w = Math.ceil(ctx.measureText(texto).width) + 8;
  const hgt = cena.fonte + 4;
  retangulo(ctx, c[0] - w / 2, c[1] - hgt / 2, w, hgt, 'rgba(17,17,17,0.78)');
  ctx.fillStyle = COR.texto;
  ctx.fillText(texto, Math.round(c[0]), Math.round(c[1]) + 1);
}

function desenharGrade(ctx, cena) {
  const { m, t } = cena;
  ctx.font = '8px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let y = 0; y < m.altura; y++) {
    for (let x = 0; x < m.largura; x++) {
      const z = alturaEm(m, x, y) ?? 0;
      const pts = [p(t, x, y, z), p(t, x + 1, y, z), p(t, x + 1, y + 1, z), p(t, x, y + 1, z)];
      ctx.strokeStyle = temChao(m, x, y) ? 'rgba(255,0,255,0.6)' : 'rgba(255,255,255,0.12)';
      ctx.beginPath();
      pts.forEach(([a, b], i) => (i ? ctx.lineTo(a + 0.5, b + 0.5) : ctx.moveTo(a + 0.5, b + 0.5)));
      ctx.closePath();
      ctx.stroke();
      if (!temChao(m, x, y)) continue;
      const c = p(t, x + 0.5, y + 0.5, z);
      ctx.fillStyle = m.bloqueados.has(`${x},${y}`) ? '#ff5252' : '#ffffff';
      ctx.fillText(String(z), Math.round(c[0]), Math.round(c[1]));
    }
  }
}

/**
 * cena: { m, t, bib, cam, vista, liberada(sala), indicador(npc), anims (Map), jogador,
 *         nomeSala(id), fonte, debug, reduzido, tempo, alvo }
 */
export function desenharCena(ctx, cena) {
  const { m, t, vista } = cena;
  ctx.imageSmoothingEnabled = false;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = COR.fundo;
  ctx.fillRect(0, 0, vista.w, vista.h);
  const ox = Math.round(vista.w / 2 - cena.cam.x);
  const oy = Math.round(vista.h / 2 - cena.cam.y);
  ctx.setTransform(1, 0, 0, 1, ox, oy);

  const visivel = (x, y, z) => {
    const r = tileParaTela(x, y, z, t);
    return r.sx + ox > -t.w && r.sx + ox < vista.w + t.w && r.sy + oy > -t.h * 3 && r.sy + oy < vista.h + t.h * 3;
  };

  const itens = [];
  for (let y = 0; y < m.altura; y++) {
    for (let x = 0; x < m.largura; x++) {
      if (!temChao(m, x, y)) continue;
      const z = m.alt[y][x];
      if (!visivel(x, y, z)) continue;
      itens.push({ k: [x + y, z, 0], f: () => desenharTile(ctx, cena, x, y) });
    }
  }
  for (const o of m.objetos) {
    const z = alturaEm(m, o.x, o.y) ?? 0;
    if (o.tipo === 'selo') itens.push({ k: [o.x + o.y + 0.1, z, 1], f: () => desenharSelo(ctx, cena, o) });
    else itens.push({ k: [o.x + o.y, z, 2], f: () => desenharBau(ctx, cena, o) });
  }
  for (const porta of m.portas.values()) {
    const z = m.alt[porta.y][porta.x];
    const d = porta.x + porta.y + (porta.lado[0] + porta.lado[1] > 0 ? 0.6 : 0);
    itens.push({ k: [d, z, 3], f: () => desenharPorta(ctx, cena, porta) });
  }
  for (const npc of m.npcs) {
    const anim = cena.anims.get(npc.id);
    const z = alturaEm(m, npc.x, npc.y) ?? 0;
    itens.push({ k: [npc.x + npc.y, z, 2], f: () => desenharNpc(ctx, cena, npc, anim) });
    itens.push({ k: [npc.mesa.x + npc.mesa.y, z, 2], f: () => desenharMesa(ctx, cena, npc, anim) });
  }
  const j = cena.jogador;
  itens.push({ k: [j.d, Math.floor(j.z), 4], f: () => desenharJogador(ctx, cena) });

  itens.sort((a, b) => compararProfundidade(a.k, b.k));
  for (const it of itens) it.f();

  // camada de interface: rótulos, cadeados, indicadores e alvo
  for (const s of m.salas) desenharRotulo(ctx, cena, s);
  for (const g of [...m.escadas.values(), ...m.portas.values()]) {
    if (g.sala && !cena.liberada(g.sala)) desenharCadeado(ctx, cena, g.x, g.y, g.de ?? m.alt[g.y][g.x]);
  }
  for (const npc of m.npcs) desenharIndicador(ctx, cena, npc, cena.anims.get(npc.id));
  if (cena.alvo) {
    const z = alturaEm(m, cena.alvo.x, cena.alvo.y) ?? 0;
    const pts = [p(t, cena.alvo.x, cena.alvo.y, z), p(t, cena.alvo.x + 1, cena.alvo.y, z), p(t, cena.alvo.x + 1, cena.alvo.y + 1, z), p(t, cena.alvo.x, cena.alvo.y + 1, z)];
    ctx.strokeStyle = '#f2b705';
    ctx.lineWidth = 1;
    ctx.beginPath();
    pts.forEach(([a, b], i) => (i ? ctx.lineTo(a + 0.5, b + 0.5) : ctx.moveTo(a + 0.5, b + 0.5)));
    ctx.closePath();
    ctx.stroke();
  }
  if (cena.debug) desenharGrade(ctx, cena);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
}

// Retângulo do sprite de um NPC (pixels de arte, coordenadas do mundo), para clique.
export function caixaNpc(m, t, npc) {
  const z = alturaEm(m, npc.x, npc.y) ?? 0;
  const pes = tileParaTela(npc.x + 0.5, npc.y + 0.55, z, t);
  return { x0: pes.sx - 10, x1: pes.sx + 10, y0: pes.sy - 46, y1: pes.sy };
}
