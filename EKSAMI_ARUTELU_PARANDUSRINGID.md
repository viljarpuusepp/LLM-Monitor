# FrontierLens — Parandusringide dokumentatsioon (LTAT.02.008 eksamiarutelu)

**Autor:** Viljar Puusepp (matriklinumber: `961250`)  
**Aine:** TÜ `LTAT.02.008` Andmete visualiseerimine (2026)  
**Rakendus:** [FrontierLens](https://viljarpuusepp.github.io/LLM-Monitor/) · [Plan Advisor](https://viljarpuusepp.github.io/LLM-Monitor/advisor.html) · [GitHub](https://github.com/viljarpuusepp/LLM-Monitor)  
**Kuupäev:** 21. detsember 2026  

---

## 1. Ülevaade ja hindamismetoodika

Rakenduse visuaalset ja kasutatavuskvaliteeti ei hinnatud tunde järgi, vaid neljas iteratiivses, **ankurdamata (*unanchored*)** hindamisringis kahe teineteisest isoleeritud agendiga:

- **Agent A (Design Review Director):** subjektiivne disaini- ja kasutatavusülevaatus **Nielseni 10 heuristiku** skaalal (`0–4` punkti, kokku `/40`), **8-punktiline kognitiivse koormuse kontroll** ning **6 kasutuspersoonat** (4 standardpersoonat: *Alex*, *Sam*, *Riley*, *Casey* + 2 projektipõhist persoonat: igapäevane jälgija ja `LTAT.02.008` õppejõud/retsensent 16:9 projektorivaates).
- **Agent B (Deterministic UI Detector):** automaatne Chromiumi DOM/CSS skanner (`impeccable detect --json`) neljal sihtmärgil: staatiline lähtekood, töölaud EN (`1280×720`), töölaud ET (`1280×720`) ja mobiil EN (`390×844`). Kõik leitud teated kontrolliti `DESIGN.md` vastu (pärisvead vs. teadlikud valepositiivid).
- **Ankurdamata hindamine:** üheski ringis ei pääsenud hindajad ligi varasematele `.impeccable/critique/*.md` raportitele. See välistab kunstliku skooritõusu ja näitab ausalt ka uusi õmblusi, mille suurem ümberkujundus võib tekitada.

---

## 2. Areng läbi 4 parandusringi (`19 → 25 → 27 → 30 / 40`)

### 2.1 Koondtabel

| Ring | Hetktõmmis / Commit | Visuaalne suund | Skoor (`/40`) | Tase | P0 / P1 / P2 / P3 | Kogn. koormus (tõrkeid) | Detektori hoiatused (töölaud / mobiil) |
|---|---|---|---|---|---:|---:|---:|
| **1** | `2026-12-21T09-15-11Z` (enne `1b7c280`) | *Broadsheet* (`#f6f4ef` kreem, `Newsreader`) | **19 / 40** (`47.5%`) | Poor | `6 / 10 / 13 / 8` | `6 / 8` (kõrge) | `38` / `46` |
| **2** | `2026-12-21T11-27-21Z` (Terminal Signage lokaalselt) | **Terminal Signage** (`#f5c400` + `#111214`, `Archivo`) | **25 / 40** (`62.5%`) | Acceptable | `0 / 6 / 8 / 1` | `3 / 8` (mõõdukas) | **`0`** / `11` |
| **3** | `2026-12-21T12-16-51Z` (commit `9e7d061`) | Terminal Signage + `F1`–`F15` parandused | **27 / 40** (`67.5%`) | Acceptable | `2 / 6 / 6 / 3` | `3 / 8` (mõõdukas) | **`0`** / **`0`** |
| **4** | `2026-12-21` v4 (commit `7598f91`) | Terminal Signage + `F1`–`F17` parandused | **30 / 40** (`75.0%`) | **Good** | **`0` / `5` / `6` / `2`** | **`1 / 8` (madal)** | **`0`** / **`0`** |

> **Kokkuvõttev muutus (Ring 1 → Ring 4):** skoor **`+11` punkti (`+58%`)**, P0 blokeerijad **`6 → 0`**, kognitiivse koormuse tõrked **`6 → 1`**, automaatse detektori hoiatused töölauavaates **`38 → 0`** ja mobiilis **`46 → 0`**.

### 2.2 Nielseni 10 heuristiku arengumaatriks (`0–4`)

| # | Heuristik | Ring 1 | Ring 2 | Ring 3 | Ring 4 | Muutus |
|---|---|---:|---:|---:|---:|---:|
| H1 | Visibility of System Status | 2 | 2 | 2 | **3** | `+1` |
| H2 | Match Between System & Real World | 2 | 3 | 3 | **3** | `+1` |
| H3 | User Control and Freedom | 2 | 3 | 3 | **3** | `+1` |
| H4 | Consistency and Standards | 2 | 2 | 2 | **3** | `+1` |
| H5 | Error Prevention | 2 | 3 | 3 | **3** | `+1` |
| H6 | Recognition Rather Than Recall | 2 | 2 | 2 | **3** | `+1` |
| H7 | Flexibility and Efficiency of Use | 1 | 2 | 3 | **3** | `+2` |
| H8 | Aesthetic and Minimalist Design | 3 | 3 | 3 | **3** | `0` |
| H9 | Error Recognition, Diagnosis & Recovery | 1 | 3 | 3 | **3** | `+2` |
| H10 | Help and Documentation | 2 | 2 | 3 | **3** | `+1` |
| **Kokku** | | **19 / 40** | **25 / 40** | **27 / 40** | **30 / 40** | **`+11`** |

---

## 3. Parandusringide lugu ja peamised disainiotsused

### Ring 1 — Diagnoos vanal *Broadsheet* kujundusel (`19 / 40`, Poor)
- **Seis:** soe arhiivipaberi palett (`#f6f4ef`), serif-pealkirjad (`Newsreader`), 4-kasti KPI-riba ja pikk proosaplokk enne esimest graafikut.
- **Kriitilised probleemid (37 leidu, 6 P0):**
  - ~40% eestikeelsest (`EST`) liidesest lekkis inglise keelt (sh `'en-US'` kuupäevad ja tööriistavihjed).
  - Klaviatuuri- ja ekraanilugeja tugi puudus kõigis 4 interaktiivses andmevaates.
  - Joonise 1 juhtribas oli `29` korraga nähtavat sisendit (`6/8` kognitiivse koormuse tõrget).
  - `Full Benchmarked Catalog (273)` kärpis vaikselt `60` real ilma hoiatuse või laiendusnuputa.
  - Detektor leidis `38` töölaua- ja `46` mobiilihoiatust (mikrotekst `9.5–11px`, pikad read `87–102` märki, kontrastivead).
- **Kasutajavaatlus:** tehniliselt parandatud *Broadsheet* (`1b7c280`) nägi visuaalselt ikka välja nagu tüüpiline 2026. aasta *„AI-slop“* (kreemikas beež taust + üldised kaardid), mistõttu võeti ette täielik suunavahetus.

### Ring 2 — Visuaalne pööre: **Terminal Signage** (`25 / 40`, Acceptable)
- **Disainiotsus:** mindi üle Schipholi rahvusvahelise lennujaama suunaviitade süsteemile (`wayfinding-cartography-signage-terminal-yellow-wayfinding`):
  - `#f5c400` kollane `60px` ülariba (`[FL]` monogramm + `01`–`05` väravakoodid), `#111214` matt must juhtriba, `#ffffff` puhas graafikupind, `0px` nurgad, `Archivo` + `Chivo Mono` (`tabular-nums`).
  - Värvipimeduse-kindel geomeetriline topeltkodeering: suletud koobalt-ringid (`#0057b8`) vs. avatud vermilion-teemandid (`#d9381e`).
  - **Graafik-ees `1fr 300px` avavaade:** Pareto hajuvusgraafik ja parempoolne telemeetriapaneel mahuvad kohe esimesse `1280×800` ekraanivaatesse.
- **Tulemus:** **`+6` punkti (`19 → 25`)**, kõik **`6` P0 blokeerijat kadusid**, töölaua detektorihoiatused kukkusid **`38 → 0`** ning `cream-palette` kadus täielikult.
- **Uued avastatud õmblused (15 leidu):**
  - Mobiilsed SVG-d kahanevad ~20%, tekitades `11` `tiny-text` hoiatust (`9.15–10.74px`).
  - Interaktiivsed SVG-d olid mähitud `role="img"` sisse (peidab klikitavad punktid ekraanilugejate eest).
  - 3 WCAG AA kontrastiviga tumedal taustal (sinised sortimisnooled ja fookusraamid `#111214` peal).
  - **Metoodiline avastus (`F5`):** `ParetoChart` lõikas `Top 60` mudelit *enne* Pareto arvutust, jättes odavad tipust välja jäävad mudelid piirilt välja.
  - Parempoolne telemeetriapaneel jäätus filtrite muutmisel ja jättis avatud kaalude liidri `Tencent Hy4` välja.

### Ring 3 — Mobiilne detektoripuhtus ja andmeausus (`27 / 40`, Acceptable, commit `9e7d061`)
- **Peamised parandused (`F1`–`F15`):**
  - **Pareto arvutus enne `Top 60` lõiget:** piir arvutatakse alati kõigil `192` hinnastatud mudelil. See tõi esile tõelise **`Pareto (11)`** piiri (sh `Inkling 2 Mini` hinnaga `$0.043/1M`) ja tagas kooskõla kokkuvõttega.
  - **Ligipääsetavus:** `role="img"` → `role="group"`, roving `tabindex` + nooleklahvid + `aria-live`, korrektne `<tr>` ARIA, WCAG AA kollane fookus mustal ja koobalt valgel.
  - **Telemetry Board:** lisatud `Tencent Hy4` (vermilion-skoor), suunavihjed, `aria-pressed` ja `FILTERED:` staatuseriba.
  - **Mobiilne Pipeline ja SVG-fondid:** `05 Pipeline` muutus mobiilis virnastatud kaartideks, SVG fondid tõsteti `≥12px` peale → mobiili detektorihoiatused **`11 → 0`**.
  - **Üksikasjad:** sticky maatriksi päised (`overflow: auto; max-height: 70vh`), ühtne `$16.00` formaat, `EST` testide sõnastik, viirutus rangelt ainult `count === 0` riikidele (`India`, `Russia`).
- **Ring 3 audit tõi välja sügavamad interaktsioonilüngad (`17` leidu, 2 P0):**
  - ECI pealkiri (`<h1>`) ja 7 sekundaarse filtri mõju parempoolsele paneelile olid sünkroonist väljas.
  - `Weights: Open` vaates võrdles `Open-Weight Efficiency` parimat avatud mudelit iseendaga (`100.0%`).
  - Mobiili `880px` graafik lõikas mõlemad liidrid ära ja `LIVE`/`Sync` topeltnupp ohustas `EST` üherealisust `1280px` peal.

### Ring 4 — Üks tõeallikas, mobiilne Pareto ja *Good* tase (`30 / 40`, Good, commit `7598f91`)
- **Peamised parandused (`F1`–`F17`):**
  - **Üks tõeallikas (`App.tsx`):** kõik 7 analüütilist filtrit (`y`, `weights`, `bloc`, `era`, `price`, `lab`, `density`) tõsteti juurkomponenti, sünkroniseeriti URL-i (ja maatriks/radar `sessionStorage`-isse). Kangelaspealkiri (`<h1>`), graafik, parempoolne paneel ja mõlemad `Reset` nupud reageerivad identselt.
  - **`vs. closed peak` kaitse:** `Weights: Open` vaates võrreldakse avatud mudelit alati kaaludest sõltumatu suletud liidriga.
  - **Üherealine `60px` ülariba nii `EN` kui `ET` vaates:** `Sync` ühendati `LIVE · 482 API ↻` / `OTSE · 482 API ↻` nupuga (`10 → 9` elementi); dialog-popover sulgub `Esc`-i ja välisklikiga ning tagastab fookuse.
  - **Kompaktne mobiilne Pareto (`360×290` `viewBox`):** `≤640px` ekraanil kuvatakse kogu kõver 100% laiuses ilma horisontaalse kerimiseta.
  - **Puute- ja klaviatuurikogemus:** valitud mudeli bänneris on kõik tooltipi andmed (`95% CI`, `Sis./välj.`, kontekst, EKI, allikas) + `Show in chart`; sõnastik tõsteti maatriksi juhtribale ja kuvatakse valitud rea toorskoorid ilma hoverita.
  - **Visuaalne ja keeleline viimistlus:** 2D punktivältiv sildipaigutus, `Archivo` raskus `400`, domineeritud täpid `#828b96` (`≥3.4:1`), `EST` riigisünonüümid Radaris, range `openRouterId`/täpse nime sobitus.
- **Tulemus:** **`30 / 40` (`Good`, `75.0%`)**, **kõik 10 heuristikut `3/4`**, **kognitiivne koormus `1/8` (`Madal`)**, **`0` P0 viga** ja **`0` detektoriviga**.

---

## 4. Kriitiline refleksioon: miks `30/40` ja kuidas jõuda `36–40/40` peale?

### 4.1 Miks automaatse detektori `0` viga ≠ `40/40`?
Automaatne skanner kontrollib mehaanilist hügieeni (tüpograafia miinimummõõt, värvikontrast, rea pikkus, pesastatud kaardid, CSS-mustrid). Nende puhastamine (`38 → 0` töölauavaates, `46 → 0` mobiilis) eemaldab nähtavad tehnilised vead, kuid **ekspert-kasutatavuse `4/4` skoor nõuab ka iga serva- ja mobiilijuhtumi veatust.**

### 4.2 Teadlikud valepositiivide triaaži näited (`DESIGN.md`)
Detektor raporteeris igal live-skannil **5 soovitust (`advisory`)**, mis jäeti teadlikult muutmata, sest need kannavad täpset visuaalset tähendust:
1. **`numbered-section-labels` (4×):** väravakoodid `[02]`–`[05]` pealkirjade kõrval on lennujaama suunaviida (*Terminal Signage*) süsteemi tuum, seotud 1:1 ülariba navigatsiooniga.
2. **`repeating-stripes-gradient` (1×):** `-45deg` diagonaalviirutus esineb ainult kolmes kohas (`.legend-hatch`, `.heat-box.missing`, `.absent-row.zero-presence`), et kodeerida **puuduvaid andmeid (`— ≠ 0%`)** — mitte dekoratiivse pinnamustrina.

### 4.3 Järelejäänud 5 P1 lihvimiskohta (`30 → 35+/40`)
Kui teha veel üks lühike lihvimisring, annavad suurima võidu need 5 leidu:
1. **`F1`:** mobiilis (`360×290`) kattuvad `GPT-6.3 Astra` ja `Tencent Hy4` sildid punktidega; töölaual puudutab `Tencent Hy4` alamtekst horisontaaljoont.
2. **`F2`:** `onBlur`-il jääb sinine SVG fookusrõngas ekraanile rippuma (vajab `lastTabPointId` ja `isFocusActive` eraldamist).
3. **`F3`:** mobiilsete SVG-täppide puuteala on `9–13px` (vajab läbipaistvat `r={16}` puuteringi).
4. **`F4`:** `NewModelsRadar.tsx` riigialiase `.includes()` sobitab `"us"` → `prantsusmaa` ja `"in"` → `hiina` (vajab 2-tähelistel koodidel ranget võrdsust).
5. **`F5`:** mobiilipäis on 3 rida kõrge ja `CVI (ET)` asub API sünk-menüü sees (peaks olema jaluses/navis).

---

## 5. Eksamikaitsmise Q&A spikker

1. **Miks vahetasite kujunduse poole projekti pealt *Terminal Signage*'i vastu?**
   - *Vastus:* Esimene *Broadsheet* kujundus (`19/40`) oli küll loetav, aga nägi välja nagu geneeriline beež mall ja jättis graafiku esimeselt ekraanilt välja. Schipholi lennujaama suunaviidad (*Terminal Signage*) tõid kohe `1280×800` avavaatesse elava Pareto kõvera, tugeva kontrastiga `Chivo Mono` telemeetria ja vähendasid detektorihoiatused `38 → 0` ning kognitiivse koormuse `6/8 → 1/8`.
2. **Miks muutus Pareto-optimaalsete mudelite arv `7 → 11`? Kas varem oli viga?**
   - *Vastus:* Jah, 2. ringi audit püüdis kinni tõelise järjestusvea: vaikimisi `Top 60` visuaalne filter jooksis *enne* Pareto arvutust, lõigates välja üliodavad mudelid väljaspool tipp-60 ECI-d (nt `Inkling 2 Mini`, `$0.043/1M`). Pärast järjekorra parandamist arvutatakse piir alati kõigil `192` hinnastatud mudelil.
3. **Kuidas tagate, et hindamata testiskoor ei näi graafikus või maatriksis `0%`-na?**
   - *Vastus:* Andmetorus on puuduvad skoorid rangelt `null` (mitte `0`). Maatriksis kuvatakse need `-45deg` diagonaalviirutusega ja kriipsuga (`—`), sortimisel lükatakse mõlemas suunas tabeli lõppu ning riigid, millel on `0` ECI mudelit (Venemaa, India), eristatakse viirutatud ribaga.
4. **Miks saite automaatses detektoris `0` viga, kuid disainiskoor on `30/40`?**
   - *Vastus:* Detektor kontrollib koodi ja arvutatud stiilide reegleid (fondid, kontrast, overflow), mis on nüüd puhtad. Kasutatavuse skoor (`30/40`, *Good*) hindab ka keerulisemaid interaktsioone — nt mobiilsete täppide puuteala, fookusrõnga kadumist `onBlur`-il ja otsingualiaste servaolukordi — mida mehaaniline skanner üksi ei püüa.
5. **Kuidas lahendasite eesti ja inglise keele (`EST | ENG`) ning projektorivaate?**
   - *Vastus:* Mõlemad keeled hoiavad `60px` ülariba ühel real `1280px` laiuses, kokkuvõtted mahuvad `100–250` sõna nõudesse (`EN: 132`, `ET: 106` sõna), kõik 9 testikirjeldust ja valemid on tõlgitud ning SVG-de miinimumfondid on projektorilt loetavad (`≥12px`).
6. **Millised on teadaolevad piirangud ja järgmised sammud?**
   - *Vastus:* Kõige olulisemad on 5 dokumenteeritud P1 lihvimiskohta (`F1`–`F5`: mobiilsed sildid, `onBlur` fookusrõngas, `r=16` puutering, `"us"` alias, 2-realine mobiilipäis). Lisaks on `seletuskiri.html` võimalik sünkroonida uue Terminal Signage CVI-ga ja lisada 2 mudeli kõrvuti kinnitamine (*pin to compare*).
