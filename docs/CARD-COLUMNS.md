# Pielāgojamās kartītes kolonnas

Kods: `apps/columns/` (modelis `columns.js`, skati `view.js`, redaktors `editor.js`, `columns.css`), pieslēgšana būvei `scripts/columns-build.mjs`. `baseline/` nav mainīts; ja mainās teksts, uz kuru balstās būve, tā apstājas ar kļūdu.

## Kāpēc kolonna pazuda

1. «dots» attiecās uz visu kolonnu. RouteWrite telefonā doto kolonnu nerādīja vispār, datorā rādīja tikai lasāmu tekstu, arī ja tas bija tukšs.
2. Statusu varēja izvēlēties arī kolonnai bez vērtībām, un RouteMap kartīte leģendai to ielika vienmēr.
3. Statusi bija divās vietās: žetons mainīja «vērtē/nevērtē», «dots» bija izvēles rūtiņa citā lapā.

## Kā ir tagad

- **Dotā vērtība pieder šūnai** (`cellGiven`): kolonna ir «dots» un rindā ir vērtība. Rindas bez vērtības dalībnieks aizpilda, un tās nevērtē. Kolonna redzama vienmēr. Tas pats attiecas uz jau izdotiem uzdevumiem.
- «dots» nevar izvēlēties, ja kolonnā nav nevienas vērtības; publicēšana to pārbauda vēlreiz (`validateColumns`). RouteMap kartītei statusu noņem, ja vērtību nav.
- Visi trīs statusi ir vienā izvēlnē pie kolonnas nosaukuma, līdz publicēšanai.
- Publicēts uzdevums nemainās. «Izveidot jaunu versiju» izveido kartīti «… · v2» ar tādu pašu saturu.

## Datu modelis

`cfg.columns` (kartīte) un `cols` (uzdevums) ir saraksts; tā secība ir kolonnu secība. Bez tā kartītei ir septiņas standarta kolonnas, un uzdevuma formāts ir tāds pats kā iepriekš.

| Lauks | Nozīme |
|---|---|
| `id` | iekšējais nosaukums: standarta `from`, `to`, `angle`, `distance`, `legend`, `notes`, `mark` vai `c…`. Nemainās nekad. |
| `label` | redzamais nosaukums (līdz 40 rakstzīmēm). Aprēķinus un vērtēšanu neietekmē. |
| `type` | tikai pievienotām: `coord`, `angle`, `distance`, `number`, `time`, `text`. Standarta kolonnas nozīme ir fiksēta. |
| `tol` | tikai pievienotām: pielaide. Dalībnieka uzdevumā tās nav. |
| `unit`, `neg` | tikai skaitlim: mērvienība un vai drīkst būt negatīvs |

- Ne vairāk kā 14 kolonnu. Laiks salīdzinās pāri pusnaktij. Tekstam jāsakrīt pēc RouteCheck teksta noteikumiem.
- Iesniegums no šāda uzdevuma satur kolonnu secību `cf`; ja tā nesakrīt, darbu nepieņem. Rezultātā ir `cl`, tāpēc kopsavilkums rāda pareizos nosaukumus bez kartītes.
- Veidnes: `route-suite:v1:card-templates` (kolonnas, statusi, pielaides, punkti, vērtēšana; bez posmiem un atbildēm), līdz 40; iekļautas rezerves kopijā.

## Serveris

Attālinātam darbam ar **pievienotām** kolonnām vajag Apps Script V11 ([APPS-SCRIPT.md](APPS-SCRIPT.md)). V10 pieņem kartītes, kurās kolonnas ir tikai pārdēvētas, noņemtas vai pārkārtotas. Ja serveris ir vecāks, RouteCards publicēšanu aptur un paskaidro. Klātienē serveri nevajag.

## Robežas

- RouteWrite no vecākas versijas (atvērta pirms atjaunināšanas) pievienotās kolonnas nepazīst; dalībniekam lapa jāatver no jauna.
- Rezerves kopiju vai Drive datus ar veidnēm vecāka RouteMaster versija var noraidīt.
- «Marķējums», «Leģenda» un citas standarta kolonnas nevar pārvērst citā veidā; vietā jāpievieno jauna kolonna.
- Punktu koordināšu automātiskā aizpilde starp posmiem attiecas tikai uz standarta «No» un «Uz».

## Testi

`tests/card-columns.cjs` (viss ceļš, vecs uzdevums ar kļūdu, eksports, kopsavilkums, servera vērtējums), `tests/card-columns-look.cjs` (17 loga izmēri, gaišs un tumšs), `tests/card-columns-remote.cjs` (attālināti ar V11, atteikums ar V10), `tests/server-grading.cjs`, `tests/map-flow.cjs`.
