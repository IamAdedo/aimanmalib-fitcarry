<p align="center"><img src="brand/mark.svg" width="96" height="96" alt="FitCarry"></p>

<h1 align="center">FitCarry</h1>

<p align="center"><img src="https://img.shields.io/badge/Zura%20Hack-Beta%20Edition-F6B51E" alt="Zura Hack: Beta Edition"> <img src="https://img.shields.io/badge/trek-AI%20and%20agents-0E1A2B" alt="Trek: AI and agents"> <img src="https://img.shields.io/badge/lesen-hak%20cipta%20terpelihara-0E1A2B" alt="Lesen: hak cipta terpelihara"> <a href="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml"><img src="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml/badge.svg?branch=main" alt="CI: lint, jenis dan ujian unit"></a></p>

<p align="center"><b>Semak sebut harga solar rumah sebelum anda bayar.</b> · <i>Check a home solar quote against your house before you pay.</i><br>
<a href="https://fitcarry.sasateguh.com/lang/ms">Laman hidup</a> · <a href="https://fitcarry.sasateguh.com/check?sample=a">Demo: sebut harga rekaan</a> · <a href="README.md">English</a><br>
<a href="https://youtu.be/Etp1BokuvnE">▶︎ Video demo (1 min 43 s)</a> · <a href="https://x.com/aimanmalib_/status/2133898638137106882">Pos X</a><br>
Dibina di Malaysia oleh <a href="https://aimanmalib.com">Aiman Malib</a> · <a href="https://sasateguh.com">Sasa Teguh</a></p>

FitCarry menjalankan 11 semakan ke atas sebut harga, memakai cahaya matahari bulanan untuk 37 bandar Nigeria, dan memberi satu daripada tiga jawapan.

<p align="center"><img src="docs/media/result-desktop.png" width="640" alt="Keputusan FitCarry bagi sebut harga rekaan di Lagos dalam pelayar desktop: Don't pay yet, bateri malam kira-kira 5.1 daripada 12 jam"> <img src="docs/media/result-phone.png" width="200" alt="Keputusan yang sama pada iPhone 13"></p>

Dibina untuk **Zura Hack: Beta Edition**, trek AI and agents. Dibina seorang diri oleh Aiman semasa Zura Hack (7 hingga 20 Dis 2026). Repo dicipta pada 9 Dis. Kedua-dua gambar ialah laman hidup, dibuka pada sampel rekaan A (paparan bahasa Inggeris).

## Juri dalam 2 minit

1. Buka [fitcarry.sasateguh.com](https://fitcarry.sasateguh.com/lang/ms) di telefon atau komputer riba. Tiada akaun, tiada kunci.
2. Ketik «Semak sebut harga», kemudian «Tiada sebut harga di tangan? Cuba yang kami sediakan». Pembaca sebut harga membaca foto sebut harga rekaan bernilai ₦1,800,000 dan mengisi 4 baris, setiap satu bersama perkataan yang dibacanya. Jika ia tidak pasti tentang satu baris, baris itu ditanda «Semak ini» dan menunggu «Baris ini betul». Bila pembaca berehat, baris itu datang daripada bacaan tersimpannya bagi sebut harga yang sama dan halaman menyatakannya.
3. Ketik «Teruskan ke rumah anda», pilih «Rumah keluarga» dan Lagos, kemudian «Semak sebut harga ini». Jawapannya **Jangan bayar dulu**. Dua bateri 12 V menyimpan 2.2 kWh, kira-kira 5.1 daripada 12 jam malam, dan tidak boleh membentuk 48 V yang inverter perlukan. Pada Julai, bulan paling suram, panel menghasilkan 3.2 kWh sehari berbanding 10.7 kWh yang diperlukan.
4. Ketik «Cara kami menyemak» atau «Tunjuk angka» di bawah mana-mana semakan untuk melihat formula, input dan sumber setiap angka. Di bawah semakan ada pembaikan: 8 bateri yang sama atau 2 bateri litium 51.2 V 100 Ah, dan 7 panel, berserta tambahan harga setiap satu, kemudian soalan untuk dihantar kepada pemasang melalui WhatsApp.
5. Di bawah «Tanya FitCarry», ketik «Bagaimana jika saya tambah AC 1 HP?». Ia menjalankan semakan sekali lagi dengan perubahan itu dan menjawab daripada angka tersebut.
6. Ketik «Buat pautan kongsi» untuk pautan yang menyimpan keputusan selama 30 hari.
7. Kembali ke halaman utama, ketik «Bandingkan dua sebut harga rekaan untuk satu rumah». Sebut harga ₦1,800,000 nampak ₦2,640,000 lebih murah daripada yang ₦4,440,000, tetapi selepas bateri dan panelnya sendiri dicukupkan untuk rumah ini, jumlahnya kira-kira ₦4,680,000.

## Tangkapan skrin

Empat langkah pada iPhone 13, diambil dari laman hidup dengan menekan setiap langkah seperti juri ([`scripts/readme-flow-shots.ts`](scripts/readme-flow-shots.ts)). Dari kiri: halaman utama; baris yang diisi pembaca sebut harga, dengan perkataan yang dibacanya pada sebut harga; jawapan untuk sampel rekaan A; Ask FitCarry tentang menambah penghawa dingin 1 HP.

<p align="center"><img src="docs/media/flow-home.png" width="180" alt="Halaman utama FitCarry pada iPhone 13"> <img src="docs/media/flow-confirm.png" width="180" alt="Baris inverter yang diisi pembaca sebut harga dari sebut harga rekaan, dengan perkataan yang dibacanya"> <img src="docs/media/flow-result.png" width="180" alt="Keputusan sampel rekaan A di Lagos: Don't pay yet, bateri malam menampung kira-kira 5.1 daripada 12 jam"> <img src="docs/media/flow-ask.png" width="180" alt="Ask FitCarry menjawab soalan menambah penghawa dingin 1 HP dari semakan yang dijalankan semula"></p>

## Masalahnya

Sebut harga solar di Nigeria ialah senarai komponen dan satu angka besar. Keluarga yang membayar tidak dapat tahu sama ada bateri tahan sepanjang malam atau sama ada panel mampu mengecasnya semula pada musim hujan. Mereka tahu selepas membayar, bila inverter berbunyi tengah malam dan genset dihidupkan semula. Dalam tinjauan 2023 terhadap 109 isi rumah yang memakai solar di Maiduguri, yang dicari melalui rujukan pemasang pada Jun–Julai 2022, 53.7% mengadu bahawa kapasiti yang sudah dipasang tidak cekap dan kira-kira 85% pernah menghadapi masalah dengan sistem mereka ([Maina dan Inuwa, 2023](https://doi.org/10.56160/jaeess2023/vol9iss1/003)); angka ini mewakili rumah-rumah tersebut, bukan seluruh Nigeria. Purata harga petrol ₦1,532.93 seliter pada April 2026 ([NBS](https://microdata.nigerianstat.gov.ng/index.php/catalog/157/)), jadi sistem yang tidak cukup membuat keluarga membayar dua kali: sekali untuk solar dan sekali lagi untuk minyak.

## Cara ia berfungsi

Anda berikan sebut harga (foto, PDF, teks yang ditampal, atau ditaip baris demi baris), nyatakan apa yang rumah itu jalankan (mula dari flat kecil, rumah keluarga atau pejabat rumah dan ubah bilangannya) dan pilih negeri anda. Enjin peraturan tetap dalam TypeScript kemudian menyemak:

- **Daya tanggung dan lonjakan mula**: bolehkah inverter menjalankan jam paling sibuk dan menghidupkan pam atau peti beku?
- **Bateri malam**: berapa jam malam yang ditanggung tenaga bateri boleh guna, ikut jenis bateri.
- **Panel pada bulan paling suram**: hasil panel pada bulan terburuk tahun itu bagi bandar anda, berbanding keperluan rumah.
- **Padanan voltan**: sama ada bateri boleh disambung pada voltan yang inverter perlukan.
- **Komponen keselamatan, waranti, pengawal cas dan tempoh pulangan** berbanding belanja minyak anda sekarang.

Status paling teruk menentukan jawapan: *Nampak betul*, *Semak sebelum bayar* atau *Jangan bayar dulu*. Sebut harga yang sama sentiasa mendapat jawapan yang sama, di pelayar dan di pelayan. Setiap ambang ada dalam [`config/rules.json`](config/rules.json), dan [`docs/ENGINE.md`](docs/ENGINE.md) menunjukkan setiap formula dengan contoh kiraan.

Ada dua atau tiga sebut harga? Tambah di bawah keputusan pertama dan FitCarry membandingkannya untuk rumah yang sama: satu baris bagi setiap sebut harga pada setiap semakan, dan berapa kos setiap satu selepas dicukupkan pada harganya sendiri. Jawapan semakan yang menentukan mana paling sesuai, bukan harga semata-mata ([ADR 0043](docs/decisions/0043-compare-quotes.md)).

## Dicuba pada sebut harga sebenar

Tiga sampel itu rekaan, jadi kami juga menaip lima sebut harga solar rumah yang dikongsi secara terbuka di Nigeria. Setiap satu dimasukkan baris demi baris seperti dalam hantaran asal; apa yang tidak disebut (bandar, jam penggunaan, grid) diisi dengan nilai lalai laman dan disenaraikan dalam [`docs/eval/real-quotes-2026-12-13.md`](docs/eval/real-quotes-2026-12-13.md) (bahasa Inggeris). Hanya pautan disimpan, tanpa nama, nombor atau gambar dari hantaran itu. [`tests/real-quotes.test.ts`](tests/real-quotes.test.ts) menjalankan semula enjin pada kelima-limanya.

| Sumber | Sistem | Jawapan | Sebab utama | Pembaca sebut harga | Apa yang pembaca terlepas |
| --- | --- | --- | --- | --- | --- |
| [Nairaland, pemasang, 2024](https://www.nairaland.com/8059336/lets-talk-solar-power-system) | 5 kVA, 4 bateri tiub, 9 × 400 W, ₦3,120,000 | Jangan bayar dulu | Bateri menampung kira-kira 6.8 daripada 12 jam malam | 4 baris, 4 daripada 4 harga betul | Tiada; 1 daripada 4 baris ditanda kurang pasti (aksesori dan upah dalam satu baris) |
| [Nairaland, pembeli, 2024](https://www.nairaland.com/8003736/guys-using-solar-energy-instead/20) | 7.5 kVA, 2 bateri tiub, 8 × 250 W, ₦3,000,000 | Jangan bayar dulu | Panel 2 kWp untuk penyongsang 7.5 kVA | 7 baris, tiada harga setiap baris dalam hantaran | Tiada; voltan bateri dibiar kosong kerana hantaran tidak memberinya; 4 daripada 7 baris ditanda kurang pasti |
| [Nairaland, pembeli, 2025](https://www.nairaland.com/390522/solar-energy-complement-fta/2102) | 5 kVA, litium 7.5 kWh, 5 × 550 W, ₦2,431,000 | Semak sebelum bayar | Voltan bateri tidak dinyatakan; tiada pembumian atau upah | 13 baris, 13 daripada 13 harga betul | Tiada; 8 daripada 13 baris ditanda kurang pasti |
| [Nairaland, pemasang, 2023](https://www.nairaland.com/7729763/installation-5kva-24v-hybrid-inverter) | 5 kVA 24 V, 4 bateri tiub, 4 × 600 W, ₦1,850,000 | Jangan bayar dulu | Panel Julai menjana 6.9 kWh sehari berbanding 10.3 kWh yang diperlukan | 3 baris, tiada harga setiap baris dalam hantaran | Tiada; voltan bateri dibiar kosong kerana hantaran tidak memberinya; 3 daripada 3 baris ditanda kurang pasti |
| [Laman pemasang, 2025](https://www.thrillhouse.com.ng/thrill-active-mini-5kw-solar-inverter-package/) | 5 kW 48 V, 1 bateri litium, 6 × 605 W, ₦3,181,750 | Jangan bayar dulu | Panel Julai menjana 10.4 kWh sehari berbanding 15.6 kWh yang diperlukan | 18 baris, 18 daripada 18 harga betul | Tiada; 2 daripada 18 baris ditanda kurang pasti |

Dalam kelima-limanya, panel menjana kurang pada satu hari Julai daripada yang rumah gunakan. Pembaca sebut harga di laman hidup kemudian membaca kelima-lima hantaran, ditampal sebagai teks: ia menemui setiap harga dan setiap jumlah yang diberi hantaran, dan baris bacaannya memberi lima jawapan yang sama. Lajur terakhir membandingkan bacaannya dengan sebut harga yang ditaip: baris kurang pasti ialah baris yang ia minta pembeli sahkan, dan bila hantaran tidak memberi voltan bateri, ia membiarkan kotak itu kosong dan tidak meneka 12 V seperti yang kami buat. Apa yang dibaca dan apa yang ia tidak pasti ada dalam [`docs/eval/reader-real-quotes-2026-12-14.md`](docs/eval/reader-real-quotes-2026-12-14.md) (bahasa Inggeris).

Pemasang yang sama menjual pakej yang lebih besar di halaman lain: inverter yang sama dengan bateri 10.24 kWh dan 9 × 605 W panel, ₦5,284,550 seperti yang dinyatakan (subjumlah halaman itu sendiri berjumlah ₦5,284,250). Disemak untuk rumah yang sama, jawapannya Semak sebelum bayar: bateri cukup untuk malam dan panel bulan Julai cukup-cukup untuk siang (15.60 kWh sehari berbanding 15.55 kWh yang diperlukan), tetapi halaman itu tidak menyatakan input solar maksimum pengawal cas dan tidak menyenaraikan baris pembumian, jadi dua perkara itu kekal sebagai soalan. [Bandingkan kedua-duanya sebelah-menyebelah](https://fitcarry.sasateguh.com/check?compare=thrillhouse-5kw). Pasangan ini disimpan berasingan daripada lima sebut harga di atas.

## Had yang jujur

- FitCarry tidak menggantikan lawatan tapak pemasang. Ia menyemak sebut harga yang anda ada; ia tidak mereka bentuk sistem.
- Pembaca sebut harga (foto, PDF atau teks yang ditampal) ada had harian. Apabila ia berehat, anda menaip barisnya dan setiap semakan tetap berjalan. Ia membaca sebut harga; enjin peraturan yang memutuskan jawapannya, dan anda mengesahkan setiap baris yang dibacanya sebelum apa-apa dinilai.
- Semakan harga muncul hanya bila ada cukup harga awam bertarikh untuk dibandingkan. Tanpanya ia disembunyikan, bukan diteka.
- Cahaya matahari ialah purata bulanan jangka panjang pada grid satu darjah, jadi bumbung teduh atau tahun buruk boleh jadi lebih teruk.
- Watt perkakas ialah angka biasa dari carta yang diterbitkan. Peti sejuk atau pam anda mungkin menarik lebih.
- Laman ini dalam bahasa Inggeris dan Bahasa Melayu. Pidgin (beta) meliputi seluruh keputusan, dan Ask menjawab dalam Pidgin. Hausa, Yoruba dan Igbo (beta) hanya meliputi keputusan, soalan untuk pemasang dan butang utama; selebihnya kekal dalam bahasa Inggeris. Belum ada penutur asli yang membacanya. Klip Listen dalam bahasa Inggeris, Pidgin dan Hausa: klip Hausa hanya membaca keputusan dan soalan pertama untuk pemasang, dan pengecam pertuturan mendengar keputusan itu di dalamnya. Belum ada penutur asli yang menyemaknya. Klip Yoruba dan Igbo gagal semakan itu, jadi halaman bahasa itu memainkan klip bahasa Inggeris.

## Apa seterusnya

- Membaca foto sebut harga sebenar daripada pemasang di Lagos dan Abuja.
- Kemudian meminta penutur asli membaca teks dan klip Listen Pidgin, Hausa, Yoruba dan Igbo.

## Data dan sumber

Setiap angka yang enjin pakai ada dalam fail data bersama halaman asalnya dan tarikh ia dibaca ([`docs/DATA.md`](docs/DATA.md)).

- **Cahaya matahari:** sinaran bulanan NASA POWER (langit semua keadaan) untuk 36 ibu negeri dan Abuja, satu fail setiap bandar dalam [`data/irradiance/`](data/irradiance/). Data diperoleh dari projek Prediction Of Worldwide Energy Resources (POWER) NASA Langley Research Center, dibiayai NASA Earth Science Division, Climatology API v2.10.2, dibaca pada 2026-12-12. Aplikasi tidak memanggil NASA semasa berjalan.
- **Bandar:** koordinat dari Wikidata.
- **Harga petrol:** National Bureau of Statistics, Premium Motor Spirit Price Watch.
- **Tinjauan isi rumah:** Maina dan Inuwa (2023), 109 rumah bersolar di Maiduguri, angka dari abstraknya sahaja, dalam [`data/household-study.json`](data/household-study.json).
- **Perkakas dan genset:** watt berjalan dan watt mula dari carta pengeluar, dan liter sejam dari halaman spesifikasi genset.

## Ujian

- **Kes emas:** 37 sebut harga dalam [`tests/golden/`](tests/golden/), setiap satu dengan angka jangkaan yang dikira tangan atau dengan kalkulator berasingan, bukan dengan menjalankan enjin. [`tests/golden.test.ts`](tests/golden.test.ts) membandingkan enjin dengan setiap satu.
- **Ujian unit** (Vitest) meliputi enjin, fail config, sampel, teks bahasa Inggeris, Melayu, Pidgin, Hausa, Yoruba dan Igbo, dan teks penyertaan.
- **CI awam:** <a href="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml"><img src="https://github.com/aimanmalib/fitcarry/actions/workflows/ci.yml/badge.svg" alt="CI"></a> GitHub Actions menjalankan lint, semakan jenis dan setiap ujian unit pada setiap push dan pull request ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)), tanpa sebarang kunci atau token. Perubahan disenaraikan dalam [`CHANGELOG.md`](CHANGELOG.md).
- **Ujian pelayar** (Playwright) menjalankan setiap aliran pada WebKit sebagai iPhone 13 dan Chromium pada 1440 px, termasuk setiap sampel dari halaman utama dan dari langkah 1, dan memastikan tiada halaman menatal ke sisi.

## Jalankan di komputer sendiri

Perlu Node 22.

```bash
npm ci
npm run dev                       # http://localhost:3000
npm test                          # ujian unit
npx playwright install webkit chromium
npm run build && npm run test:e2e # ujian pelayar atas binaan produksi
```

Keputusan reka bentuk dan cara mengundur setiap satu ada dalam [`docs/decisions/`](docs/decisions/). Cara melaporkan jawapan yang salah atau menghantar perubahan ada dalam [`CONTRIBUTING.md`](CONTRIBUTING.md); masalah keselamatan melalui [`SECURITY.md`](SECURITY.md).

## Kredit

Kredit: Next.js, React, NASA POWER API, data harga petrol NBS, Anthropic Claude API (pembaca sebut harga dan Ask FitCarry), YarnGPT2 dan uroman (suara Listen Hausa), Claude Code (bantuan pengekodan).

## Lesen

Hak cipta terpelihara. Lihat [LICENSE](LICENSE).
