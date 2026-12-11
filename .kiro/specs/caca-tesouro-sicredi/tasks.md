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
- [ ] 13. Publicar no GitHub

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
