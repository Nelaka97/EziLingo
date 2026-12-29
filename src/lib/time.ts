/** Days are counted in the learner's own time zone, so a "day" ends at their midnight. */
export const dayNumber = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000)
export const dayKey = (n: number) => new Date(n * 86400000).toISOString().slice(0, 10)
/** 0 = Monday */
export const weekday = (n: number) => (n + 3) % 7
export const mondayOf = (n: number) => n - weekday(n)
