# Route saimes kopīgie standarti

Šeit ir jau apstiprinātie un kodā esošie standarti. Jauns modulis (arī RouteDemo, RouteTools, RouteGo, RouteLab un RouteAction) lieto šīs pašas sistēmas un neveido savas. Ikonas un krāsas: [BRANDING.md](BRANDING.md). Datu un drošības principi: [ARCHITECTURE.md](ARCHITECTURE.md).

## 1. Galvene, kājene, navigācija

| Elements | Standarts | Kods |
|---|---|---|
| Galvene | Moduļa zīme, nosaukums, «Darbina RouteMaster» (RouteMaster: «Route pārvaldības centrs»), mākonis, paziņojumi, izskats, valoda | `routeFamily.brand()` |
| Atpakaļ | Viena bulta pirms zīmes, ved uz RouteMaster ar to pašu aktivitāti un grupu | `apps/tools/workspace.js` |
| Rīku izvēle | Viens saraksts visiem; nepabeigtie ir neaktīvi ar «Izstrādē» | `routeFamily.tools` |
| Sānu izvēlne | Viena visiem vadītāja rīkiem, sakļaujama; telefonā cilnes aizpilda joslu | `toolNavigation` |
| Kājene | Izstrādātājs, rīks, datu vieta, versija, privātums; datorā un planšetē viena rinda | `routeFamily.footer()` |
| Dalībnieka lapas | Sava uzdevuma skats bez vadītāja izvēlnes, meklētāja un paziņojumiem | RouteWrite |

- Vadītāja lapās galvene un kājene paliek vietā, ritinās tikai darba sadaļa.
- Pēc darbības parāda nākamo soli un rezultātu tur, kur darbība veikta (`goFocus`).
- Konteksta poga pasaka, kurp ved, piemēram, «Uz uzdevumu sākšanu».

## 2. Dators, planšete, telefons

- Strādā no 360 px platuma. Datora izkārtojums sākas pie 901 px. Pārbaudītie platumi ir testā `tests/layout-zoom.cjs`, arī pārlūka tālummaiņa 67–200 %.
- Nav horizontālas ritināšanas lapai; plata tabula ritinās savā rāmī.
- RouteWrite ar karti: datorā karte un kartīte blakus ar velkamu robežu, telefonā divas pogas apakšā. Pārslēdzoties nekas nepazūd.
- Prezentācijai jāietilpst vienā ekrānā; elementu izmēru rēķina no ekrāna augstuma.
- Darbībām ir pieejams nosaukums un tastatūras ceļš. Fokusa rāmi rāda tastatūrai, ne pelei. `prefers-reduced-motion` izslēdz kustību.

## 3. Izskats un valoda

- Stili: pēc ierīces, gaišs, grafīts, neitrāli tumšs, OLED melns, pielāgots fons. Glabā `route-suite:v1:appearance` un `appearance-bg`, kopīgi visiem rīkiem.
- Krāsas ņem no tēmas mainīgajiem (`--accent`, `--muted`, `--surface` u. c.), nevis raksta tieši. Neaizpildīts lauks ir pelēks, kļūda sarkana, pielaide dzeltena, precīzs zaļš.
- Karte paliek kartes krāsās arī tumšajā stilā.
- Viss teksts ir latviski un angliski. Dalībnieku uzrunā ar «Jūs». Vadītāja tekstos nav tehnisku terminu.

## 4. Paziņojumi un apstiprinājumi

| Gadījums | Standarts |
|---|---|
| Notikums ārpus lapas | `routeNotices.add()`: saraksts zvaniņā; pēc izvēles arī sistēmas paziņojums un e-pasts |
| Pāreja no paziņojuma | `routeNotices.go()` atver un izceļ tieši to objektu; ja tā vairs nav, to pasaka |
| Kļūda vai stāvoklis lapā | Pasaka, kas noticis un ko darīt. Atbilst pašreizējam stāvoklim: kad problēma atrisināta, pazūd |
| Parasts apstiprinājums | `routeConfirm()`, centrēts logs |
| Neatgriezeniska dzēšana | Slīdnis un kods (`dangerSlide()`); logs vispirms parāda, kas pazudīs |
| Īslaicīga norāde uz kartes | 7 sekundes augšā pa vidu, neaizsedz ievadi |

Paziņojumā, e-pastā un žurnālā nav dalībnieku atbilžu, atslēgu un pilnu kodu.

### Palīdzība

Viens [lietotāja ceļvedis](USER-GUIDE.md) visiem vadītāja rīkiem (`apps/guide`). Jauns modulis savu instrukcijas lapu neveido, bet pievieno scenāriju ar soļiem uz īstajām pogām. Ja maina pogas uzrakstu vai `id`, palaiž `tests/guide.cjs`. Dalībniekam ir tikai pamācība pirms darba RouteWrite.

## 5. Google pieteikšanās un sinhronizācija

- Viena pieteikšanās vieta: RouteMaster (`#account`). Citi rīki uz to pāradresē ar `?return=`. Dalībniekam pieteikšanās nav nekad.
- Izvēle ir Google vai tikai šis pārlūks; lietotne pilnībā strādā abos veidos.
- Sinhronizācijas stāvokli rāda mākonis galvenē un kājene (`routeDrive`). Otru sinhronizāciju neveido.
- Jaunam datu veidam vajag pārbaudi, apvienošanas noteikumu un testu ([AGENTS.md](../AGENTS.md), Google Drive).

## 6. Versijas

- Viens numurs visai saimei `MAJOR.MINOR.PATCH`: lielas pārmaiņas, savietojama funkcija, labojums. Vienīgais avots ir `release` failā `scripts/build-test-site.mjs`.
- Versiju rāda kājene; tā ir arī failu adresēs, lai atvērtās lapas piedāvātu atjauninājumu.
- Datu shēmu, QR formātu vai glabātuves atslēgu nemaina tikai versijas dēļ.
- Karšu dzinējam un serverim ir savas versijas (`engine.lock.json`, `VERSION` failā `Code.gs`).
- Testa vide versijas beigās pievieno izmaiņu skaitu, piemēram, `5.17.418`.

## 7. Testa vide un produkcija

| | Testa vide | Produkcija |
|---|---|---|
| Mērķis | Pārbaude pirms publicēšanas | Lietotāji |
| Atjaunojas | Pēc katras izmaiņas integrācijas zarā | Tikai ar apzinātu izlaidumu |
| Piekļuve | Ar frāzi | Publiska |
| Serveris | Atsevišķs Apps Script vai iebūvētais | Publiskais Apps Script |
| Pārlūka dati | Sava adrese, tātad savi dati | Sava adrese, tātad savi dati |

Testa būve atsakās no publiskā servera adreses. Testa vide: [TEST-ENV.md](TEST-ENV.md). Publicēšana un atgriešanās: [RELEASE.md](RELEASE.md).
