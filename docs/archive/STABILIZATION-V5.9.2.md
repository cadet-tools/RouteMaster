> **Arhivēts 2026-12-25.** Vēsturisks dokuments, nevis pašreizējais norādījums. Aktuālie dokumenti: [saraksts](README.md).

# RouteMaster V5.9.2 — stabilizācijas pārskats (2026-12-19)

## Atrastās problēmas un cēloņi

| Problēma | Patiesais cēlonis | Labojums |
|---|---|---|
| «Notīrīt visus datus» jāspiež ~3 reizes | Lokāli viena dzēšana iztīrīja visu (pārbaudīts ar lietotāja kopiju). Google režīmā Drive šifrētā kopija palika; pēc atkārtotas pieslēgšanās jaunā, tukšā ierīce to klusi lejupielādēja (`sync`: mainīts pulkstenis, nav lokālu izmaiņu → `apply(newest)`). Atvērtas rīku cilnes turēja vecos datus atmiņā. | Logā skaidri: Drive kopija paliek un atgriezīsies. Atsevišķa izvēle «Dzēst arī Google Drive kopiju (visām ierīcēm)». Notīra arī sessionStorage. Citas cilnes saņem signālu, bloķē rakstīšanu un pārlādējas. |
| Dzēšanas logs Master izjaukts | Master vispārējie noteikumi `form{display:flex}` un `label{display:grid}` pārrakstīja RouteCheck loga režģi | Precīzi noteikumi `.danger-dialog`; struktūra kā RouteCheck |
| RouteCards nosaukums telefonā vertikāli | V5.9.0 atzīmēšanas rūtiņa uzlika trīs kolonnu režģi, kas pārrakstīja RouteCheck telefona vienas kolonnas izkārtojumu | Rūtiņa rindas kreisajā atkāpē; režģis nemainās |
| Redaktora pogas 320 px pa burtiem | RouteCheck telefona `flex:1` trīs pogām vienā rindā | Dabiskais platums, pārnese |
| Rezultātu tabulas planšetē pārplūst / vārdi pa zilbēm | RouteCheck `nowrap` virsrakstiem un saitēm; automātiskā zilšu dalīšana | Pārnese pa vārdiem, bez zilšu dalīšanas; plašā tabula ritinās savā rāmī |
| Mazi pieskāriena laukumi | posmu pogas, vērtēšanas birkas, vārdu saites, Master logo | ≥ 36–40 px telefonā |
| Nav skaidrs, kā saistās aktivitāte, kartīte, uzdevums | Atverot RouteCards no grupas, vienmēr tika izveidota jauna tukša kartīte; esošu no bibliotēkas izvēlēties nevarēja | Aktivitātes grupai soļi + «Dot grupai kartīti» (bibliotēka vai jauna) |
| Iepriekšējais pārplūšanas tests neredzēja saspiešanu | Mērīja tikai platumu; nogaidīja tikai 700 ms (mērīja ielādes ekrānu) | Jauns tests mēra teksta rindas, sabrukušus laukus, pārklāšanos, pieskāriena izmērus; gaida ielādi un stabilu DOM |

## Termini lietotnē

- **Aktivitāte** — apmācību pasākums; apvieno grupas, uzdevumus un rezultātus.
- **Kartīte** — atkārtoti izmantojama uzdevuma definīcija RouteCards bibliotēkā (saturs, atbildes, pielaides, vērtēšana).
- **Publicēts uzdevums** — kartīte, kas dota konkrētai grupai: sava nodarbība, QR, saite, īsais kods, laiks un rezultāti.
- **Rezultāts** — dalībnieka iesniegums un tā novērtējums.

Instruktora ceļš: Aktivitātes → jauna vai esoša → grupa → «Dot grupai kartīti» (bibliotēka/jauna) → RouteCards «Sākt»/«Rādīt uzdevuma QR» → QR/saite/īsais kods → Master «Saņemt darbus» → «Rezultāti» (detaļas, apstiprināšana, CSV) → «Pārkārtot» → «Arhivēt aktivitāti».

## Pārbaudīts automātiski

- `node baseline/routecheck/tests/run.cjs` — 162.
- `tests/module-flow.cjs` — 17 Chromium plūsmas, t.sk. jaunās: Drive dzēšana, viena darbība ar atvērtām cilnēm, aktivitātes plūsma, vizuālā kvalitāte.
- Vizuālais audits ar lietotāja kopiju (izolēts profils) un mākslīgi gariem nosaukumiem: 17 Master skati, 15 RouteCards un 15 RouteCheck skati, RouteWrite; 320/360/375/390/414/430/768/1024/1440/1920 px LV tumšā, 360/1366 EN gaišā — 0 atzīmju pēc labojumiem.
- Jaunie testi palaisti arī pret iepriekšējo versiju — tur tie krīt (pierāda, ka atrod sākotnējo kļūdu).

## Nav pārbaudīts (nav iespējams šajā vidē)

- Safari/WebKit dzinējs (lejupielāde bloķēta) — jāpārbauda tavā iPhone.
- Reāls Google konts un Drive starp tavu datoru un telefonu (vajadzīga tava parole).
- Fiziska kamera.

## Pārbaude tavā kontā (pēc publicēšanas)

1. Datorā: Dati un kopija → lejupielādē pilnu kopiju.
2. Telefonā un datorā pieslēdz to pašu Google kontu (mākonītis) → abos «Sinhronizēts».
3. Datorā izveido aktivitāti «Aprobācija», grupu, «Dot grupai kartīti» → esoša kartīte → «Sākt».
4. Telefonā atjauno RouteMaster → aktivitāte redzama.
5. Telefonā izmaini grupas nosaukumu → datorā pēc brīža redzams; ja abos maini vienlaikus bez interneta → jābūt paziņojumam par atšķirīgām versijām, nevis klusai pārrakstīšanai.
6. Datorā «Notīrīt visus datus» **bez** Drive izvēles → pēc pārlādes tukšs; pieslēdzies Google → dati atgriežas (tā tam jābūt).
7. Tikai ja vēlies: atkārto ar «Dzēst arī Google Drive kopiju» → pēc pieslēgšanās jāprasa izveidot jaunu sinhronizācijas paroli. Pēc tam atjauno no 1. soļa kopijas.

## Papildinājumi V5.9.3–V5.9.4 (publiskās vietnes pārbaude kā lietotājam)

- Atsevišķas kartītes QR skatā trūka «Rādīt īso kodu» → pievienots.
- Saglabāta Master saite bez darba vides izvēles → Master tagad prasa uzreiz.
- Master izvēlnē nogriezti moduļu nosaukumi ar horizontālu ritjoslu → pārnesas.
- Uzdevuma koda paskaidrojums «30 min, vienu reizi» → «~12 h visai grupai».
- Pilna ķēde ar īstu kartīti un īsto serveri publiskajā vietnē: publicēšana → īsais kods → RouteWrite atver pareizo uzdevumu. Dalībnieka iesniegšana un Master saņemšana pārbaudīta automātiski (module-flow), ne publiskajā vietnē.
