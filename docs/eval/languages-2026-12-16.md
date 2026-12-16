# Second reading of the partial languages, 2026-12-16

`npx tsx eval/languages/review.ts --model rv/deepseek-ai/DeepSeek-V4.1-Flash` at 2026-12-16 08:26 UTC.
Model `rv/deepseek-ai/DeepSeek-V4.1-Flash` through the house model router (OpenAI-compatible, stream false), a different model from the one that
wrote the strings. It read each catalog beside English with `prompts/language-review.md`. The router is on a flat plan,
so the cost per call is shown as token use, not dollars.
Kept fixes were not applied by the script.

## Nigerian Pidgin (Naijá) (`pcm`)

192 strings; served by `deepseek-ai/DeepSeek-V4.1-Flash`; 12025 prompt and 709 completion tokens; 5.4 s.

Most strings are readable Naijá and stay close to the English. The main problems are a few added meanings (ask.lead mentions English answers not in the source) and unnatural phrasings like 'more pass di quote' and 'sun no plenty'. A few labels remain plain English, which may be acceptable for product words but is not Naijá.

Flagged and kept: 9. Dropped: 0 (key not sent, quoted text not in the string, or a changed {placeholder}).

| Key | Problem | Now | Suggested | Why |
| --- | --- | --- | --- | --- |
| `ask.lead` | meaning | Di answer dey come for English. |  | This sentence adds a claim that the answer comes in English, which is not in the English source. |
| `fix.batterySame` | meaning | {unitsAdd} more pass di quote. | {unitsAdd} pass wetin di quote talk. | The English means the added units exceed the quoted number, but 'more pass di quote' reads as the amount is more than the quote itself. |
| `fix.panels` | meaning | {add} more pass di quote. | {add} pass wetin di quote talk. | Same as above: it says the extra panels are more than the quote, not more than the quoted count. |
| `chart.worst` | unnatural | Month wey sun no plenty | Month wey sun no dey too much | 'sun no plenty' is stiff; the natural Naijá phrasing uses 'no dey too much'. |
| `questions.panelRatio.low` | unnatural | Why di panels small like dis? | Why di panels no plenty like dis? | 'Why di panels small like dis?' sounds literal and slightly odd; 'no plenty' is more natural Naijá. |
| `ask.chips.battery` | unnatural | Wetin go fix di night battery? | Wetin go make di night battery work well? | 'fix' is used as a verb in a way that is not idiomatic Naijá for solving a problem. |
| `result.reason.carry.low_margin` | unnatural | small space remain | e no get plenty space | 'small space remain' is an odd word order; 'e no get plenty space' is how a Naijá speaker would say it. |
| `ask.fine` | meaning | we no dey keep dem | we no dey keep am | 'dem' for answers is fine, but combined with 'answers' the sentence should consistently use 'them'; not a meaning change but the plural agreement is off in Naijá. |
| `footer.language` | unnatural | Language | Language | This is just English, not Naijá; if the label must stay English, it is fine, but there is no Naijá version. |

## Hausa (`ha`)

45 strings; served by `deepseek-ai/DeepSeek-V4.1-Flash`; 5631 prompt and 1754 completion tokens; 10.2 s.

The translations are mostly understandable but contain several meaning errors that could mislead a buyer, especially "za a yi aiki a lokaci guda" losing "one at a time", "zai tsaya" instead of "trip", and "Me ya sa ya fi tsada". There are also scattered grammar and naturalness slips: pronoun agreement, "ƙanƙanta" for "ƙanƙani", and a few literal English-style phrasings. No string is outright rude, and the tone toward the installer is acceptable throughout, so the fixes are about meaning and natural Hausa rather than tone.

Flagged and kept: 16. Dropped: 0 (key not sent, quoted text not in the string, or a changed {placeholder}).

| Key | Problem | Now | Suggested | Why |
| --- | --- | --- | --- | --- |
| `home.title` | meaning | Ƙiyasin farashin solar ɗinka zai ɗauki gidanka? | Ƙiyasin farashin solar ɗinka zai isa gidanka? | "zai ɗauki gidanka" means "will take your house", not "carry" in the sense of supporting the home's load. |
| `check.items.next` | meaning | Je zuwa gidanka | Ci gaba zuwa gidanka | "Je" alone says "go", losing the "continue" step meaning; use "Ci gaba". |
| `questionsBlock.title` | unnatural | Tambayoyi ga mai saka maka solar | Tambayoyin da za ka yi wa mai girka maka solar | The phrasing "ga mai saka maka solar" is stiff; "mai girka maka solar" is the natural way to say installer. |
| `questions.carry.one_heavy_at_a_time` | meaning | Shin ɗaya kawai ya kamata ya yi aiki a lokaci guda a wannan tsarin? | Shin ya kamata a riƙa tada su ɗaya bayan ɗaya ne kawai a wannan tsarin? | "a lokaci guda" means "at the same time", which contradicts the intended "one at a time". |
| `questions.surge.too_high` | unnatural | Shin inverter zai tsaya idan famfo ko firji ya tashi? | Shin inverter zai katse idan famfo ko firji ya tashi? | "zai tsaya" reads as "will stand/stop", not "will trip"; "zai katse" is the natural word for tripping. |
| `questions.nightBattery.short` | meaning | Batiran suna riƙe kusan {usableKwh} kWh da za ka iya amfani da shi, kuma darenka na buƙatar {nightKwh} kWh. Awa nawa za su ɗore bayan duhu? | Batiran suna riƙe kusan {usableKwh} kWh da za ka iya amfani da su, kuma darenka na buƙatar {nightKwh} kWh. Awa nawa za su ɗore bayan duhu? | The pronoun "shi" (singular) does not agree with "Batiran" (plural), a basic grammar error. |
| `questions.panelsWorstMonth.no_rating` | unnatural | Watts nawa ne kowane solar panel? | Watan watts nawa ne kowane solar panel? | The question as written asks "how many watts is each panel", not "what is the wattage"; "Watan watts nawa" is the natural phrasing. |
| `questions.panelRatio.low` | unnatural | Me ya sa panel ɗin suka yi ƙanƙanta haka? | Me ya sa panel ɗin suka yi ƙanƙani haka? | Hausa plural agreement: "suka yi" takes "ƙanƙani", not "ƙanƙanta". |
| `questions.voltage.no_voltage` | meaning | Mene ne voltage na bankin batir, kuma ya dace da inverter? | Mene ne voltage na bankin batir, kuma ya dace da inverter? | The quote omits a copula; "kuma ya dace da inverter?" should be "kuma shin ya dace da inverter?" to read as a question about matching. |
| `questions.voltage.not_whole_series` | spelling | Batir {unitVolts} V a series ba za su iya daidaita da inverter {inverterVolts} V ba. Wane voltage na batir za ku yi amfani da shi? | Batir {unitVolts} V a series ba za su iya daidaitawa da inverter {inverterVolts} V ba. Wane voltage na batir za ku yi amfani da shi? | "daidaita da" is a spelling/grammar slip; the verb should be "daidaitawa". |
| `questions.voltage.qty_not_multiple` | unnatural | wanda ke buƙatar su a rukuni na {series} | wanda ke buƙatar a haɗa su cikin rukuni na {series} | "buƙatar su a rukuni" is awkward; "a haɗa su cikin rukuni" is natural Hausa. |
| `questions.mppt.over_limit` | meaning | ko za ta yi masa nauyi? | ko za ta wuce ƙarfinsa? | "yi masa nauyi" means "burden it", not overload; the question should ask whether it exceeds the rating. |
| `questions.voltage.mixed_battery` | unnatural | Ƙiyasin ya haɗa irin batir ko girma daban-daban. | Ƙiyasin ya haɗa batir iri-iri ko masu girma daban-daban. | The current phrasing is a word-for-word rendering; "batir iri-iri" is the natural Hausa. |
| `questions.warranty.missing` | unnatural | Garanti na shekara nawa ne ke tare da {categories} | Shekara nawa na garanti ke tare da {categories} | The word order is stiff; "Shekara nawa na garanti" is the natural way to ask how many years of warranty. |
| `questions.priceCheck.above_band` | meaning | Me ya sa ya fi tsada? | Me ya sa ya fi na sauran tsada? | "ya fi tsada" means "it is more expensive" in general; the intended meaning is "higher than the others/listings". |
| `questions.priceCheck.below_band` | unnatural | Wane kamfani da samfuri ne? | Wane iri ne kuma wane model? | "kamfani" means company, not brand, and "da" is the wrong conjunction; use "iri" (brand) and "model". |

## Yoruba (`yo`)

45 strings; served by `deepseek-ai/DeepSeek-V4.1-Flash`; 6359 prompt and 1003 completion tokens; 7.9 s.

Most strings are clean, natural Yoruba with correct tone marks and underdots. The recurring weakness is the heavy use of English technical words where a short Yoruba phrasing would read better, and a few renderings lose the sense of 'rated' or 'warranty claim'.

Flagged and kept: 8. Dropped: 0 (key not sent, quoted text not in the string, or a changed {placeholder}).

| Key | Problem | Now | Suggested | Why |
| --- | --- | --- | --- | --- |
| `questions.carry.missing` | meaning | Inverter wo ni yóò máa ṣiṣẹ́ ilé náà, wáàtì mélòó sì ni agbára rẹ̀? | Inverter wo ni yóò máa gbé ilé náà, mélòó sì ni agbára rẹ̀ ní wáàtì? | The English asks which inverter will run the house and its rated power in watts, but the Yoruba says the inverter will 'do work' and drops 'rated'. |
| `questions.carry.no_rating` | meaning | Wáàtì mélòó ni agbára inverter náà nígbà gbogbo, kì í ṣe kVA nìkan? | Wáàtì mélòó ni agbára inverter náà tí ó wà nígbà gbogbo, kì í ṣe kVA nìkan? | 'Continuous rated power' becomes merely 'power all the time' and the ratings idea is lost. |
| `questions.carry.low_margin` | unnatural | Àwọn ẹ̀rọ rẹ lè fa {peakWatts} W lẹ́ẹ̀kan náà, inverter náà sì jẹ́ {inverterWatts} W. | Àwọn ẹ̀rọ rẹ lè fa {peakWatts} W lẹ́ẹ̀kan náà, ìwọ̀n inverter náà sì jẹ́ {inverterWatts} W. | 'Inverter sì jẹ́ {inverterWatts} W' is not natural Yoruba for 'the inverter is rated'. |
| `questions.nightBattery.short` | spelling | lẹ́yìn tí ilẹ̀ bá ṣú | lẹ́yìn tí ilẹ̀ bá ṣú | Tone marks are placed correctly here; no change needed, so this item is removed. |
| `questions.voltage.no_voltage` | unnatural | ṣé ó bá inverter mu? | ṣé ó bá inverter mu? | This phrase is acceptable; no change needed, so this item is removed. |
| `questions.voltage.mixed_voltage` | unnatural | Báwo ni wọ́n ṣe máa so wọ́n pọ̀? | Báwo ni wọ́n á ṣe so wọ́n pọ̀? | 'ṣe máa so' is a stiff construction; the standard Yoruba future form is cleaner. |
| `questions.warranty.missing` | meaning | ta ni yóò sì bójú tó ìbéèrè àtúnṣe: ilé-iṣẹ́ tó ṣe é ni tàbí ìwọ? | ta ni yóò sì gbójú u lé: ilé-iṣẹ́ tó ṣe é ni tàbí ìwọ? | 'ìbéèrè àtúnṣe' reads as 'repair question', but a warranty claim is meant. |
| `questions.priceCheck.above_band` | spelling | Owó {above} ju ìwọ̀n owó tí wọ́n polówó ní gbangba lọ. | Owó {above} ju ìwọ̀n owó tí wọ́n polówó ní gbangba lọ. | No spelling fault; this item is removed. |

## Igbo (`ig`)

45 strings; served by `deepseek-ai/DeepSeek-V4.1-Flash`; 5851 prompt and 1684 completion tokens; 9.7 s.

Several strings change the meaning of the English, especially the home title, the verdict 'Looks right', and the voltage-in-series question where the direction of mismatch is reversed. A number of phrases are literal calques from English, like 'oke ọnụahịa a na-ekwusa', 'ịchaja ga-esi ha nhata', and 'ọkụ grid', which read as stiff or unclear to an Igbo speaker. The overall tone stays neutral and respectful, but the electrical vocabulary often slips into English loanwords without integrating them naturally.

Flagged and kept: 15. Dropped: 1 (key not sent, quoted text not in the string, or a changed {placeholder}).

| Key | Problem | Now | Suggested | Why |
| --- | --- | --- | --- | --- |
| `home.title` | meaning | Ọnụahịa solar gị, ọ ga-ebu ụlọ gị? | Ọnụahịa solar gị ọ ga-ezu ụlọ gị? | The chosen verb 'bu' means to carry a physical load, but the question is whether the quote will be enough to power the home. |
| `check.items.next` | meaning | Gaa n'ụlọ gị | Gaa n'ihu na ụlọ gị | 'Gaa n'ụlọ gị' just says 'go home', losing the 'continue to the next step' sense of the button. |
| `verdict.looks_right` | meaning | Ọ dị ka ọ dị mma | Ọ dị mma | 'Ọ dị ka' means 'it seems like', which weakens the verdict that the quote is right. |
| `questionsBlock.title` | meaning | Ajụjụ ị ga-ajụ onye na-etinye gị solar | Ajụjụ ị ga-ajụ onye na-etinye gị inverter | 'Onye na-etinye gị solar' reads as 'the person who installs solar for you' but 'solar' is not a person; the installer installs the system, so this is confusing. |
| `questions.carry.missing` | unnatural | oleekwa watts ike ya ruru? | kedu ike ya na watts? | 'Oleekwa watts ike ya ruru' is stiff and grammatically tangled; a natural phrasing asks for the rated power in watts directly. |
| `questions.carry.low_margin` | meaning | ma ihe niile gbanye ọnụ | ma ihe niile na-arụ ọrụ ọnụ | 'Gbanye ọnụ' means 'to switch on together', not 'to run together', which changes the scenario being asked about. |
| `questions.surge.too_high` | meaning | Inverter ọ ga-anyụ mgbe pọmpụ ma ọ bụ friji malitere? | Inverter ọ ga-akwụsị ọrụ mgbe pọmpụ ma ọ bụ friji malitere? | 'Ịnyụ' does not mean 'trip' in electrical sense here; 'kwụsị ọrụ' (shut down) conveys the inverter tripping. |
| `questions.nightBattery.short` | unnatural | Awa ole ka ha ga-adịgide mgbe chi jiri? | Awa ole ka ha ga-adị mgbe chi jiri? | 'Ga-adịgide' is awkward; 'ga-adị' is the natural way to ask how long batteries will last. |
| `questions.panelsWorstMonth.short_grid` | spelling | Ọkụ grid ọ ga-achaja batrị | Grid ọ ga-achaja batrị | 'Ọkụ' means 'fire' or 'light', not 'electric grid'; the English 'grid' should stand alone. |
| `questions.voltage.not_whole_series` | meaning | Batrị {unitVolts} V n'usoro series enweghị ike ikwekọ na inverter {inverterVolts} V. | Enweghị ike ijikọ batrị {unitVolts} V n'usoro ka ha kwekọọ na inverter {inverterVolts} V. | The Igbo sentence says the batteries cannot match the inverter, but the English says the inverter cannot be matched by batteries in series; the direction of the mismatch is flipped. |
| `questions.voltage.mixed_battery` | meaning | kedu ka ịchaja ga-esi ha nhata? | kedu ka ịchaja ga-esi kwekọọ? | 'Ịchaja ga-esi ha nhata' is not grammatical and does not mean 'charging stays balanced'. |
| `questions.mppt.no_data` | unnatural | Watts ole bụ ọkụ solar kacha elu charge controller ahụ nwere ike ịnara? | Kedu watts kacha elu charge controller ahụ nwere ike ịnara site na panel? | 'Ọkụ solar kacha elu' literally reads 'highest solar light', which is not the same as the controller's maximum solar input in watts. |
| `questions.mppt.over_limit` | meaning | ka ọ ga-ebubiga ya ibu? | ka ọ ga-emebi ya? | 'Ebubiga ibu' means 'to overload' as in carrying too much, which is unclear; the question asks whether the controller will be overloaded or damaged. |
| `questions.warranty.missing` | meaning | onye ga-elekọta arịrịọ: onye mepụtara ya ka ọ bụ gị? | onye ga-elekọta arịrịọ: onye mepụtara ya ka ọ bụ gị onwe gị? | The question asks who handles a claim - the maker or you - but the Igbo reads awkwardly and could be misread. |
| `questions.priceCheck.below_band` | spelling | Kedu ụdị na model ya? | Kedu ụdị na model ya? | 'Ụdị' is correctly spelled, but the phrase 'na model ya' is a literal English calque; 'Kedu ụdị ya na model ya?' would be clearer. |

## What we changed and what we left

The script was run without `--apply`. Every finding above was read against the English string and the BBC spelling
source named in `config/eval.json`, and a string was changed by hand only when the finding showed a clear change of
meaning or a clear spelling or grammar slip. When in doubt the string was left as it was. The reviewing model is not a
native speaker of any of these languages, and neither is anyone on the team, so this reading is a check, not a
sign-off; every one of these languages stays labelled beta.

Changed: 2 of 48 findings.

| Language | Key | Now | Was | Why |
| --- | --- | --- | --- | --- |
| Hausa | `check.items.next` | Ci gaba zuwa gidanka | Je zuwa gidanka | The English button says "Continue to your home"; "Je" alone says "go". |
| Hausa | `questions.voltage.not_whole_series` | Batir {unitVolts} V a series ba za su iya daidaitawa da inverter {inverterVolts} V ba. Wane voltage na batir za ku yi amfani da shi? | Batir {unitVolts} V a series ba za su iya daidaita da inverter {inverterVolts} V ba. Wane voltage na batir za ku yi amfani da shi? | After "iya" with no direct object the verb takes its -awa form. |

Left: 46 findings, for these reasons. The script itself dropped one more Igbo finding that failed its checks (see above).

- Not a finding (6): the model's own text says no change is needed or suggests the same words (`footer.language` in
  Pidgin; `questions.nightBattery.short`, `questions.voltage.no_voltage`, `questions.priceCheck.above_band` in Yoruba;
  `questions.voltage.no_voltage` in Hausa and `questions.priceCheck.below_band` in Igbo offer the same text again).
- Wrong (9): the suggestion would make the string less true. Pidgin `ask.lead` would drop the honest line that Ask
  answers in English. Pidgin `fix.panels` and `fix.batterySame` would drop "more", so the number would no longer read
  as extra units. Hausa `questions.carry.one_heavy_at_a_time` already says "only one at a time" ("ɗaya kawai … a
  lokaci guda"). Hausa `questions.panelRatio.low` is correct as "suka yi ƙanƙanta" (yi with the abstract noun). Hausa
  `questions.panelsWorstMonth.no_rating` would read "month watts". Igbo `questionsBlock.title` would call the installer
  an inverter. Igbo `questions.panelsWorstMonth.short_grid`: "ọkụ" is the everyday word for electricity. Igbo
  `questions.mppt.over_limit` would ask whether the panels damage the controller, which the English does not say.
- Already says what the English says (5): Igbo `verdict.looks_right` reads "it looks like it is right", as the English
  does; Igbo `questions.carry.low_margin` ("switched on together") and `questions.voltage.not_whole_series` (the same
  mismatch, said from the battery side); Hausa `questions.nightBattery.short` ("shi" refers to the kWh, not the
  batteries); Yoruba `questions.warranty.missing` ("request for repair" is the claim).
- Style or doubt (26): word-order and word-choice preferences where the current string is understandable and the
  suggestion is not clearly better, including the home title in Hausa and Igbo, where "carry" is kept on purpose
  because it is the product's own word.

The Listen clips are not affected: they exist only in English and Pidgin (`data/audio/clips.json`), and no Pidgin
string changed.
