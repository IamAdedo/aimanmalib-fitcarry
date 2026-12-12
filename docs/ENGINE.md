# Engine

The engine (`src/engine/`) is plain TypeScript with no network or storage. It takes the items the buyer confirmed, the
buyer's appliances, the city's monthly sunshine and the rules in `config/rules.json`, and returns a status per check, a
verdict, a suggested fix and installer questions. The same code runs in the browser and on the server.

Every threshold and factor below is read from `config/rules.json`; the values shown are the current ones.

## Checks

| Check | Formula | Status |
|---|---|---|
| Inverter power | P_inv = rated W; when only kVA is quoted, kVA × power factor (0.8) | — |
| Peak | P_peak = Σ (continuous loads: W × qty) + the largest one-at-a-time load | — |
| **Carry** | P_inv ÷ P_peak | pass ≥ 1.25 · tight ≥ 1.0 · fail below |
| **Starting surge** | P_surge = P_peak + the largest motor's W × (surge − 1); capacity S = quoted surge W, else P_inv × 2.0 | fail when P_surge > S · tight when > 0.9 S |
| Energy | E_night = Σ W × qty × duty × night h + idle W × N; E_day = Σ W × qty × duty × day h + idle W × (24 − N); idle 40 W unless quoted, N = 12 unless the buyer changes it | — |
| **Night battery** | E_nom = Σ qty × (kWh, or V × Ah ÷ 1000); E_use = E_nom × depth of discharge × inverter efficiency (0.9); R_b = E_use ÷ E_night; hours = E_use ÷ (E_night ÷ N) | pass ≥ 1.0 · tight ≥ 0.8 · fail below |
| **Panels, dullest month** | kWp = Σ W × qty ÷ 1000; E_pv[m] = kWp × PSH[m] × 0.75; E_need = E_day + E_night ÷ battery round-trip efficiency; R_pv = min E_pv[m] ÷ E_need | pass ≥ 1.0 · tight ≥ 0.7 · fail below; grid "most of the day" turns fail into tight |
| Panel ratio | kWp ÷ (P_inv ÷ 1000) | warn below 0.5 |
| **Voltage match** | n_s = inverter volts ÷ battery volts, both mapped to their family (12/12.8, 24/25.6, 48/51.2); n_s must be whole and qty a multiple of n_s | fail; mixed battery sizes or types = warn |
| Charge controller | panel W ≤ 1.2 × quoted controller limit | warn; not quoted = question |
| **Safety items** | expected lines: PV DC breaker, battery DC breaker, AC breaker, SPD, earthing, cables, mounting, labour, commissioning | missing SPD, PV DC breaker or earthing = check; others = question |
| Warranty | years quoted for inverter, battery, panels | missing = question |
| **Payback** | generator cost per month = weekly spend × 52 ÷ 12, or kVA × 0.403 L/h per kVA × hours × petrol price × 30.4 days; coverage[m] = min(1, R_b, E_pv[m] ÷ E_need); savings = cost × mean coverage; months = quote total ÷ savings; five years = total + lead-acid replacement every 2.5 years, against 60 months of generator cost (no inflation) | information |
| **Price check** | ₦ per panel watt, ₦ per usable battery kWh, ₦ per inverter kVA | compared with a price band only when the band has 3 or more dated sources; otherwise shown as numbers |

Unknown battery chemistry is read as lead-acid, the cautious reading. A missing quantity or rating makes the affected
check "check" (FitCarry cannot tell), not "fail".

**Verdict** = the worst status: any fail → *Don't pay yet*; any tight, warn or check → *Check before you pay*; otherwise
*Looks right*. Questions do not change the verdict.

**Suggested fix** (only for checks that are tight or failing):
- inverter: the smallest standard size (1, 1.5, 2.5, 3.5, 5, 6, 8, 10, 12, 15 kVA), larger than the quoted one, that passes
  carry and surge at the default 2× surge;
- battery: units of the quoted type to reach E_night ÷ (depth of discharge × 0.9), rounded up to whole series strings, and a
  LiFePO4 alternative at the inverter voltage (51.2 V, 25.6 V or 12.8 V, 100 Ah);
- panels: ceil((E_need ÷ (dullest PSH × 0.75) − kWp) × 1000 ÷ quoted panel W, or 550 W).
Added cost is shown only when the quote prices that item.

## Golden cases

`tests/golden/*.json`, one case per file. Each file carries its own appliance numbers and Lagos sunshine (NASA climatology, see `docs/DATA.md`;
January to December: 4.92, 4.79, 4.98, 5.03, 4.68, 3.95, **3.82**, 4.11, 4.20, 4.65, 5.02, 4.96 kWh/m²/day; July is the
dullest month), so a data update cannot move the maths. The expected numbers were worked out by hand and with a separate
calculator, not by running the engine. `tests/golden.test.ts` compares the engine with them.

### Case A: Don't pay yet

Inverter 5 kVA, 4,000 W, 48 V; 2 × 12 V 200 Ah tubular; 2 × 550 W panels; no SPD, earthing or PV DC breaker. Family house:
10 × LED 10 W (night 6 h); 3 × fan 60 W (day 6, night 8); TV 80 W (3/4); decoder 20 W (3/4); router 10 W (12/12);
4 × phone charging 10 W (2/2); fridge 150 W, duty 0.4 (12/12), surge 3; freezer 200 W, duty 0.5 (12/12), surge 3;
pump 750 W, one at a time (day 0.5 h), surge 3.

- Peak = 100 + 180 + 80 + 20 + 10 + 40 + 150 + 200 = 780 continuous + 750 pump = **1,530 W**. Carry = 4,000 ÷ 1,530 = **2.61** (pass).
- Surge = 1,530 + 750 × 2 = **3,030 W** ≤ 0.9 × 8,000 (pass).
- Night = 600 + 1,440 + 320 + 80 + 120 + 80 + 720 + 1,200 + 40 × 12 = **5,040 Wh**.
  Day = 1,080 + 240 + 60 + 120 + 80 + 720 + 1,200 + 375 + 40 × 12 = **4,355 Wh**.
- Battery: E_nom = 2 × 12 × 200 = 4.8 kWh; E_use = 4.8 × 0.5 × 0.9 = **2.16 kWh**; R_b = 2.16 ÷ 5.04 = **0.43** (fail), about 5.1 hours.
- Voltage: 48 ÷ 12 = 4 in series, but 2 batteries (fail).
- Panels: 1.1 kWp × 3.82 × 0.75 = **3.15 kWh**; E_need = 4.355 + 5.04 ÷ 0.8 = **10.655 kWh**; R_pv = **0.30** (fail). Ratio 1.1 ÷ 4 = 0.275 (warn).
- Fix: panels (10.655 ÷ 2.865 − 1.1) × 1000 ÷ 550 = 4.76 → **+5 (7 in total)**; battery 5.04 ÷ 0.45 = 11.2 kWh ÷ 2.4 = 4.67 → 5
  → next multiple of 4 = **8 (4S2P, +6)**, or LiFePO4 5.04 ÷ 0.81 = 6.22 kWh ÷ 5.12 → **2 × 51.2 V 100 Ah**; inverter unchanged.
- Payback at ₦40,000 a week: 173,332 a month × mean coverage 0.356 (panels limit every month) = about ₦61,600 a month, so the
  ₦1,800,000 quote takes about 29 months; one tubular replacement inside five years.

### Case B: Looks right

Same house. Inverter 5 kVA / 5,000 W, 48 V, MPPT 6,500 W; 2 × 51.2 V 100 Ah LiFePO4; 8 × 550 W; every protection line and warranty.

- Carry = 5,000 ÷ 1,530 = **3.27**. Battery: 2 × 5.12 = 10.24 kWh × 0.9 × 0.9 = **8.29 kWh**; R_b = **1.65**, about 19.7 hours.
- Voltage: 51.2 V is the 48 V family, n_s = **1**. Panels: 4.4 × 3.82 × 0.75 = **12.61 kWh**; E_need = 4.355 + 5.04 ÷ 0.95 = **9.66**;
  R_pv = **1.30**. Controller: 4,400 W ≤ 1.2 × 6,500 = 7,800 W. Every check passes.

### Case C: Check before you pay

Inverter 3.5 kVA, 2,800 W, 24 V; 4 × 12 V 200 Ah gel (2S2P); 4 × 450 W; no SPD, earthing or PV DC breaker. Small flat:
6 × LED 10 W (night 6); 2 × fan 60 W (6/8); TV 80 W (3/4); decoder 20 W (3/4); router 10 W (12/12); 2 × phone charging 10 W (2/2);
fridge 150 W, duty 0.4 (12/12), surge 3.

- Peak = 60 + 120 + 80 + 20 + 10 + 20 + 150 = **460 W**; carry = **6.09**. Night = 2,600 + 480 = **3.08 kWh**; day = 1,900 + 480 = **2.38 kWh**.
- Battery: 4 × 2.4 = 9.6 kWh × 0.5 × 0.9 = **4.32 kWh**; R_b = **1.40** (pass). Voltage: 24 ÷ 12 = 2, 4 batteries (pass).
- Panels: 1.8 × 3.82 × 0.75 = **5.16 kWh**; E_need = 2.38 + 3.08 ÷ 0.8 = **6.23**; R_pv = **0.83** (tight). Safety lines missing (check).
- Fix: (6.23 ÷ 2.865 − 1.8) × 1000 ÷ 450 = 0.83 → **+1 panel (5 in total)**.

### Every case

| Case | What it tests | Hand calculation | Expected |
|---|---|---|---|
| `a-after-fix` | Case A with FitCarry's own fix applied: 7 panels, 8 batteries (4S2P), SPD, earthing and PV breaker added. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 10.655 kWh; carry 4000/1530 = 2.61; battery 8.64/5.04 = 1.71; panels 3.85 kWp × 3.82 × 0.75 = 11.03; ÷ 10.655 = 1.04 | carry pass, nightBattery pass, panelsWorstMonth pass, voltage pass, safety question, warranty pass → **looks_right** |
| `no-battery` | Case B with the battery line removed: nothing runs the night. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | nightBattery fail, voltage na → **dont_pay_yet** |
| `no-panels` | Case B with the panel line removed. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65 | panelsWorstMonth fail, panelRatio na, mppt na → **dont_pay_yet** |
| `no-inverter` | Case B with the inverter line removed. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry fail, surge na, panelRatio na, voltage check → **dont_pay_yet** |
| `kva-only` | Inverter quoted as 5 kVA only: power read as 5 x 0.8 = 4,000 W. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 4000/1530 = 2.61; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry pass, surge pass, panelRatio pass → **looks_right** |
| `lifepo4-51v-on-48v` | 51.2 V LiFePO4 on a 48 V inverter is one battery in series (same voltage family). | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | voltage pass → **looks_right** |
| `lifepo4-25v-pair-on-48v` | Two 25.6 V LiFePO4 in series on a 48 V inverter: wiring fine, night storage tight. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 4.147/5.04 = 0.82; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | voltage pass, nightBattery tight → **check_before_you_pay** |
| `mixed-battery-sizes` | One 100 Ah and one 200 Ah 51.2 V LiFePO4 in one bank: warning. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 12.442/5.04 = 2.47; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | voltage warn, nightBattery pass → **check_before_you_pay** |
| `mixed-battery-voltages` | 12 V and 24 V batteries mixed on a 48 V inverter. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 10.655 kWh; carry 4000/1530 = 2.61; battery 6.48/5.04 = 1.29; panels 1.1 kWp × 3.82 × 0.75 = 3.151; ÷ 10.655 = 0.3 | voltage fail → **dont_pay_yet** |
| `b-two-panels` | Case B with only 2 panels: the dullest month falls far short. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 1.1 kWp × 3.82 × 0.75 = 3.151; ÷ 9.66 = 0.33 | panelsWorstMonth fail, panelRatio warn → **dont_pay_yet** |
| `b-two-panels-grid-most` | Same as b-two-panels, but grid power is on most of the day: the panel shortfall drops to tight. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 1.1 kWp × 3.82 × 0.75 = 3.151; ÷ 9.66 = 0.33 | panelsWorstMonth tight, panelRatio warn → **check_before_you_pay** |
| `grid-most-case-a` | Case A with grid most of the day: panels become tight, battery and wiring still fail. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 10.655 kWh; carry 4000/1530 = 2.61; battery 2.16/5.04 = 0.43; panels 1.1 kWp × 3.82 × 0.75 = 3.151; ÷ 10.655 = 0.3 | panelsWorstMonth tight, nightBattery fail, voltage fail → **dont_pay_yet** |
| `battery-qty-null` | Battery quantity unreadable: storage and wiring cannot be checked. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | nightBattery check, voltage check → **check_before_you_pay** |
| `panel-qty-null` | Panel quantity unreadable. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65 | panelsWorstMonth check, panelRatio na, mppt na → **check_before_you_pay** |
| `inverter-qty-null` | Inverter quantity unreadable. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry check, surge na → **check_before_you_pay** |
| `carry-tight` | 1,800 W inverter: carries the peak with little margin. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 1800/1530 = 1.18; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry tight, surge pass → **check_before_you_pay** |
| `carry-fail` | 1 kVA inverter (800 W) for the family house. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 800/1530 = 0.52; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry fail, surge fail → **dont_pay_yet** |
| `surge-tight-stated` | 4,000 W inverter with a stated 3,200 W surge rating: pump start is close to the limit. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 4000/1530 = 2.61; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry pass, surge tight → **check_before_you_pay** |
| `surge-fail-stated` | 4,000 W inverter with a stated 2,500 W surge rating: cannot start the pump with the rest running. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 4000/1530 = 2.61; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | carry pass, surge fail → **dont_pay_yet** |
| `battery-lithium-short` | One 51.2 V 100 Ah battery quoted as lithium (depth of discharge 0.8): night storage fails. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 3.686/5.04 = 0.73; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | nightBattery fail, voltage pass → **dont_pay_yet** |
| `battery-kwh-stated` | Batteries quoted by kWh with voltage: 2 x 5 kWh 48 V LiFePO4. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.1/5.04 = 1.61; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | nightBattery pass, voltage pass → **looks_right** |
| `battery-voltage-unknown` | Battery quoted by kWh only, no voltage: wiring cannot be checked. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.1/5.04 = 1.61; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | nightBattery pass, voltage check → **check_before_you_pay** |
| `battery-36v-on-48v` | 36 V batteries cannot make 48 V in series. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 5.184/5.04 = 1.03; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | voltage fail, nightBattery pass → **dont_pay_yet** |
| `mppt-over-limit` | 12 x 550 W on a 5,000 W charge controller (6,600 W > 6,000 W allowed). | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 6.6 kWp × 3.82 × 0.75 = 18.909; ÷ 9.66 = 1.96 | mppt warn, panelsWorstMonth pass → **check_before_you_pay** |
| `mppt-unknown` | Charge controller limit not stated: a question, not a warning. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | mppt question → **looks_right** |
| `safety-no-labour` | Full protection but no labour or commissioning line: questions only. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | safety question → **looks_right** |
| `safety-no-spd` | No surge protection device: check before paying. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | safety check → **check_before_you_pay** |
| `warranty-missing` | No battery warranty stated: a question. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | warranty question → **looks_right** |
| `panel-ratio-low` | 10 kVA inverter with 2 panels for a tiny load: everything carries, but the panel array is unusually small. | peak 50 W, motor start 50 W, night 0.84 kWh, day 0.6 kWh, need 1.484 kWh; carry 8000/50 = 160; battery 4.147/0.84 = 4.94; panels 1.1 kWp × 3.82 × 0.75 = 3.151; ÷ 1.484 = 2.12 | carry pass, surge pass, nightBattery pass, panelsWorstMonth pass, panelRatio warn → **check_before_you_pay** |
| `two-heavy-loads` | Pump and iron: only the larger heavy load counts toward the peak; an installer question asks about running them one at a time. | peak 1780 W, motor start 3280 W, night 5.04 kWh, day 4.855 kWh, need 10.16 kWh; carry 5000/1780 = 2.81; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 10.16 = 1.24 | carry pass, surge pass, panelsWorstMonth pass → **looks_right** |
| `payback-generator` | Case B with fuel from a 3.5 kVA generator, 6 h a day at the NBS petrol price. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | payback info → **looks_right** |
| `price-band-above` | Case B with a 3-source panel price band below the quoted ₦218/W: price warning. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | priceCheck warn → **check_before_you_pay** |
| `price-band-too-few-sources` | Same band with only 2 sources: no band is applied, metrics only. | peak 1530 W, motor start 3030 W, night 5.04 kWh, day 4.355 kWh, need 9.66 kWh; carry 5000/1530 = 3.27; battery 8.294/5.04 = 1.65; panels 4.4 kWp × 3.82 × 0.75 = 12.606; ÷ 9.66 = 1.3 | priceCheck info → **looks_right** |
| `night-hours-10` | Case C with a 10-hour night window. | peak 460 W, motor start 760 W, night 3 kWh, day 2.46 kWh, need 6.21 kWh; carry 2800/460 = 6.09; battery 4.32/3 = 1.44; panels 1.8 kWp × 3.82 × 0.75 = 5.157; ÷ 6.21 = 0.83 | nightBattery pass → **check_before_you_pay** |
