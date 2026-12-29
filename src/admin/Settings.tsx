import { useEffect, useState } from 'react'
import { Btn, Dialog } from '../ui/bits'
import { ago, dateText, timeText } from './stats'
import { Head, Panel, useDesk } from './parts'

export function Settings() {
  const { data, source, now } = useDesk()
  const [text, setText] = useState(data.notice?.text ?? '')
  const [owners, setOwners] = useState<string[]>()
  const [age, setAge] = useState(90)
  const [asking, setAsking] = useState(false)
  const [msg, setMsg] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { source.admins().then(setOwners, () => setOwners([])) }, [source])
  const act = async (f: () => Promise<string>) => { setBusy(true); setMsg(''); setError(''); try { setMsg(await f()) } catch { setError('That did not work. Check your connection and try again.') } finally { setBusy(false); setAsking(false) } }
  return (
    <>
      <Head title="Settings" period={false} />
      <p role="status" className="done-msg">{msg}</p>{error && <p className="error" role="alert">{error}</p>}
      <div className="grid2">
        <Panel title="Message to everyone" about="Shown at the top of the game, also to guests, until they close it. It appears the next time they open the game.">
          <label className="field"><b>Message</b><textarea rows={3} maxLength={400} value={text} placeholder="New lessons are here. Laimīgu Jauno gadu!" onChange={(e) => setText(e.target.value)} /></label>
          <div className="row row-left"><Btn disabled={busy || !text.trim() || text.trim() === data.notice?.text} onClick={() => void act(async () => { await source.say(text.trim()); return 'The message is showing.' })}>Show message</Btn>{data.notice && <Btn kind="plain" disabled={busy} onClick={() => void act(async () => { await source.say(''); setText(''); return 'The message is removed.' })}>Remove message</Btn>}</div>
          <p className="hint">{data.notice ? `Showing since ${dateText(data.notice.at)}, ${timeText(data.notice.at)}.` : 'No message is showing.'}</p>
        </Panel>
        <Panel title="Clear old activity" about="Deletes visits and their events. People and their progress stay. Keeping only what you use is kinder to people’s privacy.">
          <label className="field"><b>Delete visits older than</b><select value={age} onChange={(e) => setAge(Number(e.target.value))}><option value={30}>30 days</option><option value={90}>90 days</option><option value={180}>180 days</option><option value={365}>1 year</option></select></label>
          <div className="row row-left"><Btn kind="plain" disabled={busy} onClick={() => setAsking(true)}>Delete old visits</Btn></div>
        </Panel>
        <Panel title="Who can open this panel"><ul className="owners">{owners?.map((o) => <li key={o}>{o}{o === source.email && <small> you</small>}</li>) ?? <li>Loading…</li>}</ul><p className="hint">To add someone, open Firestore Database in the Firebase console and add a document to <code>admins</code> with their Google email address as its ID. To remove someone, delete their document. The panel cannot do this itself, so a stolen session cannot add owners.</p></Panel>
        <Panel title="What was done here" about="A permanent record of changes made in this panel.">{data.log.length ? <ul className="feed">{data.log.slice(0, 50).map((l) => <li key={l.id}><span>{l.what} {l.who && <b>{l.who}</b>}<small>{l.by}</small></span><time title={`${dateText(l.at)}, ${timeText(l.at)}`}>{ago(l.at, now)}</time></li>)}</ul> : <p className="none">Nothing yet.</p>}</Panel>
      </div>
      {asking && <Dialog title={`Delete visits older than ${age === 365 ? '1 year' : `${age} days`}?`} onClose={() => setAsking(false)}><p>They disappear from the activity log and the figures for good. Download the activity first if you want a copy.</p><div className="row"><Btn kind="plain" onClick={() => setAsking(false)}>Keep them</Btn><Btn className="btn-no" disabled={busy} onClick={() => void act(async () => { const n = await source.tidy(age); return n ? `Deleted ${n} visits.` : 'There were no visits that old.' })}>Delete visits</Btn></div></Dialog>}
    </>
  )
}
