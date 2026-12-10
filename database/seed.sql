-- ============================================================================
-- LILLYPHORIA DIGITAL LIBRARY
-- MySQL 8.0+ Seed Data: Types, Genres, Users, Series, Books, Transactions
-- Demo credentials:
--   Admin:   admin@lillyphoria.sch.id   / Admin123!
--   Student: nadia@lillyphoria.sch.id   / Student123!
--   Student: rafi@lillyphoria.sch.id    / Student123!
--   Student: clara@lillyphoria.sch.id   / Student123!
-- ============================================================================

USE `digital_library`;

-- 1. Book Types Seed (User's exact 6 formats)
INSERT IGNORE INTO `book_types` (`id`, `name`, `description`) VALUES
  (1, 'Light Novel', 'Japanese illustrated novels'),
  (2, 'Web Novel', 'Online serialized novels'),
  (3, 'Manga', 'Japanese comics'),
  (4, 'Manhwa', 'Korean comics'),
  (5, 'Manhua', 'Chinese comics'),
  (6, 'Donghua Novel', 'Chinese novels related to donghua');

-- 2. Genres Seed (User's exact 18 genres)
INSERT IGNORE INTO `genres` (`id`, `name`) VALUES
  (1, 'Action'),
  (2, 'Adventure'),
  (3, 'Fantasy'),
  (4, 'Romance'),
  (5, 'Drama'),
  (6, 'Comedy'),
  (7, 'Mystery'),
  (8, 'Psychological'),
  (9, 'Sci-Fi'),
  (10, 'Isekai'),
  (11, 'Cultivation'),
  (12, 'Slice of Life'),
  (13, 'Supernatural'),
  (14, 'Sports'),
  (15, 'Historical'),
  (16, 'Martial Arts'),
  (17, 'Horror'),
  (18, 'Thriller');

-- 3. Users Seed (precomputed scrypt hashes matching server/lib/security.ts)
INSERT IGNORE INTO `users` (`id`, `full_name`, `email`, `password_hash`, `student_number`, `role`, `is_active`) VALUES
  (
    1,
    'Elena Vance (Head Librarian)',
    'admin@lillyphoria.sch.id',
    '75b236c6fd75f0ee82c11da6319fb3ec:be18c4a119b9eff8dc4ba6af513a02df508ce1958d0cf4a658896ff2588c711509bf20a9aad5bfc244872633f5b9e0543933d0640ebaec8cd7620651e55003b5',
    'LIB-001',
    'admin',
    TRUE
  ),
  (
    2,
    'Nadia Kusuma',
    'nadia@lillyphoria.sch.id',
    'e55782195b8fc559d93389733421c9e8:c80c02e79fe7d881bfe981d37e7446549c3e858f03681d1ff9a8e599cdc9de86fe4379cfc458f5380200581fa0a6f6f0d9a51cdb3bf786d2eb4f2c190657cc30',
    'STD-2026-001',
    'student',
    TRUE
  ),
  (
    3,
    'Rafi Pratama',
    'rafi@lillyphoria.sch.id',
    'e55782195b8fc559d93389733421c9e8:c80c02e79fe7d881bfe981d37e7446549c3e858f03681d1ff9a8e599cdc9de86fe4379cfc458f5380200581fa0a6f6f0d9a51cdb3bf786d2eb4f2c190657cc30',
    'STD-2026-002',
    'student',
    TRUE
  ),
  (
    4,
    'Clara Wijaya',
    'clara@lillyphoria.sch.id',
    'e55782195b8fc559d93389733421c9e8:c80c02e79fe7d881bfe981d37e7446549c3e858f03681d1ff9a8e599cdc9de86fe4379cfc458f5380200581fa0a6f6f0d9a51cdb3bf786d2eb4f2c190657cc30',
    'STD-2026-003',
    'student',
    TRUE
  );

-- 4. Book Series Seed
INSERT IGNORE INTO `book_series` (`id`, `title`, `original_title`, `description`, `country`) VALUES
  (1, 'Violet Evergarden', 'Vaioretto Evagaden', 'An Auto Memory Doll writes letters for those who cannot express their feelings in the aftermath of war.', 'Japan'),
  (2, 'Frieren: Beyond Journeys End', 'Soso no Furiren', 'An elven mage reflects on fleeting human lifespans after defeating the Demon King.', 'Japan'),
  (3, 'Omniscient Readers Viewpoint', 'Jeonjijeok Dokja Sijeom', 'A lone reader must survive when his favorite web novel becomes reality.', 'South Korea'),
  (4, 'Lord of the Mysteries', 'Guimi Zhi Zhu', 'Victorian steam, occult pathways, and tarot conspiracies await a transmigrated scholar.', 'China'),
  (5, 'The Apothecary Diaries', 'Kusuriya no Hitorigoto', 'A sharp-witted herbalist solves medical mysteries inside the imperial rear palace.', 'Japan'),
  (6, 'Solo Leveling', 'Na Honjaman Rebeleop', 'A low-ranked hunter unlocks an anomalous leveling system inside deadly dungeon gates.', 'South Korea');

-- 5. Books Seed (10 Volumes across all 6 formats)
INSERT IGNORE INTO `books` (
  `id`, `series_id`, `type_id`, `volume_number`, `title`, `author`, `illustrator`,
  `publisher`, `release_year`, `synopsis`, `cover_url`, `isbn`, `age_rating`,
  `stock`, `available_stock`
)
VALUES
  (
    1, 1, 1, 1.00,
    'Violet Evergarden Vol. 1',
    'Kana Akatsuki', 'Akiko Takase', 'KA Esuma Bunko', 2015,
    'Former child soldier Violet begins work as an Auto Memory Doll to understand the final words spoken to her.',
    '/covers/violet-evergarden-vol-1.jpg', '9784907064433', '13+', 5, 4
  ),
  (
    2, 1, 1, 2.00,
    'Violet Evergarden Vol. 2',
    'Kana Akatsuki', 'Akiko Takase', 'KA Esuma Bunko', 2016,
    'Violet travels across coastal provinces ghostwriting letters that mend fractured families and memories.',
    '/covers/violet-evergarden-vol-2.png', '9784907064440', '13+', 3, 3
  ),
  (
    3, 2, 3, 1.00,
    'Frieren: Beyond Journeys End Vol. 1',
    'Kanehito Yamada', 'Tsukasa Abe', 'Shogakukan', 2020,
    'After a ten-year quest concludes, immortal mage Frieren embarks on a quieter journey to understand humanity.',
    '/covers/frieren-vol-1.jpg', '9781974725762', '13+', 4, 3
  ),
  (
    4, 3, 4, 1.00,
    'Omniscient Readers Viewpoint Vol. 1',
    'Sing Shong', 'Sleepy-C', 'Redice Studio', 2020,
    'Kim Dokja applies ten years of obsessive reading knowledge to navigate catastrophic scenarios.',
    '/covers/orv-manhwa-vol-1.jpg', '9798400901065', '15+', 4, 3
  ),
  (
    5, 3, 2, 1.00,
    'Omniscient Readers Viewpoint (Web Novel) Part 1',
    'Sing Shong', 'BlackBox', 'Munpia', 2018,
    'Complete opening arc of the serialized Korean web novel exploring constellations, stories, and survival.',
    '/covers/orv-web-novel.jpg', '9791190152006', '15+', 3, 3
  ),
  (
    6, 4, 6, 1.00,
    'Lord of the Mysteries: Clown',
    'Cuttlefish That Loves Diving', NULL, 'Qidian', 2018,
    'Zhou Mingrui awakens as Klein Moretti in foggy Tingen City and discovers the Sequence potion system.',
    '/covers/lord-of-the-mysteries-clown.jpg', '9787539900018', '15+', 5, 4
  ),
  (
    7, 5, 1, 1.00,
    'The Apothecary Diaries Vol. 1',
    'Natsu Hyuga', 'Touko Shino', 'Hero Bunko', 2014,
    'Maomao uses pharmacology and forensic observation to uncover palace intrigues.',
    '/covers/apothecary-diaries-ln-vol-1.jpg', '9781718361188', '13+', 4, 4
  ),
  (
    8, 5, 3, 1.00,
    'The Apothecary Diaries (Manga) Vol. 1',
    'Natsu Hyuga', 'Nekokurage', 'Square Enix', 2017,
    'Illustrated manga adaptation following Maomao from the pleasure district into the inner court.',
    '/covers/apothecary-diaries-manga-vol-1.jpg', '9781646090709', '13+', 3, 3
  ),
  (
    9, 6, 4, 1.00,
    'Solo Leveling Vol. 1',
    'Chugong', 'DUBU', 'Yen Press', 2021,
    'E-rank hunter Sung Jinwoo survives a hidden double dungeon and gains the unique ability to level up.',
    '/covers/solo-leveling-vol-1.jpg', '9781975319434', '15+', 4, 4
  ),
  (
    10, NULL, 5, 1.00,
    'Battle Through the Heavens Vol. 1',
    'Tian Can Tu Dou', 'Ren Xiang', 'Zhiyin Manke', 2012,
    'Xiao Yan vows to reclaim his lost martial talent with the guidance of a master sealed inside a ring.',
    '/covers/battle-through-the-heavens.jpg', '9787540551109', '13+', 3, 3
  );

-- 6. Book Genres Junction Seed
INSERT IGNORE INTO `book_genres` (`book_id`, `genre_id`) VALUES
  (1, 5), (1, 3), (1, 12),
  (2, 5), (2, 3),
  (3, 2), (3, 3), (3, 5),
  (4, 1), (4, 2), (4, 3),
  (5, 1), (5, 3), (5, 8),
  (6, 3), (6, 7), (6, 13),
  (7, 5), (7, 7), (7, 15),
  (8, 5), (8, 7), (8, 15),
  (9, 1), (9, 2), (9, 3),
  (10, 1), (10, 11), (10, 16);

-- 7. Transactions Seed (matches available_stock above: books 1, 3, 4, 6 each have 1 active borrowed)
INSERT IGNORE INTO `transactions` (
  `id`, `user_id`, `book_id`, `borrowing_date`, `due_date`, `return_date`, `status`
)
VALUES
  (1, 2, 1, DATE_SUB(CURDATE(), INTERVAL 2 DAY), DATE_ADD(CURDATE(), INTERVAL 5 DAY), NULL, 'borrowed'),
  (2, 3, 3, DATE_SUB(CURDATE(), INTERVAL 11 DAY), DATE_SUB(CURDATE(), INTERVAL 4 DAY), NULL, 'borrowed'),
  (3, 4, 4, DATE_SUB(CURDATE(), INTERVAL 1 DAY), DATE_ADD(CURDATE(), INTERVAL 6 DAY), NULL, 'borrowed'),
  (4, 2, 6, DATE_SUB(CURDATE(), INTERVAL 3 DAY), DATE_ADD(CURDATE(), INTERVAL 4 DAY), NULL, 'borrowed'),
  (5, 3, 9, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), NULL, 'pending'),
  (6, 4, 7, CURDATE(), DATE_ADD(CURDATE(), INTERVAL 7 DAY), NULL, 'pending'),
  (7, 2, 5, DATE_SUB(CURDATE(), INTERVAL 14 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), DATE_SUB(CURDATE(), INTERVAL 8 DAY), 'returned'),
  (8, 3, 8, DATE_SUB(CURDATE(), INTERVAL 16 DAY), DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_SUB(CURDATE(), INTERVAL 7 DAY), 'returned'),
  (9, 4, 2, DATE_SUB(CURDATE(), INTERVAL 12 DAY), DATE_SUB(CURDATE(), INTERVAL 5 DAY), DATE_SUB(CURDATE(), INTERVAL 6 DAY), 'returned'),
  (10, 2, 10, DATE_SUB(CURDATE(), INTERVAL 9 DAY), DATE_SUB(CURDATE(), INTERVAL 2 DAY), NULL, 'rejected');

-- 8. Chapters Seed (10 original editorial chapters per novel for all 10 novels)
INSERT IGNORE INTO `chapters` (`novel_id`, `chapter_number`, `title`, `content`, `publication_status`) VALUES
  -- Book 1: Violet Evergarden Vol. 1
  (1, 1, 'Ink on Quiet Stationery', 'Editorial Reading Edition — Chapter 1.\n\nMorning light settles across the typing room as brass keys strike cream-colored paper. Each keystroke measures the distance between what a sender feels and what they dare to place inside an envelope.\n\nIn the wake of a long conflict, words carry weight like folded linen: ordinary at a glance, yet holding every unspoken season.', 'published'),
  (1, 2, 'The Brass Typewriter', 'Editorial Reading Edition — Chapter 2.\n\nA mechanical carriage returns with a crisp chime. Learning to transcribe emotion requires more than grammar; it asks the writer to listen to pauses, hesitations, and the tremor in a visitor''s voice.', 'published'),
  (1, 3, 'Postmarked from the Coast', 'Editorial Reading Edition — Chapter 3.\n\nSalt air drifts through open shutters overlooking the harbor. A client watches the tide while searching for a sentence gentle enough to cross years of silence.', 'published'),
  (1, 4, 'Letters Never Sent', 'Editorial Reading Edition — Chapter 4.\n\nBundles of unmailed correspondence rest in wooden drawers, tied with faded ribbon. Every unsent page preserves a moment someone hoped would wait until tomorrow.', 'published'),
  (1, 5, 'Rain on the Conservatory', 'Editorial Reading Edition — Chapter 5.\n\nGlass panes hum under steady autumn rain. Between drafts, the scribe learns that grief and gratitude often share the exact same ink.', 'published'),
  (1, 6, 'A Ribbon of Lavender', 'Editorial Reading Edition — Chapter 6.\n\nWax seals cool beside pressed petals. Even a brief note can become an anchor for a household rebuilding its quiet routines.', 'published'),
  (1, 7, 'The Mountain Observatory', 'Editorial Reading Edition — Chapter 7.\n\nHigh above the valley mist, lanterns flicker inside stone archives. Manuscripts and star charts alike record promises kept across great distances.', 'published'),
  (1, 8, 'Footsteps Along the Pier', 'Editorial Reading Edition — Chapter 8.\n\nEvening ferries sound their horns as parcels are sorted by destination. Tomorrow''s dawn will carry these pages to hands that have waited months.', 'published'),
  (1, 9, 'What the Margin Remembers', 'Editorial Reading Edition — Chapter 9.\n\nSometimes the truest message lives not in the formal greeting, but in a single postscript added just before the envelope is closed.', 'published'),
  (1, 10, 'The Meaning of a Farewell', 'Editorial Reading Edition — Chapter 10.\n\nAs the final page dries, the writer understands that language is a bridge built one honest word at a time.', 'published'),

  -- Book 2: Violet Evergarden Vol. 2
  (2, 1, 'Harbor of Glass Lanterns', 'Editorial Reading Edition — Chapter 1.\n\nCoastal winds carry bells from distant shrines as a new commission arrives by courier. Each province holds its own dialect of longing.', 'published'),
  (2, 2, 'The Clockmaker''s Daughter', 'Editorial Reading Edition — Chapter 2.\n\nPendulums keep steady time while an elderly craftsman struggles to write to a family member he has not seen in decades.', 'published'),
  (2, 3, 'Pages in the Cedar Trunk', 'Editorial Reading Edition — Chapter 3.\n\nOld journals reveal how misunderstandings calcify over years—and how a single candid letter can soften them.', 'published'),
  (2, 4, 'Autumn Train North', 'Editorial Reading Edition — Chapter 4.\n\nLocomotive steam trails past golden hillsides. On the folding desk beside the window, phrases take shape to the rhythm of steel rails.', 'published'),
  (2, 5, 'The Violet Greenhouse', 'Editorial Reading Edition — Chapter 5.\n\nBeneath misted glass, winter blooms survive the frost. Care, like correspondence, demands patience long before anything blossoms.', 'published'),
  (2, 6, 'Echoes in the Courtyard', 'Editorial Reading Edition — Chapter 6.\n\nStone arches amplify quiet footsteps as a household gathers to read aloud a message from afar.', 'published'),
  (2, 7, 'A Ledger of Promises', 'Editorial Reading Edition — Chapter 7.\n\nEvery address recorded in the travel log represents a life briefly entrusted to paper and ink.', 'published'),
  (2, 8, 'Snowfall at Dusk', 'Editorial Reading Edition — Chapter 8.\n\nLanterns glow against fresh snow while a traveler warms her hands before beginning the evening''s final draft.', 'published'),
  (2, 9, 'Return Postage', 'Editorial Reading Edition — Chapter 9.\n\nA reply arrives weeks later, folded twice and softened at the creases—proof that the words reached home.', 'published'),
  (2, 10, 'Dawn Over the Canal', 'Editorial Reading Edition — Chapter 10.\n\nWith the satchel packed once more, the journey continues toward the next doorstep waiting for its voice.', 'published'),

  -- Book 3: Frieren: Beyond Journeys End Vol. 1
  (3, 1, 'After the Ten-Year Road', 'Editorial Reading Edition — Chapter 1.\n\nFestivals fade, banners come down, and the quiet that follows a great victory feels strangely unfamiliar to one who measures time in centuries.', 'published'),
  (3, 2, 'The Weight of a Decade', 'Editorial Reading Edition — Chapter 2.\n\nFor mortals, ten years is a chapter that reshapes everything; for an immortal traveler, it passes like a single afternoon shower.', 'published'),
  (3, 3, 'Grimoires in Dusty Attics', 'Editorial Reading Edition — Chapter 3.\n\nForgotten spells tucked inside village libraries often reveal more about ordinary human kindness than grand arcane treatises.', 'published'),
  (3, 4, 'Blue-Moon Petals', 'Editorial Reading Edition — Chapter 4.\n\nA rare flower blooms only where patience and memory intersect, reminding the traveler why small promises matter.', 'published'),
  (3, 5, 'Lanterns by the Riverbank', 'Editorial Reading Edition — Chapter 5.\n\nSharing a simple meal beside a campfire turns an endless road into something warm and worth remembering.', 'published'),
  (3, 6, 'An Apprentice''s Footsteps', 'Editorial Reading Edition — Chapter 6.\n\nTeaching magic to a younger companion reveals how much the world changes when seen through earnest, mortal eyes.', 'published'),
  (3, 7, 'Statues Weathered by Moss', 'Editorial Reading Edition — Chapter 7.\n\nStone monuments outlast songs, yet it is the stories told beside them that keep old companions alive.', 'published'),
  (3, 8, 'Winter in the Northern Pass', 'Editorial Reading Edition — Chapter 8.\n\nFrost settles on travel cloaks as old trails lead toward unfamiliar towns and quiet inns.', 'published'),
  (3, 9, 'A Spell for Warm Tea', 'Editorial Reading Edition — Chapter 9.\n\nEven the smallest folk cantrip holds quiet dignity when cast to comfort someone tired from the road.', 'published'),
  (3, 10, 'Looking Toward the North', 'Editorial Reading Edition — Chapter 10.\n\nEvery mile walked in reflection brings the past a little closer to understanding.', 'published'),

  -- Book 4: Omniscient Readers Viewpoint Vol. 1
  (4, 1, 'The Final Train Home', 'Editorial Reading Edition — Chapter 1.\n\nSubway cars hum beneath the city as an ordinary reader finishes the last archived chapter of a story only he followed to the end.', 'published'),
  (4, 2, 'When Fiction Turns Concrete', 'Editorial Reading Edition — Chapter 2.\n\nFluorescent lights flicker and the familiar commute fractures, replacing routine with the stark rules of survival.', 'published'),
  (4, 3, 'Margins of a Ten-Year Archive', 'Editorial Reading Edition — Chapter 3.\n\nYears of careful reading become an unexpected compass when every corridor demands split-second judgment.', 'published'),
  (4, 4, 'Across the Broken Bridge', 'Editorial Reading Edition — Chapter 4.\n\nSteel cables groan above dark water as strangers decide whether fear or cooperation will carry them across.', 'published'),
  (4, 5, 'Constellations Watching', 'Editorial Reading Edition — Chapter 5.\n\nUnseen observers weigh courage and cunning like patrons in an amphitheater.', 'published'),
  (4, 6, 'Beneath the Underground Station', 'Editorial Reading Edition — Chapter 6.\n\nDimly lit platforms shelter makeshift alliances, where trust is scarce and foresight is currency.', 'published'),
  (4, 7, 'The Cost of Knowing Ahead', 'Editorial Reading Edition — Chapter 7.\n\nForesight protects against traps, yet knowing the outline never spares a reader from the weight of real choices.', 'published'),
  (4, 8, 'Footsteps in the Smoke', 'Editorial Reading Edition — Chapter 8.\n\nRuined avenues echo with shifting scenarios as each survivor claims a role in an unwritten draft.', 'published'),
  (4, 9, 'An Unlikely Coalition', 'Editorial Reading Edition — Chapter 9.\n\nDifferent motives converge around a single goal: reaching the next safe zone before nightfall.', 'published'),
  (4, 10, 'Turning the First Epilogue', 'Editorial Reading Edition — Chapter 10.\n\nThe story is no longer merely read from afar—its ink now belongs to those living inside it.', 'published'),

  -- Book 5: Omniscient Readers Viewpoint (Web Novel) Part 1
  (5, 1, 'Prologue of the Lone Reader', 'Editorial Reading Edition — Chapter 1.\n\nFor three thousand nights, a single reader left comments on a serialized epic that nobody else seemed to remember.', 'published'),
  (5, 2, 'The Notification at 7:00 PM', 'Editorial Reading Edition — Chapter 2.\n\nA quiet message on a cracked phone screen marks the boundary between an ordinary Tuesday and a transformed world.', 'published'),
  (5, 3, 'Rules of the First Trial', 'Editorial Reading Edition — Chapter 3.\n\nPanic spreads faster than any hazard; only calm observation reveals the hidden exits.', 'published'),
  (5, 4, 'Coins and Contracts', 'Editorial Reading Edition — Chapter 4.\n\nEvery choice carries a ledger, balancing risk against the fragile hope of tomorrow.', 'published'),
  (5, 5, 'Shadows of Chungmuro', 'Editorial Reading Edition — Chapter 5.\n\nTiled corridors turn into fortresses as survivors learn the geography of subterranean survival.', 'published'),
  (5, 6, 'Reading Between Lines', 'Editorial Reading Edition — Chapter 6.\n\nWhat was glossed over in a single paragraph of prose becomes an hour of tense negotiation in person.', 'published'),
  (5, 7, 'The Sword and the Bookmark', 'Editorial Reading Edition — Chapter 7.\n\nStrength and memory stand side by side, each incomplete without the other.', 'published'),
  (5, 8, 'Voices from the Night Sky', 'Editorial Reading Edition — Chapter 8.\n\nDistant stars shimmer with approval and curiosity over mortal resilience.', 'published'),
  (5, 9, 'Rewriting a Foregone Fate', 'Editorial Reading Edition — Chapter 9.\n\nTo alter an ending, one must first dare to step onto the stage.', 'published'),
  (5, 10, 'The Next Scenario Awaits', 'Editorial Reading Edition — Chapter 10.\n\nWith the first chapter survived, an immense world of stories opens ahead.', 'published'),

  -- Book 6: Lord of the Mysteries: Clown
  (6, 1, 'Crimson Moon Over Tingen', 'Editorial Reading Edition — Chapter 1.\n\nGaslight flickers through coal-smoke mist as an unfamiliar room greets a scholar awaking in another era.', 'published'),
  (6, 2, 'Notebooks of the Forgotten', 'Editorial Reading Edition — Chapter 2.\n\nInk-stained entries hint at rituals, pathways, and secrets better approached with caution.', 'published'),
  (6, 3, 'Fog Above the Gray Realm', 'Editorial Reading Edition — Chapter 3.\n\nBeyond waking streets lies a silent expanse of pale mist where distant figures gather in secrecy.', 'published'),
  (6, 4, 'Brass Pocket Watch', 'Editorial Reading Edition — Chapter 4.\n\nCobblestone alleys conceal quiet investigators who balance mundane errands with unseen anomalies.', 'published'),
  (6, 5, 'Formula in the Basement', 'Editorial Reading Edition — Chapter 5.\n\nMeasured herbs and distilled tinctures mark the first careful step onto an arcane sequence.', 'published'),
  (6, 6, 'The Tarot Gathering', 'Editorial Reading Edition — Chapter 6.\n\nBehind veils of mist, pseudonyms exchange rumors from ports and capitals across the sea.', 'published'),
  (6, 7, 'Whispers in the Rain', 'Editorial Reading Edition — Chapter 7.\n\nKnowledge carries a price in sanity and vigilance; every clue demands verification.', 'published'),
  (6, 8, 'The Nighthawks'' Ledger', 'Editorial Reading Edition — Chapter 8.\n\nIron gates guard archives of solved and unsolved phenomena beneath quiet streets.', 'published'),
  (6, 9, 'A Smile Painted on Stage', 'Editorial Reading Edition — Chapter 9.\n\nBehind theatrical poise lies discipline forged through loss and restraint.', 'published'),
  (6, 10, 'The Train to Backlund', 'Editorial Reading Edition — Chapter 10.\n\nSteam rises into the night sky as larger mysteries beckon beyond the provincial fog.', 'published'),

  -- Book 7: The Apothecary Diaries Vol. 1
  (7, 1, 'Herbs in the Inner Court', 'Editorial Reading Edition — Chapter 1.\n\nMortar and pestle grind dried roots into subtle remedies while palace gossip drifts through painted corridors.', 'published'),
  (7, 2, 'The Scent of White Powder', 'Editorial Reading Edition — Chapter 2.\n\nWhat looks like a lingering illness reveals itself to an attentive apothecary as a quiet chemical trace.', 'published'),
  (7, 3, 'Notes on Ink and Poison', 'Editorial Reading Edition — Chapter 3.\n\nA sharp mind reads symptoms the way a scholar reads marginalia—patiently and without superstition.', 'published'),
  (7, 4, 'Lanterns by the Pavilion', 'Editorial Reading Edition — Chapter 4.\n\nSilk sleeves rustle along stone walkways where every courtesy hides a careful motive.', 'published'),
  (7, 5, 'The Jade Hairpin', 'Editorial Reading Edition — Chapter 5.\n\nSmall gifts carry unspoken obligations inside walls governed by etiquette.', 'published'),
  (7, 6, 'A Dish Tested Twice', 'Editorial Reading Edition — Chapter 6.\n\nCaution and curiosity form an unlikely partnership at the banquet table.', 'published'),
  (7, 7, 'Ashes in the Brazier', 'Editorial Reading Edition — Chapter 7.\n\nResidue left behind in charcoal tells a clearer story than any hurried rumor.', 'published'),
  (7, 8, 'The Garden Party', 'Editorial Reading Edition — Chapter 8.\n\nBeneath plum blossoms, sharp observation uncovers a hazard before harm can spread.', 'published'),
  (7, 9, 'Receipts from the Medicine Room', 'Editorial Reading Edition — Chapter 9.\n\nEvery dried leaf and mineral tint has its place in the ledger of truth.', 'published'),
  (7, 10, 'Quiet Tea at Dusk', 'Editorial Reading Edition — Chapter 10.\n\nAnother puzzle solved, the apothecary returns happily to her jars and dried specimens.', 'published'),

  -- Book 8: The Apothecary Diaries (Manga) Vol. 1
  (8, 1, 'From the Pleasure District', 'Editorial Reading Edition — Chapter 1.\n\nBustling lanes of apothecaries and lantern-lit shops give way to towering crimson palace gates.', 'published'),
  (8, 2, 'The Laundry Courtyard', 'Editorial Reading Edition — Chapter 2.\n\nQuietly scrubbing linens becomes the best vantage point for noticing every detail others overlook.', 'published'),
  (8, 3, 'A Mysterious Fever', 'Editorial Reading Edition — Chapter 3.\n\nWhen physicians are baffled, a keen nose for botanicals traces the culprit to an unexpected jar.', 'published'),
  (8, 4, 'The Official''s Errand', 'Editorial Reading Edition — Chapter 4.\n\nAn enigmatic court official finds himself repeatedly outmatched by blunt pragmatism.', 'published'),
  (8, 5, 'Cinnabar and Lead', 'Editorial Reading Edition — Chapter 5.\n\nBright pigments conceal quiet dangers when beauty outpaces caution.', 'published'),
  (8, 6, 'Midnight in the Storehouse', 'Editorial Reading Edition — Chapter 6.\n\nLocked shelves hold clues that only someone familiar with rare compounds can decode.', 'published'),
  (8, 7, 'The Festival Procession', 'Editorial Reading Edition — Chapter 7.\n\nDrums echo across outer walls while an investigation unfolds behind the curtains.', 'published'),
  (8, 8, 'A Letter in Cipher', 'Editorial Reading Edition — Chapter 8.\n\nSimple rhymes hide practical warnings when read with an investigator''s eye.', 'published'),
  (8, 9, 'The Willow Shade', 'Editorial Reading Edition — Chapter 9.\n\nTruth, like bitter medicine, heals best when measured accurately.', 'published'),
  (8, 10, 'Pages of the Court', 'Editorial Reading Edition — Chapter 10.\n\nEvery corridor still holds unanswered questions waiting for tomorrow''s rounds.', 'published'),

  -- Book 9: Solo Leveling Vol. 1
  (9, 1, 'The Lowest Rank', 'Editorial Reading Edition — Chapter 1.\n\nBefore dawn, a lone hunter laces worn boots, carrying modest gear into a portal few expect him to master.', 'published'),
  (9, 2, 'Behind the Second Gate', 'Editorial Reading Edition — Chapter 2.\n\nStone chambers open where an ordinary expedition expected only routine corridors.', 'published'),
  (9, 3, 'Rules Carved in Stone', 'Editorial Reading Edition — Chapter 3.\n\nSilence falls over the hall as ancient inscriptions demand obedience to an unforgiving test.', 'published'),
  (9, 4, 'An Awakening in Quiet', 'Editorial Reading Edition — Chapter 4.\n\nHospital windows frame city lights as an unseen interface appears where none existed before.', 'published'),
  (9, 5, 'Daily Quests', 'Editorial Reading Edition — Chapter 5.\n\nDiscipline forged through relentless routine transforms weakness into quiet resolve.', 'published'),
  (9, 6, 'The Subway Gate', 'Editorial Reading Edition — Chapter 6.\n\nCold blue mana hums underground as solo training meets real danger.', 'published'),
  (9, 7, 'Edge of the Dagger', 'Editorial Reading Edition — Chapter 7.\n\nPrecision and patience outweigh brute force in narrow subterranean passages.', 'published'),
  (9, 8, 'Shadows in the Vault', 'Editorial Reading Edition — Chapter 8.\n\nEach trial cleared leaves behind sharper instincts and heavier responsibility.', 'published'),
  (9, 9, 'Crossing the Threshold', 'Editorial Reading Edition — Chapter 9.\n\nThose who once overlooked him begin to sense an unfamiliar presence.', 'published'),
  (9, 10, 'Arise into Tomorrow', 'Editorial Reading Edition — Chapter 10.\n\nStanding alone no longer means standing powerless.', 'published'),

  -- Book 10: Battle Through the Heavens Vol. 1
  (10, 1, 'The Falling Star', 'Editorial Reading Edition — Chapter 1.\n\nUnder courtyard maples, a young martial student faces mockery after three years of vanished qi.', 'published'),
  (10, 2, 'Whispers in the Black Ring', 'Editorial Reading Edition — Chapter 2.\n\nAn heirloom ring awakens at midnight, revealing a dormant master with strict expectations.', 'published'),
  (10, 3, 'Embers of Discipline', 'Editorial Reading Edition — Chapter 3.\n\nRebuilding a foundation requires twice the effort and none of the pride.', 'published'),
  (10, 4, 'Herbs in the Misty Woods', 'Editorial Reading Edition — Chapter 4.\n\nMountain ridges hold rare ingredients guarded by beasts and rival clans alike.', 'published'),
  (10, 5, 'The Alchemist''s Flame', 'Editorial Reading Edition — Chapter 5.\n\nControlling heat inside a cauldron demands steadier focus than swinging any blade.', 'published'),
  (10, 6, 'A Vow Before the Clan', 'Editorial Reading Edition — Chapter 6.\n\nThree years is neither too short nor too long when measured by determination.', 'published'),
  (10, 7, 'Steps Up the Stone Hall', 'Editorial Reading Edition — Chapter 7.\n\nDoubt turns to quiet astonishment as dormant strength stirs once more.', 'published'),
  (10, 8, 'Markets of Wu Tan', 'Editorial Reading Edition — Chapter 8.\n\nElixirs and scrolls change hands beneath lantern awnings while alliances form.', 'published'),
  (10, 9, 'Training Beneath the Waterfall', 'Editorial Reading Edition — Chapter 9.\n\nRushing water tests balance until motion becomes second nature.', 'published'),
  (10, 10, 'Horizons Beyond the Valley', 'Editorial Reading Edition — Chapter 10.\n\nThe road toward higher peaks begins with a single unbroken promise.', 'published');
