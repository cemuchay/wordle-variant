-- ============================================================================
-- 154_enhance_english_language_v2.sql
-- Comprehensive V2 database upgrade for English Language:
--   1. Add `question_type` column to wordup_handcrafted_questions so English
--      handcrafted items display accurate archetype badges instead of DEFINITION.
--   2. Retire legacy kindergarten Tier-1 English handcrafted rows (including US
--      dialect trap "color" and "all of these") and replace with 75 dialect-neutral,
--      tier-tagged (T1-T5) QuizUp-caliber showcase English questions.
--   3. Clean legacy US-only spellings & punctuation typos in english_vocabulary
--      and english_idioms entities.
--   4. Update topics.english_language config (handcrafted_weave_probability=0.20,
--      custom quill SVG, updated description).
--   5. Create cross-device sync tables + RLS + RPCs:
--      - public.wordup_english_skill_stats
--      - public.wordup_saved_rules
-- ============================================================================

-- 1. Add question_type column to handcrafted questions
ALTER TABLE public.wordup_handcrafted_questions
    ADD COLUMN IF NOT EXISTS question_type TEXT;

-- 2. Retire legacy ultra-basic / dialect-drifting Tier-1 English handcrafted rows
DELETE FROM public.wordup_handcrafted_questions
WHERE category = 'english_language'
  AND prompt IN (
      'Which word means the opposite of "hot"?',
      'Which word means the opposite of "big"?',
      'Which word is a greeting?',
      'Which word is a color?',
      'Which word is an animal?',
      'Which word means the same as "happy"?',
      'Which word is a type of fruit?',
      'Which word is a type of weather?',
      'Which word means "to move quickly"?',
      'Which word is a body part?',
      'Which word is a number?',
      'Which word means the same as "small"?',
      'Which word is something you wear?',
      'Which word is a day of the week?',
      'Which word means "to look at"?',
      'Which word is a piece of furniture?',
      'Which word is the opposite of "up"?',
      'Which word means "to make a sound with your voice"?',
      'Which word is a month?',
      'Which word means the same as "quick"?'
  );

-- Tag the 2 existing quality handcrafted English questions with explicit archetypes
UPDATE public.wordup_handcrafted_questions
SET question_type = 'english_vocab', difficulty = 3
WHERE category = 'english_language'
  AND prompt = 'Which grammatical term refers to a word that is spelled the same as another word but has a different meaning?';

UPDATE public.wordup_handcrafted_questions
SET question_type = 'english_idiom', difficulty = 1
WHERE category = 'english_language'
  AND prompt = 'What is the meaning of the idiom "spill the beans"?';

-- 3. Seed 75 dialect-neutral Tier 1-5 English showcase questions (15 per tier)
INSERT INTO public.wordup_handcrafted_questions
    (category, prompt, choices, answer, explanation, difficulty, question_type)
VALUES
-- ── TIER 1 (Bronze — 15 items) ─────────────────────────────────────────────
('english_language', 'Which word is a homophone of "flour"?', ARRAY['flower', 'floor', 'flare', 'flow'], 'flower', 'Homophones sound alike but have different spellings and meanings: "flour" and "flower".', 1, 'english_usage_trap'),
('english_language', 'Which word is a palindrome (reads the same backward)?', ARRAY['level', 'river', 'stone', 'table'], 'level', '"Level" reads identically forward and backward.', 1, 'english_vocab'),
('english_language', 'What punctuation mark ends a direct question?', ARRAY['Question mark', 'Period', 'Comma', 'Colon'], 'Question mark', 'Every direct interrogative sentence ends with a question mark (?).', 1, 'english_punctuation'),
('english_language', 'What does the prefix "re-" mean in "rewrite"?', ARRAY['Again', 'Before', 'Without', 'Against'], 'Again', 'The prefix "re-" means "again" or "back", so "rewrite" means write again.', 1, 'english_roots'),
('english_language', 'Which word is the plural of "mouse" (the animal)?', ARRAY['mice', 'mouses', 'mices', 'mouse'], 'mice', '"Mouse" has an irregular Old English vowel-change plural: "mice".', 1, 'english_plural'),
('english_language', 'Which word completes the proverb: "Actions speak louder than ___"?', ARRAY['words', 'drums', 'dreams', 'plans'], 'words', 'The proverb means what people do matters more than what they merely say.', 1, 'english_idiom'),
('english_language', 'Which word is an adjective in: "The tall oak swayed gently"?', ARRAY['tall', 'oak', 'swayed', 'gently'], 'tall', '"Tall" modifies the noun "oak", making it an adjective ("gently" is an adverb).', 1, 'english_word_class'),
('english_language', 'Which preposition completes: "She is afraid ___ spiders"?', ARRAY['of', 'at', 'with', 'about'], 'of', 'The adjective "afraid" always pairs with "of" before a noun.', 1, 'english_preposition'),
('english_language', 'What is the past tense of the verb "teach"?', ARRAY['taught', 'teached', 'tought', 'teacht'], 'taught', '"Teach" is an irregular verb: teach -> taught -> taught.', 1, 'english_tense'),
('english_language', 'Which sentence uses "a" and "an" correctly?', ARRAY['an honest friend', 'a honest friend', 'an useful tool', 'an university'], 'an honest friend', 'Choose "an" by vowel SOUND: "honest" starts with a silent "h" (vowel sound).', 1, 'english_grammar'),
('english_language', 'What do we call two words with opposite meanings?', ARRAY['Antonyms', 'Synonyms', 'Homophones', 'Acronyms'], 'Antonyms', 'Antonyms have opposite meanings (e.g., bright/dim); synonyms share similar meanings.', 1, 'english_vocab'),
('english_language', 'Which phrase means "very easy to accomplish"?', ARRAY['A piece of cake', 'Under the weather', 'Out of the blue', 'On thin ice'], 'A piece of cake', '"A piece of cake" idiomatically describes an effortless task.', 1, 'english_idiom'),
('english_language', 'Which spelling of the word for "the day after today" is correct?', ARRAY['tomorrow', 'tommorrow', 'tomorow', 'tommorow'], 'tomorrow', 'Memory hook: one "m", two "r"s — to-mor-row.', 1, 'english_spelling'),
('english_language', 'What is a group of wolves called?', ARRAY['A pack', 'A pride', 'A flock', 'A pod'], 'A pack', 'Wolves travel in a pack (lions in a pride, whales in a pod).', 1, 'english_plural'),
('english_language', 'Which word comes from Japanese for a giant sea wave?', ARRAY['Tsunami', 'Monsoon', 'Tornado', 'Glacier'], 'Tsunami', '"Tsunami" literally translates from Japanese as "port wave" (tsu + nami).', 1, 'english_etymology'),

-- ── TIER 2 (Silver — 15 items) ─────────────────────────────────────────────
('english_language', 'Which word means "to make someone feel calm or less worried"?', ARRAY['Reassure', 'Provoke', 'Neglect', 'Deceive'], 'Reassure', '"Reassure" means to restore confidence and remove doubts or fears.', 2, 'english_vocab'),
('english_language', 'What is a word formed from initial letters pronounced as one word (like NASA)?', ARRAY['Acronym', 'Synonym', 'Prefix', 'Metaphor'], 'Acronym', 'An acronym (NASA, laser, scuba) is formed from initials and pronounced as a word.', 2, 'english_etymology'),
('english_language', 'Which word completes: "He insisted ___ paying the bill"?', ARRAY['on', 'for', 'to', 'with'], 'on', 'The verb "insist" takes the preposition "on" before a gerund or noun.', 2, 'english_preposition'),
('english_language', 'What is the silent letter in the word "subtle"?', ARRAY['b', 't', 'l', 's'], 'b', 'In "subtle" (from Latin subtilis), the "b" is completely silent.', 2, 'english_spelling'),
('english_language', 'What does the Latin root "aqua" mean?', ARRAY['Water', 'Air', 'Fire', 'Earth'], 'Water', '"Aqua" means water, seen in aquarium, aquatic, and aqueduct.', 2, 'english_roots'),
('english_language', 'Which figure of speech is "The alarm clock screamed at dawn"?', ARRAY['Personification', 'Simile', 'Alliteration', 'Pun'], 'Personification', 'Giving a human action ("screamed") to an object is personification.', 2, 'english_literary'),
('english_language', 'What does "break a leg" mean in stage acting?', ARRAY['Good luck', 'Stop acting', 'Speak louder', 'Take a bow'], 'Good luck', '"Break a leg" is a superstitious idiom wishing a performer success.', 2, 'english_idiom'),
('english_language', 'Which word is a conjunction in: "We stayed indoors because rain fell"?', ARRAY['because', 'indoors', 'stayed', 'fell'], 'because', '"Because" is a subordinating conjunction joining two clauses.', 2, 'english_word_class'),
('english_language', 'Which choice is the clearest, most concise rewrite of "at this point in time"?', ARRAY['now', 'presently now', 'during today', 'in current time'], 'now', 'Good editing trims padded phrases: "at this point in time" simply means "now".', 2, 'english_sentence_craft'),
('english_language', 'Choose the right word: "She gave a ___ reason for missing class."', ARRAY['plausible', 'fragile', 'narrow', 'steep'], 'plausible', '"Plausible" means believable or reasonable on the surface.', 2, 'english_vocab'),
('english_language', 'Which punctuation mark introduces a formal list after a complete clause?', ARRAY['Colon', 'Apostrophe', 'Hyphen', 'Ellipsis'], 'Colon', 'Use a colon (:) after an independent clause to introduce a list or explanation.', 2, 'english_punctuation'),
('english_language', 'Which word is the correct plural of "crisis"?', ARRAY['crises', 'crisises', 'crisi', 'crisies'], 'crises', 'Greek nouns ending in -is change to -es in the plural: crisis -> crises.', 2, 'english_plural'),
('english_language', 'Which word comes from Arabic for "the reunion of broken parts"?', ARRAY['Algebra', 'Geometry', 'Logic', 'Syntax'], 'Algebra', '"Algebra" derives from Arabic "al-jabr", coined in al-Khwarizmi''s treatise.', 2, 'english_etymology'),
('english_language', 'Which sentence is in the passive voice?', ARRAY['The letter was sent by Maya.', 'Maya sent the letter early.', 'Maya writes letters daily.', 'Maya will send the letter.'], 'The letter was sent by Maya.', 'Passive voice makes the receiver ("The letter") the subject using be + past participle.', 2, 'english_sentence_craft'),
('english_language', 'Which word means "occurring once every two years"?', ARRAY['Biennial', 'Biannual', 'Annual', 'Centennial'], 'Biennial', '"Biennial" = every two years; "biannual" = twice a year.', 2, 'english_usage_trap'),

-- ── TIER 3 (Gold — 15 items) ───────────────────────────────────────────────
('english_language', 'What is a "portmanteau" word?', ARRAY['A blend of two words', 'A word with two opposites', 'A silent-letter noun', 'A borrowed Latin verb'], 'A blend of two words', 'A portmanteau merges sounds and meanings of two words (e.g., brunch = breakfast + lunch).', 3, 'english_etymology'),
('english_language', 'What does the Greek prefix "pan-" mean in "pandemic" and "panorama"?', ARRAY['All / every', 'Half / partial', 'Against / opposite', 'Small / hidden'], 'All / every', 'Greek "pan" means all: panorama = all-view; pandemic = affecting all people.', 3, 'english_roots'),
('english_language', 'Which word completes: "The new law is incompatible ___ the charter"?', ARRAY['with', 'from', 'against', 'at'], 'with', '"Compatible" and "incompatible" always collocate with the preposition "with".', 3, 'english_preposition'),
('english_language', 'Which literary device appears in "The silence was deafening"?', ARRAY['Oxymoron', 'Simile', 'Anaphora', 'Metonymy'], 'Oxymoron', 'Pairing two directly contradictory words side by side creates an oxymoron.', 3, 'english_literary'),
('english_language', 'What does the idiom "burn one''s bridges" mean?', ARRAY['Make returning impossible', 'Build a fast escape', 'Cross a rival border', 'Forgive an old foe'], 'Make returning impossible', 'Burning bridges destroys the path back, leaving no way to retreat or reconcile.', 3, 'english_idiom'),
('english_language', 'Which word is a noun in: "The sudden calm surprised the sailors"?', ARRAY['calm', 'sudden', 'surprised', 'the'], 'calm', 'Preceded by "The sudden", "calm" functions here as a noun rather than an adjective.', 3, 'english_word_class'),
('english_language', 'Choose the right word: "Her comment ___ a heated debate."', ARRAY['elicited', 'illicited', 'eluded', 'alluded'], 'elicited', '"Elicit" (verb) means to draw out a reaction; "illicit" (adj) means unlawful.', 3, 'english_usage_trap'),
('english_language', 'What is a "pangram" sentence?', ARRAY['Uses every letter A-Z', 'Reads same backward', 'Contains no vowels', 'Rhymes on every word'], 'Uses every letter A-Z', 'A pangram uses every letter of the alphabet at least once (e.g., "The quick brown fox...").', 3, 'english_vocab'),
('english_language', 'Which spelling of the word for a regular musical beat is correct?', ARRAY['rhythm', 'rythm', 'rhythym', 'rhythem'], 'rhythm', '"Rhythm" has no standard vowels (only "y") and starts with "rh-" from Greek.', 3, 'english_spelling'),
('english_language', 'What is the collective noun for a group of owls?', ARRAY['A parliament', 'A murder', 'A gaggle', 'A school'], 'A parliament', 'Owls gather in a "parliament" (crows in a "murder", geese in a "gaggle").', 3, 'english_plural'),
('english_language', 'Which connector fits: "___ the heavy rain, the match continued"?', ARRAY['Despite', 'Although', 'Whereas', 'However'], 'Despite', '"Despite" takes a noun phrase ("the heavy rain"); "Although" requires a subject + verb.', 3, 'english_sentence_craft'),
('english_language', 'Which language gave English the word "safari"?', ARRAY['Swahili', 'Arabic', 'Hindi', 'Zulu'], 'Swahili', '"Safari" entered English via Swahili (originally from Arabic safar, meaning journey).', 3, 'english_etymology'),
('english_language', 'Which word is the correct plural of "phenomenon"?', ARRAY['phenomena', 'phenomenons', 'phenomeni', 'phenomenae'], 'phenomena', 'Greek nouns ending in -on take -a in the plural: phenomenon -> phenomena.', 3, 'english_plural'),
('english_language', 'Which sentence avoids a comma splice?', ARRAY['It was late; we went home.', 'It was late, we went home.', 'It was late, therefore we left.', 'It was late; because we left.'], 'It was late; we went home.', 'Two independent clauses need a semicolon, period, or comma + coordinating conjunction.', 3, 'english_punctuation'),
('english_language', 'Which word means "brief and clearly expressed"?', ARRAY['Succinct', 'Verbose', 'Obscure', 'Tenuous'], 'Succinct', '"Succinct" describes speech or writing that is crisp, tight, and free of wasted words.', 3, 'english_vocab'),

-- ── TIER 4 (Diamond — 15 items) ────────────────────────────────────────────
('english_language', 'What is a "contranym" (Janus word)?', ARRAY['A word with opposite meanings', 'A word with no synonyms', 'A silent-vowel noun', 'A borrowed Greek prefix'], 'A word with opposite meanings', 'Contranyms are their own opposites — e.g., "sanction" (approve OR punish) and "cleave".', 4, 'english_etymology'),
('english_language', 'Which sentence uses the mandative subjunctive correctly?', ARRAY['They demanded that he be heard.', 'They demanded that he is heard.', 'They demanded that he was heard.', 'They demanded him being heard.'], 'They demanded that he be heard.', 'Verbs of demand/insistence take the bare base verb ("be") in the that-clause.', 4, 'english_tense'),
('english_language', 'Which device uses a part to represent the whole (e.g., "all hands on deck")?', ARRAY['Synecdoche', 'Metonymy', 'Litotes', 'Zeugma'], 'Synecdoche', 'Synecdoche substitutes a literal part ("hands") for the whole ("sailors").', 4, 'english_literary'),
('english_language', 'Which word means "impartial and free of personal bias"?', ARRAY['Disinterested', 'Uninterested', 'Indifferent', 'Apathetic'], 'Disinterested', '"Disinterested" = impartial (like a judge); "uninterested" = bored.', 4, 'english_usage_trap'),
('english_language', 'What does the Latin root "loqu / locut" mean (as in "eloquent")?', ARRAY['Speak', 'Walk', 'See', 'Break'], 'Speak', 'Latin "loqui" means to speak — seen in eloquent, loquacious, and soliloquy.', 4, 'english_roots'),
('english_language', 'Which preposition completes: "The witness was oblivious ___ the danger"?', ARRAY['to', 'from', 'at', 'with'], 'to', 'Standard idiom pairs "oblivious" with "to" (or occasionally "of", never "from/at").', 4, 'english_preposition'),
('english_language', 'Which spelling of the verb meaning "to replace or take over" is correct?', ARRAY['supersede', 'supercede', 'superseed', 'supersed'], 'supersede', '"Supersede" is the ONLY common English word ending in "-sede" (from Latin sedere).', 4, 'english_spelling'),
('english_language', 'Which phrase uses a compound-modifier hyphen correctly?', ARRAY['a well-known poet', 'the poet is well-known', 'a deeply-felt loss', 'an easily-solved puzzle'], 'a well-known poet', 'Hyphenate compound modifiers BEFORE a noun ("well-known poet"), not -ly adverbs.', 4, 'english_punctuation'),
('english_language', 'What does "a Pyrrhic victory" mean?', ARRAY['A win costing too much', 'A bloodless triumph', 'A last-second upset', 'A win by default'], 'A win costing too much', 'Named after King Pyrrhus, whose victories inflicted crippling losses on his own army.', 4, 'english_idiom'),
('english_language', 'Which Czech word introduced the term "robot" into English?', ARRAY['robota (forced work)', 'robit (iron hand)', 'roba (steel frame)', 'robus (clockwork)'], 'robota (forced work)', 'Karel Capek''s 1920 play R.U.R. coined "robot" from Czech "robota" (forced work).', 4, 'english_etymology'),
('english_language', 'Which sentence has NO dangling modifier?', ARRAY['Walking home, Maya spotted an owl.', 'Walking home, an owl flew past.', 'After baking, the kitchen smelled sweet.', 'Tired of waiting, the bus arrived.'], 'Walking home, Maya spotted an owl.', 'The subject right after the opening participle must be the one doing the action ("Maya").', 4, 'english_spot_error'),
('english_language', 'What is the classical plural of "erratum" (a printing error)?', ARRAY['errata', 'erratums', 'errati', 'erratae'], 'errata', 'Latin neuter nouns ending in -um shift to -a in the plural: erratum -> errata.', 4, 'english_plural'),
('english_language', 'Which word describes someone who speaks very little?', ARRAY['Taciturn', 'Loquacious', 'Garrulous', 'Gregarious'], 'Taciturn', '"Taciturn" (Latin tacere, to be silent) means habitually reserved in speech.', 4, 'english_vocab'),
('english_language', 'In "The verdict left them **none** the wiser", what part of speech is "none"?', ARRAY['Adverb', 'Pronoun', 'Noun', 'Conjunction'], 'Adverb', 'Here "none" modifies the comparative adjective "wiser" (meaning "not at all"), making it an adverb.', 4, 'english_word_class'),
('english_language', 'Which sentence maintains clean parallel structure?', ARRAY['She likes hiking, swimming, and cycling.', 'She likes to hike, swimming, and cycling.', 'She likes hiking, to swim, and bikes.', 'She likes hiking, swimming, and to cycle.'], 'She likes hiking, swimming, and cycling.', 'Parallel items in a list must share the same grammatical form (all three gerunds).', 4, 'english_sentence_craft'),

-- ── TIER 5 (Master — 15 items) ─────────────────────────────────────────────
('english_language', 'Which rhetorical device affirms a point by negating its opposite ("not bad")?', ARRAY['Litotes', 'Zeugma', 'Chiasmus', 'Anaphora'], 'Litotes', 'Litotes uses deliberate understatement via double negation ("not uncommon", "no small feat").', 5, 'english_literary'),
('english_language', 'Which device links one verb to two nouns in different senses ("lost his coat and his temper")?', ARRAY['Zeugma', 'Metonymy', 'Hyperbaton', 'Epigram'], 'Zeugma', 'Zeugma yokes a single governing verb to both a literal and a figurative object.', 5, 'english_literary'),
('english_language', 'What is a "malapropism"?', ARRAY['Comic misuse of a similar word', 'Repeating opening clause words', 'Omission of conjunctions', 'A deliberate contradiction'], 'Comic misuse of a similar word', 'Named after Mrs. Malaprop — e.g., saying "pineapple of politeness" for "pinnacle".', 5, 'english_literary'),
('english_language', 'Which spelling of the noun for a go-between or contact is correct?', ARRAY['liaison', 'liason', 'liasion', 'leaison'], 'liaison', 'French loanword "liaison" keeps BOTH "i"s around the "a": l-i-a-i-s-o-n.', 5, 'english_spelling'),
('english_language', 'What is the classical plural of "genus"?', ARRAY['genera', 'genuses', 'geni', 'genae'], 'genera', 'Latin third-declension nouns in -us like "genus" and "opus" form plurals in -era (genera, opera).', 5, 'english_plural'),
('english_language', 'What does the idiom "Hobson''s choice" mean?', ARRAY['No real choice at all', 'A win-win dilemma', 'A reckless gamble', 'A diplomatic compromise'], 'No real choice at all', 'Thomas Hobson offered riders only the horse nearest the door: "take it or leave it".', 5, 'english_idiom'),
('english_language', 'Which preposition completes: "Her stance is inimical ___ lasting peace"?', ARRAY['to', 'against', 'with', 'from'], 'to', '"Inimical" (hostile or harmful) strictly pairs with the preposition "to".', 5, 'english_preposition'),
('english_language', 'Choose the right word: "The treaty was ___ by mutual consent."', ARRAY['abrogated', 'arrogated', 'aggregated', 'aggravated'], 'abrogated', '"Abrogate" means to formally repeal or annul; "arrogate" means to claim without right.', 5, 'english_usage_trap'),
('english_language', 'What does the Greek root "philanthr-" literally combine?', ARRAY['Love + humanity', 'Wisdom + speech', 'Light + truth', 'Time + memory'], 'Love + humanity', 'Greek "philos" (loving) + "anthropos" (humankind) = philanthropy.', 5, 'english_roots'),
('english_language', 'Which device reverses grammatical order in successive clauses ("Ask not what...")?', ARRAY['Chiasmus', 'Anaphora', 'Polysyndeton', 'Bathos'], 'Chiasmus', 'Chiasmus creates an A-B / B-A mirror structure across two balanced clauses.', 5, 'english_literary'),
('english_language', 'Which word means "occurring by happy chance"?', ARRAY['Serendipitous', 'Supercilious', 'Perspicacious', 'Obsequious'], 'Serendipitous', 'Coined by Horace Walpole from "The Three Princes of Serendip", who made lucky discoveries.', 5, 'english_etymology'),
('english_language', 'Which sentence uses "The only one of the..." agreement accurately?', ARRAY['She is the only one of the runners who has won.', 'She is the only one of the runners who have won.', 'She is one of the runners who has never lost.', 'She is one of the runners who runs daily.'], 'She is the only one of the runners who has won.', '"The only one of the X who..." refers strictly to one individual -> singular verb "has".', 5, 'english_grammar'),
('english_language', 'What does "perspicacious" mean?', ARRAY['Having keen insight', 'Sweating heavily', 'Excessively talkative', 'Stubbornly defiant'], 'Having keen insight', 'From Latin per- (through) + specere (to look): mentally sharp and discerning.', 5, 'english_vocab'),
('english_language', 'What is "asyndeton"?', ARRAY['Omitting conjunctions for speed', 'Stacking extra conjunctions', 'Repeating a sentence ending', 'Softening a harsh phrase'], 'Omitting conjunctions for speed', 'Julius Caesar''s "I came, I saw, I conquered" omits "and" — classic asyndeton.', 5, 'english_literary'),
('english_language', 'Which spelling of the adjective meaning "thorough and careful" is correct?', ARRAY['conscientious', 'consciencious', 'consientious', 'conscentious'], 'conscientious', 'Combine "conscience" (swap -ce -> -tious): con-sci-en-tious.', 5, 'english_spelling')
ON CONFLICT (prompt) DO UPDATE SET
    choices = EXCLUDED.choices,
    answer = EXCLUDED.answer,
    explanation = EXCLUDED.explanation,
    difficulty = EXCLUDED.difficulty,
    question_type = EXCLUDED.question_type;

-- 4. Clean legacy English entity dialect traps & punctuation typos (safe if table exists)
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'wordup_entities') THEN
        -- Fix dialect-specific labels in english_vocabulary
        UPDATE public.wordup_entities
        SET label = 'Uproar',
            metadata = jsonb_set(metadata, '{definition}', '"a loud and confused noise, especially of people shouting"')
        WHERE type = 'english_vocabulary' AND label = 'Clamor';

        UPDATE public.wordup_entities
        SET label = 'Scant'
        WHERE type = 'english_vocabulary' AND label = 'Meager';

        UPDATE public.wordup_entities
        SET label = 'Bitterness'
        WHERE type = 'english_vocabulary' AND label = 'Rancor';

        UPDATE public.wordup_entities
        SET label = 'Inspect'
        WHERE type = 'english_vocabulary' AND label = 'Scrutinize';

        UPDATE public.wordup_entities
        SET metadata = jsonb_set(metadata, '{antonym}', '"doubtful"')
        WHERE type = 'english_vocabulary' AND label = 'Gullible' AND metadata->>'antonym' = 'skeptical';

        UPDATE public.wordup_entities
        SET metadata = jsonb_set(metadata, '{synonym}', '"bleak"')
        WHERE type = 'english_vocabulary' AND label = 'Grim' AND metadata->>'synonym' = 'somber';

        -- Fix missing apostrophes/hyphens in english_idioms and align idiom_meaning key
        UPDATE public.wordup_entities SET label = 'Pull someone''s leg' WHERE type = 'english_idioms' AND label = 'Pull someones leg';
        UPDATE public.wordup_entities SET label = 'Play devil''s advocate' WHERE type = 'english_idioms' AND label = 'Play devils advocate';
        UPDATE public.wordup_entities SET label = 'Steal someone''s thunder' WHERE type = 'english_idioms' AND label = 'Steal someones thunder';
        UPDATE public.wordup_entities SET label = 'Caught red-handed' WHERE type = 'english_idioms' AND label = 'Caught red handed';

        UPDATE public.wordup_entities
        SET metadata = metadata || jsonb_build_object('idiom_meaning', metadata->>'meaning')
        WHERE type = 'english_idioms'
          AND metadata ? 'meaning'
          AND NOT (metadata ? 'idiom_meaning');
    END IF;
END $$;

-- 5. Upgrade topics.english_language visual metadata & tuned weave probability
UPDATE public.topics
SET
    handcrafted_weave_probability = 0.20,
    description = 'Sharpen your command of English across 16 rapid-fire disciplines — grammar, usage traps, spelling, word roots, prepositions, idioms, analogies, and literary craft.',
    svg = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.24 12.24a6 6 0 0 0-8.49-8.49L5 10.5V19h8.5z"/><line x1="16" y1="8" x2="2" y2="22"/><line x1="17.5" y1="15" x2="9" y2="15"/></svg>'
WHERE slug = 'english_language';

-- 6. Cross-device sync table: per-user English archetype mastery stats
CREATE TABLE IF NOT EXISTS public.wordup_english_skill_stats (
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    archetype TEXT NOT NULL,
    attempts INT NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    correct INT NOT NULL DEFAULT 0 CHECK (correct >= 0),
    total_time_ms BIGINT NOT NULL DEFAULT 0 CHECK (total_time_ms >= 0),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (user_id, archetype)
);

CREATE INDEX IF NOT EXISTS idx_wordup_english_skill_stats_user
    ON public.wordup_english_skill_stats(user_id);

ALTER TABLE public.wordup_english_skill_stats ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'wordup_english_skill_stats'
          AND policyname = 'Users can manage own english skill stats'
    ) THEN
        CREATE POLICY "Users can manage own english skill stats"
            ON public.wordup_english_skill_stats
            FOR ALL
            TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

-- Atomic increment RPC so concurrent devices never overwrite each other's skill counts
CREATE OR REPLACE FUNCTION public.upsert_wordup_english_skill_stats(
    p_deltas JSONB
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_uid UUID := auth.uid();
    v_item JSONB;
    v_archetype TEXT;
    v_attempts INT;
    v_correct INT;
    v_time_ms BIGINT;
BEGIN
    IF v_uid IS NULL OR p_deltas IS NULL OR jsonb_typeof(p_deltas) <> 'array' THEN
        RETURN;
    END IF;

    FOR v_item IN SELECT * FROM jsonb_array_elements(p_deltas)
    LOOP
        v_archetype := trim(COALESCE(v_item->>'archetype', ''));
        v_attempts := GREATEST(0, COALESCE((v_item->>'attempts')::INT, 0));
        v_correct := LEAST(v_attempts, GREATEST(0, COALESCE((v_item->>'correct')::INT, 0)));
        v_time_ms := GREATEST(0, COALESCE((v_item->>'total_time_ms')::BIGINT, 0));

        IF v_archetype <> '' AND v_attempts > 0 THEN
            INSERT INTO public.wordup_english_skill_stats (user_id, archetype, attempts, correct, total_time_ms, updated_at)
            VALUES (v_uid, v_archetype, v_attempts, v_correct, v_time_ms, now())
            ON CONFLICT (user_id, archetype) DO UPDATE SET
                attempts = public.wordup_english_skill_stats.attempts + EXCLUDED.attempts,
                correct = public.wordup_english_skill_stats.correct + EXCLUDED.correct,
                total_time_ms = public.wordup_english_skill_stats.total_time_ms + EXCLUDED.total_time_ms,
                updated_at = now();
        END IF;
    END LOOP;
END;
$$;

GRANT EXECUTE ON FUNCTION public.upsert_wordup_english_skill_stats(JSONB) TO authenticated;

-- 7. Cross-device sync table: personal Saved Rules / Mistake Notebook
CREATE TABLE IF NOT EXISTS public.wordup_saved_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
    category TEXT NOT NULL DEFAULT 'english_language',
    rule_key TEXT NOT NULL,
    archetype TEXT NOT NULL DEFAULT 'english_grammar',
    prompt TEXT NOT NULL,
    answer TEXT NOT NULL,
    explanation TEXT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (user_id, rule_key)
);

CREATE INDEX IF NOT EXISTS idx_wordup_saved_rules_user_cat
    ON public.wordup_saved_rules(user_id, category, saved_at DESC);

ALTER TABLE public.wordup_saved_rules ENABLE ROW LEVEL SECURITY;

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename = 'wordup_saved_rules'
          AND policyname = 'Users can manage own saved rules'
    ) THEN
        CREATE POLICY "Users can manage own saved rules"
            ON public.wordup_saved_rules
            FOR ALL
            TO authenticated
            USING (auth.uid() = user_id)
            WITH CHECK (auth.uid() = user_id);
    END IF;
END $$;

-- Reload PostgREST schema cache so new columns, tables, and RPCs are immediately visible
NOTIFY pgrst, 'reload schema';
