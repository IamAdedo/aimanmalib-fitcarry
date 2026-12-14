FitCarry checks a home solar quote before you pay for it. Snap the quote, say what your house runs, and it tells you if the system will carry your home through the night. The name is Pidgin: "e fit carry" means it can carry the load.

The problem
A solar quote is a list of parts and one big number. The family paying for it can't tell if the battery will last the night, or if the panels can refill it in the rainy season. They find out after paying, when the inverter beeps at midnight and the generator comes back on. Petrol averaged ₦1,532.93 a litre in April 2026 (NBS, https://microdata.nigerianstat.gov.ng/index.php/catalog/157/), so a system that falls short costs you twice.

What it does
1. Give it the quote. Take a photo, upload the PDF, paste the WhatsApp message, or type the lines in. The quote reader fills in each line and shows the words it read, and you confirm them before anything is judged. Or tap one of three made-up sample quotes to see a result straight away.
2. Say what the house runs. Start from a small flat, a family house or a home office and change the counts.
3. Pick your state. Sunlight comes from NASA POWER monthly data (https://power.larc.nasa.gov/) for all 36 state capitals and Abuja.

You get one answer: Looks right, Check before you pay, or Don't pay yet. Under it are up to 11 checks with their numbers, from carry and night battery to panels in the worst month, voltage match, safety parts and payback against your fuel spend. Then FitCarry shows what would make the quote work, what that adds to the price, and the questions to send your installer on WhatsApp. Ask it "What if I add a 1 HP AC?" and it runs the checks again with that change. A share link keeps the result for 30 days, so the whole family looks at the same answer.

Example on the live site (made-up quote)
₦1,800,000 for a 5 kVA 48 V inverter, two 12 V 200 Ah batteries and two 550 W panels, for a family house in Lagos. Answer: Don't pay yet. The batteries give 2.2 kWh usable, about 5.1 of 12 night hours, and two 12 V batteries can't make the 48 V the inverter needs. The panels make 3.2 kWh a day in July against 10.7 kWh needed. To fix it: 8 of the same batteries (6 more, about ₦2,280,000) or 2 lithium 51.2 V 100 Ah batteries, and 7 panels (5 more, about ₦600,000).

I also typed in five quotes people posted in public in Nigeria. Four came back Don't pay yet.

How it's built
The model reads. It never does the sums. A language model turns the photo or text into quote lines, and a fixed rules engine does every sum after that, so the same quote always gets the same answer and "Show the numbers" opens each one. The engine is tested on 37 golden cases. On 8 made-up test quotes (pictures, two PDFs, a handwritten one and a WhatsApp message) the reader got every main field right. Ask FitCarry answers only through three engine tools, and if its reply has a number the engine didn't give, the reply is swapped for the engine's own words. Rules, limits and model settings sit in config files, not in code. The site is in English and Bahasa Melayu, and the verdict, the installer questions and the main buttons are also in Nigerian Pidgin (beta).

Limits
It doesn't replace an installer's site visit. The price check only appears where there are enough dated public prices. The reader has a daily cap to keep costs down. When it's resting you type the lines in and every check still works.

What's next
Read real quotes from the photos people actually get, from installers in Lagos and Abuja. Have native speakers read the Pidgin, Hausa, Yoruba and Igbo text, then give Hausa its own Listen clip.

Solo build by Aiman, from Malaysia, during Zura Hack (7 to 20 Dec 2026).
Credits: Next.js, React, NASA POWER API, NBS petrol price data, Anthropic Claude API (the quote reader and Ask FitCarry), Claude Code (coding help).
