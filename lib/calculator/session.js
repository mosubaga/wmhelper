import { math, preprocessExpression } from './index';

/* ── Angle-aware trig ──
   These replace mathjs's trig functions on the calculator page only.
   The plot pages use createEvaluator(), which always works in radians. */

const DEG = Math.PI / 180;

// sin(pi) is 1.22e-16 only because pi itself is rounded. Treat a result as zero when
// it is within that rounding error, which scales with the argument. Genuinely small
// results such as sin(1e-20) are far above the threshold and are kept.
function snapToZero(result, radians) {
  return Math.abs(result) <= Number.EPSILON * Math.abs(radians) ? 0 : result;
}

const sin = (r) => snapToZero(Math.sin(r), r);
const cos = (r) => snapToZero(Math.cos(r), r);

function divide(name, numerator, denominator) {
  if (denominator === 0) throw new Error(`${name} is undefined at this angle`);
  return numerator / denominator;
}

const REAL_TRIG = {
  sin,
  cos,
  tan: (r) => (cos(r) === 0 ? divide('tan', 1, 0) : sin(r) === 0 ? 0 : Math.tan(r)),
  sec: (r) => divide('sec', 1, cos(r)),
  csc: (r) => divide('csc', 1, sin(r)),
  cot: (r) => divide('cot', cos(r), sin(r)),
};

const INVERSE_TRIG = ['asin', 'acos', 'atan', 'asec', 'acsc', 'acot'];

function createAngleFunctions(isDegrees) {
  const fns = new Map();

  for (const [name, real] of Object.entries(REAL_TRIG)) {
    fns.set(name, math.typed(name, {
      any: (x) => {
        if (typeof x === 'number') return real(isDegrees() ? (x % 360) * DEG : x);
        // Values with an explicit unit, such as 90 deg, already state their angle
        const scale = isDegrees() && math.typeOf(x) === 'Complex';
        return math[name](scale ? math.multiply(x, DEG) : x);
      },
    }));
  }

  const fromRadians = (r) => (isDegrees() ? math.divide(r, DEG) : r);
  for (const name of INVERSE_TRIG) {
    fns.set(name, math.typed(name, { any: (x) => fromRadians(math[name](x)) }));
  }
  fns.set('atan2', math.typed('atan2', { 'any, any': (y, x) => fromRadians(math.atan2(y, x)) }));

  return fns;
}

/* ── Scope ── */

// Reads fall through to the saved variables, writes stay in this map. That lets the
// live preview evaluate "a = 5" without saving it until the user presses Enter.
class DraftScope extends Map {
  constructor(saved, builtins) {
    super();
    this.saved = saved;
    this.builtins = builtins;
  }
  has(key) {
    return super.has(key) || this.saved.has(key) || this.builtins.has(key);
  }
  get(key) {
    if (super.has(key)) return super.get(key);
    return this.saved.has(key) ? this.saved.get(key) : this.builtins.get(key);
  }
  commit() {
    super.forEach((value, key) => this.saved.set(key, value));
    // A function defined here keeps this scope, so it must see later changes to variables
    super.clear();
  }
}

/* ── Errors ── */

function describeError(err, expression) {
  const message = String(err?.message ?? err);
  let match;

  if (err instanceof SyntaxError) {
    const count = (ch) => expression.split(ch).length - 1;
    if (count('(') > count(')')) return 'Missing closing parenthesis';
    if (count(')') > count('(')) return 'Extra closing parenthesis';
    if (/Unexpected end/.test(message)) return 'The expression is incomplete';
    if ((match = /Value expected \(char (\d+)\)/.exec(message))) {
      const next = expression.trim().length >= Number(match[1]);
      return next ? 'A number or value is missing' : 'The expression is incomplete';
    }
    return message.replace(/\s*\(char \d+\)/, '');
  }

  if ((match = /^Undefined function (.+)/.exec(message))) return `Unknown function: ${match[1]}`;
  if ((match = /^Undefined symbol (.+)/.exec(message))) {
    if (match[1] === 'ans') return 'There is no previous answer yet';
    return `${match[1]} has no value yet. Set one with ${match[1]} = 2`;
  }
  if ((match = /^Too (many|few) arguments in function (\w+)/.exec(message))) {
    return `Too ${match[1]} values given to ${match[2]}`;
  }
  if (/^Units do not match/.test(message)) return 'These units cannot be combined or converted';
  return message.split('\n')[0] || 'Invalid expression';
}

/* ── Session ── */

/**
 * A calculator session: remembers ans, variables and user-defined functions.
 * @param {string|null} serialized - Output of a previous session.serialize()
 */
export function createSession(serialized = null) {
  const saved = new Map();
  const functionSources = new Map();
  let degrees = false;
  const builtins = createAngleFunctions(() => degrees);

  function evaluate(expression, { angleMode = 'rad', commit = false } = {}) {
    degrees = angleMode === 'deg';
    const draft = new DraftScope(saved, builtins);
    try {
      const node = math.parse(preprocessExpression(expression).replace(/[;\s]+$/, ''));
      let value = node.evaluate(draft);
      if (math.typeOf(value) === 'ResultSet') value = value.entries.at(-1);

      if (value === undefined || value === null) throw new Error('Invalid expression');
      if (typeof value === 'number' && Number.isNaN(value)) throw new Error('The result is undefined');
      if (typeof value === 'function' && !node.filter((n) => n.isFunctionAssignmentNode).length) {
        throw new Error(`${expression.trim()} is a function. Add a value in parentheses`);
      }

      if (commit) {
        draft.commit();
        node.traverse((n) => {
          if (n.isAssignmentNode) functionSources.delete(n.object.name);
          if (n.isFunctionAssignmentNode) functionSources.set(n.name, n.toString());
        });
        if (typeof value !== 'function') saved.set('ans', value);
      }
      return { value, error: null };
    } catch (err) {
      return { value: null, error: describeError(err, expression) };
    }
  }

  function serialize() {
    const values = [...saved].filter(([, value]) => typeof value !== 'function');
    return JSON.stringify({ values, functions: [...functionSources.values()] }, math.replacer);
  }

  if (serialized) {
    try {
      const { values, functions } = JSON.parse(serialized, math.reviver);
      values.forEach(([name, value]) => saved.set(name, value));
      functions.forEach((source) => {
        const node = math.parse(source);
        const draft = new DraftScope(saved, builtins);
        node.evaluate(draft);
        draft.commit();
        functionSources.set(node.name, source);
      });
    } catch {
      // Unreadable saved data: start fresh rather than breaking the page
      saved.clear();
      functionSources.clear();
    }
  }

  return {
    evaluate,
    serialize,
    /** @returns {{ name: string, value: any, source: string|null }[]} */
    listVariables: () => [...saved].map(([name, value]) => ({
      name, value, source: functionSources.get(name) ?? null,
    })),
    removeVariable: (name) => {
      saved.delete(name);
      functionSources.delete(name);
    },
    getPlotExpression: (expression) => getPlotExpression(expression, saved),
  };
}

/**
 * Turns an expression in x into one the 2D plot page can draw on its own,
 * replacing the session's variables with their values.
 * @returns {string|null} null if the expression is not a plottable function of x
 */
function getPlotExpression(expression, saved) {
  try {
    let node = math.parse(preprocessExpression(expression));
    if (node.isFunctionAssignmentNode) {
      if (node.params.length !== 1 || node.params[0] !== 'x') return null;
      node = node.expr;
    } else if (node.isAssignmentNode) {
      if (node.object.name !== 'y') return null;
      node = node.value;
    }

    let usesX = false;
    let plottable = true;
    const resolved = node.transform((n, path) => {
      if (n.isFunctionAssignmentNode || n.isAssignmentNode || n.isBlockNode) plottable = false;
      if (!n.isSymbolNode) return n;
      if (path === 'fn') {
        if (saved.has(n.name) || typeof math[n.name] !== 'function') plottable = false;
        return n;
      }
      if (n.name === 'x') {
        usesX = true;
        return n;
      }
      if (saved.has(n.name)) {
        const value = saved.get(n.name);
        if (typeof value !== 'number') plottable = false;
        // Parenthesised so that a = -2 turns a^2 into (-2)^2
        else return new math.ParenthesisNode(new math.ConstantNode(value));
      } else if (typeof math[n.name] !== 'number') {
        plottable = false;
      }
      return n;
    });
    return usesX && plottable ? resolved.toString() : null;
  } catch {
    return null;
  }
}

/** Whether an expression calls a function whose result depends on the angle mode. */
export function usesAngles(expression) {
  return /\b(a?(sin|cos|tan|sec|csc|cot)|atan2)\s*\(/.test(expression);
}

/** @returns {string|null} LaTeX for the expression, or null if it cannot be parsed yet */
export function toLatex(expression) {
  if (!expression.trim()) return null;
  try {
    return math.parse(preprocessExpression(expression)).toTex();
  } catch {
    return null;
  }
}

/* ── Formatting ── */

const MAX_DENOMINATOR = 10000;

/** Finds a simple fraction equal to value (within float error) by continued fractions. */
function toSimpleFraction(value) {
  const target = Math.abs(value);
  let [prevN, n] = [1, Math.floor(target)];
  let [prevD, d] = [0, 1];
  let rest = target - n;
  while (Math.abs(target - n / d) > target * 1e-14) {
    rest = 1 / rest;
    const whole = Math.floor(rest);
    rest -= whole;
    [prevN, n] = [n, whole * n + prevN];
    [prevD, d] = [d, whole * d + prevD];
    if (!Number.isFinite(d) || d > MAX_DENOMINATOR) return null;
  }
  return `${value < 0 ? '-' : ''}${n}/${d}`;
}

/**
 * Formats a result for display.
 * @param {any} value - A value returned by session.evaluate()
 * @param {{ format?: 'decimal'|'fraction'|'scientific', precision?: number }} options
 */
export function formatValue(value, { format = 'decimal', precision = 10 } = {}) {
  if (typeof value === 'number') {
    if (!Number.isFinite(value)) return String(value);
    if (format === 'scientific') {
      return value.toExponential(precision - 1).replace(/\.?0*e\+?/, 'e');
    }
    if (Number.isInteger(value)) return String(value);
    if (format === 'fraction') {
      const fraction = toSimpleFraction(value);
      if (fraction) return fraction;
    }
    return String(Number(value.toPrecision(precision)));
  }
  if (typeof value === 'function') return `${value.syntax ?? 'function'} saved`;
  if (typeof value === 'string') return value;
  return math.format(value, {
    precision,
    ...(format === 'scientific' && { notation: 'exponential' }),
  });
}

/** Text that can be inserted into an expression and evaluates back to the value. */
export function toInsertText(value) {
  if (typeof value === 'function') return value.name;
  if (typeof value === 'string') return JSON.stringify(value);
  const text = typeof value === 'number'
    ? String(Number(value.toPrecision(15)))
    : math.format(value, { precision: 15 });
  return /^[\w.]+$|^\[/.test(text) ? text : `(${text})`;
}
