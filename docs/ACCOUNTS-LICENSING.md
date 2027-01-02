# Konti, organizācijas un licences: projekts apstiprināšanai

2027-01-02. **Statuss: APSTIPRINĀTS, uzbūvēts tikai testa vidē** (13. sadaļa); pārbaudes secība ir [LICENCE-APPROBATION](LICENCE-APPROBATION.md). Kopīgajā testa vidē jaunu darbu izveido un izdod ar licenci, izmēģinājumu, pārejas periodu vai beta piekļuvi. Publiskajā versijā nekā no tā nav, un ierobežojumus tur var ieslēgt tikai ar atsevišķu īpašnieka lēmumu. Organizācijas, cenas un automātiskus maksājumus pagaidām neievieš; 2., 3. un 4. sadaļā tie ir tikai kā vēlāka iespēja.

**Īpašnieka lēmums (2027-01-02):** RouteMaster un DRAYRAY ir pilnīgi neatkarīgi produkti. RouteMaster ir savs Worker, sava D1 datubāze, sava licencēšana un savs administratora panelis. Arhitektūras principi ir tie paši (**Cloudflare Worker + D1**, Google identitāte, parakstīta apliecība darbam bezsaistē, darba dati lietotāja Drive), bet kopīga koda, datubāzes, atslēgu vai izvietošanas nav.

**Īpašnieka lēmums (2027-01-02), vienkāršots modelis:** demonstrācija, pilns izmēģinājums, viena maksas licence visai RouteMaster saimei un atsevišķa beta piekļuve. Plāni ar dažādām funkcijām vai moduļiem netiek veidoti (aizstāj 2026-12-29 lēmumu par četriem plāniem), bet uzbūve tos vēlāk pieļauj.

## 1. Principi

1. **Dalībniekam licenci nekad nevajag.** RouteWrite, RouteGo, RoutePlay un RouteLab izdotie uzdevumi, QR, īsie kodi un rezultātu saites strādā bez konta, arī pēc vadītāja licences beigām.
2. **Datus nebloķē.** Bez licences vadītājs savus datus joprojām atver, saņem, pabeidz vērtēt, eksportē un sinhronizē. Apstājas tikai jauna darba sākšana un izdošana.
3. **Serverī nav darba datu.** Tur ir konts, organizācija, licence un žurnāls; nav dalībnieku, karšu, uzdevumu vai rezultātu.
4. **Kas šodien ir bez maksas, to klusi neatņem:** paziņojums un pārejas periods.
5. Dzinēju un moduļus nepārbūvē: klientā ir viens fails `apps/licence/licence.js` un jautājums `routeLicence.may(…)` darbības sākumā.

## 2. Uzbūve

```mermaid
flowchart LR
  L[Vadītāja ierīce] -- Google ID marķieris --> W[Licenču Worker]
  W --> D[(D1)]
  W -- parakstīta apliecība, 30 dienas --> L
  L -- izdots uzdevums --> P[Dalībnieks bez konta]
  L <--> G[Lietotāja Google Drive]
  A[Administratora panelis] --> W
  W -. īslaicīga atļauja .-> S[Apps Script: kodi, iesūtnes]
```

| Daļa | Kas tā ir |
|---|---|
| Worker | `routemaster-licences-test` un `routemaster-licences`, atsevišķi no lapu Workers: lapas izvietošana licences neskar |
| D1 | `routemaster-licences-test` un `routemaster-licences`, jurisdikcija `eu`; numurētas migrācijas |
| Identitāte | Google ID marķieris. Worker pats pārbauda parakstu, `iss`, `aud` (tikai RouteMaster klienti) un termiņu. Lietotāju pazīst pēc `sub`, nevis e-pasta |
| Sesija | Vadītājam marķieris, 1 stunda, tikai lapas atmiņā. Administratoram sīkfails (HttpOnly, SameSite=Strict), 8 stundas vai 60 minūtes bez darbības. Datubāzē ir tikai jaucējvērtība, tāpēc izrakstīšanās un «Beigt pārējās sesijas» to tiešām anulē |
| Apliecība | RS256, ar `kid` atslēgu maiņai. Privātā atslēga ir tikai Worker noslēpums |
| Panelis | RouteMaster Admin savā adresē `routemaster-admin-test.cadet-latvia.workers.dev`: mazs atsevišķs Worker, kas pieprasījumus padod licenču serverim, tāpēc moduļu izvietošana to neskar. `/licences/` kopīgajā adresē ir rezerves ieeja, līdz ieslēdz Cloudflare Access |
| Kods | Privātajā repozitorijā, mape `licences/` (`licences/README.md`); no pārējā tur neko nelieto |
| Adrese testā | Licenču serverim savas adreses nav. Lietotāja pieprasījumus tam padod kopīgā testa adrese (`/licences/v1/…`), administratora pieprasījumus tikai panelis |

## 3. Datu modelis

| Tabula | Galvenie lauki | Noteikums |
|---|---|---|
| `users` | `id`, `google_sub` (unikāls), `email`, `created_at`, `last_seen`, `blocked_at` | viens cilvēks, viens konts |
| `orgs` | `id`, `name`, `reg_no`, `contact_email`, `status` | |
| `org_members` | `org_id`, `user_id`, `role` | `owner`, `admin`, `leader`; vismaz viens `owner` |
| `org_invites` | `org_id`, `email`, `role`, `token_hash`, `expires_at`, `used_by` | vienreizējs; e-pasta domēns vien tiesības nedod |
| `licences` | `id`, `email`, `plan` (pagaidām vienmēr `full`), `user_id` **vai** `org_id`, `seats`, `kind`, `starts_at`, `ends_at`, `days`, `activated_at`, `revoked_at`, `note` | `kind`: `paid`, `free`, `discount`. Ir **vai nu** beigu datums (`ends_at`, arī beztermiņa), **vai** ilgums dienās (`days`), ko skaita no pirmās lietošanas; nekad abi |
| `admins` | `google_sub`, `email`, `bound_at` | administratora tiesības pieder Google kontam, nevis e-pastam |
| `sessions`, `tries` | jaucējvērtība, termiņš; mēģinājumu skaits minūtē | adreses un marķierus atklāti neglabā |
| `seats` | `licence_id`, `user_id`, `assigned_at`, `released_at` | aktīvās vietas nepārsniedz `seats`; pārbauda vienā transakcijā |
| `codes` | `code_hash`, licences nosacījumi, `expires_at`, `used_by`, `used_at` | vienreizējs; glabā tikai jaucējvērtību |
| `trials` | `user_id`, `started_at`, `ends_at` | viens izmēģinājums Google kontam; `users.trials_allowed` palielina tikai administrators |
| `beta_testers` | `id`, `user_id` (tukšs, līdz pirmo reizi pieslēdzas), `email`, `modules`, `features`, `ends_at`, `revoked_at`, `revoke_reason`, `note`, `last_visit` | tikai testa datubāzē; nav licence (9. sadaļa) |
| `beta_feedback` | `id`, `tester_id`, `module`, `version`, `kind`, `text`, `status`, `reply`, `created_at` | bez darba datiem |
| `audit` | kas, ko, kad, iepriekš un tagad | tikai pievieno, nelabo |

**Pirmajā migrācijā ir tikai** `users`, `licences`, `trials` un `audit`. Beta tabulas pievieno otrā migrācija; organizācijas un kodus pievienos, kad tos ieviesīs.

**Stāvokli nerēķina ar roku ievadītā laukā**, bet no datumiem: atsaukta → vēl nav sākusies → aktīva → pēctermiņš → beigusies. Ja der vairākas licences, spēkā ir tā, kas beidzas vēlāk.

## 4. Licences dzīves cikls

| Darbība | Kā |
|---|---|
| Izmēģinājums | Vadītājs pieslēdzas un nospiež «Sākt izmēģinājumu»; serveris neļauj otrreiz tam pašam Google kontam, arī ar citu e-pastu. Vēl vienu var atļaut tikai administrators |
| Piešķiršana | Administrators ieraksta Google e-pastu, arī pirms cilvēks pirmo reizi pieslēdzies; licence pati piesaistās kontam, atslēgu neievada. Termiņš: noteikts datums, **beztermiņa** vai **dienu skaits no pirmās aktivizācijas**. Ilgums sāk skaitīties, kad RouteMaster licenci pirmo reizi pieprasa, un nekad, kamēr vēl der cita licence |
| Termiņa maiņa | Administrators jebkurā laikā izvēlas citu datumu vai beztermiņa |
| Anulēšana | `revoked_at` un iemesls. Tiešsaistē iedarbojas pie nākamās pārbaudes (ne vēlāk kā dienas laikā), bezsaistē ne vēlāk kā apliecības beigās |
| Vietas maiņa | Organizācijas administrators atbrīvo un piešķir; iepriekšējais vadītājs patur savus datus |
| Beigas | Brīdinājums 30, 7 un 1 dienu iepriekš, tad pēctermiņš, tad «Licence beigusies» (5. sadaļa) |

Norēķini ir ārpus sistēmas: sākumā rēķins un administratora atzīme. Automātiska pārdošana ir vēlāks, atsevišķs lēmums.

## 5. Piekļuves stāvokļi

Vadītājam vienmēr ir tieši viens no šiem stāvokļiem. Dalībnieku tie neskar.

| Stāvoklis | Kad | Ko var |
|---|---|---|
| **Demonstrācija** | Nav ne izmēģinājuma, ne licences; konts nav vajadzīgs | Apskatīt un izmēģināt visus moduļus ar gatavu izdomātu paraugu; instrumenti un mācību materiāli. Savu darbu nesaglabā, neizdod dalībniekiem un nesinhronizē |
| **Izmēģinājums** | Vadītājs pieslēdzas ar Google un sāk pats, vienreiz | **Viss**, bez ierobežojumiem, līdz termiņam |
| **Licence** | Personīga vai organizācijas vieta | **Viss**, visos RouteMaster saimes moduļos |
| **Licence beigusies** | Beidzies izmēģinājums vai licence un pēctermiņš | Savi dati paliek: atvērt, saņemt jau izdotos darbus, pabeigt vērtēt, eksportēt, sinhronizēt. Jaunu darbu neizveido un neizdod |

Beta nav piektais stāvoklis: tā ir atsevišķa piekļuve testa videi (9. sadaļa).

**Demonstrācija (īpašnieks apstiprināja 2027-01-02)** ir adresē `RouteMaster/demo/`: tās pašas lapas vēlreiz (`scripts/demo-site.mjs`), kurās pirms visa cita ielādējas `apps/licence/demo/space.js`. Tas lapai dod savu krātuvi (prefikss `route-demo:`; arī datubāzēm un slēdzenēm) un neļauj nekam atstāt ierīci: nav servera, Google, failu un bezsaistes kopijas. Paraugs (`sample-lv.json`, `sample-en.json`) ir izveidots ar īstajām moduļu funkcijām (`scripts/demo-sample.cjs`): nodarbība ar divām grupām, karte, kartīte, septiņi novērtēti darbi, RouteGo un RoutePlay distances, RouteLab uzdevums. Augšā vienmēr ir «DEMONSTRĀCIJA» ar pogām «Sākt izmēģinājumu», «Sākt no jauna», «Beigt». Beidzot vai pēc 24 stundām paraugs pazūd; vadītāja dati tajā pašā pārlūkā paliek neskarti (`tests/demo.cjs`).

**Kam dati jau ir.** Kas lietotni lieto jau šodien, pēc ieslēgšanas saņem pārejas periodu ar visām funkcijām, tad izvēlas izmēģinājumu vai licenci. Demonstrācijā esošus datus nepārslēdz.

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

**Atļauja (L5, uzbūvēts testā).** `POST /v1/ticket` atdod `beigas.nejaušs.paraksts` (HMAC-SHA256): derīga līdz 7 dienām un ne ilgāk par licenci, bez ziņām par personu. Ierīce to atjauno reizi dienā, tāpēc licenču servera pārtraukums nodarbību neaptur. Atslēgu kopīgā testa vide saņem tikai caur iekšēju piesaisti (`TICKETS`, ieeja `Server`). Pārbauda `Code.gs` V13: **bez atslēgas tas strādā tieši kā V12**, tāpēc publiskajā serverī nekas nemainās. Atļauju nekad neprasa dalībnieka pieprasījumiem, darbu saņemšanai, vērtēšanai, rezultātu saitēm un jau izdotiem kodiem; bez tās joprojām strādā QR un garā saite. Līdz pārejas perioda beigām (2027-04-03) atļauju dod arī ierīcei ar agrākiem darbiem bez konta, tāpēc līdz tam šis līmenis aizsargā tikai daļēji. Demonstrācija serveri neizmanto.

Ja C līmeņa funkciju vajag aizsargāt stingrāk, tā jāpārceļ uz serveri vai kods jāpiegādā tikai licencētajiem. Tas ir liels darbs un pasliktina darbu bezsaistē; pagaidām neiesaku.

## 7. Darbs bezsaistē

Apliecība: `{iss, aud:"routemaster", sub, org, plan, features, licence, iat, exp, grace_until, kid}`.

- `exp` ir 30 dienas, bet ne ilgāk par licenci; tad 14 dienu pēctermiņš ar brīdinājumu. Tiešsaistē to atjauno klusi reizi dienā: ierīce derīgo apliecību apmaina pret jaunu, tāpēc nav jāpieslēdzas no jauna un anulēšanu redz dienas laikā.
- Glabājas `route-suite:license:v1`, tikai šajā ierīcē: nav Drive, kopijā, uzdevumos un saitēs.
- **Ja licenču serveris nav pieejams, strādā pēdējā derīgā apliecība.** Servera kļūda nekad nenozīmē «licences nav».
- Pulksteņa atgriešanu pamana pēc pēdējā redzētā laika; tad lūdz pieslēgties, nevis bloķē uzreiz.
- Lokālais režīms paliek: ar derīgu apliecību datus var glabāt tikai šajā ierīcē. Google konts vajadzīgs izmēģinājuma vai licences saņemšanai, nevis Drive lietošanai. Bez konta ir demonstrācija.

## 8. Administratora panelis

- **RouteMaster Admin** sadaļas: Pārskats (skaitļi no datubāzes), Lietotāji (meklēšana, statusi, lietotāja kartīte), Licences (piešķirt, pagarināt, anulēt ar iemeslu), Beta testētāji, Atsauksmes, Žurnāls (nelabojams), Iestatījumi (sesijas, drošība, rezerves kopijas).
- **Tiesības** pārbauda serveris katrā pieprasījumā: sesija datubāzē, konta `sub` administratoru tabulā, pieprasījums no paneļa lapas, ierobežojums (30 pieslēgšanās minūtē no adreses, 240 darbības kontam). Ierobežojumu skaita datubāze, jo Cloudflare `ratelimits` īstajā vidē neko neierobežoja.
- **Cloudflare Access** ar divpakāpju pārbaudi: kods gatavs, ieslēdz īpašnieks ([instrukcija](LICENCE-APPROBATION.md), F daļa). Skar tikai administratora adresi.
- **Rezerves kopijas:** katru nakti uz otru datubāzi, ar īstu atjaunošanu trešajā un rindu salīdzināšanu; 35 dienas un katra mēneša pirmā gadu.
- **Organizācijas administrators** (vēlāk): savi vadītāji, uzaicinājumi, vietas, termiņš. Vadītāju darba datus neredz.
- Latviski un angliski, datorā un telefonā. Anulēšanai un vietu samazināšanai ir apstiprinājums.

API: `POST /v1/session`, `GET /v1/me`, `POST /v1/certificate`, `/v1/renew`, `/v1/trial`, `/v1/ticket`, `/v1/out`, `/v1/admin/…`; vēlāk `/v1/org/…`, `/v1/codes/redeem`.

## 9. Beta testētāji

Īpašnieka prasība (2027-01-02). **Beta statuss nav licence:** tas ir citās tabulās un tikai testa vidē. Beta testētājam publiskajā versijā var nebūt licences, un maksājošs lietotājs testa vidē bez beta piekļuves netiek. Viena beigas vai anulēšana otru neskar.

| Prasība | Risinājums |
|---|---|
| Individuāla piekļuve | Administrators ieraksta Google e-pastu. Pirmajā pieslēgšanās reizē piekļuvi piesaista konta `sub`; pēc tam e-pasta maiņa to nesabojā un cits konts to nepārņem. Katram savs ieraksts, nevis kopīga frāze |
| Termiņš | `ends_at`, pagarināms; vienmēr ar beigām |
| Atļautie moduļi | Saraksts pa vienam: RouteMap Studio, RouteCards un RouteCheck, RouteGo, RoutePlay, RouteLab, RouteTools, RouteDemo, V2. Worker neatļauto moduļu lapas neizsniedz; izvēlnē tie nav redzami |
| Jaunās funkcijas | Nosauktas pazīmes (`feature`), ko administrators ieslēdz atsevišķam testētājam vai visiem. Bez pazīmes funkcija nav redzama. Publiskajā versijā beta pazīmes nedarbojas |
| Piekļuve testa videi | Testa Worker pirms lapas izsniegšanas pārbauda Google identitāti un beta ierakstu. Aizstāj šodienas kopīgo piekļuves frāzi; tā paliek automātiskajiem testiem un īpašniekam |
| Atsauksmes | Lapa «Atsauksme» testa vides sākumā (`/licences/beta`): kļūda, ierosinājums vai jautājums. Moduli izvēlas no saraksta; versija un ierīces veids pievienojas paši. Ne vairāk kā 50 dienā. Testētājs redz savu atsauksmju stāvokli un atbildi |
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
| L6 | Ieslēgšana ar pārejas periodu | atsevišķs īpašnieka lēmums |

Atgriešanās: būve ar `ROUTE_LICENCES=1` (tikai rāda stāvokli) atver visas funkcijas bez jaunas lapas versijas; darba datus licences neskar.

## 13a. Audits pret jaunākajiem īpašnieka lēmumiem (2027-01-02)

Pret lēmumiem 14. sadaļā, nevis pret vienoto CADET.LV standartu: tā pilno tekstu (S01–S18) īpašnieks atsūtīs atsevišķi. Līdz tam trūkstošo nebūvē un standarta dokumentu neveido; kad tas būs, šo tabulu pārkārto pēc S numuriem.

Stāvokļi: **R** realizēta un pārbaudīta (automātiski; īsts Google konts ir īpašnieka aprobācija), **P** realizēta, vajag papildpārbaudi, **D** daļēji, **N** nav.

| Prasība | Stāvoklis | Kas ir, kas trūkst |
|---|---|---|
| Savs Worker, D1, API, panelis, atslēgas | R | Nav nekā kopīga ar otru produktu |
| Viena pilna licence visai saimei | R | Jautājums visos vadītāja moduļos pirms jauna darba un izdošanas |
| Licence pie pastāvīga lietotāja ID | R | `licences.user_id`, konts pēc Google `sub`; ne ierīce, ne e-pasts |
| Piešķiršana kontam vai pēc verificēta e-pasta | R | Arī pirms pirmās pieslēgšanās; neapstiprinātu e-pastu serveris nepieņem |
| Termiņa un beztermiņa licences, dienas no aktivizācijas | R | |
| Aktivizācijas kodi | N | Ne tabulas, ne ekrāna |
| Izmēģinājums 30 dienas, ADMIN regulējams | D | Viena izmēģinājuma termiņu un atkārtotu atļauju maina panelī; noklusējuma dienu skaits ir kodā |
| Licence beidzas noteiktajā datumā, bez 14 dienu pēctermiņa | N | Pēctermiņš vēl ir serverī, apliecībā, klientā un panelī; jāizņem |
| Brīdinājumi 30, 7 un 1 dienu iepriekš | P | Ir RouteMaster sākumā; citos moduļos brīdinājuma nav |
| Pēc beigām dati, eksports, sinhronizācija, saņemšana | R | |
| Apliecība līdz 30 dienām, ne ilgāk par licenci | D | Tagad robeža ir licence **un** 14 dienas; izlabosies reizē ar pēctermiņu |
| 90 dienu pāreja, 14 dienas beta datu eksportam | R | Līdz 2027-04-03; `EXPORT_DAYS` |
| Beta neatkarīga no licences | R | |
| Beta piekļuve testa un publiskajai videi atsevišķi | D | Ir tikai testa vide; publiskās vides atzīmes nav |
| Demonstrācija ar paraugu, bez reģistrācijas, dati nodalīti | R | `tests/demo.cjs` |
| ADMIN atsevišķā adresē | R | Google pogai vajag īpašnieka soli ([aprobācija](LICENCE-APPROBATION.md), A daļa) |
| Cloudflare Access ar MFA | P | Serveris gatavs un pārbaudīts ar imitāciju; ieslēdz īpašnieks (F daļa) |
| Īpašnieka kontam pilna piekļuve bez licences | N | CADET konts ir administrators, bet RouteMaster to tagad uzskata par kontu bez licences |
| Viena Google identitāte licencei un Drive | D | Viens Google klients, bet divas atsevišķas pieslēgšanās; nepamana, ja konti atšķiras |
| ADMIN: konta maiņa, izrakstīšanās, sesiju anulēšana, žurnāls, statistika | R | |
| Servera pārbaudes | D | Licence un jauna attālināta izdošana: jā. Līdz pārejas beigām atļauju dod arī ierīcei ar vecākiem darbiem bez konta. Lokālās funkcijas pārbauda ierīce (6. sadaļa) |
| Dalībnieki bez konta un licences | R | |
| Dators, telefons, bezsaiste | P | Pārlūkā ar telefona izmēru; īstā telefonā nav pārbaudīts |
| Rezerves kopijas | P | Kopija un atjaunošana pārbaudīta testos; pirmā nakts kopija izvietotajā vidē vēl nav bijusi |

## 14. Īpašnieka lēmumi (2027-01-02)

| Jautājums | Lēmums |
|---|---|
| Demonstrācija | Gatavs paraugs; savu darbu nesaglabā un neizdod |
| Izmēģinājums | 30 dienas ar visām funkcijām, vienreiz Google kontam; atkārtot var tikai ar administratora atļauju |
| Licences termiņš | Administrators nosaka brīvi, arī beztermiņa |
| Pēc licences beigām | Drive sinhronizācija saviem datiem paliek |
| Esošie lietotāji | 90 dienu pāreja ar visām funkcijām |
| Servera kods | Privātā repozitorijā |
| Beta atsauksmes | Panelī, bez e-pasta |
| Cena, organizācijas, automātiski maksājumi | Pagaidām neievieš |
| **Licences beigas (jaunākais lēmums)** | 14 dienu pēctermiņu atceļ; licence beidzas noteiktajā datumā, brīdinājumi 30, 7 un 1 dienu iepriekš. Aizstāj 4., 5. un 7. sadaļā rakstīto par pēctermiņu. Kodā vēl nav izdarīts |
| Aktivizācijas kodi | Trešais veids, kā piešķirt licenci, blakus kontam un e-pastam |
| Izmēģinājuma ilgums | 30 dienas pēc noklusējuma, maina administrators |
| Beta | Testa un publiskās vides piekļuvi piešķir atsevišķi |
| Īpašnieka CADET konts | Pilna piekļuve bez licences |
| Vienotais standarts | Pilno tekstu dod īpašnieks; abos repozitorijos tas būs identisks. Aģenti to paši nesastāda |

Atsevišķs lēmums vēl vajadzīgs tikai pirms ierobežojumu ieslēgšanas (L6) un pirms jebkā publiskajā vidē.
