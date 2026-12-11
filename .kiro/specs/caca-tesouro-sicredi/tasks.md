# Tarefas: Caça ao Tesouro Sicredi

- [x] 1. Estrutura base: `index.html`, `styles.css`, `js/config.js`, `js/dom.js`, `js/i18n-pt.js` (RF1, RNF)
- [x] 2. Dados: `quizzes.json`, `clues.json`, `narrative.json` com placeholders pendentes (RF6, RF7)
- [x] 3. Lógica pura `game.js`: progressão, pontuação, desarme (RF3, RF7, RF9)
- [x] 4. Testes unitários `tests/game.test.mjs` e `tests/tests.html` (24 testes passando)
- [x] 5. `storage.js`: ranking com fallback em memória (RF8)
- [x] 6. `map.js`: mapa em tiles, movimento, bloqueio, BFS (RF2)
- [x] 7. `camera.js` parte 1: desafio 1, simulação e fallback (RF4)
- [x] 8. `camera.js` parte 2: desafios 2 e 3, checklist, foto, texto e caminho alternativo (RF5)
- [x] 9. `quiz.js`: perguntas, feedback e aviso de pendência em dev (RF6)
- [x] 10. `wires.js`: painel, cronômetro, pistas, ajuda e explosão (RF7)
- [x] 11. `main.js`: orquestração, transições, tela final, configurações, narração, área da equipe (RF1, RF2, RF8)
- [x] 12. Verificação: testes unitários e jogo completo no Edge headless (sem erros de console)
- [x] 13. Publicar no GitHub (GitHub Pages: https://dudanespolo44-nesp.github.io/caca-tesouro-sicredi/)

## Versão 2: mapa isométrico, NPCs e conversas

- [x] 14. Regras puras em `game.js`: campo `npc` nas pistas, `caderno`, `falaPendente`, `entregarPistas` dentro de `concluirEtapa`, `pistasDoCaderno`, `fiosDescartados` pelo caderno, `indicadorNpc`, tabela etapa → NPC (RF2a, RF10)
- [x] 15. Testes das regras novas: entrega das pistas pelos NPCs, indicadores em cada ponto da progressão, painel usando só o caderno; ajustar os testes atuais de pistas (critério 7)
- [x] 16. `data/map.json` com as 9 salas em níveis, escadas, portas, baús, selo, mesas e posições dos 8 NPCs; `map.js` novo (validação, grafo, A*, bloqueio por `estaDesbloqueada`) e testes de alcance e bloqueio (RF2, critério 8)
- [x] 17. `iso.js`: projeção tile ↔ tela, ordenação por profundidade, escala inteira, câmera com lerp; testes de ida e volta e de ordenação (RF2.3, RF2.5)
- [x] 18. `assets.js`: manifesto, carga de imagens e placeholders coloridos; teste do fallback; pasta `assets/` com `LEIAME.md` dos tamanhos esperados (RF2.6)
- [x] 19. `render.js`: laço de desenho em Canvas 2D (`imageSmoothingEnabled = false`), chão, bordas, escadas, portas com cadeado, objetos, NPCs, personagem, indicadores, `debugGrid`, pausa com aba oculta (RF2, RNF10)
- [x] 20. `npcs.js`: animação (digitação 2 quadros, telas 2 a 4 quadros, pausas de 20 a 40 s com levantar ou girar), alcance de 1 tile, reduced-motion; testes da máquina de estados com semente (RF2a)
- [x] 21. `dialogo.js`: motor de conversa puro + caixa de diálogo em HTML acessível; testes do motor (pergunta, acerto, erro, pista, aviso de pendência) (RF6, RF6a)
- [x] 22. `data/dialogos.json`: falas dos 8 NPCs por etapa (abertura, acerto, erro, encerramento, concluído, bloqueado), apontando para `quizzes.json` pelo id; ajustar `clues.json` (`npc`) e `narrative.json` (remover textos da tela de quiz, adicionar textos da caixa e do caderno) (RF6, RF10)
- [x] 23. `caderno.js` e botão do caderno na barra superior, com aviso "Nova pista no caderno"; o painel (`wires.js`) passa a ler só o caderno (RF7.3, RF10)
- [x] 24. Integração em `main.js`: entrada (setas, WASD, toque, clique no tile ou no NPC, Enter), conversas abrindo desafios, painel e transições; Cofre ao entrar na sala; remover `js/quiz.js` e o CSS do quiz; lista de salas acessível levando ao NPC (RF2, RF3, critério 9)
- [x] 25. Verificação: testes unitários, partida completa no navegador headless em viewport de celular e de desktop, com e sem a pasta `assets/` (placeholders), sem erros no console; atualizar README (critério 6)
- [ ] 26. Publicar no GitHub Pages depois da sua aprovação

## Assets de pixel art que faltam

Nenhum asset existe ainda. O jogo vai rodar com placeholders até eles chegarem. Tamanhos na resolução nativa (antes da escala 2x ou 3x):

- Chão de pedra (64×32, com borda irregular de até 64×48) e de madeira, de 1 a 4 variações cada.
- Bordas irregulares das plataformas (64×48, 4 orientações).
- Escada hachurada (64×48, 4 direções).
- Porta dupla (64×64, fechada e aberta) e cadeado (16×16).
- Baú decorado (32×32, fechado e aberto).
- Selo circular (128×64).
- Mesa com computador de duas telas (64×48) e conteúdo das telas (32×16, 4 quadros).
- Caçador (32×48, 4 direções × 4 quadros de caminhada).
- 8 NPCs (32×48 cada: 2 quadros digitando, 2 em pé, 2 girando na cadeira): Helena, Otávio, Marta, Bruno, Rafael, Camila, Ana e Estevão.
- Indicadores "...", "!" e "✓" (16×16).

## Textos pendentes de validação (versão 2)

- Quiz 2 (Rafael, Outro Verde) e Quiz 3 (Ana, Excelência CSC): pergunta, alternativas e feedbacks continuam `PENDENTE_VALIDACAO`.
- Todas as falas de `dialogos.json` serão redigidas por mim (apresentação de cada NPC, falas de abertura, encerramento, "já concluído" e "sala bloqueada"). Nenhuma fala trará fatos sobre a Sicredi, o Outro Verde ou o CSC além do que já está no Quiz 1 e nas pistas.
- Nomes e papéis dos NPCs: confirmar se podem coincidir com nomes de colaboradores reais.
- As frases de entrega das pistas (o texto da pista em si já está no enunciado).

## Pendências

### Dependem de validação da equipe Sicredi

- Conteúdo do Quiz 2 (Outro Verde) e Quiz 3 (Excelência CSC): perguntas, alternativas e feedbacks estão como `PENDENTE_VALIDACAO`. Em produção, defina `MODO_DESENVOLVIMENTO: false` só depois de preencher.
- Etiquetas dos fios (`narrative.json`, chave `fios`): o enunciado não liga as pistas a fios específicos. A associação foi inferida (amarelo = "cada associado tem um voto", verde = "o voto depende do valor da cota").
- Textos de transição entre etapas (exceto o exemplo do Desafio 1) e textos de missão dos Desafios 2 e 3: redigidos por mim.
- Perguntas do caminho alternativo (Desafios 2 e 3): reflexivas e de texto livre, sem fatos sobre a Sicredi. Valem 100 pontos pelo envio de ≥ 10 caracteres.

### Decisões em aberto

- "Desafios concluídos (ex.: 5/5)": o jogo conta 4 (Desafios 1, 2, 3 e desarme bem-sucedido). Confirmar a regra.
- A pontuação pode ficar negativa (penalidades não são limitadas a zero) para a soma continuar exata.
- PIN da equipe fica no código-fonte. Não é segurança real: qualquer pessoa pode ler `config.js`. Para uso em evento, um jogador curioso pode conceder o bônus a si mesmo.
- Ranking salva automaticamente o nome e a pontuação no navegador ao chegar ao cofre.

### Não verificado

- Foi testado em Edge headless (viewport de celular, câmera simulada). Faltam testes em celulares reais, Safari/Firefox e com leitor de tela.
- Contraste foi escolhido para ≥ 4,5:1, mas não medido com ferramenta.
- Narração em áudio e efeitos sonoros dependem do navegador e não foram ouvidos.
