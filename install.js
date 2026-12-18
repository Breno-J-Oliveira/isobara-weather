'use strict';

(() => {
  const button = $('#install');
  if (!button) return;
  let pending;
  let offlineFailed = false;
  const installed = () => { button.style.display = 'none'; };
  if (matchMedia('(display-mode: standalone)').matches || navigator.standalone) installed();
  window.addEventListener('appinstalled', installed);
  window.addEventListener('beforeinstallprompt', event => {
    event.preventDefault();
    pending = event;
  });
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js').catch(() => { offlineFailed = true; });
  } else {
    offlineFailed = true;
  }

  button.onclick = async () => {
    if (pending) {
      const prompt = pending;
      pending = null;
      try {
        await prompt.prompt();
        await prompt.userChoice;
        return;
      } catch {
        // The browser can withdraw its prompt. Offer manual instructions below.
      }
    }
    $('#title').textContent = 'Instalar o Isobara';
    list.replaceChildren();
    const notes = [
      'No Chrome ou Edge, procure “Instalar” no menu do navegador ou na barra de endereço. No Safari do iPhone, toque em Compartilhar e em “Adicionar à Tela de Início”.',
      'Se a opção não aparecer, o navegador pode não oferecer instalação ou o app já pode estar instalado.',
      'A versão local só funciona neste dispositivo. Para usar em outro celular, o servidor precisa estar acessível por HTTPS. Mantenha o servidor ativo e a internet conectada para atualizar a previsão.'
    ];
    if (offlineFailed) notes.push('O acesso offline está indisponível neste navegador.');
    for (const note of notes) {
      const p = document.createElement('p');
      p.textContent = note;
      list.append(p);
    }
    dialog.showModal();
  };
})();
