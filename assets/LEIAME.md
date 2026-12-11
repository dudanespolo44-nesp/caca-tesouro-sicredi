# Assets de pixel art

O jogo funciona sem nenhum arquivo nesta pasta: o que faltar é desenhado como placeholder colorido.

Para usar uma arte:

1. Salve o PNG no caminho indicado abaixo, em resolução nativa (sem ampliar) e com fundo transparente.
2. Registre o arquivo em `manifest.json`, por exemplo:

```json
{
  "arquivos": {
    "chao.pedra": { "arquivo": "tiles/pedra.png", "quadro": [64, 48], "quadros": 4 }
  }
}
```

As folhas de sprite são horizontais: os quadros ficam lado a lado, todos do mesmo tamanho.

| Chave | Arquivo sugerido | Quadro (px) | Quadros |
|---|---|---|---|
| `chao.pedra` | `tiles/pedra.png` | 64×48 (losango 64×32 + borda) | 1 a 4 variações |
| `chao.madeira` | `tiles/madeira.png` | 64×48 | 1 a 4 |
| `chao.ouro` | `tiles/ouro.png` | 64×48 | 1 a 4 |
| `borda.pedra` | `tiles/borda-pedra.png` | 64×48 | 4 (bordas irregulares) |
| `escada` | `tiles/escada.png` | 64×48 | 4 (NE, SE, SO, NO) |
| `porta.dupla` | `objetos/porta-dupla.png` | 64×64 | 2 (fechada, aberta) |
| `cadeado` | `ui/cadeado.png` | 16×16 | 1 |
| `bau` | `objetos/bau.png` | 32×32 | 2 (fechado, aberto) |
| `selo` | `objetos/selo.png` | 128×64 | 1 |
| `mesa` | `objetos/mesa-duas-telas.png` | 64×48 | 1 |
| `telas` | `objetos/telas.png` | 32×16 | 4 (conteúdo animado) |
| `cacador` | `personagens/cacador.png` | 32×48 | 16 (4 direções × 4 de caminhada) |
| `npc.helena` … `npc.estevao` | `personagens/npc-<id>.png` | 32×48 | 6 (2 digitando, 2 em pé, 2 girando) |
| `indicadores` | `ui/indicadores.png` | 16×16 | 3 ("...", "!", "✓") |

Ponto de ancoragem: tiles e objetos se alinham pelo vértice de cima do losango (centro horizontal do quadro, topo do quadro). Personagens e NPCs se alinham pelos pés (centro horizontal, base do quadro).

Ids dos NPCs: `helena`, `otavio`, `marta`, `bruno`, `rafael`, `camila`, `ana`, `estevao`.
