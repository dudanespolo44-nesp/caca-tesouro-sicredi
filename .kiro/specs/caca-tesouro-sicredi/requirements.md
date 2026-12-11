# Requisitos: Caça ao Tesouro Sicredi

Jogo web educativo, estilo RPG de mapa, ambientado em um escritório. HTML, CSS e JavaScript puros (ES2020+), sem backend, sem framework e sem build obrigatório. Todos os textos visíveis em português do Brasil.

## Glossário

- **Etapa**: cada uma das 9 salas da progressão (Recepção, Segurança, Cooperativismo, Sala de Reuniões, Copa, Sala de Atendimento, Sala do CSC, Sala do Painel, Cofre).
- **Estado**: objeto em memória com nome, pontos, etapas concluídas e flags do desarme.
- **Modo desenvolvimento**: flag `MODO_DESENVOLVIMENTO` em `js/config.js`.
- **Tile isométrico**: losango de 64×32 px (proporção 2:1) na resolução nativa da arte.
- **NPC**: personagem não jogável, sentado a uma mesa com computador de duas telas, responsável por uma etapa.
- **Caderno do caçador**: lista das pistas recebidas dos NPCs, aberta pela barra superior.
- **Conversa**: sequência de falas de um NPC numa caixa de diálogo, com opções de resposta quando houver pergunta.

## RF1. Tela de boas-vindas

1. A tela exibe o título "Bem-vindo, caçador!" e um texto introdutório sobre o tesouro escondido no escritório.
2. O campo "Digite seu nome" é obrigatório e aceita no máximo 20 caracteres.
3. Se o campo estiver vazio (ou só com espaços) ao clicar em "Avançar", o sistema exibe "Todo caçador precisa de um nome! Qual é o seu?" e não avança.
4. O nome é exibido nas telas seguintes (barra superior, mensagens de sucesso, tela final).

## RF2. Mapa isométrico em pixel art

1. Após o nome, é exibida uma transição de cerca de 3 segundos (pergaminho se desenrolando), que pode ser pulada por botão ou tecla (Enter, Espaço ou Esc).
2. A tela central é um mapa isométrico em pixel art, estilo RPG, com as 9 salas em plataformas de níveis diferentes, ligadas por escadas e portas. O cenário tem baús decorados e um selo circular. Referência visual: plataformas de pedra com bordas irregulares, escadas hachuradas, portas duplas e baús decorados.
3. A renderização usa Canvas 2D com `imageSmoothingEnabled = false`, escala inteira (2x ou 3x, a maior que couber na tela, mínimo 1x), tiles de 64×32 px (2:1) e ordenação por profundidade (x + y, com a altura como desempate).
4. O layout vem de `data/map.json`: camadas de chão, altura por tile, escadas, obstáculos, posições das salas e dos NPCs. Nenhum layout fica fixo no código.
5. Uma câmera segue o personagem. O grid isométrico só aparece com a flag `debugGrid` em `js/config.js`.
6. Os assets de pixel art ficam em `assets/`. Se algum asset faltar ou falhar ao carregar, o jogo desenha um placeholder colorido no lugar e continua funcionando, sem erro no console.
7. O personagem se move por setas do teclado (e WASD), botões de direção na tela (toque) ou clique/toque num tile (caminho automático). Só muda de nível pelas escadas.
8. A escada (ou porta) de entrada de cada sala fica bloqueada, com cadeado visível, até a etapa anterior ser concluída. Existe também uma lista de salas em botões, para acessibilidade.
9. A barra superior mostra nome, pontuação (tempo real), "progresso: X/9 etapas" e o botão do caderno do caçador.

## RF3. Progressão

1. A ordem é fixa: Recepção, Segurança, Cooperativismo, Reuniões, Copa, Atendimento, CSC, Painel, Cofre.
2. Cada sala só é liberada quando a etapa anterior está concluída. Nenhuma etapa pode ser pulada nem concluída duas vezes.
3. Cada conclusão exibe uma transição narrativa de `data/narrative.json`. Após o Desafio 1: "Credencial aceita. Antes de avançar, o painel da Sala de Cooperativismo exige uma senha."
4. Cada etapa, exceto o Cofre, começa ao conversar com o NPC da sala:

| Ordem | Sala | NPC | Etapa |
|---|---|---|---|
| 1 | Recepção | Helena | Boas-vindas (concluída ao fim da conversa) |
| 2 | Segurança | Otávio | Desafio 1 |
| 3 | Cooperativismo | Marta | Quiz 1 |
| 4 | Sala de Reuniões | Bruno | Desafio 2 |
| 5 | Copa | Rafael | Quiz 2 |
| 6 | Sala de Atendimento | Camila | Desafio 3 |
| 7 | Sala do CSC | Ana | Quiz 3 |
| 8 | Sala do Painel | Estevão | Desarme |
| 9 | Cofre | (sem NPC) | Tela final, ao entrar na sala |

## RF2a. NPCs

1. São 8 NPCs, um por sala, exceto o Cofre (ver tabela do RF3).
2. Cada NPC fica sentado a uma mesa com computador de duas telas.
3. Animação: digitação em 2 quadros; as telas mostram conteúdo animado em 2 a 4 quadros; a cada 20 a 40 segundos (intervalo sorteado), o NPC faz uma pausa e se levanta ou gira na cadeira, depois volta a digitar.
4. Indicador sobre o NPC:
   - "..." cinza: o caçador ainda não conversou com ele e não há nada novo;
   - "!" amarelo: há mensagem nova (a etapa do NPC está liberada e não concluída, ou há uma pista a entregar);
   - "✓" verde: a etapa do NPC foi concluída e não há nada pendente.
5. O indicador muda na hora em que o progresso muda.
6. A interação acontece com Enter, toque ou clique quando o caçador está a até 1 tile do NPC (8 vizinhos, mesmo nível). Fora desse alcance, clicar no NPC leva o caçador até ele.
7. NPC de sala bloqueada não pode ser alcançado. NPC de etapa concluída responde com uma fala curta de "já concluído".
8. Com `prefers-reduced-motion`, as animações dos NPCs ficam paradas no primeiro quadro.

## RF4. Desafio 1: credencial facial (simulação)

0. O desafio começa pela conversa com Otávio, que abre a tela da câmera.
1. Narrativa de entrada em painel vermelho: "ACESSO RESTRITO: Identidade não reconhecida", com a instrução de gerar a credencial.
2. Botão "Ativar câmera", moldura circular com guia, contagem 3, 2, 1 e captura.
3. Animação de escaneamento de 4 s com os textos "Mapeando traços...", "Gerando credencial...", "Verificando...".
4. É apenas uma simulação visual. O sistema NÃO faz reconhecimento facial, biometria, comparação ou detecção de características, e NÃO envia imagens a nenhum serviço.
5. A imagem capturada é descartada ao fim da animação. Nada é gravado em disco, localStorage ou rede.
6. Sucesso: "Credencial gerada com sucesso, [Nome]! Bem-vindo à equipe de segurança do escritório." e +100 pontos.
7. Se a câmera for negada ou indisponível: "Sem câmera? Sem problema. Um agente de segurança pode registrar sua credencial manualmente." com botão "Continuar", e os 100 pontos são concedidos.

## RF5. Desafios 2 e 3: fotos de pessoas

0. O Desafio 2 começa pela conversa com Bruno e o Desafio 3, pela conversa com Camila. Cada conversa abre o fluxo de foto abaixo.
1. Desafio 2: pilar "Gestão democrática" (uma pessoa, um voto). A ata sumiu e é preciso registrar uma testemunha.
2. Desafio 3: pilar "Interesse pela comunidade". Um mapa rasgado, e é preciso achar quem contribui com a comunidade.
3. Fluxo: instrução, checklist (duas caixas obrigatórias: "Pedi permissão para fotografar." e "A pessoa concordou."), captura, texto, pergunta extra (só Desafio 3), conclusão.
4. A câmera só é ativada depois que as duas caixas estiverem marcadas.
5. Texto obrigatório: "Descreva em uma frase por que essa pessoa representa [o pilar]." com mínimo de 10 caracteres. No Desafio 3 há a pergunta extra "Como essa pessoa contribui para a comunidade?" (mínimo de 10 caracteres).
6. Pontuação: 150 por desafio. No Desafio 2, +50 de criatividade, atribuído manualmente pela equipe (nunca automático).
7. Caminho alternativo, sem foto: uma pergunta de cultura cooperativa em texto livre, valendo 100 pontos. Está disponível na instrução, no checklist e na captura, e é oferecido quando a câmera falha.
8. Privacidade: a foto fica só na memória (canvas) e é descartada ao sair da etapa. Um aviso de privacidade aparece antes da primeira câmera da sessão.

## RF6. Quizzes como conversas

1. Não existe tela de quiz. A interface antiga (cards de pergunta e tela de feedback separada) é removida.
2. São 3 quizzes, com uma pergunta cada: Quiz 1 com Marta, Quiz 2 com Rafael e Quiz 3 com Ana.
3. A pergunta é uma fala do NPC na caixa de diálogo. As 4 alternativas aparecem como opções de resposta dentro da mesma caixa.
4. O feedback de acerto ou de erro é a resposta seguinte do NPC, com a frase explicativa. No erro, o NPC também diz qual era a alternativa correta.
5. Acerto: +100. Erro: 0 ponto, e a conversa segue. Erro nunca bloqueia.
6. As falas dos NPCs ficam em `data/dialogos.json`, com chave por NPC e por etapa.
7. A pergunta, as alternativas, o índice correto e os feedbacks continuam em `data/quizzes.json` (id, quiz, status, pergunta, alternativas, indiceCorreto, feedbackAcerto, feedbackErro). A fala da pergunta em `dialogos.json` aponta para o quiz pelo id. Assim o conteúdo educativo tem uma única fonte e um único status de validação.
8. Quiz 1 (Marta) é completo, conforme o enunciado. Quiz 2 (Rafael) e Quiz 3 (Ana) são placeholders com `"status": "PENDENTE_VALIDACAO"`, sem fatos inventados.
9. Em modo desenvolvimento, a caixa de diálogo mostra um aviso visível quando a fala usa conteúdo pendente. Em produção o aviso fica oculto.
10. Ao fim da conversa do Quiz 3, Ana diz: "O cofre se abriu! Você respondeu corretamente [X] de 3 perguntas." (X é a soma dos três quizzes).

## RF6a. Caixa de diálogo

1. A caixa fica sobre o mapa, na parte de baixo da tela, com o nome do NPC, o texto da fala e um botão "Continuar" ou as opções de resposta.
2. É um elemento HTML (não desenhado no canvas), com foco no primeiro controle, navegação por Tab e setas entre as opções, Enter para escolher e leitura pelo leitor de tela (`aria-live`).
3. Enquanto a caixa está aberta, o personagem não se move.
4. Esc fecha a caixa só quando a conversa não tem pergunta pendente. Fechar no meio de uma pergunta não conta como resposta, e a conversa recomeça na próxima interação.

## RF7. Painel de desarme

0. O desarme começa pela conversa com Estevão, que abre o painel.
1. Quatro fios: vermelho, azul, amarelo e verde. Cronômetro de 90 s. Há opção de "modo sem tempo" nas configurações.
2. Botões: "Ver pistas", "Pedir ajuda (-50 pontos)" e "Cortar fio".
3. As pistas mostradas pelo painel ("Ver pistas") vêm só do caderno do caçador (RF10). A pista 1 descarta o vermelho. A pista 2 descarta o azul. A pista 3 decide entre amarelo e verde. A resposta correta é amarelo.
4. "Pedir ajuda" custa 50 pontos, revela a pista 3 completa se ainda não estiver visível e só cobra uma vez.
5. Acerto (amarelo): "Painel desarmado! O cofre se abre.", +200 e +100 de bônus se a ajuda não foi usada.
6. Erro (outro fio): "Boom! O escritório foi pelos ares, mas a equipe de reconstrução já está a caminho. Tente de novo.", -100. São 2 tentativas. Após a segunda falha, o jogador vai ao cofre sem o bônus de desarme.
7. Tempo esgotado: sem penalidade, reinicia em 90 s.
8. A explosão é cartunesca, sem sangue e sem imagens violentas.

## RF8. Tela final

1. Animação do cofre abrindo com brilho dourado e moedas caindo.
2. Parabéns com o nome do caçador.
3. Resumo: pontuação total, desafios concluídos e tempo total da missão.
4. Botões "Jogar novamente" e "Ver ranking" (top 10 local, com nome e pontuação).

## RF9. Pontuação

1. Base de 900: Desafio 1 (100) + Quiz 1 (100) + Desafio 2 (150) + Quiz 2 (100) + Desafio 3 (150) + Quiz 3 (100) + desarme (200).
2. Bônus: +50 de criatividade (manual) e +100 de desarme sem ajuda. Máximo de 1.050.
3. Penalidades: -50 por ajuda e -100 por fio errado.
4. A pontuação aparece em tempo real e é sempre a soma dos eventos registrados.

## RF10. Pistas entregues pelos NPCs e caderno do caçador

1. Pista 1: Otávio entrega, na conversa de encerramento do Desafio 1.
2. Pista 2: Rafael entrega, na conversa de encerramento do Quiz 2 (com acerto ou erro).
3. Pista 3: Camila entrega, na conversa de encerramento do Desafio 3 (com foto ou pelo caminho alternativo).
4. A entrega faz parte da conversa que fecha a etapa. O caçador não tem como concluir a etapa sem receber a pista.
5. Se a conversa for interrompida depois da conclusão e antes da fala da pista, a pista é guardada mesmo assim, e o NPC fica com "!" até o caçador falar com ele de novo.
6. Cada pista entra no caderno do caçador uma única vez, com o nome de quem entregou. Ao receber uma pista, a barra superior avisa ("Nova pista no caderno").
7. O caderno abre por um botão na barra superior, em qualquer momento depois do mapa. Ele lista as pistas na ordem de entrega. A pista 3 aparece incompleta até o caçador pedir ajuda no painel.
8. O texto das pistas vem de `data/clues.json`, que ganha o campo `npc` (quem entrega).

## Requisitos não funcionais

1. Sem backend. O ranking usa localStorage, com fallback em memória se ele estiver indisponível.
2. Roda em servidor estático (`npx serve`). Responsivo (celular e desktop) e operável por teclado.
3. Acessibilidade: contraste mínimo de 4.5:1, rótulos ARIA em botões, texto alternativo em imagens, foco gerenciado entre telas.
4. Sem flashes intensos. Respeita `prefers-reduced-motion`. Há um aviso de efeitos visuais e sonoros antes da explosão.
5. Narração em áudio opcional (voz do navegador), desligada por padrão, com botão para ativar.
6. Fallbacks para câmera negada, cronômetro (modo sem tempo) e pistas (pedir ajuda).
7. Sem dependências externas. A fonte usa a pilha do sistema.
8. Privacidade: nenhuma imagem é salva em localStorage, enviada pela rede ou gravada em disco.
9. O canvas tem texto alternativo e uma descrição em `aria-live` com a sala atual, o NPC mais próximo e os avisos. A lista de salas e a caixa de diálogo permitem jogar sem enxergar o canvas.
10. Desempenho: o mapa roda a 30 fps ou mais em celular intermediário. O laço de desenho pausa quando a aba fica oculta ou quando outra tela cobre o mapa.

## Critérios de aceite

1. Não é possível pular etapas.
2. Nos Desafios 2 e 3, a câmera nunca liga sem o checklist completo.
3. O desarme aceita apenas o amarelo e aplica as duas tentativas.
4. A pontuação final bate com a soma das etapas, bônus e penalidades.
5. Quiz 2 e Quiz 3 exibem o aviso de validação em modo desenvolvimento.
6. O jogo roda do início ao fim em celular e desktop sem erros no console, inclusive com assets faltando (placeholders).
7. Há testes unitários de pontuação, progressão e desarme, incluindo a entrega das pistas pelos NPCs.
8. Todas as 9 salas aparecem no mapa isométrico, e a escada de entrada de cada sala só fica acessível quando a etapa anterior foi concluída.
9. Nenhum quiz aparece como tela separada. Todo o conteúdo educativo sai pelas conversas com os NPCs.
10. Os indicadores dos NPCs ("...", "!", "✓") mudam conforme o progresso.

## Pontos em aberto

1. A imagem de referência citada no pedido não chegou junto com a mensagem. O visual está descrito só pelo texto (plataformas de pedra com bordas irregulares, escadas hachuradas, portas duplas, baús decorados, selo circular).
2. O pedido fala em "sete NPCs", mas lista oito nomes (Helena, Otávio, Marta, Bruno, Rafael, Camila, Ana, Estevão). A spec considera os oito, um por sala exceto o Cofre.
3. O pedido diz que o feedback dos quizzes usa textos de `data/narrative.json`. Hoje o feedback está em `data/quizzes.json`. A spec mantém o feedback em `quizzes.json` (RF6.7) e deixa em `narrative.json` só os textos de interface da conversa. Confirmar.
4. Os baús e o selo circular são decorativos. A spec não dá a eles nenhuma função no jogo.
