import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { registrarCasos } from './casos.mjs';

registrarCasos(test, assert);

const ler = (nome) => JSON.parse(readFileSync(new URL(`../data/${nome}.json`, import.meta.url), 'utf8'));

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

test('clues.json: 3 pistas com as etapas de liberação corretas', () => {
  const c = ler('clues');
  assert.deepEqual(c.map((p) => p.disponivelApos), ['seguranca', 'copa', 'atendimento']);
  assert.deepEqual(c[0].fiosDescartados, ['vermelho']);
  assert.deepEqual(c[1].fiosDescartados, ['azul']);
  assert.deepEqual(c[2].decide, ['amarelo', 'verde']);
});

test('narrative.json: textos obrigatórios do enunciado', () => {
  const n = ler('narrative');
  assert.equal(n.transicao.seguranca.texto, 'Credencial aceita. Antes de avançar, o painel da Sala de Cooperativismo exige uma senha.');
  assert.equal(n.painel.acerto, 'Painel desarmado! O cofre se abre.');
  assert.ok(n.painel.erro.startsWith('Boom! O escritório foi pelos ares'));
  assert.equal(n.desafio1.fallback, 'Sem câmera? Sem problema. Um agente de segurança pode registrar sua credencial manualmente.');
});

test('privacidade: nenhum módulo grava ou envia imagens', () => {
  for (const arq of ['camera.js', 'quiz.js', 'wires.js', 'main.js', 'storage.js']) {
    const src = readFileSync(new URL(`../js/${arq}`, import.meta.url), 'utf8')
      .split('\n').filter((l) => !l.trim().startsWith('//')).join('\n');
    assert.ok(!/toDataURL|toBlob|createObjectURL|sendBeacon|XMLHttpRequest|new FormData/.test(src), arq);
    if (arq !== 'main.js') assert.ok(!/fetch\(/.test(src), `${arq} não deve usar fetch`);
  }
});
