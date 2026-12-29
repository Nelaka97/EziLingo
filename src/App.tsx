import { useEffect, useState } from 'react'
import { levelOf, liveStreak } from './lib/progress'
import { clearToast, useGame } from './lib/store'
import { usePath } from './lib/router'
import { setMusic, sfx, unlockAudio } from './lib/sfx'
import { track } from './lib/track'
import { dialogues, grammar, topicById } from './lib/data'
import { startCloud, useCloud } from './cloud/status'
import { Berry, Flame, Icon } from './ui/bits'
import { Hedgehog } from './ui/Hedgehog'
import { Sign } from './ui/Sign'
import { Home, Town } from './screens/Home'
import { Challenge, GrammarLesson, Learn, Nothing, QuickGame, Review, Talk } from './screens/Lessons'
import { Clock, Gender, Memory, Numbers, Play, Rain, Sprint } from './screens/Play'
import { Alphabet, GrammarList, Words } from './screens/Library'
import { Me } from './screens/Me'
import { Welcome } from './screens/Welcome'

const tabs = [['/', 'map', 'Map', 'Karte'], ['/play', 'play', 'Play', 'Spēles'], ['/words', 'words', 'Words', 'Vārdi'], ['/grammar', 'grammar', 'Grammar', 'Gramatika'], ['/me', 'me', 'Me', 'Es']]
const plays: Record<string, () => React.ReactNode> = { rain: () => <Rain />, memory: () => <Memory />, sprint: () => <Sprint />, gender: () => <Gender />, numbers: () => <Numbers />, clock: () => <Clock />, listen: () => <QuickGame kind="listen" />, sentences: () => <QuickGame kind="sentences" /> }

/** Full-screen lessons and games. Returns nothing for the pages that have the menu. */
function lesson(a: string, b?: string) {
  const unit = Number(b)
  const town = Number.isInteger(unit) && unit >= 1 && unit <= 12
  if (a === 'learn') return <Learn key={`l${b}`} extra={b === 'extra'} />
  if (a === 'topic' && b && topicById.has(b)) return <Learn key={b} topic={b} />
  if (a === 'review' && (!b || topicById.has(b))) return <Review key={`r${b}`} topic={b} />
  if (a === 'grammar' && b && grammar.some((g) => g.id === b)) return <GrammarLesson key={b} id={b} />
  if (a === 'talk' && town && dialogues[unit - 1]) return <Talk key={b} unit={unit} />
  if (a === 'challenge' && town) return <Challenge key={b} unit={unit} />
  if (a === 'play' && b && plays[b]) return plays[b]()
}
function page(a: string, b?: string) {
  if (!a) return <Home />
  const unit = Number(b)
  if (a === 'town' && Number.isInteger(unit) && unit >= 1 && unit <= 12) return <Town key={b} unit={unit} />
  if (b) return null
  return { play: <Play />, words: <Words />, grammar: <GrammarList />, alphabet: <Alphabet />, me: <Me /> }[a] ?? null
}

export function App() {
  const path = usePath()
  const s = useGame()
  const [, a = '', b] = path.split('/')
  useEffect(() => { startCloud(); const f = () => { unlockAudio(); setMusic(useGame.getState().music) }; addEventListener('pointerdown', f, { once: true }); return () => removeEventListener('pointerdown', f) }, [])
  useEffect(() => { scrollTo(0, 0) }, [path])
  useEffect(() => { if (s.started) track('page', path.slice(0, 60)) }, [path, s.started])
  if (!s.started) return <Welcome />
  const full = lesson(a, b)
  const body = full ?? page(a, b)
  const active = a === 'town' ? '/' : a === 'alphabet' ? '/grammar' : `/${a}`
  return (
    <>
      {full || !body ? body ?? <Nothing title="Apmaldījāmies!" en="We got lost. This page does not exist." back="/" /> : (
        <div className="shell">
          <header className="hud">
            <a href="#/" className="logo" aria-label="EziLingo, home"><Hedgehog size={44} /><b>EziLingo</b></a>
            <a href="#/me" className="hud-stats" aria-label={`${liveStreak(s)} day streak, ${s.berries} berries, level ${levelOf(s.xp)}`}><span className={liveStreak(s) ? '' : 'dim'}><Flame lit={liveStreak(s) > 0} />{liveStreak(s)}</span><span key={s.berries} className="pop"><Berry />{s.berries}</span><span className="lvl">Level {levelOf(s.xp)}</span></a>
          </header>
          <nav className="tabs" aria-label="Main">{tabs.map(([to, icon, en, lv]) => <a key={to} href={`#${to}`} aria-current={active === to ? 'page' : undefined} onClick={() => sfx.tap()}><Icon name={icon} size={26} /><span>{en}</span><small lang="lv">{lv}</small></a>)}</nav>
          <div className="content" key={path}><Notice />{body}</div>
        </div>
      )}
      <Toast />
    </>
  )
}
/** A message from the owner, written in the panel. */
function Notice() {
  const n = useCloud((c) => c.notice)
  const [hidden, setHidden] = useState(() => { try { return localStorage.getItem('ezilingo-notice') ?? '' } catch { return '' } })
  if (!n || hidden === n.id) return null
  return <aside className="notice" aria-label="Message"><Hedgehog size={52} /><p>{n.text}</p><button type="button" className="round" aria-label="Close the message" onClick={() => { sfx.tap(); setHidden(n.id); try { localStorage.setItem('ezilingo-notice', n.id) } catch { /* shown again next time */ } }}><Icon name="close" size={20} /></button></aside>
}
function Toast() {
  const t = useGame((s) => s.toast[0])
  const goal = useGame((s) => s.goalReached)
  const [show, setShow] = useState(false)
  // A new sign waits until the current question is over.
  useEffect(() => {
    setShow(false)
    if (!t || goal) return
    let hide = 0
    const id = setInterval(() => { if (document.querySelector('.stage, .sprint, .rain, .memory')) return; clearInterval(id); setShow(true); sfx.goal(); hide = window.setTimeout(clearToast, 5200) }, 500)
    return () => { clearInterval(id); clearTimeout(hide) }
  }, [t, goal])
  if (!t || goal || !show) return null
  return <button type="button" className="toast" onClick={clearToast} role="status"><Sign id={t.sign} size={52} /><span><b lang="lv">{t.lv}</b><span>New sign: {t.en}</span><small>{t.how}. +15 berries</small></span></button>
}
