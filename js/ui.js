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

  if (halted && accepted)  { statusEl.textContent = 'Aceptada';  statusEl.className = 'stat-value s-ok'; }
  else if (halted)         { statusEl.textContent = 'Rechazada'; statusEl.className = 'stat-value s-fail'; }
  else if (running)        { statusEl.textContent = 'Corriendo'; statusEl.className = 'stat-value s-run'; }
  else                     { statusEl.textContent = 'En pausa';  statusEl.className = 'stat-value s-idle'; }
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
    tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;color:var(--muted);padding:16px">Sin transiciones</td></tr>';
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
  if (!row) return;
  row.classList.add('active');
  const container = row.closest('.trans-scroll');
  if (container) {
    const rowTop    = row.offsetTop - container.offsetTop;
    const rowBottom = rowTop + row.offsetHeight;
    if (rowTop < container.scrollTop) {
      container.scrollTop = rowTop;
    } else if (rowBottom > container.scrollTop + container.clientHeight) {
      container.scrollTop = rowBottom - container.clientHeight;
    }
  }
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
   RESULT STRIP (inline, no modal)
   Depends on: stepCount, accepted (machine.js)
══════════════════════════════════════════════ */
function showResult(ok) {
  const strip = document.getElementById('result-strip');
  document.getElementById('res-label').textContent = ok ? 'Aceptada' : 'Rechazada';
  document.getElementById('res-detail').textContent =
    `La cadena fue ${ok ? 'aceptada' : 'rechazada'} en ${stepCount} paso${stepCount !== 1 ? 's' : ''}`;
  strip.className = 'result-strip show ' + (ok ? 'ok' : 'fail');
}

function closeOverlay() {
  document.getElementById('result-strip').classList.remove('show');
}

/* ══════════════════════════════════════════════
   BATCH RESULTS
══════════════════════════════════════════════ */
function renderBatchResults(results) {
  const el          = document.getElementById('batch-results');
  const TRACE_LIMIT = 300;
  el.innerHTML = '';

  for (const r of results) {
    const cls = r.limitReached ? 'warn' : (r.accepted ? 'ok' : 'fail');
    const tag = r.limitReached ? 'Límite alcanzado' : (r.accepted ? 'Aceptada' : 'Rechazada');

    const wrap = document.createElement('div');
    wrap.className = 'batch-result ' + cls;

    // Summary row
    const row = document.createElement('div');
    row.className = 'batch-result-row';
    row.innerHTML =
      `<span class="batch-sym">${r.w || '(vacía)'}</span>` +
      `<span class="batch-tag">${tag}</span>` +
      `<span class="batch-steps">${r.steps} paso${r.steps !== 1 ? 's' : ''}</span>`;
    wrap.appendChild(row);

    // Expandable trace
    if (r.trace && r.trace.length) {
      const details = document.createElement('details');
      details.className = 'batch-trace';

      const summary = document.createElement('summary');
      summary.textContent = `Ver procedimiento (${r.steps} paso${r.steps !== 1 ? 's' : ''})`;
      details.appendChild(summary);

      const body = document.createElement('div');
      body.className = 'batch-trace-body';

      const table = document.createElement('table');
      table.className = 'batch-trace-table';
      table.innerHTML =
        `<thead><tr>` +
        `<th>#</th><th>Estado</th><th>Lee</th><th>Escribe</th><th>Dir</th><th>Nuevo estado</th>` +
        `</tr></thead>`;

      const tbody = document.createElement('tbody');
      const shown = r.trace.slice(0, TRACE_LIMIT);

      for (const s of shown) {
        const tr = document.createElement('tr');
        if (s.halt) {
          const hcls = s.accepted ? 'trace-ok' : 'trace-fail';
          tr.className = hcls;
          tr.innerHTML =
            `<td>${s.step}</td><td>${s.state}</td><td>"${s.sym}"</td>` +
            `<td colspan="3" class="trace-halt-msg">${s.accepted ? '✓ Aceptada — estado final' : '✗ Sin transición — rechazada'}</td>`;
        } else {
          const dirCls = s.dir === 'R' ? 'dir-r' : s.dir === 'L' ? 'dir-l' : 'dir-s';
          tr.innerHTML =
            `<td>${s.step}</td><td>${s.state}</td><td>"${s.sym}"</td>` +
            `<td>"${s.write}"</td><td class="${dirCls}">${s.dir}</td><td>${s.next}</td>`;
        }
        tbody.appendChild(tr);
      }

      if (r.trace.length > TRACE_LIMIT) {
        const more = document.createElement('tr');
        more.innerHTML = `<td colspan="6" class="batch-trace-limit">… y ${r.trace.length - TRACE_LIMIT} pasos más</td>`;
        tbody.appendChild(more);
      }

      table.appendChild(tbody);
      body.appendChild(table);
      details.appendChild(body);
      wrap.appendChild(details);
    }

    el.appendChild(wrap);
  }
}

/* ══════════════════════════════════════════════
   TRANSITION INPUT TABLE
══════════════════════════════════════════════ */
function updateDirColor(inp) {
  inp.classList.remove('dir-r', 'dir-l', 'dir-s');
  if      (inp.value === 'R') inp.classList.add('dir-r');
  else if (inp.value === 'L') inp.classList.add('dir-l');
  else if (inp.value === 'S') inp.classList.add('dir-s');
}

function addTransRow(state = '', read = '', next = '', write = '', dir = '') {
  const tbody = document.getElementById('trans-input-body');
  const tr    = document.createElement('tr');

  const cols = [
    { cls: 'tc-state', val: state, ph: 'q0', ml: 0 },
    { cls: 'tc-read',  val: read,  ph: '0',  ml: 1 },
    null,
    { cls: 'tc-next',  val: next,  ph: 'q1', ml: 0 },
    { cls: 'tc-write', val: write, ph: '1',  ml: 1 },
    { cls: 'tc-dir',   val: dir,   ph: 'R',  ml: 1 },
  ];

  for (const col of cols) {
    const td = document.createElement('td');
    if (!col) {
      td.className  = 'tc-arrow';
      td.textContent = '→';
    } else {
      const inp = document.createElement('input');
      inp.className    = col.cls;
      inp.value        = col.val;
      inp.placeholder  = col.ph;
      inp.autocomplete = 'off';
      inp.spellcheck   = false;
      if (col.ml) inp.maxLength = col.ml;
      td.appendChild(inp);
    }
    tr.appendChild(td);
  }

  const tdDel  = document.createElement('td');
  const delBtn = document.createElement('button');
  delBtn.className   = 'del-btn';
  delBtn.title       = 'Eliminar fila';
  delBtn.textContent = '×';
  delBtn.type        = 'button';
  delBtn.addEventListener('click', () => deleteTransRow(delBtn));
  tdDel.appendChild(delBtn);
  tr.appendChild(tdDel);

  tbody.appendChild(tr);

  const dirInp = tr.querySelector('.tc-dir');
  dirInp.addEventListener('input', () => {
    dirInp.value = dirInp.value.toUpperCase();
    updateDirColor(dirInp);
  });
  updateDirColor(dirInp);

  return tr;
}

function deleteTransRow(btn) {
  const tbody = document.getElementById('trans-input-body');
  btn.closest('tr').remove();
  if (!tbody.children.length) addTransRow();
}

function setTransFromText(text) {
  const tbody = document.getElementById('trans-input-body');
  tbody.innerHTML = '';
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const m = line.match(/^(\S+)\s+(\S+)\s*->\s*(\S+)\s+(\S+)\s+([LRSlrs])$/);
    if (m) addTransRow(m[1], m[2], m[3], m[4], m[5].toUpperCase());
  }
  if (!tbody.children.length) addTransRow();
}

function getTransText() {
  const lines = [];
  for (const row of document.querySelectorAll('#trans-input-body tr')) {
    const ins   = row.querySelectorAll('input');
    const state = ins[0].value.trim();
    const read  = ins[1].value.trim();
    const next  = ins[2].value.trim();
    const write = ins[3].value.trim();
    const dir   = ins[4].value.trim().toUpperCase();
    if (state && read && next && write && /^[LRS]$/.test(dir))
      lines.push(`${state} ${read} -> ${next} ${write} ${dir}`);
  }
  return lines.join('\n');
}

function readTransFromTable() {
  const out = {};
  for (const row of document.querySelectorAll('#trans-input-body tr')) {
    const ins   = row.querySelectorAll('input');
    const state = ins[0].value.trim();
    const read  = ins[1].value.trim();
    const next  = ins[2].value.trim();
    const write = ins[3].value.trim();
    const dir   = ins[4].value.trim().toUpperCase();
    if (state && read && next && write && /^[LRS]$/.test(dir))
      out[state + ',' + read] = { next, write, dir };
  }
  return out;
}

/* ══════════════════════════════════════════════
   QUICK SETUP (grid-style editor)
══════════════════════════════════════════════ */
function generateGrid(values = {}) {
  const states  = document.getElementById('qs-states').value.split(',').map(s => s.trim()).filter(Boolean);
  const symbols = document.getElementById('qs-symbols').value.split(',').map(s => s.trim()).filter(Boolean);

  if (!states.length || !symbols.length) {
    alert('Escribe al menos un estado y un símbolo antes de generar la cuadrícula.');
    return;
  }

  const table = document.getElementById('qs-grid');
  table.innerHTML = '';

  // Header
  const thead  = document.createElement('thead');
  const hrow   = document.createElement('tr');
  const corner = document.createElement('th');
  corner.className   = 'qs-corner';
  corner.textContent = 'Q \\ σ';
  hrow.appendChild(corner);
  for (const sym of symbols) {
    const th = document.createElement('th');
    th.textContent = sym;
    hrow.appendChild(th);
  }
  thead.appendChild(hrow);
  table.appendChild(thead);

  // Rows
  const tbody = document.createElement('tbody');
  for (const state of states) {
    const tr  = document.createElement('tr');
    const tdL = document.createElement('td');
    tdL.className   = 'qs-state-label';
    tdL.textContent = state;
    tr.appendChild(tdL);

    for (const sym of symbols) {
      const td  = document.createElement('td');
      const inp = document.createElement('input');
      inp.type          = 'text';
      inp.placeholder   = 'q? ? R';
      inp.autocomplete  = 'off';
      inp.spellcheck    = false;
      inp.dataset.state = state;
      inp.dataset.sym   = sym;
      inp.addEventListener('input', () => validateCell(inp));

      const saved = values[`${state},${sym}`];
      if (saved) { inp.value = saved; validateCell(inp); }

      td.appendChild(inp);
      tr.appendChild(td);
    }
    tbody.appendChild(tr);
  }
  table.appendChild(tbody);

  document.getElementById('qs-grid-section').style.display = '';
  document.getElementById('qs-run-section').style.display  = '';
  document.getElementById('qs-grid-section').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function exportQuickSetup() {
  const config = {
    states:  document.getElementById('qs-states').value,
    symbols: document.getElementById('qs-symbols').value,
    init:    document.getElementById('qs-init').value,
    final:   document.getElementById('qs-final').value,
    blank:   document.getElementById('qs-blank').value,
    words:   document.getElementById('qs-words').value,
    grid:    {}
  };
  for (const inp of document.querySelectorAll('#qs-grid tbody input')) {
    if (inp.value.trim()) config.grid[`${inp.dataset.state},${inp.dataset.sym}`] = inp.value.trim();
  }
  const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement('a');
  a.href     = url;
  a.download = 'mt-rapida.json';
  a.click();
  URL.revokeObjectURL(url);
}

function importQuickSetup() {
  document.getElementById('qs-import-file').click();
}

function handleQuickImport(input) {
  const file = input.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = e => {
    try {
      const c = JSON.parse(e.target.result);
      if (c.states  != null) document.getElementById('qs-states').value  = c.states;
      if (c.symbols != null) document.getElementById('qs-symbols').value = c.symbols;
      if (c.init    != null) document.getElementById('qs-init').value    = c.init;
      if (c.final   != null) document.getElementById('qs-final').value   = c.final;
      if (c.blank   != null) document.getElementById('qs-blank').value   = c.blank;
      if (c.words   != null) document.getElementById('qs-words').value   = c.words;
      generateGrid(c.grid || {});
    } catch {
      alert('Archivo inválido. Se esperaba un JSON exportado desde esta sección.');
    }
  };
  reader.readAsText(file);
  input.value = '';
}

function validateCell(inp) {
  const parts = inp.value.trim().split(/\s+/);
  inp.classList.remove('qs-cell-ok', 'qs-cell-err');
  if (!inp.value.trim()) return;
  if (parts.length === 3 && /^[LRSlrs]$/.test(parts[2])) {
    inp.classList.add('qs-cell-ok');
  } else {
    inp.classList.add('qs-cell-err');
  }
}

function quickLoadAndEval() {
  const lines = [];
  let error   = false;

  for (const inp of document.querySelectorAll('#qs-grid tbody input')) {
    const val   = inp.value.trim();
    const state = inp.dataset.state;
    const sym   = inp.dataset.sym;
    if (!val) continue;

    const parts = val.split(/\s+/);
    if (parts.length !== 3 || !/^[LRSlrs]$/.test(parts[2])) {
      inp.classList.add('qs-cell-err');
      inp.focus();
      error = true;
      break;
    }
    const [next, write, dir] = parts;
    lines.push(`${state} ${sym} -> ${next} ${write} ${dir.toUpperCase()}`);
  }

  if (error) {
    alert('Celda con error marcada en rojo.\nFormato correcto: nuevo_estado símbolo_escrito dirección\nEjemplo: q1 a R');
    return;
  }
  if (!lines.length) {
    alert('La cuadrícula está vacía. Completa al menos una transición.');
    return;
  }

  const init  = document.getElementById('qs-init').value.trim()  || 'q0';
  const final = document.getElementById('qs-final').value.trim() || '';
  const blank = document.getElementById('qs-blank').value.trim() || '_';
  const words = document.getElementById('qs-words').value.trim();

  // Populate main form
  document.getElementById('f-init').value   = init;
  document.getElementById('f-accept').value = final;
  document.getElementById('f-reject').value = '';
  document.getElementById('f-blank').value  = blank;
  document.getElementById('f-accept-mode').checked = true;
  document.getElementById('f-tape').value   = words.split('\n')[0]?.trim() || '';

  setTransFromText(lines.join('\n'));
  loadMachine();

  // Run batch if words given
  if (words) {
    document.getElementById('batch-input').value = words;
    runBatch();
    document.querySelector('.batch-card').scrollIntoView({ behavior: 'smooth' });
  }
}

/* Navegación con flechas dentro de la cuadrícula rápida */
document.addEventListener('keydown', function (e) {
  const inp = e.target;
  if (!inp.matches || !inp.matches('#qs-grid input')) return;

  const rows    = Array.from(document.querySelectorAll('#qs-grid tbody tr'));
  const row     = inp.closest('tr');
  const rowIdx  = rows.indexOf(row);
  const rowInps = Array.from(row.querySelectorAll('input'));
  const colIdx  = rowInps.indexOf(inp);

  function focusGrid(ri, ci) {
    const r = rows[ri];
    if (!r) return;
    const ins = r.querySelectorAll('input');
    const t   = ins[Math.min(ci, ins.length - 1)];
    if (t) t.focus();
  }

  if (e.key === 'ArrowUp') {
    e.preventDefault();
    focusGrid(rowIdx - 1, colIdx);

  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    focusGrid(rowIdx + 1, colIdx);

  } else if (e.key === 'ArrowLeft') {
    if (inp.selectionStart === 0 && inp.selectionEnd === 0) {
      e.preventDefault();
      if (colIdx > 0) rowInps[colIdx - 1].focus();
      else if (rowIdx > 0) {
        const prev = rows[rowIdx - 1].querySelectorAll('input');
        prev[prev.length - 1].focus();
      }
    }

  } else if (e.key === 'ArrowRight') {
    if (inp.selectionStart === inp.value.length && inp.selectionEnd === inp.value.length) {
      e.preventDefault();
      if (colIdx < rowInps.length - 1) rowInps[colIdx + 1].focus();
      else if (rowIdx < rows.length - 1)
        rows[rowIdx + 1].querySelectorAll('input')[0].focus();
    }

  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (colIdx < rowInps.length - 1) rowInps[colIdx + 1].focus();
    else if (rowIdx < rows.length - 1) rows[rowIdx + 1].querySelectorAll('input')[0].focus();

  } else if (e.key === 'Tab') {
    e.preventDefault();
    if (!e.shiftKey) {
      if (colIdx < rowInps.length - 1) rowInps[colIdx + 1].focus();
      else if (rowIdx < rows.length - 1) rows[rowIdx + 1].querySelectorAll('input')[0].focus();
    } else {
      if (colIdx > 0) rowInps[colIdx - 1].focus();
      else if (rowIdx > 0) {
        const prev = rows[rowIdx - 1].querySelectorAll('input');
        prev[prev.length - 1].focus();
      }
    }
  }
});

/* Navegación con flechas dentro de la tabla de transiciones */
document.addEventListener('keydown', function (e) {
  const inp = e.target;
  if (!inp.matches || !inp.matches('#trans-input-body input')) return;

  const tbody   = document.getElementById('trans-input-body');
  const row     = inp.closest('tr');
  const allRows = Array.from(tbody.querySelectorAll('tr'));
  const rowIdx  = allRows.indexOf(row);
  const rowInps = Array.from(row.querySelectorAll('input'));
  const colIdx  = rowInps.indexOf(inp);

  function focusAt(ri, ci) {
    const r = allRows[ri];
    if (!r) return;
    const ins = r.querySelectorAll('input');
    const t   = ins[Math.min(ci, ins.length - 1)];
    if (t) t.focus();
  }

  if (e.key === 'ArrowUp') {
    e.preventDefault();
    focusAt(rowIdx - 1, colIdx);

  } else if (e.key === 'ArrowDown') {
    e.preventDefault();
    if (rowIdx < allRows.length - 1) focusAt(rowIdx + 1, colIdx);
    else addTransRow().querySelector('input').focus();

  } else if (e.key === 'ArrowLeft') {
    if (inp.selectionStart === 0 && inp.selectionEnd === 0) {
      e.preventDefault();
      if (colIdx > 0) rowInps[colIdx - 1].focus();
      else if (rowIdx > 0) {
        const prev = allRows[rowIdx - 1].querySelectorAll('input');
        prev[prev.length - 1].focus();
      }
    }

  } else if (e.key === 'ArrowRight') {
    if (inp.selectionStart === inp.value.length && inp.selectionEnd === inp.value.length) {
      e.preventDefault();
      if (colIdx < rowInps.length - 1) rowInps[colIdx + 1].focus();
      else if (rowIdx < allRows.length - 1)
        allRows[rowIdx + 1].querySelectorAll('input')[0].focus();
    }

  } else if (e.key === 'Enter') {
    e.preventDefault();
    if (rowIdx < allRows.length - 1) focusAt(rowIdx + 1, 0);
    else addTransRow().querySelector('input').focus();

  } else if (e.key === 'Tab') {
    e.preventDefault();
    if (!e.shiftKey) {
      if (colIdx < rowInps.length - 1) rowInps[colIdx + 1].focus();
      else if (rowIdx < allRows.length - 1)
        allRows[rowIdx + 1].querySelectorAll('input')[0].focus();
      else addTransRow().querySelector('input').focus();
    } else {
      if (colIdx > 0) rowInps[colIdx - 1].focus();
      else if (rowIdx > 0) {
        const prev = allRows[rowIdx - 1].querySelectorAll('input');
        prev[prev.length - 1].focus();
      }
    }
  }
});
