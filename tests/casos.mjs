// Casos de teste compartilhados entre node:test e tests.html.
import * as G from '../js/game.js';
import { avancarCronometro } from '../js/wires.js';
import { salvarNoRanking, lerRanking, limparMemoriaParaTeste } from '../js/storage.js';
import { tileParaTela, telaParaTile, compararProfundidade, chaveProfundidade, escolherEscala } from '../js/iso.js';
import { criarAnimNpc, atualizarAnimNpc, alcanceNpc } from '../js/npcs.js';
import { criarConversa, precisaAvisoPendente } from '../js/dialogo.js';
import { criarBiblioteca, resolverAsset, carregarAssets } from '../js/assets.js';

const CORRETO = 2;

// Mesmo formato de data/clues.json
const PISTAS = [
  { id: 'p1', npc: 'otavio', fiosDescartados: ['vermelho'], disponivelApos: 'seguranca', texto: 'T1' },
  { id: 'p2', npc: 'rafael', fiosDescartados: ['azul'], disponivelApos: 'copa', texto: 'T2' },
  { id: 'p3', npc: 'camila', fiosDescartados: [], decide: ['amarelo', 'verde'], disponivelApos: 'atendimento', texto: 'T3', textoParcial: 'T3...' },
];
const novo = (nome = 'Ana') => G.criarEstado(nome, { pistas: PISTAS });

function ate(e, etapa) {
  // Conclui todas as etapas anteriores a `etapa`, com acertos nos quizzes e fotos.
  for (const id of G.ETAPAS) {
    if (id === etapa) return e;
    if (G.estaConcluida(e, id)) continue;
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

  // ---------- Pistas entregues pelos NPCs ----------
  test('cada pista entra no caderno só ao concluir a etapa certa, pelo NPC certo', () => {
    const e = novo();
    G.registrarRecepcao(e);
    assert.equal(e.caderno.length, 0);
    G.registrarDesafio1(e);
    assert.deepEqual(e.caderno, [{ id: 'p1', npc: 'otavio' }]);
    for (const etapa of ['cooperativismo', 'reunioes']) {
      if (G.QUIZ_POR_ETAPA[etapa]) G.registrarQuiz(e, etapa, 0, 2); else G.registrarDesafioFoto(e, etapa, 'foto');
      assert.equal(e.caderno.length, 1, `${etapa} não entrega pista`);
    }
    G.registrarQuiz(e, 'copa', 0, 2); // erro também entrega a pista do Rafael
    assert.deepEqual(e.caderno.map((c) => c.npc), ['otavio', 'rafael']);
    G.registrarDesafioFoto(e, 'atendimento', 'alternativo'); // caminho sem foto também entrega
    assert.deepEqual(e.caderno.map((c) => `${c.id}:${c.npc}`), ['p1:otavio', 'p2:rafael', 'p3:camila']);
    G.registrarQuiz(e, 'csc', 2, 2);
    assert.equal(e.caderno.length, 3, 'nenhuma pista duplicada nem extra');
  });

  test('o painel usa só o caderno: sem pistas no estado, nenhum fio é descartado', () => {
    const semPistas = ate(G.criarEstado('X'), 'painel');
    assert.deepEqual(G.fiosDescartados(semPistas), []);
    assert.deepEqual(G.pistasDoCaderno(semPistas), []);
    const e = ate(novo(), 'painel');
    assert.deepEqual(G.fiosDescartados(e).sort(), ['azul', 'vermelho']);
    assert.deepEqual(G.pistasDoCaderno(e).map((p) => p.id), ['p1', 'p2', 'p3']);
  });

  test('a pista não se perde se a conversa for interrompida', () => {
    const e = novo();
    G.registrarRecepcao(e);
    G.registrarDesafio1(e); // conversa de encerramento ainda não aconteceu
    assert.equal(e.caderno.length, 1);
    assert.equal(e.falaPendente.otavio, 'pista');
    assert.equal(G.indicadorNpc(e, 'otavio'), 'novo');
    assert.equal(G.roteiroPara(e, 'otavio'), 'encerramento');
    G.limparFalaPendente(e, 'otavio');
    assert.equal(G.indicadorNpc(e, 'otavio'), 'concluido');
    assert.equal(G.roteiroPara(e, 'otavio'), 'concluido');
    assert.equal(e.caderno.length, 1, 'a pista continua no caderno');
  });

  // ---------- Indicadores dos NPCs ----------
  test('indicadores mudam conforme o progresso ("...", "!", "✓")', () => {
    const e = novo();
    const todos = () => Object.fromEntries(Object.values(G.NPC_POR_ETAPA).map((id) => [id, G.indicadorNpc(e, id)]));
    assert.deepEqual(todos(), {
      helena: 'novo', otavio: 'neutro', marta: 'neutro', bruno: 'neutro',
      rafael: 'neutro', camila: 'neutro', ana: 'neutro', estevao: 'neutro',
    });
    G.registrarRecepcao(e);
    assert.equal(G.indicadorNpc(e, 'helena'), 'concluido');
    assert.equal(G.indicadorNpc(e, 'otavio'), 'novo');
    assert.equal(G.indicadorNpc(e, 'marta'), 'neutro');
    ate(e, 'painel');
    assert.equal(G.indicadorNpc(e, 'estevao'), 'novo');
    assert.equal(G.indicadorNpc(e, 'bruno'), 'concluido');
    for (const npc of ['otavio', 'rafael', 'camila']) assert.equal(G.indicadorNpc(e, npc), 'novo', `${npc} tem pista a entregar`);
    assert.equal(G.roteiroPara(e, 'ana'), 'concluido');
    assert.equal(G.roteiroPara(novo(), 'ana'), 'bloqueado');
    assert.throws(() => G.indicadorNpc(e, 'juliana'));
  });

  test('tabela etapa → NPC: oito NPCs, nenhum no Cofre', () => {
    assert.equal(Object.keys(G.NPC_POR_ETAPA).length, 8);
    assert.equal(G.NPC_POR_ETAPA.cofre, undefined);
    assert.equal(G.NPC_POR_ETAPA.csc, 'ana');
    assert.equal(G.ETAPA_POR_NPC.estevao, 'painel');
  });

  // ---------- Motor de conversa ----------
  test('conversa: pergunta → acerto ou erro → segue; erro não bloqueia', () => {
    const passos = [{ fala: 'oi' }, { pergunta: 'q1' }, { fala: 'tchau' }];
    const ramos = { acerto: [{ feedback: 'acerto' }], erro: [{ feedback: 'erro' }, { fala: 'tudo bem' }] };
    const c = criarConversa(passos, ramos);
    assert.equal(c.atual().fala, 'oi');
    assert.equal(c.avancar().pergunta, 'q1');
    assert.equal(c.podeFechar(), false, 'não fecha com pergunta pendente');
    assert.throws(() => c.avancar());
    assert.equal(c.responder(false).feedback, 'erro');
    assert.equal(c.avancar().fala, 'tudo bem');
    assert.equal(c.avancar().fala, 'tchau');
    c.avancar();
    assert.equal(c.terminou(), true);
    const c2 = criarConversa(passos, ramos);
    c2.avancar();
    assert.equal(c2.responder(true).feedback, 'acerto');
    assert.equal(c2.avancar().fala, 'tchau');
  });

  test('aviso de conteúdo pendente só em modo desenvolvimento', () => {
    const quizzes = [{ id: 'q1', status: 'OK' }, { id: 'q2', status: 'PENDENTE_VALIDACAO' }];
    assert.equal(precisaAvisoPendente({ pergunta: 'q2' }, null, quizzes, true), true);
    assert.equal(precisaAvisoPendente({ pergunta: 'q2' }, null, quizzes, false), false);
    assert.equal(precisaAvisoPendente({ pergunta: 'q1' }, null, quizzes, true), false);
    assert.equal(precisaAvisoPendente({ feedback: 'erro' }, quizzes[1], quizzes, true), true);
    assert.equal(precisaAvisoPendente({ fala: 'oi' }, quizzes[1], quizzes, true), false);
  });

  // ---------- Isométrico ----------
  test('projeção isométrica: ida e volta tile ↔ tela, em vários níveis', () => {
    const t = { w: 64, h: 32, alturaNivel: 16 };
    const niveis = { '3,4': 0, '5,2': 1, '7,7': 2 };
    const alturaEm = (x, y) => niveis[`${x},${y}`] ?? null;
    for (const [k, z] of Object.entries(niveis)) {
      const [x, y] = k.split(',').map(Number);
      const c = tileParaTela(x + 0.5, y + 0.5, z, t); // centro do losango
      assert.deepEqual(telaParaTile(c.sx, c.sy, t, alturaEm, 2), { x, y, z });
    }
    assert.deepEqual(tileParaTela(1, 0, 0, t), { sx: 32, sy: 16 });
    assert.deepEqual(tileParaTela(0, 0, 1, t), { sx: 0, sy: -16 });
  });

  test('ordenação por profundidade: x + y, depois altura', () => {
    const itens = [chaveProfundidade(2, 2, 0), chaveProfundidade(0, 1, 1), chaveProfundidade(1, 0, 0), chaveProfundidade(2, 2, 0, 2)];
    itens.sort(compararProfundidade);
    assert.deepEqual(itens, [[1, 0, 0], [1, 1, 0], [4, 0, 0], [4, 0, 2]]);
  });

  test('escala sempre inteira, entre 1 e 4', () => {
    assert.equal(escolherEscala(390 * 3, 450 * 3), 3, 'celular de densidade 3');
    assert.equal(escolherEscala(1076, 443), 2, 'janela do mapa num desktop 1366×800');
    assert.equal(escolherEscala(1280, 720), 3);
    assert.equal(escolherEscala(300, 200), 1);
    assert.equal(escolherEscala(5000, 5000), 4);
  });

  // ---------- NPCs ----------
  test('NPC: digitação em 2 quadros, telas em 4, pausa entre 20 e 40 s', () => {
    const a = criarAnimNpc('marta', 42);
    const pausa = a.proxPausa;
    assert.ok(pausa >= 20 && pausa <= 40, `pausa ${pausa}`);
    const quadros = new Set();
    const telas = new Set();
    for (let i = 0; i < 40; i++) { atualizarAnimNpc(a, 0.1); quadros.add(a.quadroDigitacao); telas.add(a.quadroTela); }
    assert.deepEqual([...quadros].sort(), [0, 1]);
    assert.equal(telas.size, 4);
    const estados = new Set();
    for (let i = 0; i < 1200; i++) { atualizarAnimNpc(a, 0.1); estados.add(a.estado); }
    assert.ok(estados.has('digitando') && (estados.has('levantado') || estados.has('girando')));
    const b = criarAnimNpc('marta', 42);
    assert.equal(b.proxPausa, pausa, 'mesma semente, mesma animação');
    atualizarAnimNpc(b, 5, true);
    assert.equal(b.quadroDigitacao, 0, 'movimento reduzido congela no primeiro quadro');
  });

  test('alcance de conversa: até 1 tile, mesmo nível', () => {
    const npc = { x: 5, y: 5 };
    assert.equal(alcanceNpc({ x: 6, y: 6 }, 1, npc, 1), true);
    assert.equal(alcanceNpc({ x: 5, y: 4 }, 1, npc, 1), true);
    assert.equal(alcanceNpc({ x: 7, y: 5 }, 1, npc, 1), false);
    assert.equal(alcanceNpc({ x: 6, y: 5 }, 0, npc, 1), false, 'outro nível');
  });

  // ---------- Assets ----------
  test('asset ausente vira placeholder colorido', async () => {
    const vazia = criarBiblioteca();
    const r = resolverAsset(vazia, 'chao.pedra');
    assert.equal(r.tipo, 'placeholder');
    assert.match(r.cor, /^#[0-9a-f]{6}$/);
    assert.equal(resolverAsset(vazia, 'inexistente').tipo, 'placeholder');
    const semManifesto = await carregarAssets('x/', { buscar: async () => ({ ok: false }), Imagem: null });
    assert.equal(semManifesto.imagens.size, 0);
    class ImagemQueFalha { set src(_) { setTimeout(() => this.onerror(), 0); } }
    const info = console.info;
    console.info = () => {};
    try {
      const falha = await carregarAssets('x/', {
        buscar: async () => ({ ok: true, json: async () => ({ arquivos: { 'chao.pedra': { arquivo: 'a.png' } } }) }),
        Imagem: ImagemQueFalha,
      });
      assert.equal(resolverAsset(falha, 'chao.pedra').tipo, 'placeholder');
    } finally { console.info = info; }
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

