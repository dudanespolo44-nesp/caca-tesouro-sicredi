import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registrarCasos } from './casos.mjs';
import * as G from '../js/game.js';
import { carregarMapa, validarMapa, alcancaveis, salaEm, caminhoAteNpc, entradaEm } from '../js/map.js';

registrarCasos(test, assert);

const ler = (nome) => JSON.parse(readFileSync(new URL(`../data/${nome}.json`, import.meta.url), 'utf8'));
const NPCS = Object.values(G.NPC_POR_ETAPA);

test('quizzes.json: Quiz 1 completo; Quiz 2 e 3 pendentes', () => {
  const q = ler('quizzes');
  assert.equal(q.length, 3);
  for (const x of q) {
    assert.equal(x.alternativas.length, 4);
    for (const k of ['id', 'quiz', 'status', 'pergunta', 'indiceCorreto', 'feedbackAcerto', 'feedbackErro']) assert.ok(k in x, k);
  }
  assert.equal(q[0].status, 'OK');
  assert.equal(q[0].indiceCorreto, 2);
  assert.equal(q[1].status, 'PENDENTE_VALIDACAO');
  assert.equal(q[2].status, 'PENDENTE_VALIDACAO');
});

test('clues.json: cada pista é entregue pelo NPC da etapa em que é liberada', () => {
  const c = ler('clues');
  assert.deepEqual(c.map((p) => `${p.id}:${p.npc}:${p.disponivelApos}`), ['p1:otavio:seguranca', 'p2:rafael:copa', 'p3:camila:atendimento']);
  for (const p of c) assert.equal(G.NPC_POR_ETAPA[p.disponivelApos], p.npc, p.id);
  assert.deepEqual(c[0].fiosDescartados, ['vermelho']);
  assert.deepEqual(c[1].fiosDescartados, ['azul']);
  assert.deepEqual(c[2].decide, ['amarelo', 'verde']);
});

test('jogo completo com os dados reais: pistas p1, p2 e p3 no caderno antes do painel', () => {
  const e = G.criarEstado('Ana', { pistas: ler('clues') });
  G.registrarRecepcao(e);
  G.registrarDesafio1(e);
  G.registrarQuiz(e, 'cooperativismo', 2, 2);
  G.registrarDesafioFoto(e, 'reunioes', 'foto');
  G.registrarQuiz(e, 'copa', 1, 0);
  G.registrarDesafioFoto(e, 'atendimento', 'foto');
  G.registrarQuiz(e, 'csc', 0, 0);
  assert.deepEqual(G.pistasDoCaderno(e).map((p) => p.id), ['p1', 'p2', 'p3']);
  assert.deepEqual(G.fiosDescartados(e).sort(), ['azul', 'vermelho']);
  G.cortarFio(e, 'amarelo');
  G.concluirEtapa(e, 'cofre');
  assert.equal(e.pontos, 900, '100+100+150+0+150+100+300');
});

test('narrative.json: textos obrigatórios do enunciado', () => {
  const n = ler('narrative');
  assert.equal(n.transicao.seguranca.texto, 'Credencial aceita. Antes de avançar, o painel da Sala de Cooperativismo exige uma senha.');
  assert.equal(n.painel.acerto, 'Painel desarmado! O cofre se abre.');
  assert.ok(n.painel.erro.startsWith('Boom! O escritório foi pelos ares'));
  assert.equal(n.desafio1.fallback, 'Sem câmera? Sem problema. Um agente de segurança pode registrar sua credencial manualmente.');
  assert.equal(n.quiz, undefined, 'textos da antiga tela de quiz foram removidos');
  for (const id of NPCS) assert.ok(n.npcs[id], `nome do NPC ${id}`);
});

test('dialogos.json: cada NPC tem roteiro da sua etapa; perguntas e pistas nos lugares certos', () => {
  const d = ler('dialogos');
  const quizzes = ler('quizzes');
  for (const npc of NPCS) {
    const etapa = G.ETAPA_POR_NPC[npc];
    assert.ok(d[npc], npc);
    assert.ok(d[npc][etapa]?.abertura?.length, `${npc}.${etapa}.abertura`);
    assert.ok(d[npc][etapa]?.concluido?.length, `${npc}.${etapa}.concluido`);
  }
  const perguntas = (npc) => d[npc][G.ETAPA_POR_NPC[npc]].abertura.filter((p) => p.pergunta).map((p) => p.pergunta);
  assert.deepEqual(perguntas('marta'), ['q1']);
  assert.deepEqual(perguntas('rafael'), ['q2']);
  assert.deepEqual(perguntas('ana'), ['q3']);
  for (const id of ['q1', 'q2', 'q3']) assert.ok(quizzes.some((q) => q.id === id));
  const pistas = (npc) => d[npc][G.ETAPA_POR_NPC[npc]].encerramento?.filter((p) => p.pista).map((p) => p.pista) || [];
  assert.deepEqual(pistas('otavio'), ['p1']);
  assert.deepEqual(pistas('rafael'), ['p2']);
  assert.deepEqual(pistas('camila'), ['p3']);
  for (const npc of ['helena', 'marta', 'bruno', 'ana', 'estevao']) assert.deepEqual(pistas(npc), [], npc);
  assert.ok(!JSON.stringify(d).toLowerCase().includes('juliana'));
});

// ---------- Mapa ----------

const mapaJson = ler('map');
const mapa = carregarMapa(mapaJson, G.ETAPAS, NPCS);

test('map.json é válido: 9 salas, 8 NPCs com mesa, entradas e escadas entre níveis vizinhos', () => {
  assert.deepEqual(validarMapa(mapaJson, G.ETAPAS, NPCS), []);
  assert.equal(mapa.salas.length, 9);
  assert.equal(mapa.npcs.length, 8);
  assert.ok(mapa.zMax >= 2, 'plataformas em pelo menos 3 níveis');
  assert.ok(mapa.objetos.some((o) => o.tipo === 'bau'));
  assert.ok(mapa.objetos.some((o) => o.tipo === 'selo'));
  assert.ok([...mapa.portas.values()].some((p) => p.tipo === 'dupla'));
  assert.ok(!mapa.npcs.some((n) => n.sala === 'cofre'), 'o Cofre não tem NPC');
});

test('validarMapa aponta erros', () => {
  const ruim = JSON.parse(JSON.stringify(mapaJson));
  ruim.salas = ruim.salas.filter((s) => s.id !== 'copa');
  ruim.escadas[0].para = ruim.escadas[0].de + 2;
  const erros = validarMapa(ruim, G.ETAPAS, NPCS);
  assert.ok(erros.some((e) => e.includes('copa')));
  assert.ok(erros.some((e) => e.includes('níveis vizinhos')));
});

test('com tudo liberado, todas as salas e todos os NPCs são alcançáveis', () => {
  const tudo = () => true;
  const vistos = alcancaveis(mapa, mapa.inicio, tudo);
  for (const s of mapa.salas) {
    const algum = [...vistos].some((k) => { const [x, y] = k.split(',').map(Number); return salaEm(mapa, x, y) === s.id; });
    assert.ok(algum, s.id);
  }
  for (const npc of mapa.npcs) assert.ok(caminhoAteNpc(mapa, mapa.inicio, npc, tudo), npc.id);
});

test('cada sala fica inalcançável até a etapa anterior ser concluída', () => {
  for (let k = 0; k < G.ETAPAS.length; k++) {
    // etapas 0..k liberadas
    const liberada = (sala) => G.indiceEtapa(sala) <= k;
    const vistos = alcancaveis(mapa, mapa.inicio, liberada);
    for (const s of mapa.salas) {
      const alcancou = [...vistos].some((c) => { const [x, y] = c.split(',').map(Number); return salaEm(mapa, x, y) === s.id; });
      assert.equal(alcancou, G.indiceEtapa(s.id) <= k, `com ${k + 1} etapa(s) liberada(s), sala ${s.id}`);
    }
  }
});

test('a entrada de cada sala leva o id da sala, para o cadeado e o bloqueio', () => {
  for (const s of mapa.salas) {
    const entradas = [...mapa.escadas.values(), ...mapa.portas.values()].filter((g) => g.sala === s.id);
    assert.ok(entradas.length >= 1, s.id);
    for (const g of entradas) assert.equal(entradaEm(mapa, g.x, g.y).sala, s.id);
  }
});

// ---------- Privacidade ----------

test('privacidade: nenhum módulo grava ou envia imagens', () => {
  const arquivos = ['camera.js', 'wires.js', 'main.js', 'storage.js', 'mundo.js', 'render.js', 'dialogo.js', 'caderno.js', 'assets.js'];
  for (const arq of arquivos) {
    const src = readFileSync(new URL(`../js/${arq}`, import.meta.url), 'utf8')
      .split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    assert.ok(!/toDataURL|toBlob|createObjectURL|sendBeacon|XMLHttpRequest|new FormData|getImageData/.test(src), arq);
    if (!['main.js', 'assets.js'].includes(arq)) assert.ok(!/fetch\(/.test(src), `${arq} não deve usar fetch`);
  }
});

test('a antiga tela de quiz foi removida', () => {
  assert.throws(() => readFileSync(new URL('../js/quiz.js', import.meta.url)));
  const main = readFileSync(new URL('../js/main.js', import.meta.url), 'utf8');
  assert.ok(!main.includes('quiz.js'));
});
