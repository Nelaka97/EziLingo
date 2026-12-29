import { useEffect, useRef, useState } from 'react'
import { badges } from '../lib/badges'
import { places, words } from '../lib/data'
import { knownCount, learnedCount, levelOf, liveStreak, merge, parseState, rankOf, ranks, xpFor } from '../lib/progress'
import { shop, type ShopItem } from '../lib/shop'
import { buy, replaceState, setGoal, setSharing, snapshot, startOver, storageWorks, update, useGame, wear } from '../lib/store'
import { setMusic, sfx, unlockAudio } from '../lib/sfx'
import { plural } from '../lib/util'
import { cloudReady } from '../cloud/config'
import { cloud, useCloud } from '../cloud/status'
import type { Player } from '../cloud/cloud'
import { Belt, Berry, Btn, Dialog, Flame } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { Sign } from '../ui/Sign'
import { GoalPicker } from './Home'
import { Stamp } from './Lessons'

export function Me() {
  const s = useGame()
  const level = levelOf(s.xp)
  const rank = rankOf(level)
  const nextRank = ranks.find((r) => r.from > level)
  const [from, to] = [xpFor(level), xpFor(level + 1)]
  return (
    <main className="page me">
      <section className="me-top">
        <Hedgehog size={190} mood="happy" outfit={s.outfit} load={Math.min(10, Math.floor(learnedCount(s) / 10))} title="Your hedgehog" />
        <div><h1>{s.name || 'Ezītis'}</h1><p className="lead">{rank.emoji} <span lang="lv">{rank.lv}</span> ({rank.en.toLowerCase()}), level {level}</p>
          <Belt share={(s.xp - from) / (to - from)} label="Progress to the next level" /><p className="hint">{to - s.xp} points to level {level + 1}{nextRank ? `. At level ${nextRank.from} you grow into: ${nextRank.lv} (${nextRank.en.toLowerCase()}).` : '.'}</p>
          <ul className="stats"><li><Flame /> <b>{liveStreak(s)}</b> day streak, best {s.bestStreak}</li><li><Berry /> <b>{s.berries}</b> berries</li><li>📖 <b>{learnedCount(s)}</b> of {words.length} words</li><li>🧠 <b>{knownCount(s)}</b> known well</li></ul></div>
      </section>
      <Account />
      <section><h2><span lang="lv">Ezīša skapis</span> <small>The hedgehog’s wardrobe</small></h2><p className="sub">You have <Berry size={18} /> {plural(s.berries, 'berry', 'berries')}. Earn more with every right answer.</p><ul className="shop">{shop.map((i) => <Item key={i.id} item={i} />)}</ul></section>
      <section><h2><span lang="lv">Latvju zīmes</span> <small>Latvian signs</small></h2><p className="sub">These old signs are woven into Latvian mittens, belts and blankets. Each one you earn brings 15 berries.</p>
        <ul className="badges">{badges.map((b) => { const got = !!s.badges[b.id]; const v = Math.min(b.value(s), b.goal); return <li key={b.id} className={got ? 'got' : ''}><Sign id={b.sign} size={66} /><b lang="lv">{b.lv}</b><span>{b.en}: {b.meaning}</span><small>{got ? 'Earned' : `${b.how} (${v} of ${b.goal})`}</small></li> })}</ul></section>
      <section><h2><span lang="lv">Pilsētu zīmogi</span> <small>Town stamps</small></h2>{places.some((p) => s.lessons[`c${p.unit}`]) ? <div className="stamps">{places.filter((p) => s.lessons[`c${p.unit}`]).map((p) => <Stamp key={p.unit} unit={p.unit} />)}</div> : <p className="empty">Pass a town challenge to collect your first stamp.</p>}</section>
      <Settings />
    </main>
  )
}

function Item({ item }: { item: ShopItem }) {
  const s = useGame()
  const freeze = item.slot === 'freeze'
  const owned = !freeze && s.owned.includes(item.id)
  const worn = !freeze && s.outfit[item.slot as 'hat'] === item.id
  const full = freeze && s.freezes >= 3
  const poor = s.berries < item.price
  return (
    <li className={worn ? 'worn' : ''}>
      {freeze ? <span className="freeze-pic" aria-hidden="true">🏖️</span> : <Hedgehog size={96} outfit={{ [item.slot]: item.id }} />}
      <b lang="lv">{item.lv}</b><span>{item.en}{freeze && `: saves your streak for one missed day. You have ${s.freezes} of 3.`}</span>
      {owned ? <Btn kind={worn ? 'quiet' : 'plain'} onClick={() => wear(item.slot as 'hat', worn ? undefined : item.id)}>{worn ? 'Take off' : 'Put on'}</Btn>
        : <Btn kind="good" disabled={poor || full} onClick={() => { buy(item.id); sfx.win() }} aria-label={`Buy ${item.en} for ${item.price} berries`}><Berry size={18} /> {full ? 'Full' : item.price}</Btn>}
    </li>
  )
}

function Account() {
  const s = useGame()
  const c = useCloud()
  const [error, setError] = useState('')
  const [asking, setAsking] = useState(false)
  if (!cloudReady) return null
  const run = (f: (m: Awaited<ReturnType<typeof cloud>>) => Promise<unknown>) => { setError(''); cloud().then(f).catch((e: Error) => setError(e.message.startsWith('Firebase') ? 'That did not work. Check your connection and try again.' : e.message)) }
  return (
    <section className="account">
      {!c.user ? <><h2>Save your progress</h2><p>Sign in with Google to keep your words safe and continue on any phone, tablet or computer.</p><GoogleButton onClick={() => run((m) => m.signIn())} /></>
        : <><h2>Your account</h2><p>Signed in as {c.user.email}. {{ idle: '', saving: 'Saving…', saved: 'Everything is saved.', error: 'Not saved yet. The game will try again when you are online.', blocked: 'The owner has closed this account, so nothing new is saved to it. Your progress stays on this device.' }[c.state]}</p>
          <label className="switch"><input type="checkbox" checked={s.board} disabled={!s.name} onChange={(e) => { const board = e.target.checked; update(() => ({ board })); run((m) => m.setBoard(board)) }} /><span>Show me on the weekly board. Everyone who signs in can see your name “{s.name || '…'}”, points and hedgehog.</span></label>
          {s.board && <Board />}
          <div className="row row-left"><Btn kind="plain" onClick={() => run((m) => m.leaveAccount())}>Sign out</Btn><Btn kind="quiet" onClick={() => setAsking(true)}>Delete my account</Btn></div></>}
      <label className="switch"><input type="checkbox" checked={s.activity} onChange={(e) => { const activity = e.target.checked; setSharing(activity); run((m) => m.setActivity(activity)) }} /><span><b>Share how I use the game</b><br />It helps the owner improve it. Turning this off also deletes what was recorded about your visits.</span></label>
      <p><Recorded /></p>
      {error && <p className="error" role="alert">{error}</p>}
      {asking && <Dialog title="Delete your account?" onClose={() => setAsking(false)}><p>This deletes your saved progress, your visits and your row on the weekly board from the server. Progress on this device stays. Google will ask you to confirm.</p><div className="row"><Btn kind="plain" onClick={() => setAsking(false)}>Keep it</Btn><Btn onClick={() => { setAsking(false); run((m) => m.deleteAccount()) }}>Delete account</Btn></div></Dialog>}
    </section>
  )
}
/** Opens a plain list of what the owner can see. */
export function Recorded() {
  const [open, setOpen] = useState(false)
  return <><button type="button" className="link" onClick={() => setOpen(true)}>What is recorded?</button>{open && <Dialog title="What is recorded" onClose={() => setOpen(false)}>
    <p>Only the person who runs this game can see it. It is stored with Google Firebase and is not used for advertising.</p>
    <ul className="plain-list"><li><b>If you sign in:</b> your Google name and email, and your saved progress.</li><li><b>If you play as a guest:</b> no name or email, only “Guest” and a random code.</li><li><b>For each visit:</b> when and how long, the pages, lessons and games you open, your scores, words you miss, and any errors.</li><li><b>Your device:</b> phone, tablet or computer, the system, browser, screen size, language and time zone.</li></ul>
    <p>You can turn off visit and device records under <b>Me</b>, in the account section. Deleting your account there removes everything.</p>
  </Dialog>}</>
}
export const GoogleButton = ({ onClick }: { onClick: () => void }) => <button type="button" className="google" onClick={onClick}><svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.500c3.5 0 6.7 1.2 9.2 3.600l6.9-6.900C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.200l8 6.200C12.4 13.7 17.7 9.5 24 9.500z" /><path fill="#4285F4" d="M47 24.600c0-1.6-.2-3.1-.4-4.600H24v9h12.900c-.6 3-2.3 5.5-4.8 7.200l7.7 6C44.4 38 47 31.8 47 24.600z" /><path fill="#FBBC05" d="M10.5 28.600a14.5 14.5 0 0 1 0-9.200l-8-6.200a24 24 0 0 0 0 21.600z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.800l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.900l-8 6.200C6.5 42.6 14.6 48 24 48z" /></svg>Sign in with Google</button>

function Board() {
  const [list, setList] = useState<Player[] | 'error'>()
  const xp = useGame((s) => s.xp)
  useEffect(() => { let live = true; const id = setTimeout(() => cloud().then((m) => m.leaderboard()).then((l) => { if (live) setList(l) }).catch(() => { if (live) setList('error') }), 900); return () => { live = false; clearTimeout(id) } }, [xp])
  if (!list) return <p className="hint">Loading the board…</p>
  if (list === 'error') return <p className="error">The board could not load. Check your connection and open this page again.</p>
  return <ol className="board">{list.map((p, i) => <li key={p.id} className={p.me ? 'is-me' : ''}><b>{i + 1}</b><Hedgehog size={44} outfit={{ hat: p.hat, neck: p.neck, face: p.face }} /><span>{p.name}</span><span className="board-streak"><Flame size={16} />{p.streak}</span><b>{p.xp}</b></li>)}</ol>
}

function Settings() {
  const s = useGame()
  const file = useRef<HTMLInputElement>(null)
  const [msg, setMsg] = useState('')
  const [asking, setAsking] = useState(false)
  const signedIn = useCloud((c) => !!c.user)
  const toggle = (k: 'sound' | 'music' | 'autoplay' | 'slow', label: string, hint: string) => <label className="switch"><input type="checkbox" checked={s[k]} onChange={(e) => { const v = e.target.checked; update(() => ({ [k]: v })); if (k === 'music') { unlockAudio(); setMusic(v) } }} /><span><b>{label}</b><br />{hint}</span></label>
  const save = () => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([JSON.stringify(snapshot())], { type: 'application/json' }))
    a.download = 'ezilingo-progress.json'
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
    setMsg('Your progress file is saved in your downloads.')
  }
  const open = async (f?: File) => {
    if (!f) return
    try {
      const got = f.size < 2e6 ? parseState(JSON.parse(await f.text())) : null
      if (!got) throw new Error()
      replaceState(merge(snapshot(), got))
      setMsg('Progress added.')
    } catch { setMsg('This is not an EziLingo progress file.') }
  }
  return (
    <section className="settings">
      <h2><span lang="lv">Iestatījumi</span> <small>Settings</small></h2>
      <div className="set-grid">
        <div><h3>Words per day</h3><GoalPicker value={s.goal} onChange={setGoal} /></div>
        <div><label className="field"><b>Your name</b><input value={s.name} maxLength={24} autoComplete="given-name" onChange={(e) => { const name = e.target.value; update(() => ({ name })) }} /></label>
          <label className="field"><b>Start new words from</b><select value={s.startUnit} onChange={(e) => { const startUnit = Number(e.target.value); update(() => ({ startUnit })) }}>{places.map((p) => <option key={p.unit} value={p.unit}>{p.unit}. {p.name}: {p.en}</option>)}</select></label></div>
        <div>{toggle('sound', 'Game sounds', 'Kokle strings and small effects')}{toggle('music', 'Background music', 'A quiet kokle that plays by itself')}{toggle('autoplay', 'Say words aloud', 'Play each new word without a tap')}{toggle('slow', 'Slow speech', 'Say everything more slowly')}</div>
        <div><h3>Your progress file</h3><p className="hint">{signedIn ? 'Your progress is saved in your account. You can also keep a copy.' : 'Your progress is saved in this browser. Keep a copy, or move it to another device.'}</p><div className="row row-left"><Btn kind="plain" onClick={save}>Save a copy</Btn><Btn kind="plain" onClick={() => file.current?.click()}>Open a copy</Btn></div><input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => { void open(e.target.files?.[0]); e.target.value = '' }} />{!storageWorks() && <p className="error">This browser does not allow saving. Save a copy before you close the page.</p>}<p role="status">{msg}</p><Btn kind="quiet" onClick={() => setAsking(true)}>Start over</Btn></div>
      </div>
      <p className="credits">The voice is computer-made from the open <a href="https://huggingface.co/RaivisDejus/Piper-lv_LV-Aivars-medium" rel="noreferrer" target="_blank">Aivars voice</a>. It is good for practice, but your teacher is the final word on pronunciation.</p>
      {asking && <Dialog title="Start over?" onClose={() => setAsking(false)}><p>This deletes your words, berries, badges and streak{signedIn ? ' on this device. Your account still has its copy, and it will come back when the game saves next. Sign out first to keep them apart' : ' from this browser'}. You cannot undo it.</p><div className="row"><Btn kind="plain" onClick={() => setAsking(false)}>Keep my progress</Btn><Btn onClick={() => { startOver(); location.hash = '/' }}>Delete everything</Btn></div></Dialog>}
    </section>
  )
}
