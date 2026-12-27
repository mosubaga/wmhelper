import { useState, useMemo } from 'react';
import Head from 'next/head';
import katex from 'katex';
import Announcer from '../components/Announcer';

const OPERATIONS = [
  { value: 'simplify', label: 'Simplify', hint: 'e.g. 2^2+2(2)' },
  { value: 'factor', label: 'Factor', hint: 'e.g. x^2 + 2x' },
  { value: 'derive', label: 'Derivative', hint: 'e.g. x^2 + 2x' },
  { value: 'integrate', label: 'Integration', hint: 'e.g. x^2 + 2x' },
  { value: 'zeroes', label: "Find 0's", hint: 'e.g. x^2 + 2x' },
  { value: 'tangent', label: 'Find Tangent', hint: 'c|f(x), e.g. 2|x^3' },
  { value: 'area', label: 'Area Under Curve', hint: 'c:d|f(x), e.g. 2:4|x^3' },
  { value: 'cos', label: 'Cosine', hint: 'e.g. pi' },
  { value: 'sin', label: 'Sine', hint: 'e.g. 0' },
  { value: 'tan', label: 'Tangent (trig)', hint: 'e.g. 0' },
  { value: 'arccos', label: 'Inverse Cosine', hint: 'e.g. 1' },
  { value: 'arcsin', label: 'Inverse Sine', hint: 'e.g. 0' },
  { value: 'arctan', label: 'Inverse Tangent', hint: 'e.g. 0' },
  { value: 'abs', label: 'Absolute Value', hint: 'e.g. -1' },
  { value: 'log', label: 'Logarithm', hint: 'base|x, e.g. 2|8' },
];

// Convert Newton's plain-text math notation into a KaTeX-renderable LaTeX fragment.
function sanitizeMath(str) {
  if (!str) return '';
  let s = String(str).trim();
  s = s.replace(/(\S+)\(over\)(\S+)/g, '\\frac{$1}{$2}');
  s = s.replace(/\^\(([^)]+)\)/g, '^{$1}');
  s = s.replace(/\^(-?\d+(?:\.\d+)?)/g, '^{$1}');
  s = s.replace(/\b(\d+)\/(\d+)\b/g, '\\frac{$1}{$2}');
  return s;
}

function splitOnPipe(expression) {
  const idx = expression.indexOf('|');
  if (idx === -1) return null;
  return [expression.slice(0, idx), expression.slice(idx + 1)];
}

// Build a textbook-style LaTeX equation from the operation, expression, and result.
function buildLatex(operation, expression, result) {
  const expr = sanitizeMath(expression);
  const res = sanitizeMath(result);

  switch (operation) {
    case 'derive':
      return `\\frac{d}{dx}\\left[${expr}\\right] = ${res}`;
    case 'integrate':
      return `\\int ${expr}\\,dx = ${res}`;
    case 'zeroes':
      return `${expr} = 0 \\quad\\Rightarrow\\quad x = ${res}`;
    case 'tangent': {
      const parts = splitOnPipe(expression);
      if (parts) {
        const [c, fx] = parts;
        return `\\text{Tangent to } ${sanitizeMath(fx)} \\text{ at } x = ${sanitizeMath(c)}: \\quad y = ${res}`;
      }
      return `${expr} = ${res}`;
    }
    case 'area': {
      const parts = splitOnPipe(expression);
      if (parts) {
        const [range, fx] = parts;
        const [c = '', d = ''] = range.split(':');
        return `\\int_{${sanitizeMath(c)}}^{${sanitizeMath(d)}} ${sanitizeMath(fx)}\\,dx = ${res}`;
      }
      return `${expr} = ${res}`;
    }
    case 'log': {
      const parts = splitOnPipe(expression);
      if (parts) {
        const [base, x] = parts;
        return `\\log_{${sanitizeMath(base)}}\\left(${sanitizeMath(x)}\\right) = ${res}`;
      }
      return `\\log\\left(${expr}\\right) = ${res}`;
    }
    case 'cos':    return `\\cos\\left(${expr}\\right) = ${res}`;
    case 'sin':    return `\\sin\\left(${expr}\\right) = ${res}`;
    case 'tan':    return `\\tan\\left(${expr}\\right) = ${res}`;
    case 'arccos': return `\\cos^{-1}\\left(${expr}\\right) = ${res}`;
    case 'arcsin': return `\\sin^{-1}\\left(${expr}\\right) = ${res}`;
    case 'arctan': return `\\tan^{-1}\\left(${expr}\\right) = ${res}`;
    case 'abs':    return `\\left|${expr}\\right| = ${res}`;
    case 'simplify':
    case 'factor':
    default:
      return `${expr} = ${res}`;
  }
}

export default function Newton() {
  const [expression, setExpression] = useState('');
  const [operation, setOperation] = useState(OPERATIONS[0].value);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const selected = OPERATIONS.find((op) => op.value === operation);

  const katexHtml = useMemo(() => {
    if (!result) return null;
    const latex = buildLatex(result.operation, result.expression, result.result);
    try {
      return katex.renderToString(latex, { throwOnError: true, displayMode: true, strict: false });
    } catch {
      return null;
    }
  }, [result]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!expression.trim()) return;

    setLoading(true);
    setError(null);
    setResult(null);

    try {
      const url = `https://newton.now.sh/api/v2/${operation}/${encodeURIComponent(expression.trim())}`;
      const res = await fetch(url);
      if (!res.ok) {
        throw new Error(`Newton API returned ${res.status}`);
      }
      const data = await res.json();
      setResult(data);
    } catch (err) {
      setError(err.message || 'Failed to reach Newton API');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head>
        <title>Newton - MathHelper</title>
        <meta name="description" content="Symbolic math powered by the Newton API: simplify, derive, integrate, factor, and more." />
      </Head>

      <div className="page-header">
        <h1>Newton <span>Symbolic Math</span></h1>
        <p>Simplify, factor, derive, integrate, and more. Expressions are sent to the online Newton API.</p>
      </div>

      <div className="grid-2">
        <div className="sakura-card">
          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="sakura-label" htmlFor="newton-expression">Expression</label>
              <input
                id="newton-expression"
                type="text"
                className="sakura-input expression-input"
                value={expression}
                onChange={(e) => setExpression(e.target.value)}
                placeholder={selected.hint}
                aria-describedby="newton-hint"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                autoFocus
              />
            </div>

            <fieldset className="sakura-fieldset mb-3">
              <legend className="sakura-label">Operation</legend>
              <div className="sakura-radio-group">
                {OPERATIONS.map((op) => (
                  <label key={op.value} className="sakura-radio">
                    <input
                      type="radio"
                      name="newton-operation"
                      value={op.value}
                      checked={operation === op.value}
                      onChange={() => setOperation(op.value)}
                    />
                    <span>{op.label}</span>
                  </label>
                ))}
              </div>
            </fieldset>

            <button type="submit" className="sakura-btn sakura-btn-primary" disabled={loading || !expression.trim()}>
              {loading ? 'Computing…' : 'Compute'}
            </button>

            <p id="newton-hint" className="mt-2" style={{ fontSize: '0.75rem', color: 'var(--s-ink-soft)' }}>
              Format for the selected operation: {selected.hint}
            </p>
          </form>

          <Announcer message={error ? `Error: ${error}` : (result ? `Result: ${result.result}` : '')} />
        </div>

        <div className="sakura-card">
          <h2 className="sakura-heading sakura-heading-sm mb-2">Result</h2>
          {katexHtml ? (
            <div className="result-display newton-result" dangerouslySetInnerHTML={{ __html: katexHtml }} />
          ) : (
            <div className={`result-display ${error ? 'error' : ''}`}>
              {result ? result.result : (error ? error : (
                <span style={{ fontSize: '0.95rem', fontWeight: 400, color: 'var(--s-ink-soft)' }}>
                  Result will appear here
                </span>
              ))}
            </div>
          )}
        </div>
      </div>
    </>
  );
}