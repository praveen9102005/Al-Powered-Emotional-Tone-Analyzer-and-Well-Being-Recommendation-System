  import React, { useEffect, useRef, useState } from 'react';
  import {
    Activity,
    Gauge,
    Play,
    RotateCcw,
    ArrowRight,
    BarChart3,
    Clock3,
    FileUp,
    LayoutDashboard,
    TrendingUp,
    Brain,
    Check,
    CircleHelp,
    FileText,
    Heart,
    History,
    LogOut,
    Search,
    Download,
    Trash2,
    UserRound,
    Save,
    Menu,
    MessageSquareText,
    ShieldCheck,
    Sparkles,
    UploadCloud,
    UserPlus,
    X,
  } from 'lucide-react';
  import Papa from 'papaparse';
  import { api } from './api';
  import DashboardVisuals from './DashboardVisuals';
  import AdminPortal from './AdminPortal';

  const initialResult = null;

  const MODEL_METRICS = [
    { label: 'Accuracy', value: 92.6, display: '92.60%', color: '#6366f1' },
    { label: 'Macro Precision', value: 89.08, display: '89.08%', color: '#06b6d4' },
    { label: 'Macro Recall', value: 86.40, display: '86.40%', color: '#f59e0b' },
    { label: 'Macro F1', value: 87.55, display: '87.55%', color: '#ec4899' },
  ];

  const EMOTION_LABELS = ['joy', 'sadness', 'love', 'anger', 'fear', 'surprise'];

  function readScreenTime() {
    try {
      return JSON.parse(localStorage.getItem('emotisense_active_time') || '{}');
    } catch {
      return {};
    }
  }

  function ScreenTimeFrequencyChart({ secondsByDay }) {
    const maxSeconds = Math.max(3600, ...secondsByDay.map((day) => day.seconds));
    const totalSeconds = secondsByDay.reduce((sum, day) => sum + day.seconds, 0);
    const formatDuration = (seconds) => {
      const minutes = Math.round(seconds / 60);
      if (minutes < 60) return `${minutes} min`;
      return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
    };
    return (
      <section className="dashboard-card screen-time-card">
        <div className="dashboard-card-heading">
          <div><span className="eyebrow">YOUR DIGITAL ROUTINE</span><h2>Screen time frequency</h2></div>
          <span className="dashboard-heading-icon"><Clock3 size={19} /></span>
        </div>
        <div className="screen-time-summary"><strong>{formatDuration(totalSeconds)}</strong><span>Active time across the last 7 days</span></div>
        <div className="screen-time-chart" role="img" aria-label="Active screen time per day over the last seven days">
          {secondsByDay.map((day) => (
            <div className="screen-time-bar-column" key={day.key}>
              <span className="screen-time-bar-value">{day.seconds ? formatDuration(day.seconds) : '—'}</span>
              <div className="screen-time-bar-track"><i style={{ height: `${Math.max(day.seconds ? 5 : 0, (day.seconds / maxSeconds) * 100)}%` }} /></div>
              <span className="screen-time-day">{day.label}</span>
            </div>
          ))}
        </div>
        <p className="screen-time-footnote">Measured locally while this EmotiSense tab is visible and active. Time is stored only in this browser; it is not sent to the backend.</p>
      </section>
    );
  }

  function ModelEvaluationMetrics() {
    const pie = `conic-gradient(${MODEL_METRICS.map((m, i) => `${m.color} ${i * 25}% ${(i + 1) * 25}%`).join(', ')})`;
    return (
      <section className="model-metrics-card">
        <div className="model-metrics-heading"><div><span className="eyebrow">DISTILBERT · DAIR.AI</span><h3>Model Evaluation Metrics</h3><p>Performance on the 2,000-sample test dataset</p></div><span className="model-metrics-badge">3 epochs</span></div>
        <div className="metrics-pie-layout">
          <div className="metrics-donut" style={{ background: pie }} role="img" aria-label="Four model evaluation metrics shown as a four-colour doughnut chart"><div className="metrics-donut-center"><strong>4</strong><span>metrics</span></div></div>
          <div className="metrics-pie-legend">{MODEL_METRICS.map(metric => <div className="metrics-legend-item" key={metric.label}><span className="metrics-legend-dot" style={{background:metric.color}}/><span>{metric.label}</span><strong>{metric.display}</strong></div>)}</div>
        </div>
        <div className="metrics-loss-row"><span><i/>Test Loss</span><strong>0.2307</strong><small>Lower is better</small></div>
        <p className="model-metrics-note">Each coloured segment represents one evaluation metric. These are test-set results, not individual prediction confidence.</p>
      </section>
    );
  }

  function printHistoryReport(sentimentRows, emotionRows) {
    const esc = (value) => String(value ?? '').replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const rows = [
      ...sentimentRows.map((item) => ({ type: 'Sentiment', date: item.created_at, text: item.original_text, result: item.sentiment, score: item.compound })),
      ...emotionRows.map((item) => ({ type: 'Emotion', date: item.created_at, text: item.original_text, result: (item.predicted_emotions || []).join(', '), score: '' })),
    ];
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>MoodMentor History Report</title>
      <style>body{font:12px Arial,sans-serif;color:#17233c;padding:28px}h1{font-size:22px}p{color:#64748b}
      table{width:100%;border-collapse:collapse;margin-top:20px}th,td{border:1px solid #dbe2ee;padding:8px;text-align:left;vertical-align:top}
      th{background:#f1f5fb}td{overflow-wrap:anywhere}.meta{font-size:10px;color:#64748b}@media print{button{display:none}}</style></head>
      <body><h1>MoodMentor – Analysis History</h1><p>Generated ${esc(new Date().toLocaleString())} · ${rows.length} records</p>
      <table><thead><tr><th>Type</th><th>Date</th><th>Input text</th><th>Result</th><th>Score</th></tr></thead><tbody>
      ${rows.map(r => `<tr><td>${esc(r.type)}</td><td>${esc(r.date ? new Date(r.date).toLocaleString() : '')}</td><td>${esc(r.text)}</td><td>${esc(r.result)}</td><td>${esc(r.score)}</td></tr>`).join('')}
      </tbody></table><p class="meta">Predictions are estimates and are not a clinical diagnosis.</p><script>window.onload=()=>window.print()</script></body></html>`;
    const reportWindow = window.open('', '_blank');
    if (!reportWindow) { alert('Allow pop-ups to generate the PDF report.'); return; }
    reportWindow.document.open(); reportWindow.document.write(html); reportWindow.document.close();
  }

  function App() {
    const [page, setPage] = useState('home');
    const [authMode, setAuthMode] = useState('login');
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');

    const [user, setUser] = useState(() => {
      try {
        return JSON.parse(localStorage.getItem('mm_user'));
      } catch {
        return null;
      }
    });

    const [token, setToken] = useState(
      () => localStorage.getItem('mm_token') || ''
    );

    const [text, setText] = useState(
      'I had a challenging morning, but I am proud that I stayed patient and finished my work.'
    );

    const textareaRef = useRef(null);
    const [result, setResult] = useState(initialResult);
    const [analysisMode, setAnalysisMode] = useState('sentiment');
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [notice, setNotice] = useState('');
    const [history, setHistory] = useState([]);
    const [emotionHistory, setEmotionHistory] = useState([]);
    const [historyType, setHistoryType] = useState('all');
    const [deletingHistoryId, setDeletingHistoryId] = useState(null);
    const [historySearch, setHistorySearch] = useState('');
    const [historySentiment, setHistorySentiment] = useState('all');
    const [profileName, setProfileName] = useState('');
    const [profileEmail, setProfileEmail] = useState('');
    const [profileBusy, setProfileBusy] = useState(false);
    const [batchRows, setBatchRows] = useState([]);
    const [batchResults, setBatchResults] = useState([]);
    const [batchProgress, setBatchProgress] = useState(null);
    const [batchRecommendations, setBatchRecommendations] = useState([]);
    const [batchRecommendationBusy, setBatchRecommendationBusy] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);
    const [screenTimeData, setScreenTimeData] = useState(readScreenTime);
    const [recommendations, setRecommendations] = useState([]);
    const [recommendationAnalytics, setRecommendationAnalytics] = useState(null);
    const [recommendationBusy, setRecommendationBusy] = useState(false);
    const [recommendationError, setRecommendationError] = useState('');
    const [recommendationNotice, setRecommendationNotice] = useState('');
    const [benchmarkCount, setBenchmarkCount] = useState(500);
    const [benchmarkBusy, setBenchmarkBusy] = useState(false);
    const [benchmarkResult, setBenchmarkResult] = useState(null);
    const [benchmarkError, setBenchmarkError] = useState('');

    useEffect(() => {
      const recordActiveTime = () => {
        if (document.visibilityState !== 'visible') return;
        const key = new Date().toISOString().slice(0, 10);
        const next = readScreenTime();
        next[key] = Number(next[key] || 0) + 15;
        localStorage.setItem('emotisense_active_time', JSON.stringify(next));
        setScreenTimeData(next);
      };
      const timer = window.setInterval(recordActiveTime, 15000);
      const refresh = () => setScreenTimeData(readScreenTime());
      document.addEventListener('visibilitychange', refresh);
      return () => {
        window.clearInterval(timer);
        document.removeEventListener('visibilitychange', refresh);
      };
    }, []);

    useEffect(() => {
      if (token) {
        api('/history', { token }).then(setHistory).catch(() => {});
        api('/emotions/history', { token }).then(setEmotionHistory).catch(() => {});
        api('/auth/me', { token })
          .then((profile) => {
            setProfileName(profile.name || '');
            setProfileEmail(profile.email || '');
            setUser(profile);
            localStorage.setItem('mm_user', JSON.stringify(profile));
          })
          .catch(() => {});
      }
    }, [token]);

    useEffect(() => {
      if (page === 'analyzer') {
        const timer = window.setTimeout(() => {
          textareaRef.current?.focus();
          const length = textareaRef.current?.value.length ?? 0;
          textareaRef.current?.setSelectionRange(length, length);
        }, 50);

        return () => window.clearTimeout(timer);
      }
    }, [page, analysisMode]);

    function go(next) {
      setPage(next);
      setMobileOpen(false);
      setError('');
      setNotice('');
      if (next === 'recommendations' || next === 'analytics') {
        window.setTimeout(() => loadRecommendationData(), 0);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    async function submitAuth(e) {
      e.preventDefault();
      setBusy(true);
      setError('');
      setNotice('');

      try {
        const data = await api(
          authMode === 'register'
            ? '/auth/register'
            : '/auth/login',
          {
            method: 'POST',
            body: JSON.stringify(
              authMode === 'register'
                ? { name, email, password }
                : { email, password }
            ),
          }
        );

        setToken(data.access_token);
        setUser(data.user);

        localStorage.setItem('mm_token', data.access_token);
        localStorage.setItem('mm_user', JSON.stringify(data.user));

        setPassword('');
        go('dashboard');

        setNotice(
          `Welcome${
            data.user?.name
              ? `, ${data.user.name.split(' ')[0]}`
              : ''
          }! You are signed in.`
        );
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
    }

    async function deleteHistoryItem(item) {
      const confirmed = window.confirm(
        'Delete this analysis from your history? This will permanently remove it from the database.'
      );
      if (!confirmed) return;

      if (!token) {
        setError('Please sign in to delete a saved analysis.');
        return;
      }

      setDeletingHistoryId(item.id);
      setError('');
      setNotice('');

      try {
        await api(`/history/${item.id}`, { method: 'DELETE', token });
        setHistory((current) => current.filter((entry) => entry.id !== item.id));
        setNotice('Analysis deleted from your history and database.');
      } catch (e) {
        setError(e.message || 'Could not delete this analysis.');
      } finally {
        setDeletingHistoryId(null);
      }
    }

    async function deleteEmotionHistoryItem(item) {
      const confirmed = window.confirm('Delete this emotion analysis permanently from the database?');
      if (!confirmed) return;
      if (!token) { setError('Please sign in to delete a saved emotion analysis.'); return; }
      setDeletingHistoryId(item.id); setError(''); setNotice('');
      try {
        await api(`/emotions/history/${item.id}`, { method: 'DELETE', token });
        setEmotionHistory((current) => current.filter((entry) => entry.id !== item.id));
        setNotice('Emotion analysis deleted from the database.');
      } catch (e) { setError(e.message || 'Could not delete this emotion analysis.'); }
      finally { setDeletingHistoryId(null); }
    }

    async function loadRecommendationData() {
      if (!token) return;
      setRecommendationBusy(true);
      setRecommendationError('');
      try {
        const [items, analytics] = await Promise.all([
          api('/recommendations/history', { token }),
          api('/recommendations/analytics', { token }),
        ]);
        setRecommendations(Array.isArray(items) ? items : []);
        setRecommendationAnalytics(analytics);
      } catch (e) {
        setRecommendationError(e.message || 'Could not load recommendation data.');
      } finally {
        setRecommendationBusy(false);
      }
    }

    async function generateRecommendations() {
      if (!token) {
        setRecommendationError('Please sign in to save recommendations.');
        setAuthMode('login');
        go('auth');
        return;
      }
      if (!result?.id || result?.analysis_type !== 'emotion') {
        setRecommendationError('Run a Deep Emotion Analysis first, then generate suggestions from that result.');
        return;
      }
      setRecommendationBusy(true);
      setRecommendationError('');
      setRecommendationNotice('');
      try {
        const data = await api('/recommend', {
          method: 'POST',
          token,
          body: JSON.stringify({ emotion_analysis_id: result.id }),
        });
        setRecommendations((current) => [...(data.recommendations || []), ...current]);
        setRecommendationNotice(data.message || 'Wellness suggestions generated.');
        await loadRecommendationData();
        go('recommendations');
      } catch (e) {
        setRecommendationError(e.message || 'Could not generate recommendations.');
      } finally {
        setRecommendationBusy(false);
      }
    }

    async function generateBatchRecommendations() {
      if (!token) {
        setError('Please sign in to generate and save batch recommendations.');
        return;
      }
      const counts = {};
      batchResults.forEach((item) => {
        if (item.status !== 'success') return;
        const label = (item.predicted_emotions || [])[0];
        if (label) counts[String(label).toLowerCase()] = (counts[String(label).toLowerCase()] || 0) + 1;
      });
      if (!Object.keys(counts).length) {
        setError('No successful emotion predictions are available for recommendations.');
        return;
      }
      setBatchRecommendationBusy(true);
      setError('');
      setNotice('');
      try {
        const data = await api('/recommend/batch', {
          method: 'POST',
          token,
          body: JSON.stringify({ emotion_counts: counts }),
        });
        setBatchRecommendations(data.recommendations || []);
        setNotice(data.message || 'Batch recommendations generated.');
        await loadRecommendationData();
      } catch (e) {
        setError(e.message || 'Could not generate batch recommendations.');
      } finally {
        setBatchRecommendationBusy(false);
      }
    }

    async function saveRecommendationFeedback(id, feedback) {
      setRecommendationBusy(true);
      setRecommendationError('');
      setRecommendationNotice('');
      try {
        await api(`/recommendations/${id}/feedback`, {
          method: 'PATCH',
          token,
          body: JSON.stringify({ feedback }),
        });
        setRecommendations((current) => current.map((item) =>
          item.id === id ? { ...item, feedback } : item
        ));
        setBatchRecommendations((current) => current.map((item) =>
          item.id === id ? { ...item, feedback } : item
        ));
        setRecommendationNotice(feedback === 'accepted'
          ? 'Suggestion saved as accepted.'
          : 'Suggestion marked as not for you.');
        const analytics = await api('/recommendations/analytics', { token });
        setRecommendationAnalytics(analytics);
      } catch (e) {
        setRecommendationError(e.message || 'Could not save your feedback.');
      } finally {
        setRecommendationBusy(false);
      }
    }

    function signOut() {
      setToken('');
      setUser(null);
      setHistory([]);
      setEmotionHistory([]);

      localStorage.removeItem('mm_token');
      localStorage.removeItem('mm_user');

      go('home');
    }

    async function analyze() {
      setError('');
      setNotice('');
      setResult(null);
      setBatchResults([]);

      if (batchRows.length > 0) {
        setBusy(true);
        try {
          const formData = new FormData();
          const csvContent = Papa.unparse({
            fields: ['text'],
            data: batchRows.map((row) => [row.text]),
          });
          formData.append('file', new Blob([csvContent], { type: 'text/csv;charset=utf-8' }), 'emotisense-upload.csv');
          const endpoint = analysisMode === 'emotion' ? '/emotions/analyze/csv' : '/analyze/csv';
          const data = await api(endpoint, { method: 'POST', token, body: formData });
          setBatchResults(data.results || []);
          setBatchProgress({
            total: data.total_rows ?? (data.results || []).length,
            successful: data.successful ?? 0,
            failed: data.failed ?? 0,
          });
          setNotice(`${analysisMode === 'emotion' ? 'Emotion' : 'Sentiment'} CSV analysis completed: ${data.successful ?? 0} successful, ${data.failed ?? 0} failed.`);
          if (token) api('/history', { token }).then(setHistory).catch(() => {});
        } catch (e) {
          setError(e.message);
        } finally {
          setBusy(false);
        }
        return;
      }

      if (!text.trim()) {
        setError('Please enter some text before analyzing.');
        return;
      }

      if (text.length > 20000) {
        setError('Please keep your text under 20,000 characters.');
        return;
      }

      setBusy(true);

      try {
        const endpoint = analysisMode === 'emotion' ? '/emotions/analyze' : '/analyze';
        const data = await api(endpoint, {
          method: 'POST',
          token,
          body: JSON.stringify({ text, source: 'text' }),
        });

        setResult(analysisMode === 'emotion' ? { ...data, analysis_type: 'emotion' } : { ...data, analysis_type: 'sentiment' });

        if (token && analysisMode === 'emotion') {
          api('/emotions/history', { token }).then(setEmotionHistory).catch(() => {});
        } else if (token) {
          setHistory((old) => [data, ...old.filter((x) => x.id !== data.id)].slice(0, 50));
        }
      } catch (e) {
        setError(e.message);
      } finally {
        setBusy(false);
      }
    }

    async function handleFile(file) {
      setError('');
      setNotice('');
      setBatchRows([]);
      setBatchResults([]);
      setBatchProgress(null);
      setBatchRecommendations([]);
      if (!file) return;

      const ext = file.name.split('.').pop().toLowerCase();
      if (!['txt', 'csv'].includes(ext)) {
        setError('Please upload a .txt or .csv file.');
        return;
      }
      if (file.size > 1024 * 1024) {
        setError('Please choose a file smaller than 1 MB.');
        return;
      }

      try {
        const content = await file.text();
        if (ext === 'csv') {
          const parsed = Papa.parse(content, {
            header: true,
            skipEmptyLines: true,
            transformHeader: (header) => header.trim().replace(/^\uFEFF/, ''),
          });
          const fields = parsed.meta?.fields || [];
          const textHeader = fields.find((field) => field.trim().toLowerCase() === 'text');
          if (!textHeader) {
            setError("Your CSV must contain a column named 'text'. Example: text");
            return;
          }
          const rows = parsed.data.map((row, index) => ({
            rowNumber: index + 2,
            text: String(row[textHeader] ?? '').trim(),
          })).filter((row) => row.text.length > 0);

          if (!rows.length) {
            setError("No non-empty text rows found in the CSV's 'text' column.");
            return;
          }
          if (rows.length > 1000) {
            setError('Please upload a CSV containing no more than 1,000 non-empty text rows.');
            return;
          }
          setBatchRows(rows);
          setText(rows.slice(0, 5).map((row) => row.text).join('\n\n') +
            (rows.length > 5 ? `\n\n…and ${rows.length - 5} more rows.` : ''));
          setResult(null);
          go('analyzer');
          setNotice(`${file.name} loaded: ${rows.length} text rows ready for individual analysis. Select Analyze sentiment to process every row.`);
          return;
        }

        if (!content.trim()) {
          setError('This file appears to be empty. Add text and try again.');
          return;
        }
        setText(content.slice(0, 20000));
        setResult(null);
        setBatchRows([]);
        go('analyzer');
        setNotice(`${file.name} loaded. Review the text, then select Analyze sentiment.`);
      } catch {
        setError('Could not read this file. Please try another .txt or .csv file.');
      }
    }

    async function saveProfile(e) {
      e.preventDefault();
      setError('');
      setNotice('');
      setProfileBusy(true);
      try {
        const updated = await api('/auth/me', {
          method: 'PATCH',
          token,
          body: JSON.stringify({
            name: profileName.trim(),
            email: profileEmail.trim(),
          }),
        });
        setUser(updated);
        setProfileName(updated.name || '');
        setProfileEmail(updated.email || '');
        localStorage.setItem('mm_user', JSON.stringify(updated));
        setNotice('Profile updated successfully.');
      } catch (err) {
        setError(err.message);
      } finally {
        setProfileBusy(false);
      }
    }

    function downloadSingleReport(item = result) {
      if (!item) return;
      const report = [{
        id: item.id ?? '',
        text: item.original_text ?? text,
        sentiment: item.sentiment ?? '',
        positive: item.positive ?? '',
        neutral: item.neutral ?? '',
        negative: item.negative ?? '',
        compound: item.compound ?? '',
        token_count: item.token_count ?? '',
        processed_text: item.processed_text ?? '',
        predicted_emotions: item.predicted_emotions ?? '',
        confidence_scores: item.confidence_scores ? JSON.stringify(item.confidence_scores) : '',
        model_name: item.model_name ?? '',
        created_at: item.created_at ?? new Date().toISOString(),
      }];
      const csv = Papa.unparse(report);
      const blob = new Blob(['\\uFEFF', csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'emotisense-analysis-report.csv';
      link.click();
      URL.revokeObjectURL(url);
    }

    const filteredHistory = history.filter((item) => {
      const query = historySearch.trim().toLowerCase();
      const matchesSearch = !query ||
        String(item.original_text || '').toLowerCase().includes(query) ||
        String(item.sentiment || '').toLowerCase().includes(query);
      const matchesSentiment = historySentiment === 'all' || item.sentiment === historySentiment;
      const matchesType = historyType === 'all' || historyType === 'sentiment';
      return matchesSearch && matchesSentiment && matchesType;
    });

    const filteredEmotionHistory = emotionHistory.filter((item) => {
      const query = historySearch.trim().toLowerCase();
      const emotions = Array.isArray(item.predicted_emotions) ? item.predicted_emotions.join(' ') : '';
      const matchesSearch = !query || String(item.original_text || '').toLowerCase().includes(query) || emotions.toLowerCase().includes(query);
      return matchesSearch && (historyType === 'all' || historyType === 'emotion');
    });

    const sentimentColor =
      result?.sentiment === 'positive'
        ? 'green'
        : result?.sentiment === 'negative'
          ? 'rose'
          : 'blue';

    // Resolve the user's display name from the existing login response.
    const displayName =
      user?.name ||
      user?.full_name ||
      user?.fullName ||
      '';

    async function runBenchmark() {
      if (!token) { setBenchmarkError('Please sign in before running a benchmark.'); return; }
      setBenchmarkBusy(true);
      setBenchmarkError('');
      setBenchmarkResult(null);
      const samples = [
        'I am feeling happy and positive today.',
        'I am worried about my future and upcoming exams.',
        'I feel sad and lonely this evening.',
        'I am excited and motivated about my new project.',
        'I am stressed about deadlines at work.',
        'Today was peaceful, calm and relaxing.',
        'I feel confident because I completed my tasks.',
        'I am disappointed with the result but will try again.',
      ];
      const texts = Array.from({ length: benchmarkCount }, (_, index) => samples[index % samples.length]);
      try {
        const data = await api('/benchmark', { token, method: 'POST', body: JSON.stringify({ texts }) });
        setBenchmarkResult(data);
      } catch (err) {
        setBenchmarkError(err.message || 'Benchmark request failed.');
      } finally {
        setBenchmarkBusy(false);
      }
    }

    const dashboardStats = {
      total: history.length,
      positive: history.filter((item) => item.sentiment === 'positive').length,
      neutral: history.filter((item) => item.sentiment === 'neutral').length,
      negative: history.filter((item) => item.sentiment === 'negative').length,
      average: history.length
        ? history.reduce((sum, item) => sum + Number(item.compound || 0), 0) / history.length
        : 0,
    };
    const sentimentTotal = Math.max(dashboardStats.total, 1);
    const screenTimeDays = Array.from({ length: 7 }, (_, index) => {
      const date = new Date();
      date.setDate(date.getDate() - (6 - index));
      const key = date.toISOString().slice(0, 10);
      return { key, label: date.toLocaleDateString(undefined, { weekday: 'short' }), seconds: Number(screenTimeData[key] || 0) };
    });

    return (
      <div className="app-shell">
        <header className="topbar">
          <button
            className="brand"
            onClick={() => go('home')}
            aria-label="EmotiSense home"
          >
            <span className="brand-mark">
             <Sparkles size={22} />
            </span>

            <span>
              <span className="brand-blue">EmotiSense</span>
              <small>EMOTIONAL WELLNESS, WITH INSIGHT</small>
            </span>
          </button>

          <button
            className="mobile-menu"
            onClick={() => setMobileOpen(!mobileOpen)}
            aria-label="Toggle menu"
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>

          <nav className={mobileOpen ? 'nav-links open' : 'nav-links'}>
            <button
              onClick={() => go('home')}
              className={page === 'home' ? 'nav-active' : ''}
            >
              Overview
            </button>

            <button
              onClick={() => go('analyzer')}
              className={page === 'analyzer' ? 'nav-active' : ''}
            >
              Text analyzer
            </button>


            {token && (
              <>
                <button onClick={() => go('recommendations')} className={page === 'recommendations' ? 'nav-active' : ''}>Suggestions</button>
                <button onClick={() => go('analytics')} className={page === 'analytics' ? 'nav-active' : ''}>Analytics</button>
              </>
            )}

            {token && (
              <button
                onClick={() => go('history')}
                className={page === 'history' ? 'nav-active' : ''}
              >
                My history
              </button>
            )}

            {token && (
              <button onClick={() => go('benchmark')} className={page === 'benchmark' ? 'nav-active' : ''}>
                Benchmark
              </button>
            )}

            {user ? (
              <>
                {/* Logged-in user's full name */}
                <button
                  type="button"
                  className={`navbar-user-name ${page === 'dashboard' ? 'nav-active' : ''}`}
                  title={`Open ${displayName || 'your'} dashboard`}
                  onClick={() => go('dashboard')}
                  aria-label={`Open dashboard for ${displayName || 'user'}`}
                >
                  {displayName || 'User'}
                </button>

                <button className="nav-user" onClick={signOut}>
                  <LogOut size={16} />
                  Sign out
                </button>
              </>
            ) : (
              <>
                <button
                  className="nav-login"
                  onClick={() => {
                    setAuthMode('login');
                    go('auth');
                  }}
                >

                </button>

                <button
                  className="btn btn-primary nav-cta"
                  onClick={() => {
                    setAuthMode('register');
                    go('auth');
                  }}
                >
                  Get started <ArrowRight size={16} />
                </button>
              </>
            )}
          </nav>
        </header>

        <main>
          {page === 'home' && (
            <>
              <section className="hero">
                <div className="hero-copy">
                  <div className="eyebrow">
                    <span className="pulse-dot" />
                    YOUR SPACE FOR SELF-REFLECTION
                  </div>

                  <h1>
                    Understand the feeling
                    <br />
                    behind your <span className="gradient-text">words.</span>
                  </h1>

                  <p className="hero-lede">
                    A little more clarity starts with a few words.
                    EmotiSense analyzes the emotional tone of your writing
                    and helps you pause, reflect, and understand the sentiment.
                  </p>

                  <div className="hero-actions">
                    <button
                      className="btn btn-primary btn-large"
                      onClick={() => go('analyzer')}
                    >
                      Analyze your text <ArrowRight size={18} />
                    </button>

                    <button
                      className="btn btn-secondary btn-large"
                      onClick={() => {
                        setAuthMode('register');
                        go('auth');
                      }}
                    >
                      <UserPlus size={17} />
                      Create free account
                    </button>
                  </div>

                  <div className="trust-row">
                    <span>
                      <ShieldCheck size={17} />
                      Private by design
                    </span>

                    <span>
                      <Activity size={17} />
                      Evidence-based baseline
                    </span>
                  </div>
                </div>

                <div className="hero-art">
                  <div className="orb orb-one" />
                  <div className="orb orb-two" />

                  <div className="floating-card mini-card">
                    <span className="mini-icon lavender">
                      <Heart size={17} />
                    </span>
                    <span>
                      <b>Take a moment</b>
                      <small>Your feelings deserve attention.</small>
                    </span>
                  </div>

                  <div className="analysis-preview">
                    <div className="preview-top">
                      <div>
                        <span className="preview-kicker">SAMPLE INSIGHT</span>
                        <h3>Today's reflection</h3>
                      </div>

                      <span className="preview-badge">
                        <Sparkles size={14} />
                        AI insight
                      </span>
                    </div>

                    <p className="sample-quote">
                      “I feel hopeful about what comes next, even if today was difficult.”
                    </p>

                    <div className="preview-sentiment">
                      <span className="sentiment-dot" />
                      <b>Positive tone</b>
                      <span className="score-pill">+0.72</span>
                    </div>

                    <div className="meter-row">
                      <span>Positive</span>
                      <div className="meter">
                        <i style={{ width: '72%' }} />
                      </div>
                      <b>72%</b>
                    </div>

                    <div className="meter-row neutral-meter">
                      <span>Neutral</span>
                      <div className="meter">
                        <i style={{ width: '20%' }} />
                      </div>
                      <b>20%</b>
                    </div>

                    <div className="meter-row negative-meter">
                      <span>Negative</span>
                      <div className="meter">
                        <i style={{ width: '8%' }} />
                      </div>
                      <b>8%</b>
                    </div>

                    <div className="preview-foot">
                      <span>
                        <Check size={14} />
                        A moment of awareness
                      </span>
                      <span>Sample data</span>
                    </div>
                  </div>

                  <div className="floating-card bottom-card">
                    <span className="mini-icon mint">
                      <Activity size={17} />
                    </span>
                    <span>
                      <b>Small steps count</b>
                      <small>Make space to check in.</small>
                    </span>
                  </div>
                </div>
              </section>

              <section className="feature-strip">
                <div className="feature">
                  <span className="feature-icon icon-blue">
                    <MessageSquareText />
                  </span>
                  <div>
                    <b>Write naturally</b>
                    <p>Paste a journal entry, message, or reflection.</p>
                  </div>
                </div>

                <div className="feature">
                  <span className="feature-icon icon-purple">
                    <Brain />
                  </span>
                  <div>
                    <b>Explore the tone</b>
                    <p>See positive, neutral, and negative sentiment.</p>
                  </div>
                </div>

                <div className="feature">
                  <span className="feature-icon icon-teal">
                    <Heart />
                  </span>
                  <div>
                    <b>Reflect with care</b>
                    <p>Use insights as a starting point, not a label.</p>
                  </div>
                </div>
              </section>

              <section className="how-section">
                <div className="section-heading">
                  <span className="eyebrow">SIMPLE BY DESIGN</span>
                  <h2>Three steps to a clearer picture</h2>
                  <p>No complicated setup. Just words, context, and a moment to reflect.</p>
                </div>

                <div className="steps-grid">
                  <div className="step-card">
                    <span className="step-number">01</span>
                    <FileText className="step-icon" />
                    <h3>Share your text</h3>
                    <p>Type or upload a .txt or .csv file with the words you want to explore.</p>
                  </div>

                  <div className="step-card">
                    <span className="step-number">02</span>
                    <Activity className="step-icon" />
                    <h3>Analyze the sentiment</h3>
                    <p>Our baseline NLP pipeline preprocesses text and scores its emotional tone.</p>
                  </div>

                  <div className="step-card">
                    <span className="step-number">03</span>
                    <Heart className="step-icon" />
                    <h3>Reflect on the result</h3>
                    <p>Review the sentiment breakdown and use it to support self-awareness.</p>
                  </div>
                </div>
              </section>

              <section className="bottom-cta">
                <div>
                  <span className="eyebrow">START WHERE YOU ARE</span>
                  <h2>Your words are worth understanding.</h2>
                  <p>Take a moment. Write a few lines. See what the baseline analysis finds.</p>
                </div>

                <button
                  className="btn btn-white btn-large"
                  onClick={() => go('analyzer')}
                >
                  Try the analyzer <ArrowRight size={18} />
                </button>
              </section>
            </>
          )}

          {page === 'auth' && (
            <section className="auth-layout">
              <div className="auth-aside">
                <span className="auth-emblem">
                  <Sparkles size={17} />
                </span>
                <span className="eyebrow">WELCOME TO EMOTISENSE </span>
                <h1>A little clarity can change your day.</h1>
                <p>
                  Make room for reflection with a thoughtful, simple view
                  of the emotional tone in your writing.
                </p>

                <div className="auth-benefit">
                  <Check size={17} /> Keep a private analysis history
                </div>
                <div className="auth-benefit">
                  <Check size={17} /> Revisit your text insights
                </div>
                <div className="auth-benefit">
                  <Check size={17} /> Built around your well-being  
                </div>
              </div>

              <div className="auth-panel">
                <div className="auth-tabs">
                  <button
                    className={authMode === 'login' ? 'selected' : ''}
                    onClick={() => {
                      setAuthMode('login');
                      setError('');
                    }}
                  >
                    Log in
                  </button>

                  <button
                    className={authMode === 'register' ? 'selected' : ''}
                    onClick={() => {
                      setAuthMode('register');
                      setError('');
                    }}
                  >
                    Create account
                  </button>
                </div>

                <h2>
                  {authMode === 'login'
                    ? 'Welcome back'
                    : 'Create your account'}
                </h2>

                <p className="muted">
                  {authMode === 'login'
                    ? 'Sign in to continue your reflection.'
                    : 'Start your personal reflection space today.'}
                </p>

                <form onSubmit={submitAuth}>
                  {authMode === 'register' && (
                    <label>
                      Full name
                      <input
                        required
                        minLength="2"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                      />
                    </label>
                  )}

                  <label>
                    Email address
                    <input
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                    />
                  </label>

                  <label>
                    Password
                    <input
                      type="password"
                      required
                      minLength={authMode === 'register' ? 8 : 1}
                      autoComplete={
                        authMode === 'register'
                          ? 'new-password'
                          : 'current-password'
                      }
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={
                        authMode === 'register'
                          ? 'At least 8 characters'
                          : 'Your password'
                      }
                    />

                    {authMode === 'register' && (
                      <small className="field-hint">
                        Use at least 8 characters.
                      </small>
                    )}
                  </label>

                  {error && <div className="alert alert-error">{error}</div>}

                  <button
                    className="btn btn-primary submit-btn"
                    disabled={busy}
                  >
                    {busy
                      ? 'Please wait…'
                      : authMode === 'login'
                        ? 'Log in securely'
                        : 'Create account'}
                    <ArrowRight size={17} />
                  </button>
                </form>

                <div className="auth-note">
                  <ShieldCheck size={16} />
                  Your password is stored as a secure hash.
                </div>
              </div>
            </section>
          )}

          {page === 'dashboard' && token && (
            <section className="dashboard-page">
              <div className="dashboard-welcome">
                <div>
                  <span className="eyebrow">PERSONAL WELLNESS OVERVIEW</span>
                  <h1>Welcome back, {displayName.split(' ')[0] || 'there'} <span className="welcome-spark">✦</span></h1>
                  <p>Your emotional insights, recent activity, and reports — all in one place.</p>
                </div>
                <button className="btn btn-primary" onClick={() => { setText(''); setResult(null); setBatchRows([]); go('analyzer'); }}>
                  <Sparkles size={17} /> New analysis
                </button>
              </div>

              <div className="dashboard-quick-grid">
                <button className="dashboard-quick-card" onClick={() => { setText(''); setResult(null); setBatchRows([]); go('analyzer'); }}>
                  <span className="quick-icon quick-purple"><MessageSquareText size={20} /></span>
                  <span><b>Analyze text</b><small>Understand a reflection</small></span><ArrowRight size={17} />
                </button>
                <button className="dashboard-quick-card" onClick={() => go('analyzer')}>
                  <span className="quick-icon quick-blue"><FileUp size={20} /></span>
                  <span><b>Batch analysis</b><small>Upload a CSV dataset</small></span><ArrowRight size={17} />
                </button>
                <button className="dashboard-quick-card" onClick={() => go('history')}>
                  <span className="quick-icon quick-green"><History size={20} /></span>
                  <span><b>View history</b><small>Revisit saved insights</small></span><ArrowRight size={17} />
                </button>
                <button className="dashboard-quick-card" onClick={() => go('profile')}>
                  <span className="quick-icon quick-orange"><UserRound size={20} /></span>
                  <span><b>Account settings</b><small>Manage your details</small></span><ArrowRight size={17} />
                </button>
              </div>

              <div className="dashboard-stat-grid">
                <article className="dashboard-stat-card"><span className="stat-icon stat-indigo"><Activity size={19} /></span><span className="stat-label">Saved analyses</span><strong>{dashboardStats.total}</strong><small>Across your recent history</small></article>
                <article className="dashboard-stat-card"><span className="stat-icon stat-green"><Heart size={19} /></span><span className="stat-label">Positive tone</span><strong>{dashboardStats.positive}</strong><small>{Math.round(dashboardStats.positive / sentimentTotal * 100)}% of saved analyses</small></article>
                <article className="dashboard-stat-card"><span className="stat-icon stat-amber"><Activity size={19} /></span><span className="stat-label">Neutral tone</span><strong>{dashboardStats.neutral}</strong><small>{Math.round(dashboardStats.neutral / sentimentTotal * 100)}% of saved analyses</small></article>
                <article className="dashboard-stat-card"><span className="stat-icon stat-rose"><TrendingUp size={19} /></span><span className="stat-label">Average compound</span><strong>{dashboardStats.total ? `${dashboardStats.average > 0 ? '+' : ''}${dashboardStats.average.toFixed(2)}` : '—'}</strong><small>Range −1.00 to +1.00</small></article>
              </div>

              <div className="dashboard-content-grid">
                <section className="dashboard-card sentiment-overview">
                  <div className="dashboard-card-heading"><div><span className="eyebrow">YOUR ACTIVITY</span><h2>Sentiment overview</h2></div><span className="dashboard-heading-icon"><BarChart3 size={19} /></span></div>
                  <p className="dashboard-muted">A breakdown of sentiment labels in your saved analysis history.</p>
                  <div className="sentiment-pie-layout">
                    <div className="sentiment-donut" style={{background:`conic-gradient(#10b981 0% ${dashboardStats.positive / sentimentTotal * 100}%, #64748b ${dashboardStats.positive / sentimentTotal * 100}% ${(dashboardStats.positive + dashboardStats.neutral) / sentimentTotal * 100}%, #f43f5e ${(dashboardStats.positive + dashboardStats.neutral) / sentimentTotal * 100}% 100%)`}} role="img" aria-label={`Sentiment distribution: positive ${Math.round(dashboardStats.positive / sentimentTotal * 100)} percent, neutral ${Math.round(dashboardStats.neutral / sentimentTotal * 100)} percent, negative ${Math.round(dashboardStats.negative / sentimentTotal * 100)} percent`}>
                      <div className="sentiment-donut-center"><strong>{sentimentTotal ? history.length : 0}</strong><span>analyses</span></div>
                    </div>
                    <div className="sentiment-pie-legend">
                      {[['Positive', dashboardStats.positive, 'positive', '#10b981'], ['Negative', dashboardStats.negative, 'negative', '#f43f5e'], ['Neutral', dashboardStats.neutral, 'neutral', '#64748b']].map(([label, value, key, color]) => <div className="metrics-legend-item" key={key}><span className="metrics-legend-dot" style={{background:color}}/><span>{label}</span><strong>{Math.round(value / sentimentTotal * 100)}%</strong><small>{value}</small></div>)}
                    </div>
                  </div>
                  {!history.length && <div className="dashboard-empty-note">Your chart will fill in after you sign in and save your first analysis.</div>}
                </section>

                <section className="dashboard-card recent-activity">
                  <div className="dashboard-card-heading"><div><span className="eyebrow">LATEST RECORDS</span><h2>Recent analyses</h2></div><button className="dashboard-text-button" onClick={() => go('history')}>View all <ArrowRight size={14} /></button></div>
                  {history.slice(0, 5).length ? history.slice(0, 5).map((item) => (
                    <button className="dashboard-recent-item" key={item.id} onClick={() => { setResult({ ...item, text: item.original_text }); setText(item.original_text || ''); setBatchRows([]); go('analyzer'); }}>
                      <span className={`recent-sentiment-dot ${item.sentiment}`} />
                      <span className="recent-item-copy"><b>{(item.sentiment || 'neutral').charAt(0).toUpperCase() + (item.sentiment || 'neutral').slice(1)} sentiment</b><small>{(item.original_text || 'No text available').slice(0, 72)}{(item.original_text || '').length > 72 ? '…' : ''}</small><small><Clock3 size={12} /> {item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Recently'}</small></span>
                      <strong>{Number(item.compound) > 0 ? '+' : ''}{Number(item.compound || 0).toFixed(2)}</strong>
                    </button>
                  )) : <div className="dashboard-empty-state"><span><History size={23} /></span><b>No saved analyses yet</b><p>Start with a short reflection to see your insights here.</p><button className="btn btn-primary" onClick={() => go('analyzer')}>Start analyzing</button></div>}
                </section>
              </div>

              <DashboardVisuals
                history={history}
                emotionHistory={emotionHistory}
                screenTimeData={screenTimeData}
              />

              <div className="dashboard-footer-note"><ShieldCheck size={16} /><span>Your insights are personal. Sentiment scores are language estimates, not a diagnosis.</span><button onClick={() => go('profile')}>Manage account</button></div>
            </section>
          )}

          {page === 'analyzer' && (
            <section className="workspace">
              <div className="page-intro">
                <span className="eyebrow">{analysisMode === 'emotion' ? ' DISTILBERT' : 'BASELINE NLP'}</span>
                <h1>{analysisMode === 'emotion' ? 'Deep emotion analyzer' : 'Text sentiment analyzer'}</h1>
                <p>{analysisMode === 'emotion' ? 'Predict one of six emotions with your fine-tuned DistilBERT model.' : 'Bring your words. Get a simple, explainable view of their sentiment.'}</p>
              </div>

              <div className={`workspace-grid analyzer-vertical${analysisMode === 'emotion' ? ' emotion-workspace' : ''}`}>
                <section className="panel input-panel">
                  <div className="panel-title">
                    <span className="panel-icon">
                      <MessageSquareText size={19} />
                    </span>
                    <div>
                      <h2>Your text</h2>
                      <p>Write or paste a reflection below.</p>
                    </div>
                  </div>

                  <div className="analysis-mode-switch" role="group" aria-label="Analysis type">
                    <button
                      type="button"
                      className={analysisMode === 'sentiment' ? 'mode-option active' : 'mode-option'}
                      onClick={() => { setAnalysisMode('sentiment'); setResult(null); setBatchResults([]); setError(''); setNotice(''); }}
                    >
                      <Activity size={16} /> Sentiment (VADER)
                    </button>
                    <button
                      type="button"
                      className={analysisMode === 'emotion' ? 'mode-option active' : 'mode-option'}
                      onClick={() => { setAnalysisMode('emotion'); setResult(null); setBatchResults([]); setError(''); setNotice(''); }}
                    >
                      <Brain size={16} /> Emotion (DistilBERT)
                    </button>
                  </div>

                  <textarea
                    ref={textareaRef}
                    value={text}
                    onChange={(e) => {
                      setText(e.target.value);
                      setResult(null);
                      setBatchRows([]);
                      setBatchResults([]);
                      setBatchProgress(null);
                    }}
                    maxLength={20000}
                    placeholder="Write a few sentences about how you're feeling…"
                  />

                  <div className="input-meta">
                    <span>{text.length.toLocaleString()} / 20,000 characters</span>
                    <span>We recommend 1–3 sentences</span>
                  </div>

                  <div className="upload-zone">
                    <UploadCloud size={21} />
                    <div>
                      <b>Prefer to upload a file?</b>
                      <span>TXT or CSV · up to 1 MB</span>
                    </div>

                    <label className="btn btn-secondary file-button">
                      Choose file
                      <input
                        type="file"
                        accept=".txt,.csv,text/plain,text/csv"
                        onChange={(e) => {
                          handleFile(e.target.files?.[0]);
                          e.target.value = '';
                        }}
                      />
                    </label>
                  </div>

                  {error && <div className="alert alert-error">{error}</div>}
                  {notice && <div className="alert alert-success">{notice}</div>}

                  <button
                    className="btn btn-primary analyze-btn"
                    disabled={busy}
                    onClick={analyze}
                  >
                    {busy ? (
                      <>
                        <span className="spinner" /> Analyzing…
                      </>
                    ) : (
                      <>
                        <Sparkles size={18} /> {analysisMode === 'emotion' ? 'Analyze emotion' : 'Analyze sentiment'}
                      </>
                    )}
                  </button>

                  <p className="privacy-note">
                    <ShieldCheck size={14} />
                    Please avoid entering passwords or sensitive personal information.
                  </p>
                </section>

                <section className="panel result-panel">
                  <div className="panel-title">
                    <span className="panel-icon purple-panel-icon">
                      <Activity size={19} />
                    </span>
                    <div>
                      <h2>Analysis report</h2>
                      <p>{analysisMode === 'emotion' ? 'Your six-class emotion prediction.' : 'Your baseline sentiment overview.'}</p>
                    </div>
                  </div>

                  {batchResults.length > 0 ? (
                    <div className="batch-results">
                      <div className="batch-summary">
                        <div><b>{batchProgress?.total ?? batchResults.length}</b><span>Total rows</span></div>
                        <div><b>{batchProgress?.successful ?? 0}</b><span>Successful</span></div>
                        <div><b>{batchProgress?.failed ?? 0}</b><span>Failed</span></div>
                      </div>
                      <p className="batch-hint">Each CSV text row is analyzed independently. IDs are sequential within this uploaded file.</p>
                      {analysisMode === 'emotion' && (() => {
                        const emotionCounts = batchResults.reduce((counts, item) => {
                          if (item.status === 'success') {
                            const label = (item.predicted_emotions || [])[0];
                            if (label) counts[label] = (counts[label] || 0) + 1;
                          }
                          return counts;
                        }, {});
                        const chartTotal = Object.values(emotionCounts).reduce((sum, value) => sum + value, 0);
                        const chartRows = Object.entries(emotionCounts).sort((a, b) => b[1] - a[1]);
                        const topThree = chartRows.slice(0, 3);
                        const palette = { joy: '#22c55e', sadness: '#6366f1', love: '#ec4899', anger: '#ef4444', fear: '#f59e0b', surprise: '#06b6d4' };
                        let angle = 0;
                        const donut = chartRows.map(([label, count]) => {
                          const start = angle;
                          angle += chartTotal ? count / chartTotal * 360 : 0;
                          return `${palette[label] || '#94a3b8'} ${start}deg ${angle}deg`;
                        }).join(', ');
                        return (
                          <div className="batch-insights">
                            <div className="batch-insights-heading"><div><span className="eyebrow">CSV FILE INSIGHTS</span><h3>Emotion distribution</h3><p>{chartTotal.toLocaleString()} successfully analyzed rows grouped by predicted emotion.</p></div><span className="batch-insights-icon"><BarChart3 size={19}/></span></div>
                            <div className="batch-chart-grid">
                              <div className="batch-donut-card"><div className="batch-donut" style={{ background: chartRows.length ? `conic-gradient(${donut})` : '#e5e7eb' }}><div><b>{chartTotal}</b><span>rows</span></div></div><div className="batch-donut-legend">{chartRows.map(([label, count]) => <span key={label}><i style={{ background: palette[label] || '#94a3b8' }}/>{label}<b>{chartTotal ? Math.round(count * 100 / chartTotal) : 0}%</b></span>)}</div></div>
                              <div className="batch-bars-card"><h4>Rows by emotion label</h4>{chartRows.map(([label, count]) => <div className="batch-bar-row" key={label}><span>{label}</span><div><i style={{ width: `${chartTotal ? count * 100 / chartTotal : 0}%`, background: palette[label] || '#94a3b8' }}/></div><b>{count}</b></div>)}</div>
                            </div>
                            <div className="batch-top-emotions"><div className="batch-insights-heading"><div><span className="eyebrow">MOST FREQUENT LABELS</span><h3>Top 3 priority emotions</h3></div></div><div className="batch-top-grid">{topThree.map(([label, count], index) => <div className="batch-top-card" key={label}><span>#{index + 1} PRIORITY</span><b>{label.replace(/^./, c => c.toUpperCase())}</b><strong>{count.toLocaleString()} rows</strong><small>{chartTotal ? (count * 100 / chartTotal).toFixed(1) : '0.0'}% of successful rows</small></div>)}</div></div>
                            <div className="batch-recommend-action"><div><b>Recommendations for this CSV</b><p>Generate suggestions for the three most frequent emotions in this uploaded file.</p></div><button className="btn btn-primary" onClick={generateBatchRecommendations} disabled={batchRecommendationBusy || !token || !topThree.length}><Heart size={16}/>{batchRecommendationBusy ? 'Generating…' : 'Generate batch recommendations'}</button></div>
                            {!token && <p className="batch-hint">Sign in to save batch recommendations and provide feedback.</p>}
                            {batchRecommendations.length > 0 && <div className="batch-recommendations"><h3>Batch wellness recommendations</h3>{topThree.map(([label, count]) => <section className="batch-recommend-group" key={label}><div className="batch-recommend-group-title"><b>{label.replace(/^./, c => c.toUpperCase())}</b><span>{count} rows · {chartTotal ? (count * 100 / chartTotal).toFixed(1) : 0}%</span></div><div className="batch-recommend-grid">{batchRecommendations.filter(item => item.emotion === label).map(item => <article className="batch-recommend-card" key={item.id}><span>{item.category}</span><h4>{item.title}</h4><p>{item.suggestion}</p><div className="batch-feedback-actions"><button disabled={recommendationBusy || !!item.feedback} onClick={() => saveRecommendationFeedback(item.id, 'accepted')}>Accept</button><button disabled={recommendationBusy || !!item.feedback} onClick={() => saveRecommendationFeedback(item.id, 'rejected')}>Reject</button>{item.feedback && <small>{item.feedback}</small>}</div></article>)}</div></section>)}</div>}
                          </div>
                        );
                      })()}
                      <div className="batch-table-wrap">
                        <table className="batch-table">
                          <thead><tr><th>ID</th><th>Text</th><th>{analysisMode === 'emotion' ? 'Predicted emotion' : 'Sentiment'}</th><th>{analysisMode === 'emotion' ? 'Confidence' : 'Compound'}</th><th>Status</th></tr></thead>
                          <tbody>
                            {batchResults.map((item, index) => (
                              <tr key={`${item.row_number ?? index}-${index}`}>
                                <td>{index + 1}</td>
                                <td className="batch-text-cell">{item.text}</td>
                                <td>{item.status === 'success' ? (
                                  analysisMode === 'emotion'
                                    ? <span className="emotion-chip">{Array.isArray(item.predicted_emotions) ? item.predicted_emotions.join(', ') : (item.predicted_emotion || item.emotion || 'Predicted')}</span>
                                    : <span className={`batch-sentiment ${item.sentiment}`}>{item.sentiment}</span>
                                ) : '—'}</td>
                                <td>{item.status === 'success' ? (
                                  analysisMode === 'emotion'
                                    ? `${Math.round(Number(item.confidence ?? item.confidence_score ?? Object.values(item.confidence_scores || {})[0] ?? 0) * 100)}%`
                                    : (typeof item.compound === 'number' ? `${item.compound > 0 ? '+' : ''}${item.compound.toFixed(2)}` : '—')
                                ) : '—'}</td>
                                <td>{item.status === 'success' ? <span className="batch-status success">Analyzed</span> : <span className="batch-status failed">{item.message || 'Failed'}</span>}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <button className="btn btn-secondary" onClick={() => {
                        const headers = ['id', 'text', 'sentiment', 'compound', 'status', 'message'];
                        const lines = [headers.join(','), ...batchResults.map((item, index) =>
                          headers.map((key) => JSON.stringify(String(key === 'id' ? index + 1 : key === 'status' ? item.status : (item[key] ?? '')))).join(',')
                        )];
                        const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8' });
                        const url = URL.createObjectURL(blob);
                        const link = document.createElement('a');
                        link.href = url;
                        link.download = 'emotisense-analysis-results.csv';
                        link.click();
                        URL.revokeObjectURL(url);
                      }}><FileText size={16} /> Download results CSV</button>
                    </div>
                  ) : result && (result.analysis_type === 'emotion' || result.predicted_emotions) ? (
                    <div className="emotion-result">
                      <div className="emotion-result-hero">
                        <span className="result-label">PREDICTED EMOTION</span>
                        <div className="emotion-result-title">
                          <span className="emotion-emoji" aria-hidden="true">
                            {{ joy: '😊', sadness: '😢', love: '💗', anger: '😠', fear: '😨', surprise: '😮' }[(result.predicted_emotions || [])[0]] || '🧠'}
                          </span>
                          <h3>{((result.predicted_emotions || ['unknown'])[0] || 'unknown').replace(/^./, (c) => c.toUpperCase())}</h3>
                        </div>
                        <p>DistilBERT classified the text into the most likely DAIR.AI emotion category.</p>
                        <strong className="emotion-confidence">
                          {Math.round(Number(Object.values(result.confidence_scores || {})[0] ?? 0) * 10000) / 100}%
                          <small> confidence</small>
                        </strong>
                      </div>

                      {result.is_low_confidence === true && (
                        <div className="emotion-uncertainty-warning" role="alert" aria-live="polite">
                          <div className="emotion-uncertainty-warning-title">
                            <span aria-hidden="true">⚠</span> Low-confidence prediction
                          </div>
                          <p>
                            {result.uncertainty_message ||
                              'The model is uncertain about this prediction. Please provide more context. Do not treat this result as definitive.'}
                          </p>
                        </div>
                      )}

                      <div className="emotion-insights-grid">
                        <div className="emotion-score-list">
                          <div className="emotion-score-heading"><div><span className="eyebrow">DISTILBERT · SIX LABELS</span><h3>Emotion confidence scores</h3></div><span className="emotion-score-count">6 labels</span></div>
                          {EMOTION_LABELS.map((label) => {
                            const scores = result.all_scores || result.confidence_scores || {};
                            const raw = scores[label] ?? scores[label.toUpperCase()] ?? 0;
                            const percent = Math.max(0, Math.min(100, Number(raw) * 100));
                            return <div className={`emotion-score-row emotion-${label}`} key={label}>
                              <div><span>{label.replace(/^./, (c) => c.toUpperCase())}</span><b>{percent.toFixed(2)}%</b></div>
                              <div className="emotion-score-track"><i style={{ width: `${percent}%` }} /></div>
                            </div>;
                          })}
                          {!result.all_scores && <p className="emotion-score-note">Only the predicted-class confidence is currently available from this response. Return <code>all_scores</code> from <code>/api/emotions/analyze</code> to populate all six real percentages.</p>}
                        </div>
                        <ModelEvaluationMetrics />
                      </div>

                      <div className="milestone-recommend-cta">
                        <div>
                          <span className="eyebrow">MILESTONE 3 · PERSONALIZED SUPPORT</span>
                          <h3>Turn insight into a gentle next step</h3>
                          <p>Generate optional wellness suggestions from this saved emotion analysis.</p>
                        </div>
                        <button className="btn btn-primary" onClick={generateRecommendations} disabled={recommendationBusy || !token}>
                          <Heart size={16} /> {recommendationBusy ? 'Generating…' : 'Get wellness suggestions'}
                        </button>
                        {!token && <small>Sign in to save recommendations and feedback.</small>}
                      </div>
                      <div className="report-foot">
                        <Check size={15} /> Emotion analysis completed
                        {token ? ' for your signed-in account' : ' for this session'}
                        <span>DistilBERT · DAIR.AI</span>
                      </div>
                      <button className="btn btn-secondary report-download" onClick={() => downloadSingleReport({
                        id: result.id,
                        text: result.original_text || text,
                        predicted_emotions: (result.predicted_emotions || []).join(', '),
                        confidence_scores: JSON.stringify(result.confidence_scores || {}),
                        model_name: result.model_name || 'distilbert-dair-emotion',
                        created_at: result.created_at || new Date().toISOString(),
                      })}>
                        <Download size={16} /> Download emotion report
                      </button>
                    </div>
                  ) : result ? (
                    <>
                      <div className={`result-hero ${sentimentColor}`}>
                        <span className="result-label">OVERALL SENTIMENT</span>

                        <div className="result-main">
                          <span className="result-emoji">
                            {result.sentiment === 'positive'
                              ? '☺'
                              : result.sentiment === 'negative'
                                ? '☹'
                                : '◉'}
                          </span>

                          <h3>
                            {result.sentiment.charAt(0).toUpperCase() +
                              result.sentiment.slice(1)}
                          </h3>
                        </div>

                        <p>
                          {result.sentiment === 'positive'
                            ? 'The text leans toward positive language.'
                            : result.sentiment === 'negative'
                              ? 'The text leans toward negative language.'
                              : 'The text reads as relatively neutral in tone.'}
                        </p>
                      </div>

                      <div className="compound-card">
                        <div>
                          <span>Compound score</span>
                          <small>Range: −1.00 to +1.00</small>
                        </div>

                        <strong
                          className={
                            result.compound > 0.05
                              ? 'score-positive'
                              : result.compound < -0.05
                                ? 'score-negative'
                                : 'score-neutral'
                          }
                        >
                          {result.compound > 0 ? '+' : ''}
                          {result.compound.toFixed(2)}
                        </strong>
                      </div>

                      <div className="breakdown">
                        <h3>Sentiment breakdown</h3>

                        {[
                          ['Positive', result.positive, 'positive-bar'],
                          ['Neutral', result.neutral, 'neutral-bar'],
                          ['Negative', result.negative, 'negative-bar'],
                        ].map(([label, value, cls]) => (
                          <div className="breakdown-row" key={label}>
                            <div>
                              <span>{label}</span>
                              <b>{Math.round(value * 100)}%</b>
                            </div>
                            <div className="breakdown-track">
                              <i
                                className={cls}
                                style={{
                                  width: `${Math.max(
                                    0,
                                    Math.min(100, value * 100)
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="processed-box">
                        <div className="processed-title">
                          <span>Preprocessed text</span>
                          <span className="token-count">
                            {result.token_count} tokens
                          </span>
                        </div>
                        <p>
                          {result.processed_text ||
                            'No remaining tokens after preprocessing.'}
                        </p>
                      </div>

                      <div className="report-foot">
                        <Check size={15} />
                        Analysis saved
                        {token ? ' to your history' : ' for this session'}
                        <span>VADER baseline</span>
                      </div>
                      <button className="btn btn-secondary report-download" onClick={() => downloadSingleReport(result)}>
                        <Download size={16} /> Download analysis report
                      </button>
                    </>
                  ) : (
                    <div className="empty-result">
                      <div className="empty-illustration">
                        <Activity size={32} />
                        <span><Sparkles size={15} /></span>
                      </div>

                      <h3>Your insights will appear here</h3>
                      <p>
                        Enter text or upload a file, then select{' '}
                        <b>Analyze sentiment</b> to see its overall tone,
                        compound score, and preprocessing result.
                      </p>

                      <div className="empty-checks">
                        <span><Check size={15} /> Sentiment label</span>
                        <span><Check size={15} /> Compound score</span>
                        <span><Check size={15} /> Processed text</span>
                      </div>
                    </div>
                  )}

                  <div className="disclaimer">
                    <CircleHelp size={16} />
                    <p>
                      <b>A gentle reminder</b>
                      <br />
                      Sentiment analysis estimates language patterns; it cannot
                      know exactly how you feel and is not a mental-health diagnosis.
                    </p>
                  </div>
                </section>
              </div>
            </section>
          )}

          {page === 'recommendations' && (
            <section className="milestone-page">
              <div className="milestone-page-heading">
                <div><span className="eyebrow">MILESTONE 3 · PERSONALIZED WELLNESS</span><h1>Your suggestions, your choice.</h1><p>Small, optional ideas based on your emotion analysis. Keep what feels useful and leave the rest.</p></div>
                <button className="btn btn-secondary" onClick={loadRecommendationData} disabled={recommendationBusy}><Activity size={16}/> Refresh</button>
              </div>
              {recommendationError && <div className="alert alert-error">{recommendationError}</div>}
              {recommendationNotice && <div className="alert alert-success">{recommendationNotice}</div>}
              <div className="milestone-summary-strip">
                <div><span>Total suggestions</span><strong>{recommendationAnalytics?.total_recommendations ?? recommendations.length}</strong></div>
                <div><span>Accepted</span><strong>{recommendationAnalytics?.accepted ?? 0}</strong></div>
                <div><span>Still open</span><strong>{recommendationAnalytics?.pending ?? 0}</strong></div>
              </div>
              {recommendationBusy && !recommendations.length ? <div className="panel milestone-empty"><Activity/><h3>Loading your suggestions…</h3></div> :
                recommendations.length ? <div className="recommendation-grid">
                  {recommendations.map((item) => <article className="recommendation-card" key={item.id}>
                    <div className="recommendation-card-top"><span className="recommendation-category">{item.category || 'Wellness'}</span><span className="recommendation-emotion">{item.emotion || 'Personal insight'}</span></div>
                    <h2>{item.title}</h2><p>{item.suggestion}</p>
                    <div className="recommendation-card-meta">{Number.isFinite(Number(item.confidence)) && <span>{(Number(item.confidence)*100).toFixed(1)}% model confidence</span>}<span>{item.created_at ? new Date(item.created_at).toLocaleDateString() : 'Saved suggestion'}</span></div>
                    <div className="recommendation-actions">
                      {item.feedback ? <span className={`feedback-status ${item.feedback}`}><Check size={14}/> {item.feedback === 'accepted' ? 'Accepted' : 'Marked not for me'}</span> :
                        <><button className="btn btn-accept" disabled={recommendationBusy} onClick={() => saveRecommendationFeedback(item.id,'accepted')}>Accept suggestion</button><button className="btn btn-secondary" disabled={recommendationBusy} onClick={() => saveRecommendationFeedback(item.id,'rejected')}>Not for me</button></>}
                    </div>
                  </article>)}
                </div> : <div className="panel milestone-empty"><span className="empty-icon"><Heart size={26}/></span><h2>No suggestions yet</h2><p>Complete a Deep Emotion Analysis, then choose “Get wellness suggestions” from the result.</p><button className="btn btn-primary" onClick={() => {setAnalysisMode('emotion');go('analyzer');}}>Analyze my emotions <ArrowRight size={16}/></button></div>}
              <p className="wellness-disclaimer">These suggestions are optional wellness support, not a medical diagnosis or treatment. You decide what, if anything, is right for you.</p>
            </section>
          )}

          {page === 'analytics' && (
            <section className="milestone-page">
              <div className="milestone-page-heading"><div><span className="eyebrow">MILESTONE 3 · FEEDBACK INSIGHTS</span><h1>Recommendation analytics</h1><p>Understand how you interact with your optional wellness suggestions.</p></div><button className="btn btn-secondary" onClick={loadRecommendationData} disabled={recommendationBusy}><Activity size={16}/> Refresh data</button></div>
              {recommendationError && <div className="alert alert-error">{recommendationError}</div>}
              <div className="analytics-kpi-grid">
                <div className="analytics-kpi"><span>Total recommendations</span><strong>{recommendationAnalytics?.total_recommendations ?? 0}</strong><small>Generated for your account</small></div>
                <div className="analytics-kpi accepted"><span>Accepted</span><strong>{recommendationAnalytics?.accepted ?? 0}</strong><small>Suggestions you chose</small></div>
                <div className="analytics-kpi rejected"><span>Not for me</span><strong>{recommendationAnalytics?.rejected ?? 0}</strong><small>Suggestions declined</small></div>
                <div className="analytics-kpi pending"><span>Awaiting feedback</span><strong>{recommendationAnalytics?.pending ?? 0}</strong><small>No response recorded</small></div>
              </div>
              <div className="analytics-content-grid">
                <article className="panel analytics-panel"><span className="eyebrow">FEEDBACK OVERVIEW</span><h2>Response rates</h2><p>Rates are calculated only from recommendations with submitted feedback.</p>
                  <div className="rate-row"><div><span>Acceptance rate</span><strong>{Number(recommendationAnalytics?.acceptance_rate ?? 0).toFixed(1)}%</strong></div><div className="rate-track"><i style={{width:`${Math.max(0,Math.min(100,Number(recommendationAnalytics?.acceptance_rate ?? 0)))}%`}}/></div></div>
                  <div className="rate-row rejected"><div><span>Rejection rate</span><strong>{Number(recommendationAnalytics?.rejection_rate ?? 0).toFixed(1)}%</strong></div><div className="rate-track"><i style={{width:`${Math.max(0,Math.min(100,Number(recommendationAnalytics?.rejection_rate ?? 0)))}%`}}/></div></div>
                  <div className="analytics-footnote">{recommendationAnalytics?.responded ?? 0} feedback responses · {recommendationAnalytics?.pending ?? 0} pending</div>
                </article>
                <article className="panel analytics-panel"><span className="eyebrow">EMOTION BREAKDOWN</span><h2>Suggestions by emotion</h2>
                  {(recommendationAnalytics?.emotion_breakdown || []).length ? <div className="emotion-breakdown-list">{recommendationAnalytics.emotion_breakdown.map((item) => {const total=Math.max(1,Number(recommendationAnalytics.total_recommendations||0));const percent=Math.min(100,Number(item.count||0)/total*100);return <div className="emotion-breakdown-row" key={item.emotion}><div><span>{String(item.emotion).charAt(0).toUpperCase()+String(item.emotion).slice(1)}</span><strong>{item.count}</strong></div><div className="rate-track"><i style={{width:`${percent}%`}}/></div></div>;})}</div> : <p className="analytics-empty-copy">Emotion breakdown will appear after recommendations are generated.</p>}
                </article>
              </div>
              <div className="panel analytics-note"><ShieldCheck size={18}/><p>These figures describe your interactions with EmotiSense suggestions. They do not measure mental-health outcomes or treatment effectiveness.</p></div>
            </section>
          )}

          {page === 'profile' && (
            <section className="history-page profile-page">
              <div className="page-intro">
                <span className="eyebrow">YOUR ACCOUNT</span>
                <h1>My Profile</h1>
                <p>Manage the details connected to your EmotiSense account.</p>
              </div>
              <div className="panel profile-panel">
                <div className="profile-heading">
                  <span className="profile-avatar"><UserRound size={28} /></span>
                  <div><h2>{profileName || displayName || 'Your profile'}</h2><p>Member since {user?.created_at ? new Date(user.created_at).toLocaleDateString() : 'EmotiSense member'}</p></div>
                </div>
                <form onSubmit={saveProfile} className="profile-form">
                  <label>Full name
                    <input value={profileName} onChange={(e) => setProfileName(e.target.value)} minLength={2} maxLength={100} required />
                  </label>
                  <label>Email address
                    <input type="email" value={profileEmail} onChange={(e) => setProfileEmail(e.target.value)} required />
                  </label>
                  {error && <div className="alert alert-error">{error}</div>}
                  {notice && <div className="alert alert-success">{notice}</div>}
                  <button className="btn btn-primary" type="submit" disabled={profileBusy}>
                    <Save size={16} /> {profileBusy ? 'Saving…' : 'Save changes'}
                  </button>
                </form>
                <p className="privacy-note">Your profile changes are saved to your account when the backend update succeeds.</p>
              </div>
            </section>
          )}

          {page === 'history' && (
            <section className="history-page">
              <div className="page-intro">
                <span className="eyebrow">YOUR REFLECTION SPACE</span>
                <h1>Analysis history</h1>
                <p>Search, filter, reopen and export sentiment and Deep Emotion Analyzer records.</p>
              </div>

              <div className="history-tools panel">
                <select value={historyType} onChange={(e) => setHistoryType(e.target.value)} aria-label="Filter history by analysis type">
                  <option value="all">All analysis types</option><option value="sentiment">Sentiment analysis</option><option value="emotion">Deep Emotion Analyzer</option>
                </select>
                <label className="history-search">
                  <Search size={17} />
                  <input
                    value={historySearch}
                    onChange={(e) => setHistorySearch(e.target.value)}
                    placeholder="Search saved text or sentiment..."
                  />
                </label>
                <select value={historySentiment} onChange={(e) => setHistorySentiment(e.target.value)} aria-label="Filter by sentiment">
                  <option value="all">All sentiments</option>
                  <option value="positive">Positive</option>
                  <option value="neutral">Neutral</option>
                  <option value="negative">Negative</option>
                </select>
                <button className="btn btn-secondary" onClick={() => {
                  const rows = filteredHistory.map((item) => ({
                    id: item.id,
                    text: item.original_text || '',
                    sentiment: item.sentiment,
                    positive: item.positive,
                    neutral: item.neutral,
                    negative: item.negative,
                    compound: item.compound,
                    token_count: item.token_count,
                    created_at: item.created_at,
                  }));
                  const csv = Papa.unparse(rows);
                  const url = URL.createObjectURL(new Blob(['\\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
                  const link = document.createElement('a');
                  link.href = url;
                  link.download = 'emotisense-history.csv';
                  link.click();
                  URL.revokeObjectURL(url);
                }} disabled={!history.length}>
                  <Download size={16} /> Export history
                </button>
                <button className="btn btn-secondary" onClick={() => printHistoryReport(filteredHistory, filteredEmotionHistory)} disabled={!filteredHistory.length && !filteredEmotionHistory.length}>
                  <FileText size={16} /> Export PDF
                </button>
              </div>

              {filteredHistory.length ? (
                <div className="history-list">
                  {filteredHistory.map((item) => (
                    <div className="history-item history-item-row" key={item.id}>
                      <button className="history-open" onClick={() => {
                        setResult({ ...item, text: item.original_text });
                        setText(item.original_text || '');
                        setBatchRows([]);
                        go('analyzer');
                      }}>
                        <span className={`history-sentiment ${item.sentiment}`}>
                          {item.sentiment === 'positive' ? '☺' : item.sentiment === 'negative' ? '☹' : '◉'}
                        </span>
                        <span className="history-copy">
                          <b>{(item.sentiment || 'neutral').charAt(0).toUpperCase() + (item.sentiment || 'neutral').slice(1)} sentiment</b>
                          <small>{item.original_text || 'Text not included in this history record'}</small>
                          <small>{item.created_at ? new Date(item.created_at).toLocaleString() : ''} · {item.token_count} tokens</small>
                        </span>
                        <strong>{Number(item.compound) > 0 ? '+' : ''}{Number(item.compound || 0).toFixed(2)}</strong>
                        <ArrowRight size={17} />
                      </button>
                      <button className="history-export" title="Download this report" aria-label="Download this report" onClick={() => downloadSingleReport(item)}>
                        <Download size={16} />
                      </button>
                      <button
                        className="history-delete"
                        title="Delete this analysis from the database"
                        aria-label={`Delete analysis ${item.id}`}
                        disabled={deletingHistoryId === item.id}
                        onClick={() => deleteHistoryItem(item)}
                      >
                        {deletingHistoryId === item.id ? '…' : <Trash2 size={16} />}
                      </button>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="panel history-empty">
                  <span className="empty-icon"><History size={26} /></span>
                  <h2>{history.length ? 'No matching analyses' : 'No saved analyses yet'}</h2>
                  <p>{history.length ? 'Try another search or sentiment filter.' : 'Analyze text while signed in and your results will appear here.'}</p>
                  <button className="btn btn-primary" onClick={() => go('analyzer')}>Analyze text <ArrowRight size={16} /></button>
                </div>
              )}

              {filteredEmotionHistory.length > 0 && (
                <section className="emotion-history-section">
                  <div className="emotion-history-heading"><div><span className="eyebrow"></span><h2>Deep Emotion Analyzer history</h2></div>
                    <button className="btn btn-secondary" onClick={() => {
                      const rows = filteredEmotionHistory.map((item) => ({ id: item.id, text: item.original_text || '', predicted_emotions: (item.predicted_emotions || []).join(', '), confidence_scores: JSON.stringify(item.confidence_scores || {}), model_name: item.model_name || '', created_at: item.created_at || '' }));
                      const csv = Papa.unparse(rows); const url = URL.createObjectURL(new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8;' }));
                      const link = document.createElement('a'); link.href = url; link.download = 'emotisense-emotion-history.csv'; link.click(); URL.revokeObjectURL(url);
                    }}><Download size={16} /> Export emotion history</button>
                  </div>
                  <div className="history-list">
                    {filteredEmotionHistory.map((item) => {
                      const predicted = Array.isArray(item.predicted_emotions) ? item.predicted_emotions.join(', ') : 'Unknown';
                      const confidence = Object.entries(item.confidence_scores || {}).map(([label, value]) => `${label}: ${(Number(value) * 100).toFixed(2)}%`).join(' · ');
                      return <div className="history-item history-item-row" key={`emotion-${item.id}`}>
                        <button className="history-open" onClick={() => { setResult({ ...item, text: item.original_text, analysis_type: 'emotion', all_scores: item.confidence_scores }); setText(item.original_text || ''); setBatchRows([]); setAnalysisMode('emotion'); go('analyzer'); }}>
                          <span className="history-sentiment neutral">🧠</span><span className="history-copy"><b>Deep Emotion Analyzer · {predicted}</b><small>{item.original_text || 'No text available'}</small><small>{item.created_at ? new Date(item.created_at).toLocaleString() : ''} · {confidence || 'Confidence unavailable'}</small><small>Model: {item.model_name || 'DistilBERT'}</small></span><ArrowRight size={17} />
                        </button>
                        <button className="history-export" title="Download this report" aria-label={`Download emotion analysis ${item.id}`} onClick={() => downloadSingleReport({ id: item.id, text: item.original_text, predicted_emotions: predicted, confidence_scores: JSON.stringify(item.confidence_scores || {}), model_name: item.model_name, created_at: item.created_at })}><Download size={16} /></button>
                        <button className="history-delete" title="Delete this emotion analysis from the database" aria-label={`Delete emotion analysis ${item.id}`} disabled={deletingHistoryId === item.id} onClick={() => deleteEmotionHistoryItem(item)}>{deletingHistoryId === item.id ? '…' : <Trash2 size={16} />}</button>
                      </div>;
                    })}
                  </div>
                </section>
              )}
            </section>
          )}

          {page === 'benchmark' && token && (
            <section className="page-section benchmark-page">
              <div className="section-heading">
                <span className="eyebrow">PERFORMANCE TESTING</span>
                <h1>Benchmark testing</h1>
                <p>Measure how quickly the current backend processes text entries through its sentiment analysis pipeline.</p>
              </div>
              <div className="benchmark-panel">
                <div className="benchmark-panel-heading"><span className="benchmark-icon"><Gauge size={22}/></span><div><h2>Run analysis benchmark</h2><p>Authenticated requests are sent to your FastAPI backend.</p></div></div>
                <label className="benchmark-label" htmlFor="benchmark-count">Number of entries</label>
                <select id="benchmark-count" className="benchmark-select" value={benchmarkCount} onChange={(e) => setBenchmarkCount(Number(e.target.value))} disabled={benchmarkBusy}>
                  <option value={10}>10 entries · Quick test</option>
                  <option value={100}>100 entries · Intermediate test</option>
                  <option value={250}>250 entries · Load test</option>
                  <option value={500}>500 entries · Milestone target</option>
                </select>
                <div className="benchmark-actions">
                  <button className="btn btn-primary" onClick={runBenchmark} disabled={benchmarkBusy}>
                    {benchmarkBusy ? <><RotateCcw size={16} className="benchmark-spin"/> Running benchmark…</> : <><Play size={16}/> Start benchmark</>}
                  </button>
                  <span className="benchmark-target">Target: 500 entries in under 120 seconds</span>
                </div>
                {benchmarkError && <div className="benchmark-error" role="alert">{benchmarkError}</div>}
                {benchmarkResult && (
                  <div className="benchmark-results" aria-live="polite">
                    <div className="benchmark-result-heading"><h3>Benchmark results</h3><span className={benchmarkResult.target_under_120_seconds && benchmarkResult.total === 500 ? 'benchmark-status pass' : 'benchmark-status'}>{benchmarkResult.target_under_120_seconds && benchmarkResult.total === 500 ? '500-entry target passed' : 'Test completed'}</span></div>
                    <div className="benchmark-metrics">
                      <div><strong>{benchmarkResult.total ?? 0}</strong><span>Total entries</span></div>
                      <div><strong>{benchmarkResult.succeeded ?? 0}</strong><span>Succeeded</span></div>
                      <div><strong>{benchmarkResult.failed ?? 0}</strong><span>Failed</span></div>
                      <div><strong>{Number(benchmarkResult.elapsed_seconds || 0).toFixed(3)}s</strong><span>Execution time</span></div>
                      <div><strong>{Number(benchmarkResult.entries_per_second || 0).toFixed(2)}</strong><span>Entries / second</span></div>
                    </div>
                    <p className="benchmark-result-note">{benchmarkResult.note || 'Results reflect this server, model and runtime.'}</p>
                    {Array.isArray(benchmarkResult.errors) && benchmarkResult.errors.length > 0 && <details className="benchmark-error-list"><summary>View {benchmarkResult.errors.length} processing errors</summary><ul>{benchmarkResult.errors.slice(0, 10).map((item, index) => <li key={`${item.index}-${index}`}>Entry {item.index + 1}: {item.error}</li>)}</ul></details>}
                  </div>
                )}
              </div>
              <p className="benchmark-disclaimer">This test runs sentiment analysis on generated sample sentences. It does not measure DistilBERT emotion inference unless that model is part of the backend benchmark pipeline.</p>
            </section>
          )}

          {page === 'admin' && <AdminPortal />}
        </main>

        <footer className="footer">
          <button className="footer-brand" onClick={() => go('home')}>
            <span className="brand-mark small-mark"><Sparkles size={17} /></span>
            <span className="brand-blue">EmotiSense</span>
          </button>
          <span>Built for self-reflection, not diagnosis.</span>
          <span>EmotiSense · AI emotional wellness</span>
          <button type="button" className="footer-admin-link" onClick={() => go('admin')}>Admin portal</button>
        </footer>
      </div>
    );
  }

  export default App;