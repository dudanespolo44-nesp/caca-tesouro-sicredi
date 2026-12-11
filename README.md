# Caça ao Tesouro Sicredi

Jogo educativo de navegação em mapa (estilo RPG) dentro de um escritório, com desafios de câmera, quizzes e painel de desarme. HTML, CSS e JavaScript puros, sem build e sem backend.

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

## Configuração

`js/config.js`:

- `MODO_DESENVOLVIMENTO`: `true` mostra o aviso de conteúdo pendente (Quiz 2 e 3). Use `false` em produção.
- `PIN_EQUIPE`: PIN da Área da equipe (bônus de criatividade). Troque antes de usar em evento.

## Privacidade

A câmera é usada só em memória (canvas). Nenhuma imagem é enviada, gravada em disco ou salva em localStorage. O Desafio 1 é uma simulação visual, sem reconhecimento facial. O ranking guarda apenas nome, pontuação e data, neste navegador.

## Pendências

Veja a lista ao final de `.kiro/specs/caca-tesouro-sicredi/tasks.md`.
