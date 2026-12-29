# Karšu apzīmējumu bibliotēka

Vienota bibliotēka visai Route saimei. Īpašnieka lēmums 2026-12-29: mācībās lieto tikai **oficiālus, dokumentētus** apzīmējumus; izdomātas zīmes vai nozīmes nedrīkst būt. RouteMaster aptver topogrāfiju, sporta orientēšanos, navigāciju un rekreāciju, ne tikai militāro topogrāfiju. Ievieš pakāpeniski, nevienu virzienu neatmetot.

Kods: `apps/learning-content/symbols.js` (`routeSymbols`). Citur apzīmējumu sarakstus neveido.

> **Koordinācija 2026-12-29** ([Issue 100](https://github.com/cadet-tools/RouteMaster/issues/100)): kopīgo zīmju datu paku un zīmēšanu paredzēts uzturēt Studio un kopīgajā dzinējā. Jaunas zīmes šeit pagaidām nezīmē; esošās 85 un to ID paliek. Studio kataloga pārbaudes brīdī (`8a414a7`, dzinējs `bd988b6`) GitHub vēl nebija. Kad ir fiksēts commit, vispirms sagatavo ID kartējumu, tad `routeSymbols` kļūst par adapteri ar to pašu līgumu.

## 1. Sistēmas un stāvoklis

| Sistēma | ID | Stāvoklis | Kas trūkst |
|---|---|---|---|
| LĢIA topogrāfiskā karte 1:50 000, 3. izdevums | `lgia-topo50`, versija `3` | **85 zīmes ieviestas** | Izdevuma apstiprinājums, izmantošanas nosacījumi, specifikācija |
| LĢIA 1:50 000, 2. izdevums | `lgia-topo50`, versija `2` | Ir leģendas attēls, nav ieviests | Specifikācija |
| LĢIA 1:10 000 | `lgia-topo10` | Ir leģendas attēls, nav ieviests | Apzīmējumu katalogs (4. izdevums) |
| Citi LĢIA mērogi | – | Plānots | Leģendas |
| ISOM (mežs) | `iof-isom` | Plānots | IOF atļauja pārzīmēt vai lietot zīmes |
| ISSprOM (sprints), ISMTBOM (velo), ISSkiOM (slēpes), ISInOM (telpas) | `iof-…` | Plānots | Tas pats |
| IOF kontrolpunktu apraksti (leģendas) | `iof-control` | Plānots | Tas pats |
| LOF materiāli latviski | – | Plānots; latviskie nosaukumi IOF zīmēm | LOF materiāls un atļauja |
| Militāro topogrāfisko karšu apzīmējumi | `mil-topo` | Plānots | Īpašnieka norādīts oficiāls avots |
| NATO militārie simboli | `nato-symbols` | Plānots kā **atsevišķa** bibliotēka; ar kartes apzīmējumiem nejauc | Izdevums (APP-6) un tiesības |
| Civilā navigācija, tūrisms, rekreācija | – | Plānots | Izvēlēties dokumentētas sistēmas |

## 2. Līgums

- `systems()`: `[{ id, version, title: [lv, en], kind, scales, categories: [{ id, title }], source: { title, url }, terms, confirmed, note }]`
- `list({ system, version, scale, categories })`: `[{ id, title, explain, category, kind, colour, alike, photo, fragment }]`; bez `version` dod jaunāko, uzdevumā vienmēr ieraksta konkrēto.
- `get(id, { system, version })`, `latest(system)`, `draw(id, …)` (SVG elements), `markup(id, …)` (tas pats teksts, strādā arī Node).
- `kind` ir `area`, `line` vai `point`; `alike` ir zīmes, ko bez salīdzinājuma neatšķir (līnijas platums), tāpēc vienā jautājumā tās neliek.
- `photo` (objekts dabā) un `fragment` (kartes izgriezums) ir paredzēti, bet tukši: katram attēlam vajag avotu un tiesības.
- `confirmed: false` nozīmē, ka izdevumu vēl jāapstiprina īpašniekam; tēmā tas ir uzrakstīts.
- Zīmējumā nav nosaukuma vai ID, lai kontrolētā darbā atbilde neaizietu līdzi.
- Kļūdas: `symbol`, `symbol-system`, `symbol-category`.

**Versijas.** Izdotu ID un tā nozīmi nemaina. Jauns izdevums ir jauna `version` blakus vecajai. ID ir unikāls sistēmā; pilnais nosaukums ir `sistēma@versija/id`.

## 3. Kā pievieno zīmi

1. Vispirms avots: izdevējs, izdevums, mērogs un izmantošanas nosacījumi.
2. Pārzīmē formu un krāsu no avota. Kas nav skaidri salasāms, to neliek un ieraksta 5. sadaļā.
3. Latviskais nosaukums ir vārdi no leģendas. Angliskais LĢIA zīmēm ir mūsu tulkojums, un tēmā tas ir pateikts.
4. `tests/route-demo.cjs` pārbauda unikālus ID, nosaukumus un zīmējumus, abpusēju `alike` un to, ka zīmējums neatklāj atbildi.

Leģendā ir vēl zīmes, kas nav ieviestas: ceļu klases, ielu paveidi, ceļi būvniecībā, cauruļvadi, lidosta, navigācijas zīmes, hidrotehniskās būves, ēkas ar saīsinājumiem, grunts virsmas, apdzīvoto vietu nosaukumi. Tās var pievienot tajā pašā versijā.

## 4. Metodika

| Darbība | Stāvoklis |
|---|---|
| Atpazīt pēc attēla (`symbol-name` 3) | Ir; vadītājs var dot sistēmu, kategorijas un grūtību |
| Izvēlēties zīmi pēc nosaukuma; treniņš pa kategorijām; karšu krāsas | RouteLab, no šīs bibliotēkas |
| Sasaistīt ar objektu dabā | Vajag fotogrāfijas ar tiesībām |
| Salīdzināt LĢIA un sporta kartes | Pēc IOF sistēmas ieviešanas |
| Uzdevumi ar kontrolpunktu leģendām | Pēc `iof-control` ieviešanas |

Vadītājs nosaka sistēmu, kategorijas, sarežģītību, jautājumu skaitu, palīglīdzekļus un vērtēšanu. Iestatījumu lapa pieder RouteLab.

## 5. Avoti, tiesības un trūkstošie dokumenti

| Avots | Kas zināms | Vajag |
|---|---|---|
| Trīs leģendu attēli no īpašnieka (2026-12-29) | Tie paši lielākā izšķirtspējā ir V2 repozitorijā: `topo503izd600px` (1:50 000, 3. izdevums), `topo502izd600px` (1:50 000, 2.), `topo103izd600px` (1:10 000, 3.). Izdevums nolasīts no faila nosaukuma, uz attēla tā nav | Īpašnieka apstiprinājums |
| [LĢIA](https://www.lgia.gov.lv/) | Atvērto datu lapa min CC BY 4.0, 1:50 000 2. izdevuma lapa CC0; par pašām leģendām skaidra teikuma nav | LĢIA atbilde, vai apzīmējumus drīkst pārzīmēt publiskā mācību rīkā |
| [TOPO50 2.](https://s3.storage.pub.lvdc.gov.lv/lgia-opendata/citi/1_50000_v2/TOPO50%202%20izdevums%20specifikacija.zip) un 3. izdevuma specifikācija | Publiska, bet no izstrādes vides nav sasniedzama | Faili |
| [TOPO10 4. izdevuma dokumentācija](https://www.lgia.gov.lv/lv/topografiskas-kartes-m-110-000-4-izdevuma-dokumentacija) | Tas pats | `Katalogs_ar_apzimejumiem_1.6.7z` |
| [IOF kartēšana](https://orienteering.sport/iof/mapping/), [OMapWiki](https://omapwiki.orienteering.sport/) | ISOM 2017-2 ir CC BY-ND 4.0: pārveidotu versiju izplatīt nedrīkst | IOF atļauja pārzīmēt zīmes interaktīvam mācību rīkam |
| [LOF](https://lof.lv/karsu-apzimejumi) | Automātiska lasīšana liegta | Fails un atļauja |
| NATO | Karšu apzīmējumi un APP-6 militārie simboli ir divi dažādi standarti | Kurš izdevums un vai to drīkst lietot publiski |

Leģendu attēlus publiskajā repozitorijā neliek; tajā ir tikai pašu zīmēti SVG.
