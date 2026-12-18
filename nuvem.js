// Mossi Performance 1.6: cópia do histórico na nuvem (Supabase), sem dependências externas.
//
// Regras de segurança dos dados:
// - O app continua funcionando offline. O aparelho é a fonte e a nuvem é uma cópia que se mantém em dia.
// - Cada sessão é comparada pela sua identidade (id). Um registro só é trocado quando apenas um dos lados mudou.
//   Se os dois lados mudaram, vale o do aparelho, e a versão anterior da nuvem fica arquivada lá.
// - Excluir uma sessão no app não apaga nada na nuvem: o registro fica marcado como excluído.
// - Antes da primeira sincronização, o app guarda uma cópia local (meu-treino-abc-v1:antes-nuvem) e envia
//   um backup completo para a nuvem. Antes de aplicar no aparelho qualquer novidade vinda da nuvem, envia outro backup.
const cloud = (() => {
  const url = 'https://edetjrxgzlvvhqqczhsg.supabase.co';
  const publishableKey = 'sb_publishable_JyStu0CpoGO6P1WsKTwSiA_nMZ3Bte-';
  const authKey = 'mossi-performance:nuvem';
  const metaKey = 'mossi-performance:nuvem-sync';
  const firstCopyKey = 'meu-treino-abc-v1:antes-nuvem';
  const dayMs = 24 * 60 * 60 * 1000;
  const pageSize = 1000;
  const batchSize = 200;

  let auth = read(authKey);
  let meta = { synced: { workout: {}, mobility: {} }, settings: null, firstSync: null,
    lastSync: null, lastBackup: null, backupHash: null, ...read(metaKey) };
  let running = null;
  let again = false;
  let timer = null;
  let applying = false;
  let status = auth ? 'pendente' : 'desligada';
  let lastError = '';

  function read(key) {
    try {
      const value = JSON.parse(localStorage.getItem(key));
      return value && typeof value === 'object' ? value : null;
    } catch {
      return null;
    }
  }

  function write(key, value) {
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  // JSON com chaves em ordem: o banco reordena as chaves, então a comparação não pode depender da ordem.
  function canonical(value) {
    if (Array.isArray(value)) return '[' + value.map(item => item === undefined ? 'null' : canonical(item)).join(',') + ']';
    if (value && typeof value === 'object') {
      return '{' + Object.keys(value).filter(key => value[key] !== undefined).sort()
        .map(key => JSON.stringify(key) + ':' + canonical(value[key])).join(',') + '}';
    }
    return JSON.stringify(value);
  }

  function hash(value) {
    const text = canonical(value);
    let h1 = 0xdeadbeef;
    let h2 = 0x41c6ce57;
    for (let i = 0; i < text.length; i++) {
      const code = text.charCodeAt(i);
      h1 = Math.imul(h1 ^ code, 2654435761);
      h2 = Math.imul(h2 ^ code, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36) + ':' + text.length;
  }

  const plain = value => JSON.parse(JSON.stringify(value));
  const byDate = (a, b) => b.date - a.date;

  // Mesma limpeza usada ao abrir o app e ao restaurar backup: o que chega da nuvem passa pelas mesmas regras.
  function cleanWorkout(session) {
    return plain(validateBackup({ ...emptyState(), history: [session] }).history[0]);
  }

  function cleanMobility(item) {
    return plain(mobility.cleanData({ plans: {}, solo: null, history: [item] }).history[0]);
  }

  function settingsOf(source) {
    return plain({ plans: source.plans, custom: source.custom, planBackups: source.planBackups,
      mobilityPlans: source.mobility.plans });
  }

  function cleanSettings(data) {
    const clean = validateBackup({ ...emptyState(), plans: data.plans ?? {}, custom: data.custom ?? [],
      planBackups: data.planBackups ?? [], mobility: { ...mobility.newData(), plans: data.mobilityPlans ?? {} } });
    return settingsOf(clean);
  }

  const isDefaultSettings = settings => !Object.keys(settings.plans).length && !settings.custom.length &&
    !settings.planBackups.length && !Object.keys(settings.mobilityPlans).length;

  class CloudError extends Error {
    constructor(text, code) {
      super(text);
      this.code = code;
    }
  }

  async function call(path, { method = 'GET', body, token, headers = {} } = {}) {
    let response;
    try {
      response = await fetch(url + path, {
        method,
        headers: { apikey: publishableKey, ...(token ? { Authorization: 'Bearer ' + token } : {}),
          ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...headers },
        body: body === undefined ? undefined : JSON.stringify(body),
        cache: 'no-store',
      });
    } catch {
      throw new CloudError('Sem conexão com a nuvem.', 'offline');
    }
    const text = await response.text();
    let data = null;
    try {
      data = text ? JSON.parse(text) : null;
    } catch {
      data = text;
    }
    if (!response.ok) {
      const detail = data?.msg || data?.message || data?.error_description || data?.error || response.statusText;
      throw new CloudError(String(detail), response.status);
    }
    return data;
  }

  function keepAuth(data) {
    auth = { access: data.access_token, refresh: data.refresh_token,
      expires: Date.now() + (data.expires_in ?? 3600) * 1000, user: { id: data.user?.id, email: data.user?.email } };
    write(authKey, auth);
  }

  async function token() {
    if (!auth) throw new CloudError('Entre na sua conta para sincronizar.', 'auth');
    if (Date.now() < auth.expires - 60000) return auth.access;
    try {
      keepAuth(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: auth.refresh } }));
    } catch (error) {
      if (error.code !== 'offline') {
        auth = null;
        write(authKey, null);
        throw new CloudError('A sessão da nuvem expirou. Entre de novo.', 'auth');
      }
      throw error;
    }
    return auth.access;
  }

  async function rest(path, options = {}) {
    try {
      return await call('/rest/v1/' + path, { ...options, token: await token() });
    } catch (error) {
      if (error.code !== 401 || !auth) throw error;
      auth.expires = 0;
      return call('/rest/v1/' + path, { ...options, token: await token() });
    }
  }

  async function fetchAll(table) {
    const rows = [];
    for (let offset = 0; ; offset += pageSize) {
      const page = await rest(`${table}?select=id,data,deleted&order=id&limit=${pageSize}&offset=${offset}`);
      rows.push(...page);
      if (page.length < pageSize) return rows;
    }
  }

  async function upsert(table, rows, conflict) {
    for (let i = 0; i < rows.length; i += batchSize) {
      await rest(`${table}?on_conflict=${conflict}`, { method: 'POST', body: rows.slice(i, i + batchSize),
        headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } });
    }
  }

  async function markDeleted(table, ids) {
    for (let i = 0; i < ids.length; i += 100) {
      const list = ids.slice(i, i + 100).join(',');
      await rest(`${table}?id=in.(${list})`, { method: 'PATCH', body: { deleted: true },
        headers: { Prefer: 'return=minimal' } });
    }
  }

  async function sendBackup(reason, data = state) {
    await rest('backups', { method: 'POST', body: { app_version: appVersion, reason, data: plain(data) },
      headers: { Prefer: 'return=minimal' } });
  }

  // Comparação a três: aparelho, nuvem e o que já estava igual nos dois na última sincronização.
  function plan(localItems, remoteRows, synced, clean, toRow) {
    const local = new Map();
    for (const item of localItems) {
      try {
        const cleaned = clean(item);
        local.set(item.id, { data: cleaned, hash: hash(cleaned) });
      } catch {
        // Registro local fora do padrão: fica no aparelho como está e não é enviado.
      }
    }
    const remote = new Map();
    for (const row of remoteRows) {
      if (row.deleted) {
        remote.set(row.id, { deleted: true, hash: hash(row.data) });
        continue;
      }
      try {
        const cleaned = clean(row.data);
        if (cleaned.id !== row.id) continue;
        remote.set(row.id, { data: cleaned, hash: hash(row.data), cleanHash: hash(cleaned) });
      } catch {
        // Registro da nuvem fora do padrão: não entra no aparelho.
      }
    }
    const push = [];
    const tombstones = [];
    const ops = [];
    const nextSynced = { ...synced };
    for (const [id, item] of local) {
      const other = remote.get(id);
      const base = synced[id];
      if (!other) {
        push.push(toRow(item.data));
        nextSynced[id] = item.hash;
      } else if (other.deleted) {
        if (base === item.hash) ops.push({ id, expected: item.hash, remove: true });
        else {
          push.push(toRow(item.data));
          nextSynced[id] = item.hash;
        }
      } else if (other.cleanHash === item.hash) {
        nextSynced[id] = item.hash;
      } else if (base === item.hash) {
        ops.push({ id, expected: item.hash, data: other.data, hash: other.cleanHash });
      } else {
        // Só o aparelho mudou, ou os dois mudaram: vale o aparelho; a versão da nuvem fica arquivada.
        push.push(toRow(item.data));
        nextSynced[id] = item.hash;
      }
    }
    for (const [id, other] of remote) {
      if (local.has(id) || other.deleted) continue;
      if (synced[id] !== undefined) tombstones.push(id);
      else ops.push({ id, expected: null, data: other.data, hash: other.cleanHash });
    }
    return { push, tombstones, ops, nextSynced };
  }

  // Aplica as novidades da nuvem sobre o estado mais recente, só onde o aparelho não mudou desde o cálculo.
  function applyOps(list, ops, synced, clean) {
    const items = [...list];
    for (const op of ops) {
      const index = items.findIndex(item => item.id === op.id);
      let current = null;
      if (index >= 0) {
        try {
          current = hash(clean(items[index]));
        } catch {
          current = 'invalid';
        }
      }
      if (current !== op.expected) continue;
      if (op.remove) {
        items.splice(index, 1);
        delete synced[op.id];
      } else {
        if (index >= 0) items[index] = op.data;
        else items.push(op.data);
        synced[op.id] = op.hash;
      }
    }
    return items;
  }

  async function syncOnce() {
    if (!auth) throw new CloudError('Entre na sua conta para sincronizar.', 'auth');
    const userId = auth.user?.id;
    if (meta.user && meta.user !== userId) {
      meta = { synced: { workout: {}, mobility: {} }, settings: null, firstSync: null, lastSync: null,
        lastBackup: null, backupHash: null };
    }
    meta.user = userId;

    if (!meta.firstSync) {
      try {
        const saved = localStorage.getItem(storageKey);
        if (saved && localStorage.getItem(firstCopyKey) === null) localStorage.setItem(firstCopyKey, saved);
      } catch {
        // Sem espaço para a cópia local: o backup completo abaixo vai para a nuvem antes de qualquer mudança.
      }
      await sendBackup('primeira-sincronizacao');
      meta.lastBackup = Date.now();
      meta.backupHash = hash(state);
    }

    const [workoutRows, mobilityRows, settingsRows] = await Promise.all([
      fetchAll('workout_sessions'), fetchAll('mobility_sessions'), rest('app_settings?select=data'),
    ]);

    const snapshot = state;
    const workoutPlan = plan(snapshot.history, workoutRows, meta.synced.workout, cleanWorkout, item => ({
      id: item.id, letter: item.letter, session_date: new Date(item.date).toISOString(), data: item, deleted: false }));
    const mobilityPlan = plan(snapshot.mobility.history, mobilityRows, meta.synced.mobility, cleanMobility, item => ({
      id: item.id, session_date: new Date(item.date).toISOString(), data: item, deleted: false }));

    const localSettings = settingsOf(snapshot);
    const localSettingsHash = hash(localSettings);
    let remoteSettings = null;
    try {
      if (settingsRows[0]) remoteSettings = cleanSettings(settingsRows[0].data);
    } catch {
      remoteSettings = null;
    }
    const remoteSettingsHash = remoteSettings && hash(remoteSettings);
    let pushSettings = false;
    let takeSettings = false;
    if (!remoteSettings) pushSettings = true;
    else if (remoteSettingsHash === localSettingsHash) meta.settings = localSettingsHash;
    else if (meta.settings === localSettingsHash) takeSettings = true;
    else if (meta.settings === null && isDefaultSettings(localSettings)) takeSettings = true;
    else pushSettings = true;

    await upsert('workout_sessions', workoutPlan.push, 'user_id,id');
    await markDeleted('workout_sessions', workoutPlan.tombstones);
    for (const id of workoutPlan.tombstones) delete workoutPlan.nextSynced[id];
    await upsert('mobility_sessions', mobilityPlan.push, 'user_id,id');
    await markDeleted('mobility_sessions', mobilityPlan.tombstones);
    for (const id of mobilityPlan.tombstones) delete mobilityPlan.nextSynced[id];
    if (pushSettings) {
      await upsert('app_settings', [{ data: localSettings }], 'user_id');
      meta.settings = localSettingsHash;
    }
    meta.synced = { workout: workoutPlan.nextSynced, mobility: mobilityPlan.nextSynced };

    if (workoutPlan.ops.length || mobilityPlan.ops.length || takeSettings) {
      await sendBackup('antes-de-mesclar');
      const current = state;
      const workoutSynced = { ...meta.synced.workout };
      const mobilitySynced = { ...meta.synced.mobility };
      const merged = {
        ...current,
        history: applyOps(current.history, workoutPlan.ops, workoutSynced, cleanWorkout).sort(byDate),
        mobility: { ...current.mobility,
          history: applyOps(current.mobility.history, mobilityPlan.ops, mobilitySynced, cleanMobility).sort(byDate) },
      };
      const settingsStillLocal = hash(settingsOf(current)) === localSettingsHash;
      if (takeSettings && settingsStillLocal) {
        merged.plans = remoteSettings.plans;
        merged.custom = remoteSettings.custom;
        merged.planBackups = remoteSettings.planBackups;
        merged.mobility = { ...merged.mobility, plans: remoteSettings.mobilityPlans };
      }
      let next;
      try {
        next = validateBackup(plain(merged));
      } catch {
        // Uma ficha da nuvem não combina com um treino em andamento: mantém as fichas do aparelho.
        next = validateBackup(plain({ ...merged, plans: current.plans, custom: current.custom,
          planBackups: current.planBackups, mobility: { ...merged.mobility, plans: current.mobility.plans } }));
        takeSettings = false;
      }
      try {
        localStorage.setItem(storageKey + ':antes-sync', localStorage.getItem(storageKey) ?? '');
      } catch {
        // Sem espaço: o backup "antes-de-mesclar" já está na nuvem.
      }
      applying = true;
      const saved = save(next);
      applying = false;
      if (!saved) throw new CloudError('Não foi possível gravar no aparelho.', 'local');
      meta.synced = { workout: workoutSynced, mobility: mobilitySynced };
      if (takeSettings && settingsStillLocal) meta.settings = remoteSettingsHash;
      refreshViews();
    }

    const stateHash = hash(state);
    if (meta.firstSync && stateHash !== meta.backupHash && Date.now() - (meta.lastBackup ?? 0) > dayMs) {
      await sendBackup('diario');
      meta.lastBackup = Date.now();
      meta.backupHash = stateHash;
    }
    meta.firstSync ??= Date.now();
    meta.lastSync = Date.now();
    write(metaKey, meta);
  }

  function refreshViews() {
    if (document.querySelector('dialog[open]')) return;
    if (['historico', 'mobilidade', 'backup'].includes(view)) render();
  }

  async function sync({ quiet = true } = {}) {
    if (!auth) return false;
    if (running) {
      again = true;
      return running;
    }
    setStatus('sincronizando');
    running = (async () => {
      try {
        do {
          again = false;
          await syncOnce();
        } while (again);
        lastError = '';
        setStatus('ok');
        if (!quiet) message('Sincronizado com a nuvem.');
        return true;
      } catch (error) {
        write(metaKey, meta);
        lastError = error.message;
        setStatus(error.code === 'offline' ? 'offline' : error.code === 'auth' ? 'desligada' : 'erro');
        if (!quiet) message(error.code === 'offline' ? 'Sem conexão. Os registros seguem salvos no aparelho e sobem quando a internet voltar.'
          : 'A sincronização falhou: ' + error.message);
        return false;
      } finally {
        running = null;
      }
    })();
    return running;
  }

  function changed() {
    if (!auth || applying) return;
    setStatus('pendente');
    clearTimeout(timer);
    timer = setTimeout(() => sync(), 4000);
  }

  function statusLine() {
    if (!auth) return 'Dados salvos neste dispositivo';
    const when = meta.lastSync ? new Date(meta.lastSync).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' }) : 'ainda não';
    return {
      ok: 'Neste dispositivo e na nuvem · ' + when,
      sincronizando: 'Sincronizando com a nuvem…',
      pendente: 'Alterações a enviar para a nuvem',
      offline: 'Sem internet · envio pendente',
      erro: 'Falha ao sincronizar · ' + when,
      desligada: 'Dados salvos neste dispositivo',
    }[status] ?? 'Dados salvos neste dispositivo';
  }

  function setStatus(next) {
    status = next;
    const label = document.querySelector('#cloud-label');
    if (label) label.textContent = statusLine();
    const panel = document.querySelector('#cloud-status');
    if (panel) panel.textContent = statusLine() + (lastError && status !== 'ok' ? ' · ' + lastError : '');
  }

  function panel() {
    if (!auth) {
      return `<section class="panel" id="cloud-panel"><h2>Nuvem</h2>
        <p class="subtitle">Entre na sua conta para guardar uma cópia do histórico na nuvem. O app continua funcionando sem internet, e nada do que está no aparelho é apagado.</p>
        ${lastError ? `<p class="subtitle" id="cloud-status">${escapeHTML(lastError)}</p>` : ''}
        <form id="cloud-login" class="edit-fields">
          <label>E-mail<input name="email" type="email" autocomplete="username" required></label>
          <label>Senha<input name="password" type="password" autocomplete="current-password" minlength="8" required></label>
          <div class="actions">
            <button class="primary" type="submit" data-mode="login">Entrar</button>
            <button class="control" type="submit" data-mode="signup">Criar conta</button>
          </div>
        </form>
        <p class="subtitle">Crie a conta uma única vez, com senha de pelo menos 8 caracteres. Depois do primeiro cadastro, ninguém mais consegue criar conta neste app.</p>
      </section>`;
    }
    return `<section class="panel" id="cloud-panel"><h2>Nuvem</h2>
      <p class="subtitle">Conectado como <strong>${escapeHTML(auth.user?.email ?? '')}</strong>.</p>
      <p class="subtitle" id="cloud-status">${escapeHTML(statusLine())}</p>
      <div class="actions">
        <button class="primary" data-cloud="sync">Sincronizar agora</button>
        <button class="control" data-cloud="logout">Sair da conta</button>
      </div>
      <p class="subtitle">Sair só desliga a sincronização neste aparelho. Os registros continuam aqui e na nuvem.</p>
    </section>`;
  }

  async function login(form, mode) {
    const email = form.elements.email.value.trim();
    const password = form.elements.password.value;
    const buttons = form.querySelectorAll('button');
    buttons.forEach(button => { button.disabled = true; });
    try {
      if (mode === 'signup') {
        const data = await call('/auth/v1/signup?redirect_to=' + encodeURIComponent(location.origin + location.pathname),
          { method: 'POST', body: { email, password } });
        if (!data?.access_token) {
          lastError = '';
          message('Conta criada. Abra o e-mail de confirmação, toque no link e depois volte aqui e toque em Entrar.');
          return;
        }
        keepAuth(data);
      } else {
        keepAuth(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email, password } }));
      }
      lastError = '';
      message('Conectado. Enviando o histórico para a nuvem…');
      if (view === 'backup') render();
      await sync({ quiet: false });
    } catch (error) {
      const text = error.code === 'offline' ? 'Sem conexão. Tente de novo com internet.'
        : /confirm/i.test(error.message) ? 'Confirme o e-mail antes de entrar: abra a mensagem de confirmação e toque no link.'
        : /invalid login/i.test(error.message) ? 'E-mail ou senha incorretos.'
        : /Cadastro fechado|Database error saving/i.test(error.message) ? 'O cadastro está fechado: este app já tem um dono. Use Entrar.'
        : error.message;
      lastError = text;
      message(text);
    } finally {
      buttons.forEach(button => { button.disabled = false; });
    }
  }

  async function logout() {
    if (!confirm('Desligar a sincronização neste aparelho? Os registros continuam aqui e na nuvem.')) return;
    const current = auth;
    auth = null;
    write(authKey, null);
    clearTimeout(timer);
    setStatus('desligada');
    if (view === 'backup') render();
    try {
      await call('/auth/v1/logout', { method: 'POST', token: current.access });
    } catch {
      // Já desconectado neste aparelho.
    }
  }

  // Depois de restaurar um backup, a próxima sincronização soma os dois lados em vez de tratar
  // como excluído o que falta no arquivo restaurado.
  function restored() {
    meta.synced = { workout: {}, mobility: {} };
    meta.settings = null;
    write(metaKey, meta);
    changed();
  }

  function handle(button) {
    if (button.dataset.cloud === 'sync') sync({ quiet: false });
    if (button.dataset.cloud === 'logout') logout();
  }

  function start() {
    document.addEventListener('submit', event => {
      if (event.target.id !== 'cloud-login') return;
      event.preventDefault();
      login(event.target, event.submitter?.dataset.mode ?? 'login');
    });
    window.addEventListener('online', () => sync());
    document.addEventListener('visibilitychange', () => {
      if (!document.hidden) sync();
      else if (status === 'pendente') sync();
    });
    setInterval(() => { if (!document.hidden) sync(); }, 5 * 60 * 1000);
    setStatus(status);
    sync();
  }

  return { panel, handle, changed, restored, start, sync, statusLine,
    _test: { canonical, hash, plan, applyOps, settingsOf, cleanSettings } };
})();
