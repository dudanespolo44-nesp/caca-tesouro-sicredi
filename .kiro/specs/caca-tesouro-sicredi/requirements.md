# Requisitos: Caça ao Tesouro Sicredi

Jogo web educativo, estilo RPG de mapa, ambientado em um escritório. HTML, CSS e JavaScript puros (ES2020+), sem backend, sem framework e sem build obrigatório. Todos os textos visíveis em português do Brasil.

## Glossário

- **Etapa**: cada uma das 9 salas da progressão (Recepção, Segurança, Cooperativismo, Sala de Reuniões, Copa, Sala de Atendimento, Sala do CSC, Sala do Painel, Cofre).
- **Estado**: objeto em memória com nome, pontos, etapas concluídas e flags do desarme.
- **Modo desenvolvimento**: flag `MODO_DESENVOLVIMENTO` em `js/config.js`.

## RF1. Tela de boas-vindas

1. A tela exibe o título "Bem-vindo, caçador!" e um texto introdutório sobre o tesouro escondido no escritório.
2. O campo "Digite seu nome" é obrigatório e aceita no máximo 20 caracteres.
3. Se o campo estiver vazio (ou só com espaços) ao clicar em "Avançar", o sistema exibe "Todo caçador precisa de um nome! Qual é o seu?" e não avança.
4. O nome é exibido nas telas seguintes (barra superior, mensagens de sucesso, tela final).

## RF2. Mapa RPG

1. Após o nome, é exibida uma transição de cerca de 3 segundos (pergaminho se desenrolando), que pode ser pulada por botão ou tecla (Enter, Espaço ou Esc).
2. O mapa é uma visão superior em tiles com 9 salas rotuladas.
3. O personagem se move por setas do teclado (e WASD), botões de direção na tela (toque) ou clique/toque na sala (caminho automático).
4. Salas bloqueadas exibem cadeado e não podem ser abertas. Existe também uma lista de salas em botões, para acessibilidade.
5. A barra superior mostra nome, pontuação (tempo real) e "progresso: X/9 etapas".

## RF3. Progressão

1. A ordem é fixa: Recepção, Segurança, Cooperativismo, Reuniões, Copa, Atendimento, CSC, Painel, Cofre.
2. Cada sala só é liberada quando a etapa anterior está concluída. Nenhuma etapa pode ser pulada nem concluída duas vezes.
3. Cada conclusão exibe uma transição narrativa de `data/narrative.json`. Após o Desafio 1: "Credencial aceita. Antes de avançar, o painel da Sala de Cooperativismo exige uma senha."

## RF4. Desafio 1: credencial facial (simulação)

1. Narrativa de entrada em painel vermelho: "ACESSO RESTRITO: Identidade não reconhecida", com a instrução de gerar a credencial.
2. Botão "Ativar câmera", moldura circular com guia, contagem 3, 2, 1 e captura.
3. Animação de escaneamento de 4 s com os textos "Mapeando traços...", "Gerando credencial...", "Verificando...".
4. É apenas uma simulação visual. O sistema NÃO faz reconhecimento facial, biometria, comparação ou detecção de características, e NÃO envia imagens a nenhum serviço.
5. A imagem capturada é descartada ao fim da animação. Nada é gravado em disco, localStorage ou rede.
6. Sucesso: "Credencial gerada com sucesso, [Nome]! Bem-vindo à equipe de segurança do escritório." e +100 pontos.
7. Se a câmera for negada ou indisponível: "Sem câmera? Sem problema. Um agente de segurança pode registrar sua credencial manualmente." com botão "Continuar", e os 100 pontos são concedidos.

## RF5. Desafios 2 e 3: fotos de pessoas

1. Desafio 2: pilar "Gestão democrática" (uma pessoa, um voto). A ata sumiu e é preciso registrar uma testemunha.
2. Desafio 3: pilar "Interesse pela comunidade". Um mapa rasgado, e é preciso achar quem contribui com a comunidade.
3. Fluxo: instrução, checklist (duas caixas obrigatórias: "Pedi permissão para fotografar." e "A pessoa concordou."), captura, texto, pergunta extra (só Desafio 3), conclusão.
4. A câmera só é ativada depois que as duas caixas estiverem marcadas.
5. Texto obrigatório: "Descreva em uma frase por que essa pessoa representa [o pilar]." com mínimo de 10 caracteres. No Desafio 3 há a pergunta extra "Como essa pessoa contribui para a comunidade?" (mínimo de 10 caracteres).
6. Pontuação: 150 por desafio. No Desafio 2, +50 de criatividade, atribuído manualmente pela equipe (nunca automático).
7. Caminho alternativo, sem foto: uma pergunta de cultura cooperativa em texto livre, valendo 100 pontos. Está disponível na instrução, no checklist e na captura, e é oferecido quando a câmera falha.
8. Privacidade: a foto fica só na memória (canvas) e é descartada ao sair da etapa. Um aviso de privacidade aparece antes da primeira câmera da sessão.

## RF6. Quizzes

1. São 3 quizzes, com uma pergunta cada, 4 alternativas e feedback imediato com frase explicativa.
2. Acerto: +100. Erro: 0 ponto, mostra a resposta correta e permite seguir. Erro nunca bloqueia.
3. O conteúdo vem de `data/quizzes.json` (id, quiz, status, pergunta, alternativas, indiceCorreto, feedbackAcerto, feedbackErro).
4. Quiz 1 é completo, conforme o enunciado. Quiz 2 e Quiz 3 são placeholders com `"status": "PENDENTE_VALIDACAO"`, sem fatos inventados.
5. Em modo desenvolvimento, um aviso visível aparece quando o conteúdo está pendente. Em produção o aviso fica oculto.
6. Ao final do Quiz 3: "O cofre se abriu! Você respondeu corretamente [X] de 3 perguntas." (X é a soma dos três quizzes).

## RF7. Painel de desarme

1. Quatro fios: vermelho, azul, amarelo e verde. Cronômetro de 90 s. Há opção de "modo sem tempo" nas configurações.
2. Botões: "Ver pistas", "Pedir ajuda (-50 pontos)" e "Cortar fio".
3. Pistas de `data/clues.json`. A pista 1 (após Desafio 1) descarta o vermelho. A pista 2 (após Quiz 2) descarta o azul. A pista 3 (após Desafio 3) decide entre amarelo e verde. A resposta correta é amarelo.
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

## Requisitos não funcionais

1. Sem backend. O ranking usa localStorage, com fallback em memória se ele estiver indisponível.
2. Roda em servidor estático (`npx serve`). Responsivo (celular e desktop) e operável por teclado.
3. Acessibilidade: contraste mínimo de 4.5:1, rótulos ARIA em botões, texto alternativo em imagens, foco gerenciado entre telas.
4. Sem flashes intensos. Respeita `prefers-reduced-motion`. Há um aviso de efeitos visuais e sonoros antes da explosão.
5. Narração em áudio opcional (voz do navegador), desligada por padrão, com botão para ativar.
6. Fallbacks para câmera negada, cronômetro (modo sem tempo) e pistas (pedir ajuda).
7. Sem dependências externas. A fonte usa a pilha do sistema.
8. Privacidade: nenhuma imagem é salva em localStorage, enviada pela rede ou gravada em disco.

## Critérios de aceite

1. Não é possível pular etapas.
2. Nos Desafios 2 e 3, a câmera nunca liga sem o checklist completo.
3. O desarme aceita apenas o amarelo e aplica as duas tentativas.
4. A pontuação final bate com a soma das etapas, bônus e penalidades.
5. Quiz 2 e Quiz 3 exibem o aviso de validação em modo desenvolvimento.
6. O jogo roda do início ao fim em celular e desktop sem erros no console.
7. Há testes unitários de pontuação, progressão e desarme.
