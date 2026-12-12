import peopleJson from '../../../data/people.json'
import type { Person } from '../model'

/** Fixed emojis for the people from data/people.json — each one hints at the person's note. */
export const SEED_EMOJI: Readonly<Record<string, string>> = {
  anya: '🦊',
  borya: '🐻',
  vera: '🐰',
  gleb: '🦋',
  dasha: '🐱',
  egor: '🦘',
  zhenya: '🍍',
  zoya: '🐢',
  igor: '🐿️',
  katya: '🐼',
  lev: '🦁',
  masha: '🐸',
}

/** Emojis a person can pick from; never two people with the same one. */
export const EMOJI_PALETTE: readonly string[] = [
  ...Object.values(SEED_EMOJI),
  '🐨',
  '🐯',
  '🐮',
  '🐷',
  '🐵',
  '🐔',
  '🐧',
  '🦄',
  '🐝',
  '🐞',
  '🦀',
  '🐙',
  '🦖',
  '🐳',
  '🐬',
  '🦒',
  '🦓',
  '🦔',
  '🦦',
  '🦥',
  '🦩',
  '🦚',
  '🦜',
  '🐌',
  '🦎',
  '🐫',
  '🐺',
  '🦝',
  '🐴',
  '🐭',
  '🐹',
  '🐲',
  '🍄',
  '🌵',
  '🍉',
  '🥑',
  '🍒',
  '🌻',
]

/** The people from data/people.json, ready to store. */
export const SEED_PEOPLE: readonly Omit<Person, 'createdAt'>[] = peopleJson.map((person) => ({
  id: person.id,
  name: person.name,
  note: person.note ?? '',
  emoji: SEED_EMOJI[person.id] ?? '🙂',
}))

/** An emoji nobody has yet, or undefined when the palette is used up. */
export function freeEmoji(
  people: readonly Pick<Person, 'emoji'>[],
  random: () => number,
): string | undefined {
  const taken = new Set(people.map((person) => person.emoji))
  const free = EMOJI_PALETTE.filter((emoji) => !taken.has(emoji))
  return free[Math.floor(random() * free.length)]
}
