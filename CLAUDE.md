# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the project

No build step. Open directly in any browser:

```bash
xdg-open index.html
```

Después de editar cualquier archivo, simplemente recarga el navegador — no hay compilación.

## File structure

```
Máquina de Turing/
├── index.html        ← HTML puro (sin CSS ni JS inline)
├── css/
│   └── style.css     ← Todo el CSS, variables y animaciones
├── js/
│   ├── ui.js         ← Render del DOM (cinta, log, tabla, overlay)
│   ├── examples.js   ← Objeto EXAMPLES + loadExample()
│   ├── machine.js    ← Estado global, lógica TM, run/pause
│   └── main.js       ← 2 líneas de inicialización
└── CLAUDE.md
```

**Orden de carga** en `index.html` (importante por dependencias de scope global):
`ui.js` → `examples.js` → `machine.js` → `main.js`

## Architecture

### JavaScript — responsabilidades por archivo

| Archivo | Contiene |
|---|---|
| `machine.js` | Variables de estado global (`tape`, `headPos`, `curState`, `transitions`, etc.), constantes (`MAX_STEPS`, `VISIBLE`), `parseTransitions()`, `loadMachine()`, `resetMachine()`, `step()`, `toggleRun()` / `startRun()` / `stopRun()` / `updateSpeed()` |
| `ui.js` | Todo lo que toca el DOM: `renderTape()`, `renderTapeText()`, `updateStatus()`, `renderTransTable()`, `highlightRow()`, `addLog()`, `logClear()`, `showResult()`, `closeOverlay()`, `spawnConfetti()` |
| `examples.js` | Objeto `EXAMPLES` con las 4 MTs predefinidas y `loadExample(key)` |
| `main.js` | `updateSpeed(); loadMachine();` — punto de entrada |

### Key data structures

**`transitions`** — plain object keyed by `"state,symbol"`:
```js
{ "q0,1": { next: "q1", write: "X", dir: "R" }, ... }
```

**`tape`** — JS array of single-character strings. Expands dynamically in both directions inside `step()`. Left-expansion shifts `headPos` and `lastWrite` to maintain correct indices.

**Transition text format** (one per line, `#` for comments):
```
state  symbol  ->  new_state  write_symbol  direction
```
Direction: `R`, `L`, or `S` (case-insensitive). Parsed by the regex in `parseTransitions`.

### Halt logic

- If `curState` is in `acceptSet` → accepted
- If `curState` is in `rejectSet` → rejected
- If no transition found for `(curState, sym)` → implicitly rejected
- If `stepCount >= MAX_STEPS` (15000) → halted with warning

### Adding a new example

1. Add an entry al objeto `EXAMPLES` en `js/examples.js`:

```js
my_example: {
  tape: '...',
  init: 'q0',
  accept: 'accept',
  reject: 'reject',
  blank: '_',
  trans: `# comment\nq0 a -> q1 b R\n...`
}
```

2. Agrega el `<option>` correspondiente en el `<select>` de `index.html`:

```html
<option value="my_example">Descripción del ejemplo</option>
```

## CSS theming

Todos los colores son variables CSS en `:root` al inicio de `css/style.css`. La paleta:

| Variable | Color | Used for |
|---|---|---|
| `--yellow` | `#ffd32a` | Head cell glow, active transitions |
| `--cyan` | `#00d4ff` | Write-flash animation, running state |
| `--green` | `#00ff88` | Accept state, R direction |
| `--red` | `#ff4757` | Reject state, L direction |
| `--purple` | `#a55eea` | Step counter |
| `--bg0..3` | dark blues | Background depth layers |

The tape viewport fades edges via `::before`/`::after` pseudo-elements that match the card background color (`--bg2`). If the card background changes, those must change too.
