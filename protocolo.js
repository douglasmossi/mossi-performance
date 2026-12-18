// Protocolo de mobilidade, alongamento e recuperação (pôster de 18/12/2026).
// Fica na aba Mobilidade. As marcações do dia ficam numa chave própria do localStorage,
// separada dos dados do app: não entram no histórico, no backup nem na nuvem.
const protocol = (() => {
  const checksKey = 'meu-treino-abc-v1:protocolo-hoje';
  const blocks = [
    ['Respiração e core profundo', [
      ['Respiração diafragmática deitado', '1 min', 'Diafragma', 'Mão na barriga, expire devagar'],
      ['Dead bug', '2 × 10', 'Abdômen profundo', 'Lombar colada no chão'],
      ['Prancha lateral com joelho apoiado', '2 × 20 s por lado', 'Oblíquos e glúteo médio', 'Quadril alto'],
    ]],
    ['Coluna', [
      ['Gato-vaca com joelhos sobre almofada', '10 repetições', 'Coluna inteira', 'Uma vértebra por vez'],
      ['Rotação torácica deitado de lado (open book)', '8 por lado', 'Coluna torácica', 'Olhar acompanha a mão'],
      ['Extensão torácica sobre rolo de espuma', '10 repetições', 'Coluna torácica', 'Apoie a cabeça com as mãos'],
      ['Joelhos ao peito deitado', '30 s', 'Lombar', 'Balance de leve'],
    ]],
    ['Quadril e glúteo', [
      ['Mobilidade de quadril 90/90 sentado', '8 por lado', 'Rotadores do quadril', 'Tronco alto'],
      ['Alongamento figura 4 deitado', '30 s por lado', 'Glúteo e piriforme', 'Puxe a coxa em direção ao peito'],
      ['Ponte de glúteo', '2 × 12', 'Glúteos e posterior', 'Aperte o glúteo no alto, 2 s'],
      ['Alongamento de flexor do quadril em pé, com apoio na cadeira', '30 s por lado', 'Iliopsoas', 'Encaixe o quadril para frente'],
      ['Alongamento de adutores sentado (borboleta)', '30 s', 'Adutores', 'Coluna reta, sem forçar os joelhos'],
    ]],
    ['Posterior e pernas', [
      ['Alongamento de posterior deitado com faixa', '30 s por perna', 'Isquiotibiais', 'Joelho levemente dobrado'],
      ['Alongamento de quadríceps deitado de lado', '30 s por perna', 'Quadríceps', 'Sem dor na frente do joelho'],
      ['Alongamento de panturrilha na parede', '30 s por perna', 'Gastrocnêmio e sóleo', 'Calcanhar no chão'],
      ['Mobilidade de tornozelo, joelho em direção à parede', '10 por lado', 'Tornozelo', 'Calcanhar não sai do chão'],
    ]],
    ['Ombros e peitoral', [
      ['Mobilidade de ombro com bastão (pass-through)', '10 repetições', 'Ombros', 'Braços estendidos, sem dor'],
      ['Alongamento de peitoral na porta', '30 s por lado', 'Peitoral e ombro anterior', 'Cotovelo na altura do ombro'],
      ['Anjos na parede (wall slides)', '10 repetições', 'Escápulas e manguito rotador', 'Costas coladas na parede'],
    ]],
    ['Soltura miofascial', [
      ['Rolo de espuma: glúteo, lateral da coxa, panturrilha e dorsal', '1 min por região', 'Fáscia', 'Rolar devagar, pausar nos pontos tensos'],
    ]],
  ];
  const total = blocks.reduce((sum, [, items]) => sum + items.length, 0);
  const opened = new Set();
  const today = () => new Date().toLocaleDateString('sv-SE');

  function checks() {
    try {
      const saved = JSON.parse(localStorage.getItem(checksKey));
      if (saved?.day === today() && Array.isArray(saved.done)) {
        return new Set(saved.done.filter(number => Number.isSafeInteger(number) && number >= 1 && number <= total));
      }
    } catch {
      // Marcação ilegível: começa o dia do zero.
    }
    return new Set();
  }

  function store(done) {
    try {
      if (done.size) localStorage.setItem(checksKey, JSON.stringify({ day: today(), done: [...done].sort((a, b) => a - b) }));
      else localStorage.removeItem(checksKey);
    } catch {
      // Sem espaço: a marcação vale só até a tela ser redesenhada.
    }
  }

  function progressText(count) {
    return count === total ? `Protocolo completo hoje: ${total} de ${total}.` : `Feitos hoje: ${count} de ${total}.`;
  }

  function panel() {
    const done = checks();
    let number = 0;
    return `<section class="panel protocol" id="mob-protocol"><h2>Protocolo de mobilidade, alongamento e recuperação</h2>
      <p class="subtitle">Após o CrossFit ou nos dias de descanso · 25 a 30 min · tensão leve a moderada, nunca dor. Respire durante todo o alongamento.</p>
      <button class="protocol-poster" data-mob-action="poster" aria-label="Abrir o pôster do protocolo em tela cheia">
        <img src="protocolo-mobilidade.jpg" width="1200" height="1800" alt="Pôster com os 20 exercícios do protocolo em 6 blocos" decoding="async">
        <span>Toque para ampliar</span>
      </button>
      <p class="protocol-progress" id="protocol-progress" role="status">${progressText(done.size)}</p>
      ${blocks.map(([title, items], index) => {
        const block = index + 1;
        const start = number + 1;
        const inBlock = items.map((_, offset) => start + offset);
        const finished = inBlock.filter(item => done.has(item)).length;
        return `<details class="mob-settings protocol-block" data-protocol-block="${block}" ${opened.has(block) ? 'open' : ''}>
          <summary>Bloco ${block} · ${title} <small data-protocol-count="${block}">${finished}/${items.length}</small></summary>
          <ol class="protocol-list" start="${start}">${items.map(([name, dose, target, tip]) => {
            number += 1;
            return `<li><label class="protocol-item"><input type="checkbox" data-protocol-item="${number}" ${done.has(number) ? 'checked' : ''}>
              <span><b>${number}. ${name}</b><small>${dose} · ${target}</small><small class="protocol-tip">${tip}</small></span></label></li>`;
          }).join('')}</ol>
        </details>`;
      }).join('')}
      <div class="actions"><button class="control" data-mob-action="protocol-reset" ${done.size ? '' : 'disabled'}>Desmarcar tudo</button></div>
    </section>`;
  }

  function refresh(done) {
    const progress = main.querySelector('#protocol-progress');
    if (progress) progress.textContent = progressText(done.size);
    let number = 0;
    blocks.forEach(([, items], index) => {
      const count = items.filter(() => done.has(++number)).length;
      const label = main.querySelector(`[data-protocol-count="${index + 1}"]`);
      if (label) label.textContent = `${count}/${items.length}`;
    });
    const reset = main.querySelector('[data-mob-action="protocol-reset"]');
    if (reset) reset.disabled = !done.size;
  }

  function showPoster(button) {
    const dialog = document.createElement('dialog');
    dialog.className = 'session-editor protocol-dialog';
    dialog.setAttribute('aria-label', 'Pôster do protocolo de mobilidade');
    dialog.innerHTML = `<form method="dialog">
      <div class="protocol-zoom"><img src="protocolo-mobilidade.jpg" width="1200" height="1800" alt="Pôster com os 20 exercícios do protocolo em 6 blocos"></div>
      <p class="muted">Arraste para ver o pôster inteiro. Use dois dedos para aproximar.</p>
      <div class="actions"><button class="control" autofocus>Fechar</button></div></form>`;
    dialog.addEventListener('close', () => { dialog.remove(); button.focus({ preventScroll: true }); }, { once: true });
    document.body.append(dialog);
    dialog.showModal();
  }

  function handle(button) {
    if (button.dataset.mobAction === 'poster') {
      showPoster(button);
      return true;
    }
    if (button.dataset.mobAction === 'protocol-reset') {
      if (!confirm('Desmarcar todos os exercícios do protocolo de hoje?')) return true;
      store(new Set());
      main.querySelectorAll('[data-protocol-item]').forEach(input => { input.checked = false; });
      refresh(new Set());
      return true;
    }
    return false;
  }

  function attach() {
    main.addEventListener('change', event => {
      const input = event.target;
      if (!input.dataset?.protocolItem) return;
      const done = checks();
      const number = Number(input.dataset.protocolItem);
      if (input.checked) done.add(number);
      else done.delete(number);
      store(done);
      refresh(done);
      if (input.checked && done.size === total) message('Protocolo completo hoje. Bom trabalho!');
    });
    main.addEventListener('toggle', event => {
      const block = Number(event.target.dataset?.protocolBlock);
      if (!block || !event.target.isConnected) return;
      if (event.target.open) opened.add(block);
      else opened.delete(block);
    }, true);
  }

  return { panel, handle, attach, blocks, total };
})();
