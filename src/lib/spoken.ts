/** The sentence as it is recorded: the gap filled in, without notes such as "8:30 =" or "(jūs)". */
export const spoken = (text: string, answer: string) =>
  text.replace(/^\d+:\d+ = /, '').replace(/ \((jūs|tu)\)$/, '').replace('___', answer)
