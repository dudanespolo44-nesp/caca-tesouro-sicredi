# Caça ao Tesouro Sicredi

Jogo educativo em um mapa isométrico em pixel art, estilo RPG, ambientado num escritório. O caçador conversa com oito NPCs, enfrenta desafios de câmera, responde perguntas nas conversas, junta pistas no caderno e desarma um painel antes de chegar ao cofre. HTML, CSS e JavaScript puros, sem build e sem backend.

Versão publicada: https://dudanespolo44-nesp.github.io/caca-tesouro-sicredi/

## Como rodar

```
npx serve .
```

Abra o endereço mostrado. O jogo precisa de um servidor estático (módulos ES e `fetch` dos JSON não funcionam em `file://`).

## Testes

```
npm test
```

Ou abra `tests/tests.html` por um servidor estático.

## Como jogar

- Setas ou WASD: andar (↑ sobe à direita, ← sobe à esquerda). No celular, use os botões de direção.
- Enter ou 💬: conversar com quem estiver ao seu lado.
- Clique ou toque no chão para andar até lá, ou numa pessoa para ir conversar com ela.
- A lista "Ir até uma sala", abaixo do mapa, leva o caçador até a sala. Ela também permite jogar sem enxergar o mapa.

## Dados e arte

- `data/map.json`: layout do mapa (chão, alturas, escadas, portas, objetos, salas e NPCs).
- `data/dialogos.json`: falas de cada NPC, por etapa.
- `data/quizzes.json`, `data/clues.json`, `data/narrative.json`: perguntas, pistas e textos.
- `assets/`: pixel art. Sem arquivos, o jogo usa placeholders coloridos. Veja `assets/LEIAME.md`.

## Configuração

`js/config.js`:

- `MODO_DESENVOLVIMENTO`: `true` mostra o aviso de conteúdo pendente (Quiz 2 e 3). Use `false` em produção.
- `debugGrid`: `true` desenha o grid isométrico, as alturas e os tiles bloqueados.
- `PIN_EQUIPE`: PIN da Área da equipe (bônus de criatividade). Fica visível no código.

## Privacidade

A câmera é usada só em memória (canvas). Nenhuma imagem é enviada, gravada em disco ou salva em localStorage. O Desafio 1 é uma simulação visual, sem reconhecimento facial. O ranking guarda apenas nome, pontuação e data, neste navegador.

## Pendências

Veja a lista ao final de `.kiro/specs/caca-tesouro-sicredi/tasks.md`.
