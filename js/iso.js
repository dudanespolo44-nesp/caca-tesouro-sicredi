// Projeção isométrica, profundidade, escala e câmera. Módulo puro (sem DOM).
// Coordenadas de grade (x, y) com altura z (nível inteiro). (x, y) é o vértice de cima do losango.

export function tileParaTela(x, y, z, t) {
  return { sx: (x - y) * (t.w / 2), sy: (x + y) * (t.h / 2) - z * t.alturaNivel };
}

/**
 * Converte um ponto da tela no tile clicado.
 * alturaEm(x, y) devolve o nível do tile ou null se não houver chão.
 * Testa do nível mais alto para o mais baixo e fica com o primeiro losango que contém o ponto.
 */
export function telaParaTile(sx, sy, t, alturaEm, zMax) {
  for (let z = zMax; z >= 0; z--) {
    const a = (sy + z * t.alturaNivel) / (t.h / 2);
    const b = sx / (t.w / 2);
    const x = Math.floor((a + b) / 2);
    const y = Math.floor((a - b) / 2);
    if (alturaEm(x, y) === z) return { x, y, z };
  }
  return null;
}

// Ordem de desenho: (x + y), depois altura, depois camada.
export function chaveProfundidade(x, y, z, camada = 0) {
  return [x + y, z, camada];
}

export function compararProfundidade(a, b) {
  for (let i = 0; i < 3; i++) if (a[i] !== b[i]) return a[i] - b[i];
  return 0;
}

// Escala inteira em pixels do dispositivo: cada pixel da arte vira um bloco de s×s.
export function escolherEscala(larguraDispositivo, alturaDispositivo) {
  const s = Math.floor(Math.min(larguraDispositivo / 320, alturaDispositivo / 200));
  return Math.max(1, Math.min(4, s));
}

// Limites do mapa em pixels de arte.
export function limitesMapa(largura, altura, zMax, t) {
  return {
    minX: -altura * (t.w / 2),
    maxX: largura * (t.w / 2),
    minY: -zMax * t.alturaNivel - 64,
    maxY: (largura + altura) * (t.h / 2) + 32,
  };
}

// Câmera com amortecimento, limitada ao mapa. Devolve a nova posição (centro da vista).
export function seguirCamera(cam, alvo, fator, vista, lim) {
  let x = cam.x + (alvo.x - cam.x) * fator;
  let y = cam.y + (alvo.y - cam.y) * fator;
  const meiaW = vista.w / 2;
  const meiaH = vista.h / 2;
  x = (lim.maxX - lim.minX) <= vista.w ? (lim.minX + lim.maxX) / 2 : Math.min(Math.max(x, lim.minX + meiaW), lim.maxX - meiaW);
  y = (lim.maxY - lim.minY) <= vista.h ? (lim.minY + lim.maxY) / 2 : Math.min(Math.max(y, lim.minY + meiaH), lim.maxY - meiaH);
  return { x, y };
}
