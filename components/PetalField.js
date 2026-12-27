import { useSyncExternalStore } from 'react';

const KEY = 'mathhelper.petalsPaused';
const listeners = new Set();
let paused = null; // Read from storage on first use in the browser

function getPaused() {
  if (paused === null) {
    try {
      paused = localStorage.getItem(KEY) === 'true';
    } catch {
      paused = false; // Storage blocked
    }
  }
  return paused;
}

function togglePaused() {
  paused = !getPaused();
  try {
    localStorage.setItem(KEY, String(paused));
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify) {
  listeners.add(notify);
  return () => listeners.delete(notify);
}

const VARIANTS = ['', 'violet', 'round'];

export default function PetalField() {
  const isPaused = useSyncExternalStore(subscribe, getPaused, () => false);

  return (
    <>
      <div className={`petal-field ${isPaused ? 'paused' : ''}`} aria-hidden="true">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className={`petal petal-${i + 1} ${VARIANTS[i % 3]}`}>
            <span className="petal-shape"></span>
          </span>
        ))}
      </div>
      <button
        type="button"
        className="petal-toggle"
        aria-label={isPaused ? 'Play falling petals' : 'Pause falling petals'}
        onClick={togglePaused}
      >
        <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true">
          <path d={isPaused ? 'M7 4l13 8-13 8z' : 'M6 4h4v16H6zM14 4h4v16h-4z'} />
        </svg>
      </button>
    </>
  );
}
