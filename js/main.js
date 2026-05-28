/* ══════════════════════════════════════════════
   INIT
   Se ejecuta después de que todos los scripts están cargados.
   Orden de carga: ui.js → examples.js → machine.js → main.js
══════════════════════════════════════════════ */
updateSpeed();
setTransFromText(`q0 1 -> q0 1 R
q0 0 -> q0 0 R
q0 _ -> q1 _ L
q1 1 -> q1 0 L
q1 0 -> accept 1 S
q1 _ -> accept 1 S`);
loadMachine();
