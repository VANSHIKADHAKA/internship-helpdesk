import React, { useState, useEffect, useReducer } from 'react'
import { createRoot } from 'react-dom/client'
import './style.css'

const STATUS = ['Open', 'In Progress', 'Waiting for Student', 'Resolved', 'Rejected']
const PROGRAMMES = ['Software Engineering', 'Digital Marketing', 'Advanced Digital Marketing', 'AI/ML', 'SE Certification']
const P = {
  lock: <><rect x="5" y="11" width="14" height="9" rx="2" /><path d="M8 11V8a4 4 0 0 1 8 0v3" /></>,
  card: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="M3 10h18" /></>,
  video: <><rect x="3" y="6" width="12" height="12" rx="2" /><path d="m15 11 6-3v8l-6-3" /></>,
  cal: <><rect x="4" y="5" width="16" height="15" rx="2" /><path d="M4 10h16M9 3v4M15 3v4" /></>,
  users: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 5a3 3 0 0 1 0 6M18 15c2 .5 3 2 3 5" /></>,
  award: <><circle cx="12" cy="9" r="5" /><path d="m9 13-1 8 4-2 4 2-1-8" /></>,
  chat: <path d="M4 5h16v11H9l-5 4z" />
}
const Icon = ({ n }) => <svg className="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{P[n]}</svg>
const CATS = { 'Login/Registration': 'lock', 'Fee and Payment': 'card', 'Batch and Session Link': 'video', 'Attendance': 'cal', 'Project and Mentor': 'users', 'Certificate': 'award', 'Other': 'chat' }
const Options = ({ list }) => list.map(x => <option key={x}>{x}</option>)
const form = e => Object.fromEntries(new FormData(e.target))
const Badge = ({ v }) => <span className={'badge ' + v.replaceAll(' ', '')}>{v}</span>

async function api(path, { token, body, method } = {}) {
  const res = await fetch('/api' + path, {
    method: method || (body ? 'POST' : 'GET'),
    headers: { 'Content-Type': 'application/json', ...(token && { Authorization: 'Bearer ' + token }) },
    body: body && JSON.stringify(body)
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) throw Error(typeof data.detail === 'string' ? data.detail : 'Please check your input')
  return data
}

function Report({ user, track }) {
  const [code, setCode] = useState(''), [err, setErr] = useState(''), [cat, setCat] = useState('Certificate'), [copied, setCopied] = useState(false)
  async function submit(e) {
    e.preventDefault(); setErr('')
    const f = form(e)
    try { setCode((await api('/tickets', { token: user?.token, body: { ...f, category: cat, anonymous: !user || !!f.anonymous } })).code) }
    catch (x) { setErr(x.message) }
  }
  if (code) return <section className="card center pop">
    <span className="check"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><path d="m5 12 5 5 9-10" /></svg></span>
    <h2>Ticket submitted</h2><div className="code">{code}</div><small>Save this ID. You will need it to track your ticket.</small>
    <div className="actions"><button onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true))}>{copied ? 'Copied' : 'Copy ID'}</button>
      <button className="secondary" onClick={() => track(code)}>Track ticket</button>
      <button className="ghost" onClick={() => { setCode(''); setCopied(false) }}>New ticket</button></div></section>
  return <><header className="hero"><h1>How can we help?</h1><p>Choose a topic, describe the problem and follow your ticket until it is resolved.</p></header>
    <h3 className="label">1. Select a topic</h3>
    <div className="tiles">{Object.entries(CATS).map(([name, icon]) => <button type="button" key={name} className={cat === name ? 'on' : ''} onClick={() => setCat(name)}><span className="ic"><Icon n={icon} /></span>{name}</button>)}</div>
    <h3 className="label">2. Describe the problem</h3>
    <form className="card" onSubmit={submit}>
      <div className="grid2"><select name="programme"><Options list={PROGRAMMES} /></select>
        <input name="batch" placeholder="Batch (optional)" maxLength="60" /></div>
      {user && <input name="enrolment" placeholder="Enrolment ID (optional, not saved if anonymous)" maxLength="40" />}
      <input name="subject" placeholder="Subject" required minLength="5" maxLength="120" />
      <textarea name="description" placeholder="What happened?" rows="5" required minLength="10" maxLength="2000" />
      {user ? <label className="check-row"><input type="checkbox" name="anonymous" /> Submit anonymously</label> : <small>You are reporting anonymously. Log in to keep a history of your tickets.</small>}
      {err && <p className="error">{err}</p>}<button>Submit ticket</button></form></>
}
function Track({ initial }) {
  const [t, setT] = useState(null), [err, setErr] = useState('')
  const load = code => api('/tickets/' + encodeURIComponent(code)).then(d => { setT(d); setErr('') }).catch(x => { setT(null); setErr(x.message) })
  useEffect(() => { if (initial) load(initial) }, [initial])
  return <section className="card"><h2>Track status</h2>
    <form className="row" onSubmit={e => { e.preventDefault(); load(form(e).code) }}>
      <input name="code" defaultValue={initial} placeholder="MPI-YYYYMMDD-XXXXXXXX" required /><button>Track</button></form>
    {err && <p className="error">{err}</p>}
    {t && <><h3>{t.subject} <Badge v={t.status} /></h3><small>{t.programme} · {t.category} · {t.priority} priority</small>
      <div className="steps">{['Open', 'In Progress', t.status === 'Rejected' ? 'Rejected' : 'Resolved'].map((s, i) => <span key={s} className={i <= ({ Open: 0, 'In Progress': 1, 'Waiting for Student': 1 }[t.status] ?? 2) ? 'done' : ''}>{s}</span>)}</div>
      {t.status === 'Waiting for Student' && <form className="row" onSubmit={e => { e.preventDefault(); api(`/tickets/${t.code}/reply`, { body: form(e) }).then(() => load(t.code)).catch(x => setErr(x.message)) }}>
        <input name="message" placeholder="Your reply (visible to anyone with the ticket ID)" required minLength="2" maxLength="500" /><button>Reply</button></form>}
      <ul className="timeline">{t.history.map((h, i) => <li key={i}><b>{h.status}</b> {h.note}<br /><small>{new Date(h.at).toLocaleString()}</small></li>)}</ul></>}
  </section>
}

function Login({ done }) {
  const [isNew, setNew] = useState(false), [err, setErr] = useState('')
  return <form className="card narrow" onSubmit={e => { e.preventDefault(); api('/auth/' + (isNew ? 'register' : 'login'), { body: form(e) }).then(done).catch(x => setErr(x.message)) }}>
    <h2>{isNew ? 'Create account' : 'Log in'}</h2>
    <input name="email" type="email" placeholder="Email" required />
    <input name="password" type="password" placeholder="Password (min 6)" required minLength="6" />
    {err && <p className="error">{err}</p>}<button>Continue</button>
    <button type="button" className="ghost" onClick={() => setNew(!isNew)}>{isNew ? 'I have an account' : 'Create an account'}</button>
  </form>
}

function Mine({ user, track }) {
  const [list, setList] = useState([]), [err, setErr] = useState('')
  useEffect(() => { api('/my/tickets', user).then(setList).catch(x => setErr(x.message)) }, [])
  return <section className="card"><h2>My tickets</h2>{err && <p className="error">{err}</p>}
    {!list.length && <small>Nothing here yet.</small>}
    {list.map(t => <div className="item" key={t.code} onClick={() => track(t.code)}><span>{t.subject}<br /><small>{t.code}</small></span><Badge v={t.status} /></div>)}
  </section>
}

function reducer(list, a) {
  return a.type === 'load' ? a.list : list.map(t => t.code === a.patch.code ? { ...t, ...a.patch } : t)
}

function Admin({ user }) {
  const [list, dispatch] = useReducer(reducer, [])
  const [filter, setFilter] = useState('All'), [prog, setProg] = useState(''), [kind, setKind] = useState(''), [q, setQ] = useState(''), [sel, setSel] = useState(null), [err, setErr] = useState('')
  useEffect(() => { api('/admin/tickets', user).then(l => dispatch({ type: 'load', list: l })).catch(x => setErr(x.message)) }, [])
  const open = list.find(t => t.code === sel)
  async function save(e) {
    e.preventDefault()
    try { dispatch({ type: 'patch', patch: await api('/admin/tickets/' + sel, { ...user, method: 'PATCH', body: form(e) }) }); setSel(null); setErr('') }
    catch (x) { setErr(x.message) }
  }
  return <>
    <div className="stats">{['All', ...STATUS].map(s => <button key={s} className={'stat' + (filter === s ? ' on' : '')} onClick={() => setFilter(s)}>
      <b>{s === 'All' ? list.length : list.filter(t => t.status === s).length}</b>{s}</button>)}</div>
    {err && <p className="error">{err}</p>}
    <div className="row filters"><input placeholder="Search ticket ID" value={q} onChange={e => setQ(e.target.value)} />
      <select value={prog} onChange={e => setProg(e.target.value)}><option value="">All programmes</option><Options list={PROGRAMMES} /></select>
      <select value={kind} onChange={e => setKind(e.target.value)}><option value="">All categories</option><Options list={Object.keys(CATS)} /></select></div>
    <section className="card">{list.filter(t => (filter === 'All' || t.status === filter) && (!prog || t.programme === prog) && (!kind || t.category === kind) && t.code.includes(q.trim().toUpperCase())).map(t =>
      <div className="item" key={t.code} onClick={() => setSel(t.code)}><span>{t.subject}<br /><small>{t.code} · {t.category} · {t.programme} · {t.reporter}</small></span>
        <span><Badge v={t.priority} /> <Badge v={t.status} /></span></div>)}
      {!list.length && <small>No tickets yet.</small>}</section>
    {open && <form className="card" key={sel} onSubmit={save}><h3>{open.subject}</h3><p>{open.description}</p><small>{open.programme} · {open.batch || "No batch"} · {open.enrolment || "No enrolment ID"}</small>
      <div className="row"><select name="status" defaultValue={open.status}>{STATUS.map(s => <option key={s}>{s}</option>)}</select>
        <select name="priority" defaultValue={open.priority}>{['Low', 'Medium', 'High'].map(s => <option key={s}>{s}</option>)}</select></div>
      <textarea name="note" placeholder="Resolution note (visible to anyone with the ticket ID)" maxLength="500" /><button>Save update</button></form>}
  </>
}

const FAQS = [
  ['I cannot find my session link', 'Check your batch details after logging in to the internship portal. If it is missing, raise a Batch and Session Link ticket.'],
  ['My payment went through but shows unpaid', 'Raise a Fee and Payment ticket with the date of payment. Never share card numbers or OTPs.'],
  ['When will I get my certificate?', 'Confirm your project and attendance are complete, then raise a Certificate ticket.']]
const Help = () => <section className="card"><h2>Frequently asked questions</h2>{FAQS.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</section>

function App() {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user') || 'null'))
  const [page, setPage] = useState('Report'), [code, setCode] = useState('')
  const sign = u => { u ? localStorage.setItem('user', JSON.stringify(u)) : localStorage.removeItem('user'); setUser(u); setPage(u?.role === 'admin' ? 'Dashboard' : 'Report') }
  const go = p => { setCode(''); setPage(p) }
  const track = c => { setCode(c); setPage('Track') }
  const tabs = ['Report', 'Track', 'Help', ...(user ? [user.role === 'admin' ? 'Dashboard' : 'My tickets'] : ['Login'])]
  return <><nav><strong><img src="/logo.png" alt="" onError={e => e.target.remove()} />Internship Help Desk</strong><div>{tabs.map(p => <button key={p} className={page === p ? 'on' : ''} onClick={() => go(p)}>{p}</button>)}
    {user && <button onClick={() => sign(null)}>Logout</button>}</div></nav>
    <main>{page === 'Report' && <Report user={user} track={track} />}{page === 'Track' && <Track initial={code} />}
      {page === 'Help' && <Help />}
      {page === 'Login' && <Login done={sign} />}{page === 'My tickets' && <Mine user={user} track={track} />}
      {page === 'Dashboard' && <Admin user={user} />}
      </main></>
}
createRoot(document.getElementById('root')).render(<App />)
