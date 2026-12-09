const storageKey = 'meu-treino-abc-v1';
const main = document.querySelector('#main');
const notice = document.querySelector('#notice');
const emptyState = () => ({ version: 1, selected: 'A', drafts: {}, history: [] });
let state = emptyState();
let storageError = false;
try {
  const saved = localStorage.getItem(storageKey);
  if (saved) state = validateBackup(JSON.parse(saved));
} catch {
  storageError = true;
}
let noticeTimeout;
let view = '';
let evolutionExercise = exercises[0].id;
const historyByDate = () => [...state.history].sort((a, b) => b.date - a.date);
const expanded = new Map();
const announcedLimits = new Map();
const announcedRests = new Map();

function message(text) {
  notice.textContent = text;
  clearTimeout(noticeTimeout);
  noticeTimeout = setTimeout(() => { notice.textContent = ''; }, 5000);
}

function save(next = state) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
    state = next;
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
  return `<details class="exercise" data-exercise="${exercise.id}" ${open ? 'open' : ''}>
    <summary>
      <span class="number">${String(index + 1).padStart(2, '0')}</span>
      <span><strong>${exercise.name}</strong><span class="meta">${exercise.sets} × ${exercise.target} ${exercise.unit === 'segundos' ? 's' : 'reps'}${exercise.sided ? ' por lado' : ''} · <b>Última carga ${lastLoad(exercise)}</b></span>
      <span class="meta" data-count>${doneCount(exercise)}/${rowsFor(exercise).length} marcadas</span>
      ${exercise.note ? `<span class="meta">${exercise.note}</span>` : ''}</span>
    </summary>
    <div class="sets">${rowsFor(exercise).map((row, i) => {
      const set = setData(exercise, i);
      const name = `Série ${row.number}${row.side ? ' ' + row.side : ''}`;
      return `<div class="set" data-index="${i}">
        <span class="set-name">${row.number}${row.side ? '<br>' + row.side : ''}</span>
        <label>Carga (kg)<input data-field="load" type="number" inputmode="decimal" min="0" step="any" placeholder="—" aria-label="Carga em kg, ${name}" value="${set.load}"></label>
        <label>${exercise.unit === 'segundos' ? 'Segundos' : 'Reps.'}<input data-field="amount" type="number" inputmode="numeric" min="0" step="1" placeholder="—" aria-label="${exercise.unit}, ${name}" value="${set.amount}"></label>
        <button class="check" data-action="check" aria-pressed="${set.done}" aria-label="Marcar ${name.toLowerCase()} como feita">✓</button>
      </div>`;
    }).join('')}</div>
  </details>`;
}

function renderWorkout() {
  const workout = workouts[state.selected];
  const current = draft();
  const total = workout.exercises.reduce((sum, exercise) => sum + rowsFor(exercise).length, 0);
  main.innerHTML = `
    <header><h1>Meu treino</h1><p class="subtitle">Registre suas séries e acompanhe sua evolução.</p></header>
    <div class="tabs" role="group" aria-label="Escolher treino">${Object.keys(workouts).map(letter =>
      `<button data-letter="${letter}" aria-pressed="${letter === state.selected}">Treino ${letter}</button>`).join('')}</div>
    <section class="hero"><small>Treino ${state.selected}</small><h2>${workout.title}</h2><p>${workout.exercises.length} exercícios · Até 60 min</p></section>
    <div class="grid">
      <section class="stack" aria-label="Séries do treino">
        <div class="section-head"><h2>Exercícios</h2><span id="progress-label"></span></div>
        <progress id="progress" max="${total}" value="0" aria-label="Séries marcadas"></progress>
        ${workout.exercises.map(renderExercise).join('')}
        <section class="panel finish">
          <label>Dor no joelho durante o treino (opcional)
            <input id="pain" type="number" inputmode="numeric" min="0" max="10" step="1" placeholder="0 a 10" value="${current.pain}">
          </label>
          <div class="actions"><button class="primary" id="finish" data-action="finish">Concluir sessão</button></div>
        </section>
      </section>
      <aside class="tools" aria-label="Cronômetros e orientações">
        <section class="panel"><h2>Tempo de sessão</h2><div class="clock" id="session-clock">00:00</div>
          <p class="muted">7 min de aquecimento leve</p>
          <button class="control" id="start" data-action="start">Iniciar sessão</button>
          <p class="warning" id="limit" role="status" hidden>60 min atingidos. A sessão continua salva.</p>
        </section>
        <section class="panel"><h2>Descanso</h2><div class="clock" id="rest-clock">01:30</div>
          <div class="timer-options" role="group" aria-label="Tempo de descanso">${[60, 90, 120].map(seconds =>
            `<button class="control" data-rest="${seconds}" aria-pressed="${current.rest === seconds}">${seconds} s</button>`).join('')}</div>
          <button class="control" id="rest-button" data-action="rest">Iniciar descanso</button>
          <p class="warning" id="rest-end" role="status" hidden>Descanso concluído.</p>
        </section>
        <details class="guidance"><summary>Orientações do treino</summary><div><ul>
          <li>Deixe 48 h entre A e C.</li>
          <li>No início, use A e C no lugar de WODs pesados de perna, sem acumular.</li>
          <li>Treine com 2–3 repetições de sobra.</li>
          <li>Se a dor no joelho passar de 3/10, alterar o movimento ou piorar no dia seguinte, reduza a carga ou a amplitude. Se persistir, pule o exercício e procure avaliação.</li>
        </ul><p>O app é uma ficha de treino e não substitui fisioterapia.</p></div></details>
      </aside>
    </div>`;
  updateProgress();
  updateClocks();
}

function updateProgress() {
  const workout = workouts[state.selected];
  const count = workout.exercises.reduce((sum, exercise) => sum + doneCount(exercise), 0);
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
  for (const [id, value] of [['#session-clock', elapsed], ['#rest-clock', remaining]]) {
    const display = document.querySelector(id);
    const text = clock(value);
    if (display.textContent !== text) display.textContent = text;
  }
  document.querySelector('#start').hidden = Boolean(current.start);
  document.querySelector('#limit').hidden = elapsed < 3600;
  document.querySelector('#rest-end').hidden = !current.deadline || remaining > 0;
  document.querySelector('#rest-button').textContent = current.deadline && remaining > 0 ? 'Cancelar descanso' : 'Iniciar descanso';
  if (current.deadline && !remaining && announcedRests.get(state.selected) !== current.deadline) {
    announcedRests.set(state.selected, current.deadline);
    message('Descanso concluído.');
  }
  if (elapsed >= 3600 && announcedLimits.get(state.selected) !== current.start) {
    announcedLimits.set(state.selected, current.start);
    message('60 min atingidos. Seu treino continua registrado.');
  }
}

function startSession() {
  draft().start ??= Date.now();
  save();
  updateProgress();
  updateClocks();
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
    letter: state.selected, date: current.start, duration: secondsSince(current.start),
    pain: current.pain, nextPain: '', sets: current.sets,
  };
  const next = { ...state, drafts: { ...state.drafts }, history: [session, ...state.history] };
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
  const volume = history.reduce((total, session) => total + workouts[session.letter].exercises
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
        <select id="evolution">${Object.entries(workouts).map(([letter, workout]) =>
          `<optgroup label="Treino ${letter}">${workout.exercises.map(exercise => `<option value="${exercise.id}">${exercise.name}</option>`).join('')}</optgroup>`).join('')}</select>
        <div id="chart" class="chart"></div>
      </section>
      <section class="stack"><div class="section-head"><h2>Sessões anteriores</h2><span>${state.history.length} no histórico</span></div>
        <div class="history-list">${history.map(session => `
          <details class="exercise" data-session="${session.id}" ${openSessions.includes(session.id) ? 'open' : ''}><summary><strong>Treino ${session.letter} · ${formatDate(session.date)}</strong><span class="muted">${clock(session.duration)}</span></summary>
            <div class="session-body">
              <p class="muted">Dor durante o treino · ${session.pain === '' ? 'Sem registro' : session.pain + '/10'}</p>
              <label>Dor na manhã seguinte (opcional)
                <input data-next-pain="${session.id}" type="number" inputmode="numeric" min="0" max="10" step="1" placeholder="0 a 10" value="${session.nextPain}">
              </label>
              ${workouts[session.letter].exercises.map(exercise => {
                const sets = recordedSets(session, exercise);
                return sets.length ? `<div><strong>${exercise.name}</strong><ul>${sets.map(set =>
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
  document.querySelector('#evolution').value = evolutionExercise;
  renderEvolution();
}

function renderEvolution() {
  const exercise = exercises.find(item => item.id === document.querySelector('#evolution').value);
  const series = state.history.map(session => ({
    date: session.date,
    sets: recordedSets(session, exercise).filter(set => set.done),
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
    ${workouts[session.letter].exercises.map(exercise => `
      <details class="exercise"><summary><strong>${exercise.name}${exercise.sided ? ' · por lado' : ''}</strong></summary>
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
      <section class="panel"><h2>Exportar dados</h2><p class="subtitle">Baixe o histórico e os treinos em andamento.</p>
        <div class="actions"><button class="primary" data-action="export">Exportar backup JSON</button></div>
      </section>
      <section class="panel"><h2>Restaurar dados</h2><p class="subtitle">A restauração substitui o histórico e os treinos em andamento deste dispositivo.</p>
        <div class="actions"><button class="control" data-action="import">Escolher arquivo JSON</button><input type="file" id="import-file" accept=".json,application/json" hidden></div>
      </section>
    </div>`;
}

function render() {
  const route = location.hash.slice(1);
  view = ['historico', 'backup'].includes(route) ? route : 'treino';
  document.querySelectorAll('[data-view]').forEach(button => {
    if (button.dataset.view === view) button.setAttribute('aria-current', 'page');
    else button.removeAttribute('aria-current');
  });
  ({ treino: renderWorkout, historico: renderHistory, backup: renderBackup })[view]();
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
  function cleanSets(value, key) {
    check(object(value));
    return Object.fromEntries(Object.entries(value).map(([id, records]) => {
      const exercise = workouts[key].exercises.find(item => item.id === id);
      check(exercise && object(records));
      return [id, Object.fromEntries(Object.entries(records).map(([index, set]) => {
        check(/^(0|[1-9][0-9]*)$/.test(index) && Number(index) < rowsFor(exercise).length && object(set));
        const { load, amount, done } = set;
        check((load === '' || (Number.isFinite(load) && load >= 0)) && (amount === '' || integer(amount, 0)) && typeof done === 'boolean');
        return [index, { load, amount, done }];
      }))];
    }));
  }
  check(object(data) && data.version === 1 && letter(data.selected) && object(data.drafts) && Array.isArray(data.history));
  const drafts = Object.fromEntries(Object.entries(data.drafts).map(([key, value]) => {
    check(letter(key) && object(value));
    const { start, rest, deadline, pain: during, sets } = value;
    check((start === null || timestamp(start)) && [60, 90, 120].includes(rest) && (deadline === null || timestamp(deadline)) && pain(during));
    return [key, { start, rest, deadline, pain: during, sets: cleanSets(sets, key) }];
  }));
  const ids = new Set();
  const history = data.history.map(session => {
    check(object(session));
    const { id, letter: key, date, duration, pain: during, nextPain, sets } = session;
    check(typeof id === 'string' && /^[a-z0-9]{1,64}$/.test(id) && !ids.has(id));
    check(letter(key) && timestamp(date) && integer(duration, 0) && pain(during) && pain(nextPain));
    ids.add(id);
    return { id, letter: key, date, duration, pain: during, nextPain, sets: cleanSets(sets, key) };
  });
  return { version: 1, selected: data.selected, drafts, history };
}

async function restore(file) {
  try {
    const next = validateBackup(JSON.parse(await file.text()));
    if (confirm('Substituir os registros deste dispositivo pelo conteúdo do backup?') && save(next)) {
      expanded.clear();
      message('Backup restaurado.');
    }
  } catch {
    message('Arquivo inválido. Escolha um backup JSON exportado pelo Mossi Performance.');
  }
}

function exportBackup() {
  const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'mossi-performance-' + new Date().toISOString().slice(0, 10) + '.json';
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}

function setContext(element) {
  const id = element.closest('[data-exercise]').dataset.exercise;
  return [exercises.find(item => item.id === id), Number(element.closest('[data-index]').dataset.index)];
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
  const { letter, rest, action } = button.dataset;
  if (letter && letter !== state.selected) {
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
      set.done = !set.done;
      button.setAttribute('aria-pressed', String(set.done));
      button.closest('details').querySelector('[data-count]').textContent = `${doneCount(exercise)}/${rowsFor(exercise).length} marcadas`;
      startSession();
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

window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) updateClocks();
});
render();
setInterval(updateClocks, 250);
if (storageError) message('Não foi possível ler os registros locais. Você pode restaurar um backup.');

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('./sw.js').catch(() => {
    message('A instalação offline não está disponível neste endereço.');
  });
}
