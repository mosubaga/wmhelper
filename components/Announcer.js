import { useEffect, useRef, useState } from 'react';

/**
 * Tells screen readers when `message` changes, once typing has settled.
 * The message present on first render is not announced.
 */
export default function Announcer({ message = '' }) {
  const [text, setText] = useState('');
  const last = useRef(message);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (message === last.current) return;
      last.current = message;
      setText(message);
    }, 700);
    return () => clearTimeout(timer);
  }, [message]);

  return <p className="visually-hidden" role="status">{text}</p>;
}
