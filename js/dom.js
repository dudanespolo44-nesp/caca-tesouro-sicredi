// Utilitários de DOM. Usa sempre nós de texto, nunca innerHTML com dados do jogador.

export function h(tag, props = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'class') el.className = v;
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2).toLowerCase(), v);
    else if (v === true) el.setAttribute(k, '');
    else el.setAttribute(k, String(v));
  }
  for (const f of filhos.flat(Infinity)) {
    if (f == null || f === false) continue;
    el.append(f.nodeType ? f : document.createTextNode(String(f)));
  }
  return el;
}

export function limpar(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

export function focarTitulo(raiz) {
  const t = raiz.querySelector('h1, h2');
  if (t) {
    t.setAttribute('tabindex', '-1');
    t.focus({ preventScroll: false });
  }
}

export function anunciar(texto) {
  const r = document.getElementById('avisos');
  if (!r) return;
  r.textContent = '';
  // pequeno atraso para leitores de tela perceberem a mudança
  setTimeout(() => { r.textContent = texto; }, 30);
}

export function movimentoReduzido() {
  return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}

export const esperar = (ms) => new Promise((r) => setTimeout(r, ms));

// Narração opcional (desligada por padrão).
let narracaoLigada = false;
export function ligarNarracao(ligada) {
  narracaoLigada = !!ligada;
  if (!narracaoLigada && 'speechSynthesis' in window) window.speechSynthesis.cancel();
}
export function narracaoDisponivel() {
  return 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
}
export function narrar(texto) {
  if (!narracaoLigada || !narracaoDisponivel() || !texto) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(texto);
  u.lang = 'pt-BR';
  window.speechSynthesis.speak(u);
}

// Efeitos sonoros curtos, gerados no navegador. Só tocam com o áudio ligado.
export function tocarSom(tipo) {
  if (!narracaoLigada) return;
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'triangle';
    o.frequency.value = tipo === 'erro' ? 140 : 660;
    g.gain.value = 0.06;
    o.connect(g); g.connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + (tipo === 'erro' ? 0.35 : 0.15));
    o.onended = () => ctx.close();
  } catch { /* som é opcional */ }
}
