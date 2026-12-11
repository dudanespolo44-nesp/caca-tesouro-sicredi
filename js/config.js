// Configurações do jogo. Ajuste antes de publicar.
export const CONFIG = Object.freeze({
  // true: mostra avisos de conteúdo pendente de validação (Quiz 2 e 3).
  // Em produção, mude para false.
  MODO_DESENVOLVIMENTO: true,

  // true: desenha o grid isométrico, as alturas e os tiles bloqueados.
  debugGrid: false,

  // PIN da "Área da equipe" (bônus de criatividade). Não é segurança real:
  // o jogo roda inteiro no navegador. Troque antes de usar em evento.
  PIN_EQUIPE: '943654',

  NOME_MAX: 20,
  TEXTO_MIN: 10,
  DURACAO_PERGAMINHO_MS: 3000,
  DURACAO_ESCANEAMENTO_MS: 4000,
  CRONOMETRO_SEGUNDOS: 90,
  RANKING_MAX: 10,
  PASSO_MS: 120, // tempo para andar 1 tile
});
