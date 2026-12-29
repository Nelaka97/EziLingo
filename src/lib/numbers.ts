const ones = 'nulle viens divi trīs četri pieci seši septiņi astoņi deviņi desmit vienpadsmit divpadsmit trīspadsmit četrpadsmit piecpadsmit sešpadsmit septiņpadsmit astoņpadsmit deviņpadsmit'.split(' ')
const feminine = ['', 'viena', 'divas', 'trīs', 'četras', 'piecas', 'sešas', 'septiņas', 'astoņas', 'deviņas']
const tens = ['', '', 'divdesmit', 'trīsdesmit', 'četrdesmit', 'piecdesmit', 'sešdesmit', 'septiņdesmit', 'astoņdesmit', 'deviņdesmit']

/** 0 to 100 in words. Must match tools/build-audio.py, which records them. */
export function numberWords(n: number, fem = false): string {
  if (n === 100) return 'simts'
  if (n < 20) return fem && n > 0 && n < 10 ? feminine[n] : ones[n]
  const one = n % 10
  return tens[Math.floor(n / 10)] + (one ? ` ${(fem ? feminine : ones)[one]}` : '')
}
/** 6:30 is "pusseptiņi": half of the seventh hour. */
export function clockWords(h: number, m: number): string {
  if (m === 0) return numberWords(h)
  if (m === 30) return `pus${numberWords((h % 12) + 1)}`
  return `${numberWords(h)} un ${numberWords(m, true)} minūtes`
}
