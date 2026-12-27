(() => {
  const CHAVE = 'pesquisa-academia-do-bilhar';
  // Endereço do app da web do Google Apps Script. Passo a passo no README.
  const ENDERECO = 'https://script.google.com/macros/s/AKfycbywSFwCXsJ0i54kAc1-XtcdotUUOSywFzye5IF_PU0IdSkFE9MDhtbXJeZPK_62yVnP/exec';
  const ESPERA_MAXIMA = 30000;
  const form = document.querySelector('form');
  const lembranca = document.getElementById('campo-lembranca');
  const falha = document.getElementById('falha');
  const enviar = form.querySelector('[type="submit"]');
  let etapa = 1;
  let enviando = false;
  let idDoEnvio = '';

  // Rascunho. O navegador pode bloquear o armazenamento; a pesquisa segue sem ele.
  const campos = () => [...form.elements].filter(c => c.name && c.name !== 'nao_preencher');

  function salvar() {
    const respostas = {};
    for (const c of campos()) {
      if (c.type !== 'radio') respostas[c.name] = c.value;
      else if (c.checked) respostas[c.name] = c.value;
    }
    try { localStorage.setItem(CHAVE, JSON.stringify({ etapa, respostas })); } catch {}
  }

  function restaurar() {
    try {
      const rascunho = JSON.parse(localStorage.getItem(CHAVE));
      if (!rascunho) return;
      for (const c of campos()) {
        const valor = rascunho.respostas[c.name];
        if (c.type === 'radio') c.checked = c.value === valor;
        else c.value = valor ?? '';
      }
      if ([2, 3].includes(rascunho.etapa)) etapa = rascunho.etapa;
    } catch {}
  }

  // Vídeos: só existem na página durante a etapa 2, então o som para ao sair dela.
  function idDoYoutube(link) {
    return link.match(/(?:youtu\.be\/|[?&]v=|\/(?:embed|shorts|live)\/)([\w-]{11})(?![\w-])/)?.[1];
  }

  function mostrarVideos(visiveis) {
    for (const caixa of document.querySelectorAll('.video')) {
      caixa.replaceChildren();
      if (caixa.nextElementSibling) caixa.nextElementSibling.remove();
      if (!visiveis) continue;
      const id = idDoYoutube(caixa.dataset.video);
      if (!id) {
        const p = document.createElement('p');
        p.textContent = 'O vídeo ainda não está disponível.';
        caixa.append(p);
        continue;
      }
      const iframe = document.createElement('iframe');
      iframe.title = `Vídeo do ${caixa.dataset.titulo}`;
      iframe.allow = 'encrypted-media; picture-in-picture; fullscreen';
      iframe.allowFullscreen = true;
      iframe.referrerPolicy = 'strict-origin-when-cross-origin';
      iframe.src = `https://www.youtube-nocookie.com/embed/${id}?rel=0&playsinline=1`;
      caixa.append(iframe);
      const link = document.createElement('a');
      link.href = `https://www.youtube.com/watch?v=${id}`;
      link.target = '_blank';
      link.rel = 'noopener';
      link.textContent = `Abrir ${caixa.dataset.titulo} no YouTube`;
      caixa.after(link);
    }
  }

  // Etapas
  function mostrar() {
    document.body.dataset.etapa = etapa;
    document.getElementById('passo').textContent = `Etapa ${etapa} de 4`;
    for (const s of document.querySelectorAll('section')) s.hidden = Number(s.dataset.etapa) !== etapa;
    form.hidden = etapa === 4;
    mostrarVideos(etapa === 2);
  }

  function irPara(nova) {
    if (nova === 1) return;
    etapa = nova;
    mostrar();
    scrollTo(0, 0);
    document.getElementById(`t${etapa}`).focus({ preventScroll: true });
  }

  // Quem não viu nenhum episódio não tem o que lembrar.
  const viuNenhum = () => form.elements.antes_episodios_vistos.value === 'Nenhum';
  const ajustarLembranca = () => { lembranca.hidden = viuNenhum(); };

  // Validação
  function tirarErro(grupo) {
    grupo.classList.remove('com-erro');
    grupo.querySelector('.erro')?.remove();
    for (const c of grupo.querySelectorAll('input, textarea')) {
      c.removeAttribute('aria-describedby');
      c.removeAttribute('aria-invalid');
    }
  }

  function validar(secao) {
    let primeiro;
    for (const grupo of secao.querySelectorAll('[data-obrigatorio]:not([hidden])')) {
      tirarErro(grupo);
      const campo = grupo.querySelector('textarea, input');
      const texto = campo.type !== 'radio';
      if (texto ? campo.value.trim() : grupo.querySelector(':checked')) continue;
      const p = document.createElement('p');
      p.className = 'erro';
      p.id = `erro-${campo.name}`;
      p.textContent = !texto ? 'Escolha uma opção.' : campo.id === 'nome' ? 'Escreva seu nome.' : 'Escreva uma resposta.';
      grupo.append(p);
      grupo.classList.add('com-erro');
      for (const c of grupo.querySelectorAll('input, textarea')) {
        c.setAttribute('aria-describedby', p.id);
        if (texto) c.setAttribute('aria-invalid', 'true');
      }
      primeiro ??= { campo, grupo };
    }
    if (!primeiro) return true;
    primeiro.campo.focus({ preventScroll: true });
    primeiro.grupo.scrollIntoView({ block: 'center' });
    return false;
  }

  // Pergunta opcional de escolha pode voltar a ficar sem resposta.
  function ajustarLimpar(grupo) {
    const marcado = grupo.querySelector(':checked');
    let botao = grupo.querySelector('.limpar');
    if (marcado && !botao) {
      botao = document.createElement('button');
      botao.type = 'button';
      botao.className = 'limpar';
      botao.textContent = 'Limpar';
      botao.setAttribute('aria-label', `Limpar: ${grupo.querySelector('legend').textContent}`);
      botao.addEventListener('click', () => {
        for (const r of grupo.querySelectorAll('input')) r.checked = false;
        botao.remove();
        grupo.querySelector('input').focus();
        salvar();
      });
      grupo.append(botao);
    }
  }

  // Envio
  async function mandar() {
    const dados = new FormData(form);
    // Se a pessoa reenviar depois de uma falha, o mesmo id evita resposta repetida.
    idDoEnvio ||= `${Date.now()}-${Math.random().toString(36).slice(2)}`;
    dados.set('id_do_envio', idDoEnvio);
    if (viuNenhum()) dados.set('antes_o_que_lembra', '');
    if (!ENDERECO) return false;
    const controle = new AbortController();
    const relogio = setTimeout(() => controle.abort(), ESPERA_MAXIMA);
    try {
      const resposta = await fetch(ENDERECO, {
        method: 'POST',
        body: new URLSearchParams(dados),
        signal: controle.signal,
      });
      return resposta.ok && (await resposta.json()).ok === true;
    } catch {
      return false;
    } finally {
      clearTimeout(relogio);
    }
  }

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (enviando || etapa !== 3 || !validar(form.querySelector('section[data-etapa="3"]'))) return;
    enviando = true;
    falha.hidden = true;
    enviar.setAttribute('aria-disabled', 'true');
    enviar.textContent = 'Enviando…';
    const deuCerto = await mandar();
    enviando = false;
    enviar.removeAttribute('aria-disabled');
    enviar.textContent = 'Enviar respostas';
    if (!deuCerto) {
      falha.textContent = 'Não deu pra confirmar o envio. Suas respostas continuam aqui. Confira a internet e toque em “Enviar respostas” de novo.';
      falha.hidden = false;
      return;
    }
    try { localStorage.removeItem(CHAVE); } catch {}
    form.reset();
    idDoEnvio = '';
    irPara(4);
  });

  form.addEventListener('input', e => {
    const grupo = e.target.closest('fieldset, .campo');
    if (grupo?.classList.contains('com-erro')) tirarErro(grupo);
    if (grupo?.matches('fieldset:not([data-obrigatorio])')) ajustarLimpar(grupo);
    ajustarLembranca();
    salvar();
  });

  form.addEventListener('click', e => {
    const botao = e.target.closest('[data-ir]');
    if (!botao || enviando) return;
    const destino = Number(botao.dataset.ir);
    if (destino > etapa && !validar(botao.closest('section'))) return;
    irPara(destino);
    salvar();
  });

  restaurar();
  ajustarLembranca();
  form.querySelectorAll('fieldset:not([data-obrigatorio])').forEach(ajustarLimpar);
  mostrar();
})();
