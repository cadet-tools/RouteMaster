> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Route saimes funkcionālais audits — V5.0.2
Datums: 2026-12-18. Pārbaudītā main versija: `3256a1705a4242feaa14bb8f481df1cee41f9c21`.
Atskaites avots: RouteCheck `4969ffee90601851870cb1a04d401e49491310bf`. Oriģinālo repozitoriju nedrīkst mainīt.

## Secinājums
**Pārvaldības saime vēl nav gatava aizstāt RouteCheck reālā darbā.** Tā nav tikai tukšs karkass: mantotā kartīšu ievade, šifrētais QR, pārbaudes dzinējs un lokāls pārneses ceļš eksistē. Taču failu kopija nav funkcionāla paritāte. Visi 88 sākotnējā repo faili ir identiski `baseline/routecheck` kopijai; publicētā/ģenerētā saime izmanto šīs kopijas pielāgojumus un atšķirīgas glabātuves. Kritiskas integrācijas un datu saglabāšanas nepilnības zemāk.

Pierādījumu līmeņi: **CI** — esošais [sekmīgais main testu izpildījums](https://github.com/cadet-tools/RouteMaster/actions/runs/50188918631); **KODS** — konkrēta pirmkoda pārbaude (vēl jāapstiprina lietotāja darbību testā); **NAV** — funkcionalitāte nav implementēta. Papildu audita pārlūka pārbaudes [CI #50244801546](https://github.com/cadet-tools/RouteMaster/actions/runs/50244801546): 162 baseline pārbaudes, būve un Chromium plūsma sekmīga. Master ar faila izvēli noraidīja sintētisko Cards pārbaudes failu (mantotā backup formāts; pilns vecās vides v4 fails vēl jātestē), Master EN/profils nepārgāja uz Cards (LV, inheritedProfile=false), dark tēma pārgāja; Check neatkarīgā profilā ar faila izvēli un teksta ievadi saņēma iesniegumu ar 100% rezultātu. Lokāli atkārtota būve: 332/332 failu Git blob SHA atbilst main. Esošais CI ziņoja 162 baseline pārbaudes; lielākā daļa nav reālas pārlūka darbības. `tests/module-flow.cjs` pārlūkā lieto gan pogas, gan tiešus JS izsaukumus (`publish`, `submit`, `importSubmission`, `signWorkPermission`, `violation`). Tādēļ tas nepierāda pilnu lietotāja darba plūsmu. Fiziska kamera, iOS/Safari, reālas ierīču pārejas, oriģinālā lietotāja dati nav testēti.

## Funkciju matrica

| Funkcija | V5.0.2 stāvoklis | Nepieciešamā pārbaude / izmaiņa |
|---|---|---|
| Master aktivitāte, grupa, dalībnieks | Daļēji, CI: izveido, piesaista | Rediģēšana/arhīvs, pārvaldīta dalībnieka ID, grupu robežas |
| Cards kartītes, kritēriji, laiks | Daļēji, mantotā UI un CI publicēšanas dzinējs | Pilna UI izveide, saglabāšana, labošana; kritēriju/laika izmaiņu versijas |
| Master uzdevumu saraksts, publicēšana | Daļēji: pēc publicēšanas ir saite | Melnraksti, statuss, QR izplatīšana, atsaukšana, nepārprotams konteksts |
| Write tiešā saite, pamācība, aizpilde | Daļēji, CI atsevišķā pārlūka profilā | Pilna mobilā UI, kļūdas, laiks, pārtraukums/atjaunošana, citi uzdevumu tipi |
| Check saņemšana, QR, atšifrēšana, dublikāts | Daļēji, CI | Kamera un manuāla ievade, nepareizas grupas un uzdevuma tests, veci QR |
| Check vērtējums un rezultāta QR | Daļēji, CI | Tolerances, jauni kritēriji, rezultāta revīzija un apstiprinājuma atcelšana |
| Master iesniegumu saņemšana | Daļēji: saraksts/saite uz Check | Kopīga saņemšanas ieeja un pakotnes maršrutēšana |
| Master rezultāti | Daļēji: kopsavilkums un apstiprinājums, CI | Pārskatāms vērtējums, jau apstiprināta darba izmaiņas, eksports un vēsture |
| Incidenti/atļaujas | Daļēji, Cards paraksta, CI | Pareizs grupas konteksts, pilna Master plūsma, vēsture, pārbaude pēc migrācijas |
| Pārkārtošana | Daļēji, CI izveido un nodod | Pilna 2. iesniegšana, salīdzinājums ar pirmo darbu, apstiprinājums |
| Datu migrācija RouteCheck → Master | **Bloķēta**, KODS + CI formāta pārbaude | Validējošs migrators ar priekšskatījumu, dublikātiem, atslēgām, rezultātiem, atkārtojamību |
| Rezerves kopija un atjaunošana | **Nepilnīga**, KODS | Viena pilna, versēta ģimenes kopija, ar drošu atslēgu glabāšanu |
| Profils, valoda, tēma | Daļēji, KODS | Vienots vadītāja profils/valoda/izskats; atsevišķs dalībnieks |
| Simulācijas | Daļēji: atver mantoto student preview | Izolēts režīms; neieskaitīt reālos rezultātos; turpmāk Go/Lab |
| RouteGo, RouteLab | NAV (apzināti neaktīvi) | Pēc stabilas kartīšu plūsmas; neatkarīgs lietojums |
| Informācija, palīdzība, privātums | Daļēji | Pārskatīt katram modulim, izņemt novecojušu funkciju solījumus |
| Vairāki vadītāji / organizācijas | NAV | Konti, lomas, piekļuves kontrole, sinhronizācija — atsevišķs saskaņots posms |

## P0 — pirms lietot reālus datus

1. **Migrācija nav realizēta.** `apps/master/entry.js` importē tikai `format:routemaster,version:1`. Vecais `routecheck-backup,v:4` tiek noraidīts. Cards/Check mantotais `mergeTasks` ļauj atsevišķi atvērt veco failu, bet tas neizveido Master aktivitāšu/grupu sasaisti, neievēro atslēgu īpašnieku robežas. Nejaukt ar pārbaudes failu (enc-only).
2. **Master kopija neatjauno visu.** Eksportā ir assignment un rezultātu kopsavilkums; importētājs apzināti ieraksta tikai task/title un reducē rezultātus. Zaudē publication, learner saiti, statusu un nevar atjaunot kartītes, pilnu iesniegumu, incidentu, atļauju, atslēgu stāvokli. Nav atomāras pārnešanas; kļūda var rasties pēc daļējām izmaiņām. Izstrādāt pilnu kopijas/atjaunošanas formātu un pārbaudīt jaunā pārlūka profilā.
3. **Vērtēšanas un apstiprinājuma novecošana.** `apps/tools/workspace.js` / ģenerētais `js/ui/route-tool.js`: `toolAfterSave` sagatavo review kopiju galvenokārt mainoties publication ID; `toolLoadManagedReview` pie esoša ID un enc atslēgas noņem pakotni, neapvienojot kritēriju revīziju. `toolSendResults` / Master apstiprinājumi izmanto returnRevision, bet `js/core/submissions.js` var aizstāt atbildes tajā pašā returnRevision ar updated skaitītāju. Nepieciešamas neatkarīgas kartītes/vērtēšanas/iesnieguma revīzijas un novecojuša apstiprinājuma atcelšana; nedrīkst pa kluso pārvērtēt vai izmainīt apstiprinātu darbu.
4. **Kontekstu izolācija nepietiekama.** `apps/tools/context.js` atgriež null nederīgam parametru pārim (var atvērt standalone, lai gan URL bija pārvaldīts). `toolStart` Check aizsargā nepareizu task URL, bet `findPacketTask`/ `readSubmission` meklē visu workspace; `toolPacketAllowed` filtrē pakotnes tipu, nevis grupu. `toolSendResults` izmanto URL kontekstu: iespējama lokāli pieņemta iesnieguma nenodošana pareizajam Master. Cards atvēršana ar neesošu task ID arī jāpārbauda. Viennozīmīga maršrutēšana pēc publication + task + assignment, nekādas klusās pārejas.
5. **Atslēgas un lomas.** Cards glabā enc/sign; Check handoff normāli tikai enc. Mantotā pilna backup importēšana Check var nest sign atslēgu. Master nav autentifikācijas serveris; vienas izcelsmes localStorage nav droša robeža starp vadītājiem. Neizlikties, ka ir vairāku lietotāju autorizācija. Nekad neievietot reālas privātās atslēgas repo/testu žurnālos.

## P1 — vienota platforma, ne saišu katalogs

- `apps/master/entry.js` un saknes maršrutētājs: saņemšanas centrs ar ielīmē/QR/faila izvēli, atpazīst pakotni, atver pareizo Check/Cards uzdevumu un atgriež rezultātu; Master root pašlaik daļu submit/share saišu virza uz test-instructor mantoto vidi, receipt/student saderība jāpārbauda. Melnraksts, publicēts, izpildē, saņemts, novērtēts, apstiprināts, arhivēts; vienota nosūtīšanas/saņemšanas darbplūsma.
- Master ir datu un dzīves cikla īpašnieks. Cards rediģē maršruta kartīti, kritērijus, paraksta atļaujas; Write saņem tikai konkrētu uzdevumu; Check pārbauda un nodod revīzijas/rezultātus. Master incidentu un simulāciju rīki apkopo, atver pareizo darbu. Patstāvīgs režīms saglabājas.
- Dati šobrīd vienā pārlūka profilā, izņēmums ir tiešais QR/pārnesamais fails. Neapgalvot reāllaika sinhronizāciju starp ierīcēm; reālas pārsūtīšanas plūsmas testēt ar atsevišķiem profiliem.
- Master `master-profile` un `language` ir savas atslēgas; mantotie moduļi izmanto profilu workspace un moduļa valodu. Appearance kopīgs daļēji (Master auto/light/dark; mantotajam plašāki iestatījumi). Saglabāt visas atļautās tēmas un lokālos iestatījumus, vienotu izvēlni, logo, atpakaļ ikonu, kājeni, ritināšanu, mobilā skata un prezentācijas režīmus. Dizains nav jāpārzīmē.
- Izvēlnēs jābūt sešiem rīkiem ar vienādu statusu; Go/Lab paliek aptumšoti. Master apraksta pārvaldības darbu, rīki paskaidro savas īstās funkcijas; mantotos Google Drive/īso kodu solījumus pielāgot faktiskajai darbībai. Google integrācija būvē apzināti izslēgta, neatjaunot vecus OAuth iestatījumus bez atsevišķas saskaņošanas.

## Ieviešanas secība un pieņemšanas kritēriji

1. **Datu inventarizācija + migrācijas līgums:** versēts imports vecajai v4 backup (arī vecākas versijas tikai pēc pārbaudēm). Eksportēt veco darba vidi → dry-run inventārs (kartītes, uzdevumi, grupas, dalībnieki, rezultāti, uzdevumu atslēgas, incidenti, atļaujas, pending, retakes, iestatījumi), konflikta ziņojums; apstiprināt kopēšanu, nemainot oriģinālu. Saglabāt publication un QR saderību; nesajaukt vārdus ar identitāti, nesapludināt vienāda nosaukuma grupas bez pārskatīšanas. Pārbaudes fails saņem tikai nepieciešamo enc atslēgu. Izveidot sintētisku vecā formāta fixture ar vairākiem darbiem, grupām, incidentiem, neatļautu pakotni, dublikātu un pārkārtojumu. Pirmais posms sekmīgs, ja atkārtota migrācija ir idempotenta, nav pazudušu ierakstu, vecs QR darbojas un pilna kopija atjaunojas tīrā profilā. Pirms migrēšanas reālajiem datiem saglabāt neatkarīgu veco kopiju.
2. **Versēta komunikācija + maršrutēšana:** definēt assignment/publication/attempt/revision un īpašnieku; atsevišķos pārlūka profilos veikt publicēšanu, kritēriju labojumu, atjauninātu iesniegumu, dublikātu, nepareizu grupu, atslēgas trūkumu, pārlādēšanu un atgūšanu. Nezaudēt kļūdainās vai gaidošās pakotnes; apstiprinājums tikai aktuālai revīzijai.
3. **Master darba centrs:** no aktivitātes vienā plūsmā izveidot grupu, pievienot dalībnieku, sagatavot kartīti, saglabāt melnrakstu, publicēt un parādīt QR/saņemšanas centru, iesniegt, saņemt, novērtēt, apstiprināt, pārkārtot, salīdzināt, eksportēt. Testi tikai ar lietotāja pogām un laukiem kritiskajās darbībās; izsaukumi evaluate drīkst nolasīt rezultātus, nevis mākslīgi izpildīt lietotāja darbību.
4. **Kopējie iestatījumi, dizains, apraksts:** profila un valodas pāreja Master↔Cards↔Check, dalībnieku izolācija, tēmas, navigācija, 1920 un mazs ekrāns, 390px, reāls telefons, kamera, iOS, LV/EN, bezsaistes režīms. Vienots footer, Route saimes logo, atgriešanās ikona, lietojama palīdzība.
5. **RouteGo un RouteLab, pēc tam vairāku organizāciju režīms:** atsevišķi moduļi uz stabila līguma. Bez mākslīgām darbības pogām, kas tikai navigē; dalībnieks neredz Master. Pieņemt atsevišķu lēmumu par backend/autentifikāciju, ja vajag ierīču sinhronizāciju. Nav nepieciešams savs serveris lokālajam QR režīmam.

## Izlaišanas vārti

Visām P0 pārbaudēm jābūt zaļām; saglabāta vecā repo nemainība; baseline, pilna UI integrācija, datu restore, generated build paritāte un reālie mobilās ierīces/QR testi; katra darba posma WORK-LOG un versija. Neizlaist "pilnībā darba gatavs", kamēr šie nosacījumi nav izpildīti. Audits neizmaina produkcijas lietotāju datus.
