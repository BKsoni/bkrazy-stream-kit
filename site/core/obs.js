/* BKRazy · OBS link — a small obs-websocket v5 client (OBS 28+: Tools → WebSocket Server Settings).
   Used by the control dock only. The password is kept in this browser's localStorage, never in a file.

   BKOBS.call(requestType, data)  → Promise<responseData>
   BKOBS.batch([[type, data], …])  → many requests in one go, in order; { perFrame: true } = timed by OBS video frames
   BKOBS.on(eventType, fn)         → listen to an OBS event ('*' = every event)
   BKOBS.onStatus(fn)              → fn({ ready, state, error })
   BKOBS.connect(settings?) / disconnect() / settings()

   BKOffline is a second link of the same kind, to the OBS that "Start Offline Recording.cmd" opens (port 4466, same password).
   Only core/characters.js may use it: everything else talks to BKOBS, so mic modes, replay and the rest can never touch the offline setup. */
(function () {
  const OFFLINE_PORT = 4466;
  function makeLink(fixed, rest) {                                  // fixed = { port } beats the saved settings; rest() = true: do not try now
  const KEY = 'bk-obs';
  const ls = { get() { try { return JSON.parse(localStorage.getItem(KEY) || '{}'); } catch (_) { return {}; } },
               set(v) { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch (_) {} } };
  const BASE = 2047, extras = {}; let subs = BASE;                             // 2047 = every normal event
  let ws = null, ready = false, state = 'off', error = '', retry = null, seq = 0, wantOpen = false;
  const pending = new Map(), handlers = new Map(), statusFns = [];

  const settings = () => Object.assign({ host: '127.0.0.1', port: 4455, password: '', auto: false }, ls.get(), fixed);
  const status = () => ({ ready, state, error });
  const emitStatus = () => statusFns.forEach(fn => { try { fn(status()); } catch (_) {} });
  const setState = (s, err) => { state = s; error = err || ''; ready = s === 'ready'; emitStatus(); };

  async function sha256b64(text) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return btoa(String.fromCharCode(...new Uint8Array(buf)));
  }

  function connect(next) {
    if (next) ls.set(Object.assign(settings(), next, { auto: true }));
    const s = settings(); wantOpen = true; clearTimeout(retry);
    if (rest && rest()) return schedule();
    try { ws && ws.close(); } catch (_) {}
    setState('connecting');
    let sock;
    try { sock = new WebSocket(`ws://${s.host}:${s.port}`, 'obswebsocket.json'); } catch (e) { setState('error', e.message); return schedule(); }
    ws = sock;
    sock.onmessage = async ev => {
      let m; try { m = JSON.parse(ev.data); } catch (_) { return; }
      if (m.op === 0) {                                             // Hello
        const d = { rpcVersion: 1, eventSubscriptions: subs };       // all non-high-volume events, plus what subscribe() asked for
        if (m.d.authentication) {
          if (!s.password) { setState('error', 'OBS asks for a password'); wantOpen = false; return sock.close(); }
          d.authentication = await sha256b64((await sha256b64(s.password + m.d.authentication.salt)) + m.d.authentication.challenge);
        }
        sock.send(JSON.stringify({ op: 1, d }));
      } else if (m.op === 2) { if (!ready) setState('ready'); }        // Identified. Also the answer to subscribe(): not a new link then
      else if (m.op === 5) fire(m.d.eventType, m.d.eventData || {});
      else if (m.op === 9) {                                         // answer to batch()
        const p = pending.get(m.d.requestId); if (!p) return; pending.delete(m.d.requestId);
        const bad = m.d.results.find(r => !r.requestStatus.result);
        bad ? p.fail(new Error(bad.requestStatus.comment || ('OBS error ' + bad.requestStatus.code))) : p.ok(m.d.results.map(r => r.responseData || {}));
      } else if (m.op === 7) {
        const p = pending.get(m.d.requestId); if (!p) return; pending.delete(m.d.requestId);
        m.d.requestStatus.result ? p.ok(m.d.responseData || {}) : p.fail(Object.assign(new Error(m.d.requestStatus.comment || ('OBS error ' + m.d.requestStatus.code)), { code: m.d.requestStatus.code }));
      }
    };
    sock.onclose = ev => {
      if (ws !== sock) return;
      pending.forEach(p => p.fail(new Error('OBS link closed'))); pending.clear();
      if (ev.code === 4009) { wantOpen = false; return setState('error', 'Wrong WebSocket password'); }
      setState(wantOpen ? 'retrying' : 'off', state === 'error' ? error : (wantOpen ? 'Cannot reach OBS WebSocket' : ''));
      schedule();
    };
  }
  function schedule() { clearTimeout(retry); if (wantOpen) retry = setTimeout(() => connect(), 5000); }
  function close() { wantOpen = false; clearTimeout(retry); try { ws && ws.close(); } catch (_) {} setState('off'); }
  function disconnect() { ls.set(Object.assign(settings(), { auto: false })); close(); }

  function call(requestType, requestData) {
    if (!ready) return Promise.reject(new Error('Not connected to OBS'));
    const requestId = 'bk' + (++seq);
    return new Promise((ok, fail) => {
      pending.set(requestId, { ok, fail });
      ws.send(JSON.stringify({ op: 6, d: { requestType, requestId, requestData: requestData || {} } }));
      setTimeout(() => { if (pending.has(requestId)) { pending.delete(requestId); fail(new Error(requestType + ' timed out')); } }, 8000);
    });
  }
  function batch(list, { perFrame = false } = {}) {
    if (!ready) return Promise.reject(new Error('Not connected to OBS'));
    const requestId = 'bk' + (++seq);
    return new Promise((ok, fail) => {
      pending.set(requestId, { ok, fail });
      ws.send(JSON.stringify({ op: 8, d: { requestId, haltOnFailure: false, executionType: perFrame ? 1 : 0, requests: list.map(([requestType, requestData]) => ({ requestType, requestData })) } }));
      setTimeout(() => { if (pending.has(requestId)) { pending.delete(requestId); fail(new Error('OBS batch timed out')); } }, 8000);
    });
  }
  /* add high-volume events only while they are needed, e.g. subscribe(1 << 16) = InputVolumeMeters; subscribe(0) = back to normal.
     who = each feature asks for itself, so one switching off never cuts another one's events */
  function subscribe(extra, who = 'main') { extras[who] = extra; subs = Object.values(extras).reduce((a, b) => a | b, BASE); if (ready) ws.send(JSON.stringify({ op: 3, d: { eventSubscriptions: subs } })); }
  function fire(type, data) { [...(handlers.get(type) || []), ...(handlers.get('*') || [])].forEach(fn => { try { fn(data, type); } catch (e) { console.error(e); } }); }
  function on(type, fn) { if (!handlers.has(type)) handlers.set(type, []); handlers.get(type).push(fn); return () => handlers.set(type, handlers.get(type).filter(f => f !== fn)); }
  function onStatus(fn) { statusFns.push(fn); fn(status()); }

  if (settings().auto) setTimeout(() => connect(), 300);
  return { connect, disconnect, close, call, batch, on, subscribe, onStatus, settings, get ready() { return ready; }, status };
  }
  window.BKOBS = makeLink();
  const off = window.BKOffline = makeLink({ port: OFFLINE_PORT }, () => window.BKOBS.ready || +window.BKOBS.settings().port === OFFLINE_PORT);
  // Connect and Disconnect in the panel count for both
  const { connect, disconnect } = window.BKOBS;
  window.BKOBS.connect = s => { connect(s); off.connect(); };
  window.BKOBS.disconnect = () => { disconnect(); off.close(); };
})();
