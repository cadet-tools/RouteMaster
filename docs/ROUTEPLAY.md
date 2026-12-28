# RoutePlay — dalībnieka praktiskās izpildes vide

Datums: 2026-12-28. **Plānots, programmēšana nav sākta.** Īpašnieka koncepta precizējums. Secība: [ROUTE-ROADMAP.md](ROUTE-ROADMAP.md). Šis nav jauns uzdevums pašreizējiem Studio, RouteGo, RouteTools vai RouteDemo aģentiem. Viņi pabeidz savas aprobācijas un saglabā esošos zarus un saskarnes.

## 1. Lomas un robežas

| Modulis | Ko dara | Kas to lieto |
|---|---|---|
| RouteMaster | Aktivitātes, grupas, izsniegšana, iesniegumi, rezultāti | Vadītājs |
| RouteMap Studio | Karte, KP, maršruti, kartes versija | Vadītājs |
| RouteGo | Distances noteikumi, KP secība, GPS/QR, laiks, sodi, izvietošana un vērtēšanas loģika | Vadītājs, izvietotājs; sākotnēji arī Go dalībnieks |
| RouteAction | Praktiskie uzdevumi, kontrolpunktu darbības, izpildes pierādījumu un vērtēšanas nosacījumi | Vadītājs sagatavo; dalībnieks izpilda RoutePlay |
| RoutePlay | Reāla praktiskā izpilde: starts, orientēšanās, kontrolpunkti, praktiskas darbības, finišs un iesniegums | Dalībnieks/komanda |
| RouteWrite | Rakstiskie uzdevumi, maršruta kartītes un to iesniegšana | Dalībnieks |
| RouteLab | Mācīšanās, ģenerēti vingrinājumi, atkārtošana, sagatavošanās | Dalībnieks |
| RouteTools / RouteDemo | Kopīgi instrumenti / instruktora demonstrācija | Vadītājs vai dalībnieks atbilstošā režīmā |

RoutePlay nav visu dalībnieku moduļu aizstājējs un nav vadītāja redaktors. RouteWrite un RouteLab paliek atsevišķas vides. Praktisks uzdevums drīkst ietvert īsu atbildi vai apstiprinājumu, ja tas ir konkrētās darbības elements; tas nekļūst par rakstisko kartīti. RouteAction var būt lietojams arī citu moduļu kontekstā, piemēram, treniņā.

```mermaid
flowchart TD
    S[RouteMap Studio] -->|karte, KP, maršruts| G[RouteGo]
    A[RouteAction] -->|uzdevumi un noteikumi| G
    G -->|izdota distance| P[RoutePlay]
    A -->|praktiska darbība| P
    T[RouteTools] -->|atļautie instrumenti| P
    C[RouteCards] --> W[RouteWrite]
    L[RouteLab] -->|piešķirta darba rezultāts| M[RouteMaster]
    W -->|rakstiskais rezultāts| M
    P -->|praktiskais rezultāts| M
```

## 2. Mācību cikls (izvēles)

RouteLab: dalībnieks mācās, trenējas un sagatavo sev vingrinājumu piešķirtās piekļuves ietvaros. RouteWrite: izpilda rakstisku kartīti. RoutePlay: praktiski izmēģina prasmes dabā, izpilda distances un Action uzdevumus. RouteMaster var apkopot piešķirtās aktivitātes rezultātus. Katru posmu var izsniegt arī atsevišķi; obligātu secību nenosaka. Automātiska kartītes vai distances ģenerēšana no treniņa, pašizsniegšana un kombinētu ciklu orķestrēšana ir atsevišķi vēlāk saskaņojami uzlabojumi. Dalībnieka piekļuve pati par sevi nedod vadītāja izsniegšanas tiesības.

## 3. Pārņemšana, nevis pārrakstīšana

- Go izstrādes zarā PR 94 jau ir `apps/go/run/` (dalībnieka un izvietotāja skats, darbs bez tīkla), modelis, QR/saites/īsie kodi, GPS, atzīmes, finišs un rezultātu saņemšana. Skat. [aktuālo Go statusu](https://github.com/cadet-tools/RouteMaster/blob/claude/project-thread-ul0i95/docs/ROUTEGO-STATUS.md). Praktiska aprobācija vēl nepieciešama; RouteAction vieta sagatavota, bet integrācija nav pabeigta.
- Pēc Go aprobācijas izdalīt/pārlietot tikai dalībnieka praktiskās izpildes daļu, izvietotāja skatu atstāt Go. Neveidot otro distances, GPS, laika, QR, vērtēšanas, bezsaistes un rezultātu algoritmu. Vecais Go dalībnieka ceļš un agrāk izdotie QR/saites paliek darbspējīgi; migrācijas tehnika jāapstiprina atsevišķi.
- Izmantot esošo Go uzdevuma/rezultāta formātu un Action atsauces. Karte un noteikumi ir izdotās versijas; dalībnieka kopijā nav vadītāja datu un pareizo atbilžu. RouteMaster saņem vienu rezultātu ar esošo intake, nevis jaunu iesūtni. Praktiskās distances apmeklējums un uzdevuma vērtējums paliek atšķirīgi. Ja vēlāk paredz atsevišķu Action aktivitāti bez distances, izsniegšanas/rezultāta līgumu saskaņo pirms koda; tagad neievieš jaunu shēmu.
- Fiziskās darbības apliecināšana (piemēram, dalībnieka apstiprinājums vai vadītāja pārbaude, attēls, ja apstiprināts) nav automātisks pierādījums; iespējas un datu aizsardzības nosacījumi jāapstiprina. GPS nedrīkst automātiski ieskaitīt neizpildītu darbību.

## 4. Piekļuve, termiņi un licences

Dalībnieks izpilda saņemtu uzdevumu bez sava maksas konta. Vadītāja aktivitāšu sagatavošana, izsniegšana, grupu pārvaldība un rezultātu apkopošana nav pieejama caur dalībnieka režīmu. RouteLab piešķir kodu ar laikā ierobežotu piekļuvi (īpašnieka piemērs: 5 dienas), kura laikā dalībnieks var trenēties ar atļautajām funkcijām. Termiņa sākums, precīzs beigu brīdis, atkārtotas ieejas un termiņa pagarināšanas kārtība vēl jāsaskaņo; 5 dienas nav obligāts globāls noklusējums. Pēc termiņa jaunu darbu nesāk; iesākta darba un iesniegšanas kārtība jāapstiprina, saglabātie dati nepazūd. Bezmaksas brīvā treniņa apjoms un iespēja pašam izsniegt praktisku uzdevumu vēl nav apstiprināti. Skat. [ACCOUNTS-LICENSING.md](ACCOUNTS-LICENSING.md). Maksas kontrole vēl nav ieviesta.

## 5. Vēlākais uzdevums un pieņemšana

1. Izlasīt Go un Action aktuālos statusus, fiksēt aprobētos commit un engine.lock; koordinēt kopīgos līgumus. Sākt atsevišķā zarā tikai ar īpašnieka atļauju.
2. Saglabāt Go izdošanas plūsmu un rezultātus; pārnest dalībnieka izpildi uz RoutePlay ar savietojamu pāreju.
3. Iekļaut praktisko Action izpildi, saglabāšanu, atkārtojuma un nepabeigtas darbības loģiku. Pārbaudīt, ka dalībnieks neredz vadītāja funkcijas.
4. Iziet pilnu praktisku ceļu ar telefonu (QR/GPS, darbs bez tīkla, pārlāde, Action, finišs); viens iesniegums Master, vecie Go un Write uzdevumi darbojas. Neapvienot pirms aprobācijas un īpašnieka atļaujas.
5. Statusa dokuments un darba žurnāls katrā posmā: bāze, commit, faktiskie testi, atvērtais. Nemainīt citus zarus, testa vidi vai produkciju. Cikla un licencēšanas paplašinājumi pēc atsevišķa uzdevuma.
