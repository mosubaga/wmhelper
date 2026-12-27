const KEY = 'mathhelper.calculator';

export const DEFAULT_SETTINGS = { angleMode: 'rad', format: 'decimal', precision: 10 };

const EMPTY = { settings: DEFAULT_SETTINGS, history: [], session: null };

export function loadCalculator() {
  try {
    const data = JSON.parse(localStorage.getItem(KEY));
    if (!data) return EMPTY;
    return {
      settings: { ...DEFAULT_SETTINGS, ...data.settings },
      history: Array.isArray(data.history) ? data.history : [],
      session: data.session ?? null,
    };
  } catch {
    return EMPTY; // Storage blocked or unreadable
  }
}

export function saveCalculator(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Storage blocked or full: the calculator still works, it just won't remember
  }
}
