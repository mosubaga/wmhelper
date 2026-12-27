import { useState } from 'react';

// Values are mathjs unit names. Full names are used where possible, because a
// variable called "m" or "g" would otherwise take the place of the unit.
const CATEGORIES = {
  Length: ['kilometer', 'meter', 'centimeter', 'millimeter', 'mile', 'yard', 'foot', 'inch'],
  Mass: ['kilogram', 'gram', 'milligram', 'pound', 'ounce'],
  Temperature: [['degC', '°C'], ['degF', '°F'], 'kelvin'],
  Volume: ['liter', 'milliliter', 'gallon', 'pint', 'cup', 'tablespoon', 'teaspoon'],
  Area: [['m2', 'm²'], ['sqft', 'ft²'], 'acre', 'hectare'],
  Speed: [['kilometer/hour', 'km/h'], ['mile/hour', 'mph'], ['meter/second', 'm/s']],
  Time: ['second', 'minute', 'hour', 'day', 'week', 'year'],
};

const unitsOf = (category) => CATEGORIES[category].map((u) => (Array.isArray(u) ? u : [u, u]));

export default function UnitConverter({ onConvert }) {
  const [category, setCategory] = useState('Length');
  const [amount, setAmount] = useState('1');
  const [from, setFrom] = useState('kilometer');
  const [to, setTo] = useState('mile');

  const units = unitsOf(category);

  const changeCategory = (next) => {
    const [first, second] = unitsOf(next);
    setCategory(next);
    setFrom(first[0]);
    setTo(second[0]);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (amount.trim()) onConvert(`${amount} ${from} to ${to}`);
  };

  const renderSelect = (id, label, value, onChange, options) => (
    <div>
      <label className="sakura-label" htmlFor={id}>{label}</label>
      <select id={id} className="sakura-select" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map(([option, text]) => <option key={option} value={option}>{text}</option>)}
      </select>
    </div>
  );

  return (
    <div className="sakura-card mt-3">
      <h2 className="sakura-heading sakura-heading-sm mb-2">Unit conversion</h2>
      <form className="calc-converter" onSubmit={handleSubmit}>
        {renderSelect('unit-category', 'Type', category, changeCategory, Object.keys(CATEGORIES).map((c) => [c, c]))}
        <div>
          <label className="sakura-label" htmlFor="unit-amount">Amount</label>
          <input
            id="unit-amount"
            type="number"
            step="any"
            required
            className="sakura-input"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        {renderSelect('unit-from', 'From', from, setFrom, units)}
        {renderSelect('unit-to', 'To', to, setTo, units)}
        <button type="submit" className="sakura-btn sakura-btn-violet">Convert</button>
      </form>
    </div>
  );
}
