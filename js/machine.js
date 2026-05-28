/* ══════════════════════════════════════════════
   CORE STATE
══════════════════════════════════════════════ */
let tape        = ['_'];
let headPos     = 0;
let curState    = '';
let halted      = false;
let accepted    = false;
let stepCount   = 0;
let transitions = {};     // "state,sym" → {next, write, dir}
let acceptSet   = new Set();
let rejectSet   = new Set();
let initState   = '';
let blankSym    = '_';
let initTapeStr = '';
let lastWrite   = -1;

let running          = false;
let runTimer         = null;
let stepDelay        = 500;
let acceptByFinalState = false;

const MAX_STEPS = 15000;
const VISIBLE   = 15;   // cells shown in viewport

/* ══════════════════════════════════════════════
   PARSE
══════════════════════════════════════════════ */
function parseTransitions(text) {
  const out = {};
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(\S+)\s+(\S+)\s*->\s*(\S+)\s+(\S+)\s+([LRSlrs])$/);
    if (m) {
      const key = m[1] + ',' + m[2];
      out[key] = { next: m[3], write: m[4], dir: m[5].toUpperCase() };
    }
  }
  return out;
}

/* ══════════════════════════════════════════════
   LOAD / RESET
══════════════════════════════════════════════ */
function loadMachine() {
  transitions = readTransFromTable();
  initState   = document.getElementById('f-init').value.trim() || 'q0';
  blankSym    = document.getElementById('f-blank').value.trim() || '_';
  acceptSet   = new Set(document.getElementById('f-accept').value.split(',').map(s=>s.trim()).filter(Boolean));
  rejectSet        = new Set(document.getElementById('f-reject').value.split(',').map(s=>s.trim()).filter(Boolean));
  acceptByFinalState = document.getElementById('f-accept-mode').checked;
  initTapeStr = document.getElementById('f-tape').value;

  stopRun();
  resetMachine();
  renderTransTable();
  logClear();
  addLog(`Máquina cargada · ${Object.keys(transitions).length} transiciones · Estado inicial: ${initState}`, 'info');
}

function resetMachine() {
  stopRun();
  tape      = initTapeStr ? initTapeStr.split('') : [blankSym];
  headPos   = 0;
  curState  = initState || 'q0';
  halted    = false;
  accepted  = false;
  stepCount = 0;
  lastWrite = -1;
  closeOverlay();
  updateStatus();
  renderTape();
  document.getElementById('btn-run').textContent = 'Ejecutar';
  document.getElementById('btn-run').className   = 'btn btn-primary';
}

/* ══════════════════════════════════════════════
   STEP
══════════════════════════════════════════════ */
function doStep() {
  if (!initState) { loadMachine(); return; }
  step();
}

function step() {
  if (halted) return false;

  if (stepCount >= MAX_STEPS) {
    halted = true;
    addLog(`Límite de ${MAX_STEPS} pasos alcanzado. La máquina puede no terminar.`, 'info');
    stopRun();
    updateStatus();
    return false;
  }

  // Expand tape
  while (headPos >= tape.length) tape.push(blankSym);
  while (headPos < 0)            { tape.unshift(blankSym); headPos = 0; if (lastWrite >= 0) lastWrite++; }

  const sym = tape[headPos] || blankSym;
  const key = curState + ',' + sym;
  const t   = transitions[key];

  highlightRow(key);

  if (!t) {
    halted   = true;
    accepted = acceptByFinalState && acceptSet.has(curState);
    if (accepted) {
      addLog(`Cadena terminada en estado "${curState}" — aceptada`, 'ok');
    } else {
      addLog(`Sin transición para (${curState}, "${sym}") — rechazada`, 'fail');
    }
    showResult(accepted);
    stopRun();
    updateStatus();
    return false;
  }

  addLog(`Paso ${stepCount+1}: (${curState}, "${sym}") → (${t.next}, "${t.write}", ${t.dir})`, 't');

  // Write
  tape[headPos] = t.write;
  lastWrite     = headPos;

  // Move head
  if      (t.dir === 'R') headPos++;
  else if (t.dir === 'L') headPos--;

  // Expand again after move
  while (headPos >= tape.length) tape.push(blankSym);
  while (headPos < 0)            { tape.unshift(blankSym); headPos = 0; if (lastWrite >= 0) lastWrite++; }

  curState  = t.next;
  stepCount++;

  if (!acceptByFinalState) {
    if (acceptSet.has(curState))      { halted = true; accepted = true; }
    else if (rejectSet.has(curState)) { halted = true; accepted = false; }
  }

  updateStatus();
  renderTape();

  if (halted) {
    addLog(accepted ? 'Cadena aceptada' : 'Cadena rechazada', accepted ? 'ok' : 'fail');
    setTimeout(() => showResult(accepted), 350);
    stopRun();
  }

  return true;
}

/* ══════════════════════════════════════════════
   RUN / PAUSE
══════════════════════════════════════════════ */
function toggleRun() {
  if (!initState) { loadMachine(); return; }
  if (halted) { resetMachine(); return; }
  running ? stopRun() : startRun();
}

function startRun() {
  running = true;
  document.getElementById('btn-run').textContent = 'Pausar';
  document.getElementById('btn-run').className   = 'btn btn-neutral';
  runTimer = setInterval(() => { if (!step() || halted) stopRun(); }, stepDelay);
}

function stopRun() {
  running = false;
  if (runTimer) { clearInterval(runTimer); runTimer = null; }
  if (!halted) {
    document.getElementById('btn-run').textContent = 'Ejecutar';
    document.getElementById('btn-run').className   = 'btn btn-primary';
  } else {
    document.getElementById('btn-run').textContent = 'Ejecutar de nuevo';
    document.getElementById('btn-run').className   = 'btn btn-neutral';
  }
}

function updateSpeed() {
  const v = parseInt(document.getElementById('speed').value);
  stepDelay = Math.round(1400 / v);
  document.getElementById('speed-label').textContent = stepDelay + 'ms';
  if (running) { stopRun(); startRun(); }
}

/* ══════════════════════════════════════════════
   IMPORT / EXPORT
══════════════════════════════════════════════ */
/* ══════════════════════════════════════════════
   BATCH EVALUATION
══════════════════════════════════════════════ */
function runSilent(tapeStr) {
  let t     = tapeStr.length ? tapeStr.split('') : [blankSym];
  let pos   = 0;
  let state = initState;
  let steps = 0;
  let ok    = false;
  const trace = [];

  while (steps < MAX_STEPS) {
    while (pos >= t.length) t.push(blankSym);
    while (pos < 0)        { t.unshift(blankSym); pos = 0; }

    const sym = t[pos] || blankSym;
    const tr  = transitions[state + ',' + sym];

    if (!tr) {
      ok = acceptByFinalState && acceptSet.has(state);
      trace.push({ step: steps + 1, state, sym, next: null, write: null, dir: null, halt: true, accepted: ok });
      break;
    }

    trace.push({ step: steps + 1, state, sym, next: tr.next, write: tr.write, dir: tr.dir });

    t[pos] = tr.write;
    if      (tr.dir === 'R') pos++;
    else if (tr.dir === 'L') pos--;

    while (pos >= t.length) t.push(blankSym);
    while (pos < 0)        { t.unshift(blankSym); pos = 0; }

    state = tr.next;
    steps++;

    if (!acceptByFinalState) {
      if (acceptSet.has(state)) { ok = true;  break; }
      if (rejectSet.has(state)) { ok = false; break; }
    }
  }

  return { accepted: ok, steps, limitReached: steps >= MAX_STEPS, trace };
}

function runBatch() {
  if (!initState) loadMachine();
  const lines   = document.getElementById('batch-input').value
    .split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (!lines.length) return;
  const results = lines.map(w => ({ w, ...runSilent(w) }));
  renderBatchResults(results);
}

function clearConfig() {
  document.getElementById('f-tape').value   = '';
  document.getElementById('f-init').value   = '';
  document.getElementById('f-blank').value  = '_';
  document.getElementById('f-accept').value = '';
  document.getElementById('f-reject').value      = '';
  document.getElementById('f-accept-mode').checked = false;
  setTransFromText('');

  transitions        = {};
  initState          = '';
  blankSym           = '_';
  initTapeStr        = '';
  acceptSet          = new Set();
  rejectSet          = new Set();
  acceptByFinalState = false;

  stopRun();
  tape      = [blankSym];
  headPos   = 0;
  curState  = '';
  halted    = false;
  accepted  = false;
  stepCount = 0;
  lastWrite = -1;

  closeOverlay();
  updateStatus();
  renderTape();
  renderTransTable();
  logClear();
  addLog('Configuración limpiada.', 'info');
  document.getElementById('btn-run').textContent = 'Ejecutar';
  document.getElementById('btn-run').className   = 'btn btn-primary';
}

function exportConfig() {
  const config = {
    tape:   document.getElementById('f-tape').value,
    init:   document.getElementById('f-init').value,
    blank:  document.getElementById('f-blank').value,
    accept: document.getElementById('f-accept').value,
    reject: document.getElementById('f-reject').value,
    trans:      getTransText(),
    acceptMode: document.getElementById('f-accept-mode').checked
  };
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'turing-machine.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importConfig() {
  document.getElementById('import-file').click();
}

function handleImport(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const config = JSON.parse(e.target.result);
      if (config.tape   !== undefined) document.getElementById('f-tape').value   = config.tape;
      if (config.init   !== undefined) document.getElementById('f-init').value   = config.init;
      if (config.blank  !== undefined) document.getElementById('f-blank').value  = config.blank;
      if (config.accept !== undefined) document.getElementById('f-accept').value = config.accept;
      if (config.reject !== undefined) document.getElementById('f-reject').value = config.reject;
      if (config.trans      !== undefined) setTransFromText(config.trans);
      if (config.acceptMode !== undefined) document.getElementById('f-accept-mode').checked = config.acceptMode;
      loadMachine();
    } catch {
      alert('Archivo inválido. Se esperaba un JSON de configuración.');
    }
  };
  reader.readAsText(file);
  input.value = '';
}
