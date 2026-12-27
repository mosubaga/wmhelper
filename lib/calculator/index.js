import { create, all } from 'mathjs';

// Create a mathjs instance with all functions
export const math = create(all);

/**
 * Preprocesses an expression to support ln and log[base](arg) syntax.
 * - ln(x) → log(x) (mathjs natural log)
 * - log[base](arg) → log(arg, base), including nested uses
 * @throws {SyntaxError} if a log[base]( is never closed
 */
export function preprocessExpression(expr) {
  const source = expr.replace(/\bln\s*\(/g, 'log(');
  const match = /\blog\[([^\]]+)\]\s*\(/.exec(source);
  if (!match) return source;

  const argStart = match.index + match[0].length;
  let depth = 1;
  let i = argStart;
  while (i < source.length && depth > 0) {
    if (source[i] === '(') depth++;
    else if (source[i] === ')') depth--;
    i++;
  }
  if (depth > 0) throw new SyntaxError('Parenthesis ) expected');

  const arg = preprocessExpression(source.slice(argStart, i - 1));
  const rest = preprocessExpression(source.slice(i));
  return `${source.slice(0, match.index)}log(${arg}, ${match[1]})${rest}`;
}

/**
 * Compiles an expression string once and returns a reusable evaluator function.
 * Avoids re-parsing on every data point — critical for 2D/3D plot performance.
 * @param {string} expression - The function expression
 * @returns {(scope: object) => number|null}
 */
export function createEvaluator(expression) {
  try {
    const compiled = math.compile(preprocessExpression(expression));
    return (scope) => {
      try {
        const result = compiled.evaluate(scope);
        if (typeof result === 'number' && isFinite(result)) return result;
        return null;
      } catch {
        return null;
      }
    };
  } catch {
    return () => null;
  }
}

/**
 * Evaluates a function expression for a given x value.
 * For plotting loops, prefer createEvaluator() to compile once.
 * @param {string} expression - The function expression (e.g., "x^2 + 1")
 * @param {number} x - The x value
 * @returns {number|null}
 */
export function evaluateAt(expression, x) {
  return createEvaluator(expression)({ x });
}

/**
 * Evaluates a function expression for given x and y values.
 * For plotting loops, prefer createEvaluator() to compile once.
 * @param {string} expression - The function expression (e.g., "sin(x) * cos(y)")
 * @param {number} x - The x value
 * @param {number} y - The y value
 * @returns {number|null}
 */
export function evaluateAt3D(expression, x, y) {
  return createEvaluator(expression)({ x, y });
}

/**
 * Generates an array of x values for plotting.
 * @param {number} start - Start of range
 * @param {number} end - End of range
 * @param {number} points - Number of points
 * @returns {number[]}
 */
export function generateRange(start, end, points) {
  const step = (end - start) / (points - 1);
  const values = [];
  for (let i = 0; i < points; i++) {
    values.push(start + i * step);
  }
  return values;
}

/**
 * Parses a function string, removing "y =" or "z =" prefix if present.
 * @param {string} funcStr - The function string
 * @param {string} prefix - The prefix to remove (e.g., "y", "z")
 * @returns {string}
 */
export function parseFunction(funcStr, prefix = 'y') {
  const trimmed = funcStr.trim();
  const regex = new RegExp(`^${prefix}\\s*=\\s*`, 'i');
  return trimmed.replace(regex, '');
}
