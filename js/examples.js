/* ══════════════════════════════════════════════
   EXAMPLES
   Agrega nuevos ejemplos aquí. Cada entrada llena todos los
   campos del formulario y llama a loadMachine() automáticamente.
══════════════════════════════════════════════ */
const EXAMPLES = {
  increment: {
    tape: '1011', init: 'q0', accept: 'accept', reject: 'reject', blank: '_',
    trans: `# Incrementar número binario (suma 1)
# Recorre al final, luego aplica carry de derecha a izquierda
q0 0 -> q0 0 R
q0 1 -> q0 1 R
q0 _ -> q1 _ L
q1 1 -> q1 0 L
q1 0 -> accept 1 S
q1 _ -> accept 1 S`
  },

  even_zeros: {
    tape: '0010110', init: 'qE', accept: 'accept', reject: 'reject', blank: '_',
    trans: `# Acepta si el número de 0s es par (alfabeto {0,1})
qE 0 -> qO 0 R
qE 1 -> qE 1 R
qE _ -> accept _ S
qO 0 -> qE 0 R
qO 1 -> qO 1 R
qO _ -> reject _ S`
  },

  palindrome: {
    tape: 'abba', init: 'q0', accept: 'accept', reject: 'reject', blank: '_',
    trans: `# Reconoce palíndromos sobre {a, b}
# Marca el primero, busca el último, compara
q0 a -> q1 X R
q0 b -> q2 X R
q0 X -> q0 X R
q0 _ -> accept _ S
q1 a -> q1 a R
q1 b -> q1 b R
q1 X -> q1 X R
q1 _ -> q3 _ L
q2 a -> q2 a R
q2 b -> q2 b R
q2 X -> q2 X R
q2 _ -> q4 _ L
q3 a -> q5 X L
q3 b -> reject b S
q3 X -> q3 X L
q3 _ -> accept _ S
q4 b -> q5 X L
q4 a -> reject a S
q4 X -> q4 X L
q4 _ -> accept _ S
q5 a -> q5 a L
q5 b -> q5 b L
q5 X -> q5 X L
q5 _ -> q0 _ R`
  },

  tarea_mt: {
    tape: 'YaYa', init: 'q0', accept: 'q1,q2,q3', reject: '', blank: '_', acceptMode: true,
    trans: `# MT de la imagen - alfabeto {#, a, 0, Y}  (0 = símbolo Ø)
# Estados finales (aceptación): q1, q2, q3
q0 # -> q1 a R
q0 a -> q0 0 L
q0 0 -> q3 Y R
q0 Y -> q2 # R
q1 # -> q2 0 L
q1 a -> q1 a R
q1 0 -> q1 a L
q1 Y -> q0 a L
q2 # -> q0 # R
q2 a -> q3 0 L
q2 0 -> q3 0 R
q2 Y -> q1 0 R
q3 # -> q3 Y R
q3 a -> q3 # R
q3 0 -> q0 # L
q3 Y -> q3 Y R`
  },

  unary_double: {
    tape: '111', init: 'q0', accept: 'accept', reject: 'reject', blank: '_',
    trans: `# Duplicar cadena unaria: 111 → 111_111
# Marca cada 1, lo copia al lado derecho del separador
q0 1 -> q1 X R
q0 _ -> q6 _ L
q0 Y -> q0 Y R
q1 1 -> q1 1 R
q1 Y -> q1 Y R
q1 _ -> q2 _ R
q2 Y -> q2 Y R
q2 _ -> q3 1 L
q3 1 -> q3 1 L
q3 Y -> q3 Y L
q3 _ -> q4 _ L
q4 1 -> q4 1 L
q4 X -> q0 Y R
q6 Y -> q6 Y L
q6 _ -> accept _ S`
  }
};

function loadExample(key) {
  if (!key || !EXAMPLES[key]) return;
  const ex = EXAMPLES[key];
  document.getElementById('f-tape').value   = ex.tape;
  document.getElementById('f-init').value   = ex.init;
  document.getElementById('f-accept').value = ex.accept;
  document.getElementById('f-reject').value = ex.reject;
  document.getElementById('f-blank').value  = ex.blank;
  document.getElementById('f-accept-mode').checked = !!ex.acceptMode;
  setTransFromText(ex.trans);
  loadMachine();
}
