export function shuffle<T>(list: readonly T[], rnd = Math.random): T[] {
  const a = [...list]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rnd() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}
export const pick = <T,>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)]
export const sample = <T,>(list: readonly T[], n: number) => shuffle(list).slice(0, n)
export const strip = (s: string) => s.replace(/[[\]]/g, '')
export const plural = (n: number, one: string, many = one + 's') => `${n} ${n === 1 ? one : many}`

const plain: Record<string, string> = { ā: 'a', č: 'c', ē: 'e', ģ: 'g', ī: 'i', ķ: 'k', ļ: 'l', ņ: 'n', š: 's', ū: 'u', ž: 'z' }
export const normal = (s: string) => s.toLowerCase().replace(/[.,!?;:"“”„()–]/g, '').replace(/\s+/g, ' ').trim()
export const withoutMarks = (s: string) => normal(s).replace(/[āčēģīķļņšūž]/g, (c) => plain[c])

/** 'exact', 'marks' (only the long marks, hooks or commas are missing) or 'wrong' */
export function checkTyping(typed: string, answer: string): 'exact' | 'marks' | 'wrong' {
  if (normal(typed) === normal(answer)) return 'exact'
  if (withoutMarks(typed) === withoutMarks(answer)) return 'marks'
  return 'wrong'
}
export const tokens = (sentence: string) => sentence.split(/\s+/).filter((t) => t && t !== '–')
