import { useId } from 'react';

/** A text or number input with a label that is properly tied to it. */
export default function Field({ label, className = 'mb-3', inputClassName = '', ...inputProps }) {
  const id = useId();
  return (
    <div className={className}>
      <label className="sakura-label" htmlFor={id}>{label}</label>
      <input id={id} className={`sakura-input ${inputClassName}`} {...inputProps} />
    </div>
  );
}
