import React, { useMemo, useState } from 'react';
import { Activity, BarChart3, Clock3, FileText, HeartPulse, TrendingUp } from 'lucide-react';
import './DashboardVisuals.css';

const EMOTIONS = ['joy', 'sadness', 'love', 'anger', 'fear', 'surprise'];
const EMOTION_COLORS = {
  joy: '#16a36a', sadness: '#3285c7', love: '#d86b9b',
  anger: '#ed9b16', fear: '#43a6d8', surprise: '#8766c5',
};
const INPUT_COLORS = ['#169b68', '#3186c8', '#f0a000', '#8b6ac8'];
const DAY_MS = 86400000;

function getDate(item) {
  const raw = item?.created_at || item?.createdAt || item?.timestamp || item?.date;
  if (!raw) return null;
  const date = new Date(raw);
  return Number.isNaN(date.getTime()) ? null : date;
}
function getDominantEmotion(item) {
  const raw = item?.predicted_emotions ?? item?.dominant_emotion ?? item?.emotion;
  if (Array.isArray(raw)) return String(raw[0] || '').toLowerCase();
  return String(raw || '').toLowerCase();
}
function getInputType(item) {
  const raw = String(item?.source || item?.input_type || item?.inputType || item?.file_type || item?.filename || '').toLowerCase();
  if (raw.includes('csv')) return 'CSV file';
  if (raw.includes('txt') || raw.includes('text file')) return 'TXT file';
  if (raw === 'text' || raw.includes('typed')) return 'Typed text';
  return 'Unspecified';
}
function formatDuration(seconds) {
  const mins = Math.round(seconds / 60);
  if (mins < 60) return `${mins} min`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}
function dateKey(date) {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function shortDay(date) { return date.toLocaleDateString(undefined, { weekday: 'short' }); }

function EmptyChart({ children = 'Your chart will appear when more analysis records are saved.' }) {
  return <div className="dv-empty"><BarChart3 size={22} /><span>{children}</span></div>;
}

function BarChart({ data, valueKey = 'value', color = '#169b68', valueLabel = 'Analyses', suffix = '' }) {
  const max = Math.max(1, ...data.map((d) => Number(d[valueKey] || 0)));
  const chartHeight = 190;
  const chartWidth = 620;
  const left = 38;
  const right = 12;
  const top = 15;
  const bottom = 34;
  const innerW = chartWidth - left - right;
  const innerH = chartHeight - top - bottom;
  const slot = innerW / Math.max(data.length, 1);
  const barW = Math.min(42, slot * 0.58);
  return (
    <div className="dv-chart-scroll">
      <svg className="dv-svg" viewBox={`0 0 ${chartWidth} ${chartHeight}`} role="img" aria-label={`${valueLabel} bar chart`}>
        {[0, 0.25, 0.5, 0.75, 1].map((f) => {
          const y = top + innerH * f;
          return <g key={f}><line x1={left} x2={chartWidth - right} y1={y} y2={y} className="dv-gridline"/><text x={left - 9} y={y + 4} textAnchor="end" className="dv-axis-text">{Math.round(max * (1 - f))}</text></g>;
        })}
        {data.map((d, i) => {
          const value = Number(d[valueKey] || 0);
          const h = (value / max) * innerH;
          const x = left + slot * i + (slot - barW) / 2;
          const y = top + innerH - h;
          return <g key={`${d.label}-${i}`}><rect x={x} y={y} width={barW} height={Math.max(0, h)} rx="5" fill={d.color || color} className="dv-bar"><title>{`${d.label}: ${value}${suffix}`}</title></rect><text x={x + barW / 2} y={chartHeight - 10} textAnchor="middle" className="dv-axis-text">{d.label}</text>{value > 0 && <text x={x + barW / 2} y={Math.max(11, y - 6)} textAnchor="middle" className="dv-value-text">{value}{suffix}</text>}</g>;
        })}
      </svg>
    </div>
  );
}

function LineChart({ series, labels }) {
  const width = 700, height = 235, left = 42, right = 16, top = 18, bottom = 35;
  const innerW = width - left - right, innerH = height - top - bottom;
  const all = series.flatMap((s) => s.values);
  const max = Math.max(1, ...all);
  const xAt = (i) => left + (labels.length <= 1 ? innerW / 2 : (i / (labels.length - 1)) * innerW);
  const yAt = (v) => top + innerH - (v / max) * innerH;
  return <div className="dv-chart-scroll"><svg className="dv-svg dv-line-svg" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Emotion trend line chart">
    {[0, .25, .5, .75, 1].map((f) => { const y = top + innerH * f; return <g key={f}><line x1={left} x2={width - right} y1={y} y2={y} className="dv-gridline"/><text x={left - 9} y={y + 4} textAnchor="end" className="dv-axis-text">{Math.round(max * (1 - f))}</text></g>; })}
    {series.map((s) => {
      const points = s.values.map((v, i) => `${xAt(i)},${yAt(v)}`).join(' ');
      return <g key={s.name}><polyline points={points} fill="none" stroke={s.color} strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round"/>{s.values.map((v, i) => <circle key={i} cx={xAt(i)} cy={yAt(v)} r="3.7" fill={s.color}><title>{`${labels[i]} · ${s.name}: ${v}`}</title></circle>)}</g>;
    })}
    {labels.map((label, i) => <text key={`${label}-${i}`} x={xAt(i)} y={height - 10} textAnchor="middle" className="dv-axis-text">{label}</text>)}
  </svg></div>;
}

function DonutChart({ items, total }) {
  if (!total) return <EmptyChart />;
  let cursor = 0;
  const segments = items.filter((x) => x.value > 0).map((item) => {
    const start = cursor; cursor += (item.value / total) * 100;
    return `${item.color} ${start}% ${cursor}%`;
  });
  return <div className="dv-donut-layout"><div className="dv-donut" style={{ background: `conic-gradient(${segments.join(', ')})` }}><div className="dv-donut-hole"><strong>{total}</strong><span>saved runs</span></div></div><div className="dv-legend">{items.map((item) => <div className="dv-legend-row" key={item.label}><i style={{ background: item.color }} /><span>{item.label}</span><b>{total ? Math.round(item.value / total * 100) : 0}%</b><small>{item.value}</small></div>)}</div></div>;
}

export default function DashboardVisuals({ history = [], emotionHistory = [], screenTimeData = {} }) {
  const [range, setRange] = useState('7D');
  const allRecords = useMemo(() => [
    ...history.map((item) => ({ ...item, _kind: 'sentiment' })),
    ...emotionHistory.map((item) => ({ ...item, _kind: 'emotion' })),
  ], [history, emotionHistory]);

  const earliestTimestamp = allRecords.map(getDate).filter(Boolean).reduce((min, d) => Math.min(min, d.getTime()), Date.now());
  const rangeDays = range === '7D' ? 7 : range === '30D' ? 30 : range === '90D' ? 90 : Math.max(7, Math.min(365, Math.ceil((Date.now() - earliestTimestamp) / DAY_MS) + 1));
  const cutoff = range === 'All' ? null : new Date(Date.now() - (rangeDays - 1) * DAY_MS);
  const filtered = allRecords.filter((item) => {
    const date = getDate(item);
    return date && (!cutoff || date >= new Date(cutoff.getFullYear(), cutoff.getMonth(), cutoff.getDate()));
  });

  const daily = useMemo(() => {
    const days = rangeDays || 30;
    return Array.from({ length: days }, (_, index) => {
      const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (days - 1 - index));
      const key = dateKey(d);
      return { key, label: days > 14 ? `${d.getDate()}/${d.getMonth() + 1}` : shortDay(d), date: d };
    });
  }, [rangeDays]);

  const frequencyData = daily.map((day) => ({ label: day.label, value: filtered.filter((item) => { const d = getDate(item); return d && dateKey(d) === day.key; }).length }));
  const screenTimeDays = Array.from({ length: 7 }, (_, i) => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - (6 - i)); const key = d.toISOString().slice(0, 10); return { label: shortDay(d), value: Math.round(Number(screenTimeData?.[key] || 0) / 60) }; });
  const totalMinutes = screenTimeDays.reduce((sum, d) => sum + d.value, 0);

  const inputCounts = allRecords.reduce((acc, item) => { const type = getInputType(item); acc[type] = (acc[type] || 0) + 1; return acc; }, {});
  const inputData = ['Typed text', 'TXT file', 'CSV file', 'Unspecified'].filter((key) => inputCounts[key]).map((label, i) => ({ label, value: inputCounts[label], color: INPUT_COLORS[i % INPUT_COLORS.length] }));

  const emotionCounts = EMOTIONS.map((emotion) => ({ label: emotion[0].toUpperCase() + emotion.slice(1), value: emotionHistory.filter((item) => getDominantEmotion(item) === emotion).length, color: EMOTION_COLORS[emotion] }));
  const emotionSeries = EMOTIONS.map((emotion) => ({ name: emotion, color: EMOTION_COLORS[emotion], values: daily.map((day) => filtered.filter((item) => item._kind === 'emotion' && getDominantEmotion(item) === emotion && getDate(item) && dateKey(getDate(item)) === day.key).length) })).filter((s) => s.values.some((v) => v > 0));
  const totalEmotionRuns = emotionCounts.reduce((sum, x) => sum + x.value, 0);
  const recent = [...allRecords].sort((a, b) => (getDate(b)?.getTime() || 0) - (getDate(a)?.getTime() || 0)).slice(0, 5);

  return <section className="dashboard-visuals">
    <div className="dv-section-heading"><div><span className="dv-eyebrow">YOUR PERSONAL ANALYTICS</span><h2>Activity & emotional insights</h2><p>Explore your saved analyses and active time in EmotiSense.</p></div><div className="dv-range" aria-label="Chart date range">{['7D', '30D', '90D', 'All'].map((r) => <button key={r} className={range === r ? 'active' : ''} onClick={() => setRange(r)}>{r}</button>)}</div></div>

    <div className="dv-top-grid">
      <article className="dv-card dv-wide"><div className="dv-card-head"><div><span className="dv-eyebrow">ANALYSIS ACTIVITY</span><h3>Analysis frequency</h3><p>Saved analyses by day</p></div><span className="dv-icon"><TrendingUp size={19}/></span></div>
        {filtered.length ? <BarChart data={frequencyData} valueLabel="Saved analyses"/> : <EmptyChart children="No dated analysis records found for this period."/>}
      </article>
      <article className="dv-card"><div className="dv-card-head"><div><span className="dv-eyebrow">DIGITAL ROUTINE</span><h3>Screen time</h3><p>Active time in this browser tab · last 7 days</p></div><span className="dv-icon"><Clock3 size={19}/></span></div><div className="dv-total-time">{formatDuration(totalMinutes * 60)}</div><div className="dv-small-note">Total active EmotiSense time</div><BarChart data={screenTimeDays} valueLabel="Active minutes" suffix="m" color="#3285c7"/><p className="dv-footnote">Tracked locally while this tab is visible. Stored in this browser, not sent to the backend.</p></article>
    </div>

    <div className="dv-two-grid">
      <article className="dv-card"><div className="dv-card-head"><div><span className="dv-eyebrow">UPLOAD BREAKDOWN</span><h3>Rows analysed by input type</h3><p>Based on source information saved with records</p></div><span className="dv-icon"><FileText size={19}/></span></div>{inputData.length ? <BarChart data={inputData} valueLabel="Records"/> : <EmptyChart children="Input source is not recorded in the available history."/>}</article>
      <article className="dv-card"><div className="dv-card-head"><div><span className="dv-eyebrow">EMOTION DISTRIBUTION</span><h3>All saved runs: emotions</h3><p>Dominant emotion in saved emotion analyses</p></div><span className="dv-icon"><HeartPulse size={19}/></span></div><DonutChart items={emotionCounts} total={totalEmotionRuns}/></article>
    </div>

    <article className="dv-card dv-full"><div className="dv-card-head"><div><span className="dv-eyebrow">EMOTIONAL PATTERNS</span><h3>Top emotions over time</h3><p>Daily count of saved emotion analyses by dominant label</p></div><span className="dv-icon"><Activity size={19}/></span></div>{emotionSeries.length ? <><LineChart series={emotionSeries} labels={daily.map((d) => d.label)}/><div className="dv-series-legend">{emotionSeries.map((s) => <span key={s.name}><i style={{background:s.color}}/>{s.name}</span>)}</div></> : <EmptyChart children="Emotion trends will appear after you save emotion analyses with timestamps."/>}</article>

    <article className="dv-card dv-full"><div className="dv-card-head"><div><span className="dv-eyebrow">LATEST RECORDS</span><h3>Recent activity</h3><p>Latest saved analysis entries</p></div><span className="dv-icon"><Activity size={19}/></span></div>{recent.length ? <div className="dv-recent-list">{recent.map((item, i) => <div className="dv-recent-row" key={`${item._kind}-${item.id ?? i}`}><span className={`dv-recent-dot ${item._kind}`}/><div><b>{item._kind === 'emotion' ? `Emotion · ${getDominantEmotion(item) || 'Unknown'}` : `Sentiment · ${item.sentiment || 'Unknown'}`}</b><small>{(item.original_text || 'Saved analysis').slice(0, 90)}</small></div><time>{getDate(item)?.toLocaleDateString() || 'Date unavailable'}</time></div>)}</div> : <EmptyChart children="No saved analysis activity yet."/>}</article>
  </section>;
}
