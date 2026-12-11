# Design: Caça ao Tesouro Sicredi

## Arquitetura

Aplicação de página única com módulos ES. A lógica de regras fica em `game.js`, que é puro (sem DOM) e por isso testável com `node:test`. A UI monta telas com `createElement`/`textContent` (nunca `innerHTML` com dados do jogador).

```
index.html            casca: topo, telas, caixa de diálogo, diálogos modais
styles.css            tema, caixa de diálogo, animações, reduced-motion
js/config.js          flags (MODO_DESENVOLVIMENTO, debugGrid, PIN_EQUIPE, tempos)
js/i18n-pt.js         textos de interface + acesso a narrative.json (n(chave, vars))
js/game.js            ETAPAS, pontuação, progressão, desarme, pistas, estado dos NPCs (puro)
js/storage.js         ranking top 10, localStorage com fallback em memória
js/iso.js             projeção isométrica, ordenação por profundidade, câmera (puro)
js/map.js             leitura e validação de map.json, grafo de movimento, A*, bloqueios (puro)
js/assets.js          carga de imagens de assets/ e placeholders coloridos
js/render.js          laço de desenho em Canvas 2D (chão, objetos, NPCs, personagem, indicadores)
js/npcs.js            animação dos NPCs (digitação, telas, pausas), alcance de interação
js/dialogo.js         motor de conversa (puro) + caixa de diálogo em HTML
js/caderno.js         caderno do caçador (modal) a partir do estado
js/camera.js          câmera, desafio 1 (simulação), desafios 2 e 3 (foto)
js/wires.js           painel de desarme, cronômetro, explosão
js/dom.js             helper h(), foco, narração por voz
js/mundo.js           tela do mapa: canvas, laço, câmera, movimento, entrada (teclado, toque, clique), lista de salas
js/main.js            orquestração, carga dos dados, conversas, etapas, transições
data/map.json  data/dialogos.json  data/quizzes.json  data/clues.json  data/narrative.json
assets/               pixel art (opcional; ver "Assets e placeholders")
tests/game.test.mjs   node:test (+ tests/tests.html no navegador)
```

`js/quiz.js` é removido. As regras novas (pistas, NPCs, conversa, projeção, movimento) ficam em módulos puros para serem testadas em `node:test`.

## Modelo de estado (`game.js`)

```
{ nome, pontos, concluidas: [ids], acertosQuiz, respostasQuiz: {1:bool},
  bonusCriatividade, ajudaUsada, tentativas, desarmado, desarmeEncerrado,
  caminho: {desafio2:'foto'|'alternativo', desafio3:...},
  caderno: [{id, npc, recebidaEm}],          // pistas recebidas, na ordem
  falaPendente: {npcId: 'pista'|...},         // mensagem nova ainda não ouvida
  inicio, fim, eventos: [{tipo, delta, etapa}] }
```

`pontos` sempre é a soma de `eventos[].delta`. Toda alteração de pontos passa por `aplicar(estado, tipo, delta, etapa)`. Pontos não são limitados a zero, para a soma continuar exata.

## Progressão

`ETAPAS` é uma lista ordenada de 9 ids. `estaDesbloqueada(e, id)` é verdadeira se `ordem === 1` ou a etapa anterior está em `concluidas`. `concluirEtapa` lança erro se a etapa está bloqueada ou repetida. A Recepção é concluída ao fim da conversa com Helena. O Painel é concluído no acerto ou na segunda falha. O Cofre é concluído ao entrar na sala.

O bloqueio físico do mapa usa a mesma regra: um tile de escada ou porta marcado com `sala` só é andável se `estaDesbloqueada(e, sala)`. Assim, o mapa nunca libera uma sala que a lógica considera bloqueada.

## Pistas e caderno

`clues.json` ganha `npc`. A entrega acontece em `concluirEtapa`: ao concluir a etapa em `disponivelApos`, `entregarPistas(e, pistas)` adiciona a pista ao `caderno` (sem duplicar) e marca `falaPendente[npc] = 'pista'`. Como a entrega acontece junto com a conclusão, a pista não se perde se a conversa for interrompida. A fala da pista só limpa `falaPendente`.

O painel lê as pistas apenas de `e.caderno` (`pistasDoCaderno(e, pistas)`). `fiosDescartados` passa a usar o caderno, e não mais a lista de etapas concluídas.

| Pista | NPC | Entregue ao concluir |
|---|---|---|
| p1 (descarta vermelho) | Otávio | `seguranca` (Desafio 1) |
| p2 (descarta azul) | Rafael | `copa` (Quiz 2) |
| p3 (decide amarelo × verde) | Camila | `atendimento` (Desafio 3) |

## Estado dos NPCs

`indicadorNpc(e, npc)` é puro e devolve:

- `'novo'` ("!" amarelo) se `falaPendente[npc]` existe, ou se a etapa do NPC está liberada e não concluída;
- `'concluido'` ("✓" verde) se a etapa está concluída e não há fala pendente;
- `'neutro'` ("..." cinza) nos outros casos. Na prática, são os NPCs de etapas ainda bloqueadas, com quem o caçador ainda não pode ter conversado.

O indicador é recalculado a cada quadro a partir do estado. Não existe estado de indicador guardado à parte.

## Pontuação

| Evento | Pontos |
|---|---|
| Desafio 1 (câmera ou fallback) | +100 |
| Quiz acertado | +100 |
| Desafio 2/3 com foto | +150 |
| Desafio 2/3 alternativo | +100 |
| Bônus criatividade (D2, manual) | +50 |
| Ajuda | -50 (uma vez) |
| Fio errado | -100 |
| Desarme | +200 (+100 sem ajuda) |

## Desarme

`cortarFio(e, fio)`: só o fio `amarelo` acerta. Erro incrementa `tentativas` e aplica -100. Na segunda falha, `desarmeEncerrado = true` e o Painel é concluído sem os +200/+100. `pedirAjuda(e)` cobra -50 uma vez e marca `ajudaUsada`.

Como `clues.json` não liga as pistas a um fio específico, cada fio tem uma etiqueta em `narrative.json` (`fios`). A pista 3 revela o texto completo (via ajuda) e decide entre amarelo ("Cada associado vale um voto") e verde ("Voto proporcional à cota"). Sem ajuda, a pista 3 aparece truncada (`textoParcial`), no painel e no caderno. As pistas 1 e 2 escurecem automaticamente o vermelho e o azul, se estiverem no caderno. **As etiquetas são uma inferência e precisam de validação da equipe Sicredi.**

## Câmera e privacidade

`camera.js` usa `getUserMedia({video, audio:false})`. A captura vai para um `<canvas>` local. Nunca se usa `toDataURL`, `Blob`, `fetch`, `localStorage` ou `URL.createObjectURL`. O desafio 1 apaga o canvas ao fim da animação. Os desafios 2 e 3 apagam o canvas e param a câmera no `cleanup` da etapa. O canvas é preservado só enquanto a etapa estiver ativa. O texto digitado é validado e descartado (não é guardado).

O desafio 1 é uma animação, sem leitura de pixels, sem detecção e sem rede. A interface avisa isso.

## Mapa isométrico

### Formato de `data/map.json`

```
{
  "versao": 1,
  "largura": 32, "altura": 32,              // em tiles
  "tile": { "w": 64, "h": 32, "alturaNivel": 16 },
  "legenda": { ".": null, "p": "pedra", "m": "madeira", "o": "ouro" },
  "camadas": {
    "chao":   [ "pppp..mmm", ... ],   // uma linha de texto por fileira; cada caractere é um tile (legenda)
    "altura": [ "0000..111", ... ]    // nível inteiro por tile ("." onde não há chão)
  },
  "escadas":    [{ "x": 5, "y": 9, "de": 0, "para": 1, "direcao": "NE", "sala": "seguranca" }],
  "portas":     [{ "x": 7, "y": 4, "sala": "cooperativismo", "tipo": "dupla" }],
  "obstaculos": [{ "x": 3, "y": 3, "tipo": "bau" }, { "x": 15, "y": 15, "tipo": "selo", "w": 2, "h": 2 }],
  "salas": [{ "id": "recepcao", "x": 2, "y": 2, "w": 6, "h": 5, "nivel": 0, "rotulo": [4, 1] }],
  "npcs":  [{ "id": "helena", "sala": "recepcao", "x": 4, "y": 3, "olhar": "SO",
              "mesa": { "x": 4, "y": 2 } }],
  "inicio": { "x": 3, "y": 12 }
}
```

`map.js` valida o arquivo ao carregar: as 9 salas existem, cada NPC fica dentro da sua sala, as camadas têm o tamanho declarado, toda escada liga níveis vizinhos e toda sala tem pelo menos uma escada ou porta marcada com o seu id. Um erro de validação aparece na tela com a mensagem e o campo inválido.

### Projeção e profundidade (`iso.js`)

- Tela a partir do tile: `sx = (x - y) * w/2`, `sy = (x + y) * h/2 - z * alturaNivel`.
- Tile a partir da tela (clique): inverte a projeção, testando do nível mais alto para o mais baixo e ficando com o primeiro tile cujo losango contém o ponto.
- Ordem de desenho: chave `(x + y, z, camada)`, crescente. Objetos com mais de um tile usam o canto de maior `x + y`.

### Movimento

- Vizinhos em 4 direções da grade. As setas seguem os eixos da tela: ↑ = NE (y-1), → = SE (x+1), ↓ = SO (y+1), ← = NO (x-1). Os botões de direção na tela mostram setas diagonais coerentes.
- Um passo é válido se o tile de destino tem chão, não tem obstáculo nem NPC nem mesa, e tem a mesma altura do tile atual. A exceção é a escada, que aceita entrar e sair pelos dois níveis que liga.
- Escada ou porta marcada com `sala` só é andável se `estaDesbloqueada(e, sala)`. Bloqueada, mostra cadeado e o aviso "[Sala] está bloqueada".
- Clique ou toque num tile usa A* (heurística de Manhattan) sobre esse grafo. O personagem anda 1 tile a cada 120 ms, com interpolação.
- Entrar na sala do Cofre conclui a etapa final, se estiver liberada.

### Câmera e escala

- Escala inteira em pixels do dispositivo: `escala = max(1, min(4, floor(min(larguraDispositivo / 320, alturaDispositivo / 200))))`, em que `larguraDispositivo = larguraCss × devicePixelRatio`. O canvas usa resolução interna `larguraDispositivo / escala`, é desenhado com `imageSmoothingEnabled = false` e ampliado por CSS com `image-rendering: pixelated`. Cada pixel da arte vira um bloco exato de 2×2 ou 3×3 pixels da tela (1×1 só em telas pequenas de densidade 1).
- A câmera centraliza o personagem com amortecimento (lerp de 0,15 por quadro), limitada às bordas do mapa. As posições são arredondadas para pixels inteiros antes de desenhar.
- `CONFIG.debugGrid = true` desenha o contorno de todos os losangos, as alturas e os tiles bloqueados.

### Laço de desenho

`requestAnimationFrame`, com `dt` limitado a 100 ms. O laço pausa com `document.hidden` ou quando o mapa está oculto. Com `prefers-reduced-motion`, a câmera não amortece e os NPCs ficam parados.

## Assets e placeholders

`assets.js` carrega só as imagens listadas em `assets/manifest.json`. Assim, um asset que ainda não existe não gera requisição 404 (que o navegador mostraria como erro no console). Cada chave tem uma cor de placeholder no código. Se `Image` falhar (`onerror`) ou a chave não estiver no manifesto, o desenho usa um placeholder gerado em canvas: losango colorido para chão, prisma para obstáculos, retângulo com contorno para NPCs e personagem, e um rótulo curto no modo `debugGrid`. A falha é registrada uma vez com `console.info` (não é erro) e o jogo segue normalmente.

Manifesto inicial (sprites em folhas horizontais, quadros de largura fixa):

| Chave | Arquivo | Tamanho do quadro | Quadros |
|---|---|---|---|
| chao.pedra | `assets/tiles/pedra.png` | 64×32 (+ borda até 64×48) | 1 a 4 variações |
| chao.madeira | `assets/tiles/madeira.png` | 64×32 | 1 a 4 |
| borda.pedra | `assets/tiles/borda-pedra.png` | 64×48 | 4 (bordas irregulares) |
| escada | `assets/tiles/escada.png` | 64×48 | 4 (uma por direção) |
| porta.dupla | `assets/objetos/porta-dupla.png` | 64×64 | 2 (fechada, aberta) |
| cadeado | `assets/ui/cadeado.png` | 16×16 | 1 |
| bau | `assets/objetos/bau.png` | 32×32 | 2 (fechado, aberto) |
| selo | `assets/objetos/selo.png` | 128×64 | 1 |
| mesa | `assets/objetos/mesa-duas-telas.png` | 64×48 | 1 |
| telas | `assets/objetos/telas.png` | 32×16 | 4 (conteúdo animado) |
| cacador | `assets/personagens/cacador.png` | 32×48 | 4 direções × 4 quadros de caminhada |
| npc.[id] | `assets/personagens/npc-[id].png` | 32×48 | 2 digitando + 2 em pé + 2 girando |
| indicadores | `assets/ui/indicadores.png` | 16×16 | 3 ("...", "!", "✓") |

Os indicadores também são desenhados como texto sobre um balão quando o asset falta, com as cores definidas (cinza #6b6b6b, amarelo #f2b705 com contorno escuro, verde #1b6b2f).

## NPCs (`npcs.js`)

Cada NPC tem uma pequena máquina de estados: `digitando` → (após 20 a 40 s sorteados) `levantado` ou `girando` por 2 a 4 s → `digitando`. A digitação alterna 2 quadros a cada 250 ms. As telas trocam de quadro a cada 400 ms, de forma independente. O sorteio usa um gerador com semente por NPC, para os testes serem reprodutíveis.

`alcanceNpc(posCacador, npc)`: verdadeiro se `max(|dx|, |dy|) <= 1` e as alturas são iguais. Enter interage com o NPC ao alcance (se houver mais de um, o que o personagem está olhando). Clique ou toque no NPC fora do alcance leva o personagem ao tile livre mais próximo dele e abre a conversa ao chegar.

## Conversas (`dialogo.js` e `data/dialogos.json`)

### Formato

```
{
  "marta": {
    "nome": "Marta",
    "cooperativismo": {
      "abertura": [ { "fala": "Olá, {nome}! ..." }, { "pergunta": "q1" } ],
      "acerto":   [ { "feedback": "acerto" } ],
      "erro":     [ { "feedback": "erro" }, { "fala": "..." } ],
      "concluido":[ { "fala": "Já conferimos sua senha. Siga em frente!" } ]
    },
    "bloqueado": [ { "fala": "..." } ]
  },
  "otavio": {
    "seguranca": {
      "abertura":   [ { "fala": "..." }, { "acao": "desafio1" } ],
      "encerramento": [ { "fala": "..." }, { "pista": "p1" } ],
      "concluido":  [ { "fala": "..." } ]
    }
  }
}
```

Tipos de passo: `fala` (texto com variáveis), `pergunta` (id em `quizzes.json`), `feedback` (`acerto` ou `erro`, que usa `feedbackAcerto`/`feedbackErro` do quiz), `acao` (abre `desafio1`, `desafioFoto`, `painel` ou conclui `recepcao`), `pista` (fala o texto da pista e limpa `falaPendente`) e `resumoQuiz` (a frase "Você respondeu corretamente X de 3", usada por Ana).

### Motor

`criarConversa(roteiro, contexto)` devolve um iterador puro: `atual()` mostra o passo corrente, `responder(indice)` registra a resposta da pergunta e escolhe o ramo `acerto` ou `erro`, e `avancar()` vai ao próximo passo. Ele não toca no DOM e é testado em `node:test`. A UI (`caixaDialogo`) só desenha o passo corrente e chama o motor.

### Fluxo de cada tipo de etapa

- Recepção (Helena): `abertura` → `acao: recepcao` (conclui) → transição narrativa.
- Quiz (Marta, Rafael, Ana): `abertura` com `pergunta` → ramo `acerto` ou `erro` → registra o quiz (conclui) → no Quiz 2, `pista: p2`; no Quiz 3, `resumoQuiz` → transição narrativa.
- Desafio com câmera (Otávio, Bruno, Camila): `abertura` → `acao` abre a tela do desafio (a mesma de hoje, em sobreposição). Ao concluir, volta ao mapa e abre `encerramento` (com `pista: p1` para Otávio e `pista: p3` para Camila) → transição narrativa.
- Desarme (Estevão): `abertura` → aviso de conteúdo → painel. Ao encerrar, `encerramento` → transição.

O aviso de conteúdo pendente aparece na caixa quando o passo corrente é `pergunta` ou `feedback` de um quiz com `status: PENDENTE_VALIDACAO` e `CONFIG.MODO_DESENVOLVIMENTO` é `true`.

## Telas e foco

Telas: boas-vindas, pergaminho, mapa (canvas + caixa de diálogo), desafio (sobreposição para câmera e painel), transição, final. Não existe mais tela de quiz. O foco vai para o título da tela ao trocar e, com a caixa de diálogo aberta, para o primeiro controle dela. Diálogos modais (`<dialog>`): configurações, privacidade, equipe, ranking e caderno.

## Acessibilidade e movimento

- Cores com contraste mínimo de 4,5:1; fios identificados também por texto.
- O canvas tem `role="img"` e `aria-label`. Uma região `aria-live` descreve a sala atual, o NPC ao alcance e os avisos de bloqueio. A lista de salas leva o personagem até a sala ou o NPC por A*, para quem não usa o canvas.
- Os indicadores dos NPCs não dependem só da cor: cada um tem um símbolo diferente.
- `prefers-reduced-motion` desliga as animações do pergaminho, do escaneamento, da explosão e das moedas, e deixa só estados estáticos.
- A explosão usa escala e opacidade, sem flashes. O aviso de conteúdo aparece antes do painel.
- A narração usa `speechSynthesis` (pt-BR), desligada por padrão.

## Dados

`quizzes.json`, `clues.json` e `narrative.json` seguem o enunciado. O `clues.json` ganha o campo opcional `textoParcial` e o campo `npc`. A pista 3 usa `decide: ["amarelo","verde"]` no lugar de `fiosDescartados`. `map.json` e `dialogos.json` seguem os formatos acima. `narrative.json` perde as telas de quiz e ganha os textos de interface da caixa de diálogo e do caderno.

## Testes

`tests/game.test.mjs` (`node --test tests`) cobre:

- progressão, pontuação, bônus, penalidades, as duas tentativas e o ranking (casos atuais);
- entrega das pistas: cada uma só entra no caderno ao concluir a etapa certa, pelo NPC certo, uma única vez; o painel usa só o caderno; a interrupção da conversa não perde a pista;
- indicadores dos NPCs em cada ponto da progressão ("...", "!", "✓");
- motor de conversa: pergunta → acerto/erro → registro do quiz; erro não bloqueia; o aviso de pendência sai só em modo desenvolvimento;
- mapa: `map.json` válido, todas as salas alcançáveis com tudo liberado, cada sala inalcançável enquanto a anterior estiver pendente, escadas só ligam níveis vizinhos;
- projeção isométrica (ida e volta tile ↔ tela) e ordenação por profundidade;
- placeholders: o manifesto de assets resolve para um placeholder quando a imagem falha.

`tests/tests.html` roda os mesmos casos no navegador.
