import { useEffect, useMemo, useRef, useState } from 'react';
import Head from 'next/head';
import Announcer from '../components/Announcer';
import Field from '../components/Field';
import { TabList, TabPanel } from '../components/Tabs';

const TABS = [
  { id: 'loan', label: 'Loan Calculator' },
  { id: 'investment', label: 'Investment Growth' },
  { id: 'unit', label: 'Unit Converter' },
];

export default function Applications() {
  const [activeTab, setActiveTab] = useState('loan');

  return (
    <>
      <Head>
        <title>Real-World Applications - MathHelper</title>
        <meta name="description" content="Loan calculator and investment growth calculator." />
      </Head>

      <div className="page-header">
        <h1>Real-World <span>Applications</span></h1>
        <p>Practical financial calculations powered by simple arithmetic.</p>
      </div>

      <TabList id="app" label="Calculators" tabs={TABS} selected={activeTab} onSelect={setActiveTab} />

      <TabPanel id="app" tab={activeTab}>
        {activeTab === 'loan' && <LoanCalculator />}
        {activeTab === 'investment' && <InvestmentCalculator />}
        {activeTab === 'unit' && <UnitConverter />}
      </TabPanel>
    </>
  );
}

function LoanCalculator() {
  const [principal, setPrincipal] = useState('100000');
  const [rate, setRate] = useState('5');
  const [years, setYears] = useState('30');
  const plotRef = useRef(null);
  const [Plotly, setPlotly] = useState(null);

  useEffect(() => {
    import('plotly.js-cartesian-dist-min').then((module) => {
      setPlotly(module.default);
    });

    const plotElement = plotRef.current;
    return () => {
      if (plotElement) {
        import('plotly.js-cartesian-dist-min').then((m) => m.default.purge(plotElement));
      }
    };
  }, []);

  const result = useMemo(() => {
    const principalNum = parseFloat(principal) || 0;
    const rateNum = parseFloat(rate) || 0;
    const yearsNum = parseFloat(years) || 0;

    if (principalNum <= 0 || rateNum <= 0 || yearsNum <= 0) {
      return null;
    }

    const monthlyRate = rateNum / 100 / 12;
    const months = yearsNum * 12;
    const monthlyPayment = principalNum * monthlyRate * Math.pow(1 + monthlyRate, months)
      / (Math.pow(1 + monthlyRate, months) - 1);
    const totalPaid = monthlyPayment * months;
    const totalInterest = totalPaid - principalNum;
    const balances = [];
    let balance = principalNum;

    for (let month = 0; month <= months; month++) {
      balances.push(balance);
      if (month < months) {
        const principalPayment = monthlyPayment - balance * monthlyRate;
        balance -= principalPayment;
      }
    }

    return {
      monthlyPayment: monthlyPayment.toFixed(2),
      totalPaid: totalPaid.toFixed(2),
      totalInterest: totalInterest.toFixed(2),
      balances,
    };
  }, [principal, rate, years]);

  useEffect(() => {
    if (!Plotly || !plotRef.current || !result) return;

    const trace = {
      x: result.balances.map((_, index) => index),
      y: result.balances,
      type: 'scatter',
      mode: 'lines',
      fill: 'tozeroy',
      fillcolor: 'rgba(232,137,154,0.35)',
      line: { color: '#D9647A', width: 2.5 },
      name: 'Remaining Balance',
    };

    Plotly.react(
      plotRef.current,
      [trace],
      {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(255,255,255,0.9)',
        font: { family: 'Noto Sans JP, sans-serif', color: '#3D2B35' },
        margin: { t: 30, r: 30, b: 50, l: 70 },
        xaxis: { title: 'Month', gridcolor: 'rgba(200,200,200,0.4)', zerolinecolor: 'rgba(100,100,100,0.5)' },
        yaxis: { title: 'Balance ($)', gridcolor: 'rgba(200,200,200,0.4)', zerolinecolor: 'rgba(100,100,100,0.5)' },
      },
      { responsive: true }
    );
  }, [Plotly, result]);

  return (
    <div className="grid-2">
      <div className="sakura-card">
        <Field
          label="Principal ($)"
          type="text"
          inputMode="decimal"
          value={principal}
          onChange={(e) => setPrincipal(e.target.value)}
        />

        <Field
          label="Annual Interest Rate (%)"
          type="text"
          inputMode="decimal"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />

        <Field
          label="Loan Term (years)"
          type="text"
          inputMode="decimal"
          value={years}
          onChange={(e) => setYears(e.target.value)}
        />

        <Announcer message={result ? `Monthly payment: $${result.monthlyPayment}. Total interest: $${result.totalInterest}.` : 'Enter values above zero.'} />
        {result && (
          <div style={{ marginTop: '1.5rem' }}>
            <hr className="sakura-divider" />
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div className="sakura-label">Monthly Payment</div>
                <div className="result-display" style={{ fontSize: '1.5rem', minHeight: 'auto', padding: '1rem' }}>
                  ${result.monthlyPayment}
                </div>
              </div>

              <div className="grid-2" style={{ gap: '1rem' }}>
                <div>
                  <div className="sakura-label">Total Paid</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 500 }}>${result.totalPaid}</div>
                </div>
                <div>
                  <div className="sakura-label">Total Interest</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 500, color: '#b03030' }}>${result.totalInterest}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="sakura-card">
        <h2 className="sakura-heading sakura-heading-sm mb-2">Amortization Chart</h2>
        <figure>
          <div className="plot-container" ref={plotRef}>
            {!result && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '300px',
                color: 'var(--s-ink-soft)',
              }}>
                Enter loan details to see the amortization chart.
              </div>
            )}
          </div>
          <figcaption className="visually-hidden">
            {result && `Line graph. The balance falls from $${result.balances[0].toFixed(2)} to zero over ${result.balances.length - 1} months.`}
          </figcaption>
        </figure>
      </div>
    </div>
  );
}

function InvestmentCalculator() {
  const [initial, setInitial] = useState('10000');
  const [annualContribution, setAnnualContribution] = useState('5000');
  const [rate, setRate] = useState('7');
  const [years, setYears] = useState('20');
  const plotRef = useRef(null);
  const [Plotly, setPlotly] = useState(null);

  useEffect(() => {
    import('plotly.js-cartesian-dist-min').then((module) => {
      setPlotly(module.default);
    });

    const plotElement = plotRef.current;
    return () => {
      if (plotElement) {
        import('plotly.js-cartesian-dist-min').then((m) => m.default.purge(plotElement));
      }
    };
  }, []);

  const result = useMemo(() => {
    const initialNum = parseFloat(initial) || 0;
    const annualContributionNum = parseFloat(annualContribution) || 0;
    const rateNum = parseFloat(rate) || 0;
    const yearsNum = parseInt(years) || 0;

    if (initialNum < 0 || annualContributionNum < 0 || rateNum <= -100 || yearsNum <= 0) return null;

    const annualRate = rateNum / 100;
    const values = [initialNum];
    let balance = initialNum;

    for (let year = 1; year <= yearsNum; year++) {
      balance = balance * (1 + annualRate) + annualContributionNum;
      values.push(balance);
    }

    const totalContributions = initialNum + annualContributionNum * yearsNum;
    const totalGain = values[yearsNum] - totalContributions;

    return {
      finalValue: values[yearsNum].toFixed(2),
      totalContributions: totalContributions.toFixed(2),
      totalGain: totalGain.toFixed(2),
      values,
    };
  }, [initial, annualContribution, rate, years]);

  const formattedGain = result
    ? `${Number(result.totalGain) >= 0 ? '+' : '-'}$${Math.abs(Number(result.totalGain)).toFixed(2)}`
    : null;

  useEffect(() => {
    if (!Plotly || !plotRef.current || !result) return;

    const trace = {
      x: result.values.map((_, index) => index),
      y: result.values,
      type: 'scatter',
      mode: 'lines',
      fill: 'tozeroy',
      fillcolor: 'rgba(139,107,177,0.35)',
      line: { color: '#7854A0', width: 2.5 },
      name: 'Portfolio Value',
    };

    Plotly.react(
      plotRef.current,
      [trace],
      {
        paper_bgcolor: 'rgba(0,0,0,0)',
        plot_bgcolor: 'rgba(255,255,255,0.9)',
        font: { family: 'Noto Sans JP, sans-serif', color: '#3D2B35' },
        margin: { t: 30, r: 30, b: 50, l: 70 },
        xaxis: { title: 'Year', gridcolor: 'rgba(200,200,200,0.4)', zerolinecolor: 'rgba(100,100,100,0.5)' },
        yaxis: { title: 'Value ($)', gridcolor: 'rgba(200,200,200,0.4)', zerolinecolor: 'rgba(100,100,100,0.5)' },
      },
      { responsive: true }
    );
  }, [Plotly, result]);

  return (
    <div className="grid-2">
      <div className="sakura-card">
        <Field
          label="Initial Investment ($)"
          type="text"
          inputMode="decimal"
          value={initial}
          onChange={(e) => setInitial(e.target.value)}
        />

        <Field
          label="Annual Contribution ($)"
          type="text"
          inputMode="decimal"
          value={annualContribution}
          onChange={(e) => setAnnualContribution(e.target.value)}
        />

        <Field
          label="Annual Return Rate (%)"
          type="text"
          inputMode="decimal"
          value={rate}
          onChange={(e) => setRate(e.target.value)}
        />

        <Field
          label="Time Horizon (years)"
          type="text"
          inputMode="decimal"
          value={years}
          onChange={(e) => setYears(e.target.value)}
        />

        <Announcer message={result ? `Final value: $${result.finalValue}. Growth: ${formattedGain}.` : 'Enter a valid amount, rate and number of years.'} />
        {result && (
          <div style={{ marginTop: '1.5rem' }}>
            <hr className="sakura-divider" />
            <div style={{ display: 'grid', gap: '1rem' }}>
              <div>
                <div className="sakura-label">Final Value</div>
                <div className="result-display" style={{ fontSize: '1.5rem', minHeight: 'auto', padding: '1rem' }}>
                  ${result.finalValue}
                </div>
              </div>

              <div className="grid-2" style={{ gap: '1rem' }}>
                <div>
                  <div className="sakura-label">Total Contributions</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 500 }}>${result.totalContributions}</div>
                </div>
                <div>
                  <div className="sakura-label">Investment Growth</div>
                  <div style={{ fontSize: '1.1rem', fontWeight: 500, color: '#3a7548' }}>{formattedGain}</div>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="sakura-card">
        <h2 className="sakura-heading sakura-heading-sm mb-2">Growth Curve</h2>
        <figure>
          <div className="plot-container" ref={plotRef}>
            {!result && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                height: '300px',
                color: 'var(--s-ink-soft)',
              }}>
                Enter investment details to see the growth curve.
              </div>
            )}
          </div>
          <figcaption className="visually-hidden">
            {result && `Line graph. The value goes from $${result.values[0].toFixed(2)} to $${result.finalValue} over ${result.values.length - 1} years.`}
          </figcaption>
        </figure>
      </div>
    </div>
  );
}

function ConverterCard({ label1, label2, toSecond, toFirst, formula }) {
  const [firstValue, setFirstValue] = useState('');
  const [secondValue, setSecondValue] = useState('');

  const updateFirst = (value) => {
    setFirstValue(value);
    const numberValue = parseFloat(value);
    setSecondValue(value === '' || isNaN(numberValue) ? '' : String(parseFloat(toSecond(numberValue).toFixed(6))));
  };

  const updateSecond = (value) => {
    setSecondValue(value);
    const numberValue = parseFloat(value);
    setFirstValue(value === '' || isNaN(numberValue) ? '' : String(parseFloat(toFirst(numberValue).toFixed(6))));
  };

  return (
    <div>
      <Field
        label={label1}
        type="text"
        inputMode="decimal"
        value={firstValue}
        onChange={(e) => updateFirst(e.target.value)}
        placeholder={`Enter ${label1}`}
      />

      <div style={{ textAlign: 'center', fontSize: '1.5rem', color: 'var(--s-ink-soft)', marginBottom: '1rem' }} aria-hidden="true">
        ⇅
      </div>

      <Field
        label={label2}
        type="text"
        inputMode="decimal"
        value={secondValue}
        onChange={(e) => updateSecond(e.target.value)}
        placeholder={`Enter ${label2}`}
      />

      <div style={{ fontSize: '0.8rem', color: 'var(--s-ink-soft)' }}>
        {formula}
      </div>
      <Announcer message={firstValue && secondValue ? `${firstValue} ${label1} is ${secondValue} ${label2}` : ''} />
    </div>
  );
}

function UnitConverter() {
  const converters = [
    {
      title: 'Temperature',
      label1: 'Celsius (°C)',
      label2: 'Fahrenheit (°F)',
      toSecond: (value) => value * 9 / 5 + 32,
      toFirst: (value) => (value - 32) * 5 / 9,
      formula: '°C = (°F - 32) x 5/9  |  °F = °C x 9/5 + 32',
    },
    {
      title: 'Volume',
      label1: 'Gallons (gal)',
      label2: 'Liters (L)',
      toSecond: (value) => value * 3.785411784,
      toFirst: (value) => value / 3.785411784,
      formula: '1 gal = 3.785411784 L',
    },
    {
      title: 'Distance',
      label1: 'Miles (mi)',
      label2: 'Kilometers (km)',
      toSecond: (value) => value * 1.609344,
      toFirst: (value) => value / 1.609344,
      formula: '1 mi = 1.609344 km',
    },
    {
      title: 'Mass',
      label1: 'Pounds (lb)',
      label2: 'Kilograms (kg)',
      toSecond: (value) => value * 0.45359237,
      toFirst: (value) => value / 0.45359237,
      formula: '1 lb = 0.45359237 kg',
    },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '1.5rem' }}>
      {converters.map((converter) => (
        <div key={converter.title} className="sakura-card">
          <h2 className="sakura-heading sakura-heading-sm mb-2">{converter.title}</h2>
          <ConverterCard
            label1={converter.label1}
            label2={converter.label2}
            toSecond={converter.toSecond}
            toFirst={converter.toFirst}
            formula={converter.formula}
          />
        </div>
      ))}
    </div>
  );
}
