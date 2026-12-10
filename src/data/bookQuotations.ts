import type { Book } from '../types/database';

export interface BookPassage {
  text: string;
  noteKind: 'Original Editorial Note' | 'Catalog Synopsis';
}

const EDITORIAL_PASSAGES_BY_TITLE: Array<{
  match: string;
  passages: string[];
}> = [
  {
    match: 'frieren',
    passages: [
      'A quiet meditation on the decades that follow a finished quest, where ordinary afternoons reveal the weight of companions remembered.',
      'Time moves differently for those who outlive their era; every revisited town becomes a mirror of promises kept across seasons.',
    ],
  },
  {
    match: 'lord of the mysteries',
    passages: [
      'Behind gaslit fog and clockwork streets, every unspoken rule carries a price, and curiosity is both compass and risk.',
      'In a city of locked archives and shifting identities, patience and careful observation matter more than loud ambition.',
    ],
  },
  {
    match: 'omniscient reader',
    passages: [
      'When a solitary reader steps into the margins of a story he alone finished, survival depends on knowing which lines can still be rewritten.',
      'Stories outlast the pages that hold them, asking what a reader owes to the characters who once kept him company.',
    ],
  },
  {
    match: 'solo leveling',
    passages: [
      'Strength earned in silence carries its own solitude, turning every threshold crossed into a test of resolve rather than spectacle.',
      'From the lowest rank to uncharted depths, perseverance is measured in the quiet decision to stand back up.',
    ],
  },
  {
    match: 'apothecary diaries',
    passages: [
      'Within palace walls, a single bitter leaf or misplaced fragrance speaks louder than courtly rumors to someone trained to look closely.',
      'Curiosity grounded in craft turns quiet observation into clarity, untangling secrets hidden in plain sight.',
    ],
  },
  {
    match: 'violet evergarden',
    passages: [
      'Words entrusted to paper carry the warmth and hesitation of voices that could not speak them aloud.',
      'Learning what a single phrase means takes more than ink; it requires listening to the silence between each sentence.',
    ],
  },
  {
    match: 'battle through the heavens',
    passages: [
      'Every setback tempers discipline, turning dismissed potential into steady mastery one trial at a time.',
      'Beneath vast skies, determination is proved not by a single victory, but by refusing to surrender the path.',
    ],
  },
];

export function getBookPassages(book: Book): BookPassage[] {
  const lower = book.title.toLowerCase();
  const matched = EDITORIAL_PASSAGES_BY_TITLE.find((entry) =>
    lower.includes(entry.match)
  );

  if (matched) {
    return matched.passages.map((text) => ({
      text,
      noteKind: 'Original Editorial Note',
    }));
  }

  if (book.synopsis?.trim()) {
    return [
      {
        text: book.synopsis.trim(),
        noteKind: 'Catalog Synopsis',
      },
      {
        text: `An edition in ${book.type_name} by ${book.author}, held in the LillyPhoria collection.`,
        noteKind: 'Original Editorial Note',
      },
    ];
  }

  return [
    {
      text: `A curated ${book.type_name} volume by ${book.author}, available to inspect and borrow in the reading room.`,
      noteKind: 'Original Editorial Note',
    },
  ];
}
