# Konti, organizācijas un licences: projekts apstiprināšanai

2027-01-02. **Statuss: APSTIPRINĀTS, uzbūvēts tikai testa vidē** (13. sadaļa); pārbaudes secība ir [LICENCE-APPROBATION](LICENCE-APPROBATION.md). Kopīgajā testa vidē jaunu darbu izveido un izdod ar licenci, izmēģinājumu vai beta piekļuvi. Publiskajā versijā nekā no tā nav, un ierobežojumus tur var ieslēgt tikai ar atsevišķu īpašnieka lēmumu. Organizācijas, cenas un automātiskus maksājumus pagaidām neievieš; 2., 3. un 4. sadaļā tie ir tikai kā vēlāka iespēja.

**Īpašnieka lēmums (2027-01-02):** RouteMaster un DRAYRAY ir pilnīgi neatkarīgi produkti. RouteMaster ir savs Worker, sava D1 datubāze, sava licencēšana un savs administratora panelis. Arhitektūras principi ir tie paši (**Cloudflare Worker + D1**, Google identitāte, parakstīta apliecība darbam bezsaistē, darba dati lietotāja Drive), bet kopīga koda, datubāzes, atslēgu vai izvietošanas nav.

**Īpašnieka lēmums (2027-01-02), vienkāršots modelis:** demonstrācija, pilns izmēģinājums, viena maksas licence visai RouteMaster saimei un atsevišķa beta piekļuve. Plāni ar dažādām funkcijām vai moduļiem netiek veidoti (aizstāj 2026-12-29 lēmumu par četriem plāniem), bet uzbūve tos vēlāk pieļauj.

**Prasību standarts:** [CADET.LV Accounts & Licensing Standard V1.1](CADET-ACCOUNTS-LICENSING-STANDARD.md), S01–S18, īpašnieka teksts. To nemaina; SHA-256 `7ba8a9d96c34b3179a3e9d1949fc0304cbb054a58171eceb5b695a327f0fad26`, tas pats abu produktu repozitorijos. Šis dokuments apraksta, kā to izpilda RouteMaster; atbilstība ir 13a, jautājumi īpašniekam 15. sadaļā.

## 1. Principi

1. **Dalībniekam licenci nekad nevajag.** RouteWrite, RouteGo, RoutePlay un RouteLab izdotie uzdevumi, QR, īsie kodi un rezultātu saites strādā bez konta, arī pēc vadītāja licences beigām.
2. **Datus nebloķē.** Bez licences vadītājs savus datus joprojām atver, saņem, pabeidz vērtēt, eksportē un sinhronizē. Apstājas tikai jauna darba sākšana un izdošana.
3. **Serverī nav darba datu.** Tur ir konts, organizācija, licence un žurnāls; nav dalībnieku, karšu, uzdevumu vai rezultātu.
4. **Visi sāk ar kontu:** pārejas perioda nav (īpašnieka lēmums 2027-01-02); agrākie dati ierīcē paliek.
5. Dzinēju un moduļus nepārbūvē: klientā ir viens fails `apps/licence/licence.js` un jautājums `routeLicence.may(…)` darbības sākumā.

## 2. Uzbūve

```mermaid
flowchart LR
  L[Vadītāja ierīce] -- Google ID marķieris --> W[Licenču Worker]
  W --> D[(D1)]
  W -- parakstīta apliecība, 5 dienas --> L
  L -- izdots uzdevums --> P[Dalībnieks bez konta]
  L <--> G[Lietotāja Google Drive]
  A[Administratora panelis] --> W
  W -. īslaicīga atļauja .-> S[Apps Script: kodi, iesūtnes]
```

| Daļa | Kas tā ir |
|---|---|
| Worker | `routemaster-licences-test` un `routemaster-licences`, atsevišķi no lapu Workers: lapas izvietošana licences neskar |
| D1 | `routemaster-licences-test` un `routemaster-licences`, jurisdikcija `eu`; numurētas migrācijas |
| Identitāte | Google ID marķieris. Worker pats pārbauda parakstu, `iss`, `aud` (tikai RouteMaster klienti) un termiņu. Google `sub` atrod RouteMaster kontu (tabula `identities`); ārpusē iziet tikai paša konta pastāvīgais ID |
| Sesija | Vadītājam marķieris, 1 stunda, tikai lapas atmiņā. Administratoram sīkfails (HttpOnly, SameSite=Strict), 8 stundas vai 60 minūtes bez darbības. Datubāzē ir tikai jaucējvērtība, tāpēc izrakstīšanās un «Beigt pārējās sesijas» to tiešām anulē |
| Apliecība | RS256, ar `kid` atslēgu maiņai. Privātā atslēga ir tikai Worker noslēpums |
| Panelis | RouteMaster Admin savā adresē `routemaster-admin-test.cadet-latvia.workers.dev`: mazs atsevišķs Worker, kas pieprasījumus padod licenču serverim, tāpēc moduļu izvietošana to neskar. `/licences/` kopīgajā adresē ir rezerves ieeja, līdz ieslēdz Cloudflare Access |
| Kods | Privātajā repozitorijā, mape `licences/` (`licences/README.md`); no pārējā tur neko nelieto |
| Adrese testā | Licenču serverim savas adreses nav. Lietotāja pieprasījumus tam padod kopīgā testa adrese (`/licences/v1/…`), administratora pieprasījumus tikai panelis |

## 3. Datu modelis

| Tabula | Galvenie lauki | Noteikums |
|---|---|---|
| `users` | `id`, `uid` (nejaušs pastāvīgs ID), `email`, `created_at`, `last_seen`, `blocked_at` | viens cilvēks, viens konts; e-pasts var mainīties |
| `identities` | `provider`, `subject`, `user_id` | pieslēgšanās veids pie konta; šodien tikai `google`. Viena identitāte pieder vienam kontam |
| `orgs` | `id`, `name`, `reg_no`, `contact_email`, `status` | |
| `org_members` | `org_id`, `user_id`, `role` | `owner`, `admin`, `leader`; vismaz viens `owner` |
| `org_invites` | `org_id`, `email`, `role`, `token_hash`, `expires_at`, `used_by` | vienreizējs; e-pasta domēns vien tiesības nedod |
| `licences` | `id`, `email`, `plan` (pagaidām vienmēr `full`), `user_id` **vai** `org_id`, `seats`, `kind`, `starts_at`, `ends_at`, `days`, `activated_at`, `paid_at`, `suspended_at`, `suspend_reason`, `code_id`, `revoked_at`, `note` | `kind`: `paid`, `free`, `discount`. Ir **vai nu** beigu datums (`ends_at`, arī beztermiņa), **vai** ilgums dienās (`days`), ko skaita no pirmās lietošanas; nekad abi |
| `admins` | `uid`, `email`, `bound_at` | administratora tiesības pieder Google kontam, nevis e-pastam |
| `sessions`, `tries` | jaucējvērtība, termiņš; mēģinājumu skaits minūtē | adreses un marķierus atklāti neglabā |
| `seats` | `licence_id`, `user_id`, `assigned_at`, `released_at` | aktīvās vietas nepārsniedz `seats`; pārbauda vienā transakcijā |
| `codes` | jaucējvērtība, pēdējās 4 zīmes, licences nosacījumi, `email`, `expires_at`, kas un kad izmantoja | vienreizējs; pašu kodu neglabā |
| `settings`, `signing_keys` | izmēģinājuma ilgums; publiskās atslēgas ar `kid` | maina panelī un izvietojot |
| `trials` | `user_id`, `started_at`, `ends_at` | viens izmēģinājums Google kontam; `users.trials_allowed` palielina tikai administrators |
| `beta_testers` | `id`, `user_id` (tukšs, līdz pirmo reizi pieslēdzas), `email`, `modules`, `features`, `revoked_at`, `revoke_reason`, `note`, `last_visit` | tikai statuss; nav licence (9. sadaļa) |
| `beta_access` | `tester_id`, `place` (`test`, `public`), `ends_at`, `suspended_at`, `revoked_at`, `reason` | katrai videi sava atļauja |
| `beta_feedback` | `id`, `tester_id`, `module`, `version`, `kind`, `text`, `status`, `reply`, `created_at` | bez darba datiem |
| `audit` | kas, ko, kad, iepriekš un tagad | tikai pievieno, nelabo |

**Pirmajā migrācijā ir tikai** `users`, `licences`, `trials` un `audit`. Beta tabulas pievieno otrā migrācija, kodus, identitātes un vides atļaujas piektā; organizācijas pievienos, kad tās ieviesīs.

**Stāvokli nerēķina ar roku ievadītā laukā**, bet no datumiem: atsaukta → beigusies → apturēta → vēl nav sākusies → aktīva. Ja der vairākas licences, spēkā ir tā, kas beidzas vēlāk.

## 4. Licences dzīves cikls

| Darbība | Kā |
|---|---|
| Izmēģinājums | Vadītājs pieslēdzas un nospiež «Sākt izmēģinājumu»; serveris neļauj otrreiz tam pašam Google kontam, arī ar citu e-pastu. Vēl vienu var atļaut tikai administrators |
| Piešķiršana | Administrators ieraksta Google e-pastu, arī pirms cilvēks pirmo reizi pieslēdzies; licence pati piesaistās kontam, atslēgu neievada. Termiņš: noteikts datums, **beztermiņa** vai **dienu skaits no pirmās aktivizācijas**. Ilgums sāk skaitīties, kad RouteMaster licenci pirmo reizi pieprasa, un nekad, kamēr vēl der cita licence |
| Aktivizācijas kods | Administrators izsniedz kodu ar tādu pašu termiņa izvēli, pēc vajadzības tikai vienam e-pastam. Panelis to parāda vienreiz. Vadītājs pieslēdzas un ievada to Iestatījumos → «Licence». Rodas parasta licence; otrs pieprasījums ar to pašu kodu neko nesāk no jauna |
| Apmaksa | Tikai administratora atzīme; funkcijas no tās nav atkarīgas |
| Termiņa maiņa | Administrators jebkurā laikā izvēlas citu datumu vai beztermiņa |
| Apturēšana | Ar iemeslu, līdz «Atsākt». Datumi nemainās un netiek pagarināti |
| Atsaukšana | `revoked_at` un iemesls. Tiešsaistē iedarbojas pie nākamās pārbaudes (ne vēlāk kā dienas laikā), bezsaistē ne vēlāk kā apliecības beigās |
| Vietas maiņa | Organizācijas administrators atbrīvo un piešķir; iepriekšējais vadītājs patur savus datus |
| Beigas | Brīdinājums 30, 7 un 1 dienu iepriekš. Licence beidzas noteiktajā brīdī, pēctermiņa nav (5. sadaļa) |

Norēķini ir ārpus sistēmas: sākumā rēķins un administratora atzīme. Automātiska pārdošana ir vēlāks, atsevišķs lēmums.

## 5. Piekļuves stāvokļi

Vadītājam vienmēr ir tieši viens no šiem stāvokļiem. Dalībnieku tie neskar.

| Stāvoklis | Kad | Ko var |
|---|---|---|
| **Demonstrācija** | Nav ne izmēģinājuma, ne licences; konts nav vajadzīgs | Apskatīt un izmēģināt visus moduļus ar gatavu izdomātu paraugu; instrumenti un mācību materiāli. Savu darbu nesaglabā, neizdod dalībniekiem un nesinhronizē |
| **Izmēģinājums** | Vadītājs pieslēdzas ar Google un sāk pats, vienreiz | **Viss**, bez ierobežojumiem, līdz termiņam |
| **Licence** | Personīga vai organizācijas vieta | **Viss**, visos RouteMaster saimes moduļos |
| **Licence gaida** | Sākuma datums vēl nav pienācis | Tas pats, kas «Licence beigusies» |
| **Licence apturēta**, **atsaukta** | Administratora lēmums | Tas pats, kas «Licence beigusies» |
| **Licence jāpārbauda** | Apliecība veca vai bojāta | Tas pats, līdz ierīce sazinās ar serveri |
| **Licence beigusies** | Beidzies izmēģinājums vai licence | Savi dati paliek: atvērt, saņemt jau izdotos darbus, pabeigt vērtēt, eksportēt, sinhronizēt. Jaunu darbu neizveido un neizdod |

Īpašnieka CADET kontam ir pilna piekļuve bez licences («Īpašnieks»); panelī tas pieslēdzas tāpat kā visi. Beta nav licences stāvoklis: tā ir atsevišķa piekļuve testa videi (9. sadaļa).

**Demonstrācija (īpašnieks apstiprināja 2027-01-02)** ir adresē `RouteMaster/demo/`: tās pašas lapas vēlreiz (`scripts/demo-site.mjs`), kurās pirms visa cita ielādējas `apps/licence/demo/space.js`. Tas lapai dod savu krātuvi (prefikss `route-demo:`; arī datubāzēm un slēdzenēm) un neļauj nekam atstāt ierīci: nav servera, Google, failu un bezsaistes kopijas. Paraugs (`sample-lv.json`, `sample-en.json`) ir izveidots ar īstajām moduļu funkcijām (`scripts/demo-sample.cjs`): nodarbība ar divām grupām, karte, kartīte, septiņi novērtēti darbi, RouteGo un RoutePlay distances, RouteLab uzdevums. Augšā vienmēr ir «DEMONSTRĀCIJA» ar pogām «Sākt izmēģinājumu», «Sākt no jauna», «Beigt». Beidzot vai pēc 24 stundām paraugs pazūd; vadītāja dati tajā pašā pārlūkā paliek neskarti (`tests/demo.cjs`).

**Ieeja.** RouteMaster sākumā ir tikai «Pieslēgties ar Google» un demonstrācija; «Turpināt lokāli» nav. Darba vidē ielaiž tikai ar licenci, izmēģinājumu, īpašnieka vai beta piekļuvi; konts, kam tie **bija** (beigusies, apturēta, atsaukta), atver savus datus bez jauna darba. Konts, kam nekad nav bijis ne licences, ne izmēģinājuma, paliek pie ieejas: izmēģinājums, kods vai demonstrācija. To pašu prasa visas vadītāja lapas (RouteCards, RouteCheck, RouteMap, RouteGo, RouteLab), arī atverot tiešu adresi.

**Dati pieder kontam (īpašnieka lēmums 2027-01-02).** Ierīces darbam ir īpašnieka atzīme `route-suite:license:owner` (pastāvīgais `uid`; beta testētājam tas pats). Ja tajā pašā pārlūkā ienāk cits konts, iepriekšējā konta darbs, Drive piesaiste un sinhronizācijas stāvokļi tiek noglabāti datubāzē `route-suite-accounts` un atgriežas, kad tas konts pieslēdzas; jaunais konts sāk tukšs. Vispirms uzraksta un pārbauda kopiju, tikai tad iztīra; aprautu maiņu pabeidz nākamajā ieejā (`card.js`, `settle`; tests `licence.cjs`, daļa `owners`). Agrāks darbs bez atzīmes pieder pirmajam kontam, kas ienāk. Kopijas fails nes to pašu atzīmi un citā kontā neatjaunojas; failu bez atzīmes (no publiskās versijas) pieņem. «Notīrīt visus datus» citu kontu darbu nedzēš. Karšu attēli paliek kopīgajā ierīces krātuvē, bet bez projekta tos neredz. **Robeža:** tā ir aizsardzība lietošanā, ne šifrēšana: pārlūka kods ir atklāts, un prasmīgs cilvēks ierīces pārbaudes var apiet; īso kodu un pastkastīti bez derīgas atļaujas serveris nedod nevienam. Cits pieteikšanās veids (paša rīka konts) vēlāk būs vēl viena rinda tabulā `identities`.

**Kam dati jau ir.** Agrāks darbs licenci nedod: pieslēdzas ar Google un sāk izmēģinājumu vai lieto licenci. Dati paliek un ir eksportējami. Demonstrācijā esošus datus nepārslēdz.

**Kartes avota uzraksti** paliek visiem, kā tagad. Iespēja tos izslēgt bija paredzēta atceltajam plānam; vieta kodā (`routeMapParticipant.marks({ texts })`) paliek.

### Kā vēlāk pievienot plānus, neko nepārbūvējot

- Katra darbība, kas prasa licenci, jau no sākuma jautā vienā vietā: `routeLicence.may('go.issue')` (pārējās: `activity.new`, `card.new`, `card.issue`, `map.new`, `map.issue`, `go.new`, `lab.issue`). Šodien atbilde ir atkarīga tikai no stāvokļa.
- Apliecībā ir `plan: "full"` un `features: ["*"]`. Plāns ar mazāku apjomu būtu cits saraksts tajā pašā laukā; klients, apliecības formāts un jau izdotās licences nemainās.
- Datubāzē lauks `plan` jau ir. Plānu tabulu pieliktu ar vienu migrāciju.
- Tagad neveido ne plānu tabulu, ne paneli, ne salīdzināšanas lapu.

## 6. Pārbaude servera pusē un tās robeža

RouteMaster ir statiska lapa: pārlūkā veiktu pārbaudi tehniski zinošs cilvēks var apiet, turklāt repozitorijs ir publisks. Tāpēc ir trīs līmeņi:

| Līmenis | Kas pārbauda | Ko aizsargā |
|---|---|---|
| A. Serveris | Worker | licence, vietas, izmēģinājumi, kodi, panelis |
| B. Servera pakalpojums | Licenču serveris dod atļauju, īso kodu serveris to pārbauda pirms **jaunas** iesūtnes vai jauna uzdevuma īsā koda | attālināta izdošana; apiet nevar |
| C. Ierīce | `routeLicence.may(feature)` pēc parakstītas apliecības | lokālās funkcijas; godīgam lietotājam |

**Atļauja (L5, uzbūvēts testā).** `POST /v1/ticket` atdod `beigas.nejaušs.paraksts` (HMAC-SHA256): derīga līdz 5 dienām un ne ilgāk par licenci, bez ziņām par personu. **Robeža:** jau izdotu atļauju atsaukt nevar, tāpēc pēc licences apturēšanas vai atsaukšanas ierīce bez jaunas pārbaudes vēl līdz 5 dienām var izdot īso kodu; pēc pārbaudes ierīce atļauju izdzēš. Ierīce to atjauno reizi dienā, tāpēc licenču servera pārtraukums nodarbību neaptur. Atslēgu kopīgā testa vide saņem tikai caur iekšēju piesaisti (`TICKETS`, ieeja `Server`). Pārbauda `Code.gs` V13: **bez atslēgas tas strādā tieši kā V12**, tāpēc publiskajā serverī nekas nemainās. Atļauju nekad neprasa dalībnieka pieprasījumiem, darbu saņemšanai, vērtēšanai, rezultātu saitēm un jau izdotiem kodiem; bez tās joprojām strādā QR un garā saite. Demonstrācija serveri neizmanto.

Ja C līmeņa funkciju vajag aizsargāt stingrāk, tā jāpārceļ uz serveri vai kods jāpiegādā tikai licencētajiem. Tas ir liels darbs un pasliktina darbu bezsaistē; pagaidām neiesaku.

## 7. Darbs bezsaistē

Apliecība: `{iss, aud:"routemaster", env, sub, state, owner, plan, features, licence, starts, ends, iat, exp}`, galvenē `kid`.

- `exp` ir **5 dienas** (īpašnieka lēmums 2027-01-02; standarts S15 atļauj līdz 30), bet nekad ilgāk par licenci vai izmēģinājumu. `env` ir vide: testa apliecību publiskais serveris nepieņem un otrādi. Tiešsaistē to atjauno klusi reizi dienā: ierīce derīgo apliecību apmaina pret jaunu, tāpēc nav jāpieslēdzas no jauna un anulēšanu redz dienas laikā.
- Bez interneta jaunu darbu var veidot un izdot 5 dienas no pēdējās pārbaudes; termiņš redzams kartē «Konts un licence» («Bez interneta»). Pēc tam dati atveras, bet jaunam darbam vienreiz vajag internetu; pārbaude notiek pati, tiklīdz tas ir. Tas pats attiecas uz agrāk izsniegtām 30 dienu apliecībām. Pārtraukumā līdz 30 dienām nav jāpieslēdzas no jauna: serveris veco apliecību apmaina pret šodienas stāvokli.
- Glabājas `route-suite:license:v1`, tikai šajā ierīcē: nav Drive, kopijā, uzdevumos un saitēs.
- **Agrāk izsniegtas apliecības** (ar 14 dienu pēctermiņu): jaunais klients pēctermiņu neņem vērā un apliecību tiešsaistē uzreiz apmaina. Atlikušā robeža: ierīce ar **veco lapu un bez interneta** to var lietot līdz vecās apliecības beigām. Tas attiecas tikai uz testa vidi; publiski apliecību nav bijis.
- **Atslēgas maiņa:** jaunas apliecības paraksta ar jauno atslēgu, vecās vēl 31 dienu der; nozagtu atslēgu (`REVOKED_KEYS`) serveris noraida uzreiz.
- **Apturēšana un atsaukšana** ierīcē bez interneta stājas spēkā, kad tā atkal sazinās ar serveri, vēlākais apliecības beigās (līdz 5 dienām).
- **Ja licenču serveris nav pieejams, strādā pēdējā derīgā apliecība.** Servera kļūda nekad nenozīmē «licences nav».
- Pulksteņa atgriešanu pamana pēc pēdējā redzētā laika; tad lūdz pieslēgties, nevis bloķē uzreiz.
- Lokālais režīms paliek: ar derīgu apliecību datus var glabāt tikai šajā ierīcē. Google konts vajadzīgs izmēģinājuma vai licences saņemšanai; Drive atļauju tam neprasa. Ja lieto abus, tiem jābūt vienam Google kontam: Drive piedāvā licences kontu, un citu konta pāri tajā pašā pārlūka profilā nepieņem. Bez konta ir demonstrācija.

## 8. Administratora panelis

- **RouteMaster Admin** sadaļas: Pārskats (skaitļi no datubāzes), Lietotāji (meklēšana, statusi, lietotāja kartīte), Licences (piešķirt ar datumiem, dienām vai beztermiņa; kodi; apmaksa; apturēt, atsākt, atsaukt ar iemeslu), Beta testētāji, Atsauksmes, Žurnāls (nelabojams), Iestatījumi (sesijas, drošība, izmēģinājuma ilgums, rezerves kopijas). Pārskatā arī lietojums pa mēnešiem.
- **Tiesības** pārbauda serveris katrā pieprasījumā: sesija datubāzē, konts administratoru tabulā, pieprasījums no paneļa lapas, ierobežojums (30 pieslēgšanās minūtē no adreses, 240 darbības kontam). Ierobežojumu skaita datubāze, jo Cloudflare `ratelimits` īstajā vidē neko neierobežoja.
- **Cloudflare Access** ar autentifikatoru: ieslēgts, serveris to pārbauda katrā pieprasījumā (8a. sadaļa). Skar tikai administratora adresi.
- **Rezerves kopijas:** katru nakti uz otru datubāzi, ar īstu atjaunošanu trešajā un rindu salīdzināšanu; 35 dienas un katra mēneša pirmā gadu.
- **Organizācijas administrators** (vēlāk): savi vadītāji, uzaicinājumi, vietas, termiņš. Vadītāju darba datus neredz.
- Latviski un angliski, datorā un telefonā. Anulēšanai un vietu samazināšanai ir apstiprinājums.

API: `POST /v1/session`, `GET /v1/me`, `POST /v1/certificate`, `/v1/renew`, `/v1/trial`, `/v1/code`, `/v1/ticket`, `/v1/config`, `/v1/keys`, `/v1/out`, `/v1/admin/…`; vēlāk `/v1/org/…`.

## 8a. Paneļa aizsardzība ar Cloudflare Access (CONTROL)

Īsumā: Cloudflare jautā kontu un autentifikatora kodu, licenču serveris to pārbauda vēlreiz un pats izlemj par tiesībām. Otrreiz Google neprasa. Tehniski: privātais repozitorijs, `licences/README.md`.

| Pārbaude | Automātiski | Īpašnieks |
|---|---|---|
| Bez Cloudflare pieslēgšanās | Īstajā adresē: lapa, faili un visi API ceļi apstājas pie Access ar pareizo lietotni (`live.mjs`) | – |
| Neatļauts konts | Ar imitētu Access: 403; kopā ar administratora Access parasta lietotāja Google konts neder | Īstu citu kontu: gaida |
| Derīga MFA | Ar imitētu Access: atveras ar vienu pieslēgšanos | MFA un Access ieeja pārbaudīta 2027-01-02; panelis pēc jaunās būves: gaida |
| Cloudflare un produkta identitāte nesakrīt | Abos virzienos 403 | – |
| Nederīgs, svešs, beidzies, vēl nederīgs, cita tipa vai citas lietotnes marķieris | 403 visiem ceļiem | – |
| Beigusies sesija, izrakstīšanās, atkārtota pieslēgšanās | Vecais sīkfails un tas pats Access marķieris vairs neder; jauna pieslēgšanās der | 2027-01-02 atrada kļūdu: «Izrakstīties» apstājās ar `google is not defined`. Izlabots; atkārtota pārbaude gaida |
| Izrakstīšanās bez Google skripta un «Atpakaļ» | Serveris sesiju dzēš, atveras Cloudflare izrakstīšanās, «Atpakaļ» un «Uz priekšu» datus nerāda, vecais sīkfails neder arī pēc jaunas Access pieslēgšanās; pārlūka atmiņā saglabāta lapa vispirms jautā serverim (`panel.cjs`, bez labojuma krīt) | Gaida |
| Tieši API pieprasījumi un cita adrese | Kopīgajā adresē paneļa API slēgts arī ar frāzi un viltotām galvenēm; licenču serverim savas adreses nav (`smoke.mjs`) | – |
| Lietotāji, beta, dalībnieki | Strādā kā iepriekš (`admin.test.mjs`, kopīgās vides testi) | Kopā ar pārējo aprobāciju |

Privātais Google konts ir parasts lietotājs: administratora tiesību tam nav. CADET kontam RouteMaster paliek pilna piekļuve bez licences, un parastai lietošanai Access neprasa.

## 9. Beta testētāji

Īpašnieka prasība (2027-01-02). **Beta statuss nav licence:** tas ir citās tabulās. Beta testētājam publiskajā versijā var nebūt licences, un maksājošs lietotājs testa vidē bez beta piekļuves netiek. Viena beigas vai anulēšana otru neskar.

| Prasība | Risinājums |
|---|---|
| Individuāla piekļuve | Administrators ieraksta Google e-pastu. Pirmajā pieslēgšanās reizē piekļuvi piesaista konta `sub`; pēc tam e-pasta maiņa to nesabojā un cits konts to nepārņem. Katram savs ieraksts, nevis kopīga frāze |
| Vides | Testa un publiskā atļauja ir atsevišķas, katrai savs termiņš un stāvoklis (aktīva, apturēta, beigusies, atsaukta). Testētāja statuss viens pats neko neatver. Publiskās vides atļauju pagaidām tikai pieraksta (15. sadaļa, 1. jautājums) |
| Termiņš | Katrai atļaujai savs, pagarināms; vienmēr ar beigām |
| Atļautie moduļi | Saraksts pa vienam: RouteMap Studio, RouteCards un RouteCheck, RouteGo, RoutePlay, RouteLab, RouteTools, RouteDemo, V2. Worker neatļauto moduļu lapas neizsniedz; izvēlnē tie nav redzami |
| Jaunās funkcijas | Nosauktas pazīmes (`feature`), ko administrators ieslēdz atsevišķam testētājam vai visiem. Bez pazīmes funkcija nav redzama. Publiskajā versijā beta pazīmes nedarbojas |
| Sākums | Testētājam viss sākas RouteMaster, kā parastam lietotājam. Visu moduļu saraksts (sākumlapa) ir tikai frāzei |
| Piekļuve testa videi | Testa Worker pirms lapas izsniegšanas pārbauda Google identitāti un beta ierakstu. Aizstāj šodienas kopīgo piekļuves frāzi; tā paliek automātiskajiem testiem un īpašniekam |
| Atsauksmes | Poga «TESTI · ATSAUKSME» katrā lapā (`/licences/beta`): kļūda, ierosinājums vai jautājums. Moduli izvēlas no saraksta; versija un ierīces veids pievienojas paši. Ne vairāk kā 50 dienā. Testētājs redz savu atsauksmju stāvokli un atbildi |
| Anulēšana | Poga panelī ar iemeslu. Serveris stāvokli pārbauda katrā lapas ielādē, tāpēc nākamā lapa vairs neatveras; atvērtas lapas failus beidz dot 30 sekunžu laikā. Ko ierīce jau saglabājusi darbam bez interneta, no servera atsaukt nevar |

**Panelis, sadaļa «Beta».** Testētāju saraksts ar termiņu, moduļiem un pēdējo apmeklējumu; pievienot, pagarināt, mainīt moduļus un funkcijas, anulēt; atsauksmes ar filtru pēc moduļa un stāvokļa (jauna, pieņemta, izlabota, noraidīta). Visas darbības nonāk žurnālā.

**Dalībnieki testā.** Izdotajā saitē un QR ir parakstīta atļauja (`?ieeja=…`, `test-env/pass.mjs`), tāpēc dalībniekam neprasa ne frāzi, ne kontu. Tā atver tikai dalībnieka lapas (RouteWrite, RouteGo izpildi, RoutePlay, RouteLab) un to failus, der 30 līdz 37 dienas un adresē pēc atvēršanas nav redzama. Atļauja ir kopīga testa videi, nevis viena testētāja uzdevumam: anulējot testētāju, viņa jau izdotās saites turpina darboties. Publiskajās saitēs nekas nemainās.

**Uzbūvēts (B1 un B2):** ieeja ar Google kontu, termiņš, moduļi, atsauksmes ar atbildēm, anulēšana, žurnāls; saites dalībniekiem bez frāzes; 14 dienas saviem datiem pēc termiņa; brīdinājums 7 dienas iepriekš; «TESTI · ATSAUKSME» katra moduļa augšā. Kopīgā frāze strādā kā līdz šim un atver visu. Moduļa ierobežojums attiecas uz testa vides lapām, nevis datiem. Testa pastkasti testētājs neredz. Jauno funkciju saraksts pagaidām ir tukšs.

**Dati.**

- Testa Worker, D1 un Drive mape ir savas; publiskās vides datus tās nelasa. Drive nodalīšana jau ir izstrādāta ([GOOGLE-SYNC](GOOGLE-SYNC.md), 1a).
- Automātiskas datu pārnešanas starp vidēm nav. Ko testētājs izveido testā, tur arī paliek.
- Kad termiņš beidzas, 14 dienas vēl var atvērt un eksportēt savus datus; anulēšana piekļuvi slēdz uzreiz. Šifrētā kopija paliek testētāja Drive.
- Atsauksmē lūdz nerakstīt īstus vārdus. Ekrānattēlu pirmajā posmā nav, jo tajos var būt personas dati. Atsauksmi publiskajā GitHub žurnālā neievieto automātiski.

API: `/v1/beta/me`, `/v1/beta/feedback`, `/v1/admin/beta/…`.

## 10. Drošība un privātums

- CORS tikai zināmajām adresēm; ātruma ierobežojums kodiem un sesijai; visi vaicājumi ar parametriem.
- Noslēpumi tikai Cloudflare: parakstīšanas atslēga, HMAC noslēpums, administratoru saraksts. Repozitorijs ir publisks, tāpēc licenču servera kods var būt tajā vai privātā repozitorijā (14. sadaļa).
- Neglabā IP adreses, ierīces pazīmes, dalībnieku datus.
- Lietotājs var saņemt un izdzēst savu kontu; grāmatvedībai vajadzīgo glabā atsevišķi. Pirms ieslēgšanas jāatjauno privātuma politika un noteikumi.
- D1 atjaunošana uz jebkuru brīdi: 30 dienas (maksas plāns); papildus nedēļas eksports.

## 11. Testa un produkcijas vide, izmaksas

| | Tests | Produkcija |
|---|---|---|
| Worker, D1 | `routemaster-licences-test` | `routemaster-licences` |
| Google klients | tas pats RouteMaster klients; testa Worker pieņem tikai testa adresi | tas pats; pieņem tikai publisko adresi |
| Parakstīšanas atslēga | sava; produkcija to nepieņem | sava |
| Izvietošana | no integrācijas zara | tikai ar īpašnieka atļauju |
| Slēdzis `ROUTE_LICENCES` | `enforce` kopīgajā testa vidē | izslēgts līdz īpašnieka vārdam |

Cloudflare Workers Paid ir 5 USD mēnesī kontam; tajā ietilpst 25 miljardi lasītu un 50 miljoni rakstītu rindu un 5 GB ([cenas](https://developers.cloudflare.com/d1/platform/pricing/)). Šim apjomam papildu izmaksas nav gaidāmas.

## 12. Neatkarība no DRAYRAY

| Daļa | RouteMaster |
|---|---|
| Kods, izvietošana, versijas | savs; DRAYRAY kodu neimportē un neizsauc |
| Worker, D1, noslēpumi, parakstīšanas atslēga | savi, arī tad, ja abi produkti ir vienā Cloudflare kontā |
| Google klients, lietotāji, organizācijas, licences | savi; viena produkta licence otrā neko nenozīmē |
| Panelis | savs, tikai RouteMaster datiem |

Viena produkta kļūda, apturēšana vai pārbūve otru neskar.

**Nākotnes iespēja, tagad neko nebūvē.** Ja vajadzēs kopīgu administrēšanu, to var uzlikt virsū: atsevišķs panelis izsauc katra produkta administratora API ar katra produkta savām tiesībām. Tam pietiek, ka RouteMaster API ir ar versiju (`/v1/admin/…`) un dokumentēts. Datubāzes un licences paliek katram savas.

## 13. Ieviešana

| Posms | Saturs | Stāvoklis |
|---|---|---|
| L1 | Worker, D1, identitāte, licences, izmēģinājumi, apliecība; tikai testā | UZBŪVĒTS |
| L2 | RouteMaster Admin savā adresē ar septiņām sadaļām, sesijas, `sub` piesaiste, ierobežojumi, rezerves kopijas ar atjaunošanas pārbaudi | UZBŪVĒTS, izvietots |
| L3a | Kartīte «Licence» RouteMaster iestatījumos (`apps/licence/card.js`, `ROUTE_LICENCES=1`): stāvoklis, izmēģinājuma sākšana. Neko neierobežo | UZBŪVĒTS |
| L3b | Demonstrācija savā adresē; `routeLicence.may(…)` visos moduļos; `ROUTE_LICENCES=enforce` tikai kopīgajā testa vidē | UZBŪVĒTS |
| B1 | Beta testētāji (9. sadaļa) | UZBŪVĒTS |
| B2 | Izdota saite dalībniekam bez frāzes; 14 dienas datu eksportam pēc termiņa; brīdinājums 7 dienas iepriekš; «Atsauksme» moduļos | UZBŪVĒTS |
| L4 | Organizācijas, uzaicinājumi, vietas | pagaidām neievieš |
| L5 | Īso kodu servera atļauja, `Code.gs` V13 (6. sadaļa); publiskais serveris paliek V12 | UZBŪVĒTS |
| L6 | Ieslēgšana publiskajā vidē | atsevišķs īpašnieka lēmums |

Atgriešanās: būve ar `ROUTE_LICENCES=1` (tikai rāda stāvokli) atver visas funkcijas bez jaunas lapas versijas; darba datus licences neskar.

## 13a. Atbilstība standartam V1.2 (S01–S18)

Standarta fails: SHA-256 `82634c1ea8a8915377e8628102191b80d0f05b829202b9d9c10cee2edc4cf85a` (UTF-8, LF).

Atbildīgais visiem punktiem: Studio aģents (kopīgās integrācijas koordinators). Zars `integration/2027-01`; licenču serveris privātajā repozitorijā tajā pašā zarā, commit `5aa2251`; RouteMaster `8426bfc`, versija 5.19.736, dzinējs 0.43.0. Testi: visi moduļi, izvietošana un tiešsaiste [53312058911](https://github.com/cadet-tools/RouteMaster/actions/runs/53312058911), pilnā regresija [53312066611](https://github.com/cadet-tools/RouteMaster/actions/runs/53312066611), licenču serveris un panelis (privātā darbplūsma 53314057577) izdevās. **Izvietots tikai testa vidē; publiski nekas nav publicēts.** Aprobācijas statuss visiem punktiem: gaida īpašnieku ([secība](LICENCE-APPROBATION.md)).

Stāvokļi no S18: *automātiski pārbaudīts* ir ar īstu servera kodu un datubāzi; *pārbaudīts ar imitāciju* nozīmē, ka Google, Drive vai Access ir imitēts.

| S | Projekta prasība | Stāvoklis | Kas ir un ar ko pārbaudīts | Atlikušais risks |
|---|---|---|---|---|
| S01 | 1., 14. | realizēts | Agrākie lēmumi paliek, mainīts tikai V1.2 nosauktais; pretrunu nav | |
| S02 | 2., 12. | automātiski pārbaudīts, izvietots testā | Savs Worker, D1, API, panelis, atslēgas; `env` apliecībā | Publiskās vides licenču servera vēl nav |
| S03 | L1 | automātiski pārbaudīts, izvietots testā | Pastāvīgs `uid`, tabula `identities`; migrācija 0005 ar veciem datiem (`admin.test.mjs`), cits Google konts ar to pašu e-pastu neko nepārņem | |
| S04 | L3a | pārbaudīts ar imitāciju | Ieeja tikai ar kontu; kartīte «Konts un licence» (konts, statuss, termiņš, izmēģinājums, maiņa, izrakstīšanās); viens Google konts licencei un Drive, Drive atļauju prasa atsevišķi (`licence.cjs`, daļas states un drive); katram kontam savi dati tajā pašā pārlūkā (daļa owners). Bez derīgām tiesībām darba vidē neielaiž no nevienas adreses; veci dati un importēta kopija tiesības nedod, sveša konta kopija neatveras (daļas others, entry, owners) | Divi īsti konti vienā ierīcē: pārbauda īpašnieks |
| S05 | 14. | automātiski pārbaudīts, izvietots testā | CADET kontam pilna piekļuve bez licences; panelis prasa savu pieslēgšanos; cits administrators ir parasts lietotājs | Ar īsto CADET kontu pārbauda īpašnieks |
| S06 | L2 | automātiski pārbaudīts, izvietots testā | Visas sadaļas, arī izmēģinājumu noteikumi un lietojums pa mēnešiem; konta izvēlne, izrakstīšanās, sesiju anulēšana serverī, žurnāls (`admin.test.mjs`, `panel.cjs`, `live.mjs`) | Lietošanu ar īsto CADET kontu pārbauda īpašnieks |
| S07 | L2, 8a. | automātiski pārbaudīts, izvietots testā, gaida aprobāciju | Access ar autentifikatoru ieslēdzis un tā pieslēgšanos pārbaudījis īpašnieks. Serveris katrā pieprasījumā pārbauda Access parakstu, izdevēju, AUD, tipu un termiņu, tad mūsu sesiju un to, ka abās pusēs ir tas pats administrators | Vai lietots autentifikators, marķierī dokumentēti neredz: MFA garantē Cloudflare politika. Jauno panelī ieeju pēc īstas MFA vēl pārbauda īpašnieks |
| S08 | L1, kodi | automātiski pārbaudīts, izvietots testā | Kontam, pēc e-pasta iepriekš, ar kodu; maksas, bezmaksas, atlaides; apmaksas atzīme; apturēt, atsākt, atsaukt. Kods: vienreiz, atomāri, atkārtojums neko nemaina, tikai jaucējvērtība, 10 mēģinājumi stundā | |
| S09 | L1 | automātiski pārbaudīts, izvietots testā | Datumi no–līdz, dienas no pirmās lietošanas, beztermiņa tikai ar skaidru izvēli; aktivizācijas datums vienreiz | |
| S10 | L1, L3a | automātiski pārbaudīts, izvietots testā | Visi astoņi stāvokļi serverī, panelī un RouteMaster | |
| S11 | L3b, izmēģinājumi | automātiski pārbaudīts, izvietots testā | Ilgumu (1–365 dienas, noklusējums 30) maina Iestatījumos; sāktie nemainās; papildu izmēģinājums un pagarinājums personai. Demonstrācija nodalīta (`demo.cjs`) | Jauns Google konts var sākt jaunu izmēģinājumu (15. sadaļa) |
| S12 | B1, B2 | automātiski pārbaudīts, izvietots testā | Divas neatkarīgas atļaujas; moduļi un atsauksmes saglabāti; katra vide pieņem tikai savu (`licences.test.mjs`, `beta-entry.cjs`, `walk.mjs`) | Publiskās vides panelis būs ar tās licenču serveri |
| S13 | B2, 1. | automātiski pārbaudīts, izvietots testā | Dalībnieku lapas licenci neielādē; izdotā saite atveras bez frāzes un pēc licences beigām | Īsts telefons |
| S14 | 4., 5. | automātiski pārbaudīts, izvietots testā | Pēctermiņa nav serverī, klientā, panelī un testos; brīdinājumi 30, 7, 1; 14 dienas beta eksportam saglabātas. 90 dienu pārejas perioda nav, kā prasa V1.2; eksports un Drive pēc beigām strādā | |
| S15 | L1, L5, 7. | automātiski pārbaudīts, izvietots testā | Apliecība 5 dienas un ≤ termiņš; atslēgu maiņa; vecās apliecības apmaina; atļauju robeža 6. sadaļā | Ierīce bez interneta atsaukšanu uzzina vēlāk (līdz 5 dienām) |
| S16 | L2 | automātiski pārbaudīts, izvietots testā | Nakts kopija citā datubāzē ar īstu atjaunošanu; pirms 0005 kopija īstajā D1 izveidota, atjaunota un salīdzināta; neizdevusies kopija redzama Pārskatā | Pirmā nakts kopija (01:17 UTC) vēl nav bijusi; konta dzēšanas poga, kas iztīra arī kopijas, jāuzbūvē pirms publiskas ieslēgšanas |
| S17 | 13. | automātiski pārbaudīts | Visu moduļu testi, pilnā regresija, testi izvietotajā vidē ([WORK-LOG](WORK-LOG.md)) | Īsts Google, Drive, panelis pēc īstas MFA un telefoni: tikai īpašnieks |
| S18 | AGENTS, HANDOVER | realizēts | V1.2 saglabāts nemainīts. DRYRAY zaros 2027-01-02 GitHub vēl redzama V1.1 (`7ba8a9d9…`); kad DRYRAY aģents V1.2 iesūtīs, jāsalīdzina kontrolsumma (RouteMaster aģents DRYRAY nemaina) | Īpašnieka vārds un CADET e-pasts failā ir publiskā repozitorijā |

Atsevišķa CONTROL faila RouteMaster nav: šo lomu pilda šī tabula, [WORK-LOG](WORK-LOG.md), [APROBACIJA-KOPIGA](APROBACIJA-KOPIGA.md) un `handover/integration.json`.

## 14. Īpašnieka lēmumi (2027-01-02)

| Jautājums | Lēmums |
|---|---|
| Demonstrācija | Gatavs paraugs; savu darbu nesaglabā un neizdod |
| Izmēģinājums | 30 dienas ar visām funkcijām, vienreiz Google kontam; atkārtot var tikai ar administratora atļauju |
| Licences termiņš | Administrators nosaka brīvi, arī beztermiņa |
| Pēc licences beigām | Drive sinhronizācija saviem datiem paliek |
| Esošie lietotāji | Pārejas perioda nav, visi sāk no jauna ar kontu (2027-01-02; aizstāj 90 dienu pāreju) |
| Servera kods | Privātā repozitorijā |
| Beta atsauksmes | Panelī, bez e-pasta |
| Cena, organizācijas, automātiski maksājumi | Pagaidām neievieš |
| **Licences beigas (jaunākais lēmums)** | 14 dienu pēctermiņu atceļ; licence beidzas noteiktajā datumā, brīdinājumi 30, 7 un 1 dienu iepriekš. Izdarīts |
| Aktivizācijas kodi | Trešais veids, kā piešķirt licenci, blakus kontam un e-pastam |
| Izmēģinājuma ilgums | 30 dienas pēc noklusējuma, maina administrators |
| Beta | Testa un publiskās vides piekļuvi piešķir atsevišķi |
| Īpašnieka CADET konts | Pilna piekļuve bez licences |
| Vienotais standarts | V1.2 ir spēkā; tekstu maina tikai īpašnieks |
| Bezsaiste | 5 dienas, nevis 30 |
| Dati un konts | Dati pieder kontam; ar jaunu kontu iepriekšējā konta darbu turpināt nevar |
| Publiskā beta | Beta paredzēta arī publiskajai videi; to piešķir publiskās vides panelī, kad tā licenču serveris būs |
| Konta dzēšana | Poga, kas iztīra arī kopijas, jāuzbūvē pirms publiskas ieslēgšanas |
| Apturēta licence | Izmēģinājumu sākt nedrīkst |
| Izmēģinājuma reižu limits | Nevajag |
| Brīdinājums par beigām | Tikai RouteMaster, citos moduļos ne |

Atsevišķs lēmums vēl vajadzīgs tikai pirms ierobežojumu ieslēgšanas (L6) un pirms jebkā publiskajā vidē.

## 15. Jautājumi īpašniekam

**Atvērtu jautājumu nav** (pārskatīts 2027-01-02 pēc standarta V1.2).

- 1.–5. un 7. jautājums: atbildēti, 14. sadaļa.
- 6. jautājums (90 dienu pāreja S14 tekstā): atrisina standarts V1.2.
- 8. jautājums (izmēģinājumus skaitīt arī pa ierīcēm, kā DRYRAY L50): **neievieš**. Standarts to neprasa, V1.2 uzdevums liek nepievienot jaunus nosacījumus, un divi skolotāji vienā datorā traucētu viens otram. Paliek viens izmēģinājums Google kontam. Zināmā robeža: cilvēks ar jaunu Google kontu var sākt jaunu izmēģinājumu, bet iepriekšējā konta darbus tajā neturpina.

Pirms publiskas ieslēgšanas vajadzēs atsevišķu īpašnieka atļauju (L6) un konta dzēšanas pogu (14. sadaļa).
