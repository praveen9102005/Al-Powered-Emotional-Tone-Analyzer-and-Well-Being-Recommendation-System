import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Users, Brain, HeartHandshake, ShieldCheck, Clock3, RefreshCw, LogOut, AlertTriangle, BarChart3, ClipboardList } from 'lucide-react';
import { api } from './api';
import './AdminPortal.css';

const fmt = (v) => Number(v || 0).toLocaleString();
const dateFmt = (v) => v ? new Date(v).toLocaleString() : '—';

export default function AdminPortal() {
  const [token, setToken] = useState(() => localStorage.getItem('emotisense_admin_token') || '');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [authMode, setAuthMode] = useState('login');
  const [setupKey, setSetupKey] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [registerName, setRegisterName] = useState('');
  const [notice, setNotice] = useState('');
  const [data, setData] = useState(null);
  const [users, setUsers] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function loadDashboard(currentToken = token) {
    if (!currentToken) return;
    setBusy(true); setError('');
    try {
      const [overview, userRows] = await Promise.all([
        api('/admin/overview', { token: currentToken }),
        api('/admin/users', { token: currentToken }),
      ]);
      setData(overview); setUsers(Array.isArray(userRows) ? userRows : []);
    } catch (e) {
      setError(e.message || 'Could not load admin dashboard.');
      if (/administrator|invalid|expired|401|403/i.test(e.message || '')) signOut();
    } finally { setBusy(false); }
  }

  useEffect(() => { if (token) loadDashboard(token); }, []);

  async function login(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      const result = await api('/admin/login', { method: 'POST', body: JSON.stringify({ email, password }) });
      if (!result.user?.is_admin) throw new Error('This account is not an administrator.');
      localStorage.setItem('emotisense_admin_token', result.access_token);
      setToken(result.access_token); setPassword('');
      await loadDashboard(result.access_token);
    } catch (e) { setError(e.message || 'Admin login failed.'); }
    finally { setBusy(false); }
  }


  async function registerAdmin(e) {
    e.preventDefault(); setBusy(true); setError(''); setNotice('');
    if (password.length < 6) { setError('Password must contain at least 6 characters.'); setBusy(false); return; }
    if (password !== confirmPassword) { setError('Passwords do not match.'); setBusy(false); return; }
    try {
      const result = await api('/admin/register', { method: 'POST', body: JSON.stringify({ name: registerName, email, password, setup_key: setupKey }) });
      setNotice(result.message || 'Administrator account created. Please sign in.');
      setAuthMode('login'); setRegisterName(''); setEmail(''); setPassword(''); setConfirmPassword(''); setSetupKey('');
    } catch (e) { setError(e.message || 'Could not create administrator account.'); }
    finally { setBusy(false); }
  }

  function signOut() {
    localStorage.removeItem('emotisense_admin_token'); setToken(''); setData(null); setUsers([]);
  }

  if (!token) return <section className="admin-shell admin-login-wrap">
    <div className="admin-auth-card">
      <div className="admin-auth-tabs">
        <button type="button" className={authMode === 'login' ? 'active' : ''} onClick={() => { setAuthMode('login'); setError(''); }}>Sign In</button>
        <button type="button" className={authMode === 'register' ? 'active' : ''} onClick={() => { setAuthMode('register'); setError(''); }}>Create Admin Account</button>
      </div>
      {authMode === 'login' ? <form className="admin-login-card" onSubmit={login}>
        <span className="admin-kicker"><ShieldCheck size={16}/> SECURE ADMINISTRATOR ACCESS</span>
        <h1>EmotiSense Admin</h1><p>Sign in with your separate administrator account.</p>
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="username" placeholder="admin@example.com"/></label>
        <label>Password<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required autoComplete="current-password" placeholder="Admin password"/></label>
        {error && <div className="admin-error"><AlertTriangle size={16}/>{error}</div>}
        {notice && <div className="admin-notice">{notice}</div>}
        <button className="admin-primary" disabled={busy}>{busy ? 'Signing in…' : 'Sign in to Admin Dashboard'}</button>
        <small>Admin permissions are verified by the FastAPI backend.</small>
      </form> : <form className="admin-login-card" onSubmit={registerAdmin}>
        <span className="admin-kicker"><ShieldCheck size={16}/> SECURE ADMINISTRATOR REGISTRATION</span>
        <h1>Create Admin</h1><p>Create a separate administrator account using the private setup key.</p>
        <label>Full name<input value={registerName} onChange={e=>setRegisterName(e.target.value)} required minLength={2} autoComplete="name" placeholder="Administrator name"/></label>
        <label>Email address<input type="email" value={email} onChange={e=>setEmail(e.target.value)} required autoComplete="email" placeholder="admin@example.com"/></label>
        <label>Password (minimum 6 characters)<input type="password" value={password} onChange={e=>setPassword(e.target.value)} required minLength={6} autoComplete="new-password" placeholder="Create password"/></label>
        <label>Confirm password<input type="password" value={confirmPassword} onChange={e=>setConfirmPassword(e.target.value)} required minLength={6} autoComplete="new-password" placeholder="Confirm password"/></label>
        <label>Admin setup key<input type="password" value={setupKey} onChange={e=>setSetupKey(e.target.value)} required autoComplete="off" placeholder="Enter private setup key"/></label>
        {error && <div className="admin-error"><AlertTriangle size={16}/>{error}</div>}
        {notice && <div className="admin-notice">{notice}</div>}
        <button className="admin-primary" disabled={busy}>{busy ? 'Creating account…' : 'Create Administrator Account'}</button>
        <small>Only users with the private setup key can register as administrators. Keep this key secret.</small>
      </form>}
    </div>
  </section>;

  const emotionMax = Math.max(1, ...(data?.emotion_distribution || []).map(x => x.count));
  const trend = (data?.daily_emotion_analysis || []).slice(-14);
  return <section className="admin-shell">
    <div className="admin-header"><div><span className="admin-kicker"><ShieldCheck size={15}/> ADMIN CONTROL CENTER</span><h1>Platform analytics</h1><p>Usage, engagement and system performance overview.</p></div><div className="admin-header-actions"><button onClick={()=>loadDashboard()} disabled={busy}><RefreshCw size={16}/> Refresh</button><button onClick={signOut}><LogOut size={16}/> Sign out</button></div></div>
    {error && <div className="admin-error"><AlertTriangle size={16}/>{error}</div>}
    <div className="admin-stat-grid">
      <article><span><Users/></span><small>Total registered users</small><strong>{fmt(data?.users?.total)}</strong><em>{fmt(data?.users?.active_30_days)} active in last 30 days</em></article>
      <article><span><Activity/></span><small>Total analyses</small><strong>{fmt(data?.analyses?.total)}</strong><em>{fmt(data?.analyses?.sentiment)} sentiment · {fmt(data?.analyses?.emotion)} emotion</em></article>
      <article><span><HeartHandshake/></span><small>Recommendations generated</small><strong>{fmt(data?.recommendations?.total)}</strong><em>{fmt(data?.recommendations?.pending)} awaiting feedback</em></article>
      <article><span><Brain/></span><small>Acceptance rate</small><strong>{Number(data?.recommendations?.acceptance_rate_percent || 0).toFixed(1)}%</strong><em>{fmt(data?.recommendations?.accepted)} accepted · {fmt(data?.recommendations?.rejected)} rejected</em></article>
    </div>
    <div className="admin-grid-two">
      <article className="admin-panel"><div className="admin-panel-title"><div><span>EMOTION INSIGHTS</span><h2>Emotion distribution</h2></div><Brain/></div>
        {(data?.emotion_distribution || []).length ? data.emotion_distribution.map(row=><div className="admin-bar-row" key={row.emotion}><div><b>{row.emotion}</b><strong>{fmt(row.count)}</strong></div><div className="admin-track"><i style={{width:`${row.count / emotionMax * 100}%`}}/></div></div>) : <p className="admin-empty">No saved emotion analyses yet.</p>}
      </article>
      <article className="admin-panel"><div className="admin-panel-title"><div><span>API MONITORING</span><h2>Performance</h2></div><Activity/></div>
        <div className="admin-metric-line"><span>Average response time</span><b>{Number(data?.api_performance?.average_response_time_ms || 0).toFixed(2)} ms</b></div>
        <div className="admin-metric-line"><span>API error rate</span><b>{Number(data?.api_performance?.error_rate_percent || 0).toFixed(2)}%</b></div>
        <div className="admin-metric-line"><span>Requests measured</span><b>{fmt(data?.api_performance?.requests_since_restart)}</b></div>
        <p className="admin-footnote">{data?.api_performance?.sample_window || 'Metrics are collected while the API process is running.'}</p>
      </article>
    </div>
    <article className="admin-panel"><div className="admin-panel-title"><div><span>ACTIVITY</span><h2>Daily emotion analysis trend</h2></div><BarChart3/></div>
      {trend.length ? <div className="admin-trend-chart">{trend.map(item=><div className="admin-trend-col" key={item.date} title={`${item.date}: ${item.count} analyses`}><b>{item.count}</b><i style={{height:`${Math.max(5, item.count / Math.max(1,...trend.map(x=>x.count))*100)}%`}}/><small>{item.date.slice(5)}</small></div>)}</div> : <p className="admin-empty">No trend data available yet.</p>}
    </article>
    <div className="admin-grid-two">
      <article className="admin-panel"><div className="admin-panel-title"><div><span>USER DIRECTORY</span><h2>Registered users</h2></div><Users/></div><div className="admin-table-wrap"><table><thead><tr><th>User</th><th>Joined</th><th>Last active</th><th>Status</th></tr></thead><tbody>{users.map(u=><tr key={u.id}><td><b>{u.name}</b><small>{u.email}</small></td><td>{u.created_at ? new Date(u.created_at).toLocaleDateString() : '—'}</td><td>{dateFmt(u.last_seen_at)}</td><td><span className={u.is_admin?'admin-pill admin-pill-purple':u.active_30_days?'admin-pill':'admin-pill admin-pill-muted'}>{u.is_admin?'Admin':u.active_30_days?'Active':'Inactive'}</span></td></tr>)}</tbody></table></div></article>
      <article className="admin-panel"><div className="admin-panel-title"><div><span>RECENT RECORDS</span><h2>Journal history</h2></div><ClipboardList/></div><div className="admin-list">{(data?.recent_journals || []).map(row=><div key={`${row.kind}-${row.id}`}><b>{row.kind} · #{row.id}</b><p>{row.text}</p><small>User {row.user_id ?? 'Guest'} · {dateFmt(row.created_at)}</small></div>)}</div></article>
    </div>
    <div className="admin-grid-two">
      <article className="admin-panel"><div className="admin-panel-title"><div><span>RECOMMENDATIONS</span><h2>Recommendation history</h2></div><HeartHandshake/></div><div className="admin-list">{(data?.recommendation_history || []).map(r=><div key={r.id}><b>{r.title}</b><p>{r.emotion} · User {r.user_id}</p><small>{dateFmt(r.created_at)} · Feedback: {r.feedback || 'Pending'}</small></div>)}</div></article>
      <article className="admin-panel"><div className="admin-panel-title"><div><span>GOVERNANCE</span><h2>Audit trails</h2></div><Clock3/></div><div className="admin-list">{(data?.audit_trails || []).length ? data.audit_trails.map(a=><div key={a.id}><b>{a.action}</b><p>{a.resource || 'Platform activity'} · {a.username || `User ${a.user_id ?? '—'}`}</p><small>{dateFmt(a.created_at)}</small></div>) : <p className="admin-empty">No audit events have been recorded yet. New audit events will appear as audit logging is added to workflows.</p>}</div></article>
    </div>
    <p className="admin-disclaimer">Active users are accounts with authenticated activity in the last 30 days. API performance counters reset when the backend restarts.</p>
  </section>;
}
