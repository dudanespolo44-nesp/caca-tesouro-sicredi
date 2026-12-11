// Caderno do caçador: lista das pistas entregues pelos NPCs.
import { h, limpar } from './dom.js';
import { T, n } from './i18n-pt.js';
import { pistasDoCaderno } from './game.js';

// Texto visível de uma pista: a pista 3 fica incompleta até o caçador pedir ajuda no painel.
export function textoDaPista(estado, pista) {
  return pista.textoParcial && !estado.ajudaUsada ? pista.textoParcial : pista.texto;
}

export function abrirCaderno(dlg, estado) {
  const pistas = pistasDoCaderno(estado);
  limpar(dlg);
  dlg.append(
    h('h2', { id: 'dlg-caderno-titulo' }, n('caderno.titulo')),
    pistas.length
      ? h('ol', { class: 'caderno-lista' }, pistas.map((p) => {
        const incompleta = p.textoParcial && !estado.ajudaUsada;
        return h('li', {},
          h('p', {}, textoDaPista(estado, p)),
          incompleta ? h('p', { class: 'nota' }, n('caderno.incompleta')) : null,
          h('p', { class: 'nota' }, n('caderno.entreguePor', { npc: n(`npcs.${p.npc}`) })));
      }))
      : h('p', {}, n('caderno.vazio')),
    h('button', { type: 'button', class: 'primario', onClick: () => dlg.close() }, T.fechar));
  if (!dlg.open) dlg.showModal();
}
