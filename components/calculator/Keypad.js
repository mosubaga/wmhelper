// label: what the key shows, insert: what it types, name: spoken name when the label is a symbol
const FUNCTION_KEYS = [
  { label: 'sin', insert: 'sin(' },
  { label: 'cos', insert: 'cos(' },
  { label: 'tan', insert: 'tan(' },
  { label: 'π', insert: 'pi', name: 'pi' },
  { label: 'asin', insert: 'asin(' },
  { label: 'acos', insert: 'acos(' },
  { label: 'atan', insert: 'atan(' },
  { label: 'e', insert: 'e' },
  { label: 'ln', insert: 'ln(' },
  { label: 'log₁₀', insert: 'log[10](', name: 'log base 10' },
  { label: 'log₂', insert: 'log[2](', name: 'log base 2' },
  { label: 'exp', insert: 'exp(' },
  { label: '√', insert: 'sqrt(', name: 'square root' },
  { label: '|x|', insert: 'abs(', name: 'absolute value' },
  { label: 'n!', insert: '!', name: 'factorial' },
  { label: 'xʸ', insert: '^', name: 'to the power of' },
  { label: 'x²', insert: '^2', name: 'squared' },
  { label: '×10ˣ', insert: '*10^', name: 'times ten to the power of' },
  { label: 'x', insert: 'x' },
  { label: 'ans', insert: 'ans' },
];

const MAIN_KEYS = [
  { label: 'C', action: 'clear', name: 'clear' },
  { label: '(', insert: '(', name: 'open parenthesis' },
  { label: ')', insert: ')', name: 'close parenthesis' },
  { label: '⌫', action: 'backspace', name: 'backspace' },
  { label: '7', insert: '7' },
  { label: '8', insert: '8' },
  { label: '9', insert: '9' },
  { label: '÷', insert: '/', name: 'divided by', kind: 'operator' },
  { label: '4', insert: '4' },
  { label: '5', insert: '5' },
  { label: '6', insert: '6' },
  { label: '×', insert: '*', name: 'times', kind: 'operator' },
  { label: '1', insert: '1' },
  { label: '2', insert: '2' },
  { label: '3', insert: '3' },
  { label: '−', insert: '-', name: 'minus', kind: 'operator' },
  { label: '0', insert: '0' },
  { label: '.', insert: '.', name: 'decimal point' },
  { label: '=', action: 'equals', name: 'equals', kind: 'equals' },
  { label: '+', insert: '+', name: 'plus', kind: 'operator' },
];

export default function Keypad({ onInsert, onAction }) {
  const renderKey = (key) => (
    <button
      key={key.label}
      type="button"
      className={`calc-key ${key.kind ? `calc-key-${key.kind}` : ''}`}
      aria-label={key.name}
      // Keep focus (and the caret) in the input when it is already there
      onMouseDown={(e) => e.preventDefault()}
      onClick={() => (key.action ? onAction(key.action) : onInsert(key.insert))}
    >
      {key.label}
    </button>
  );

  return (
    <div className="calc-keypad">
      <div className="calc-keys calc-keys-functions" role="group" aria-label="Functions">
        {FUNCTION_KEYS.map(renderKey)}
      </div>
      <div className="calc-keys" role="group" aria-label="Numbers and operators">
        {MAIN_KEYS.map(renderKey)}
      </div>
    </div>
  );
}
