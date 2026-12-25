> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# RouteMaster V5.12.4 — drošība un paziņojumu centrs (Claude)
2026-12-21. Bāze V5.12.3, serveris Apps Script V9. Code.gs nav mainīts.

## Audita pierādījumi
- Iepriekšējā reālā audita dalībnieka plūsmā kopīgā un individuālā saite, atsevišķa pārlūka glabātuve un automātiskais kopsavilkums darbojās. Master uzrādīja iesniegtos testa darbus; žurnāla brīdinājums «Neviena labojuma» ir uzvedības indikators, nevis pierādījums par viltojumu.
- Lokālā sintētiskā VM testā konstatēti divi konkrēti defekti: jaunam darbam importer atgriež kind=submission, bet agrākā brīdinājuma nosacījums to neaptvēra; trūkstošs atšifrētā darba PID netika salīdzināts, jo nosacījums prasīja abpusēji netukšu vērtību. Arī citi obligātie grade lauki tika pārbaudīti tikai tad, ja bija norādīti.
- Paziņojumu atvēršana ar 1200 ms aizkavēto vecā stāvokļa ierakstīšanu varēja atjaunot izdzēstos ierakstus vai pazaudēt jaunus.

## Izmaiņas
- RouteCheck pirms importēšanas pārbauda faktiskā atšifrētā darba atbilžu SHA-256, PID, mēģinājuma ID, uzdevumu un servera grade metadatu klātbūtni. Nederīga vai trūkstoša saite ar sesiju: quarantine; netiek importēts, nevar aizstāt īstu darbu. Master rāda drošības paziņojumu un neapstiprina saņemšanu serverim; ieraksts paliek servera iesūtnē. Manuālu attālināto QR bez servera apstiprinājuma arī neakceptē; dalībniekam jāatjauno internets, lai automātiskā iesniegšana izdotos. Klātienes QR saglabāta.
- Derīgs darbs saglabā remoteTrust un to publicē Master datu modelī. Veciem attālinātiem rezultātiem bez pierādījuma rāda drošības pārbaudes statusu; parastā gala apstiprināšana (arī masveida) bloķēta. Vecās gala atzīmes ieraksti netiek dzēsti, bet vairs netiek uzrādīti kā uzticami. Ja vajag manuālu instruktoru revīzijas ceļu, izstrādāt atsevišķi ar skaidru audit trail, nevis atjaunot automātisku uzticēšanos.
- Paziņojumi: tipu sadaļas (drošība, incidenti, pieprasījumi, darbi, sākumi, kļūdas, sinhronizācija, citi), tipu un grupu filtri, vienas rindas/sadaļas/visu dzēšana. Grupas filtrs ir pieejams jaunajiem ierakstiem ar grupas metadatiem. Vecie tiek sagrupēti pēc tipa/virsraksta. Noņemšana lokāla, nedzēš darbus vai servera rindas. Līdz 200 jaunākajiem; atkārtotus identiskus stabila ID paziņojumus nerāda, bet mainīts saturs tiek rādīts. Incidentu skaita izmaiņas ģenerē jaunu ID.
- Avoti apps/tools/workspace.js, apps/master/intake.js, apps/master/entry.js, apps/family/family.js un family.css; ģenerētās kopijas un kešatmiņas versijas atjaunotas kopā.

## Pārbaudes
- node tests/v5124-security.cjs: sintētisku datu tests — trūkstošs/neatbilstošs PID, atbilžu hash, attempt, task, grade, nepareizs tips, attālināts manuālais QR, īsts darbs, dublikāts, klātiene, gala vērtējuma statuss, paziņojumu klasifikācija/dzēšana.
- node tests/apps-script.cjs ietver student-scope un V5.12.4 pārbaudes; V9 iepriekšējie servera drošības testi saglabāti.
- tests/v5120-flow.cjs: tagad sagaida karantīnu un rezultāta neesamību, tad atjauno pareizo imitētā servera kontrolsummu un sagaida verified rezultātu. Lokālajā vidē Chromium fails /usr/lib/chromium/chromium nav uzstādīts: pilna browser E2E palaišana neizdevās. GitHub CI jāverificē.
- Nākamajā dzīvajā testā izmantot jaunas testa publikācijas (kopīgā un individuālā). Pārbaudīt normālu automātisku iesniegumu, atraidītu sintētisku testu atsevišķā imitētā serverī, karantīnas paziņojumu, filtrus/dzēšanu/reload, labojumus, termiņu, kopsavilkumu, klātieni un bezsaistes atkopšanu. Nekad neizmantot reālu skolēnu datus testu fikstūrām.

## Atlikušās robežas
Apps Script nevar atšifrēt darbu un pārbaudīt tā atbilžu atbilstību pirms kopsavilkuma izsniegšanas; Master to var izdarīt tikai pēc saņemšanas. Individuālās saites ar tūlītēju rezultātu var sniegt atgriezenisko saiti, ko iespējams pārsūtīt citiem. Pārbaudes darbiem lietot individuālās saites un detalizēto kopsavilkumu pēc grupas beigām. Anonimitāte nepierāda cilvēka identitāti, uzvedības žurnāls nepierāda krāpšanos. Karantīnas ierakstu atkārtoti pārbauda pēc Master pārlādes; to izskatīšanas/konkrētas karantīnas izņemšanas administratīva UI nav ieviesta. Paziņojumu dzēšana nav incidenta atrisināšana.
