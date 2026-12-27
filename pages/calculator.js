import { useState, useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';
import Head from 'next/head';
import Link from 'next/link';
import katex from 'katex';
import Keypad from '../components/calculator/Keypad';
import UnitConverter from '../components/calculator/UnitConverter';
import { DEFAULT_SETTINGS, loadCalculator, saveCalculator } from '../components/calculator/storage';
import { createSession, formatValue, toInsertText, toLatex, usesAngles } from '../lib/calculator/session';

const MAX_HISTORY = 20;
const NO_RESULT = { value: null, error: null };
// Keys that continue from the previous answer when pressed right after Enter
const CONTINUES_FROM_ANSWER = /^[-+*/^!]/;
// What the keypad's backspace removes in one press
const WHOLE_TOKEN = /(?:log\[\d+\]\(|[a-z]+\(|ans|pi)$/;

const FORMATS = [
  { value: 'decimal', label: 'Decimal' },
  { value: 'fraction', label: 'Fraction' },
  { value: 'scientific', label: 'Scientific' },
];

const subscribeNever = () => () => {};

export default function CalculatorPage() {
  // The page is prerendered without access to localStorage, so remount with the
  // saved data once running in the browser.
  const inBrowser = useSyncExternalStore(subscribeNever, () => true, () => false);

  return (
    <>
      <Head>
        <title>Scientific Calculator - MathHelper</title>
        <meta name="description" content="Scientific calculator with variables, unit conversion, fractions, and degree or radian trigonometry." />
      </Head>

      <div className="page-header">
        <h1>Scientific <span>Calculator</span></h1>
        <p>Type an expression or use the keypad. Press Enter to save the result to your history.</p>
      </div>

      <Calculator key={String(inBrowser)} inBrowser={inBrowser} />
    </>
  );
}

function Calculator({ inBrowser }) {
  const [initial] = useState(() => (
    inBrowser ? loadCalculator() : { settings: DEFAULT_SETTINGS, history: [], session: null }
  ));
  const [session] = useState(() => createSession(initial.session));
  const [variables, setVariables] = useState(() => session.listVariables());
  const [settings, setSettings] = useState(initial.settings);
  const [history, setHistory] = useState(initial.history);

  const [expression, setExpression] = useState('');
  const [outcome, setOutcome] = useState(NO_RESULT);
  // Errors stay subdued while typing, and are flagged after Enter or leaving the field
  const [flagError, setFlagError] = useState(false);
  const [announcement, setAnnouncement] = useState('');
  const [copied, setCopied] = useState(null);

  const inputRef = useRef(null);
  const previewTimer = useRef(null);
  const copyTimer = useRef(null);
  // The caret is tracked here so the keypad works without focusing the input,
  // which would open the on-screen keyboard on phones.
  const caret = useRef({ start: 0, end: 0 });
  const moveCaret = useRef(false);
  const justSaved = useRef(false);

  const { angleMode, format, precision } = settings;

  // Debounced live preview. It never saves variables or changes ans.
  useEffect(() => {
    previewTimer.current = setTimeout(() => {
      setOutcome(expression.trim() ? session.evaluate(expression, { angleMode }) : NO_RESULT);
    }, 150);
    return () => clearTimeout(previewTimer.current);
  }, [expression, angleMode, session]);

  useEffect(() => {
    if (inBrowser) saveCalculator({ settings, history, session: session.serialize() });
  }, [inBrowser, settings, history, variables, session]);

  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const applyCaret = () => {
    if (document.activeElement === inputRef.current) {
      inputRef.current.setSelectionRange(caret.current.start, caret.current.end);
    }
  };

  useLayoutEffect(() => {
    if (moveCaret.current) {
      moveCaret.current = false;
      applyCaret();
    }
  }, [expression]);

  const editExpression = (next, position = next.length) => {
    justSaved.current = false;
    caret.current = { start: position, end: position };
    moveCaret.current = next !== expression;
    setFlagError(false);
    setExpression(next);
  };

  const insert = (text) => {
    if (justSaved.current) {
      const next = CONTINUES_FROM_ANSWER.test(text) ? `ans${text}` : text;
      editExpression(next);
      return;
    }
    const { start, end } = caret.current;
    editExpression(expression.slice(0, start) + text + expression.slice(end), start + text.length);
  };

  const backspace = () => {
    const { start, end } = caret.current;
    const before = expression.slice(0, start);
    const removed = start !== end ? 0 : (WHOLE_TOKEN.exec(before)?.[0].length ?? Math.min(1, start));
    editExpression(before.slice(0, start - removed) + expression.slice(end), start - removed);
  };

  const save = (expr = expression) => {
    if (!expr.trim()) return;
    // Evaluate now rather than using the preview, which may be for older text. Also cancel
    // the pending preview: it would apply the new ans to the same expression again.
    clearTimeout(previewTimer.current);
    const next = session.evaluate(expr, { angleMode, commit: true });
    setOutcome(next);
    setFlagError(Boolean(next.error));
    if (next.error) {
      setAnnouncement(`Error: ${next.error}`);
      return;
    }

    const result = formatValue(next.value, { format, precision });
    setHistory((prev) => [
      { id: crypto.randomUUID?.() ?? `${Date.now()}-${Math.random()}`, expr, result, insert: toInsertText(next.value) },
      ...prev,
    ].slice(0, MAX_HISTORY));
    setVariables(session.listVariables());
    setAnnouncement(`Result: ${result}`);

    // Select everything so that the next number typed starts a new calculation
    justSaved.current = true;
    caret.current = { start: 0, end: expr.length };
    applyCaret();
  };

  const handleKeyDown = (e) => {
    if (e.nativeEvent.isComposing) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      save();
    } else if (
      justSaved.current && e.key.length === 1 && !e.ctrlKey && !e.metaKey
      && CONTINUES_FROM_ANSWER.test(e.key)
    ) {
      e.preventDefault();
      insert(e.key);
    }
  };

  const handleSelect = (e) => {
    const { selectionStart: start, selectionEnd: end, value } = e.target;
    caret.current = { start, end };
    // Clicking into the saved expression means the user wants to edit it
    if (start !== 0 || end !== value.length) justSaved.current = false;
  };

  const handleKeypadAction = (action) => {
    if (action === 'clear') editExpression('');
    else if (action === 'backspace') backspace();
    else save();
  };

  const convertUnits = (expr) => {
    editExpression(expr);
    save(expr);
  };

  const copy = async (id, text) => {
    clearTimeout(copyTimer.current);
    let message = 'Copied';
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      message = 'Copy failed';
    }
    setCopied({ id, message });
    setAnnouncement(message);
    copyTimer.current = setTimeout(() => {
      setCopied(null);
      setAnnouncement('');
    }, 2000);
  };
  const copyLabel = (id, label) => (copied?.id === id ? copied.message : label);

  const removeVariable = (name) => {
    session.removeVariable(name);
    setVariables(session.listVariables());
  };

  const latex = useMemo(() => toLatex(expression), [expression]);
  const previewHtml = useMemo(() => {
    if (!latex) return null;
    try {
      return katex.renderToString(latex, { displayMode: true, throwOnError: true, strict: false });
    } catch {
      return null;
    }
  }, [latex]);

  // `variables` is what changes when the session does, so it must trigger a recalculation
  const plotExpression = useMemo(
    () => (variables ? session.getPlotExpression(expression) : null),
    [session, expression, variables]
  );

  const { value, error } = outcome;
  const hasResult = value !== null && !error;
  const result = hasResult ? formatValue(value, { format, precision }) : null;
  const showError = Boolean(error) && flagError;

  return (
    <>
      <div className="sakura-card">
        <div className="calc-settings">
          <fieldset>
            <legend className="sakura-label">Angles</legend>
            <div className="sakura-radio-group">
              {[['rad', 'Radians'], ['deg', 'Degrees']].map(([mode, label]) => (
                <label key={mode} className="sakura-radio">
                  <input
                    type="radio"
                    name="angle-mode"
                    checked={angleMode === mode}
                    onChange={() => setSettings({ ...settings, angleMode: mode })}
                  />
                  {label}
                </label>
              ))}
            </div>
          </fieldset>

          <fieldset>
            <legend className="sakura-label">Result format</legend>
            <div className="sakura-radio-group">
              {FORMATS.map((option) => (
                <label key={option.value} className="sakura-radio">
                  <input
                    type="radio"
                    name="result-format"
                    checked={format === option.value}
                    onChange={() => setSettings({ ...settings, format: option.value })}
                  />
                  {option.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <label className="sakura-label" htmlFor="precision">Significant digits</label>
            <select
              id="precision"
              className="sakura-select calc-precision"
              value={precision}
              onChange={(e) => setSettings({ ...settings, precision: Number(e.target.value) })}
            >
              {[3, 4, 6, 8, 10, 15].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
          </div>
        </div>

        <label className="sakura-label" htmlFor="expression">Expression</label>
        <input
          id="expression"
          ref={inputRef}
          type="text"
          className="sakura-input expression-input"
          value={expression}
          onChange={(e) => {
            justSaved.current = false;
            caret.current = { start: e.target.selectionStart, end: e.target.selectionEnd };
            setFlagError(false);
            setExpression(e.target.value);
          }}
          onSelect={handleSelect}
          onKeyDown={handleKeyDown}
          onBlur={() => setFlagError(true)}
          placeholder="e.g., sin(pi/4) + sqrt(2)"
          aria-invalid={showError}
          aria-describedby={showError ? 'expression-result' : undefined}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          autoFocus
        />

        <div className="calc-preview" aria-hidden="true">
          {previewHtml && <div dangerouslySetInnerHTML={{ __html: previewHtml }} />}
        </div>

        <div id="expression-result" className={`result-display ${showError ? 'error' : ''}`}>
          {hasResult ? result : (
            <span className={showError ? undefined : 'calc-hint'}>
              {error || 'Result will appear here'}
            </span>
          )}
        </div>
        <p className="visually-hidden" role="status">{announcement}</p>

        <div className="calc-actions">
          {hasResult && (
            <button type="button" className="sakura-chip" onClick={() => copy('result', result)}>
              {copyLabel('result', 'Copy result')}
            </button>
          )}
          {latex && (
            <button type="button" className="sakura-chip" onClick={() => copy('latex', latex)}>
              {copyLabel('latex', 'Copy as LaTeX')}
            </button>
          )}
          {plotExpression && (
            <Link className="sakura-chip" href={{ pathname: '/plot2d', query: { f: plotExpression } }}>
              {angleMode === 'deg' && usesAngles(plotExpression) ? 'Plot this (in radians)' : 'Plot this'}
            </Link>
          )}
        </div>

        <Keypad onInsert={insert} onAction={handleKeypadAction} />

        <p className="calc-tips">
          Save a value with <code>a = 5</code> or a function with <code>f(x) = x^2</code>, then press Enter.
          Use <code>ans</code> for the last result, <code>log[3](81)</code> for any log base,
          and <code>5 km to mile</code> for units.
        </p>
      </div>

      {variables.length > 0 && (
        <div className="sakura-card mt-3">
          <h2 className="sakura-heading sakura-heading-sm mb-2">Saved values</h2>
          <ul className="calc-variables">
            {variables.map(({ name, value: saved, source }) => (
              <li key={name} className="calc-variable">
                <span>{source ?? `${name} = ${formatValue(saved, { format, precision })}`}</span>
                <button
                  type="button"
                  className="calc-icon-btn"
                  aria-label={`Delete ${name}`}
                  onClick={() => removeVariable(name)}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {history.length > 0 && (
        <div className="sakura-card mt-3">
          <div className="flex items-center justify-between">
            <h2 className="sakura-heading sakura-heading-sm">History</h2>
            <button type="button" className="sakura-chip" onClick={() => setHistory([])}>
              Clear history
            </button>
          </div>
          <p className="calc-tips">Select an expression to edit it again, or a result to insert it.</p>
          <ul className="history-list">
            {history.map((item) => (
              <li key={item.id} className="history-item">
                <button type="button" className="expr" onClick={() => editExpression(item.expr)}>
                  {item.expr}
                </button>
                <button type="button" className="result" onClick={() => insert(item.insert)}>
                  = {item.result}
                </button>
                <button
                  type="button"
                  className="calc-icon-btn"
                  aria-label={`Copy ${item.result}`}
                  onClick={() => copy(item.id, item.result)}
                >
                  {copied?.id === item.id ? (copied.message === 'Copied' ? '✓' : '!') : '⧉'}
                </button>
                <button
                  type="button"
                  className="calc-icon-btn"
                  aria-label={`Delete ${item.expr} from history`}
                  onClick={() => setHistory(history.filter((h) => h.id !== item.id))}
                >
                  ×
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      <UnitConverter onConvert={convertUnits} />
    </>
  );
}
