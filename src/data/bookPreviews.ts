import type { Book } from '../types/database';

export interface BookPreviewContent {
  introNote: string;
  chapterTitle: string;
  pages: string[][];
}

const PREVIEW_MAP = {
  frieren: {
    introNote:
      'An original atmospheric prelude inspired by quiet fantasy journeys, the weight of long memory, and how ordinary seasons change after a great endeavor has already ended.',
    chapterTitle: 'The Road After Autumn',
    pages: [
      [
        'Most travelers measure a journey by the distance between two gates, yet a person who outlives empires measures it by the trees that replace orchards along the same dirt road. Where a wooden signpost once leaned beside a shallow well, a stone bridge now arches over reeds that have grown tall enough to hide a cart.',
        'At dusk the village baker extinguished his hearth earlier than his grandfather used to, though the scent of rye and warm ash still drifted across the cobbles in the exact same way. Nothing dramatic had happened in those forty winters. Crops had risen, roofs had been patched with slate instead of thatch, and children who once chased stray lanterns had grown too tall for the doorway lintel.',
        'That quiet continuity was the strangest marvel of all. Legends remembered banners and broken crowns, never the way an old copper kettle kept boiling water for tea long after the songs had stopped.',
      ],
      [
        'Morning frost lingered on the meadow grass until the bell tower struck nine. A traveler in a wool cloak paused beside a neglected shrine to brush dried moss from the carved base, not out of piety, but because someone had once mentioned how wildflowers always bloomed there first in spring.',
        'Small habits outlast grand vows. When companions part ways, they rarely leave behind maps or oaths; instead they leave an appreciation for sweet pastries at dawn, a preference for sunny window seats, or a habit of checking the eastern sky before setting camp.',
        'Walking alone along the ridge, the traveler realized that remembrance is rarely a sudden monument. It is an accumulation of small, ordinary errands done gently, years after the world has moved on.',
      ],
      [
        'By noon the valley opened toward a market town where lantern makers hung oiled paper beneath the eaves. Every face in the square belonged to a generation that knew the old frontier only as a storybook chapter.',
        'Still, when the wind turned cold from the northern pass, a merchant offered a cup of spiced broth without asking for coin, echoing a custom older than the town charter itself. Even forgotten seasons leave gentle traces in the hands of strangers.',
        'There was no urgency to reach the next border before nightfall. For someone with decades to spare, listening to the river beneath the bridge was reason enough to stay until morning.',
      ],
    ],
  },
  'lord of the mysteries': {
    introNote:
      'An original atmospheric prelude inspired by gaslit Victorian mystery, occult curiosity, and the quiet tension of stepping into a city governed by unspoken rules.',
    chapterTitle: 'Lanterns Behind the Fog',
    pages: [
      [
        'Coal smoke and river mist clung to the iron railings long after the streetlamps were lit, turning every cobblestone alley into a corridor of muted amber reflections. From the second-story window of a narrow brick tenement, the chime of the district clock sounded muffled, as if time itself moved more cautiously inside the fog.',
        'On the desk lay an ordinary ledger bound in dark linen, its margins crowded with careful notes on currency exchange, tram schedules, and three symbols copied from an antique brass coin. None of the markings belonged to any recognized guild, yet each curve carried the deliberate symmetry of a forgotten craft.',
        'In a metropolis built over older foundations, survival depended less on courage than on noticing which doors remained locked at noon and which names were never spoken aloud near the docks.',
      ],
      [
        'Downstairs, the timber stairs creaked under the weight of a milkman making his dawn rounds, grounding the room in everyday routine. Yet the faint smell of dried sage and burnt parchment lingered near the hearth, reminding the tenant that ordinary streets often bordered stranger territories.',
        'Every clue in the notebook pointed toward a quiet bargain: knowledge always carried an unseen ledger, and every step deeper into hidden folklore demanded sharper restraint.',
        'Before stepping out into the damp morning, the scholar pocketed a silver pocket watch and checked the latch twice. In a city of masks and whispers, caution was the first ritual of the day.',
      ],
      [
        'Across the avenue, a secondhand bookshop opened its shutters, displaying tarnished astrolabes beside cheap penny broadsheets. Behind the glass, ordinary clerks hurried to catch the early omnibus, unaware of how thin the boundary was between superstition and truth.',
        'Only by reading carefully, observing every small contradiction, and keeping one foot firmly in mundane life could anyone hope to walk through the fog without losing their bearings.',
      ],
    ],
  },
  'omniscient-webnovel': {
    introNote:
      'An original introductory piece inspired by solitary late-night reading, long commutes, and the uncanny boundary between a neglected serialized story and waking life.',
    chapterTitle: 'Margins on the Last Train',
    pages: [
      [
        'At ten past seven on a weekday evening, the subway car carried the familiar chorus of tired footsteps, damp umbrellas, and glowing phone screens. While most passengers scrolled through brief headlines or closed their eyes between stations, one commuter lingered over a dense block of plain text that almost nobody else remembered existed.',
        'Stories that run for years without applause develop a strange intimacy with their final remaining reader. Every awkward sentence, every forgotten side character, and every sudden shift in tone becomes part of a private calendar stretching across seasons.',
        'Outside the tunnel windows, station lights flickered past in steady intervals, counting down the final stops before the river crossing. Tomorrow would bring another ordinary shift, unless the rules of the world quietly rewrote themselves between one station and the next.',
      ],
      [
        'It is an unsettling thought to finish a long serial and realize that no one else in the carriage shares the vocabulary of its ending. A thousand chapters of patience compress into a quiet stillness once the final line appears at the bottom of the screen.',
        'Yet stories never truly remain confined to paper or glass. They train the eye to spot patterns in chaos, to notice exits before alarms ring, and to stay calm when everyone else assumes the script is improvisation.',
        'When the carriage lights flickered once and held in a strange pause above the river, the commuter did not look up in panic. Instead, fingers tightened around the handrail, already calculating the distance to the nearest door.',
      ],
      [
        'Every narrative begins with an ordinary threshold: a train slowing down, a page turning past midnight, a reader realizing that knowing what comes next does not make surviving it effortless.',
        'Between knowledge and action lies the narrow margin where an observer finally has to step into the story themselves.',
      ],
    ],
  },
  'omniscient-manhwa': {
    introNote:
      'An original visual-toned prelude inspired by sudden perspective shifts, urban survival tension, and treating crisis like a sequence of carefully framed panels.',
    chapterTitle: 'Perspective Shift',
    pages: [
      [
        'City glass reflects the sky differently just before dusk, sharpening every steel girder and crosswalk into stark contrast. On an ordinary evening commute, nobody expects the geometry of the skyline to turn into a stage.',
        'An observer trained in visual storytelling notices framing before anyone else does: who stands in shadow near the pillars, which stairwell leads upward without bottlenecks, and how quickly a crowd breaks formation when certainty vanishes.',
        'When the announcement chimes stopped mid-note inside the concourse, silence dropped across the platform like an ink wash across clean paper.',
      ],
      [
        'Seconds stretch differently under fluorescent light. A single glance takes in a dozen small details: a dropped satchel, an unlocked service gate, the reflection of a fractured signboard in a puddle.',
        'Knowledge of an unfolding plot is never a passive shield; it is a rough sketch that still demands steady footing when the ground shakes. Every choice draws a new line across the page.',
        'Stepping forward past the yellow line, the reader left the safety of the sidelines behind.',
      ],
    ],
  },
  'solo leveling': {
    introNote:
      'An original prelude inspired by quiet persistence at the bottom of the ladder, subterranean tension, and the moment resolve outweighs fear.',
    chapterTitle: 'Below the Threshold',
    pages: [
      [
        'Cold air rises from subterranean corridors long before a torch reveals the carved stone walls. Those who walk at the very back of an expedition learn to listen closely to the scrape of boots ahead, because hesitation in narrow tunnels leaves no room for error.',
        'Being underestimated becomes a habit over time. Others glance past worn leather straps and nicked steel, assuming weakness is permanent simply because yesterday offered no miracles.',
        'Yet endurance forged under impossible odds has a quiet weight of its own. Every scratch on a dented blade records a moment someone refused to turn back empty-handed.',
      ],
      [
        'Deeper inside the chamber, dampness clung to pillars etched with unfamiliar geometry. The air felt heavier, charged like the stillness before summer thunder.',
        'When fear presses down from every side, panic scatters attention, while calm focus narrows the world down to breathing, footing, and the next single step.',
        'Standing alone before a sealed threshold, there was no crowd left to ask for permission. Whatever waited beyond the stone would have to answer to stubborn determination.',
      ],
    ],
  },
  'apothecary-manga': {
    introNote:
      'An original prelude inspired by botanical compounding, quiet curiosity behind palace walls, and reading hidden truths through careful observation.',
    chapterTitle: 'Mortar and Silk',
    pages: [
      [
        'Sunlight filtering through paper latticework fell across rows of ceramic jars labeled in neat black ink: dried bitterroot, crushed chrysanthemum, powdered alum, and pale winter bark. To an untrained eye, the apothecary bench looked dusty and plain; to a careful practitioner, every scent told a clear story.',
        'A faint trace of sweetness in a bitter tonic, or a pale ring left inside a porcelain cup, rarely happened by accident. Substances obey patient laws long before rumors ever reach the courtyard.',
        'Outside in the corridor, silk hems whispered past stone balustrades, carrying polite smiles that concealed far sharper worries.',
      ],
      [
        'Solving a puzzle inside a gilded residence requires neither loud accusations nor dramatic speeches. It begins with grinding dried leaves slowly in a stone mortar, watching how clear water clouds, and asking why a healthy person suddenly avoids evening tea.',
        'Curiosity, when paired with steady hands and a keen nose, turns every small anomaly into a thread worth pulling gently until the whole knot comes undone.',
      ],
    ],
  },
  'apothecary-novel': {
    introNote:
      'An original prose prelude inspired by classical apothecary ledgers, forensic curiosity, and calm deduction amid courtly intrigue.',
    chapterTitle: 'The Ledger of Scents',
    pages: [
      [
        'In the lower service courtyard where laundry steam mingled with charcoal smoke from the kitchens, nobody paid much attention to ink stains on a sleeve or the dry rattle of herb bundles hanging under the eaves. High walls kept the inner pavilions quiet, yet every illness, perfume, and seasonal tonic passed through ordinary hands first.',
        'An apothecary ledger records weights and symptoms without flattery. Two grains of dried root calm a fever; six grains turn sleep into stillness. Between remedy and hazard lies only measurement and intent.',
        'When a messenger arrived carrying an unmarked porcelain vial wrapped in coarse linen, the physician-in-training set down her brush and uncorked it cautiously, letting a single breath of scent explain what no courtier dared write down.',
      ],
      [
        'A mystery wrapped in silk is still governed by earth, water, and ash. By testing residue against copper, warming a drop over clean glass, and comparing ink from three different ledgers, patterns emerge where others see only misfortune.',
        'Patience is the sharpest instrument on any workbench. Once the pieces align, even the quietest observer can illuminate what lies behind locked gates.',
      ],
    ],
  },
  'violet-1': {
    introNote:
      'An original lyrical prelude inspired by mechanical typewriters, coastal post offices, and the delicate craft of turning unspoken emotion into honest letters.',
    chapterTitle: 'Keys of Brass and Ribbon',
    pages: [
      [
        'Salt wind rattled the tall glass panes of the harbor post office while brass typewriter keys struck crisp black ink onto cream stationery. Every letter brought through the front door carried a quiet urgency that the sender rarely knew how to phrase aloud.',
        'Some visitors twisted their hats in silence for ten minutes before admitting they wanted to apologize to an estranged sibling; others asked for three simple sentences to cross an ocean before winter storms delayed the mail steamers.',
        'A skilled amanuensis listens not only to the words spoken across the desk, but to the pauses between them, searching for the truest cadence.',
      ],
      [
        'Ink dries quickly, yet a well-chosen phrase can cross mountains and linger in a coat pocket for decades. Folding a finished page along a sharp crease and sealing it with warm violet wax feels less like paperwork and more like entrusting a fragile lantern to the sea.',
        'When the afternoon bell rang above the harbor pier, one envelope remained on the blotter, waiting for the courage to name what the heart still struggled to understand.',
      ],
    ],
  },
  'violet-2': {
    introNote:
      'An original lyrical prelude inspired by mountain railways, distant observatories, and letters that carry warmth across years and miles.',
    chapterTitle: 'Postmarks from High Altitude',
    pages: [
      [
        'Where the railway climbs above pine valleys into crisp mountain air, mail arrives only twice a week in leather satchels dusted with road chalk. At an observatory perched near the pass, a single lantern burns late beside stacked wooden crates of old correspondence.',
        'Time moves differently in quiet towns far from the capital. Unsent drafts remain tucked inside dresser drawers for years until a traveler knocks on the porch with an ink case and patient attention.',
        'Every person carries a sentence they wish they had delivered earlier, and sometimes the act of writing it down finally lets winter thaw.',
      ],
      [
        'By the time the return train whistled down the switchbacks at dawn, the satchel felt lighter despite holding new envelopes bound for distant harbors.',
        'Words may seem small beside tall peaks and wide skies, yet they remain the surest bridge between two lives separated by distance and regret.',
      ],
    ],
  },
  'battle through': {
    introNote:
      'An original prelude inspired by martial perseverance, fallen pride, and the quiet ember of discipline that refuses to fade under ridicule.',
    chapterTitle: 'Embers Beneath the Courtyard',
    pages: [
      [
        'Before dawn touches the tiled roofs of a martial clan courtyard, the air stays sharp enough to turn breath into white mist. Those who wake earliest do not train for applause; they repeat the same basic stances in silence while everyone else still sleeps.',
        'Losing standing overnight teaches a harsh clarity about human warmth. Voices that once offered easy praise soon grow distant, leaving only the cold stone training yard and an unyielding promise to oneself.',
        'Yet embers buried beneath gray ash retain their heat long after observers assume the fire has died out.',
      ],
      [
        'With every steady breath and disciplined strike, hidden strength gathers quietly, waiting for the moment patient endurance outgrows yesterday’s defeat.',
        'No closed gate remains locked forever to someone willing to rise before daylight.',
      ],
    ],
  },
} satisfies Record<string, BookPreviewContent>;

export function getPreviewForBook(book: Book): BookPreviewContent {
  const titleLower = book.title.toLowerCase();
  const typeLower = book.type_name.toLowerCase();

  if (titleLower.includes('frieren')) return PREVIEW_MAP.frieren;
  if (titleLower.includes('lord of the mysteries'))
    return PREVIEW_MAP['lord of the mysteries'];
  if (titleLower.includes('omniscient')) {
    return typeLower.includes('web novel') || titleLower.includes('web novel')
      ? PREVIEW_MAP['omniscient-webnovel']
      : PREVIEW_MAP['omniscient-manhwa'];
  }
  if (titleLower.includes('solo leveling')) return PREVIEW_MAP['solo leveling'];
  if (titleLower.includes('apothecary')) {
    return typeLower.includes('manga') || titleLower.includes('manga')
      ? PREVIEW_MAP['apothecary-manga']
      : PREVIEW_MAP['apothecary-novel'];
  }
  if (titleLower.includes('violet evergarden')) {
    return book.volume_number >= 2 || titleLower.includes('vol. 2')
      ? PREVIEW_MAP['violet-2']
      : PREVIEW_MAP['violet-1'];
  }
  if (titleLower.includes('battle through'))
    return PREVIEW_MAP['battle through'];

  const genreSummary =
    book.genres.length > 0 ? book.genres.slice(0, 3).join(', ') : 'literary fiction';

  return {
    introNote: `An original thematic prelude crafted for ${book.title} (${book.type_name}), reflecting its ${genreSummary.toLowerCase()} atmosphere without reproducing copyrighted text.`,
    chapterTitle: 'Opening Atmosphere',
    pages: [
      [
        `Every volume in the LillyPhoria collection opens a distinct doorway into ${genreSummary.toLowerCase()}. Before turning through the full physical edition by ${book.author}, this brief reading sample sets the tone and cadence of the shelf copy.`,
        book.synopsis
          ? `Catalog context: ${book.synopsis}`
          : 'This edition is cataloged in the school reading room and ready for full inspection once borrowed.',
      ],
      [
        'Step into the reading room at your own pace, and when you are ready to experience the complete volume, request a borrowing window below.',
      ],
    ],
  };
}
