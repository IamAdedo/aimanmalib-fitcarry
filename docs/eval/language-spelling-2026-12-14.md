# Spelling check of the partial languages, 2026-12-14

`python3 -I scripts/pidgin-check.py --locale <pcm|ha|yo|ig>` at 2026-12-14 13:45 UTC, against the catalogs of this commit. Each run
read the BBC News front page for the language and 12 articles linked from it, and lists the words of
`messages/<locale>.json` not seen on those pages (after Unicode NFC, tone marks and dotted vowels included).

## `pcm` (192 strings)

- pages read: 13; words on them: 2764
- words in messages/pcm.json: 278; seen on BBC News pidgin: 176
- not seen: abuja, ac, ah, answer, answers, appliances, bars, batteries, battery, breakers, capacity, characters, charging, check, checks, claim, compare, connect, connection, controller, copied, copy, earthing, electrical, english, every, everything, fitcarry, fitting, fix, flat, fridge, fuel, gap, gen, grid, hp, ibadan, input, inspection, installer, inverter, inverters, kva, kw, kwh, kwp, language, lifepo, line, lines, listings, lithium, load, maker, maximum, mix, model, motor, near, never, night, notin, numbers, ok, overload, panels, payback, prices, pull, pump, questions, quote, rainy, rating, reply, sample, samples, saving, sizes, solar, space, step, strings, surge, talk, those, tight, together, total, trip, una, v, voltage, w, warranty, wattage, watts, wire, worst, writing, yet

## `ha` (45 strings)

- pages read: 13; words on them: 1698
- words in messages/ha.json: 183; seen on BBC News hausa: 106
- not seen: ah, awa, banki, bankin, banza, batir, batiran, beta, biya, caji, capacity, charge, cika, controller, daidaita, damina, dare, darenka, duhu, famfo, fili, firji, fitcarry, garanti, gidanka, girman, grid, gwada, inverter, je, kamfani, karɓa, kaya, kewayon, kunne, kva, kw, kwafi, kwh, kwp, lissafa, maka, mota, nauyi, panel, riƙe, rukuni, samfuri, series, solar, surge, tada, tallatawa, tambayoyin, tashi, tsada, tsaya, tukuna, v, voltage, w, watts, waɗanne, wuta, wutar, wutarka, ƙanƙanta, ƙaranci, ƙarfinsa, ƙari, ƙirga, ƙiyasin, ƙiyasina, ƙiyasinka, ɗina, ɗinka, ɗore

## `yo` (45 strings)

- pages read: 13; words on them: 1988
- words in messages/yo.json: 169; seen on BBC News yoruba: 100
- not seen: agbára, ah, beta, bánkì, bátírì, báyìí, bíbẹ̀rẹ̀, bójú, capacity, charge, controller, dàbí, dọ́gba, fitcarry, fíríìjì, ga, gbangba, gbìyànjú, gbígba, grid, inverter, kva, kw, kwh, kwp, kún, kọ̀ọ̀kan, lálẹ́, lápapọ̀, lò, lójoojúmọ́, lẹ́ẹ̀kan, mélòó, mọ́tò, nìkan, oríṣiríṣi, oòrùn, polówó, pánẹ́lì, pín, pẹ́, pọ́ǹpù, ránṣẹ́, series, surge, síbẹ̀, síra, sólà, tàn, tóbi, voltage, warranty, wáàtì, wúwo, yàtọ̀, àbí, àfikún, àpẹẹrẹ, àtúnṣe, àwòṣe, ìdíyelé, ìwọ, òjò, ṣàyẹ̀wò, ṣòfò, ṣú, ṣẹ́kù, ẹ̀dà, ọ̀kọ̀ọ̀kan

## `ig` (45 strings)

- pages read: 13; words on them: 1826
- words in messages/ig.json: 168; seen on BBC News igbo: 96
- not seen: achaja, adịgide, akwụla, anyụ, arịrịọ, arọ, bank, batrị, beta, bụkwa, capacity, chaja, charge, chi, chọkwara, controller, detuo, ebubiga, edeghị, efu, ejide, ekerịta, ekwusa, elekọta, emepụta, fitcarry, friji, fọdụrụ, gbanye, grid, gwakọtara, gụrụ, ikwekọ, inverter, jikọta, juputa, kedu, kva, kw, kwekọrọ, kwh, kwp, lelee, mepụtara, model, moto, n'abalị, n'ah, n'ìgwè, n'ọnụahịa, nhata, nwalee, oleekwa, panel, pọmpụ, series, solar, surge, udu, unu, v, voltage, w, warranty, watts, ziga, ịchaja, ịdọta, ịmalite, ịnara, ọnụahịa, ụgwọ

## Reading

- Pidgin: every grammar word (di, dis, dey, wey, wetin, fit, am, na, dem, pass, happun) is seen. The new result and Ask
  strings add solar terms, English words Pidgin keeps (answer, together, near) and "notin", "una", "talk", which are
  standard Pidgin but did not occur on these 13 pages.
- Hausa, Yoruba, Igbo: about 60 % of the words are seen; the rest are solar terms kept in English (inverter, surge,
  charge controller, kWh), loan words (batir, batrị, bátírì, firji, fíríìjì) and ordinary words that did not occur
  on 13 news pages (Hausa "tukuna", "kwafi"; Igbo "lelee", "nwalee"). A wider read of 30 pages on the same day found
  Hausa "ƙiyasin" and "biya", Igbo "ọnụahịa", "ahịa", "ụgwọ", "kedu" and "ọkụ" as written here.
- Yoruba: BBC News Yorùbá writes some words without tone marks on these pages ("agbara", "oorun", "sola"), where
  `messages/yo.json` writes "agbára", "oòrùn", "sólà" with full marks. Full marks are the standard spelling; the check
  cannot say which a reader expects, so this is left to the second reading.
- This check only finds spelling that a news site does not use. It says nothing about meaning or tone: the second
  reading by another model (`eval/languages/review.ts`, ADR 0035) and, later, a native speaker do that. All three
  languages stay labelled "(beta)".
