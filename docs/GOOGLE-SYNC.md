# Google sinhronizācija: pieslēgšana, pārbaude, robežas

Kopīgā testa adrese: <https://routemaster-integration-tests.cadet-latvia.workers.dev>. Kā sinhronizācija uzbūvēta: [ARCHITECTURE](ARCHITECTURE.md), 8. sadaļa. Kods: `apps/master/sync.js`, `merge.js`, `backup.js`.

**Īpašnieka lēmums (2027-01-02).** Atsevišķu Google projektu neveido. Kopīgā testa adrese lieto esošo RouteMaster OAuth klientu, CADET Google kontu, savu Drive mapi un savu sinhronizācijas paroli.

**Stāvoklis.** Viss ir pārbaudīts ar imitētu Google. 1. sadaļu īpašnieks ir izpildījis (2027-01-02, projekts «In production»), un Google testa adresi pieņem. Ar īstu kontu: **NAV PĀRBAUDĪTS**, notiek 2. sadaļa.

## 1. Google Cloud konsole (īpašnieks, ap 3 minūtēm)

**Vispirms** testa adresē lapas apakšā pārbaudi versiju: jābūt vismaz 5.19.702. Vecāka versija Drive kopijas vēl nenodala; tad pārlādē lapu.

1. Atver <https://console.cloud.google.com/auth/clients> un augšā izvēlies projektu, kurā ir publiskā RouteMaster klients. Tā Client ID sākas ar `675664221954-`.
2. Atver šo **Web application** klientu. Sadaļā **Authorized JavaScript origins** → **Add URI**, tieši tā, bez slīpsvītras beigās:

   `https://routemaster-integration-tests.cadet-latvia.workers.dev`

   Esošās adreses neizdzēs, «Authorized redirect URIs» nemaini → **Save**.
3. **Audience**: ja statuss ir **Testing**, CADET kontam jābūt sarakstā **Test users**. Ja ir **In production**, nekas nav jādara.

Citas atļaujas, atslēgas vai API nav jāmaina, un man nekas nav jāsūta. Google izmaiņas var sākt darboties pēc dažām minūtēm līdz dažām stundām. Avots: [klienti](https://support.google.com/cloud/answer/15549257).

## 1a. Kā testa un publiskie dati ir nodalīti

Abas versijas lieto vienu Google lietotnes slēpto Drive krātuvi, tāpēc nodalīšana ir kodā un nav atkarīga no paroles:

| Aizsardzība | Ko tā nozīmē |
|---|---|
| Sava mape | `RouteMasterTest-integration-folder`; failus ārpus tās testa vide nelasa. Mape ir slēptajā krātuvē, tāpēc «Mans disks» to nerāda |
| Citi failu nosaukumi | Tests: `RouteMasterTest-integration-v1-…`. Publiskā, arī jau izdotā 5.18.0, atlasa tikai precīzu `RouteMaster-v1-…`, tāpēc testa failus neredz, neraksta un nedzēš |
| Nosaukums ir šifrēšanas daļa | Arī pārsauktu vai pārkopētu failu otra puse nevar atvērt ar to pašu kontu un paroli |
| Būves pārbaude | Ja kopīgajai adresei nav savas Drive vietas (`ROUTE_DRIVE_SPACE`), būve apstājas un netiek izvietota |
| Vecā RouteCheck kopija | Testa vidē tās ielāde no Drive ir izslēgta, jo tajā ir īstie dati |
| Pārlūka dati | Katrai adresei savi |

Pārbauda `tests/drive-space.cjs`, arī pret īstu 5.18.0 būvi: viens konts, viena parole, četras ierīces, pārsaukts fails un Drive kopiju dzēšana abās pusēs.

**Ko kods nevar novērst:**

- Google konta iestatījumos «Delete hidden app data» vai RouteMaster piekļuves noņemšana attiecas uz **abām** vidēm reizē. Testa kopiju dzēs tikai pašā RouteMaster.
- Publiskās vides `.routebackup` failu var ar roku atjaunot testā. To nedari.
- Atsevišķā Studio testa adrese `routemaster-tests` pēc 2026-12-24 lēmuma joprojām lieto **publisko** kopiju. Šajā pārbaudē ar CADET kontu tur nepieslēdzies.

**Ja neizdodas**

| Ko redzi | Cēlonis |
|---|---|
| Google logā `origin_mismatch` | 2. solī adrese nav tieši tāda vai izmaiņa vēl nav stājusies spēkā |
| Google logā `access_denied` | Konts nav 3. soļa sarakstā |
| «Atļauj … piekļuvi lietotnes datiem» | Piekrišanas logā nav atzīmēta Drive atļauja |
| «Nepareiza parole» | Sinhronizācijas parole nav Google parole; to izdomā pirmajā ierīcē |

## 2. Pārbaude datorā un telefonā (īpašnieks, ap 20 minūtēm)

Adrese abās ierīcēs: <https://routemaster-integration-tests.cadet-latvia.workers.dev/RouteMaster/>. Tikai izdomāti dati. Parasts pārlūka logs, ne inkognito. Ja kāds solis neizdodas, pieraksti tā numuru un ziņu ekrānā un turpini ar nākamo.

**A. Dators: pirmā pieslēgšanās**

| Nr. | Dari | Jābūt |
|---|---|---|
| A1 | Atver adresi, apskati lapas apakšu | Versija 5.19.730 vai jaunāka |
| A2 | Sākumā «Pieslēgties ar Google» → CADET konts. Tad Iestatījumi → «Google Drive» → «Turpināt ar Google» → tas pats konts → atļauj piekļuvi lietotnes datiem | Zaļa piezīme «Testa vide: šeit ir sava Drive kopija» |
| A3 | Apskati paroles logu | **«Izveido RouteMaster sinhronizācijas paroli» un divi lauki.** Ja prasa tikai esošo paroli («Ievadi…»), neturpini un ziņo: tas nozīmētu, ka kopija jau ir |
| A4 | Izdomā paroli, vismaz 12 zīmes, citu nekā publiskajā; atzīmē «Atcerēties mani šajā ierīcē» → «Sākt sinhronizāciju» | Atveras pārskats. Ja parādās jautājums par paziņojumiem, «Vēlāk» |
| A5 | Izvēlne → Grupas | **Saraksts ir tukšs**: nav publiskās vides grupu |

**B. Dators → telefons**

| Nr. | Dari | Jābūt |
|---|---|---|
| B1 | Datorā: Grupas → Jauna grupa «PĀRBAUDE PC» → Pievienot | Grupa sarakstā; mākonītis augšā «Sinhronizēts» |
| B2 | Datorā izveido vienu kartīti RouteCards un tiešsaistes karti RouteMap Studio; ja ir laiks, arī RouteGo distanci | Saglabājas kā parasti |
| B3 | Telefonā: tā pati adrese, tas pats konts; Drive pieslēdz kā A2 solī | Prasa **ievadīt** esošo paroli, viens lauks |
| B4 | Ievadi A4 paroli → «Sākt sinhronizāciju» | Redzama «PĀRBAUDE PC», kartīte un karte; tās atveras |

**C. Telefons → dators**

| Nr. | Dari | Jābūt |
|---|---|---|
| C1 | Telefonā pievieno grupu «PĀRBAUDE TEL» | Datorā tā parādās pati, parasti pusminūtes laikā |

**D. Bez tīkla**

| Nr. | Dari | Jābūt |
|---|---|---|
| D1 | Telefonā lidojuma režīms, lapu neaizver; pievieno grupu «BEZ TĪKLA» | Mākonītis: «Bezsaistē. Izmaiņas ir šajā ierīcē.» |
| D2 | Tikmēr datorā pievieno grupu «TIKMĒR PC»; tad telefonā ieslēdz tīklu | Abās ierīcēs ir abas grupas |

**E. Viens ieraksts mainīts abās ierīcēs**

| Nr. | Dari | Jābūt |
|---|---|---|
| E1 | Telefonā lidojuma režīms; «PĀRBAUDE PC» pārdēvē par «NO TELEFONA» | Saglabāts telefonā |
| E2 | Datorā to pašu grupu pārdēvē par «NO DATORA»; sagaidi «Sinhronizēts» | |
| E3 | Telefonā ieslēdz tīklu; atver Iestatījumi → Google Drive | «Vajadzīga tava izvēle», redzami abi nosaukumi |
| E4 | «Paturēt šīs ierīces variantu» | Abās ierīcēs «NO TELEFONA»; pārējās grupas palikušas |
| E5 | Telefonā: Iestatījumi → Google Drive → «Iepriekšējās versijas» | Ir vismaz viena versija ar pogu «Atjaunot»; spiest nav obligāti |

**F. Atkārtota atvēršana**

| Nr. | Dari | Jābūt |
|---|---|---|
| F1 | Datorā aizver cilni un atver adresi vēlreiz; pieslēdzies ar Google | Sinhronizācijas paroli neprasa, dati ir vietā |
| F2 | Telefonā atver Studio karti, kam bija attēls no datora (ja tādu veidoji) | Prasa «Pievienot failu vēlreiz»: karšu attēli Drive netiek likti |

**G. Publiskā vide paliek atsevišķa.** Dari datorā atsevišķā pārlūka profilā.

| Nr. | Dari | Jābūt |
|---|---|---|
| G1 | Atver publisko RouteMaster un pieslēdz to pašu CADET kontu | Ja kontam publiskās kopijas nebija, prasa izveidot paroli: **tad nospied atpakaļ un neveido**. Ja bija, prasa publisko paroli |
| G2 | Ja pieslēdzies: Grupas | Nav nevienas «PĀRBAUDE…» grupas; publiskie dati ir kā bija |

**Pēc pārbaudes** neko nedzēs Google konta iestatījumos: tas skar abas vides (1a). Testa grupas var palikt.

**Ko atsūtīt:** nostrādājušo soļu numuri un tie, kas neizdevās, ar ziņu ekrānā. Paroli, e-pastu un ekrānattēlus ar tiem publiskajā žurnālā neliec.

## 3. Kas sinhronizējas

| Modulis | Drive un pilnajā kopijā | Paliek ierīcē |
|---|---|---|
| RouteMaster | grupas, dalībnieki, aktivitātes, gala vērtējumi, iesūtnes atslēgas, paziņojumi, izskats, valoda | filtri, cilnes stāvoklis |
| RouteCards, RouteCheck | kartītes, veidnes, izdotie uzdevumi, sākumi, darbi, rezultāti, incidenti | – |
| RouteMap Studio | projekti, publicētās versijas, **savi noteicēji un drukas profili (jauns)** | attēli un PDF |
| RouteGo, RoutePlay | distances, izdotās versijas, sagataves, rezultāti, izvietošana | dalībnieka sāktais darbs |
| RouteLab | izdotie darbi ar atslēgām, rezultāti, profili, piekļuves kodi | uzdevumu attēli, dalībnieka darbs |
| RouteTools, RouteDemo, ceļvedis, mācības | – | viss: tie ir ierīces iestatījumi, nevis darba dati |
| Virtual Compass V2 | – | viss; atsevišķa lietotne |
| RouteWrite | nekad | dalībnieka melnraksts |

Dati pirms sūtīšanas ir šifrēti ierīcē; paroli atjaunot nevar. Bez Google viss strādā lokāli kā līdz šim, un Apps Script serveris ar sinhronizāciju nav saistīts.

## 4. Pārbaudīts ar imitētu Google

`tests/drive-space.cjs` (testa un publiskās vides nodalīšana), `sync-modules.cjs` (visi moduļi, dators un telefons), `sync-devices.cjs`, `notices-devices.cjs`, `drive-sync.cjs`, `sync-merge.cjs`.

| Joma | Rezultāts |
|---|---|
| Visu moduļu dati no datora telefonā | STRĀDĀ |
| Bezsaiste abās ierīcēs, dažādi moduļi | STRĀDĀ, nekas nepazūd |
| Viens ieraksts mainīts abās ierīcēs | STRĀDĀ, jautā vadītājam |
| Atjaunošana no iepriekšējām versijām | STRĀDĀ |
| Kartes fails otrā ierīcē | IZLABOTS: telefonā kalibrēšanas logs aizsedza pogu «Pievienot failu vēlreiz»; der arī `.routemap` no datora |
| Atvērta Studio vai RouteGo cilne pēc sinhronizācijas | IZLABOTS: vecā cilne varēja pārrakstīt citas ierīces izmaiņu ar to pašu redakcijas numuru |
| Savi noteicēji un drukas profili | IZLABOTS: agrāk palika vienā ierīcē |
| Pāreja no publiskās 5.18.0 | STRĀDĀ: dati pāriet, arī vecajā ierīcē vēlāk pievienotais |
| Google nav atļauts vai API izslēgts | IZLABOTS: saprotams iemesls |

## 5. Zināmās robežas

- **5.18.0 kopā ar jauno versiju vienā Google projektā.** Kad jaunā versija ir ierakstījusi jaunu moduļu datus, 5.18.0 pārtrauc sinhronizēt un rāda «Nepareiza parole vai bojāta kopija». Dati nepazūd, un pēc ierīces atjaunināšanas apvienojas. Tāpēc publicējot visas vadītāja ierīces atjaunina vienā reizē. Turpmākās versijas šādā gadījumā lūgs atjaunināt lapu.
- **Atgriežot vecāku būvi** kopīgajā adresē: 5.19.682 un vecākas lietotu publisko Drive kopiju, tāpēc pēc adreses atļaušanas tās tur vairs neizvieto ([INTEGRATION-PLAN](INTEGRATION-PLAN.md)).
- **Karšu attēli un PDF** Drive netiek likti (īpašnieka pieņemta robeža, [APROBACIJA](APROBACIJA.md)). Ja to maina: šifrēts fails ar nosaukumu pēc kontrolsummas, atsevišķi no darba datiem; lejupielādē, atverot karti; izmēru un vietu rāda pirms augšupielādes. Tas ir atsevišķs darbs pēc īpašnieka lēmuma.
- Pārlūka vieta vadītāja datiem ir ap 5 MB vienai adresei. Ja tās nepietiek, sinhronizācija apstājas ar paziņojumu un iepriekšējie dati paliek.
- Google pieslēgums ilgst ap stundu; pēc tam vajag vienu klikšķi.
- Ja lietotni atvieno Google konta iestatījumos vai izdzēš tās datus, Drive kopija pazūd. Ierīcēs dati paliek.
