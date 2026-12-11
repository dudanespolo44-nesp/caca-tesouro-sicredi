// Casos de teste compartilhados entre node:test e tests.html.
import * as G from '../js/game.js';
import { avancarCronometro } from '../js/wires.js';
import { construirMapa, caminho, andavel } from '../js/map.js';
import { salvarNoRanking, lerRanking, limparMemoriaParaTeste } from '../js/storage.js';

const CORRETO = 2;

function ate(e, etapa) {
  // Conclui todas as etapas anteriores a `etapa`, com acertos nos quizzes e fotos.
  for (const id of G.ETAPAS) {
    if (id === etapa) return e;
    if (id === 'recepcao') G.registrarRecepcao(e);
    else if (id === 'seguranca') G.registrarDesafio1(e);
    else if (G.QUIZ_POR_ETAPA[id]) G.registrarQuiz(e, id, CORRETO, CORRETO);
    else if (id === 'reunioes' || id === 'atendimento') G.registrarDesafioFoto(e, id, 'foto');
  }
  return e;
}

export function registrarCasos(test, assert) {
  // ---------- Progressão ----------
  test('só a Recepção começa desbloqueada', () => {
    const e = G.criarEstado('Ana');
    assert.equal(G.estaDesbloqueada(e, 'recepcao'), true);
    for (const id of G.ETAPAS.slice(1)) assert.equal(G.estaDesbloqueada(e, id), false, id);
  });

  test('não é possível pular etapas', () => {
    const e = G.criarEstado('Ana');
    assert.throws(() => G.registrarDesafio1(e));
    assert.throws(() => G.registrarQuiz(e, 'cooperativismo', 2, 2));
    G.registrarRecepcao(e);
    assert.throws(() => G.registrarQuiz(e, 'cooperativismo', 2, 2));
    assert.throws(() => G.cortarFio(e, 'amarelo'));
    assert.equal(e.pontos, 0);
  });

  test('cada etapa libera a seguinte, na ordem fixa', () => {
    const e = G.criarEstado('Ana');
    G.registrarRecepcao(e);
    assert.equal(G.estaDesbloqueada(e, 'seguranca'), true);
    assert.equal(G.estaDesbloqueada(e, 'cooperativismo'), false);
    G.registrarDesafio1(e);
    assert.equal(G.estaDesbloqueada(e, 'cooperativismo'), true);
    assert.equal(G.progresso(e), 2);
  });

  test('etapa não pode ser concluída duas vezes', () => {
    const e = G.criarEstado('Ana');
    G.registrarRecepcao(e);
    G.registrarDesafio1(e);
    assert.throws(() => G.registrarDesafio1(e));
    assert.equal(e.pontos, 100);
  });

  // ---------- Pontuação ----------
  test('quiz errado dá 0 ponto e não bloqueia', () => {
    const e = ate(G.criarEstado('Ana'), 'cooperativismo');
    const r = G.registrarQuiz(e, 'cooperativismo', 0, CORRETO);
    assert.deepEqual(r, { correto: false, delta: 0 });
    assert.equal(G.estaDesbloqueada(e, 'reunioes'), true);
    assert.equal(e.pontos, 100);
  });

  test('desafio de foto vale 150 e o alternativo vale 100', () => {
    let e = ate(G.criarEstado('Ana'), 'reunioes');
    assert.equal(G.registrarDesafioFoto(e, 'reunioes', 'foto'), 150);
    e = ate(G.criarEstado('Ana'), 'reunioes');
    assert.equal(G.registrarDesafioFoto(e, 'reunioes', 'alternativo'), 100);
    assert.throws(() => G.registrarDesafioFoto(e, 'atendimento', 'outro'));
  });

  test('bônus de criatividade só é concedido manualmente, uma vez', () => {
    const e = ate(G.criarEstado('Ana'), 'copa');
    const antes = e.pontos;
    assert.equal(e.bonusCriatividade, false, 'não pode ser automático');
    assert.equal(G.concederBonusCriatividade(e), 50);
    assert.equal(G.concederBonusCriatividade(e), 0);
    assert.equal(e.pontos, antes + 50);
    const novo = G.criarEstado('Bia');
    assert.equal(G.podeConcederBonusCriatividade(novo), false);
  });

  // ---------- Desarme ----------
  test('só o fio amarelo acerta; sem ajuda rende 300', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    const antes = e.pontos;
    const r = G.cortarFio(e, 'amarelo');
    assert.equal(r.resultado, 'acerto');
    assert.equal(r.delta, 300);
    assert.equal(e.pontos, antes + 300);
    assert.equal(G.estaDesbloqueada(e, 'cofre'), true);
  });

  test('com ajuda: -50 e sem o bônus de 100', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    const antes = e.pontos;
    assert.equal(G.pedirAjuda(e).delta, -50);
    assert.equal(G.pedirAjuda(e).aplicada, false, 'ajuda cobra uma vez');
    G.cortarFio(e, 'amarelo');
    assert.equal(e.pontos, antes - 50 + 200);
  });

  test('fio errado: -100 e segunda chance', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    const antes = e.pontos;
    for (const fio of ['vermelho', 'azul', 'verde']) {
      const e2 = ate(G.criarEstado('X'), 'painel');
      const r = G.cortarFio(e2, fio);
      assert.equal(r.resultado, 'erro');
      assert.equal(r.encerrado, false);
      assert.equal(r.restantes, 1);
      assert.equal(G.estaConcluida(e2, 'painel'), false);
    }
    G.cortarFio(e, 'vermelho');
    assert.equal(e.pontos, antes - 100);
    const r2 = G.cortarFio(e, 'amarelo');
    assert.equal(r2.resultado, 'acerto');
    assert.equal(e.pontos, antes - 100 + 300);
  });

  test('duas falhas encerram o desarme e liberam o cofre sem bônus', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    const antes = e.pontos;
    G.cortarFio(e, 'azul');
    const r = G.cortarFio(e, 'verde');
    assert.equal(r.encerrado, true);
    assert.equal(e.desarmado, false);
    assert.equal(e.pontos, antes - 200);
    assert.equal(G.estaDesbloqueada(e, 'cofre'), true);
    assert.throws(() => G.cortarFio(e, 'amarelo'), /indispon/i);
  });

  test('fio inválido é rejeitado', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    assert.throws(() => G.cortarFio(e, 'roxo'));
  });

  // ---------- Pistas ----------
  test('pistas liberam por etapa e descartam vermelho e azul', () => {
    const pistas = [
      { id: 'p1', fiosDescartados: ['vermelho'], disponivelApos: 'seguranca' },
      { id: 'p2', fiosDescartados: ['azul'], disponivelApos: 'copa' },
      { id: 'p3', fiosDescartados: [], disponivelApos: 'atendimento' },
    ];
    const e = G.criarEstado('Ana');
    assert.equal(G.pistasLiberadas(e, pistas).length, 0);
    const e2 = ate(G.criarEstado('Ana'), 'painel');
    assert.equal(G.pistasLiberadas(e2, pistas).length, 3);
    assert.deepEqual(G.fiosDescartados(e2, pistas).sort(), ['azul', 'vermelho']);
  });

  // ---------- Totais ----------
  test('caminho perfeito soma 1050', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    G.concederBonusCriatividade(e);
    G.cortarFio(e, 'amarelo');
    G.concluirEtapa(e, 'cofre');
    assert.equal(e.pontos, 1050);
    assert.equal(G.progresso(e), 9);
    assert.deepEqual(G.desafiosConcluidos(e), { feitos: 4, total: 4 });
  });

  test('caminho base sem bônus soma 900 + 100 do desarme sem ajuda', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    G.cortarFio(e, 'amarelo');
    assert.equal(e.pontos, 1000);
  });

  test('pontuação sempre é a soma dos eventos', () => {
    const e = ate(G.criarEstado('Ana'), 'painel');
    G.pedirAjuda(e);
    G.cortarFio(e, 'verde');
    G.cortarFio(e, 'vermelho');
    assert.equal(e.pontos, G.somaEventos(e));
    assert.equal(e.acertosQuiz, 3);
  });

  test('formatarTempo', () => {
    assert.equal(G.formatarTempo(125000), '02:05');
    assert.equal(G.formatarTempo(-5), '00:00');
  });

  // ---------- Cronômetro e mapa ----------
  test('cronômetro reinicia em 90 ao zerar, sem penalidade', () => {
    assert.deepEqual(avancarCronometro(90, 90), { restante: 89, esgotou: false });
    assert.deepEqual(avancarCronometro(1, 90), { restante: 90, esgotou: true });
  });

  test('mapa: todas as portas são alcançáveis pelos corredores', () => {
    const { grid, salas } = construirMapa(G.ETAPAS);
    assert.equal(salas.length, 9);
    for (const s of salas) {
      const rota = caminho(grid, { x: 0, y: 0 }, s.porta);
      assert.ok(rota && rota.length > 0, s.id);
      const ultima = rota[rota.length - 1];
      assert.deepEqual(ultima, s.porta);
      for (const p of rota.slice(0, -1)) assert.equal(grid[p.y][p.x], '.', 'não atravessa outras portas');
    }
    assert.equal(andavel(grid, 2, 2), false, 'parede de sala não é andável');
  });

  // ---------- Ranking ----------
  test('ranking guarda no máximo 10, em ordem decrescente (com ou sem localStorage)', () => {
    limparMemoriaParaTeste();
    for (let i = 0; i < 12; i++) salvarNoRanking(`J${i}`, i * 10, '2025-01-01');
    const r = lerRanking();
    assert.equal(r.length, 10);
    assert.equal(r[0].pontos, 110);
    assert.equal(r[9].pontos, 20);
    assert.deepEqual(Object.keys(r[0]).sort(), ['data', 'nome', 'pontos']);
  });
}

