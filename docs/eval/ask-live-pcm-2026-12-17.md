# Ask FitCarry in Pidgin on the live site (17 December 2026)

The three Pidgin sample questions under the result of sample A, sent once each to https://fitcarry.sasateguh.com/api/ask
at 09:42 UTC with the same body the page sends and the Pidgin language cookie. The site was running commit `dc8b3a1`
(ADR 0058: Ask answers in the page's language on the Pidgin page). Sample A is a made-up quote: a 5 kVA 48 V inverter,
two 12 V 200 Ah tubular batteries and two 550 W panels for ₦1,800,000 in Lagos; the engine says "Don't pay yet".

Every answer came back with HTTP 200, in Pidgin and with `guarded: false`: the number guard (`src/ai/guard.ts`) found each
number among the engine's figures, so none was replaced by the Pidgin fallback template. The answers and the engine
figures for the same case are frozen in `eval/ask/live-2026-12-17-pcm.json` (`eval/ask/record-live.ts --locale=pcm`), and
`tests/ask-live-pcm.test.ts` checks them on every run. No native speaker has read these answers yet; they are beta like
the rest of the Pidgin page.

## What it was asked, and what it cost

| Question | Words | Cost |
|---|---|---|
| Wetin go happun if I add 1 HP AC? | 115 | $0.0469 |
| Wetin go fix di night battery? | 118 | $0.0436 |
| Why di panel check red? | 119 | $0.0399 |

Model `claude-opus-5-5`, two rounds per question (one tool call, then the answer). Costs are from the site's usage table.
Total $0.1304 for the three, inside the caps in `config/limits.json`, which were not changed.

## The answers, word for word

**Wetin go happun if I add 1 HP AC?**

> Di answer still be "don't pay yet". Adding 1 HP AC go make am worse. Di inverter fit carry di AC: di peak load go be 1,610W, and di inverter dey give 4,000W, so dat check passes. But di battery problem go grow. Your night need go rise from 5.04 kWh reach 7.36 kWh, but di battery fit only give 2.16 kWh. E go last only about 3.5 hours, not di 12 hours you need. Di panels go still fail. For di worst month dem go make 3.15 kWh, but you go need 15.88 kWh. To fix am, di engine say make you add 9 more panels, wey go cost ₦1,080,000 extra, plus more battery.

**Wetin go fix di night battery?**

> Di two 12V battery wey dem quote fit give only 2.16 kWh wey you fit use. But your house need 5.04 kWh for night. Dat one go carry you only about 5 hours out of your 12 hours. Dem two battery also no fit make di 48V wey di inverter need. Na why di voltage check fail too. FitCarry get two fix. Di first one na to use 8 of di same 12V 200Ah battery, wey mean you go add 6 more, wired 4 in series and 2 in parallel. Dat one go add ₦2,280,000. Di second one na 2 lithium battery, 51.2V 100Ah, wey each one get 5.12 kWh. Ask di installer how much dem go cost.

**Why di panel check red?**

> Di panel check fail because di two 550 W panels (1.1 kWp total) no fit make enough power for your house. FitCarry dey check di dullest month for Lagos, wey be July, when sun dey shine only about 3.82 hours a day. For dat month, di panels go make only about 3.15 kWh for one day. But your house need 10.66 kWh: wetin you dey use for day, plus wetin go refill di battery for night. So di panels dey cover only about 0.3 of wetin you need. To pass, e need reach 1.0. Di engine say make you add 5 more panels, so you go get 7 total, and e go cost about ₦600,000 more. No pay yet.

## What the test holds them to

- Not replaced by the template, and every number is one of the engine's figures for that case or the buyer's answers.
- The same answer with a made-up naira figure added is flagged by the guard.
- Written in Pidgin: each answer uses several of the BBC News Pidgin words the prompt names (di, dey, wey, fit, go, na).
- The verdict is kept: the engine says "don't pay yet" before and after, and no answer tells the buyer to go ahead and pay.
