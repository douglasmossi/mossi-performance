// Ilustrações originais em Canvas. As coordenadas mostram apenas as posições do movimento.
const mobility = (() => {
  const catalog = {
    stick: ['Mobilidade de ombros com bastão', 'Ombros', 'warmup', 10, false,
      'Prepara a posição acima da cabeça em presses e recepções.',
      'Em pé, segure um bastão com pegada larga. Eleve os braços à frente e acima da cabeça até onde for confortável. Volte sem arquear as costas.',
      'Bastão à frente e depois acima da cabeça.'],
    thoracic: ['Rotação torácica sentada', 'Coluna torácica', 'warmup', 8, true,
      'Facilita o controle do tronco em posições com os braços elevados.',
      'Sente-se com pés apoiados e mãos no peito. Gire o peito para um lado com o quadril estável. Volte ao centro e repita do outro lado.',
      'Sentado, o peito gira enquanto os pés ficam no lugar.'],
    wrists: ['Mobilidade de punhos', 'Punhos', 'warmup', 10, false,
      'Prepara as mãos para a posição frontal da barra e apoios.',
      'Com os antebraços à frente, dobre e estenda os punhos devagar, sem carregar peso sobre as mãos. Use uma amplitude confortável.',
      'As mãos se movem para cima e para baixo com os antebraços parados.'],
    ankle: ['Mobilidade de tornozelo na parede', 'Tornozelos', 'warmup', 10, true,
      'Melhora o avanço controlado do tornozelo em agachamentos.',
      'Com as mãos na parede, leve um joelho levemente à frente na direção dos dedos, mantendo o calcanhar no chão. Volte devagar. Use uma amplitude curta e confortável.',
      'O joelho da frente avança levemente, com o calcanhar apoiado.'],
    hip90: ['Mobilidade de quadril 90/90', 'Quadris', 'warmup', 8, false,
      'Prepara a rotação dos quadris para mudanças de posição.',
      'Sente-se com as mãos apoiadas atrás e os joelhos dobrados. Alterne o lado para o qual as pernas descem, o quanto for confortável. Ajuste os ângulos para evitar tensão nos joelhos.',
      'Sentado, as pernas dobradas alternam de lado.', 'alternadas'],
    chest: ['Alongamento de peitoral', 'Peitoral', 'cooldown', 30, false,
      'Trabalha a flexibilidade do peitoral após os movimentos de empurrar.',
      'Em pé junto a um batente, apoie os antebraços abaixo da linha dos ombros. Avance levemente o tronco até sentir tensão suave na frente do peito.',
      'Antebraços apoiados no batente, com o peito avançando levemente.'],
    shoulders: ['Alongamento de ombros', 'Ombros', 'cooldown', 30, true,
      'Trabalha a flexibilidade posterior do ombro após puxadas e presses.',
      'Cruze um braço à frente do peito. Use o outro para apoiar de leve acima do cotovelo. Mantenha o ombro relaxado e depois troque o lado.',
      'Um braço cruza o peito e o outro o apoia.'],
    lats: ['Alongamento de dorsais', 'Costas', 'cooldown', 30, false,
      'Trabalha a flexibilidade das dorsais para posições acima da cabeça.',
      'Apoie as mãos numa superfície firme à frente. Afaste o quadril, incline o tronco e relaxe o peito entre os braços sem forçar os ombros.',
      'Com as mãos apoiadas, o quadril vai para trás.'],
    hamstrings: ['Alongamento de posterior de coxa', 'Posterior de coxa', 'cooldown', 30, true,
      'Trabalha a flexibilidade da parte posterior da coxa usada em levantamentos.',
      'Sente-se na frente de um banco firme. Estenda uma perna com o calcanhar no chão e o joelho destravado. Incline-se levemente pelo quadril. Troque o lado.',
      'Sentado, uma perna fica estendida e o tronco inclina levemente.'],
    flexors: ['Alongamento dos flexores do quadril em pé, com apoio', 'Quadris', 'cooldown', 30, true,
      'Trabalha a flexibilidade da frente do quadril para a extensão em levantamentos.',
      'Segure um apoio firme e dê um passo curto para trás. Contraia suavemente o glúteo de trás e desloque a pelve para frente, sem arquear a lombar ou aprofundar a dobra do joelho. Troque o lado.',
      'Em pé com apoio, uma perna recua e a pelve avança levemente.'],
    calf: ['Alongamento de panturrilhas', 'Panturrilhas', 'cooldown', 30, true,
      'Trabalha a flexibilidade das panturrilhas usadas em corridas e saltos.',
      'Apoie as mãos na parede e afaste um pé para trás. Mantenha o calcanhar de trás apoiado e incline-se levemente para a frente. Troque o lado.',
      'As mãos ficam na parede e o calcanhar de trás fica no chão.'],
    glutes: ['Alongamento de glúteos', 'Glúteos', 'cooldown', 30, true,
      'Trabalha a flexibilidade da parte posterior do quadril após agachamentos.',
      'Sente-se em um banco firme. Se for confortável, apoie o tornozelo sobre a outra coxa e incline levemente o tronco pelo quadril. Evite pressionar o joelho e pule se houver desconforto.',
      'Sentado, o tornozelo fica sobre a outra coxa sem pressão sobre o joelho.'],
  };

  const routines = {
    A: { warmup: ['stick', 'thoracic', 'wrists', 'ankle'], cooldown: ['chest', 'shoulders'] },
    B: { warmup: ['stick', 'thoracic', 'wrists'], cooldown: ['lats', 'shoulders'] },
    C: { warmup: ['ankle', 'hip90'], cooldown: ['hamstrings', 'flexors', 'calf', 'glutes'] },
    solo: { warmup: ['stick', 'thoracic', 'wrists'], cooldown: ['chest', 'shoulders', 'lats'] },
  };
  const phases = ['warmup', 'cooldown'];
  const phaseNames = { warmup: 'Aquecimento e mobilidade dinâmica', cooldown: 'Alongamento e recuperação' };
  const $ = selector => main.querySelector(selector);
  const seconds = ms => Math.max(0, Math.floor(ms / 1000));
  const bound = (value, low, high) => Number.isSafeInteger(value) && value >= low && value <= high;
  const validDate = value => bound(value, 1, 8640000000000000);
  const isObject = value => value && typeof value === 'object' && !Array.isArray(value);
  const newId = () => Array.from(crypto.getRandomValues(new Uint32Array(2)), value => value.toString(16).padStart(8, '0')).join('');
  const defaultEntry = (move, id = move) => ({
    id, move, sets: 2, amount: catalog[move][3], suspended: false,
  });
  const newData = () => ({ plans: {}, solo: null, history: [] });
  const limitMs = 60 * 60 * 1000;

  function cleanPlan(plan) {
    if (!isObject(plan)) throw new Error('Rotina de mobilidade inválida');
    const ids = new Set();
    return Object.fromEntries(phases.map(phase => {
      if (!Array.isArray(plan[phase]) || plan[phase].length > 100) throw new Error('Etapa de mobilidade inválida');
      return [phase, plan[phase].map(entry => {
        if (!isObject(entry)) throw new Error('Exercício de mobilidade inválido');
        const { id, move, sets, amount, suspended } = entry;
        if (!Object.hasOwn(catalog, move) || catalog[move][2] !== phase || !/^[a-zA-Z0-9]{1,32}$/.test(id) ||
            typeof id !== 'string' || ids.has(id) || !bound(sets, 1, 20) ||
            !bound(amount, 1, phase === 'cooldown' ? 600 : 100) || typeof suspended !== 'boolean') {
          throw new Error('Exercício de mobilidade inválido');
        }
        ids.add(id);
        return { id, move, sets, amount, suspended };
      })];
    }));
  }

  function cleanRun(run) {
    if (!isObject(run)) throw new Error('Sessão de mobilidade inválida');
    const { plan: source, results, phase, since, elapsed, start, hold, stopped } = run;
    const plan = cleanPlan(source);
    if (!isObject(results) || !(phase === null || phases.includes(phase)) ||
        !(since === null || validDate(since)) || !(start === null || validDate(start)) ||
        !bound(elapsed, 0, limitMs) || typeof stopped !== 'boolean') {
      throw new Error('Sessão de mobilidade inválida');
    }
    const entries = phases.flatMap(key => plan[key]);
    const records = Object.fromEntries(Object.entries(results).map(([id, count]) => {
      const entry = entries.find(item => item.id === id);
      if (!entry || !bound(count, -1, totalSets(entry))) throw new Error('Progresso de mobilidade inválido');
      return [id, count];
    }));
    if (hold !== null && (!isObject(hold) || !validDate(hold.end) ||
        !plan.cooldown.some(entry => entry.id === hold.id))) {
      throw new Error('Cronômetro de mobilidade inválido');
    }
    return { plan, results: records, phase, since, elapsed, start, stopped, hold: hold && { id: hold.id, end: hold.end } };
  }

  function cleanData(data = newData()) {
    if (!isObject(data) || !isObject(data.plans) || !Array.isArray(data.history)) {
      throw new Error('Backup de mobilidade inválido');
    }
    const plans = Object.fromEntries(Object.entries(data.plans).map(([key, plan]) => {
      if (!Object.hasOwn(routines, key)) throw new Error('Rotina de mobilidade inválida');
      return [key, cleanPlan(plan)];
    }));
    const history = data.history.map(record => {
      if (!isObject(record)) throw new Error('Registro de mobilidade inválido');
      const { id, key, date, duration, sessionId, plan, results } = record;
      if (typeof id !== 'string' || !/^[a-z0-9]{1,64}$/.test(id) || !Object.hasOwn(routines, key) ||
          !validDate(date) || !bound(duration, 0, 3600) ||
          !(sessionId === null || (typeof sessionId === 'string' && /^[a-z0-9]{1,64}$/.test(sessionId)))) {
        throw new Error('Registro de mobilidade inválido');
      }
      const clean = cleanRun({ plan, results, phase: null, since: null, elapsed: 0, start: null, hold: null, stopped: false });
      return { id, key, date, duration, sessionId, plan: clean.plan, results: clean.results };
    });
    return { plans, solo: data.solo === null ? null : cleanRun(data.solo), history };
  }

  function configured(key) {
    return state.mobility.plans[key] ?? Object.fromEntries(phases.map(phase =>
      [phase, routines[key][phase].map(move => defaultEntry(move))]));
  }

  function runFor(key) {
    const create = () => ({ plan: configured(key), results: {}, phase: null, since: null,
      elapsed: 0, start: null, stopped: false, hold: null });
    if (key === 'solo') return state.mobility.solo ??= create();
    return draft().mobility ??= create();
  }

  const totalSets = entry => entry.sets * (catalog[entry.move][4] ? 2 : 1);
  const done = (run, entry) => run.results[entry.id] === totalSets(entry);
  const remainingTime = (run, key, now = Date.now()) => {
    const start = key === 'solo' ? run.start : draft().start;
    return start ? Math.max(0, start + limitMs - now) : limitMs;
  };
  function elapsedTime(run, key, now) {
    const start = key === 'solo' ? run.start : draft().start;
    const end = start ? Math.min(now, start + limitMs) : now;
    const active = run.since === null ? 0 : Math.max(0, end - run.since);
    return Math.min(limitMs, run.elapsed + active);
  }
  const stopReason = (run, key, entry) => {
    if (entry?.suspended) return 'Suspenso';
    if (run.stopped || (key !== 'solo' && draft().unstable)) return 'Sessão interrompida';
    if (remainingTime(run, key) === 0) return 'Limite de 60 min atingido';
    if (key === 'A' && entry?.move === 'ankle' && !draft().cleared) return 'Requer liberação profissional';
    return '';
  };

  function pause(run, key, now = Date.now()) {
    if (run.since !== null) run.elapsed = elapsedTime(run, key, now);
    run.phase = null;
    run.since = null;
    run.hold = null;
  }

  function activate(run, key, phase) {
    const now = Date.now();
    run.start ??= now;
    if (key !== 'solo') draft().start ??= now;
    if (run.phase === phase) return;
    pause(run, key, now);
    run.phase = phase;
    run.since = now;
  }

  function record(run, key, sessionId = null) {
    if (!run?.start) return null;
    return { id: newId(), key, date: run.start, duration: seconds(elapsedTime(run, key, Date.now())),
      sessionId, plan: run.plan, results: { ...run.results } };
  }

  function phasePanel(key, phase) {
    const run = runFor(key);
    const list = run.plan[phase];
    return `<section class="panel mobility-stage" data-mob-phase="${phase}">
      <div class="section-head"><h2 tabindex="-1">${phaseNames[phase]}</h2><span data-mob-stage-time="${phase}"></span></div>
      <div class="actions">
        <button class="control" data-mob-action="${run.phase === phase ? 'pause' : 'start'}" ${stopReason(run, key) ? 'disabled' : ''}>
          ${run.phase === phase ? 'Pausar etapa' : 'Iniciar etapa'}
        </button>
        <button class="control" data-mob-action="add">Adicionar</button>
      </div>
      ${list.map((entry, index) => movement(key, phase, run, entry, index, list.length)).join('') || '<p class="muted">Nenhum exercício nesta etapa.</p>'}
    </section>`;
  }

  function movement(key, phase, run, entry, index, size) {
    const [name, region, , , sided, benefit, , , extra] = catalog[entry.move];
    const count = run.results[entry.id] ?? 0;
    const blocked = stopReason(run, key, entry);
    const active = run.hold?.id === entry.id;
    const completed = count === totalSets(entry);
    const status = count === -1 ? 'Pulado' : completed ? 'Concluído' : blocked;
    const target = phase === 'cooldown' ? entry.amount + ' s' : entry.amount + ' reps';
    return `<div class="mob-movement" data-mob-id="${entry.id}">
      <div class="mob-movement-copy">
        <strong>${name}</strong>
        <span class="meta">${entry.sets} × ${target}${sided ? ' por lado' : extra ? ' ' + extra : ''} · ${region}</span>
        <span class="meta">${benefit}</span>
        <span class="meta">${status || (phase === 'cooldown' && count > 0 ? count + '/' + totalSets(entry) + ' tempos concluídos' : '')}</span>
      </div>
      <div class="actions">
        <button class="control" data-mob-action="guide" data-move="${entry.move}">Como fazer</button>
        ${phase === 'cooldown' && !completed && count !== -1 ? `<button class="control" data-mob-action="hold" ${blocked ? 'disabled' : ''}>
          ${active ? 'Cancelar cronômetro' : 'Cronometrar' + (sided ? ' ' + (count % 2 ? 'dir.' : 'esq.') : '')}
        </button>` : ''}
        <button class="control" data-mob-action="${completed || count === -1 ? 'undo' : 'done'}"
          ${blocked && !completed && count !== -1 ? 'disabled' : ''}>${completed || count === -1 ? 'Desfazer' : 'Concluir'}</button>
        ${!entry.suspended && !completed && count !== -1 ? '<button class="control" data-mob-action="skip">Pular</button>' : ''}
      </div>
      ${active ? '<p class="mob-hold" data-mob-hold role="timer"></p>' : ''}
      <details class="mob-settings"><summary>Opções do exercício</summary>
        <div class="actions">
          <button class="control" data-mob-action="edit">Editar</button>
          <button class="control" data-mob-action="replace">Substituir</button>
          <button class="control" data-mob-action="up" ${index === 0 ? 'disabled' : ''}>Subir</button>
          <button class="control" data-mob-action="down" ${index === size - 1 ? 'disabled' : ''}>Descer</button>
          <button class="control" data-mob-action="suspend">${entry.suspended ? 'Reativar' : 'Suspender'}</button>
          <button class="control danger" data-mob-action="remove">Excluir</button>
        </div>
      </details>
    </div>`;
  }

  function activeKey() {
    if (view === 'mobilidade') return 'solo';
    if (view === 'treino') return state.selected;
    return null;
  }

  function renderCurrent(key, phase, id) {
    if (key === 'solo') renderStandalone();
    else renderWorkout();
    if (id) {
      const settings = $(`[data-mob-id="${id}"] .mob-settings`);
      if (settings) settings.open = true;
    }
    if (phase && !id) $(`[data-mob-phase="${phase}"] [data-mob-action="add"]`)?.focus({ preventScroll: true });
  }

  function updatePlan(key, run, phase, list, removed, focus) {
    const plan = { ...run.plan, [phase]: list };
    const changed = { ...run, plan, results: { ...run.results } };
    const previous = list.find(entry => entry.id === removed);
    if (!previous) delete changed.results[removed];
    else if ((changed.results[removed] ?? 0) > totalSets(previous)) changed.results[removed] = totalSets(previous);
    if (run.hold?.id === removed) changed.hold = null;
    const next = { ...state, mobility: { ...state.mobility, plans: { ...state.mobility.plans, [key]: plan } } };
    if (key === 'solo') next.mobility.solo = changed;
    else next.drafts = { ...state.drafts, [key]: { ...draft(), mobility: changed } };
    if (!save(next)) return false;
    renderCurrent(key, phase, focus);
    return true;
  }

  function configure(key, phase, run, entry, action, button) {
    const candidates = Object.entries(catalog).filter(([move, info]) => info[2] === phase && move !== entry?.move);
    const list = run.plan[phase];
    if (action === 'add' && list.length >= 100) {
      message('A etapa atingiu o limite de exercícios.');
      return;
    }
    const select = action === 'edit' ? '' : `<label>Exercício<select name="movement" required>
      <option value="">Selecione um exercício</option>
      ${candidates.map(([move, info]) => `<option value="${move}">${info[0]}</option>`).join('')}
    </select></label>`;
    const fields = action === 'edit' ? `
      <label>Séries<input name="sets" type="number" inputmode="numeric" min="1" max="20" required value="${entry.sets}"></label>
      <label>${phase === 'cooldown' ? 'Segundos por série' : 'Repetições por série'}
        <input name="amount" type="number" inputmode="numeric" min="1" max="${phase === 'cooldown' ? 600 : 100}" required value="${entry.amount}"></label>` : '';
    trainingDialog(action === 'edit' ? catalog[entry.move][0] : action === 'add' ? 'Adicionar exercício' : 'Substituir exercício',
      select + fields + '<p class="muted">A alteração também será usada nas próximas sessões desta rotina.</p>', button, inputs => {
        const item = action === 'edit' ? { ...entry, sets: inputs.sets.valueAsNumber, amount: inputs.amount.valueAsNumber }
          : defaultEntry(inputs.movement.value, newId());
        const updated = entry ? list.map(previous => previous.id === entry.id ? item : previous) : [...list, item];
        return updatePlan(key, run, phase, updated, entry?.id, item.id);
      });
  }

  function handle(button) {
    if (protocol.handle(button)) return;
    const action = button.dataset.mobAction;
    const key = activeKey();
    if (action === 'guide') {
      showGuide(button);
      return;
    }
    const run = runFor(key);
    const phase = button.closest('[data-mob-phase]')?.dataset.mobPhase;
    const id = button.closest('[data-mob-id]')?.dataset.mobId;
    const list = phase ? run.plan[phase] : [];
    const index = list.findIndex(item => item.id === id);
    const entry = list[index];
    const now = Date.now();
    if (['add', 'edit', 'replace'].includes(action)) {
      configure(key, phase, run, entry, action, button);
      return;
    }
    if (['remove', 'suspend', 'up', 'down'].includes(action)) {
      const updated = [...list];
      if (action === 'remove') {
        if (!confirm('Excluir este exercício da sessão atual e das próximas?')) return;
        updated.splice(index, 1);
      } else if (action === 'suspend') {
        updated[index] = { ...entry, suspended: !entry.suspended };
      } else {
        const target = index + (action === 'up' ? -1 : 1);
        [updated[index], updated[target]] = [updated[target], updated[index]];
      }
      updatePlan(key, run, phase, updated, action === 'up' || action === 'down' ? undefined : id,
        action === 'remove' ? undefined : id);
      return;
    }
    if (['done', 'hold', 'start'].includes(action) && stopReason(run, key, entry)) return;
    switch (action) {
      case 'start': activate(run, key, phase); break;
      case 'pause': pause(run, key); break;
      case 'stop':
        run.start ??= now;
        pause(run, key);
        run.stopped = true;
        message('Interrompa a sessão em caso de dor crescente ou falseio.');
        break;
      case 'hold':
        if (run.hold?.id === id) {
          run.hold = null;
        } else {
          activate(run, key, phase);
          if (entry.amount * 1000 > remainingTime(run, key, now)) {
            message('O tempo restante é menor que este alongamento.');
            save();
            tick();
            return;
          }
          run.hold = { id, end: now + entry.amount * 1000 };
        }
        break;
      case 'done':
        activate(run, key, phase);
        run.results[id] = totalSets(entry);
        if (run.hold?.id === id) run.hold = null;
        if (list.every(item => item.suspended || done(run, item) || run.results[item.id] === -1 || stopReason(run, key, item))) {
          pause(run, key);
        }
        break;
      case 'skip':
        run.results[id] = -1;
        if (run.hold?.id === id) run.hold = null;
        if (run.phase === phase && list.every(item => item.suspended || done(run, item) || run.results[item.id] === -1)) pause(run, key);
        break;
      case 'undo': delete run.results[id]; break;
      case 'finish':
        finishStandalone(run);
        return;
    }
    if (save()) {
      renderCurrent(key);
      const row = id && $(`[data-mob-id="${id}"]`);
      const focus = row?.querySelector(`[data-mob-action="${action === 'done' || action === 'skip' ? 'undo' : action}"]`);
      focus?.focus({ preventScroll: true });
    }
  }

  function tick() {
    const key = activeKey();
    if (!key) return;
    const run = runFor(key);
    const now = Date.now();
    if (run.hold && run.hold.end <= now) {
      const entry = run.plan.cooldown.find(item => item.id === run.hold.id);
      const deadline = (key === 'solo' ? run.start : draft().start) + limitMs;
      if (!run.stopped && !(key !== 'solo' && draft().unstable) && run.hold.end <= deadline) {
        run.results[entry.id] = Math.min(totalSets(entry), (run.results[entry.id] ?? 0) + 1);
        message('Tempo de alongamento concluído.');
      }
      run.hold = null;
      if (run.plan.cooldown.every(item => item.suspended || done(run, item) || run.results[item.id] === -1)) pause(run, key, now);
      save();
      renderCurrent(key);
      return;
    }
    if (run.phase && remainingTime(run, key, now) === 0) {
      pause(run, key, now);
      save();
      renderCurrent(key);
      message('Limite de 60 min atingido. Salve a sessão.');
      return;
    }
    const timer = $('[data-mob-hold]');
    if (timer && run.hold) timer.textContent = clock(Math.max(0, Math.ceil((run.hold.end - now) / 1000)));
    const stage = run.phase && $(`[data-mob-stage-time="${run.phase}"]`);
    if (stage) stage.textContent = clock(seconds(now - run.since));
    const total = $('#mob-session-clock');
    if (total) total.textContent = clock(seconds(run.start ? Math.min(limitMs, now - run.start) : 0));
    if (remainingTime(run, key, now) === 0) {
      const limit = $('#mob-limit');
      if (limit) limit.hidden = false;
      main.querySelectorAll('[data-mob-action="start"],[data-mob-action="done"],[data-mob-action="hold"]')
        .forEach(button => { button.disabled = true; });
    }
  }

  function finishStandalone(run) {
    const item = record(run, 'solo');
    if (!item) return;
    const next = { ...state, mobility: { ...state.mobility, solo: null, history: [item, ...state.mobility.history] } };
    if (save(next)) {
      renderStandalone();
      $('#mob-summary')?.scrollIntoView({ block: 'start' });
      message('Sessão de mobilidade salva.');
    }
  }

  function weekStart(date, offset = 0) {
    const monday = new Date(date);
    monday.setHours(0, 0, 0, 0);
    monday.setDate(monday.getDate() - (monday.getDay() + 6) % 7 + offset * 7);
    return monday.getTime();
  }

  function tally(records) {
    const stats = { goal: 0, done: 0, minutes: 0, days: new Set() };
    for (const record of records) {
      stats.minutes += record.duration / 60;
      stats.days.add(new Date(record.date).toDateString());
      for (const item of phases.flatMap(phase => record.plan[phase])) {
        if (item.suspended) continue;
        stats.goal += 1;
        if (done(record, item)) stats.done += 1;
      }
    }
    stats.percent = stats.goal ? Math.round(stats.done / stats.goal * 100) : 0;
    return stats;
  }

  function summary() {
    const now = Date.now();
    const history = [...state.mobility.history].sort((a, b) => b.date - a.date);
    const weeks = Array.from({ length: 8 }, (_, index) => {
      const first = weekStart(now, -index);
      const last = weekStart(now, 1 - index);
      return { label: new Date(first).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' }),
        ...tally(history.filter(item => item.date >= first && item.date < last)) };
    });
    const [week] = weeks;
    const all = tally(history);
    const peakMinutes = Math.max(1, ...weeks.map(item => item.minutes));
    const meter = (label, value, max, suffix) =>
      `<div class="peak"><span>${formatNumber(value)} ${suffix}</span><progress aria-label="${label}" max="${max}" value="${value}"></progress></div>`;
    return `<section class="panel" id="mob-summary"><h2>Indicadores de mobilidade</h2>
      <dl class="history-metrics">
        <div><dt>Frequência nesta semana</dt><dd>${week.days.size} de 7 dias</dd></div>
        <div><dt>Minutos acumulados</dt><dd>${formatNumber(Math.round(all.minutes * 10) / 10)}</dd></div>
        <div><dt>Exercícios concluídos</dt><dd>${all.goal ? all.percent + '%' : '—'}</dd></div>
      </dl>
      <p class="muted">O percentual considera os exercícios planejados da sessão, incluindo os pulados. Exercícios suspensos ficam fora da conta.</p>
      <div class="chart"><table aria-label="Evolução semanal de mobilidade">
        <thead><tr><th scope="col">Semana</th><th scope="col">Constância</th><th scope="col">Tempo</th><th scope="col">Conclusão</th></tr></thead>
        <tbody>${weeks.map(item => `<tr><th scope="row">${item.label}</th>
          <td>${meter('Dias com mobilidade', item.days.size, 7, 'dias')}</td>
          <td>${meter('Minutos', Math.round(item.minutes * 10) / 10, Math.ceil(peakMinutes), 'min')}</td>
          <td>${item.goal ? meter('Exercícios concluídos', item.percent, 100, '%') : '—'}</td>
        </tr>`).join('')}</tbody></table></div>
      <details class="mob-settings"><summary>Sessões de mobilidade (${history.length})</summary>
        <ul class="mob-history">${history.map(item => {
          const metrics = tally([item]);
          return `<li>${formatDate(item.date)} · ${item.key === 'solo' ? 'Independente' : 'Treino ' + item.key} · ${clock(item.duration)} · ${metrics.done}/${metrics.goal} concluídos</li>`;
        }).join('') || '<li>Nenhuma sessão registrada.</li>'}</ul>
      </details>
    </section>`;
  }

  function library() {
    const regions = new Map();
    for (const [id, info] of Object.entries(catalog)) {
      if (!regions.has(info[1])) regions.set(info[1], []);
      regions.get(info[1]).push([id, info]);
    }
    return `<section class="panel" id="mob-library"><h2>Biblioteca por região</h2>
      ${[...regions.entries()].sort(([a], [b]) => a.localeCompare(b, 'pt-BR')).map(([region, items]) =>
        `<details class="mob-settings"><summary>${region}</summary><ul class="mob-library-list">
          ${items.map(([move, [name, , phase]]) => `<li><span>${name}<small>${phase === 'warmup' ? 'Dinâmica' : 'Estático'}</small></span>
            <button class="control" data-mob-action="guide" data-move="${move}">Como fazer</button></li>`).join('')}
        </ul></details>`).join('')}
    </section>`;
  }

  function renderStandalone() {
    const run = runFor('solo');
    main.innerHTML = `<header><h1>Mobilidade</h1>
      <p class="subtitle">Faça uma sessão independente nos dias de CrossFit ou de descanso.</p>
    </header><div class="page-stack">
      ${protocol.panel()}
      <section class="panel"><h2>Sessão independente · até 60 min</h2>
        <div class="clock" id="mob-session-clock">00:00</div>
        <p class="warning" id="mob-limit" role="status" hidden>60 min atingidos. Salve a sessão.</p>
        <p class="warning">Use uma amplitude confortável. Evite alongamentos forçados e flexão profunda do joelho. Pare se sentir dor crescente ou falseio.</p>
        <div class="actions"><button class="control danger" data-mob-action="stop" ${run.stopped ? 'disabled' : ''}>${run.stopped ? 'Sessão interrompida' : 'Interromper sessão'}</button></div>
      </section>
      ${phasePanel('solo', 'warmup')}${phasePanel('solo', 'cooldown')}
      <div><button class="primary" data-mob-action="finish" ${run.start ? '' : 'disabled'}>Salvar sessão de mobilidade</button></div>
      ${summary()}${library()}
    </div>`;
    tick();
  }

  // Joint order: head, shoulder, hip, left elbow and hand, right elbow and hand,
  // left knee and foot, right knee and foot. Each panel uses the same coordinate grid.
  const standing = [48,13,48,30,48,59,39,43,36,55,57,43,60,55,40,77,36,96,55,77,59,96];
  const seat = [42,15,42,31,43,59,35,43,49,41,55,43,44,40,66,62,68,95,59,64,58,95];
  const poses = {
    stick: [
      [standing.map((v, i) => ({3:30,8:22,9:49,12:76,13:49})[i] ?? v), [22,49,76,49]],
      [[48,13,48,30,48,59,34,18,22,7,63,18,76,7,40,77,36,96,55,77,59,96], [22,7,76,7]],
    ],
    thoracic: [[seat, [23,62,68,62]], [[43,15,49,31,43,59,38,42,52,37,59,39,47,37,66,62,68,95,59,64,58,95], [23,62,68,62]]],
    wrists: [
      [[48,13,48,30,48,59,38,43,27,36,61,42,71,35,40,77,36,96,55,77,59,96], [27,36,25,28,71,35,75,27]],
      [[48,13,48,30,48,59,38,43,27,36,61,42,71,35,40,77,36,96,55,77,59,96], [27,36,23,44,71,35,75,43]],
    ],
    ankle: [
      [[60,15,56,31,48,60,68,43,86,37,65,45,86,49,63,77,62,96,37,78,28,96], [88,15,88,96]],
      [[65,15,62,31,51,60,72,43,86,37,72,46,86,49,72,79,62,96,38,78,28,96], [88,15,88,96]],
    ],
    hip90: [
      [[46,34,48,49,49,76,33,62,24,76,63,62,74,76,72,69,85,77,64,87,43,94], [12,96,92,96]],
      [[52,34,50,49,49,76,35,62,24,76,65,62,74,76,30,69,16,77,36,87,57,94], [12,96,92,96]],
    ],
    chest: [
      [[44,15,44,32,44,59,23,37,23,22,66,37,66,22,38,79,35,96,51,79,56,96], [21,10,21,77,68,10,68,77]],
      [[49,15,49,32,44,59,23,37,23,22,66,37,66,22,38,79,35,96,51,79,56,96], [21,10,21,77,68,10,68,77]],
    ],
    shoulders: [
      [standing, []],
      [[48,13,48,30,48,59,63,34,81,36,70,48,67,35,40,77,36,96,55,77,59,96], []],
    ],
    lats: [
      [[47,15,47,32,42,60,64,34,82,43,65,38,82,46,39,78,36,96,49,78,48,96], [79,46,98,46,94,46,94,96]],
      [[56,46,53,38,29,54,70,40,82,43,68,42,82,46,31,77,38,96,26,77,32,96], [79,46,98,46,94,46,94,96]],
    ],
    hamstrings: [
      [seat, [23,62,65,62,32,62,32,96]],
      [[55,20,51,34,43,59,56,48,63,54,59,48,66,55,67,74,85,94,61,69,59,95], [23,62,65,62,32,62,32,96]],
    ],
    flexors: [
      [[54,13,54,30,54,58,69,38,85,43,68,42,85,48,58,77,61,96,48,77,44,96], [82,49,97,49,94,49,94,96]],
      [[56,13,56,30,57,58,70,38,85,43,68,42,85,48,63,77,61,96,44,76,32,96], [82,49,97,49,94,49,94,96]],
    ],
    calf: [
      [[56,14,53,32,47,59,69,39,87,31,68,43,87,43,63,79,63,96,39,77,34,96], [88,14,88,96]],
      [[65,14,61,32,49,59,72,39,87,31,75,44,87,43,65,79,63,96,36,77,27,96], [88,14,88,96]],
    ],
    glutes: [
      [seat, [23,62,65,62,32,62,32,96]],
      [[52,17,48,33,43,59,48,46,55,55,57,46,61,54,63,60,58,95,63,57,49,65], [23,62,65,62,32,62,32,96]],
    ],
  };

  function draw(canvas, id) {
    const context = canvas.getContext('2d');
    function lines(points, color, width) {
      context.strokeStyle = color;
      context.lineWidth = width;
      context.lineCap = 'round';
      for (let index = 0; index < points.length; index += 4) {
        context.beginPath();
        context.moveTo(points[index], points[index + 1]);
        context.lineTo(points[index + 2], points[index + 3]);
        context.stroke();
      }
    }
    poses[id].forEach(([points, support], index) => {
      context.save();
      context.translate(index * 130 + 12, 6);
      lines([12, 97, 95, 97], '#536481', 1.4);
      lines(support, '#91a8c4', 2);
      const segments = [[0,1], [1,2], [1,3], [3,4], [1,5], [5,6], [2,7], [7,8], [2,9], [9,10]];
      lines(segments.flatMap(([from, to]) => [...points.slice(from * 2, from * 2 + 2), ...points.slice(to * 2, to * 2 + 2)]),
        index ? '#baf777' : '#e7efff', 3.4);
      context.fillStyle = index ? '#baf777' : '#e7efff';
      context.beginPath();
      context.arc(points[0], points[1], 6, 0, 2 * Math.PI);
      context.fill();
      context.font = '12px system-ui';
      context.textAlign = 'center';
      context.fillText(index ? 'Movimento' : 'Início', 51, 117);
      context.restore();
    });
    lines([119,53,138,53,132,48,138,53,132,58,138,53], '#91a8c4', 2);
  }

  function showGuide(button) {
    const id = button.dataset.move;
    const [name, region, , , , benefit, instruction, description] = catalog[id];
    const dialog = document.createElement('dialog');
    dialog.className = 'session-editor';
    dialog.setAttribute('aria-labelledby', 'mob-guide-title');
    dialog.innerHTML = `<form method="dialog"><h2 id="mob-guide-title">${name}</h2>
      <canvas class="mob-illustration" width="256" height="130" role="img" aria-label="${description}">${description}</canvas>
      <p>${instruction}</p>
      <p class="meta">${region} · ${benefit}</p>
      <div class="actions"><button class="control" autofocus>Fechar</button></div></form>`;
    dialog.addEventListener('close', () => { dialog.remove(); button.focus({ preventScroll: true }); }, { once: true });
    document.body.append(dialog);
    draw(dialog.querySelector('canvas'), id);
    dialog.showModal();
  }

  function cooldownReserve() {
    const run = runFor(state.selected);
    return run.plan.cooldown.reduce((total, entry) => {
      if (entry.suspended || run.results[entry.id] === -1) return total;
      const units = Math.max(0, totalSets(entry) - (run.results[entry.id] ?? 0));
      return total + units * (entry.amount + 10);
    }, 0);
  }

  return { newData, cleanData, cleanRun, phasePanel, renderStandalone, handle, tick, record, pause, cooldownReserve };
})();
