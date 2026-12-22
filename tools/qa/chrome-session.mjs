// Única vía autorizada para abrir Chrome en las pruebas del sitio (AGENTS.md, «Pruebas con navegador y archivos temporales»).
// Cada sesión usa un perfil propio en <repositorio>/.tmp/qa-chrome/run-…, cierra Chrome y borra el perfil al terminar.
// Solo Windows: consulta los procesos con PowerShell. Sin dependencias.
import { spawn, execFile } from 'node:child_process';
import {
  appendFileSync, closeSync, existsSync, lstatSync, mkdirSync, mkdtempSync, openSync, readFileSync, readdirSync,
  realpathSync, renameSync, rmdirSync, statSync, unlinkSync, writeFileSync, writeSync,
} from 'node:fs';
import { basename, dirname, isAbsolute, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const REPO_ROOT = realpathSync.native(join(dirname(fileURLToPath(import.meta.url)), '..', '..'));
export const EXIT_CLEANUP = 3; // La prueba fue bien, pero la limpieza no.
export const EXIT_INTERRUPTED = 130;
export const LOG_MAX_BYTES = 256 * 1024;
export const LOG_HISTORY = 3; // cleanup.log + .1 + .2 + .3: como máximo, alrededor de 1 MB.

const TOOL = 'nexclima-qa-chrome';
const RUN_NAME = /^run-\d+-[A-Za-z0-9]{6}$/;
const BUSY_WAIT_MS = 15000; // Perfil retenido por otro programa.
const CHROME_WAIT_MS = 45000; // Solo quedan procesos de Chrome cerrándose (lento con el equipo cargado).
const EMPTY_GRACE_MS = 10 * 60 * 1000;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const same = (a, b) => a.toLowerCase() === b.toLowerCase();
const gone = (e) => e?.code === 'ENOENT';
const lstat = (p) => { try { return lstatSync(p); } catch (e) { if (gone(e)) return null; throw e; } };
const notice = (msg) => { try { writeSync(2, `${msg}\n`); } catch { /* sin consola */ } };

// ---------- Procesos ----------
// Los datos van por variables de entorno del proceso hijo: ni inyección ni la ruta en su línea de comandos.
const powershell = (script, env) => new Promise((ok, fail) => {
  execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script],
    { env: { ...process.env, ...env }, windowsHide: true, timeout: 20000, encoding: 'utf8' },
    (err, stdout, stderr) => (err ? fail(new Error(`consulta de procesos fallida: ${(stderr || err.message).trim().slice(0, 300)}`)) : ok(stdout)));
});
// Con QA_KILL detiene además chrome.exe abierto con ESE perfil exacto; nunca por nombre. Chrome escribe la ruta con o sin
// comillas: al relanzarse sin privilegios de administrador usa --user-data-dir="ruta".
const PS_LIST = `$ErrorActionPreference='Stop'
$ids=@($env:QA_PIDS -split ','|?{$_}|%{[uint32]$_})
$o=@(Get-CimInstance Win32_Process -Property ProcessId,Name,CreationDate,CommandLine|%{
  $c=$_.CommandLine;$hit=$c -and $c.Replace('/','\\').IndexOf($env:QA_DIR,[StringComparison]::OrdinalIgnoreCase) -ge 0
  if($hit -and $env:QA_KILL -and $_.Name -eq 'chrome.exe'){
    foreach($q in '','"'){$u='--user-data-dir='+$q+$env:QA_KILL;$i=$c.IndexOf($u,[StringComparison]::OrdinalIgnoreCase);$n=$i+$u.Length
      if($i -ge 0 -and (($n -ge $c.Length) -or (' "'.IndexOf($c[$n]) -ge 0))){Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue;break}}}
  if($hit -or ($ids -contains $_.ProcessId)){[pscustomobject]@{pid=$_.ProcessId;name=$_.Name;created=if($_.CreationDate){[string]$_.CreationDate.ToFileTimeUtc()}else{''};cmd=if($hit){$c.Replace('/','\\')}else{''}}}})
ConvertTo-Json -Compress -InputObject $o`;

async function listProcesses(dir, pids = [], killProfile = '') {
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const list = JSON.parse(await powershell(PS_LIST, { QA_DIR: dir, QA_PIDS: [process.pid, ...pids].join(','), QA_KILL: killProfile }));
      // El propio proceso debe aparecer siempre: si falta, la consulta no es fiable y no se borra nada.
      if (!Array.isArray(list) || !list.some((p) => p.pid === process.pid && p.created)) throw new Error('consulta de procesos incompleta');
      return list;
    } catch (e) { last = e; }
  }
  throw last;
}

// ---------- Almacén de perfiles ----------
// La carpeta es siempre <repo>/.tmp/qa-chrome; `repo` solo cambia en verify-cleanup.mjs, para probar con repositorios simulados.
export function createStore(repo = REPO_ROOT) {
  const root = join(repo, '.tmp', 'qa-chrome');
  const logFile = join(root, 'cleanup.log');
  const live = new Set(); // Sesiones abiertas por este proceso.

  // Ni el repositorio, ni .tmp, ni qa-chrome pueden ser enlaces o junctions hacia otro sitio.
  const assertRoot = () => {
    for (const p of [repo, join(repo, '.tmp'), root]) {
      if (lstatSync(p).isSymbolicLink() || !same(realpathSync.native(p), p)) throw new Error(`ruta no autorizada (enlace o junction): ${p}`);
    }
  };
  const ensureRoot = () => {
    for (const p of [join(repo, '.tmp'), root]) {
      if (!lstat(p)) mkdirSync(p, { recursive: true });
      if (lstatSync(p).isSymbolicLink()) throw new Error(`ruta no autorizada (enlace o junction): ${p}`);
    }
    assertRoot();
  };
  const assertRunDir = (dir) => {
    assertRoot();
    if (typeof dir !== 'string' || !isAbsolute(dir) || resolve(dir) !== dir || !same(dirname(dir), root) || !RUN_NAME.test(basename(dir))) {
      throw new Error(`borrado rechazado, fuera del directorio autorizado: ${dir}`);
    }
    const st = lstatSync(dir);
    if (st.isSymbolicLink() || !st.isDirectory() || !same(realpathSync.native(dir), dir)) throw new Error(`borrado rechazado, es un enlace o junction: ${dir}`);
  };

  // Borrado recursivo que nunca atraviesa enlaces: quita el enlace y deja intacto su destino.
  const removeTree = (path) => {
    const st = lstat(path);
    if (!st) return;
    if (st.isSymbolicLink() || !st.isDirectory()) { try { unlinkSync(path); } catch (e) { if (!gone(e)) throw e; } return; }
    try {
      if (!same(realpathSync.native(path), path)) throw new Error(`borrado detenido, la carpeta apunta a otro sitio: ${path}`);
      // owner.json va al final: si el borrado queda a medias, la carpeta sigue identificada.
      const names = readdirSync(path).sort((a, b) => (a === 'owner.json') - (b === 'owner.json'));
      for (const n of names) removeTree(join(path, n));
      rmdirSync(path);
    } catch (e) { if (!gone(e)) throw e; }
  };

  const readOwner = (dir) => {
    try {
      const file = join(dir, 'owner.json');
      if (!lstatSync(file).isFile()) return null;
      const o = JSON.parse(readFileSync(file, 'utf8'));
      return o.tool === TOOL && o.run === basename(dir) && same(o.root, root) && Number.isInteger(o.pid) && o.created ? o : null;
    } catch { return null; }
  };
  // propio: de este proceso · activo: otra ejecución en curso · huerfano: su ejecución ya no existe · desconocido: sin identificación.
  const classify = (dir, procs) => {
    if (live.has(basename(dir))) return 'propio';
    const st = lstat(dir);
    if (!st) return 'borrado';
    const owner = st.isDirectory() && !st.isSymbolicLink() ? readOwner(dir) : null;
    if (!owner) return lstat(dir) ? 'desconocido' : 'borrado';
    // La hora de creación evita confundir la ejecución con otro proceso que haya reutilizado su PID.
    // Si Windows no deja leer esa hora, se considera activa: ante la duda no se borra.
    const alive = procs.some((p) => p.pid === owner.pid && (!p.created || p.created === owner.created));
    return !alive ? 'huerfano' : owner.pid === process.pid ? 'propio' : 'activo';
  };
  const runDirs = () => (lstat(root) ? readdirSync(root).filter((n) => n.startsWith('run-')).map((n) => join(root, n)) : []);
  const inspect = async () => {
    const dirs = runDirs();
    if (!dirs.length) return [];
    const pids = dirs.map((d) => readOwner(d)?.pid).filter(Boolean);
    const procs = await listProcesses(root, pids);
    return dirs.map((dir) => ({ dir, state: classify(dir, procs) })).filter((x) => x.state !== 'borrado');
  };

  // Única función que borra perfiles. Lanza un error si no puede garantizar que es seguro o si queda algo.
  const remove = async (dir) => {
    if (!lstat(dir)) { assertRoot(); return; }
    assertRunDir(dir);
    const owner = readOwner(dir);
    const profile = join(dir, 'profile');
    const users = async (kill) => {
      const procs = await listProcesses(dir, owner ? [owner.pid] : [], kill ? profile : '');
      const state = classify(dir, procs);
      if (state === 'borrado') return [];
      if (state !== 'propio' && state !== 'huerfano') throw new Error(`borrado rechazado, perfil ${state}: ${basename(dir)}`);
      return procs.filter((p) => p.cmd && p.pid !== process.pid);
    };
    let busy = await users(false); // Primero comprueba de quién es; solo después cierra.
    // Windows puede tardar en liberar los procesos gráficos de Chrome ya terminados: se insiste, cada vez más espaciado.
    const t0 = Date.now();
    const limit = () => (busy.every((p) => p.name === 'chrome.exe') ? CHROME_WAIT_MS : BUSY_WAIT_MS);
    for (let wait = 300; busy.length && Date.now() - t0 < limit(); wait = Math.min(wait * 1.6, 3000)) { busy = await users(true); if (busy.length) await sleep(wait); }
    if (busy.length) throw new Error(`perfil en uso por ${busy.map((p) => `${p.name} (PID ${p.pid})`).join(', ')}: ${basename(dir)}`);
    let last;
    for (const wait of [0, 200, 400, 800, 1500, 2500]) {
      await sleep(wait);
      if (!lstat(dir)) return;
      try { assertRunDir(dir); removeTree(dir); } catch (e) { last = e; if (!['EBUSY', 'EPERM', 'EACCES', 'ENOTEMPTY'].includes(e.code) && !gone(e)) throw e; }
      if (!lstat(dir)) return;
    }
    throw new Error(`no se pudo borrar ${basename(dir)} tras varios intentos: ${last?.code || last?.message}`);
  };

  // Restos de ejecuciones interrumpidas. Lo activo de otras ejecuciones y lo desconocido no se toca.
  const sweep = async () => {
    const out = { removed: [], failed: [], active: 0, unknown: [] };
    const handle = async ({ dir, state }) => {
      if (state === 'activo') out.active++;
      else if (state === 'huerfano') {
        try { await remove(dir); out.removed.push(basename(dir)); } catch (e) {
          await sleep(1000); // Otra ejecución puede estar borrando el mismo huérfano a la vez.
          if (lstat(dir)) out.failed.push(e.message);
        }
      } else if (state === 'desconocido') {
        // Carpeta vacía y antigua: interrupción entre crearla e identificarla. rmdir solo puede quitarla si sigue vacía.
        try { assertRunDir(dir); if (Date.now() - statSync(dir).mtimeMs > EMPTY_GRACE_MS) { rmdirSync(dir); out.removed.push(basename(dir)); return; } } catch { /* se informa */ }
        out.unknown.push(basename(dir));
      }
    };
    // De cuatro en cuatro: un huérfano bloqueado no retrasa a los demás.
    const list = await inspect();
    while (list.length) await Promise.all(list.splice(0, 4).map(handle));
    return out;
  };

  const create = async () => {
    ensureRoot();
    const me = (await listProcesses(root)).find((p) => p.pid === process.pid);
    const dir = mkdtempSync(join(root, `run-${process.pid}-`));
    live.add(basename(dir));
    try {
      writeFileSync(join(dir, 'owner.json'), JSON.stringify({ tool: TOOL, run: basename(dir), root, pid: process.pid, created: me.created, startedAt: new Date().toISOString() }));
      for (const d of ['profile', 'temp']) mkdirSync(join(dir, d));
    } catch (e) { live.delete(basename(dir)); throw e; }
    return dir;
  };

  // Un fallo del registro se avisa, pero nunca cambia el resultado de la prueba.
  const log = (event, data = {}) => {
    try { ensureRoot(); appendRotating(logFile, JSON.stringify({ at: new Date().toISOString(), pid: process.pid, event, ...data })); }
    catch (e) { notice(`AVISO: no se pudo escribir cleanup.log (${e.message})`); }
  };
  return { root, logFile, live, create, remove, sweep, inspect, assertRunDir, log };
}

// Rotación por tamaño. Un bloqueo exclusivo evita que dos ejecuciones roten a la vez; sin él se escribe sin rotar.
export function appendRotating(file, line, maxBytes = LOG_MAX_BYTES, history = LOG_HISTORY) {
  if (lstat(file)?.isSymbolicLink()) throw new Error('el registro es un enlace');
  if ((lstat(file)?.size ?? 0) + line.length + 1 > maxBytes) {
    const lock = `${file}.lock`;
    let fd;
    try { fd = openSync(lock, 'wx'); } catch {
      const st = lstat(lock);
      if (st && Date.now() - st.mtimeMs > 30000) { try { unlinkSync(lock); fd = openSync(lock, 'wx'); } catch { /* lo tiene otra ejecución */ } }
    }
    if (fd !== undefined) {
      try {
        if ((lstat(file)?.size ?? 0) + line.length + 1 > maxBytes) {
          if (lstat(`${file}.${history}`)) unlinkSync(`${file}.${history}`);
          for (let i = history - 1; i >= 1; i--) if (lstat(`${file}.${i}`)) renameSync(`${file}.${i}`, `${file}.${i + 1}`);
          if (lstat(file)) renameSync(file, `${file}.1`);
        }
      } finally { closeSync(fd); try { unlinkSync(lock); } catch { /* ya no está */ } }
    }
  }
  appendFileSync(file, `${line}\n`);
}

export const store = createStore();

// Las evidencias nunca pueden acabar dentro de la carpeta que se limpia.
export function evidenceDir(path) {
  const full = resolve(path);
  let base = full;
  while (!existsSync(base) && dirname(base) !== base) base = dirname(base);
  const real = join(realpathSync.native(base), relative(base, full));
  const rel = relative(store.root.toLowerCase(), real.toLowerCase());
  if (rel === '' || (!rel.startsWith('..') && !isAbsolute(rel))) throw new Error('las evidencias no pueden guardarse dentro de .tmp/qa-chrome (usa shots/)');
  mkdirSync(full, { recursive: true });
  return full;
}

// ---------- Fallos de limpieza ----------
// Se avisan y registran sin tapar el resultado: el código 3 solo se usa si la prueba no dejó ya otro código de error.
const cleanupFailures = [];
function cleanupFailed(run, message) {
  cleanupFailures.push(message);
  notice(`FALLO DE LIMPIEZA: ${message}\n  Comunícalo a Willmer. Registro: ${relative(REPO_ROOT, store.logFile)}`);
  store.log('limpieza-fallida', { run, error: message });
  if (!process.exitCode) process.exitCode = EXIT_CLEANUP;
}

// ---------- Chrome ----------
const chromePath = () => {
  const found = [process.env.CHROME_PATH, ...['ProgramFiles', 'ProgramFiles(x86)', 'LOCALAPPDATA'].map((v) => process.env[v] && join(process.env[v], 'Google/Chrome/Application/chrome.exe'))]
    .find((p) => p && existsSync(p));
  if (!found) throw new Error('no se encuentra Chrome (se puede indicar con CHROME_PATH)');
  return found;
};

async function connect(url) {
  const ws = new WebSocket(url);
  await new Promise((ok, fail) => { ws.addEventListener('open', ok, { once: true }); ws.addEventListener('error', () => fail(new Error('no se pudo conectar con Chrome')), { once: true }); });
  let id = 0; const pending = new Map(); const listeners = [];
  ws.addEventListener('message', (e) => {
    const m = JSON.parse(e.data);
    if (m.id) { pending.get(m.id)?.(m); pending.delete(m.id); } else for (const f of listeners) f(m);
  });
  ws.addEventListener('close', () => { for (const f of pending.values()) f({ error: { message: 'Chrome cerró la conexión' } }); pending.clear(); });
  const send = (method, params = {}, timeout = 60000) => new Promise((ok, fail) => {
    if (ws.readyState !== WebSocket.OPEN) { fail(new Error(`${method}: Chrome no está conectado`)); return; }
    const n = ++id;
    const timer = setTimeout(() => { pending.delete(n); fail(new Error(`${method}: sin respuesta de Chrome`)); }, timeout);
    pending.set(n, (m) => { clearTimeout(timer); if (m.error) fail(new Error(`${method}: ${m.error.message}`)); else ok(m.result); });
    ws.send(JSON.stringify({ id: n, method, params }));
  });
  const closed = new Promise((r) => ws.addEventListener('close', r, { once: true }));
  return { ws, send, closed, onEvent: (f) => listeners.push(f) };
}

const sessions = new Set();
let interrupted = null;
let hooked = false;
function hookProcess() {
  if (hooked) return;
  hooked = true;
  const stop = (reason, code) => {
    if (interrupted) return;
    notice(`Interrumpido (${reason}): cerrando Chrome y limpiando…`);
    store.log('interrumpido', { reason });
    interrupted = (async () => {
      await Promise.all([...sessions].map((s) => s.close()));
      await finish();
      process.exit(code);
    })();
  };
  for (const s of ['SIGINT', 'SIGTERM', 'SIGBREAK', 'SIGHUP']) process.on(s, () => stop(s, EXIT_INTERRUPTED));
  for (const ev of ['uncaughtException', 'unhandledRejection']) process.on(ev, (e) => { notice(e?.stack || String(e)); stop(ev, exitCodeOf(e)); });
  // Último recurso si alguien llama a process.exit(): cierra Chrome; el perfil lo recoge la siguiente ejecución.
  process.on('exit', () => { for (const s of sessions) s.child?.kill(); });
}

// `launch` solo lo cambia verify-cleanup.mjs, para reproducir el relanzamiento de Chrome sin ser administrador.
async function openSession({ args = [], launch = spawn } = {}) {
  if (process.platform !== 'win32') throw new Error('tools/qa solo está preparado para Windows');
  if (interrupted) throw new Error('ejecución interrumpida');
  hookProcess();
  const exe = chromePath();
  const dir = await store.create();
  const run = basename(dir);
  const s = { dir, run, child: null, exited: Promise.resolve(), browser: null, page: null };
  let closing;
  s.close = () => (closing ??= (async () => {
    const t0 = Date.now();
    try {
      if (s.child?.pid) {
        const within = (promise, ms) => Promise.race([promise, sleep(ms)]);
        if (s.browser) {
          await s.browser.send('Browser.close', {}, 3000).catch(() => {});
          await within(Promise.all([s.browser.closed, s.exited]), 5000);
        }
        s.child.kill(); // No hace nada si ya terminó.
        await within(s.exited, 3000);
        // Interrumpido antes de conectar: Chrome puede estar relanzándose justo ahora; remove() lo busca por su perfil.
        if (!s.browser) await sleep(1500);
      }
      await store.remove(dir);
      store.log('limpieza-ok', { run, ms: Date.now() - t0 });
      return null;
    } catch (e) { cleanupFailed(run, e.message); return e; }
    finally { store.live.delete(run); sessions.delete(s); }
  })());
  sessions.add(s);
  try {
    if (interrupted) throw new Error('ejecución interrumpida');
    // TEMP y TMP cambian solo para este Chrome: sus temporales también quedan en la carpeta que se borra.
    // Sin extensiones, sincronización ni tareas de fondo: no afectan a la página y multiplican los procesos.
    s.child = launch(exe, ['--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check', '--remote-debugging-port=0',
      '--disable-extensions', '--disable-component-extensions-with-background-pages', '--disable-default-apps', '--disable-sync', '--disable-background-networking',
      `--user-data-dir=${join(dir, 'profile')}`, ...args, 'about:blank'], { stdio: 'ignore', env: { ...process.env, TEMP: join(dir, 'temp'), TMP: join(dir, 'temp') } });
    let ended = null;
    s.exited = new Promise((r) => { s.child.once('exit', (c) => { ended = { code: c, text: `código ${c}` }; r(); }); s.child.once('error', (e) => { ended = { text: e.message }; r(); }); });
    store.log('inicio', { run });
    // Puerto elegido por Chrome (0): dos ejecuciones simultáneas no pueden coincidir.
    // Desde una terminal de administrador, Chrome se relanza sin privilegios y el primer proceso termina con código 0:
    // no es un fallo mientras haya un Chrome usando este perfil.
    let port; let path; let absent = 0; let nextLook = 0;
    for (const end = Date.now() + 30000; !path;) {
      if (ended && ended.code !== 0) throw new Error(`Chrome terminó al arrancar (${ended.text})`);
      if (ended && Date.now() > nextLook) {
        absent = (await listProcesses(join(dir, 'profile'))).some((p) => p.cmd && p.name === 'chrome.exe') ? 0 : absent + 1;
        if (absent >= 10) throw new Error(`Chrome terminó al arrancar (${ended.text})`);
        nextLook = Date.now() + 1000;
      }
      if (Date.now() > end) throw new Error('Chrome no arrancó a tiempo');
      await sleep(100);
      try { [port, path] = readFileSync(join(dir, 'profile', 'DevToolsActivePort'), 'utf8').split('\n').map((x) => x.trim()); } catch { /* aún no existe */ }
    }
    if (ended) store.log('chrome-relanzado', { run });
    s.browser = await connect(`ws://127.0.0.1:${port}${path}`);
    for (let i = 0; i < 50 && !s.page; i++) {
      const t = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((x) => x.type === 'page');
      if (t) s.page = await connect(t.webSocketDebuggerUrl); else await sleep(200);
    }
    if (!s.page) throw new Error('Chrome no abrió ninguna página');
    s.send = s.page.send; s.onEvent = s.page.onEvent;
    s.evalJs = async (expression) => {
      const r = await s.send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
      if (r.exceptionDetails) throw new Error(`error en la página: ${r.exceptionDetails.exception?.description || r.exceptionDetails.text}`);
      return r.result.value;
    };
    s.goto = async (url) => { const r = await s.send('Page.navigate', { url }); if (r.errorText) throw new Error(`no se pudo abrir ${url}: ${r.errorText}`); };
    return s;
  } catch (e) { await s.close(); throw e; }
}

// Abre Chrome, ejecuta `fn(sesión)` y limpia siempre. Devuelve el resultado de `fn` o relanza su mismo error;
// un fallo de limpieza se avisa y registra aparte, sin sustituir a ninguno de los dos.
export async function withChrome(fn, options) {
  const s = await openSession(options);
  try { return await fn(s); } finally { await s.close(); }
}

async function sweepOrphans(when) {
  try {
    const r = await store.sweep();
    if (r.removed.length) { notice(`Limpieza: ${r.removed.length} perfil(es) huérfano(s) eliminado(s)`); store.log('huerfanos-eliminados', { when, runs: r.removed }); }
    for (const f of r.failed) cleanupFailed(null, f);
    return r;
  } catch (e) { cleanupFailed(null, e.message); return null; }
}

// Línea final de validación: comprueba el disco, no solo lo que la herramienta cree haber hecho.
async function finish() {
  try {
    let list = await store.inspect();
    // Otra ejecución puede estar creando o borrando su carpeta justo ahora: se vuelve a mirar antes de informar.
    if (list.some((x) => x.state === 'desconocido')) { await sleep(700); list = await store.inspect(); }
    const n = (state) => list.filter((x) => x.state === state).length;
    const own = n('propio') + cleanupFailures.length;
    const line = `Limpieza: ${own ? 'FALLO' : 'OK'}, ${n('propio')} perfiles propios restantes · huérfanos ${n('huerfano')} · de otras ejecuciones activas ${n('activo')} · desconocidos ${n('desconocido')}`;
    notice(line);
    if (n('desconocido')) notice('  Los desconocidos no llevan la identificación de esta herramienta y no se tocan. Revísalos a mano.');
    store.log('resumen', { ok: !own, propios: n('propio'), huerfanos: n('huerfano'), activos: n('activo'), desconocidos: n('desconocido') });
  } catch (e) { cleanupFailed(null, `no se pudo verificar la limpieza: ${e.message}`); }
}

const exitCodeOf = (e) => (Number.isInteger(e?.exitCode) && e.exitCode > 0 ? e.exitCode : 1);

// Envoltorio de los comandos qa:*. Códigos: el de la prueba si falla (1 por defecto) · 3 solo falló la limpieza · 130 interrumpida.
export async function runCli(main) {
  hookProcess();
  let error; let failed = false;
  try { store.log('comando', { name: basename(process.argv[1] || '') }); await sweepOrphans('inicio'); await main(); }
  catch (e) { failed = true; error = e; }
  if (interrupted) { await interrupted; return; }
  if (failed) { notice(`ERROR DE LA PRUEBA: ${error?.stack || error}`); process.exitCode = exitCodeOf(error); }
  await finish();
}
