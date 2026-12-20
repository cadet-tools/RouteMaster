# Attālinātā izpilde (V5.10)

Avots: lietotāja aprobācija 2026-12-20. Lēmumi: kopsavilkumu dalībniekam aprēķina un atsūta Master (pareizās atbildes nekad nenonāk pie dalībnieka); Apps Script netiek mainīts (V2 paliek); bez servera darbs nonāk pie vadītāja kā saite dalībnieka ziņā.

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
