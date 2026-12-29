import type { ReactNode } from 'react'

export interface Look { top: string; bottom: string; main: string; deep: string; soft: string }
/** One colour family per town. main is for buttons (white text is readable on it), soft is a page tint. */
export const looks: Look[] = [
  { top: '#ff9a5a', bottom: '#ffe0a3', main: '#c4400a', deep: '#962f04', soft: '#fff1e2' },
  { top: '#2bb3f0', bottom: '#c9f1ff', main: '#0a6ea1', deep: '#075074', soft: '#e3f6ff' },
  { top: '#19b7b1', bottom: '#d3fbe9', main: '#08756f', deep: '#05534f', soft: '#e0f8f3' },
  { top: '#f58bb0', bottom: '#ffe3d6', main: '#c92a63', deep: '#961b47', soft: '#ffeaf0' },
  { top: '#4a7df0', bottom: '#cfe6ff', main: '#2f5fd8', deep: '#2145a3', soft: '#e8f0ff' },
  { top: '#ffc02e', bottom: '#fff3c0', main: '#a86400', deep: '#7d4a00', soft: '#fff6d8' },
  { top: '#8ad14f', bottom: '#effbc9', main: '#37791a', deep: '#2d6613', soft: '#eefadd' },
  { top: '#4ec3ff', bottom: '#e0f9d8', main: '#1b7f4d', deep: '#115c37', soft: '#e4f8ea' },
  { top: '#8a63f2', bottom: '#ffd1ec', main: '#6b3fd9', deep: '#4c2aa3', soft: '#f1eaff' },
  { top: '#f2637e', bottom: '#ffdfb0', main: '#c22f4c', deep: '#922036', soft: '#ffeceb' },
  { top: '#ff8e3c', bottom: '#ffeab0', main: '#ad4d08', deep: '#8a3c05', soft: '#fff0de' },
  { top: '#3557c9', bottom: '#b9d5ff', main: '#3a4fc4', deep: '#293a96', soft: '#e9edff' },
]
export const look = (unit: number) => looks[unit - 1]
export const lookVars = (unit: number) => {
  const l = look(unit)
  return { '--main': l.main, '--deep': l.deep, '--soft': l.soft, '--sky': l.top, '--sky2': l.bottom } as React.CSSProperties
}

const Cloud = ({ x, y, s = 1, slow = false }: { x: number; y: number; s?: number; slow?: boolean }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><path className={slow ? 'drift slow' : 'drift'} d="M0 20a18 18 0 0 1 26-22 26 26 0 0 1 48-2 20 20 0 0 1 22 24z" fill="#fff" opacity=".85" /></g>
)
const Pine = ({ x, y, s = 1, c = '#12734b' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-4" y="-14" width="8" height="16" fill="#6a4023" /><path d="M0-96l24 38H12l20 28H16l16 20h-64l16-20h-16l20-28h-12z" fill={c} /></g>
)
const Birch = ({ x, y, s = 1, c = '#7ac74f' }: { x: number; y: number; s?: number; c?: string }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}><rect x="-4" y="-70" width="8" height="72" fill="#fff" /><path d="M-4-20h5M-1-36h5M-4-50h4" stroke="#333d5c" strokeWidth="3" /><ellipse cx="0" cy="-82" rx="28" ry="36" fill={c} /><ellipse cx="-8" cy="-92" rx="14" ry="18" fill="#fff" opacity=".18" /></g>
)
const House = ({ x, y, w = 60, h = 50, wall = '#fff', roof = '#d9480f', win = '#ffd76a' }: { x: number; y: number; w?: number; h?: number; wall?: string; roof?: string; win?: string }) => (
  <g transform={`translate(${x} ${y})`}><rect y={-h} width={w} height={h} fill={wall} /><path d={`M-8 ${-h}L${w / 2} ${-h - w * 0.55}L${w + 8} ${-h}z`} fill={roof} /><rect x={w * 0.16} y={-h * 0.72} width={w * 0.22} height={h * 0.28} fill={win} /><rect x={w * 0.62} y={-h * 0.72} width={w * 0.22} height={h * 0.28} fill={win} /></g>
)
const Water = ({ y, c, c2 }: { y: number; c: string; c2: string }) => (
  <g><rect x="-100" y={y} width="1000" height="200" fill={c} />{[0, 1, 2].map((i) => <path key={i} className={i % 2 ? 'wave back' : 'wave'} d={`M-160 ${y + 14 + i * 26}${'q20-10 40 0t40 0'.repeat(14)}`} fill="none" stroke={c2} strokeWidth="5" strokeLinecap="round" opacity={0.7 - i * 0.15} />)}</g>
)
const Hills = ({ a, b, y = 300 }: { a: string; b: string; y?: number }) => (
  <g><path d={`M-20 ${y + 10}Q120 ${y - 70} 300 ${y - 6}T640 ${y - 20}T840 ${y - 30}V420H-20z`} fill={a} /><path d={`M-20 ${y + 50}Q180 ${y} 420 ${y + 44}T840 ${y + 26}V420H-20z`} fill={b} /></g>
)

const towns: (() => ReactNode)[] = [
  // Rīga: church spires, old houses, the Daugava
  () => <>
    <g fill="#c2571f"><path d="M150 330V150h50v180zM144 150l31-34 31 34zM166 118l9-62 9 62zM300 330V190h40v140zM296 190l24-90 24 90zM560 330V170h46v160zM553 170h60l-12-26h-36zM571 144l12-70 12 70z" /></g>
    <g fill="#8a2f0c"><rect x="173" y="40" width="4" height="22" /><circle cx="175" cy="112" r="8" /><rect x="318" y="86" width="4" height="18" /><rect x="581" y="60" width="4" height="18" /><path d="M168 170h14v24h-14zM312 206h14v24h-14zM576 190h14v24h-14z" /></g>
    <House x={214} y={330} w={70} h={96} wall="#ffd98a" roof="#b23a1d" /><House x={352} y={330} w={62} h={84} wall="#ff8f7a" roof="#8a2f0c" /><House x={428} y={330} w={70} h={110} wall="#8fd0c8" roof="#b23a1d" /><House x={500} y={330} w={54} h={80} wall="#fff1cf" roof="#8a2f0c" /><House x={622} y={330} w={74} h={92} wall="#f7b6c4" roof="#b23a1d" /><House x={64} y={330} w={74} h={82} wall="#bfe0a8" roof="#8a2f0c" />
    <Water y={326} c="#3f8fd6" c2="#a8dcff" />
  </>,
  // Jūrmala: beach, sea, wooden villa
  () => <>
    <circle cx="610" cy="110" r="46" fill="#fff3b0" /><Water y={215} c="#1c8fd1" c2="#bdeeff" />
    <g className="bob"><path d="M330 226h80l-14 22h-54z" fill="#fff" /><path d="M368 222v-74l38 66z" fill="#f0355e" /><path d="M364 222v-60l-26 52z" fill="#ffd76a" /></g>
    <path d="M-20 330Q200 268 430 306T840 280V420H-20z" fill="#ffe2a0" /><path d="M-20 372Q240 330 480 360T840 340V420H-20z" fill="#f9cd78" />
    <g><rect x="86" y="222" width="126" height="98" fill="#fff" /><path d="M74 224l75-54 75 54z" fill="#17a66a" /><rect x="136" y="150" width="28" height="60" fill="#fff" /><path d="M130 152l20-34 20 34z" fill="#17a66a" /><g fill="#8fd6f5"><rect x="100" y="244" width="20" height="28" /><rect x="178" y="244" width="20" height="28" /><rect x="142" y="166" width="16" height="22" /></g><rect x="138" y="262" width="22" height="58" fill="#0b7fb8" /></g>
    <g><path d="M560 330l10-92" stroke="#8a5730" strokeWidth="6" /><path d="M506 262q62-66 126 14-20-6-32 0-14-10-30-2-14-10-30-4-14-14-34-8" fill="#f0355e" /><path d="M540 270q8-34 30-40 22 14 30 46-14-10-30-2-14-10-30-4" fill="#fff" /></g>
    <Pine x={36} y={330} s={1.2} /><Pine x={250} y={312} s={0.9} />
  </>,
  // Ventspils: lighthouse, painted cow
  () => <>
    <Water y={236} c="#0f9aa0" c2="#c6fff2" /><path d="M-20 300Q160 250 380 296T840 268V420H-20z" fill="#66c26b" /><path d="M-20 356Q260 310 520 348T840 326V420H-20z" fill="#3fa552" />
    <g><path d="M596 300l12-170h44l12 170z" fill="#fff" /><path d="M605 176h50l3 34h-56zM600 244h60l3 34h-66z" fill="#f0355e" /><rect x="600" y="118" width="60" height="12" fill="#1e2a5a" /><rect x="612" y="88" width="36" height="30" fill="#ffe27a" className="glow" /><path d="M604 90l26-26 26 26z" fill="#f0355e" /></g>
    <g transform="translate(180 262)"><path d="M10 30h104q14 0 14 16v44h-16V74H34v16H18V52q-8-4-8-22" fill="#fff" /><circle cx="40" cy="46" r="13" fill="#18a9e6" /><circle cx="70" cy="58" r="10" fill="#ffb21a" /><circle cx="98" cy="46" r="13" fill="#f0355e" /><path d="M-22 22q0-18 20-18h14q14 0 14 18t-24 22q-24-2-24-22" fill="#fff" /><path d="M-20 6l-8-14M10 4l8-14" stroke="#c98a4f" strokeWidth="6" strokeLinecap="round" /><ellipse cx="-3" cy="34" rx="15" ry="9" fill="#ff9db0" /><circle cx="-10" cy="18" r="3" fill="#1e2a5a" /><circle cx="6" cy="18" r="3" fill="#1e2a5a" /></g>
    <Pine x={430} y={320} s={0.9} /><Pine x={478} y={326} s={1.15} />
  </>,
  // Kuldīga: brick bridge over the wide Venta waterfall
  () => <>
    <Hills a="#a4cf74" b="#7dba5a" y={210} /><House x={70} y={232} w={66} h={46} wall="#fff" roof="#b23a1d" /><House x={640} y={226} w={74} h={50} wall="#ffd98a" roof="#8a2f0c" /><Birch x={180} y={236} /><Birch x={610} y={232} s={0.8} />
    <rect x="-20" y="262" width="860" height="160" fill="#4aa3dc" />
    <g><path d="M-20 214h840v62H790a42 42 0 0 0-84 0h-28a42 42 0 0 0-84 0h-28a42 42 0 0 0-84 0h-28a42 42 0 0 0-84 0h-28a42 42 0 0 0-84 0h-28a42 42 0 0 0-84 0H118a42 42 0 0 0-84 0H-20z" fill="#c8502b" /><rect x="-20" y="206" width="860" height="12" fill="#e67a4c" /><path d="M0 232h60M130 238h50M240 230h60M352 238h40M460 230h60M580 238h40M690 230h60" stroke="#e67a4c" strokeWidth="5" /></g>
    <path d="M-20 322H820v32H-20z" fill="#e8f8ff" /><g className="fall" stroke="#9fd6f5" strokeWidth="6" strokeLinecap="round">{Array.from({ length: 28 }, (_, i) => <path key={i} d={`M${i * 30} ${326 + (i % 3) * 3}v18`} />)}</g><rect x="-20" y="352" width="860" height="70" fill="#2f86c4" />
    <g fill="#c9d7e0"><path d="M90 170q16-14 32 0M300 150q16-14 32 0" stroke="#fff" strokeWidth="4" fill="none" /></g>
  </>,
  // Liepāja: tram, wind, sea
  () => <>
    <Water y={226} c="#2b62c9" c2="#a9ccff" /><path d="M-20 318H840V420H-20z" fill="#ffdf9e" /><path d="M-20 336H840V420H-20z" fill="#5b6a94" /><path d="M-20 372H840" stroke="#c9d3ee" strokeWidth="5" />
    <House x={40} y={320} w={80} h={96} wall="#ffb3a0" roof="#2145a3" /><House x={620} y={320} w={90} h={110} wall="#ffe08a" roof="#c22f4c" />
    <g className="tram"><rect x="230" y="236" width="270" height="118" rx="20" fill="#fff" /><path d="M230 300h270v34a20 20 0 0 1-20 20H250a20 20 0 0 1-20-20z" fill="#f0355e" /><g fill="#7fc4f7"><rect x="250" y="254" width="42" height="38" rx="5" /><rect x="304" y="254" width="42" height="38" rx="5" /><rect x="358" y="254" width="42" height="38" rx="5" /><rect x="424" y="254" width="58" height="38" rx="5" /></g><path d="M330 236l24-28 28 28M340 206h30" stroke="#1e2a5a" strokeWidth="5" fill="none" /><circle cx="290" cy="358" r="13" fill="#1e2a5a" /><circle cx="440" cy="358" r="13" fill="#1e2a5a" /><circle cx="486" cy="322" r="7" fill="#ffe27a" /></g>
    <path d="M-20 204H840" stroke="#1e2a5a" strokeWidth="3" opacity=".6" />
    <g fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" opacity=".9" className="gust"><path d="M90 110h120q26 0 26-20t-22-18M130 138h190q24 0 24 18t-20 16M480 96h110q22 0 22-18t-18-16" /></g>
  </>,
  // Jelgava: palace by the river, clock tower
  () => <>
    <Hills a="#c9de7a" b="#a8cc5c" y={270} />
    <g><rect x="250" y="206" width="430" height="104" fill="#fff" /><rect x="430" y="176" width="76" height="134" fill="#fff4cf" /><path d="M244 208l14-34h162l10 34zM500 208l10-34h162l14 34z" fill="#c8502b" /><path d="M424 178l44-38 44 38z" fill="#c8502b" /><g fill="#f3b23c">{[266, 296, 326, 356, 386, 524, 554, 584, 614, 644].flatMap((x) => [222, 262].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="14" height="24" />))}<rect x="444" y="200" width="14" height="28" /><rect x="478" y="200" width="14" height="28" /></g><path d="M452 310v-40a16 16 0 0 1 32 0v40z" fill="#a86400" /></g>
    <g><rect x="110" y="120" width="70" height="200" fill="#e98a5b" /><path d="M104 122l41-76 41 76z" fill="#8a3c05" /><circle cx="145" cy="164" r="24" fill="#fff" stroke="#7d4a00" strokeWidth="5" /><path d="M145 164V148M145 164l11 6" stroke="#1e2a5a" strokeWidth="4" strokeLinecap="round" /><rect x="134" y="214" width="22" height="34" fill="#ffd76a" /></g>
    <Water y={334} c="#4aa3dc" c2="#c4ecff" /><Birch x={222} y={318} s={0.9} /><Birch x={724} y={312} />
  </>,
  // Bauska: castle and market stalls
  () => <>
    <Hills a="#7cc04a" b="#5aa634" y={250} />
    <g fill="#cdb693"><rect x="470" y="130" width="78" height="140" /><rect x="640" y="150" width="70" height="120" /><rect x="540" y="180" width="110" height="90" /><path d="M464 112h18v20h-18zM498 112h18v20h-18zM532 112h20v20h-20zM634 134h16v18h-16zM664 134h16v18h-16zM696 134h18v18h-18z" /></g><g fill="#7b6547"><rect x="496" y="160" width="14" height="34" /><rect x="668" y="176" width="14" height="30" /><path d="M578 270v-30a18 18 0 0 1 36 0v30z" /></g>
    {([[60, '#f0355e'], [230, '#18a9e6'], [400, '#ffb21a']] as const).map(([x, c], k) => <g key={x} transform={`translate(${x} 0)`}><path d="M8 262v104M132 262v104" stroke="#8a5730" strokeWidth="7" /><path d="M-6 268l16-42h120l16 42z" fill={c} /><path d="M22 268l8-42h24l-4 42zM78 268l-2-42h24l6 42z" fill="#fff" /><path d="M0 312h140v56H0z" fill="#b9793f" />{[14, 38, 62, 86, 110, 128].map((a, i) => <circle key={a} cx={a} cy={310} r="12" fill={[['#f0355e', '#ffb21a'], ['#17a66a', '#8ad14f'], ['#ff7a1a', '#7a4bd8']][k][i % 2]} />)}</g>)}
    <rect x="-20" y="366" width="860" height="60" fill="#3f8a1c" />
  </>,
  // Rēzekne: lakes, bread and clay jugs
  () => <>
    <Hills a="#8fd18a" b="#5dbb72" y={220} /><ellipse cx="560" cy="286" rx="230" ry="42" fill="#39a7ea" /><path className="wave" d="M390 284q20-10 40 0t40 0 40 0 40 0M480 304q20-10 40 0t40 0 40 0" fill="none" stroke="#c4ecff" strokeWidth="5" strokeLinecap="round" /><Pine x={330} y={262} s={0.8} /><Pine x={720} y={262} s={0.95} /><Pine x={764} y={272} s={1.1} /><House x={620} y={246} w={56} h={36} wall="#fff" roof="#d9480f" />
    <path d="M-20 330H840V420H-20z" fill="#fff" />{Array.from({ length: 27 }, (_, i) => <path key={i} d={`M${i * 32 - 20} 346l16-10 16 10-16 10z`} fill="#d7263d" />)}
    <g transform="translate(60 210)"><path d="M10 124q-14-60 18-84V10h46v30q34 24 18 84z" fill="#a34a1f" /><path d="M74 24q38 0 26 50" fill="none" stroke="#a34a1f" strokeWidth="11" /><path d="M6 78h92M8 92h88" stroke="#ffd76a" strokeWidth="5" /></g>
    <g transform="translate(190 262)"><path d="M0 72q-8-62 66-62t66 62z" fill="#6a4023" /><path d="M24 30l18 16M54 18l18 18M86 18l16 18" stroke="#c98a4f" strokeWidth="6" strokeLinecap="round" /></g>
    <path className="steam" d="M112 200q-10-14 0-26t0-26M136 200q-10-14 0-26t0-26" fill="none" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
  </>,
  // Daugavpils: colour-field paintings, fortress gate, fireworks
  () => <>
    <g className="spark" strokeWidth="6" strokeLinecap="round">{([[150, 100, '#ffe27a'], [650, 90, '#fff'], [420, 70, '#ffb3dd']] as const).map(([x, y, c]) => <g key={x} stroke={c} transform={`translate(${x} ${y})`}>{[0, 45, 90, 135, 180, 225, 270, 315].map((a) => <path key={a} transform={`rotate(${a})`} d="M14 0h18" />)}</g>)}</g>
    <Hills a="#a48bea" b="#8468d8" y={270} />
    <g><path d="M250 330V190h300v140h-90v-50a60 60 0 0 0-120 0v50z" fill="#c8502b" /><rect x="236" y="176" width="328" height="20" fill="#fff" /><path d="M290 176l110-48 110 48z" fill="#e67a4c" /><g fill="#fff"><rect x="276" y="210" width="12" height="100" /><rect x="312" y="210" width="12" height="100" /><rect x="476" y="210" width="12" height="100" /><rect x="512" y="210" width="12" height="100" /></g></g>
    <g><rect x="70" y="196" width="112" height="136" fill="#fff" /><rect x="80" y="206" width="92" height="116" fill="#f0355e" /><rect x="88" y="214" width="76" height="46" fill="#ff8a1f" /><rect x="88" y="270" width="76" height="44" fill="#8c1233" /><path d="M90 332l-14 40M162 332l14 40" stroke="#6a4023" strokeWidth="7" /></g>
    <g transform="translate(620 230)"><circle cx="44" cy="80" r="38" fill="#e08a2e" /><circle cx="44" cy="36" r="26" fill="#e08a2e" /><circle cx="44" cy="66" r="13" fill="#5b2c0b" /><path d="M39-60h10V70H39z" fill="#5b2c0b" /><rect x="33" y="-76" width="22" height="22" fill="#5b2c0b" /></g>
    <rect x="-20" y="346" width="860" height="80" fill="#5a3cbf" />
  </>,
  // Cēsis: medieval castle with a lantern
  () => <>
    <Hills a="#b9c46a" b="#8aa748" y={262} />
    <g fill="#d9cbb2"><path d="M250 320V130h110v190zM520 320V160h92v160z" /><rect x="350" y="200" width="180" height="120" /><path d="M350 200l26-24 30 20 40-30 34 26 24-16 26 24z" /></g><path d="M240 132l65-84 65 84z" fill="#a83a2c" /><path d="M510 162l56-72 56 72z" fill="#a83a2c" /><g fill="#6d5a40"><rect x="296" y="160" width="16" height="40" /><rect x="296" y="230" width="16" height="34" /><rect x="558" y="190" width="14" height="36" /><path d="M420 320v-50a22 22 0 0 1 44 0v50z" /></g>
    <path d="M305 48V20M305 22h36l-10 9 10 9h-36" stroke="#8a1f2f" strokeWidth="4" fill="#d7263d" />
    <g transform="translate(120 230)"><path d="M10-10h44M32-26v16" stroke="#1e2a5a" strokeWidth="6" strokeLinecap="round" /><rect x="6" y="-6" width="52" height="68" rx="8" fill="#1e2a5a" /><rect x="14" y="4" width="36" height="48" rx="4" fill="#ffd76a" className="glow" /><path d="M32 16q14 16 0 30-14-14 0-30" fill="#ff7a1a" /></g>
    <Pine x={690} y={330} s={1.3} /><Pine x={744} y={320} s={1} /><Birch x={210} y={326} s={0.8} c="#f3b23c" /><rect x="-20" y="342" width="860" height="80" fill="#5f8233" />
  </>,
  // Sigulda: cable car across the Gauja valley in autumn
  () => <>
    <path d="M-20 420V150q120 0 190 110t230 118 230-118 210-124V420z" fill="#ffb84a" /><path d="M-20 420V210q100 10 170 100t250 76 250-84 170-96V420z" fill="#f07f2c" />
    {([[30, 190, 1, '#e0452b'], [80, 222, 1.1, '#ffd24a'], [128, 262, 1, '#d9630f'], [700, 226, 1.1, '#ffd24a'], [750, 190, 1, '#e0452b'], [650, 270, 0.9, '#c94a16'], [180, 312, 0.9, '#f0b429'], [600, 316, 0.8, '#f0b429']] as const).map(([x, y, s, c]) => <Birch key={x} x={x} y={y} s={s} c={c} />)}
    <Water y={366} c="#3c93cf" c2="#c4ecff" /><path d="M0 120Q400 170 800 104" stroke="#1e2a5a" strokeWidth="4" fill="none" />
    <g className="cable"><path d="M392 143v30" stroke="#1e2a5a" strokeWidth="6" /><rect x="334" y="172" width="118" height="68" rx="14" fill="#ffd24a" /><path d="M334 214h118v12a14 14 0 0 1-14 14h-90a14 14 0 0 1-14-14z" fill="#d7263d" /><g fill="#8fd6f5"><rect x="346" y="184" width="28" height="24" rx="4" /><rect x="380" y="184" width="28" height="24" rx="4" /><rect x="414" y="184" width="28" height="24" rx="4" /></g></g>
  </>,
  // Valmiera: university and river under an evening sky
  () => <>
    <g fill="#fff">{[[90, 60], [210, 110], [330, 50], [480, 90], [640, 50], [720, 120], [560, 140]].map(([x, y], i) => <circle key={x} cx={x} cy={y} r={3 + (i % 3)} className={i % 2 ? 'twinkle' : ''} />)}</g><path d="M660 70a34 34 0 1 0 30 50 28 28 0 0 1-30-50" fill="#fff3b0" />
    <Hills a="#4f79d6" b="#3b62bd" y={250} />
    <g><rect x="250" y="190" width="300" height="140" fill="#fff" /><path d="M236 192l164-74 164 74z" fill="#ffb21a" /><circle cx="400" cy="164" r="16" fill="#fff" /><g fill="#dfe6ff"><rect x="276" y="200" width="18" height="118" /><rect x="326" y="200" width="18" height="118" /><rect x="456" y="200" width="18" height="118" /><rect x="506" y="200" width="18" height="118" /></g><path d="M378 330v-66a22 22 0 0 1 44 0v66z" fill="#c22f4c" /><g fill="#ffd76a"><rect x="300" y="216" width="20" height="30" /><rect x="480" y="216" width="20" height="30" /><rect x="300" y="270" width="20" height="30" /><rect x="480" y="270" width="20" height="30" /></g><rect x="226" y="322" width="348" height="14" fill="#c9d3f7" /></g>
    <g transform="translate(96 262)"><rect y="50" width="92" height="20" rx="4" fill="#f0355e" /><rect x="8" y="30" width="84" height="20" rx="4" fill="#17a66a" /><rect x="-2" y="10" width="80" height="20" rx="4" fill="#ffb21a" /><path d="M6 60h30M20 40h26M10 20h24" stroke="#fff" strokeWidth="4" /></g>
    <Pine x={640} y={332} s={1.1} c="#1b4a8f" /><Pine x={696} y={336} s={1.3} c="#1b4a8f" /><Water y={342} c="#2745a8" c2="#8fb0ff" />
  </>,
]

export function Scene({ unit, className = '' }: { unit: number; className?: string }) {
  const l = look(unit)
  const Town = towns[unit - 1]
  return (
    <svg viewBox="0 0 800 400" preserveAspectRatio="xMidYMax slice" className={`scene ${className}`} aria-hidden="true">
      <defs><linearGradient id={`sky${unit}`} x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor={l.top} /><stop offset=".8" stopColor={l.bottom} /></linearGradient></defs>
      <rect x="-400" y="-400" width="1600" height="900" fill={`url(#sky${unit})`} />
      {unit !== 12 && <><Cloud x={60} y={70} s={0.9} /><Cloud x={420} y={44} s={0.7} slow /><Cloud x={660} y={96} s={0.6} /></>}
      {Town()}
    </svg>
  )
}
