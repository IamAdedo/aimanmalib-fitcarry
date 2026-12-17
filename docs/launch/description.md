FitCarry checks a home solar quote before you pay for it. Snap the quote, say what your house runs, and it tells you if the system will carry your home through the night. The name is Pidgin: "e fit carry" means it can carry the load.

I typed in five home solar quotes posted in public in Nigeria (four on Nairaland, one on an installer's website), with the site's defaults where a post left out the city or hours. Four came back Don't pay yet, mostly a battery that can't cover the night or panels that can't refill it in July. The fifth was Check before you pay.

The problem
A solar quote is a list of parts and one big number. The family paying for it can't tell if the battery will last the night, or if the panels can refill it in the rainy season. They find out after paying, when the inverter beeps at midnight and the generator comes back on. Petrol averaged ₦1,532.93 a litre in April 2026 (NBS, https://microdata.nigerianstat.gov.ng/index.php/catalog/157/), so a system that falls short costs you twice.

What it does
1. Give it the quote. Take a photo, upload the PDF, paste the WhatsApp message, or type the lines in. The reader fills in each line and shows the words it read, and you confirm them before anything is judged.
2. Say what the house runs. Start from a small flat, a family house or a home office.
3. Pick your state. Sunlight comes from NASA POWER monthly data (https://power.larc.nasa.gov/) for the 36 state capitals and Abuja.

You get one answer: Looks right, Check before you pay, or Don't pay yet. Under it are up to 11 checks with their numbers, from night battery to panels in the worst month, voltage match and payback against your fuel spend. Then it shows what would make the quote work, what that adds to the price, and the questions to send your installer on WhatsApp. Ask it "What if I add a 1 HP AC?" and it runs the checks again with that change. A share link keeps the result for 30 days, so the whole family looks at the same answer. Got two or three quotes for one house? Compare puts them side by side, checked against the same home.

Example (made-up quote on the live site)
₦1,800,000 for a 5 kVA 48 V inverter, two 12 V 200 Ah batteries and two 550 W panels, for a family house in Lagos. Answer: Don't pay yet. The batteries give 2.2 kWh usable, about 5.1 of 12 night hours. Two 12 V batteries can't make the 48 V the inverter needs. The panels make 3.2 kWh a day in July against 10.7 kWh needed. The fix: 8 of the same batteries (6 more, about ₦2,280,000) or 2 lithium 51.2 V 100 Ah batteries, and 7 panels (5 more, about ₦600,000).

How I built it
The model reads. It never does the sums. A language model turns the photo or text into quote lines, and a fixed rules engine does every sum after that, so the same quote always gets the same answer and "Show the numbers" opens each one. The engine is tested on 37 golden cases. On 8 made-up test quotes (pictures, two PDFs, a handwritten one and a WhatsApp message) the reader got every main field right. Ask FitCarry answers only through three engine tools, and a reply with a number the engine didn't give is replaced by the engine's own words.

Languages
English and Bahasa Melayu cover the whole site. Pidgin covers the whole result, and Ask answers in Pidgin. Hausa, Yoruba and Igbo cover the verdict, the installer questions and the main buttons. All four are beta: no native speaker has read them yet.

Limits
It doesn't replace an installer's site visit. If the reader hits its daily cap, you type the lines in and every check still works.

What's next
Read real quote photos from installers in Lagos and Abuja. Then have native speakers read the Pidgin, Hausa, Yoruba and Igbo text and Listen clips.

Solo build by Aiman, from Malaysia, during Zura Hack (7 to 20 Dec 2026).
Credits
Next.js, React, NASA POWER API, NBS petrol price data, Anthropic Claude API (the quote reader and Ask FitCarry), YarnGPT2 and uroman (Hausa voice), Claude Code (coding help).
