import { useRef } from 'react';

const NEXT_INDEX = {
  ArrowRight: (i, n) => (i + 1) % n,
  ArrowLeft: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (i, n) => n - 1,
};

/** Tabs that act as one Tab stop; the arrow keys move between them. */
export function TabList({ id, label, tabs, selected, onSelect }) {
  const listRef = useRef(null);

  const handleKeyDown = (e) => {
    const move = NEXT_INDEX[e.key];
    if (!move || e.ctrlKey || e.metaKey || e.altKey) return;
    e.preventDefault();
    const next = move(tabs.findIndex((t) => t.id === selected), tabs.length);
    onSelect(tabs[next].id);
    listRef.current.children[next].focus();
  };

  return (
    <div className="tabs" role="tablist" aria-label={label} ref={listRef} onKeyDown={handleKeyDown}>
      {tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          id={`${id}-${tab.id}`}
          className="tab"
          aria-selected={tab.id === selected}
          tabIndex={tab.id === selected ? 0 : -1}
          onClick={() => onSelect(tab.id)}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

/** Pass `focusable` when the panel has no controls of its own to focus. */
export function TabPanel({ id, tab, focusable = false, children }) {
  return (
    <div role="tabpanel" aria-labelledby={`${id}-${tab}`} tabIndex={focusable ? 0 : undefined}>
      {children}
    </div>
  );
}
