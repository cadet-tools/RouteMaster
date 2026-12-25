> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Attālinātā izpilde (V5.10)

Avots: lietotāja aprobācija 2026-12-20. Lēmumi: kopsavilkumu dalībniekam aprēķina un atsūta Master (pareizās atbildes nekad nenonāk pie dalībnieka); bez servera darbs nonāk pie vadītāja kā saite dalībnieka ziņā. **2026-12-20 (vēlāk): lietotājs piekrīt Apps Script papildināšanai (V3) un pats to izvietos.**

## Režīmi

- **Klātienē** (noklusējums): QR, īsais kods, skenēšana, rezultāta QR — kā līdz šim.
- **Attālināti** (`activity.remote === true`): vadītājs nosūta ziņu ar saiti; dalībniekam nav QR un īsā koda; iesniegtais darbs automātiski nonāk Master caur iesūtni.

Aktivitātē: `contact = {kind: phone|email|eklase|mykoob|other, to}` (kur dalībnieks sūta ziņas vadītājam) un `terms` (papildu nosacījumi ziņā). Uzdevumā (publicējot): `rm: 1`, `ch: {k, to}`, `ib` (ja iesūtne gatava).

## Posmi

| Posms | Saturs | Stāvoklis |
|---|---|---|
| V5.10.0 | Izvēle Klātienē/Attālināti, kanāls, nosacījumi; RouteCards ziņa dalībniekiem QR vietā; RouteWrite automātiska nosūtīšana un ziņas šablons vadītājam (bez servera — ar darba saiti); «Attālināti» pie dalībnieka un rezultātos; sistēmas paziņojumi datorā | ✅ |
| V5.10.1 | Sākuma panelis «Esmu gatavs sākt» / «Sākšu vēlāk»; personīgais laiks no «Esmu gatavs»; paziņojums Master par sākumu (sākuma laiks, atlikušais laiks) caur vadītāja iesūtni | nākamais |
| V5.10.2 | Atbildes kanāls bez servera izmaiņām: dalībnieks iesniedzot izveido savu atbildes iesūtni un tās id + atslēgu nodod šifrētā darba saitē; Master pēc saņemšanas novērtē un ieliek tur šifrētu kopsavilkumu → dalībnieks to redz ~30 s laikā bez apstiprinājuma; rezultāta saite (lapa) un vadītāja ziņas šablons «darbs saņemts un izskatīts» | plānots |
| V5.10.3 | Atļaujas un incidenti attālināti: pieprasījums nonāk Master, dalībnieks gaida; vadītāja atļauja atgriežas pa atbildes kanālu; vadītājs ieslēdz/izslēdz pirms izdošanas | plānots |
| vēlāk | Master paziņojumi uz vadītāja e-pastu — vajag Apps Script papildinājumu (MailApp) un lietotāja lēmumu par izvietošanu. Paziņojumi ar aizvērtu pārlūku — vajag push serveri | lēmums vajadzīgs |

Bez interneta vai servera katrs solis paliek izpildāms: darba saite ziņā, ko vadītājs atver Master → Iesniegumi.

## V5.11 — plāns pēc aprobācijas (Apps Script V3)

Lietotāja prasības 2026-12-20:
1. **Incidenti un nepabeigts darbs uz Master obligāti.** Ja darbs apturēts un to nevar turpināt, dalībnieks tik un tā iesniedz to, kas izdarīts, un vadītājs redz iemeslu. Serverī iesūtne pieņem arī `incident=` un `permission=` (V2 pieņem tikai `submit=`).
2. **Vienreizējs sākums:** atvērtu un sāktu attālināto darbu nevar sākt otrreiz (atkārtota atvēršana turpina to pašu mēģinājumu, citā ierīcē — tikai ar vadītāja atļauju).
3. **«Esmu gatavs sākt» / «Sākšu vēlāk»**, personīgais laiks un paziņojums Master par sākumu (sākuma laiks, atlikušais laiks).
4. **Īsā saite** `…/routewrite/#c=ABCDE` attālinātajam uzdevumam (ilgāks derīgums nekā 12 h, piem., līdz aktivitātes beigām/14 d).
5. **Atbildes kanāls** Master → dalībnieks: kopsavilkums uzreiz pēc Master vērtēšanas, rezultāta saite, atļaujas/atbloķēšana bez QR.
6. **E-pasta paziņojumi** vadītājam (MailApp; vadītāja e-pasts un ieslēgšana iestatījumos; tikai virsraksts un īss apraksts, bez atbildēm).
Visam jāstrādā arī bez servera (QR/saite ziņā).

