> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# RouteMaster V5.12.1 / Apps Script V8 — drošības audita nodošana Claude
Datums: 2026-12-20. Pamats: V5.12.0 / V7, main e1230daba15dfc3df1233231d8e6710747ba9166.

## Atrastais un labojumi
Neatkarīgā V7 pārbaudē ar sintētisku grupu konstatēts: cita autorizēta sesija varēja pārrakstīt rezultātu, izmantojot jau aizņemtu darba ID, tostarp pēc Master apstiprinājuma; sākotnējā sesija varēja saņemt citas sesijas rezultātu. Atkārtots pieprasījums pārbaudīja tikai atbilžu jaucējvērtību, nevis darba tekstu. Nepilnīgs šifrētā darba formāts varēja saņemt vērtējumu. Kopīgā saite izsniedza tūlītējus procentus, lai gan dalībnieks var izmantot vairākas brīvās vietas.

V8:
- Darba ID ir vienreizējs iesūtnes ietvaros, arī pēc kvīts apstiprināšanas un starp uzdevumiem. Esošs legacy inbox.put ieraksts nevar tikt vēlāk novērtēts kā citas sesijas darbs.
- Rezultāta īpašnieks: sesijas hash, atbilžu hash, uzdevums, mēģinājums, PID; atkārtojumā arī darba teksta kontrolsumma no iesūtnes/kvīts. Rezultāts netiek dzēsts/pārrakstīts. Anulētas un beigušās sesijas rezultātu nesaņem. Viena labošana ar vadītāja atļauju.
- V2 šifrētā sūtījuma header, minimālais garums un base64url forma pārbaudīta pirms vērtēšanas. Nederīgi pieprasījumi un ID sadursmes nonāk incidentos.
- Kopīgajā saitē vienam PID nevar atvērt otru aktīvu sesiju. **Īpašnieka lēmums:** individuālajai saitei punkti uzreiz, kopīgajai — tikai pēc grupas beigām, pat ja detalizētā feedback izvēle ir «uzreiz». Kvīts uzreiz. Grupas slēgšana ir servera darbība group.end, nevis grade.release. Saites termiņš automātiski slēdz vērtēšanu pēc 3 min tīkla rezerves. Pēc grupas beigām jauna sesija nav atļauta un novēlots darbs saglabājas bez vērtējuma. Vienreizēja atļauta labošana paliek iespējama.
- RouteWrite automātiski pārbauda rezultātu ik 30 s, rāda skaitīšanu līdz servera norādītajam termiņam (servera pulksteņa nobīde), vai gaida vadītāju, ja nav noteikts termiņš. Master parāda jaunus incidentu veidus. Legacy/nepārbaudīts darbs saglabājas, bet tiek marķēts.
- apps/family/family.js, apps/tools/workspace.js, apps/master/intake.js ir avoti; sakārtotas publicētās kopijas. scripts/build-test-site.mjs versija 5.12.1.

## Testi
Lokāli node tests/apps-script.cjs: V8 mock server tests, t.sk. cross-session un cross-task ID, pēc ACK, ciphertext maiņa, nederīgs formāts, individuālā tūlīt, kopīgā embargo manipulējot ar detail release, laika beigas ar grace, anulēta sesija, labojums un legacy sadursme. CI pievienoti Apps Script un grading parity testi. Pilnais pārlūka E2E un reāla Apps Script V8 izvietojuma testi šajā izmaiņā vēl nav izpildīti. Jāpalaiž tests/v5120-flow.cjs (individuālā saite), jāpaplašina ar kopīgo saiti, taimeri, no-key fallback, group.end retry un atšķirīgiem feedback režīmiem.

## Atlikušās robežas
- Serveris neglabā vadītāja privāto atšifrēšanas atslēgu un nevar autentificēt AES-GCM saturu; strukturāli korekts, bet neautentisks sūtījums joprojām iespējams. Master pārbauda atšifrēšanu un atbilžu hash; kopsavilkums ir provizorisks. Lai pirms kopsavilkuma kriptogrāfiski pierādītu atbilžu un šifrētā darba sakritību, nepieciešama arhitektūras maiņa (piem., Master apstiprinājums vai serverim uzticēta kanoniska vērtējuma datu daļa). Neapgalvot, ka šī robeža novērsta.
- Kopīgā saite bez identitātes verifikācijas nevar aizliegt vienam cilvēkam izmantot dažādus PID/brīvās vietas. Embargo novērš tūlītēju atbilžu minēšanu, bet ne vietu aizņemšanu. Individuālās saites ir ieteicamas pārbaudes darbiem.
- ScriptLock serializē ierakstus, Google Sheets nav transakciju DB: pārtraukums vairāku ierakstu rakstīšanas vidū var radīt nepilnu iesniegumu, kurš nav atkārtoti vērtējams. Izmeklēt avāriju atkopšanas protokolu atsevišķi.
- V7 jau izsniegtus kopsavilkumus un vēsturiski pārrakstītus rezultātus atjaunot nevar. V8 izvietošanai jālieto esošais Apps Script URL un jāsāk jauns testa uzdevums; sk. APPS-SCRIPT.md.
- Bez termiņa skaitlisku atskaiti nevar garantēt: grupas beigas ir vadītāja darbība. Taimeris rāda automātiskās atvēršanas laiku, nevis garantētu vadītāja klikšķi.
