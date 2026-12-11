# Design: Caça ao Tesouro Sicredi

## Arquitetura

Aplicação de página única com módulos ES. A lógica de regras fica em `game.js`, que é puro (sem DOM) e por isso testável com `node:test`. A UI monta telas com `createElement`/`textContent` (nunca `innerHTML` com dados do jogador).

```
index.html            casca: topo, telas, diálogos
styles.css            tema, mapa, animações, reduced-motion
js/config.js          flags (MODO_DESENVOLVIMENTO, PIN_EQUIPE, tempos)
js/i18n-pt.js         textos de interface + acesso a narrative.json (n(chave, vars))
js/game.js            ETAPAS, pontuação, progressão, desarme (puro)
js/storage.js         ranking top 10, localStorage com fallback em memória
js/map.js             geração do mapa em tiles, movimento, BFS, render
js/camera.js          câmera, desafio 1 (simulação), desafios 2 e 3 (foto)
js/quiz.js            tela de quiz
js/wires.js           painel de desarme, cronômetro, explosão
js/dom.js             helper h(), foco, narração por voz
js/main.js            orquestração de telas, carga dos dados, configurações
data/quizzes.json  data/clues.json  data/narrative.json
tests/game.test.mjs   node:test (+ tests/tests.html no navegador)
```

## Modelo de estado (`game.js`)

```
{ nome, pontos, concluidas: [ids], acertosQuiz, respostasQuiz: {1:bool},
  bonusCriatividade, ajudaUsada, tentativas, desarmado, desarmeEncerrado,
  caminho: {desafio2:'foto'|'alternativo', desafio3:...},
  inicio, fim, eventos: [{tipo, delta, etapa}] }
```

`pontos` sempre é a soma de `eventos[].delta`. Toda alteração de pontos passa por `aplicar(estado, tipo, delta, etapa)`. Pontos não são limitados a zero, para a soma continuar exata.

## Progressão

`ETAPAS` é uma lista ordenada de 9 ids. `estaDesbloqueada(e, id)` é verdadeira se `ordem === 1` ou a etapa anterior está em `concluidas`. `concluirEtapa` lança erro se a etapa está bloqueada ou repetida. A Recepção é concluída ao tocar a sala. O Painel é concluído no acerto ou na segunda falha. O Cofre é concluído ao entrar.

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

Como `clues.json` não liga as pistas a um fio específico, cada fio tem uma etiqueta em `narrative.json` (`fios`). A pista 3 revela o texto completo (via ajuda) e decide entre amarelo ("Cada associado vale um voto") e verde ("Voto proporcional à cota"). Sem ajuda, a pista 3 aparece truncada (`textoParcial`). As pistas 1 e 2 escurecem automaticamente o vermelho e o azul. **As etiquetas são uma inferência e precisam de validação da equipe Sicredi.**

## Câmera e privacidade

`camera.js` usa `getUserMedia({video, audio:false})`. A captura vai para um `<canvas>` local. Nunca se usa `toDataURL`, `Blob`, `fetch`, `localStorage` ou `URL.createObjectURL`. O desafio 1 apaga o canvas ao fim da animação. Os desafios 2 e 3 apagam o canvas e param a câmera no `cleanup` da etapa. O canvas é preservado só enquanto a etapa estiver ativa. O texto digitado é validado e descartado (não é guardado).

O desafio 1 é uma animação, sem leitura de pixels, sem detecção e sem rede. A interface avisa isso.

## Mapa

Grade de 25x19 tiles: 3x3 salas de 7x5 tiles, ligadas por corredores. Cada sala tem uma porta na parede inferior. Pisar na porta aciona a etapa (se desbloqueada), mostra "bloqueada" (se não) ou "já concluída". Clique em sala ou botão da lista faz BFS pelos corredores. Os botões de direção na tela atendem o toque. Um rótulo `aria-live` anuncia a posição e os avisos.

## Telas e foco

Telas: boas-vindas, pergaminho, mapa, etapa, transição, final. O foco vai para o título da tela ao trocar. Diálogos (`<dialog>`): configurações, privacidade, equipe, ranking.

## Acessibilidade e movimento

- Cores com contraste mínimo de 4,5:1; fios identificados também por texto.
- `prefers-reduced-motion` desliga as animações do pergaminho, do escaneamento, da explosão e das moedas, e deixa só estados estáticos.
- A explosão usa escala e opacidade, sem flashes. O aviso de conteúdo aparece antes do painel.
- A narração usa `speechSynthesis` (pt-BR), desligada por padrão.

## Dados

`quizzes.json`, `clues.json` e `narrative.json` seguem o enunciado. O `clues.json` ganha o campo opcional `textoParcial`. A pista 3 usa `decide: ["amarelo","verde"]` no lugar de `fiosDescartados`.

## Testes

`tests/game.test.mjs` (`node --test tests`) cobre progressão, pontuação, bônus, penalidades, as duas tentativas e o ranking. `tests/tests.html` roda os mesmos casos no navegador.
