// Câmera e desafios de câmera.
// Privacidade: a imagem existe só em um <canvas> na memória. Este módulo não usa
// toDataURL, Blob, URL.createObjectURL, fetch, localStorage nem qualquer envio de rede.
// O Desafio 1 é só uma animação: nenhum pixel é lido nem analisado.
import { h, limpar, esperar, anunciar, narrar, focarTitulo, tocarSom } from './dom.js';
import { T, n } from './i18n-pt.js';
import { CONFIG } from './config.js';

// ---------- Câmera ----------

let stream = null;

export function cameraDisponivel() {
  return !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

export async function iniciarCamera(video) {
  if (!cameraDisponivel()) throw new Error('Câmera indisponível');
  pararCamera(video);
  stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
  video.srcObject = stream;
  video.muted = true;
  await video.play();
}

export function pararCamera(video) {
  if (stream) {
    stream.getTracks().forEach((t) => t.stop());
    stream = null;
  }
  if (video) video.srcObject = null;
}

export function capturarQuadro(video, canvas) {
  canvas.width = video.videoWidth || 320;
  canvas.height = video.videoHeight || 240;
  canvas.getContext('2d').drawImage(video, 0, 0, canvas.width, canvas.height);
}

export function descartarImagem(canvas) {
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  canvas.width = 0;
  canvas.height = 0;
}

// ---------- Utilidades de tela ----------

function exibir(raiz, classe, ...filhos) {
  limpar(raiz);
  const el = h('div', { class: `painel-etapa ${classe || ''}` }, ...filhos);
  raiz.append(el);
  focarTitulo(raiz);
  return el;
}

function textoValido(v) {
  return v.trim().length >= CONFIG.TEXTO_MIN;
}

// ---------- Desafio 1: credencial facial (simulação) ----------

export function montarDesafio1(raiz, ctx) {
  let ativo = true;
  let registrado = false;
  const video = h('video', { class: 'camera-video', playsinline: true, autoplay: true, 'aria-label': 'Pré-visualização da câmera' });
  const canvas = h('canvas', { class: 'camera-canvas', 'aria-hidden': 'true' });

  const limparTudo = () => {
    pararCamera(video);
    descartarImagem(canvas);
  };

  function concluir() {
    if (registrado) return 0;
    registrado = true;
    return ctx.registrar().delta;
  }

  function telaEntrada() {
    exibir(raiz, 'alerta-vermelho',
      h('h2', {}, n('desafio1.titulo')),
      h('div', { class: 'faixa-alerta', role: 'alert' },
        h('strong', {}, `■ ${n('desafio1.alertaTitulo')} ■`),
        h('span', {}, n('desafio1.alertaSubtitulo'))),
      h('p', {}, n('desafio1.instrucao')),
      h('p', { class: 'nota' }, n('desafio1.simulacao')),
      h('button', { type: 'button', class: 'primario', onClick: ativar }, T.ativarCamera));
    narrar(`${n('desafio1.alertaTitulo')}. ${n('desafio1.alertaSubtitulo')}. ${n('desafio1.instrucao')}`);
  }

  async function ativar() {
    await ctx.avisoPrivacidade();
    if (!ativo) return;
    try {
      await iniciarCamera(video);
    } catch {
      if (ativo) telaFallback();
      return;
    }
    if (ativo) telaCamera();
  }

  function telaFallback() {
    limparTudo();
    const delta = concluir();
    exibir(raiz, '',
      h('h2', {}, n('desafio1.titulo')),
      h('p', { role: 'status' }, n('desafio1.fallback')),
      h('p', { class: 'pontos-ganhos' }, T.ganhou(delta)),
      h('button', { type: 'button', class: 'primario', onClick: () => ctx.sair() }, T.continuarSemCamera));
    narrar(n('desafio1.fallback'));
  }

  function telaCamera() {
    const contagem = h('div', { class: 'contagem', 'aria-hidden': 'true' });
    const scan = h('div', { class: 'linha-scan', 'aria-hidden': 'true' });
    const status = h('p', { class: 'status-scan', role: 'status' }, n('desafio1.guia'));
    const barra = h('div', { class: 'barra-progresso', 'aria-hidden': 'true' }, h('div', { class: 'barra-preenchida' }));
    const btn = h('button', { type: 'button', class: 'primario', onClick: () => iniciar() }, T.iniciarContagem);
    canvas.hidden = true;
    exibir(raiz, '',
      h('h2', {}, n('desafio1.titulo')),
      h('div', { class: 'moldura' }, video, canvas, h('div', { class: 'guia-rosto', 'aria-hidden': 'true' }), scan, contagem),
      status, barra, btn,
      h('p', { class: 'nota' }, n('desafio1.simulacao')));

    async function iniciar() {
      btn.disabled = true;
      for (const i of [3, 2, 1]) {
        contagem.textContent = String(i);
        anunciar(String(i));
        await esperar(1000);
        if (!ativo) return;
      }
      contagem.textContent = '';
      capturarQuadro(video, canvas);
      canvas.hidden = false;
      pararCamera(video);
      raiz.querySelector('.moldura').classList.add('escaneando');

      const textos = n('desafio1.scan');
      const total = CONFIG.DURACAO_ESCANEAMENTO_MS;
      const preenchida = barra.firstChild;
      preenchida.style.transition = `width ${total}ms linear`;
      requestAnimationFrame(() => { preenchida.style.width = '100%'; });
      for (const t of textos) {
        status.textContent = t;
        await esperar(total / textos.length);
        if (!ativo) return;
      }
      descartarImagem(canvas); // a imagem é descartada logo após a animação
      canvas.hidden = true;
      telaSucesso();
    }
  }

  function telaSucesso() {
    const delta = concluir();
    const msg = n('desafio1.sucesso', { nome: ctx.nome });
    exibir(raiz, 'sucesso',
      h('h2', {}, n('desafio1.titulo')),
      h('p', { role: 'status' }, '✓ ', msg),
      h('p', { class: 'pontos-ganhos' }, T.ganhou(delta)),
      h('button', { type: 'button', class: 'primario', onClick: () => ctx.sair() }, T.continuar));
    narrar(msg);
    tocarSom('ok');
  }

  telaEntrada();
  return () => { ativo = false; limparTudo(); };
}

// ---------- Desafios 2 e 3: foto de pessoa ----------

export function montarDesafioFoto(raiz, ctx, etapaId) {
  const chave = etapaId === 'reunioes' ? 'desafio2' : 'desafio3';
  const ehD3 = chave === 'desafio3';
  const pilarFrase = n(`${chave}.pilarFrase`);
  let ativo = true;
  let permissaoOk = false; // só vira true com as duas caixas marcadas
  let concluido = false;
  let temFoto = false;

  const video = h('video', { class: 'camera-video', playsinline: true, autoplay: true, 'aria-label': 'Pré-visualização da câmera' });
  const canvas = h('canvas', { class: 'foto-canvas', role: 'img', 'aria-label': 'Foto capturada, guardada apenas na memória' });

  function liberarMemoria() {
    pararCamera(video);
    descartarImagem(canvas);
    temFoto = false;
  }

  const botaoAlternativo = () =>
    h('button', { type: 'button', class: 'secundario', onClick: telaAlternativo }, T.semFotoBotao);

  function telaInstrucao() {
    exibir(raiz, '',
      h('h2', {}, n(`${chave}.titulo`)),
      h('p', {}, n(`${chave}.missao`)),
      h('p', { class: 'nota' }, `Pilar: ${n(`${chave}.pilar`)}`),
      h('div', { class: 'acoes' },
        h('button', { type: 'button', class: 'primario', onClick: telaChecklist }, T.avancar),
        botaoAlternativo()));
    narrar(n(`${chave}.missao`));
  }

  function telaChecklist() {
    const c1 = h('input', { type: 'checkbox', id: 'chk-permissao' });
    const c2 = h('input', { type: 'checkbox', id: 'chk-concordou' });
    const liberar = h('button', { type: 'button', class: 'primario', disabled: true, onClick: ativarCamera }, n('foto.liberarCamera'));
    const atualizar = () => {
      permissaoOk = c1.checked && c2.checked;
      liberar.disabled = !permissaoOk;
    };
    c1.addEventListener('change', atualizar);
    c2.addEventListener('change', atualizar);
    permissaoOk = false;
    exibir(raiz, '',
      h('h2', {}, n('foto.checklistTitulo')),
      h('p', {}, n('foto.checklistAviso')),
      h('div', { class: 'checklist' },
        h('label', { for: 'chk-permissao' }, c1, ' ', n('foto.item1')),
        h('label', { for: 'chk-concordou' }, c2, ' ', n('foto.item2'))),
      h('div', { class: 'acoes' }, liberar, botaoAlternativo()));
  }

  async function ativarCamera() {
    if (!permissaoOk) return; // trava: câmera nunca liga sem o checklist
    await ctx.avisoPrivacidade();
    if (!ativo || !permissaoOk) return;
    try {
      await iniciarCamera(video);
    } catch {
      if (ativo) telaCameraFalhou();
      return;
    }
    if (ativo) telaCaptura();
  }

  function telaCameraFalhou() {
    exibir(raiz, '',
      h('h2', {}, n('foto.capturaTitulo')),
      h('p', { role: 'status' }, n('foto.cameraFalhou')),
      h('div', { class: 'acoes' }, botaoAlternativo()));
  }

  function telaCaptura() {
    const tirar = h('button', { type: 'button', class: 'primario', onClick: tirarFoto }, T.tirarFoto);
    const usar = h('button', { type: 'button', class: 'primario', hidden: true, onClick: telaTexto }, T.usarFoto);
    const outra = h('button', { type: 'button', class: 'secundario', hidden: true, onClick: refazer }, T.tirarOutra);
    canvas.hidden = true;
    video.hidden = false;
    exibir(raiz, '',
      h('h2', {}, n('foto.capturaTitulo')),
      h('p', { class: 'nota' }, n('foto.capturaDica')),
      h('div', { class: 'moldura-foto' }, video, canvas),
      h('div', { class: 'acoes' }, tirar, usar, outra, botaoAlternativo()));

    function tirarFoto() {
      capturarQuadro(video, canvas);
      temFoto = true;
      pararCamera(video); // libera a câmera assim que a foto é tirada
      video.hidden = true;
      canvas.hidden = false;
      tirar.hidden = true;
      usar.hidden = false;
      outra.hidden = false;
      usar.focus();
    }
    async function refazer() {
      descartarImagem(canvas);
      temFoto = false;
      await ativarCamera();
    }
  }

  function campo(id, rotulo, dica) {
    const area = h('textarea', { id, rows: 3, maxlength: 280, required: true, 'aria-describedby': `${id}-erro` });
    const erro = h('p', { id: `${id}-erro`, class: 'erro', role: 'alert' });
    return { area, erro, bloco: h('div', { class: 'campo' }, h('label', { for: id }, rotulo), dica ? h('small', {}, dica) : null, area, erro) };
  }

  function validar(campos) {
    let ok = true;
    let primeiro = null;
    for (const c of campos) {
      const bom = textoValido(c.area.value);
      c.erro.textContent = bom ? '' : T.textoCurto(CONFIG.TEXTO_MIN);
      c.area.setAttribute('aria-invalid', bom ? 'false' : 'true');
      if (!bom) { ok = false; primeiro = primeiro || c.area; }
    }
    if (primeiro) primeiro.focus();
    return ok;
  }

  function telaTexto() {
    const f1 = campo('txt-motivo', n('foto.descreva', { pilar: pilarFrase }));
    const campos = [f1];
    const blocos = [f1.bloco];
    if (ehD3) {
      const f2 = campo('txt-contribui', n('desafio3.perguntaExtra'));
      campos.push(f2);
      blocos.push(f2.bloco);
    }
    exibir(raiz, '',
      h('h2', {}, n(`${chave}.titulo`)),
      temFoto ? h('div', { class: 'moldura-foto pequena' }, canvas) : null,
      h('form', {
        novalidate: true,
        onSubmit: (ev) => {
          ev.preventDefault();
          if (validar(campos)) finalizar('foto');
        },
      }, blocos, h('button', { type: 'submit', class: 'primario' }, T.enviarResposta)));
  }

  function telaAlternativo() {
    pararCamera(video);
    descartarImagem(canvas);
    temFoto = false;
    const f = campo('txt-alternativo', n(`${chave}.alternativoPergunta`));
    exibir(raiz, '',
      h('h2', {}, n('foto.alternativoTitulo')),
      h('p', {}, n('foto.alternativoIntro')),
      h('form', {
        novalidate: true,
        onSubmit: (ev) => {
          ev.preventDefault();
          if (validar([f])) finalizar('alternativo');
        },
      }, f.bloco, h('button', { type: 'submit', class: 'primario' }, T.enviarResposta)));
  }

  function finalizar(via) {
    if (concluido) return;
    concluido = true;
    liberarMemoria(); // a foto some assim que o registro é feito
    const { delta } = ctx.registrar(via);
    const msg = n(via === 'foto' ? 'foto.conclusaoFoto' : 'foto.conclusaoAlternativo', { nome: ctx.nome });
    exibir(raiz, 'sucesso',
      h('h2', {}, n(`${chave}.titulo`)),
      h('p', { role: 'status' }, '✓ ', msg),
      h('p', { class: 'pontos-ganhos' }, T.ganhou(delta)),
      via === 'foto' && chave === 'desafio2'
        ? h('p', { class: 'nota' }, 'O bônus de criatividade (+50) é atribuído manualmente pela equipe.')
        : null,
      h('button', { type: 'button', class: 'primario', onClick: () => ctx.sair() }, T.continuar));
    narrar(msg);
    tocarSom('ok');
  }

  telaInstrucao();
  return () => { ativo = false; liberarMemoria(); };
}
