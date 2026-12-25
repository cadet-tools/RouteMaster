> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# Route ekosistēmas 0. posma pārskats

## Avots un prototips

| Ieraksts | Versija |
|---|---|
| RouteCheck avots | `cadet-tools/RouteCheck`, `main`, 6.26.5 |
| Fiksētais RouteCheck Git identifikators | `4969ffee90601851870cb1a04d401e49491310bf` |
| Pilnā salīdzināšanas kopija | `baseline/routecheck/`, 88 avota repozitorijā uzskaitīti faili |
| RouteMaster prototipa Git identifikators | `c4685771641aa2bd2509fc0d968fd1066154a30e` |
| Prototipa arhīva zars | `archive/routemaster-prototips` |

Salīdzināšanas kopija izveidota ar `git archive` no norādītā RouteCheck Git ieraksta. Tajā ir pirmkods, resursi, dokumentācija un testi. Publiskā repozitorija avotu nolasīja atsevišķā darba kopijā. Pārlūka profili un nodarbību dati kopēšanā netika izmantoti.

RouteCheck pārskatā izskatīti `AGENTS.md`, `CHANGELOG.md`, arhitektūras, testēšanas, lietošanas, Drive un drošības dokumentācija, skriptu ielādes secība un galvenās izpildes, pārbaudes un glabāšanas funkcijas. Pašreizējā lietotne ir kopīga skriptu čaula ar cieši saistītu darba stāvokli un QR maršrutiem. Dalībnieka skata atdalīšana sākas ar šo atkarību izdalīšanu un esošā ieraksta, laika, QR, bloķēšanas un glabāšanas noteikumu saglabāšanu.

RouteMaster prototipā visi skati atveras vienā lapā ar fragmentu adresēm un izmanto vienas izcelsmes lokālo glabātuvi. Tas demonstrē publicēšanu, vienas atbildes iesniegšanu, salīdzināšanu un gala apstiprinājumu. Pilnās RouteCheck izpildes, pārbaudes un drošo pakotņu funkcijas ir fiksētajā kopijā.

## 0. posma pārbaudes

| Pārbaude | Iznākums |
|---|---|
| Fiksētā avota koka salīdzinājums ar salīdzināšanas kopiju | Visi 88 faili sakrita baitos |
| Automātiskie testi avota darba kopijā | 162 pārbaudes sekmīgas |
| Automātiskie testi salīdzināšanas kopijā | 162 pārbaudes sekmīgas |
| Chromium avota un kopijas salīdzinājums | Vienādi izdevās publicēt, iesniegt šifrētu darbu, noraidīt dublikātu, aprēķināt 100 % un atvērt dalībnieka rezultātu |
| Testa nodalīšana | Atsevišķas loopback tīmekļa izcelsmes uz portiem 3037 un 3036. Vadītāja un dalībnieka skati pārbaudīti atsevišķos pārlūka kontekstos ar izdomātiem datiem |
| Fiziskas kameras un divu fizisku ierīču pārbaude | Paredzēta 1.–3. posma pieņemšanā |

Testu komandas no RouteMaster saknes:

```sh
node baseline/routecheck/tests/run.cjs
find baseline/routecheck/js -name '*.js' -exec node --check {} \;
```

Pārlūka pārbaudei palaid abas koda kopijas uz atšķirīgiem lokāliem portiem. Vadītājs publicē izdomātu kartīti vietējā darba vidē. Dalībnieka konteksts atver uzdevuma saiti, pabeidz pamācību un nosūta iesnieguma saiti. Vadītāja konteksts importē saiti divreiz un atver ģenerēto rezultāta saiti dalībnieka kontekstā. Salīdzini importa iznākumus, punktus un dalībnieka rezultāta skatu abām versijām.

## Matrica turpmākajai pieņemšanai

| Jāpārbauda | Kurā posmā |
|---|---|
| Uzdevuma saite no RouteCards atver konkrēto uzdevumu RouteWrite citā fiziskā ierīcē, saglabā progresu un pieņem agrāku versiju testu QR | 1.–2. |
| Pamācība, laiks, bloķēšana, incidents, atbloķēšana, labošanas termiņi un noraidīts neatbilstošs QR | 1.–3. |
| Šifrēts iesniegums, fiziska sērijveida skenēšana, dublikāts, nederīgs uzdevuma kods un gala rezultāta QR | 2.–3. |
| Pārkārtojums saistīts ar sākotnējo mēģinājumu, rezultāti pēc pārlādes un rezerves kopijas atjaunošana | 2.–4. |
| Tiešā saite, neatļautas lomas un importa noraidīšana, apstiprinātais gala vērtējums ar izsekojamu redakciju | 4. |
| LV/EN, gaišā un tumšā tēma, tālrunis un dators, bezsaistes piekļuve un katra eksporta formāts | Katrā attiecīgajā posmā |
| Publiskās RouteCheck versijas nodalīšana, glabātuves vārdtelpas un servisa darbinieku tvērumi | Pirms mēģinājuma izvietot jaunās vides |

Skatīt [funkciju inventarizāciju](MIGRATION-INVENTORY.md), [arhitektūru un datu apmaiņu](ARCHITECTURE-V5.0-V5.13.md) un [pārnešanas plānu](MIGRATION-PLAN.md).
