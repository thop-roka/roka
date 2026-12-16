import type { Tag } from './types'

/** Κλειδί σύγκρισης: χωρίς τόνους, πεζά, χωρίς διπλά κενά. «Κίνηση» = «κινηση» = « ΚΙΝΗΣΗ ». */
export function tagKey(label: string): string {
  return label.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

/** Καθαρό κείμενο για αποθήκευση: χωρίς κενά στις άκρες, ένα κενό ανάμεσα στις λέξεις. */
export function cleanTagLabel(label: string): string {
  return label.replace(/\s+/g, ' ').trim()
}

/** Βρίσκει ένα tag που υπάρχει ήδη με το ίδιο κλειδί. */
export function findTag(tags: Tag[], label: string): Tag | undefined {
  const key = tagKey(label)
  return tags.find((t) => tagKey(t.label) === key)
}

/** Προτάσεις: όλα τα tags της λίστας που δεν έχει ήδη η πρόβα, με προαιρετικό φίλτρο. */
export function tagSuggestions(all: Tag[], onRehearsal: Tag[], query = ''): Tag[] {
  const taken = new Set(onRehearsal.map((t) => tagKey(t.label)))
  const q = tagKey(query)
  return all.filter((t) => !taken.has(tagKey(t.label)) && (!q || tagKey(t.label).includes(q)))
}
