# Google sinhronizācija: pieslēgšana, pārbaude, robežas

Kopīgā testa adrese: <https://routemaster-integration-tests.cadet-latvia.workers.dev>. Kā sinhronizācija uzbūvēta: [ARCHITECTURE](ARCHITECTURE.md), 8. sadaļa. Kods: `apps/master/sync.js`, `merge.js`, `backup.js`.

**Īpašnieka lēmums (2027-01-02).** Atsevišķu Google projektu neveido. Kopīgā testa adrese lieto esošo RouteMaster OAuth klientu, CADET Google kontu, savu Drive mapi un savu sinhronizācijas paroli.

**Stāvoklis.** Viss ir pārbaudīts ar imitētu Google. Ar īstu Google: **BLOĶĒTS**, līdz īpašnieks izpilda 1. sadaļu.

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

## 2. Pārbaude datorā un telefonā (īpašnieks, ap 15 minūtēm)

Lieto tikai izdomātus datus.

1. Dators: iestatījumi → «Google Drive», jābūt zaļajai piezīmei «Testa vide: šeit ir sava Drive kopija». Pieslēdz CADET kontu. Jāprasa **izveidot** jaunu paroli (vismaz 12 zīmes; ne tā pati, kas publiskajā). Ja prasa esošo paroli, apstājies un raksti man. Tad «Sinhronizēts», un grupu saraksts ir tukšs.
2. Dators: izveido grupu, aktivitāti, kartīti, tiešsaistes karti Studio, RouteGo distanci un RouteLab darbu.
3. Telefons: tā pati adrese, tas pats Google konts un parole → viss no 2. soļa ir redzams un atveras.
4. Telefons: pārdēvē grupu un pieņem vienu darbu → datorā pēc pusminūtes tas pats.
5. Bezsaiste: telefonam lidojuma režīms, pievieno grupu; datorā pievieno citu. Ieslēdz tīklu → abās ierīcēs ir abas.
6. Konflikts: bezsaistē abās ierīcēs pārdēvē vienu un to pašu grupu → ierīce jautā, kuru paturēt; pārējais paliek.
7. Kartes fails: datorā Studio izveido karti no attēla. Telefonā karte ir, bet prasa failu → «Pievienot failu vēlreiz».
8. Publiskā vide: atver publisko RouteMaster ar savu kontu. Testa grupu tur nedrīkst būt.
9. Atjaunošana: iestatījumi → Google Drive → «Iepriekšējās versijas» → «Atjaunot» (saraksts rodas pēc 6. soļa).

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
