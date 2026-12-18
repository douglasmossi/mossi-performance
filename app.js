const restOptions = [45, 60, 90, 120];
const storageKey = 'meu-treino-abc-v1';
const main = document.querySelector('#main');
const notice = document.querySelector('#notice');
const emptyState = () => ({ version: 3, selected: 'A', drafts: {}, history: [], plans: {}, custom: [], planBackups: [], mobility: mobility.newData() });
const preUpdateBackupKey = storageKey + ':antes-1.5';
let state = emptyState();
let storageError = false;
let frozenDrafts = [];
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    state = validateBackup(JSON.parse(saved));
    if (frozenDrafts.length) keepPreUpdateCopy(saved);
  }
} catch {
  storageError = true;
}

// Cópia única dos dados como estavam antes da versão 1.5, guardada antes de qualquer gravação
// quando uma sessão em andamento precisa continuar com a ficha anterior. Nada é apagado.
function keepPreUpdateCopy(saved) {
  try {
    if (localStorage.getItem(preUpdateBackupKey) === null) localStorage.setItem(preUpdateBackupKey, saved);
  } catch {
    // Sem espaço para a cópia: os dados principais seguem intactos.
  }
}
let noticeTimeout;
let view = '';
let evolutionExercise = defaultExercises[0].id;
const historyByDate = () => [...state.history].sort((a, b) => b.date - a.date);
const expanded = new Map();
const announcedLimits = new Map();
const restAlert = document.querySelector('#rest-alert');

function message(text) {
  notice.textContent = text;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { notice.textContent = ''; }, 5000);
}

function save(next = state) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
    cloud.changed();
    return true;
  } catch {
    message('Não foi possível salvar no dispositivo. Exporte um backup para guardar os registros desta aba.');
    return false;
  }
}

const formatDate = timestamp => new Date(timestamp).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' });
const formatNumber = value => Number(value).toLocaleString('pt-BR', { maximumFractionDigits: 8 });
const secondsSince = start => start ? Math.max(0, Math.floor((Date.now() - start) / 1000)) : 0;

function clock(seconds) {
  const minutes = Math.floor(seconds / 60);
  return String(minutes).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
}

function draft() {
  return state.drafts[state.selected] ??= { start: null, rest: 90, deadline: null, pain: '', sets: {} };
}

const planFor = letter => state.plans[letter] ?? workouts[letter].exercises;
const sessionExercises = session => session.exercises ?? legacyWorkouts[session.letter].exercises;
const activeExercises = () => draft().exercises ?? planFor(state.selected);
const replacements = () => uniqueExercises([...defaultExercises, ...state.custom]);
const chartExercises = () => uniqueExercises([
  ...replacements(),
  ...state.history.flatMap(sessionExercises),
  ...Object.values(state.plans).flat(),
  ...Object.values(legacyWorkouts).flatMap(workout => workout.exercises).filter(item => !defaultExercises.some(exercise => exercise.id === item.id)),
]);
const escapeHTML = value => String(value).replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

function lowerRestricted(exercise) {
  const current = draft();
  return exercise.lower && (!current.cleared || current.unstable);
}

function setData(exercise, index) {
  return draft().sets[exercise.id]?.[index] || { load: '', amount: '', done: false };
}

function editSet(exercise, index) {
  const sets = draft().sets;
  sets[exercise.id] ??= {};
  return sets[exercise.id][index] ??= { load: '', amount: '', done: false };
}

function doneCount(exercise) {
  return rowsFor(exercise).filter((_, index) => setData(exercise, index).done).length;
}

function lastLoad(exercise) {
  for (const session of historyByDate()) {
    const sets = session.sets[exercise.id];
    if (!sets) continue;
    const last = Object.values(sets).reverse().find(set => set.done && set.load !== '');
    if (last) return formatNumber(last.load) + ' kg';
  }
  return '—';
}

function renderExercise(exercise, index) {
  const open = expanded.get(exercise.id) ?? index === 0;
  const restricted = lowerRestricted(exercise);
  return `<details class="exercise" data-exercise="${exercise.id}" ${open ? 'open' : ''}>
    <summary>
      <span class="number">${String(index + 1).padStart(2, '0')}</span>
      <span><strong>${escapeHTML(exercise.name)}</strong><span class="meta">${exercise.sets} × ${escapeHTML(exercise.target)} ${exercise.unit === 'segundos' ? 's' : 'reps'}${exercise.sided ? ' por lado' : ''} · <b>Última carga ${lastLoad(exercise)}</b></span>
      <span class="meta" data-count>${doneCount(exercise)}/${rowsFor(exercise).length} marcadas</span>
      ${exercise.muscle ? `<span class="meta">${escapeHTML(exercise.muscle)} · ${escapeHTML(exercise.purpose)}</span>` : ''}
      ${exercise.note ? `<span class="meta">${escapeHTML(exercise.note)}</span>` : ''}
      <button type="button" class="control exercise-guide" data-action="guide" aria-haspopup="dialog"
        aria-label="Como fazer ${escapeHTML(exercise.name)}">Como fazer</button></span>
    </summary>
    <div class="exercise-actions"><button class="control" data-action="replace">Substituir aparelho</button></div>
    ${restricted ? '<p class="exercise-actions warning">Membros inferiores bloqueados nesta sessão.</p>' : ''}
    <div class="sets">${rowsFor(exercise).map((row, i) => {
      const set = setData(exercise, i);
      const name = `Série ${row.number}${row.side ? ' ' + row.side : ''}`;
      return `<div class="set" data-index="${i}">
        <span class="set-name">${row.number}${row.side ? '<br>' + row.side : ''}</span>
        <label>Carga (kg)<input data-field="load" ${restricted ? 'disabled' : ''} type="number" inputmode="decimal" min="0" step="any" placeholder="—" aria-label="Carga em kg, ${name}" value="${set.load}"></label>
        <label>${exercise.unit === 'segundos' ? 'Segundos' : 'Reps.'}<input data-field="amount" ${restricted ? 'disabled' : ''} type="number" inputmode="numeric" min="0" step="1" placeholder="—" aria-label="${exercise.unit}, ${name}" value="${set.amount}"></label>
        <button class="check" data-action="check" ${restricted && !set.done ? 'disabled' : ''} aria-pressed="${set.done}" aria-label="Marcar ${name.toLowerCase()} como feita">✓</button>
      </div>`;
    }).join('')}</div>
  </details>`;
}

function renderWorkout() {
  const current = draft();
  const workout = workouts[state.selected];
  const title = current.legacy ? 'Ficha anterior em andamento' : workout.title;
  const items = activeExercises();
  const total = items.reduce((sum, exercise) => sum + rowsFor(exercise).length, 0);
  main.innerHTML = `
    <header><h1>Meu treino</h1><p class="subtitle">Registre suas séries e acompanhe sua evolução.</p></header>
    <p class="subtitle schedule">Seg · CrossFit / Ter · A / Qua · CrossFit / Qui · B / Sex · CrossFit / Sáb · C / Dom · Descanso</p>
    <div class="tabs" role="group" aria-label="Escolher treino">${Object.keys(workouts).map(letter =>
      `<button data-letter="${letter}" aria-pressed="${letter === state.selected}">Treino ${letter}</button>`).join('')}</div>
    <section class="hero"><small>Treino ${state.selected}</small><h2>${title}</h2><p>${items.length} exercícios de musculação · Até 60 min nas três etapas</p></section>
    <div class="actions stage-links" role="group" aria-label="Ir para etapa do treino">
      <button class="control" data-action="go-stage" data-stage="warmup">Aquecimento</button>
      <button class="control" data-action="go-stage" data-stage="strength">Musculação</button>
      <button class="control" data-action="go-stage" data-stage="cooldown">Recuperação</button>
    </div>
    ${current.legacy ? '<p class="panel warning">A ficha atualizada entra em vigor na próxima sessão deste treino.</p>' : ''}
    ${Object.keys(state.plans).length ? `<section class="panel plan-tools"><p>Você está usando fichas personalizadas. Ao migrar para o ABC 1.3, uma cópia das fichas atuais ficará disponível em Backup.</p><button class="control" data-action="migrate">Migrar para o ABC 1.3</button></section>` : ''}
    <div class="grid">
      <section class="stack" aria-label="Etapas do treino">
        ${mobility.phasePanel(state.selected, 'warmup')}
        <div class="section-head"><h2 id="strength-stage" tabindex="-1">Musculação</h2><span id="progress-label"></span></div>
        <progress id="progress" max="${total}" value="0" aria-label="Séries marcadas"></progress>
        <div class="actions">
          <button class="control" id="training-focus" data-action="custom">Cadastrar exercício</button>
          <button class="control" data-action="fit-volume">Ajustar séries ao tempo restante</button>
        </div>
        ${items.map(renderExercise).join('')}
        ${mobility.phasePanel(state.selected, 'cooldown')}
        <section class="panel finish">
          <label>Dor no joelho durante o treino (opcional)
            <input id="pain" type="number" inputmode="numeric" min="0" max="10" step="1" placeholder="0 a 10" value="${current.pain}">
          </label>
          <div class="actions"><button class="primary" id="finish" data-action="finish">Concluir sessão</button></div>
        </section>
      </section>
      <aside class="tools" aria-label="Cronômetros e orientações">
        <section class="panel"><h2>Tempo de sessão</h2><div class="clock" id="session-clock">00:00</div>
          <p class="muted">Inclui aquecimento, musculação e recuperação</p>
          <button class="control" id="start" data-action="start">Iniciar sessão</button>
          <p class="warning" id="limit" role="status" hidden>60 min atingidos. Encerre a sessão e salve o que realizou.</p>
        </section>
        <section class="panel"><h2>Descanso</h2><div class="clock" id="rest-clock">01:30</div>
          <div class="timer-options" role="group" aria-label="Tempo de descanso">${restOptions.map(seconds =>
            `<button class="control" data-rest="${seconds}" aria-pressed="${current.rest === seconds}">${seconds} s</button>`).join('')}</div>
          <button class="control" id="rest-button" data-action="rest">Iniciar descanso</button>
        </section>
        <section class="panel knee"><h2>Joelhos e recuperação</h2>
          <p class="warning">Faça musculação de membros inferiores somente com liberação profissional. Na mobilidade, evite flexão profunda dos joelhos e alongamentos forçados. Pare se houver dor crescente ou falseio.</p>
          <label><input type="checkbox" id="clearance" ${current.cleared ? 'checked' : ''} ${current.unstable ? 'disabled' : ''}> Tenho liberação profissional para membros inferiores nesta sessão</label>
          <button class="control" data-action="unstable" ${current.unstable ? 'disabled' : ''}>${current.unstable ? 'Instabilidade registrada' : 'Registrar instabilidade'}</button>
        </section>
        <details class="guidance"><summary>Orientações do treino</summary><div><ul>
          <li>Evite a falha muscular. Termine as séries com 2–3 repetições de sobra.</li>
          <li>Se a dor no joelho passar de 3/10, alterar o movimento ou piorar no dia seguinte, reduza a carga ou a amplitude. Se persistir, pule o exercício e procure avaliação.</li>
        </ul><p>O app é uma ficha de treino e não substitui fisioterapia.</p></div></details>
      </aside>
    </div>`;
  updateProgress();
  updateClocks();
}

function updateProgress() {
  const count = activeExercises().reduce((sum, exercise) => sum + doneCount(exercise), 0);
  const progress = document.querySelector('#progress');
  progress.value = count;
  document.querySelector('#progress-label').textContent = `${count} de ${progress.max} marcadas`;
  document.querySelector('#finish').disabled = !draft().start;
}

function updateClocks() {
  if (view !== 'treino') return;
  const current = draft();
  const elapsed = secondsSince(current.start);
  const remaining = current.deadline ? Math.max(0, Math.ceil((current.deadline - Date.now()) / 1000)) : current.rest;
  for (const [id, value] of [['#session-clock', Math.min(3600, elapsed)], ['#rest-clock', remaining]]) {
    const display = document.querySelector(id);
    const text = clock(value);
    if (display.textContent !== text) display.textContent = text;
  }
  document.querySelector('#start').hidden = Boolean(current.start);
  document.querySelector('#limit').hidden = elapsed < 3600;
  main.querySelectorAll('[data-action="check"]').forEach(button => {
    const [exercise, index] = setContext(button);
    button.disabled = (elapsed >= 3600 || current.unstable || lowerRestricted(exercise)) && !setData(exercise, index).done;
  });
  document.querySelector('#rest-button').textContent = current.deadline && remaining > 0 ? 'Cancelar descanso' : 'Iniciar descanso';
  if (current.deadline && !remaining && !document.hidden && !document.querySelector('dialog[open]')) {
    restAlert.dataset.letter = state.selected;
    restAlert.dataset.deadline = String(current.deadline);
    restAlert.showModal();
  }
  if (elapsed >= 3600 && announcedLimits.get(state.selected) !== current.start) {
    announcedLimits.set(state.selected, current.start);
    message('60 min atingidos. Encerre a sessão e salve o que realizou.');
  }
}

function startSession(beginStrength = false) {
  const current = draft();
  current.start ??= Date.now();
  if (beginStrength && current.mobility?.phase) {
    mobility.pause(current.mobility, state.selected);
    renderWorkout();
  }
  save();
  updateProgress();
  updateClocks();
}

function fitStrengthVolume() {
  const current = draft();
  const reduction = new Map();
  const items = activeExercises().map(exercise => ({ ...exercise }));
  const eligible = items.filter(exercise => !lowerRestricted(exercise));
  const available = Math.max(0, 3600 - secondsSince(current.start) - mobility.cooldownReserve());
  const estimate = rows => rows * (current.rest + 35);
  let pending = eligible.reduce((total, exercise) =>
    total + rowsFor(exercise).length - doneCount(exercise), 0);
  for (const exercise of eligible.reverse()) {
    if (estimate(pending) <= available) break;
    const recorded = Object.entries(current.sets[exercise.id] ?? {}).filter(([, set]) =>
      set.done || set.load !== '' || set.amount !== '');
    const perSet = exercise.sided ? 2 : 1;
    const retained = Math.max(1, ...recorded.map(([index]) => Math.floor(Number(index) / perSet) + 1));
    while (exercise.sets > retained && estimate(pending) > available) {
      exercise.sets -= 1;
      pending -= perSet;
      reduction.set(exercise.id, exercise.sets);
    }
  }
  if (!reduction.size) {
    message(estimate(pending) > available ? 'O tempo está curto. Pule as séries restantes para reservar tempo à recuperação.'
      : 'As séries restantes cabem na estimativa de tempo.');
    return;
  }
  const detail = items.filter(item => reduction.has(item.id)).map(item => item.name + ' · ' + item.sets + ' séries').join('\n');
  const remaining = estimate(pending) > available ? '\n\nSe o tempo ainda ficar curto, pule séries para iniciar a recuperação.' : '';
  if (!confirm('Reduzir séries nesta sessão para reservar tempo ao alongamento?\n\n' + detail + remaining)) return;
  const sets = Object.fromEntries(Object.entries(current.sets).map(([id, rows]) => {
    if (!reduction.has(id)) return [id, rows];
    const exercise = items.find(item => item.id === id);
    return [id, Object.fromEntries(Object.entries(rows).filter(([index]) => Number(index) < rowsFor(exercise).length))];
  }));
  if (save({ ...state, drafts: { ...state.drafts, [state.selected]: { ...current, sets, exercises: items } } })) {
    renderWorkout();
    message('Séries ajustadas para esta sessão. Mantenha a carga planejada.');
  }
}

function finishSession() {
  const current = draft();
  if (!current.start) return;
  const pain = document.querySelector('#pain');
  if (!pain.reportValidity()) return;
  const invalid = [...main.querySelectorAll('.set input')].find(input => !input.validity.valid);
  if (invalid) {
    invalid.closest('details').open = true;
    invalid.reportValidity();
    return;
  }
  const session = {
    id: Date.now().toString(36) + Math.random().toString(36).slice(2),
    letter: state.selected, date: current.start, duration: Math.min(3600, secondsSince(current.start)),
    pain: current.pain, nextPain: '', sets: current.sets, exercises: activeExercises(),
    cleared: Boolean(current.cleared), unstable: Boolean(current.unstable),
  };
  const next = { ...state, drafts: { ...state.drafts }, history: [session, ...state.history] };
  const mobilityRecord = mobility.record(current.mobility, state.selected, session.id);
  if (mobilityRecord) next.mobility = { ...state.mobility, history: [mobilityRecord, ...state.mobility.history] };
  delete next.drafts[state.selected];
  if (save(next)) {
    location.hash = 'historico';
    message('Sessão salva no histórico.');
  }
}

function recordedSets(session, exercise) {
  const records = session.sets[exercise.id] || {};
  return rowsFor(exercise).flatMap((row, index) => {
    const set = records[index];
    return set && (set.done || set.load !== '' || set.amount !== '') ? [{ ...row, ...set }] : [];
  });
}

function describeSet(exercise, set) {
  const load = set.load === '' ? '— kg' : formatNumber(set.load) + ' kg';
  const amount = set.amount === '' ? '—' : formatNumber(set.amount);
  return `Série ${set.number}${set.side ? ' ' + set.side : ''} · ${load} · ${amount} ${exercise.unit === 'segundos' ? 's' : 'reps'}`;
}

function renderHistory(openSessions = []) {
  const history = historyByDate();
  const now = Date.now();
  const recent = history.filter(session => session.date <= now && session.date >= now - 7 * 86400000).length;
  const volume = history.reduce((total, session) => total + sessionExercises(session)
    .filter(exercise => exercise.unit === 'repetições')
    .flatMap(exercise => recordedSets(session, exercise))
    .filter(set => set.done && set.load !== '' && set.amount !== '')
    .reduce((sum, set) => sum + set.load * set.amount, 0), 0);
  main.innerHTML = `<header><h1>Histórico</h1><p class="subtitle">Consulte suas sessões e compare os registros por exercício.</p></header>
    <div class="page-stack">
      <section class="panel"><h2>Constância e volume</h2>
        <dl class="history-metrics">
          <div><dt>Sessões registradas</dt><dd>${history.length}</dd></div>
          <div><dt>Sessões nos últimos 7 dias</dt><dd>${recent}</dd></div>
          <div><dt>Volume total (kg × reps)</dt><dd>${formatNumber(volume)}</dd></div>
        </dl>
      </section>
      <section class="panel"><h2>Evolução por exercício</h2>
        <label for="evolution" class="actions">Exercício</label>
        <select id="evolution">${chartExercises().map(exercise => `<option value="${exercise.id}">${escapeHTML(exercise.name)}${/^[ABC]\d$/.test(exercise.id) && !defaultExercises.some(item => item.id === exercise.id) ? ' · Ficha anterior ' + exercise.id[0] : ''}</option>`).join('')}</select>
        <div id="chart" class="chart"></div>
      </section>
      <section class="stack"><div class="section-head"><h2>Sessões anteriores</h2><span>${state.history.length} no histórico</span></div>
        <div class="history-list">${history.map(session => `
          <details class="exercise" data-session="${session.id}" ${openSessions.includes(session.id) ? 'open' : ''}><summary><strong>Treino ${session.letter} · ${formatDate(session.date)}</strong><span class="muted">${clock(session.duration)}</span></summary>
            <div class="session-body">
              <p class="muted">Dor durante o treino · ${session.pain === '' ? 'Sem registro' : session.pain + '/10'}</p>
              ${session.unstable ? '<p class="warning">Instabilidade registrada nesta sessão.</p>' : ''}
              <label>Dor na manhã seguinte (opcional)
                <input data-next-pain="${session.id}" type="number" inputmode="numeric" min="0" max="10" step="1" placeholder="0 a 10" value="${session.nextPain}">
              </label>
              ${sessionExercises(session).map(exercise => {
                const sets = recordedSets(session, exercise);
                return sets.length ? `<div><strong>${escapeHTML(exercise.name)}</strong><ul>${sets.map(set =>
                  `<li>${describeSet(exercise, set)}${set.done ? '' : ' · Não marcada'}</li>`).join('')}</ul></div>` : '';
              }).join('')}
              <div class="actions">
                <button class="control" data-action="edit-session">Editar sessão</button>
                <button class="control danger" data-action="delete-session">Excluir sessão</button>
              </div>
            </div>
          </details>`).join('') || '<p class="panel muted">Nenhuma sessão concluída ainda.</p>'}</div>
      </section>
    </div>`;
  const evolution = document.querySelector('#evolution');
  if ([...evolution.options].some(option => option.value === evolutionExercise)) evolution.value = evolutionExercise;
  renderEvolution();
}

function renderEvolution() {
  const exercise = chartExercises().find(item => item.id === document.querySelector('#evolution').value);
  const series = state.history.map(session => ({
    date: session.date,
    sets: sessionExercises(session).filter(item => item.id === exercise.id)
      .flatMap(item => recordedSets(session, item)).filter(set => set.done),
  })).filter(item => item.sets.length).sort((a, b) => b.date - a.date);
  const chart = document.querySelector('#chart');
  const best = (sets, key) => sets.reduce((max, set) =>
    set[key] === '' ? max : Math.max(max ?? 0, set[key]), null);
  const allSets = series.flatMap(item => item.sets);
  const bestLoad = best(allSets, 'load');
  const bestAmount = best(allSets, 'amount');
  const unit = exercise.unit === 'segundos' ? 's' : 'reps';
  const peak = (value, max, label, suffix) => value === null ? '' :
    `<div class="peak"><span>${label} · ${formatNumber(value)} ${suffix}</span>
      <progress aria-label="${label}" value="${value}" max="${Math.max(1, max)}"></progress></div>`;
  chart.innerHTML = series.length ? `
    <p class="chart-summary">Recordes pessoais · ${bestLoad === null ? '—' : formatNumber(bestLoad) + ' kg'} · ${bestAmount === null ? '—' : formatNumber(bestAmount) + ' ' + unit}</p>
    <p class="chart-summary">Séries marcadas por sessão</p>
    <table aria-label="Evolução de carga e desempenho"><thead><tr><th scope="col">Sessão</th><th scope="col">Carga e ${exercise.unit}</th></tr></thead>
      <tbody>${series.map(item => `<tr><td>${formatDate(item.date)}</td><td>${item.sets.map(set => describeSet(exercise, set)).join('<br>')}
        ${peak(best(item.sets, 'load'), bestLoad, 'Maior carga', 'kg')}
        ${peak(best(item.sets, 'amount'), bestAmount, 'Maior marca', unit)}</td></tr>`).join('')}</tbody>
    </table>` : '<p class="muted">Nenhuma série marcada para este exercício.</p>';
}

function localDateValue(timestamp) {
  const date = new Date(timestamp);
  return new Date(timestamp - date.getTimezoneOffset() * 60000).toISOString().slice(0, 19);
}

function editSession(session, trigger) {
  const dialog = document.createElement('dialog');
  dialog.className = 'session-editor';
  dialog.setAttribute('aria-labelledby', 'editor-title');
  dialog.innerHTML = `<form>
    <h2 id="editor-title">Editar sessão · Treino ${session.letter}</h2>
    <div class="edit-fields">
      <label>Data e hora<input name="date" type="datetime-local" step="1" required value="${localDateValue(session.date)}"></label>
      <label>Duração (segundos)<input name="duration" type="number" inputmode="numeric" min="0" max="${Number.MAX_SAFE_INTEGER}" step="1" required value="${session.duration}"></label>
      <label>Dor durante o treino<input name="pain" type="number" inputmode="numeric" min="0" max="10" placeholder="0 a 10" value="${session.pain}"></label>
      <label>Dor na manhã seguinte<input name="nextPain" type="number" inputmode="numeric" min="0" max="10" placeholder="0 a 10" value="${session.nextPain}"></label>
    </div>
    ${sessionExercises(session).map(exercise => `
      <details class="exercise"><summary><strong>${escapeHTML(exercise.name)}${exercise.sided ? ' · por lado' : ''}</strong></summary>
        <div class="sets">${rowsFor(exercise).map((row, index) => {
          const set = session.sets[exercise.id]?.[index] || { load: '', amount: '', done: false };
          return `<div class="set" data-edit-set="${exercise.id}" data-index="${index}">
            <span class="set-name">${row.number} ${row.side}</span>
            <label>Carga (kg)<input type="number" inputmode="decimal" min="0" step="any" value="${set.load}"></label>
            <label>${exercise.unit === 'segundos' ? 'Segundos' : 'Reps.'}<input type="number" inputmode="numeric" min="0" max="${Number.MAX_SAFE_INTEGER}" value="${set.amount}"></label>
            <label class="edit-done">Feita<input type="checkbox" ${set.done ? 'checked' : ''}></label>
          </div>`;
        }).join('')}</div>
      </details>`).join('')}
    <div class="actions editor-actions">
      <button type="button" class="control" data-cancel>Cancelar</button>
      <button type="submit" class="primary">Salvar alterações</button>
    </div>
  </form>`;
  const form = dialog.querySelector('form');
  dialog.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (trigger.isConnected) trigger.focus();
  }, { once: true });
  form.addEventListener('invalid', event => {
    const details = event.target.closest('details');
    if (details) details.open = true;
  }, true);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = form.elements;
    const editedDate = fields.date.value === localDateValue(session.date) ? session.date : new Date(fields.date.value).getTime();
    if (!Number.isFinite(editedDate) || editedDate <= 0) {
      fields.date.setCustomValidity('Informe uma data posterior a 1º de janeiro de 1970.');
      fields.date.reportValidity();
      return;
    }
    const numberOrEmpty = input => input.value === '' ? '' : input.valueAsNumber;
    const sets = {};
    form.querySelectorAll('[data-edit-set]').forEach(row => {
      const [loadInput, amountInput, doneInput] = row.querySelectorAll('input');
      const set = { load: numberOrEmpty(loadInput), amount: numberOrEmpty(amountInput), done: doneInput.checked };
      if (set.done || set.load !== '' || set.amount !== '') {
        (sets[row.dataset.editSet] ??= {})[row.dataset.index] = set;
      }
    });
    const edited = { ...session, date: editedDate, duration: fields.duration.valueAsNumber,
      pain: numberOrEmpty(fields.pain), nextPain: numberOrEmpty(fields.nextPain), sets };
    if (!save({ ...state, history: state.history.map(item => item.id === session.id ? edited : item) })) return;
    dialog.close();
    refreshHistory();
    main.querySelector(`[data-session="${session.id}"] [data-action="edit-session"]`)?.focus({ preventScroll: true });
    message('Sessão atualizada.');
  });
  form.elements.date.addEventListener('input', event => event.target.setCustomValidity(''));
  document.body.append(dialog);
  dialog.showModal();
}

function refreshHistory() {
  renderHistory([...main.querySelectorAll('[data-session][open]')].map(details => details.dataset.session));
}

function deleteSession(session) {
  if (!confirm(`Excluir a sessão do treino ${session.letter} de ${formatDate(session.date)}? Essa ação não pode ser desfeita.`)) return;
  if (!save({ ...state, history: state.history.filter(item => item.id !== session.id) })) return;
  refreshHistory();
  main.querySelector('.history-list summary, #evolution')?.focus({ preventScroll: true });
  message('Sessão excluída. Histórico e indicadores atualizados.');
}

function renderBackup() {
  main.innerHTML = `<header><h1>Backup</h1><p class="subtitle">Guarde uma cópia dos seus registros ou restaure um arquivo JSON.</p></header>
    <div class="page-stack">
      ${cloud.panel()}
      ${state.planBackups.length ? `<section class="panel"><h2>Fichas anteriores</h2>
        <p class="subtitle">As cópias das fichas também estão incluídas no backup completo.</p>
        <div class="actions">${state.planBackups.map((backup, index) =>
          `<button class="control" data-action="export-plan" data-index="${index}">Baixar fichas · ${formatDate(backup.date)}</button>
          <button class="control" data-action="restore-plan" data-index="${index}">Restaurar fichas · ${formatDate(backup.date)}</button>`).join('')}</div>
      </section>` : ''}
      <section class="panel"><h2>Exportar dados</h2><p class="subtitle">Baixe o histórico, os rascunhos, as fichas e os registros de mobilidade e musculação.</p>
        <div class="actions"><button class="primary" data-action="export">Exportar backup JSON</button></div>
      </section>
      <section class="panel"><h2>Restaurar dados</h2><p class="subtitle">O backup completo substitui os dados deste dispositivo. Um arquivo de fichas altera somente as próximas fichas.</p>
        <div class="actions"><button class="control" data-action="import">Escolher arquivo JSON</button><input type="file" id="import-file" accept=".json,application/json" hidden></div>
      </section>
    </div>`;
}

function render() {
  const route = location.hash.slice(1);
  view = ['mobilidade', 'historico', 'backup'].includes(route) ? route : 'treino';
  document.querySelectorAll('[data-view]').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  ({ treino: renderWorkout, mobilidade: mobility.renderStandalone, historico: renderHistory, backup: renderBackup })[view]();
}

function trainingDialog(title, fields, trigger, submit) {
  const dialog = document.createElement('dialog');
  dialog.className = 'session-editor';
  dialog.setAttribute('aria-labelledby', 'training-dialog-title');
  dialog.innerHTML = `<form>
    <h2 id="training-dialog-title">${title}</h2>
    ${fields}
    <div class="actions editor-actions">
      <button type="button" class="control" data-cancel>Cancelar</button>
      <button type="submit" class="primary">Salvar</button>
    </div>
  </form>`;
  const form = dialog.querySelector('form');
  form.querySelector('[data-cancel]').addEventListener('click', () => dialog.close());
  form.addEventListener('submit', event => {
    event.preventDefault();
    if (submit(form.elements)) dialog.close();
  });
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (trigger.isConnected) trigger.focus();
    else main.querySelector('#training-focus')?.focus({ preventScroll: true });
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

function showExerciseGuide(trigger) {
  const id = trigger.closest('[data-exercise]').dataset.exercise;
  const exercise = activeExercises().find(item => item.id === id);
  const guide = Object.hasOwn(exerciseGuides, id) ? exerciseGuides[id] : '';
  const search = 'https://www.youtube.com/results?search_query=' +
    encodeURIComponent('como fazer ' + exercise.name);
  const dialog = document.createElement('dialog');
  dialog.className = 'session-editor';
  dialog.setAttribute('aria-labelledby', 'exercise-guide-title');
  dialog.innerHTML = `<form method="dialog">
    <h2 id="exercise-guide-title">${escapeHTML(exercise.name)}</h2>
    ${guide ? `<p>${escapeHTML(guide)}</p>` : ''}
    <a class="control exercise-guide-link" href="${search}" target="_blank" rel="noopener noreferrer">
      Buscar demonstrações no YouTube (abre outra aba)
    </a>
    <div class="actions"><button class="control" autofocus>Fechar</button></div>
  </form>`;
  dialog.addEventListener('close', () => {
    dialog.remove();
    trigger.focus({ preventScroll: true });
  }, { once: true });
  document.body.append(dialog);
  dialog.showModal();
}

function registerExercise(trigger) {
  trainingDialog('Cadastrar exercício', `
    <label>Exercício e aparelho<input name="exerciseName" required maxlength="100"></label>
    <label>Grupo muscular<input name="muscle" required maxlength="100"></label>
    <label>Finalidade para o CrossFit<input name="purpose" required maxlength="200"></label>
    <label>Séries<input name="sets" type="number" inputmode="numeric" min="1" max="20" required value="3"></label>
    <label>Repetições ou faixa<input name="target" required maxlength="24" value="12"></label>
    <label><input type="checkbox" name="sided"> Registrar separadamente por lado</label>
    <label><input type="checkbox" name="lower"> Exercício de membros inferiores</label>
  `, trigger, fields => {
    for (const input of [fields.exerciseName, fields.muscle, fields.purpose, fields.target]) {
      if (!input.value.trim()) {
        input.value = '';
        input.reportValidity();
        return false;
      }
    }
    const id = 'custom-' + Array.from(crypto.getRandomValues(new Uint32Array(4)), part => part.toString(16).padStart(8, '0')).join('');
    const exercise = { id, name: fields.exerciseName.value.trim(), sets: fields.sets.valueAsNumber,
      target: fields.target.value.trim(), unit: 'repetições', muscle: fields.muscle.value.trim(),
      purpose: fields.purpose.value.trim(), sided: fields.sided.checked, lower: fields.lower.checked };
    if (!save({ ...state, custom: [...state.custom, exercise] })) return false;
    message('Exercício cadastrado. Use Substituir aparelho para adicioná-lo à ficha.');
    return true;
  });
}

function replaceExercise(trigger) {
  const current = draft();
  const items = activeExercises();
  const id = trigger.closest('[data-exercise]').dataset.exercise;
  const slot = items.findIndex(exercise => exercise.id === id);
  const hasData = Object.values(current.sets[id] || {}).some(set => set.done || set.load !== '' || set.amount !== '');
  const planned = planFor(state.selected);
  const available = replacements().filter(exercise => !items.some(item => item.id === exercise.id));
  if (hasData) {
    message('Este exercício já tem registros nesta sessão. Conclua a sessão antes de substituir o aparelho.');
    return;
  }
  trainingDialog('Substituir aparelho', `
    <label>Exercício substituto<select name="replacement" required><option value="">Escolha um exercício</option>
      ${available.map(exercise => `<option value="${exercise.id}">${escapeHTML(exercise.name)}</option>`).join('')}
    </select></label>
    <label>Aplicar a<select name="scope">
      <option value="session">Somente nesta sessão</option>
      ${current.legacy || !planned[slot] ? '' : '<option value="plan">Nesta sessão e nas próximas</option>'}
    </select></label>
  `, trigger, fields => {
    const replacement = available.find(exercise => exercise.id === fields.replacement.value);
    const permanent = fields.scope.value === 'plan';
    if (permanent && planned.some((exercise, index) => index !== slot && exercise.id === replacement.id)) {
      message('O exercício já faz parte da ficha permanente deste treino.');
      return false;
    }
    const sets = { ...current.sets };
    delete sets[id];
    const updatedDraft = { ...current, sets, exercises: items.map((exercise, index) => index === slot ? replacement : exercise) };
    const plans = permanent
      ? { ...state.plans, [state.selected]: planned.map((exercise, index) => index === slot ? replacement : exercise) }
      : state.plans;
    if (!save({ ...state, plans, drafts: { ...state.drafts, [state.selected]: updatedDraft } })) return false;
    expanded.set(replacement.id, true);
    renderWorkout();
    return true;
  });
}

function draftHasData(current) {
  return Boolean(current.start || current.exercises || current.unstable || current.pain !== '' ||
    Object.keys(current.sets).length);
}

function migratePlans() {
  if (!confirm('Usar o ABC 1.3 nas próximas sessões e guardar uma cópia das fichas personalizadas em Backup?')) return;
  const drafts = Object.fromEntries(Object.entries(state.drafts).map(([letter, current]) => {
    const previous = state.plans[letter];
    const inProgress = draftHasData(current);
    return [letter, previous && inProgress ? { ...current, exercises: current.exercises ?? previous, legacy: true } : current];
  }));
  const planBackups = [...state.planBackups, { date: Date.now(), plans: state.plans }];
  if (save({ ...state, plans: {}, drafts, planBackups })) {
    renderWorkout();
    message('ABC 1.3 ativado. As fichas anteriores estão em Backup.');
  }
}

function exportPlans(index) {
  exportBackup(state.planBackups[index], 'mossi-performance-fichas');
}

function restorePlans(plans) {
  if (!confirm('Usar estas fichas nas próximas sessões? As fichas personalizadas atuais serão guardadas em Backup.')) return;
  const drafts = Object.fromEntries(Object.entries(state.drafts).map(([letter, current]) => {
    const inProgress = draftHasData(current);
    return [letter, inProgress ? { ...current, exercises: current.exercises ?? planFor(letter), legacy: true } : current];
  }));
  const planBackups = Object.keys(state.plans).length
    ? [...state.planBackups, { date: Date.now(), plans: state.plans }]
    : state.planBackups;
  if (save({ ...state, drafts, plans, planBackups })) {
    renderBackup();
    message('Fichas restauradas para as próximas sessões.');
  }
}

function validateBackup(data) {
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const letter = value => ['A', 'B', 'C'].includes(value);
  const integer = (value, min, max = Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(value) && value >= min && value <= max;
  const timestamp = value => integer(value, 1, 8640000000000000);
  const pain = value => value === '' || integer(value, 0, 10);
  function check(condition) {
    if (!condition) throw new Error('Backup inválido');
  }
  function cleanSets(value, items) {
    check(object(value));
    return Object.fromEntries(Object.entries(value).map(([id, records]) => {
      const exercise = items.find(item => item.id === id);
      check(exercise && object(records));
      return [id, Object.fromEntries(Object.entries(records).map(([index, set]) => {
        check(/^(0|[1-9][0-9]*)$/.test(index) && Number(index) < rowsFor(exercise).length && object(set));
        const { load, amount, done } = set;
        check((load === '' || (Number.isFinite(load) && load >= 0)) && (amount === '' || integer(amount, 0)) && typeof done === 'boolean');
        return [index, { load, amount, done }];
      }))];
    }));
  }
  const text = (value, max) => typeof value === 'string' && value.trim().length > 0 && value.length <= max;
  function cleanExercises(items) {
    check(Array.isArray(items));
    const exerciseIds = new Set();
    return items.map(item => {
      check(object(item));
      const { id, name, sets, target, unit, muscle, purpose, sided = false, lower = false, note } = item;
      check(typeof id === 'string' && /^[A-Za-z0-9][A-Za-z0-9_-]{0,79}$/.test(id) && !exerciseIds.has(id));
      check(text(name, 100) && integer(sets, 1, 20) && text(target, 24) && ['repetições', 'segundos'].includes(unit));
      check(typeof sided === 'boolean' && typeof lower === 'boolean' &&
        (note === undefined || typeof note === 'string') &&
        (muscle === undefined || text(muscle, 100)) && (purpose === undefined || text(purpose, 200)));
      exerciseIds.add(id);
      return { id, name, sets, target, unit, muscle, purpose, sided, lower, note };
    });
  }
  function cleanPlans(value) {
    check(object(value));
    return Object.fromEntries(Object.entries(value).map(([key, items]) => {
      check(letter(key) && items?.length > 0);
      return [key, cleanExercises(items)];
    }));
  }
  check(object(data) && [1, 2, 3].includes(data.version) && letter(data.selected) && object(data.drafts) && Array.isArray(data.history));
  const plans = cleanPlans(data.plans ?? {});
  const custom = cleanExercises(data.custom ?? []);
  check(Array.isArray(data.planBackups ?? []));
  const planBackups = (data.planBackups ?? []).map(backup => {
    check(object(backup) && timestamp(backup.date));
    return { date: backup.date, plans: cleanPlans(backup.plans) };
  });
  const drafts = Object.fromEntries(Object.entries(data.drafts).map(([key, value]) => {
    check(letter(key) && object(value));
    const { start, rest, deadline, pain: during, sets } = value;
    check((start === null || timestamp(start)) && restOptions.includes(rest) && (deadline === null || timestamp(deadline)) && pain(during));
    let legacy = Boolean(value.legacy || (data.version === 1 && !plans[key] && draftHasData(value)));
    let exercises = value.exercises === undefined
      ? (data.version === 1 && draftHasData(value) ? plans[key] ?? legacyWorkouts[key].exercises : undefined)
      : cleanExercises(value.exercises);
    // Sessão iniciada com a ficha anterior deste treino (ex.: Treino B da 1.4 com remada articulada):
    // termina com a ficha anterior e a nova vale a partir da próxima sessão.
    const previous = previousWorkouts[key]?.exercises;
    if (exercises === undefined && !plans[key] && previous && object(sets) &&
      Object.keys(sets).some(id => !workouts[key].exercises.some(item => item.id === id)) &&
      Object.keys(sets).every(id => previous.some(item => item.id === id))) {
      exercises = previous;
      legacy = true;
      frozenDrafts.push(key);
    }
    return [key, { start, rest, deadline, pain: during, legacy, exercises,
      cleared: value.cleared === true, unstable: value.unstable === true,
      mobility: value.mobility === undefined ? undefined : mobility.cleanRun(value.mobility),
      sets: cleanSets(sets, exercises ?? plans[key] ?? workouts[key].exercises) }];
  }));
  const ids = new Set();
  const history = data.history.map(session => {
    check(object(session));
    const { id, letter: key, date, duration, pain: during, nextPain, sets } = session;
    check(typeof id === 'string' && /^[a-z0-9]{1,64}$/.test(id) && !ids.has(id));
    check(letter(key) && timestamp(date) && integer(duration, 0) && pain(during) && pain(nextPain));
    ids.add(id);
    const exercises = session.exercises === undefined ? undefined : cleanExercises(session.exercises);
    return { id, letter: key, date, duration, pain: during, nextPain, exercises,
      cleared: session.cleared === true, unstable: session.unstable === true,
      sets: cleanSets(sets, exercises ?? legacyWorkouts[key].exercises) };
  });
  return { version: 3, selected: data.selected, drafts, history, plans, custom, planBackups, mobility: mobility.cleanData(data.mobility) };
}

async function restore(file) {
  try {
    const data = JSON.parse(await file.text());
    if (data && data.version === undefined && data.plans && Number.isSafeInteger(data.date)) {
      restorePlans(validateBackup({ ...emptyState(), plans: data.plans }).plans);
      return;
    }
    const next = validateBackup(data);
    if (confirm('Substituir os registros deste dispositivo pelo conteúdo do backup?') && save(next)) {
      cloud.restored();
      expanded.clear();
      renderBackup();
      message('Backup restaurado.');
    }
  } catch {
    message('Arquivo inválido. Escolha um backup JSON exportado pelo Mossi Performance.');
  }
}

function exportBackup(data = state, filename = 'mossi-performance') {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename + '-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function setContext(element) {
  const id = element.closest('[data-exercise]').dataset.exercise;
  return [activeExercises().find(item => item.id === id), Number(element.closest('[data-index]').dataset.index)];
}

document.querySelector('nav').addEventListener('click', event => {
  const button = event.target.closest('[data-view]');
  if (button) location.hash = button.dataset.view;
});

main.addEventListener('toggle', event => {
  const details = event.target;
  if (details.isConnected && details.dataset.exercise) expanded.set(details.dataset.exercise, details.open);
}, true);

main.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  const { letter, rest, action, mobAction } = button.dataset;
  if (button.dataset.cloud) {
    cloud.handle(button);
    return;
  }
  if (mobAction) {
    mobility.handle(button);
    return;
  }
  if (letter && letter !== state.selected) {
    if (draft().mobility?.phase) mobility.pause(draft().mobility, state.selected);
    state.selected = letter;
    save();
    renderWorkout();
    return;
  }
  if (rest) {
    const current = draft();
    current.rest = Number(rest);
    current.deadline = null;
    main.querySelectorAll('[data-rest]').forEach(option => option.setAttribute('aria-pressed', String(option === button)));
    save();
    updateClocks();
    return;
  }
  switch (action) {
    case 'guide':
      event.preventDefault();
      showExerciseGuide(button);
      break;
    case 'custom': registerExercise(button); break;
    case 'replace': replaceExercise(button); break;
    case 'migrate': migratePlans(); break;
    case 'restore-plan': restorePlans(state.planBackups[Number(button.dataset.index)].plans); break;
    case 'export-plan': exportPlans(Number(button.dataset.index)); break;
    case 'go-stage': {
      const target = button.dataset.stage === 'strength'
        ? main.querySelector('#strength-stage')
        : main.querySelector(`[data-mob-phase="${button.dataset.stage}"] h2`);
      target?.focus({ preventScroll: true });
      target?.scrollIntoView({ block: 'start' });
      break;
    }
    case 'fit-volume': fitStrengthVolume(); break;
    case 'unstable': {
      if (draft().mobility) mobility.pause(draft().mobility, state.selected);
      const current = { ...draft(), start: draft().start ?? Date.now(), unstable: true, cleared: false, deadline: null };
      if (save({ ...state, drafts: { ...state.drafts, [state.selected]: current } })) {
        renderWorkout();
        message('Interrompa o treino. Os registros da sessão podem ser salvos.');
      }
      break;
    }
    case 'start': startSession(); break;
    case 'finish': finishSession(); break;
    case 'rest': {
      const current = draft();
      const now = Date.now();
      current.deadline = current.deadline > now ? null : now + current.rest * 1000;
      save();
      updateClocks();
      break;
    }
    case 'check': {
      const row = button.closest('.set');
      const invalid = [...row.querySelectorAll('input')].find(input => !input.validity.valid);
      if (invalid) {
        invalid.reportValidity();
        break;
      }
      const [exercise, index] = setContext(button);
      const set = editSet(exercise, index);
      if (!set.done && (draft().unstable || lowerRestricted(exercise) || secondsSince(draft().start) >= 3600)) break;
      set.done = !set.done;
      if (set.done) draft().deadline = Date.now() + draft().rest * 1000;
      button.setAttribute('aria-pressed', String(set.done));
      button.closest('details').querySelector('[data-count]').textContent = `${doneCount(exercise)}/${rowsFor(exercise).length} marcadas`;
      startSession(true);
      break;
    }
    case 'edit-session':
    case 'delete-session': {
      const session = state.history.find(item => item.id === button.closest('[data-session]').dataset.session);
      if (action === 'edit-session') editSession(session, button);
      else deleteSession(session);
      break;
    }
    case 'export': exportBackup(); break;
    case 'import': document.querySelector('#import-file').click(); break;
  }
});

main.addEventListener('input', event => {
  const input = event.target;
  if (!(input instanceof HTMLInputElement) || input.type !== 'number' || !input.validity.valid) return;
  const value = input.value === '' ? '' : input.valueAsNumber;
  if (input.dataset.field) editSet(...setContext(input))[input.dataset.field] = value;
  else if (input.id === 'pain') draft().pain = value;
  else if (input.dataset.nextPain) state.history.find(session => session.id === input.dataset.nextPain).nextPain = value;
  else return;
  save();
});

main.addEventListener('change', event => {
  const input = event.target;
  if (input.id === 'clearance') {
    const current = { ...draft(), cleared: input.checked };
    save({ ...state, drafts: { ...state.drafts, [state.selected]: current } });
    renderWorkout();
    document.querySelector('#clearance').focus();
  }
  if (input.id === 'evolution') {
    evolutionExercise = input.value;
    renderEvolution();
  }
  if (input.dataset.nextPain && !input.validity.valid) {
    input.reportValidity();
    input.value = state.history.find(session => session.id === input.dataset.nextPain).nextPain;
    message('Use um número inteiro de 0 a 10.');
  }
  if (input.id === 'import-file' && input.files[0]) {
    restore(input.files[0]);
    input.value = '';
  }
});

protocol.attach();

function dismissRestAlert(event) {
  event?.preventDefault();
  const current = state.drafts[restAlert.dataset.letter];
  if (current?.deadline === Number(restAlert.dataset.deadline)) {
    current.deadline = null;
    save();
  }
  restAlert.close();
  updateClocks();
}

restAlert.addEventListener('submit', dismissRestAlert);
restAlert.addEventListener('cancel', dismissRestAlert);

window.addEventListener('hashchange', () => {
  if (restAlert.open) dismissRestAlert();
  if (view === 'treino' && draft().mobility?.phase) {
    mobility.pause(draft().mobility, state.selected);
    save();
  }
  if (view === 'mobilidade' && state.mobility.solo?.phase) {
    mobility.pause(state.mobility.solo, 'solo');
    save();
  }
  render();
  window.scrollTo(0, 0);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) {
    updateClocks();
    mobility.tick();
  }
});
document.querySelector('.brand').setAttribute('aria-label', 'Mossi Performance ' + appVersion);
render();
setInterval(() => { updateClocks(); mobility.tick(); }, 250);
if (storageError) message('Não foi possível ler os registros locais. Você pode restaurar um backup.');

cloud.start();

if ('serviceWorker' in navigator) {
  // Versão nova do app: entra sozinha quando não há treino em andamento; com treino aberto, vale na próxima abertura.
  const hadController = Boolean(navigator.serviceWorker.controller);
  let reloading = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if (!hadController || reloading) return;
    const busy = Object.values(state.drafts).some(draftHasData) || state.mobility.solo?.start ||
      document.querySelector('dialog[open]');
    if (busy) {
      message('Nova versão instalada. Ela abre na próxima vez que você abrir o app.');
      return;
    }
    reloading = true;
    location.reload();
  });
  navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(registration => {
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) registration.update().catch(() => {});
    });
  }).catch(() => {
    message('A instalação offline não está disponível neste endereço.');
  });
}
