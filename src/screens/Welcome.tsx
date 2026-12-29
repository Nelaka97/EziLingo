import { useState } from 'react'
import { places, words } from '../lib/data'
import { say } from '../lib/audio'
import { sfx, unlockAudio } from '../lib/sfx'
import { update } from '../lib/store'
import { cloudReady } from '../cloud/config'
import { cloud, useCloud } from '../cloud/status'
import { Btn } from '../ui/bits'
import { Hedgehog } from '../ui/Hedgehog'
import { lookVars, Scene } from '../ui/Scene'
import { GoalPicker } from './Home'
import { track } from '../lib/track'
import { GoogleButton, Recorded } from './Me'

/** First visit: meet the hedgehog, choose a daily amount and a starting point. */
export function Welcome() {
  const [step, setStep] = useState(0)
  const [name, setName] = useState('')
  const [goal, setGoal] = useState(10)
  const [startUnit, setStart] = useState(1)
  const [error, setError] = useState('')
  const signedIn = useCloud((c) => !!c.user)
  const next = () => { unlockAudio(); setStep(step + 1) }
  const finish = () => { update(() => ({ started: true, name: name.trim(), goal, startUnit })); track('start', undefined, goal); sfx.win(); location.hash = '/' }
  return (
    <main className="welcome" style={lookVars([1, 7, 4][step])}>
      <Scene unit={[1, 7, 4][step]} />
      <div className="welcome-in" key={step}>
        <Hedgehog size="100%" className="welcome-hog" mood={step === 1 ? 'cheer' : 'happy'} load={step === 0 ? 6 : step === 1 ? Math.round(goal / 5) * 2 : 10} />
        <div className="welcome-card">
          {step === 0 && <>
            <h1><span lang="lv">Sveiki! Es esmu Ezītis.</span> <small>Hi! I am Ezītis, the little hedgehog.</small></h1>
            <p className="lead">I collect Latvian words on my spines. Let’s gather {words.length} of them together on a trip around Latvia.</p>
            <label className="field"><b>What is your name?</b><input value={name} maxLength={24} autoComplete="given-name" placeholder="Your first name" onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') next() }} /></label>
            <Btn big onClick={() => { next(); void say('w-greet', 'laipni lūdzam') }}>Start</Btn>
            {cloudReady && !signedIn && <div className="have-account"><p>Already playing on another device?</p><GoogleButton onClick={() => { setError(''); cloud().then((m) => m.signIn()).catch((e: Error) => setError(e.message)) }} />{error && <p className="error" role="alert">{error}</p>}</div>}
            {cloudReady && <p className="hint">The game’s owner can see how it is used, such as lessons, scores and type of device. <Recorded /></p>}
          </>}
          {step === 1 && <><h1>How many new words a day? <small>You can change this whenever you like.</small></h1><GoalPicker value={goal} onChange={setGoal} /><Btn big onClick={next}>Choose {goal} a day</Btn></>}
          {step === 2 && <><h1>Where shall we begin? <small>Every town stays open, so you can always go back.</small></h1>
            <div className="starts" role="group" aria-label="Starting point">{([[1, 'I am new to Latvian', 'Start with hello in Rīga'], [4, 'I know the basics', 'Start with home and family in Kuldīga'], [8, 'I am halfway through A1', 'Start with food in Rēzekne']] as const).map(([u, a, b]) => <button key={u} type="button" className="start" aria-pressed={startUnit === u} style={lookVars(u)} onClick={() => { sfx.tap(); setStart(u) }}><Scene unit={u} /><span><b>{a}</b><br />{b}</span></button>)}</div>
            <Btn big onClick={finish}>Go to {places[startUnit - 1].name}</Btn></>}
        </div>
      </div>
    </main>
  )
}
