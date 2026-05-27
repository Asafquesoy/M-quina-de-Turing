/* ══════════════════════════════════════════════
   RENDER TAPE
   Depends on: tape, headPos, lastWrite, blankSym, VISIBLE (machine.js)
══════════════════════════════════════════════ */
function renderTape() {
  const row  = document.getElementById('tape-row');
  const half = Math.floor(VISIBLE / 2);
  const from = headPos - half;

  row.innerHTML = '';
  for (let i = from; i < from + VISIBLE; i++) {
    const sym  = (i >= 0 && i < tape.length) ? tape[i] : blankSym;
    const dist = Math.abs(i - headPos);
    const cell = document.createElement('div');
    cell.className = 'cell';
    cell.style.opacity = Math.max(.12, 1 - dist * .14);

    if (i === headPos) {
      cell.classList.add('head');
    } else if (sym === blankSym) {
      cell.classList.add('blank');
    }

    if (i === lastWrite && i !== headPos) {
      cell.classList.add('flash');
    }

    const idx = document.createElement('span');
    idx.className = 'cell-idx';
    idx.textContent = i;

    cell.textContent = sym;
    cell.appendChild(idx);
    row.appendChild(cell);
  }

  renderTapeText();
}

function renderTapeText() {
  const box  = document.getElementById('tape-text');
  const show = 30;
  const from = Math.max(0, headPos - show);
  const to   = Math.min(tape.length - 1, headPos + show);

  box.innerHTML = '';

  for (let i = from; i <= to; i++) {
    const sym = tape[i] || blankSym;
    if (i === headPos) {
      const sp = document.createElement('span');
      sp.className = 'ht';
      sp.textContent = `[${sym}]`;
      box.appendChild(sp);
    } else {
      box.appendChild(document.createTextNode(` ${sym} `));
    }
  }
}

/* ══════════════════════════════════════════════
   STATUS BAR
   Depends on: curState, tape, headPos, blankSym, halted, accepted, running, stepCount
══════════════════════════════════════════════ */
function updateStatus() {
  const stateEl  = document.getElementById('s-state');
  const statusEl = document.getElementById('s-status');

  stateEl.textContent = curState || '—';
  document.getElementById('s-sym').textContent   = tape[headPos] || blankSym;
  document.getElementById('s-steps').textContent = stepCount;

  stateEl.className = 'stat-value ' + (halted ? (accepted ? 's-ok' : 's-fail') : 's-run');

  if (halted && accepted)  { statusEl.textContent = '✓ Aceptada';  statusEl.className = 'stat-value s-ok'; }
  else if (halted)         { statusEl.textContent = '✗ Rechazada'; statusEl.className = 'stat-value s-fail'; }
  else if (running)        { statusEl.textContent = '⟳ Corriendo'; statusEl.className = 'stat-value s-run'; }
  else                     { statusEl.textContent = 'En pausa';    statusEl.className = 'stat-value s-idle'; }
}

/* ══════════════════════════════════════════════
   TRANSITION TABLE
   Depends on: transitions (machine.js)
══════════════════════════════════════════════ */
function renderTransTable() {
  const tbody = document.getElementById('trans-body');
  tbody.innerHTML = '';

  const entries = Object.entries(transitions);
  if (!entries.length) {
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:18px">Sin transiciones</td></tr>';
    return;
  }

  for (const [key, t] of entries) {
    const [st, sym] = key.split(',');
    const tr = document.createElement('tr');
    tr.id = 'tr_' + key.replace(/[^a-zA-Z0-9]/g, '_');
    const dirCls = t.dir === 'R' ? 'dir-r' : t.dir === 'L' ? 'dir-l' : 'dir-s';
    tr.innerHTML = `<td>${st}</td><td>"${sym}"</td><td>${t.next}</td><td>"${t.write}"</td><td class="${dirCls}">${t.dir}</td>`;
    tbody.appendChild(tr);
  }
}

function highlightRow(key) {
  document.querySelectorAll('#trans-body tr').forEach(r => r.classList.remove('active'));
  const id  = 'tr_' + key.replace(/[^a-zA-Z0-9]/g, '_');
  const row = document.getElementById(id);
  if (row) { row.classList.add('active'); row.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
}

/* ══════════════════════════════════════════════
   LOG
══════════════════════════════════════════════ */
function addLog(msg, cls) {
  const box = document.getElementById('log-box');
  const el  = document.createElement('div');
  el.className = 'log-entry ' + (cls || '');
  el.textContent = msg;
  box.appendChild(el);
  box.scrollTop = box.scrollHeight;
}

function logClear() {
  document.getElementById('log-box').innerHTML = '';
}

/* ══════════════════════════════════════════════
   RESULT OVERLAY + CONFETTI
   Depends on: stepCount, accepted (machine.js)
══════════════════════════════════════════════ */
function showResult(ok) {
  document.getElementById('res-icon').textContent  = ok ? '🎉' : '❌';
  document.getElementById('res-title').textContent = ok ? 'ACEPTADA' : 'RECHAZADA';
  document.getElementById('res-title').className   = 'result-title ' + (ok ? 'ok' : 'fail');
  document.getElementById('res-sub').textContent   = `La cadena fue ${ok ? 'aceptada' : 'rechazada'} en ${stepCount} paso${stepCount!==1?'s':''}`;
  document.getElementById('result-box').className  = 'result-box ' + (ok ? 'ok' : 'fail');
  document.getElementById('overlay').classList.add('show');

  if (ok) spawnConfetti();
}

function closeOverlay() {
  document.getElementById('overlay').classList.remove('show');
  document.getElementById('confetti').innerHTML = '';
}

function spawnConfetti() {
  const box    = document.getElementById('confetti');
  box.innerHTML = '';
  const colors = ['#00ff88','#00d4ff','#4f8ef7','#ffd32a','#ff4757','#a55eea','#ff9f43'];
  for (let i = 0; i < 80; i++) {
    const el = document.createElement('div');
    el.className = 'confetti-piece';
    el.style.cssText = `
      left:${Math.random()*100}vw;
      background:${colors[i % colors.length]};
      border-radius:${Math.random()>.5?'50%':'2px'};
      width:${6+Math.random()*8}px;
      height:${6+Math.random()*8}px;
      animation-duration:${1.5+Math.random()*2.5}s;
      animation-delay:${Math.random()*.8}s;
    `;
    box.appendChild(el);
  }
  setTimeout(() => { box.innerHTML = ''; }, 5000);
}
