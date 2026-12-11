// Sprites de pixel art desenhados em CSS (box-shadow), sem arquivos de imagem.
// Cada caractere do desenho é um pixel; "." é transparente.

const PALETA = {
  o: '#2a1a0a', // contorno
  m: '#a86f36', // madeira
  M: '#7a4f24', // madeira escura
  y: '#f2c94c', // ouro
  Y: '#ffe58a', // ouro claro
  d: '#000000', // fechadura
  v: '#3ccf5a', // verde
  V: '#1f8f3a', // verde escuro
  r: '#ff5a4f', // vermelho
  l: '#ff9f1c', // laranja
  w: '#ffffff', // branco
  p: '#e8d3a2', // pergaminho
  P: '#bfa06a', // pergaminho escuro
};

export const SPRITES = {
  bau: [
    '....oooooooo....',
    '..oommmmmmmmoo..',
    '.ommMmmmmmmMmmo.',
    '.ommmmmmmmmmmmo.',
    'oyyyyyyyyyyyyyyo',
    'oyyyyyyddyyyyyyo',
    'ommmmmmddmmmmmmo',
    'ommMmmmyymmmMmmo',
    'ommmmmmmmmmmmmmo',
    'ommMmmmmmmmmMmmo',
    'oyyyyyyyyyyyyyyo',
    '.oooooooooooooo.',
  ],
  bauAberto: [
    '..oooooooooooo..',
    '.ommmmmmmmmmmmo.',
    '.oyyyyyyyyyyyyo.',
    '.oooooooooooooo.',
    '..YyYyYYyYyYyY..',
    '.YyYYyYyyYYyYyY.',
    'oyyyyyyyyyyyyyyo',
    'ommmmmmddmmmmmmo',
    'ommMmmmyymmmMmmo',
    'ommmmmmmmmmmmmmo',
    'oyyyyyyyyyyyyyyo',
    '.oooooooooooooo.',
  ],
  moeda: [
    '.oooo.',
    'oyYYyo',
    'oYyyYo',
    'oYyyYo',
    'oyYYyo',
    '.oooo.',
  ],
  boom: [
    '.....r......',
    '..r..lr..r..',
    '...rlyl.rl..',
    '.r.lyYylyl..',
    '..lyYwYYyl.r',
    'rlyYwwwYyl..',
    '..lyYwwYylr.',
    '.rlyyYYyl...',
    '..r.lyylr.r.',
    '...r.lr.....',
    '.r....r..r..',
    '............',
  ],
  mapa: [
    'PPPPPPPPPPPPPPPP',
    'PppppppppppppppP',
    'Pppvvpppppppppp',
    'PppvVvpppprpprpP',
    'PpppvppppppprppP',
    'PppppppppprpprpP',
    'PpppppVvpppppppP',
    'PppppvVVvpppppp',
    'PppppppppppppppP',
    'PPPPPPPPPPPPPPPP',
  ],
};

/**
 * Cria um sprite decorativo (aria-hidden). escala = tamanho do pixel em px CSS.
 */
export function spritePixel(nome, escala = 4, classe = '') {
  const linhas = SPRITES[nome];
  const largura = Math.max(...linhas.map((l) => l.length));
  const sombras = [];
  linhas.forEach((linha, y) => {
    [...linha].forEach((c, x) => {
      const cor = PALETA[c];
      if (cor) sombras.push(`${x * escala}px ${y * escala}px 0 ${cor}`);
    });
  });
  const caixa = document.createElement('div');
  caixa.className = `sprite-pixel ${classe}`.trim();
  caixa.setAttribute('aria-hidden', 'true');
  caixa.style.width = `${largura * escala}px`;
  caixa.style.height = `${linhas.length * escala}px`;
  const ponto = document.createElement('div');
  ponto.className = 'sprite-pixel-ponto';
  ponto.style.width = `${escala}px`;
  ponto.style.height = `${escala}px`;
  ponto.style.boxShadow = sombras.join(',');
  caixa.append(ponto);
  return caixa;
}
