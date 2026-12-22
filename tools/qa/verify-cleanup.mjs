// Valida la limpieza de tools/qa con casos reales (Chrome, Ctrl+C, cierre forzado, bloqueos, junctions, simultáneas).
// Uso: npm run qa:verify · Evidencias en shots/qa-verify/<fecha>/ · Código 0 solo si pasan todos los casos.
// Con «-- --relanzado», todos los casos usan un Chrome que se relanza, como ocurre en una terminal de administrador.
// El caso de enlaces simbólicos exige poder crearlos (terminal de administrador); si no, se informa como omitido.
import { spawn, execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync, linkSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, unlinkSync, utimesSync, writeFileSync,
} from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { appendRotating, createStore, evidenceDir, LOG_HISTORY, LOG_MAX_BYTES, REPO_ROOT, runCli, store, withChrome } from './chrome-session.mjs';

const SELF = fileURLToPath(import.meta.url);
const RELAUNCH = process.argv.includes('--relanzado');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const waitFor = async (what, f, ms = 45000) => { for (const end = Date.now() + ms; Date.now() < end; await sleep(100)) { const v = f(); if (v) return v; } throw new Error(`tiempo agotado: ${what}`); };
const ps = (script, env = {}) => execFileSync('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { env: { ...process.env, ...env }, encoding: 'utf8', windowsHide: true, timeout: 90000 }).trim();

// ---------- Casos ejecutados en procesos aparte ----------
// Imita a Chrome abierto como administrador: el primer proceso abre otro independiente, con la ruta entre comillas, y termina con código 0.
const launchRelaunched = (exe, args, opts) => spawn(process.execPath, [SELF, '--relanzador', exe, ...args], opts);
function relauncher([exe, ...args]) {
  const quoted = args.map((a) => a.replace(/^(--user-data-dir=)(.*)$/, '$1"$2"'));
  spawn(exe, quoted, { argv0: `"${exe}"`, detached: true, stdio: 'ignore', windowsVerbatimArguments: true }).unref();
}
async function child(mode, ctl) {
  if (mode === 'log') { for (let i = 0; i < 1500; i++) appendRotating(join(ctl, 'c.log'), JSON.stringify({ pid: process.pid, i, x: 'x'.repeat(60) }), 20000, 3); return; }
  const relaunch = RELAUNCH || mode === 'relanzado';
  await runCli(() => withChrome(async (s) => {
    const lock = async (inCmd) => { // inCmd: el otro proceso lleva la ruta en su línea de comandos, sin bloquear el archivo.
      const file = join(s.dir, 'profile', 'bloqueado.txt'); writeFileSync(file, 'x');
      writeFileSync(join(ctl, 'pedir'), JSON.stringify({ file, inCmd, dir: s.dir }));
      await waitFor('bloqueo', () => existsSync(join(ctl, 'locked')));
    };
    writeFileSync(join(ctl, 'run'), s.run);
    await s.evalJs('document.body.textContent="qa"');
    if (mode === 'ok') writeFileSync(join(ctl, 'captura.png'), Buffer.from((await s.send('Page.captureScreenshot', { format: 'png' })).data, 'base64'));
    if (mode.startsWith('bloqueo')) await lock(false);
    if (mode === 'en-uso') await lock(true);
    if (mode === 'espera') { writeFileSync(join(ctl, 'ready'), '1'); await waitFor('liberación', () => existsSync(join(ctl, 'release')), 90000); if (await s.evalJs('1+1') !== 2) throw new Error('Chrome dejó de responder'); }
    console.log('RESULTADO-ORIGINAL');
    if (mode.endsWith('error')) throw new Error('fallo-original');
    if (mode.endsWith('error7')) throw Object.assign(new Error('fallo-original'), { exitCode: 7 });
    if (mode.endsWith('codigo9')) process.exitCode = 9;
    if (mode === 'no-capturado') { setTimeout(() => { throw new Error('fallo-original'); }, 0); await sleep(60000); }
  }, relaunch ? { launch: launchRelaunched } : {}));
}

// Proceso ajeno que retiene el perfil de un caso. Lo abre el validador, para que sobreviva al caso.
async function holder(r) {
  const asked = () => existsSync(join(r.ctl, 'pedir')) && statSync(join(r.ctl, 'pedir')).size;
  await waitFor('petición de bloqueo', () => asked() || r.code !== undefined);
  if (!asked()) return null; // El caso terminó antes de pedirlo: su comprobación lo mostrará.
  const { file, inCmd, dir } = JSON.parse(readFileSync(join(r.ctl, 'pedir'), 'utf8'));
  const wait = `[IO.File]::WriteAllText($env:QA_T_READY,'1');$e=(Get-Date).AddSeconds(90);while(-not (Test-Path $env:QA_T_RELEASE) -and (Get-Date) -lt $e){Start-Sleep -Milliseconds 200}`;
  const script = inCmd ? `$d='${dir}';${wait}` : `$f=[IO.File]::Open($env:QA_T_FILE,'Open','ReadWrite','None');${wait};$f.Close()`;
  return spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', script], { windowsHide: true, stdio: 'ignore',
    env: { ...process.env, QA_T_FILE: file, QA_T_READY: join(r.ctl, 'locked'), QA_T_RELEASE: join(r.ctl, 'release') } });
}

function start(base, name, mode) {
  const ctl = join(base, name); mkdirSync(ctl);
  const p = spawn(process.execPath, [SELF, '--caso', mode, ctl, ...(RELAUNCH ? ['--relanzado'] : [])], { cwd: REPO_ROOT, windowsHide: true });
  const r = { name, ctl, p, out: '', release: () => writeFileSync(join(ctl, 'release'), '1') };
  r.run = () => { try { return readFileSync(join(ctl, 'run'), 'utf8'); } catch { throw new Error(`Chrome no llegó a abrirse en «${name}» (código ${r.code})`); } };
  r.dir = () => join(store.root, r.run());
  p.stdout.on('data', (d) => { r.out += d; }); p.stderr.on('data', (d) => { r.out += d; });
  r.done = new Promise((ok) => p.on('close', (code) => { r.code = code; ok(r); }));
  return r;
}

// Ctrl+C real: el caso se abre en su propia consola oculta y otro proceso le envía la señal.
const CTRL_C = `$ErrorActionPreference='Stop'
Add-Type -Namespace Q -Name K -MemberDefinition '[DllImport("kernel32.dll")] public static extern bool FreeConsole();[DllImport("kernel32.dll")] public static extern bool AttachConsole(uint p);[DllImport("kernel32.dll")] public static extern bool SetConsoleCtrlHandler(IntPtr h,bool a);[DllImport("kernel32.dll")] public static extern bool GenerateConsoleCtrlEvent(uint e,uint g);'
[void][Q.K]::SetConsoleCtrlHandler([IntPtr]::Zero,$false)
$p=Start-Process -FilePath $env:QA_T_NODE -ArgumentList ('"'+$env:QA_T_SELF+'" --caso espera "'+$env:QA_T_CTL+'" '+$env:QA_T_FLAG) -WindowStyle Hidden -PassThru -RedirectStandardOutput "$env:QA_T_CTL\\out.txt" -RedirectStandardError "$env:QA_T_CTL\\err.txt"
$h=$p.Handle
$e=(Get-Date).AddSeconds(45);while(-not (Test-Path "$env:QA_T_CTL\\ready")){if((Get-Date) -gt $e){throw 'sin arranque'};Start-Sleep -Milliseconds 100}
[void][Q.K]::FreeConsole();if(-not [Q.K]::AttachConsole($p.Id)){throw 'sin consola'}
[void][Q.K]::SetConsoleCtrlHandler([IntPtr]::Zero,$true);[void][Q.K]::GenerateConsoleCtrlEvent(0,0)
if(-not $p.WaitForExit(40000)){throw 'no termina'}
[IO.File]::WriteAllText("$env:QA_T_CTL\\code",[string]$p.ExitCode)`;
function ctrlC(base) {
  const ctl = join(base, 'ctrl-c'); mkdirSync(ctl);
  return new Promise((ok) => {
    const p = spawn('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', CTRL_C], { windowsHide: true, env: { ...process.env, QA_T_NODE: process.execPath, QA_T_SELF: SELF, QA_T_CTL: ctl, QA_T_FLAG: RELAUNCH ? '--relanzado' : '' } });
    let err = ''; p.stderr.on('data', (d) => { err += d; });
    const read = (f) => (existsSync(join(ctl, f)) ? readFileSync(join(ctl, f), 'utf8') : '');
    p.on('close', () => ok({ code: Number(read('code') || NaN), out: read('out.txt') + read('err.txt') + err, run: read('run'), dir: join(store.root, read('run') || 'no-arrancó') }));
  });
}

// ---------- Comprobaciones ----------
const results = [];
// `test` es una función: si lanza un error, falla esa comprobación y las demás continúan.
async function check(name, test, detail = () => '') {
  let ok; let info;
  try { ok = await test(); info = detail(); } catch (e) { ok = false; info = e.message; }
  results.push({ caso: name, ok: ok === null ? 'omitido' : ok === true, detalle: info });
  console.log(`${ok === null ? 'OMITIDO' : ok === true ? 'OK     ' : 'FALLO  '} ${name}${info ? ` (${info})` : ''}`);
}
const rejects = async (f) => { try { await f(); return false; } catch { return true; } };
const digest = (dir) => {
  const h = createHash('sha256');
  const walk = (d, rel = '') => { for (const n of readdirSync(d).sort()) { const p = join(d, n); h.update(`${rel}/${n}|`); if (lstatSync(p).isDirectory()) walk(p, `${rel}/${n}`); else h.update(readFileSync(p)); } };
  walk(dir); return h.digest('hex');
};
const personalChrome = () => ps(`(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'"|?{$_.CommandLine -and $_.CommandLine -notmatch '--type=' -and $_.CommandLine -notmatch 'qa-chrome'}|%{"$($_.ProcessId):$($_.CreationDate.ToFileTimeUtc())"}|sort) -join ','`);

// Lista cerrada de comprobaciones. Las que una fase no alcance se informan como fallidas, nunca se pierden.
const F = {
  junctions: 'Huérfano con junctions: se borra y los destinos quedan intactos',
  symlinks: 'Huérfano con enlaces simbólicos: destinos intactos',
  duro: 'Enlace duro: el archivo original se conserva',
  falsa: 'Junction con nombre de perfil e identificación falsa: no se sigue ni se borra',
  ajenas: 'Carpetas ajenas o con identificación no válida: intactas',
  pid: 'PID reutilizado por otro proceso: se reconoce como huérfano',
  vacia: 'Carpeta vacía: se retira solo si es antigua',
  rutas: 'Rutas fuera del directorio autorizado: todas rechazadas',
  tmp: '.tmp convertido en junction: no crea ni borra nada',
  qa: 'qa-chrome convertido en junction: no crea ni borra nada',
  evidencias: 'Evidencias dentro de la carpeta temporal: rechazadas',
};
const L = {
  limite: 'Rotación de cleanup.log: tamaño y número de archivos acotados',
  ultima: 'Rotación: se conserva la última línea',
  simultanea: 'Rotación con 4 procesos a la vez: sin errores ni líneas rotas',
};
const C = {
  ok: 'Prueba correcta: código 0 y perfil eliminado',
  evidencia: 'Prueba correcta: evidencia conservada',
  error: 'Error en la prueba: código 1, error visible y perfil eliminado',
  error7: 'Código de error propio (7): se conserva',
  codigo9: 'process.exitCode (9): se conserva',
  noCapturado: 'Excepción no capturada: código 1, error visible y perfil eliminado',
  relanzado: 'Chrome que se relanza (terminal de administrador): funciona y perfil eliminado',
};
const K = { ctrlC: 'Ctrl+C real: código 130 y perfil eliminado' };
const B = {
  bloqueo: 'Archivo bloqueado: código 3, aviso, registro y resultado conservado',
  bloqueo7: 'Error de la prueba + fallo de limpieza: se conservan código 7 y mensaje',
  bloqueo9: 'process.exitCode + fallo de limpieza: se conserva el 9',
  enUso: 'Perfil en uso por otro proceso: no se borra ni se detiene ese proceso',
};
const S = {
  forzado: 'Cierre forzado: queda un huérfano identificado',
  siguiente: 'La siguiente ejecución elimina los huérfanos',
  respeta: 'Y distingue y respeta la ejecución activa',
  activa: 'La ejecución activa sigue funcionando y limpia lo suyo',
};
const E = {
  perfiles: 'Al final: 0 perfiles',
  procesos: 'Al final: 0 procesos de Chrome de pruebas',
  personal: 'Chrome personal: el mismo proceso principal antes y después',
};

// Sin Chrome: repositorios simulados con enlaces, junctions y carpetas ajenas.
async function containment(base) {
  const T = join(base, 'fs'); const links = [];
  const link = (target, path, type) => { symlinkSync(target, path, type); links.push(path); };
  const mk = (...p) => { const d = join(...p); mkdirSync(d, { recursive: true }); return d; };
  const outside = (name) => { const d = mk(T, name, 'sub'); writeFileSync(join(d, 'dato.txt'), 'intocable'); writeFileSync(join(T, name, 'canario.txt'), 'intocable'); return join(T, name); };
  const mark = (dir, root, run, extra = {}) => writeFileSync(join(dir, 'owner.json'), JSON.stringify({ tool: 'nexclima-qa-chrome', run, root, pid: 4, created: '1', ...extra }));
  try {
    const repo = mk(T, 'repo'); const st = createStore(repo); mk(st.root);
    const ext = outside('externo'); const ext2 = outside('externo2'); const h1 = digest(ext);
    const orphan = mk(st.root, 'run-1-aaaaaa'); mark(orphan, st.root, 'run-1-aaaaaa'); mk(orphan, 'profile', 'a', 'b');
    link(ext, join(orphan, 'profile', 'junction'), 'junction');
    link(T, join(orphan, 'profile', 'a', 'b', 'junction-superior'), 'junction');
    linkSync(join(ext, 'canario.txt'), join(orphan, 'profile', 'enlace-duro.txt'));
    let sym = true;
    try { link(ext, join(orphan, 'profile', 'symlink-dir'), 'dir'); link(join(ext, 'canario.txt'), join(orphan, 'profile', 'symlink-archivo'), 'file'); } catch { sym = null; }
    // Junction con nombre válido e identificación falsa en el destino.
    link(ext2, join(st.root, 'run-2-bbbbbb'), 'junction'); mark(ext2, st.root, 'run-2-bbbbbb'); const h2 = digest(ext2);
    const foreign = mk(st.root, 'run-3-cccccc'); writeFileSync(join(foreign, 'ajeno.txt'), 'x');
    const fake = mk(st.root, 'run-4-dddddd'); mark(fake, st.root, 'run-4-dddddd', { tool: 'otra' });
    const moved = mk(st.root, 'run-5-eeeeee'); mark(moved, st.root, 'run-1-aaaaaa');
    const other = mk(st.root, 'Default'); writeFileSync(join(other, 'Cookies'), 'x');
    const reused = mk(st.root, 'run-6-ffffff'); mark(reused, st.root, 'run-6-ffffff', { pid: process.pid });
    const empty = mk(st.root, 'run-7-gggggg'); const old = new Date(Date.now() - 3600e3); utimesSync(empty, old, old);
    const fresh = mk(st.root, 'run-8-hhhhhh');
    const r = await st.sweep();
    await check(F.junctions, () => !existsSync(orphan) && digest(ext) === h1 && existsSync(repo), () => `errores: ${r.failed.join('; ') || 'ninguno'}`);
    await check(F.symlinks, () => sym && !existsSync(orphan) && digest(ext) === h1, () => (sym ? '' : 'Windows no permite crearlos sin privilegio'));
    await check(F.duro, () => readFileSync(join(ext, 'canario.txt'), 'utf8') === 'intocable');
    await check(F.falsa, async () => digest(ext2) === h2 && lstatSync(join(st.root, 'run-2-bbbbbb')).isSymbolicLink() && await rejects(() => st.remove(join(st.root, 'run-2-bbbbbb'))));
    await check(F.ajenas, async () => [foreign, fake, moved, other].every(existsSync) && await rejects(() => st.remove(foreign)) && await rejects(() => st.remove(other)));
    await check(F.pid, () => !existsSync(reused));
    await check(F.vacia, () => !existsSync(empty) && existsSync(fresh));
    const bad = [repo, join(repo, '.tmp'), st.root, `${st.root}\\..`, `${st.root}\\run-1-aaaaaa\\..\\..\\..`, `${st.root}\\run-3-cccccc\\profile`, 'run-3-cccccc', ext, T, REPO_ROOT, join(REPO_ROOT, 'shots'), homedir(), 'C:\\', 'E:\\', `\\\\?\\${foreign}`, '', null];
    let refused = 0; for (const b of bad) { try { st.assertRunDir(b); } catch { refused++; } }
    await check(F.rutas, () => refused === bad.length, () => `${refused}/${bad.length}`);

    // .tmp o qa-chrome sustituidos por una junction.
    for (const level of ['.tmp', 'qa-chrome']) {
      const real = mk(T, `destino-${level}`); const rp = mk(T, `repo-${level}`);
      const runs = level === '.tmp' ? mk(real, 'qa-chrome') : real;
      if (level === '.tmp') link(real, join(rp, '.tmp'), 'junction'); else { mk(rp, '.tmp'); link(real, join(rp, '.tmp', 'qa-chrome'), 'junction'); }
      const s2 = createStore(rp); const d = mk(runs, 'run-9-iiiiii'); mark(d, s2.root, 'run-9-iiiiii'); const h = digest(real);
      const swept = await s2.sweep();
      await check(level === '.tmp' ? F.tmp : F.qa, async () => await rejects(() => s2.create()) && await rejects(() => s2.remove(join(s2.root, 'run-9-iiiiii'))) && !swept.removed.length && swept.failed.length === 1 && digest(real) === h);
    }
    link(store.root, join(T, 'evidencias'), 'junction');
    await check(F.evidencias, async () => await rejects(() => evidenceDir(join(store.root, 'x'))) && await rejects(() => evidenceDir(join(T, 'evidencias', 'x'))));
  } finally { for (const l of links) try { unlinkSync(l); } catch { /* ya no está */ } }
}

async function rotation(base) {
  const d = join(base, 'log'); mkdirSync(d); const f = join(d, 'cleanup.log');
  for (let i = 0; i < 12000; i++) appendRotating(f, JSON.stringify({ i, x: 'x'.repeat(150) }));
  const files = readdirSync(d); const bytes = files.map((n) => statSync(join(d, n)).size);
  await check(L.limite, () => files.length === LOG_HISTORY + 1 && bytes.every((b) => b <= LOG_MAX_BYTES), () => `${files.length} archivos, ${Math.round(bytes.reduce((a, b) => a + b) / 1024)} KB tras escribir ~2 MB`);
  await check(L.ultima, () => JSON.parse(readFileSync(f, 'utf8').trim().split('\n').at(-1)).i === 11999);
  const runs = [1, 2, 3, 4].map((n) => { const p = spawn(process.execPath, [SELF, '--caso', 'log', d], { windowsHide: true }); let e = ''; p.stderr.on('data', (x) => { e += x; }); return new Promise((ok) => p.on('close', (c) => ok({ n, c, e }))); });
  const done = await Promise.all(runs); const logs = readdirSync(d).filter((n) => n.startsWith('c.log'));
  let broken = 0; for (const n of logs) for (const l of readFileSync(join(d, n), 'utf8').trim().split('\n')) try { JSON.parse(l); } catch { broken++; }
  await check(L.simultanea, () => done.every((x) => x.c === 0) && !broken && logs.length <= 4 && logs.every((n) => statSync(join(d, n)).size < 40000), () => `${logs.length} archivos, ${broken} líneas rotas ${done.map((x) => x.e.slice(0, 200)).join('')}`);
}

async function main() {
  const t0 = Date.now();
  const evidence = evidenceDir(join(REPO_ROOT, 'shots', 'qa-verify', new Date().toISOString().slice(0, 19).replace(/:/g, '-')));
  mkdirSync(join(REPO_ROOT, '.tmp'), { recursive: true });
  const base = mkdtempSync(join(REPO_ROOT, '.tmp', 'qa-verify-'));
  const started = []; const phases = {}; let env = {};
  const go = (name, mode = name) => { const r = start(base, name, mode); started.push(r); return r; };
  const save = () => writeFileSync(join(evidence, 'resultados.json'), JSON.stringify({
    fecha: new Date().toISOString(), segundos: Math.round((Date.now() - t0) / 1000), entorno: env, fases: phases, resultados: results,
    salidas: Object.fromEntries(started.map((r) => [r.name, { codigo: r.code ?? null, salida: r.out }])),
  }, null, 1));
  // Una fase que falla no detiene a las demás: lo que no llegó a comprobar cuenta como fallo.
  const phase = async (name, checks, run) => {
    const t = Date.now(); let error;
    try { await run(); } catch (e) { error = e; }
    for (const c of Object.values(checks)) if (!results.some((x) => x.caso === c)) await check(c, () => { throw new Error(`no alcanzada: ${error?.message || 'la fase terminó sin comprobarla'}`); });
    phases[name] = Math.round((Date.now() - t) / 1000);
    save();
  };
  const cleaned = (r) => !existsSync(r.dir());
  const code = (r) => () => `código ${r.code}`;

  let before = null;
  try {
    before = personalChrome();
    env = { node: process.version, administrador: ps("([Security.Principal.WindowsPrincipal][Security.Principal.WindowsIdentity]::GetCurrent()).IsInRole([Security.Principal.WindowsBuiltInRole]::Administrator)") === 'True', relanzado: RELAUNCH };
    console.log(`Terminal de administrador: ${env.administrador ? 'sí' : 'no'} · relanzamiento simulado: ${RELAUNCH ? 'sí' : 'no'}`);
    const prev = await store.sweep(); // Restos anteriores a esta validación.
    if (prev.removed.length || prev.failed.length) console.log(`Restos previos: ${prev.removed.length} eliminados, ${prev.failed.length} no eliminados ${prev.failed.join('; ')}`);
  } catch (e) { console.log(`AVISO: ${e.message}`); }

  // 1. Casos independientes, varios a la vez: también comprueba que las ejecuciones simultáneas no se estorban.
  await Promise.all([
    phase('archivos', F, () => containment(base)),
    phase('registro', L, () => rotation(base)),
    phase('ctrl-c', K, async () => {
      const r = await ctrlC(base);
      await check(K.ctrlC, () => r.code === 130 && !!r.run && !existsSync(r.dir), () => `código ${r.code}${r.code === 130 ? '' : ` ${r.out.slice(-300)}`}`);
    }),
    phase('casos', C, async () => {
      // Tres a la vez (más Ctrl+C): suficiente para probar la simultaneidad sin saturar el equipo.
      const [ok, error, error7] = ['ok', 'error', 'error7'].map((m) => go(m));
      const [codigo9, uncaught, relaunched] = await Promise.all([[ok, 'codigo9'], [error, 'no-capturado'], [error7, 'relanzado']].map(([prev, m]) => prev.done.then(() => go(m))));
      await Promise.all([codigo9, uncaught, relaunched].map((r) => r.done));
      await check(C.ok, () => ok.code === 0 && cleaned(ok), code(ok));
      await check(C.evidencia, () => { writeFileSync(join(evidence, 'captura.png'), readFileSync(join(ok.ctl, 'captura.png'))); return statSync(join(evidence, 'captura.png')).size > 0; });
      await check(C.error, () => error.code === 1 && error.out.includes('fallo-original') && cleaned(error), code(error));
      await check(C.error7, () => error7.code === 7 && cleaned(error7), code(error7));
      await check(C.codigo9, () => codigo9.code === 9 && cleaned(codigo9), code(codigo9));
      await check(C.noCapturado, () => uncaught.code === 1 && uncaught.out.includes('fallo-original') && cleaned(uncaught), code(uncaught));
      await check(C.relanzado, () => relaunched.code === 0 && cleaned(relaunched) && readFileSync(store.logFile, 'utf8').includes(`"event":"chrome-relanzado","run":"${relaunched.run()}"`), code(relaunched));
    }),
  ]);

  // 2. Fallos de limpieza, a la vez que arrancan los dos casos de la fase 3.
  const locked = ['bloqueo', 'bloqueo-error7', 'bloqueo-codigo9', 'en-uso'].map((m) => go(m));
  const active = go('activa', 'espera'); const killed = go('forzada', 'espera');
  await phase('bloqueos', B, async () => {
    const [b, b7, b9, use] = locked;
    const holders = await Promise.all(locked.map(holder));
    await Promise.all(locked.map((r) => r.done));
    const warned = (r) => r.out.includes('FALLO DE LIMPIEZA') && existsSync(r.dir()) && readFileSync(store.logFile, 'utf8').includes(`"run":"${r.run()}","error"`);
    await check(B.bloqueo, () => b.code === 3 && warned(b) && b.out.includes('RESULTADO-ORIGINAL'), code(b));
    await check(B.bloqueo7, () => b7.code === 7 && warned(b7) && b7.out.includes('fallo-original'), code(b7));
    await check(B.bloqueo9, () => b9.code === 9 && warned(b9), code(b9));
    await check(B.enUso, () => use.code === 3 && warned(use) && use.out.includes('perfil en uso por') && use.out.includes(`powershell.exe (PID ${holders[3]?.pid})`) && existsSync(join(use.dir(), 'profile', 'bloqueado.txt')) && holders[3]?.exitCode === null, code(use));
  });
  for (const r of locked) r.release();
  await sleep(1500);

  // 3. Una ejecución activa, otra terminada a la fuerza y una tercera que debe limpiar solo lo huérfano.
  await phase('simultáneas', S, async () => {
    await Promise.all([active, killed].map((r) => waitFor(`arranque de «${r.name}»`, () => existsSync(join(r.ctl, 'ready')) || r.code !== undefined)));
    killed.p.kill(); await killed.done;
    await check(S.forzado, () => existsSync(join(killed.dir(), 'owner.json')));
    const next = go('siguiente', 'ok'); await next.done;
    await check(S.siguiente, () => next.code === 0 && [killed, ...locked].every(cleaned), code(next));
    await check(S.respeta, () => existsSync(active.dir()) && /activas 1/.test(next.out));
    active.release(); await active.done;
    await check(S.activa, () => active.code === 0 && cleaned(active), code(active));
  });

  // 4. Nada puede quedar en marcha: se libera y espera a los casos pendientes antes de mirar el estado final.
  await phase('final', E, async () => {
    for (const r of started) try { r.release(); } catch { /* sin carpeta */ }
    await Promise.all(started.map(async (r) => { await Promise.race([r.done, sleep(30000)]); if (r.code === undefined) { r.p.kill(); await r.done; } }));
    const left = await store.inspect();
    await check(E.perfiles, () => left.length === 0, () => left.map((x) => x.state).join(','));
    await check(E.procesos, () => ps(`@(Get-CimInstance Win32_Process -Filter "Name='chrome.exe'"|?{$_.CommandLine -match 'qa-chrome'}).Count`) === '0');
    await check(E.personal, () => (before === null ? false : before ? before === personalChrome() : null), () => (before ? '' : before === null ? 'no se pudo leer al empezar' : 'no estaba abierto'));
    if (left.length) { const r = await store.sweep(); console.log(`Restos tras un fallo: ${r.removed.length} eliminados, ${r.failed.length} no eliminados ${r.failed.join('; ')}`); }
  });
  try { rmSync(base, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }); } catch (e) { console.log(`AVISO: no se pudo borrar ${base}: ${e.message}`); process.exitCode = 1; }
  save();
  const n = (v) => results.filter((x) => x.ok === v).length;
  console.log(`\n${results.length} comprobaciones: ${n(true)} correctas, ${n(false)} fallidas, ${n('omitido')} omitidas · ${Math.round((Date.now() - t0) / 1000)} s · ${evidence.slice(REPO_ROOT.length + 1)}`);
  if (n(false)) process.exitCode = 1;
}

const at = process.argv.indexOf('--caso');
if (process.argv[2] === '--relanzador') relauncher(process.argv.slice(3));
else if (at > 0) await child(process.argv[at + 1], process.argv[at + 2]);
else await main();
