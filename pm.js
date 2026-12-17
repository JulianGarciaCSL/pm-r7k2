/* Price Map · capa PWA
   - Clave de acceso (se pide una vez por equipo; IndexedDB + localStorage de respaldo)
   - Datos cifrados (AES-256-GCM) en datos/, descifrados y guardados en IndexedDB
   - estado.json: vencimiento, aviso, días sin conexión, rotación y bloqueo
   - Barra de ventana (window-controls-overlay), Actualizar, aviso de versión nueva
   La app original pide data/*.json: este archivo atiende esos pedidos con los datos descifrados. */
(() => {
  'use strict';
  const PMV = 'v1.3';
  const APP = 'Price Map';
  const PREFIJO = 'PMAP';
  const DATOS = 'datos/';
  const ANCHO = 1440, ALTO = 900;
  const DIA = 864e5;

  /* ---------- utilidades ---------- */
  const te = new TextEncoder(), td = new TextDecoder();
  const b64d = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  const MES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const fDia = iso => { if (!iso) return '—'; const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return `${String(d).padStart(2, '0')}-${MES[m - 1]}-${y}`; };
  const fHora = ms => { const d = new Date(ms); return `${String(d.getDate()).padStart(2, '0')}-${MES[d.getMonth()]} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
  const finDia = iso => { const [y, m, d] = String(iso).slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d, 23, 59, 59, 999).getTime(); };
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  function normClave(s) {
    const t = String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!t.startsWith(PREFIJO) || t.length !== PREFIJO.length + 20) return null;
    const r = t.slice(PREFIJO.length);
    return [PREFIJO, r.slice(0, 4), r.slice(4, 8), r.slice(8, 12), r.slice(12, 16), r.slice(16, 20)].join('-');
  }
  async function kidOf(clave) { return hex(await crypto.subtle.digest('SHA-256', te.encode('pm:' + clave))).slice(0, 8); }
  async function gunzip(buf) { return await new Response(new Blob([buf]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); }
  async function abrirDEK(clave, llaves) {
    const kid = await kidOf(clave);
    const L = (llaves && llaves.llaves || []).find(x => x.kid === kid);
    if (!L) { const e = new Error('clave'); e.code = 'clave'; throw e; }
    const km = await crypto.subtle.importKey('raw', te.encode(clave), 'PBKDF2', false, ['deriveKey']);
    const kek = await crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64d(L.salt), iterations: L.iter || 150000, hash: 'SHA-256' }, km, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    let raw;
    try { raw = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(L.iv), additionalData: te.encode(kid) }, kek, b64d(L.wk)); }
    catch (e) { const x = new Error('clave'); x.code = 'clave'; throw x; }
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']);
  }
  async function descifrar(dek, obj) {
    const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(obj.iv) }, dek, b64d(obj.ct));
    return JSON.parse(obj.gz ? await gunzip(pt) : td.decode(pt));
  }

  /* ---------- IndexedDB (con localStorage de respaldo para lo chico) ---------- */
  let dbp = null;
  function db() {
    if (dbp) return dbp;
    dbp = new Promise((ok, ko) => {
      let r; try { r = indexedDB.open('pricemap', 1); } catch (e) { ko(e); return; }
      r.onupgradeneeded = () => r.result.createObjectStore('kv');
      r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error);
    });
    return dbp;
  }
  // si el navegador no deja usar IndexedDB (p. ej. una vista incrustada), se trabaja en memoria
  const MEMKV = new Map();
  async function iget(k) { try { const d = await db(); const v = await new Promise((ok, ko) => { const q = d.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); return v === undefined ? MEMKV.get(k) : v; } catch (e) { return MEMKV.get(k); } }
  async function iset(k, v) { MEMKV.set(k, v); try { const d = await db(); await new Promise((ok, ko) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').put(v, k); t.oncomplete = () => ok(); t.onerror = () => ko(t.error); t.onabort = () => ko(t.error); }); } catch (e) { console.warn('IndexedDB no disponible: los datos quedan sólo en memoria', e && e.message); } }
  async function iclear() { MEMKV.clear(); try { const d = await db(); await new Promise((ok) => { const t = d.transaction('kv', 'readwrite'); t.objectStore('kv').clear(); t.oncomplete = ok; t.onerror = ok; }); } catch (e) { } }
  const lsg = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const lss = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) { } };

  async function claveGuardada() { const a = await iget('clave'); return normClave(a || lsg('pm-clave')); }
  async function guardarClave(c) { lss('pm-clave', c); try { await iset('clave', c); } catch (e) { } }
  async function borrarTodo() { lss('pm-clave', null); lss('pm-meta', null); await iclear(); }
  async function metaGuardada() { const m = await iget('meta'); if (m) return m; try { return JSON.parse(lsg('pm-meta') || 'null'); } catch (e) { return null; } }
  async function guardarMeta(m) { lss('pm-meta', JSON.stringify(m)); try { await iset('meta', m); } catch (e) { } }

  /* ---------- red ---------- */
  async function traer(path, q) {
    const r = await fetch0(DATOS + path + '?v=' + encodeURIComponent(q || Date.now()), { cache: 'no-store' });
    if (!r.ok) { const e = new Error('HTTP ' + r.status + ' en ' + path); e.status = r.status; throw e; }
    return r.json();
  }
  async function leerEstado() {
    try { return { est: await traer('estado.json'), online: true }; }
    catch (e) { if (e.status) throw e; return { est: null, online: false }; }
  }

  /* ---------- reglas de estado.json ---------- */
  function evaluar(est, kid, ahora) {
    if (!est) return { nivel: 'ok' };
    if (est.bloqueado) return { nivel: 'bloqueada', msg: est.mensaje || 'El acceso a la app está suspendido.' };
    const aviso = Number(est.aviso_dias) || 0;
    if (kid && kid === est.kid_actual) {
      if (est.vence_actual && ahora > finDia(est.vence_actual)) return { nivel: 'vencida', msg: `Tu clave venció el ${fDia(est.vence_actual)}. Pedí la clave nueva.` };
      if (est.vence_actual) { const d = Math.ceil((finDia(est.vence_actual) - ahora) / DIA); if (d <= aviso) return { nivel: 'aviso', dias: d, msg: `Tu clave vence el ${fDia(est.vence_actual)} (${d === 1 ? 'mañana' : 'en ' + d + ' días'}).` }; }
      return { nivel: 'ok' };
    }
    if (kid && kid === est.kid_anterior) {
      if (est.vence_anterior && ahora > finDia(est.vence_anterior)) return { nivel: 'vencida', msg: 'Tu clave ya no es válida: hay una clave nueva. Pedila y cargala.' };
      return { nivel: 'anterior', msg: `Hay una clave nueva. La tuya funciona hasta el ${fDia(est.vence_anterior)}.` };
    }
    return { nivel: 'vencida', msg: 'Tu clave ya no es válida. Pedí la clave nueva.' };
  }

  /* ---------- interfaz ---------- */
  const UI = {};
  const domListo = new Promise(ok => document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', ok, { once: true }) : ok());
  function wco() { const on = matchMedia('(display-mode: window-controls-overlay)').matches || !!(navigator.windowControlsOverlay && navigator.windowControlsOverlay.visible); document.documentElement.classList.toggle('pm-wco', on); }
  function instalada() { return ['standalone', 'window-controls-overlay', 'minimal-ui'].some(m => matchMedia(`(display-mode: ${m})`).matches); }
  function barH() { const b = document.getElementById('pmbar'); return b ? b.offsetHeight : 0; }

  async function armarUI() {
    await domListo;
    wco();
    try { navigator.windowControlsOverlay && navigator.windowControlsOverlay.addEventListener('geometrychange', () => { wco(); dispatchEvent(new Event('resize')); }); } catch (e) { }
    const bar = document.createElement('div'); bar.id = 'pmbar';
    bar.innerHTML = `<img src="icons/favicon-32.png" alt=""><b>${APP}</b><span class="v">${PMV}</span><span class="info" id="pminfo">Cargando…</span><span class="sp"></span><span id="pmpills"></span><span class="msg" id="pmmsg" role="status"></span><button id="pmact" title="Buscar datos nuevos">Actualizar</button>`;
    document.body.prepend(bar);
    const lock = document.createElement('div'); lock.id = 'pmlock'; lock.hidden = true; lock.setAttribute('role', 'dialog'); lock.setAttribute('aria-modal', 'true');
    document.body.appendChild(lock);
    UI.bar = bar; UI.lock = lock;
    bar.querySelector('#pmact').onclick = () => actualizar(true);
    dispatchEvent(new Event('resize'));
  }
  function info() {
    const el = document.getElementById('pminfo'); if (!el) return;
    el.textContent = S.meta ? `Info al ${fDia(S.meta.datos_al)} | act. ${fHora(S.meta.act)}` : '';
  }
  function msg(t) { const el = document.getElementById('pmmsg'); if (el) el.textContent = t || ''; }
  const PILLS = {};
  function pill(id, html, cls) { if (html == null) delete PILLS[id]; else PILLS[id] = `<span class="pill ${cls || ''}" data-p="${id}">${html}</span>`; const el = document.getElementById('pmpills'); if (el) el.innerHTML = Object.values(PILLS).join(' '); }

  function pantalla({ titulo, texto, pedir, boton, sec, error, prog }) {
    const L = UI.lock; L.hidden = false;
    L.innerHTML = `<div class="card"><h2><img src="icons/icon-192.png" alt="">${esc(titulo)}</h2>${texto ? `<p>${texto}</p>` : ''}
      ${pedir ? `<label for="pmk"><small>Clave de acceso</small></label><input id="pmk" autocomplete="off" spellcheck="false" placeholder="${PREFIJO}-XXXX-XXXX-XXXX-XXXX-XXXX">` : ''}
      <p class="err" id="pmerr" role="alert">${esc(error || '')}</p>
      ${prog != null ? `<div class="prog"><i id="pmprog" style="width:${prog}%"></i></div>` : ''}
      ${boton || sec ? `<div class="row">${boton ? `<button id="pmok">${esc(boton)}</button>` : ''}${sec ? `<button class="sec" id="pmsec">${esc(sec)}</button>` : ''}</div>` : ''}</div>`;
    const i = L.querySelector('#pmk'); if (i) setTimeout(() => i.focus(), 30);
    return L;
  }
  function progreso(p, t) { const i = document.getElementById('pmprog'); if (i) i.style.width = p + '%'; if (t) { const e = UI.lock.querySelector('p'); if (e) e.textContent = t; } }
  function cerrar() { if (UI.lock) { UI.lock.hidden = true; UI.lock.innerHTML = ''; } }

  function pedirClave(error, texto) {
    return new Promise(ok => {
      const L = pantalla({ titulo: APP, texto: texto || 'Ingresá la clave de acceso que te pasó el equipo. Se pide una sola vez en este equipo.', pedir: true, boton: 'Entrar', error });
      const go = () => { const c = normClave(L.querySelector('#pmk').value); if (!c) { L.querySelector('#pmerr').textContent = `La clave tiene la forma ${PREFIJO}-XXXX-XXXX-XXXX-XXXX-XXXX.`; return; } L.querySelector('#pmok').disabled = true; ok(c); };
      L.querySelector('#pmok').onclick = go;
      L.querySelector('#pmk').onkeydown = e => { if (e.key === 'Enter') go(); };
    });
  }
  function bloquear(titulo, texto, reintentar) {
    return new Promise(ok => {
      const L = pantalla({ titulo, texto: esc(texto), boton: reintentar ? 'Reintentar' : null });
      if (reintentar) L.querySelector('#pmok').onclick = () => ok();
    });
  }

  /* ---------- descarga de datos ---------- */
  async function descargar(clave, est, conPantalla) {
    if (conPantalla) pantalla({ titulo: APP, texto: 'Descargando datos…', prog: 3 });
    const llaves = await traer('llaves.json', est.pub);
    const dek = await abrirDEK(clave, llaves);
    const indice = await descifrar(dek, await traer('indice.enc.json', est.pub));
    const arch = indice.archivos || [];
    const nuevos = {};
    let n = 0;
    for (const a of arch) {
      nuevos[a] = await descifrar(dek, await traer(a, est.pub));
      n++; if (conPantalla) progreso(5 + Math.round(90 * n / arch.length), `Descargando datos… ${n} de ${arch.length}`);
    }
    for (const a of arch) await iset('f:' + a, nuevos[a]);
    await iset('f:indice', indice);
    const meta = { pub: est.pub, datos_al: indice.datos_al, act: Date.now(), kid: await kidOf(clave), archivos: arch, fmt: indice.fmt };
    await guardarMeta(meta);
    return { meta, indice, files: nuevos };
  }

  /* ---------- arranque ---------- */
  const S = { meta: null, est: null, mem: {}, clave: null };
  let listo; const ready = new Promise(ok => { listo = ok; });

  async function cargarMemoria(meta) {
    const mem = { indice: await iget('f:indice') };
    for (const a of meta.archivos || []) mem[a] = await iget('f:' + a);
    if (!mem.indice || (meta.archivos || []).some(a => !mem[a])) return null;
    return mem;
  }

  async function arrancar() {
    await armarUI();
    for (; ;) {
      let clave = await claveGuardada();
      let meta = await metaGuardada();
      let { est, online } = await leerEstado().catch(e => ({ est: null, online: true, err: e }));
      if (online && !est) { await bloquear('Sin datos publicados', 'Todavía no hay datos publicados para la app, o no se pudieron leer. Probá de nuevo en un rato.', true); continue; }
      if (online) { S.est = est; await iset('estado', est).catch(() => { }); }
      else { S.est = await iget('estado') || null; }
      const ahora = Date.now();

      if (!online) {
        if (!clave || !meta) { await bloquear('Sin conexión', 'La primera vez la app necesita internet para descargar los datos. Conectate y reintentá.', true); continue; }
        const max = Number(S.est && S.est.max_dias_sin_conexion) || 0;
        const ult = meta.online || meta.act || 0;
        if (max && ahora - ult > max * DIA) { await bloquear('Conectate a internet', `Pasaron más de ${max} días sin conexión. Conectate para verificar el acceso y actualizar los datos.`, true); continue; }
        const ev = evaluar(S.est, meta.kid, ahora);
        if (ev.nivel === 'bloqueada' || ev.nivel === 'vencida') { await borrarTodo(); continue; }
      } else {
        if (est.bloqueado) { await borrarTodo(); await bloquear('Acceso suspendido', est.mensaje || 'El acceso a la app está suspendido.', true); continue; }
        let error = null;
        if (clave) { const ev = evaluar(est, await kidOf(clave), ahora); if (ev.nivel === 'vencida') { error = ev.msg; await borrarTodo(); clave = null; meta = null; } }
        if (!clave) {
          const c = await pedirClave(error);
          const kc = await kidOf(c);
          if (kc !== est.kid_actual && kc !== est.kid_anterior) { await pedirClave2('La clave no es correcta.'); continue; }
          const ev = evaluar(est, kc, ahora);
          if (ev.nivel === 'vencida') { await pedirClave2(ev.msg); continue; }
          try { pantalla({ titulo: APP, texto: 'Verificando la clave…', prog: 2 }); await abrirDEK(c, await traer('llaves.json', est.pub)); }
          catch (e) { await pedirClave2(e.code === 'clave' ? 'La clave no es correcta.' : 'No se pudo verificar la clave: ' + e.message); continue; }
          await guardarClave(c); clave = c;
        }
        if (!meta || meta.pub !== est.pub || meta.kid !== await kidOf(clave) || !(await cargarMemoria(meta))) {
          try { const r = await descargar(clave, est, true); meta = r.meta; }
          catch (e) {
            if (e.code === 'clave') { await borrarTodo(); await pedirClave2('La clave guardada ya no abre los datos. Ingresá la clave nueva.'); continue; }
            if (meta && await cargarMemoria(meta)) { msg('No se pudieron bajar los datos nuevos; se muestran los guardados.'); }
            else { await bloquear('No se pudieron descargar los datos', e.message, true); continue; }
          }
        }
        meta.online = ahora; meta.act = ahora; await guardarMeta(meta);
      }
      const mem = await cargarMemoria(meta);
      if (!mem) { await guardarMeta(null); lss('pm-meta', null); continue; }
      S.meta = meta; S.mem = mem; S.clave = clave;
      cerrar(); info(); avisos();
      listo();
      return;
    }
  }
  // tras un error de clave se vuelve a pedir en la vuelta siguiente del bucle
  let errPend = null;
  async function pedirClave2(m) { errPend = m; lss('pm-clave', null); await iset('clave', null).catch(() => { }); }
  const _pedir = pedirClave;
  // envolver para mostrar el error pendiente
  // eslint-disable-next-line no-func-assign
  pedirClave = (e, t) => { const x = errPend || e; errPend = null; return _pedir(x, t); };

  function avisos() {
    const ev = evaluar(S.est, S.meta && S.meta.kid, Date.now());
    if (ev.nivel === 'aviso') pill('clave', esc(ev.msg));
    else if (ev.nivel === 'anterior') pill('clave', `${esc(ev.msg)} <button id="pmnueva">Cargar clave nueva</button>`);
    else pill('clave', null);
    const b = document.getElementById('pmnueva');
    if (b) b.onclick = async () => { await borrarTodo(); location.reload(); };
  }

  async function actualizar(manual) {
    const btn = document.getElementById('pmact'); if (btn) btn.disabled = true;
    msg('Buscando datos nuevos…');
    try {
      const { est, online } = await leerEstado();
      if (!online) { msg('Sin conexión: se muestran los datos guardados.'); return; }
      S.est = est; await iset('estado', est).catch(() => { });
      if (est.bloqueado) { await borrarTodo(); location.reload(); return; }
      const ev = evaluar(est, S.meta.kid, Date.now());
      if (ev.nivel === 'vencida') { await borrarTodo(); location.reload(); return; }
      if (est.pub !== S.meta.pub) {
        msg('Descargando datos nuevos…');
        await descargar(S.clave, est, false);
        msg('Datos nuevos descargados. Recargando…');
        setTimeout(() => location.reload(), 400);
        return;
      }
      S.meta.online = S.meta.act = Date.now(); await guardarMeta(S.meta); info(); avisos();
      msg(manual ? 'Ya tenés los datos al día.' : '');
      if (manual) setTimeout(() => msg(''), 4000);
    } catch (e) { msg('No se pudo actualizar: ' + e.message); }
    finally { if (btn) btn.disabled = false; }
  }

  /* ---------- datos para la app: data/*.json ---------- */
  const MAPA = { obs: ['base.enc.json', 'obs'], gl: ['base.enc.json', 'gl'], hist: ['hist.enc.json', 'hist'], hsem: ['hist.enc.json', 'hsem'], relevamientos: ['indice', 'relevamientos'] };
  function archivoVirtual(nombre) {
    let par = MAPA[nombre];
    const m = /^rel\/(R\d+)$/.exec(nombre);
    if (m) par = ['rel/' + m[1] + '.enc.json', 'obs'];
    const f = par && S.mem[par[0]];
    const v = f && f[par[1]];
    if (v === undefined) return new Response('{"error":"no encontrado"}', { status: 404, headers: { 'Content-Type': 'application/json' } });
    return new Response(JSON.stringify(v), { status: 200, headers: { 'Content-Type': 'application/json' } });
  }
  const fetch0 = window.fetch.bind(window);
  window.fetch = function (input, init) {
    try {
      const u = new URL(typeof input === 'string' ? input : input.url, location.href);
      const m = u.origin === location.origin && /\/data\/(.+)\.json$/.exec(u.pathname);
      if (m) return ready.then(() => archivoVirtual(m[1]));
    } catch (e) { }
    return fetch0(input, init);
  };

  /* ---------- service worker y versión nueva ---------- */
  function registrarSW() {
    if (!('serviceWorker' in navigator) || location.protocol === 'file:') return;
    navigator.serviceWorker.register('sw.js').then(reg => {
      const aviso = w => { pill('ver', `Hay una versión nueva · <button id="pmupd">actualizar</button>`, 'ok'); const b = document.getElementById('pmupd'); if (b) b.onclick = () => w.postMessage('activar'); };
      if (reg.waiting && navigator.serviceWorker.controller) aviso(reg.waiting);
      reg.addEventListener('updatefound', () => { const w = reg.installing; if (!w) return; w.addEventListener('statechange', () => { if (w.state === 'installed' && navigator.serviceWorker.controller) aviso(w); }); });
      setInterval(() => reg.update().catch(() => { }), 30 * 60 * 1000);
    }).catch(() => { });
    let recargo = false;
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (recargo) return; recargo = true; location.reload(); });
  }

  /* ---------- tamaño de ventana instalada ---------- */
  function tamano() {
    if (!instalada()) return;
    try {
      const sw = screen.availWidth, sh = screen.availHeight, w = Math.min(ANCHO, sw), h = Math.min(ALTO, sh);
      if (Math.abs(outerWidth - w) > 4 || Math.abs(outerHeight - h) > 4) {
        resizeTo(w, h);
        moveTo((screen.availLeft || 0) + Math.max(0, Math.round((sw - w) / 2)), (screen.availTop || 0) + Math.max(0, Math.round((sh - h) / 2)));
      }
    } catch (e) { }
  }

  window.PM = {
    version: PMV, ready, barH,
    get cfg() { const b = S.mem['base.enc.json']; return b && b.config ? b.config : null; },
    get meta() { return S.meta; },
    actualizar: () => actualizar(true),
    _evaluar: evaluar, _normClave: normClave
  };

  tamano();
  registrarSW();
  arrancar().then(() => {
    // actualización automática: al volver a la ventana si pasó más de 1 hora
    addEventListener('focus', () => { if (S.meta && Date.now() - S.meta.act > 3600e3) actualizar(false); });
  }).catch(e => { console.error(e); bloquear('Error al iniciar', e.message || String(e), true).then(() => location.reload()); });
})();
