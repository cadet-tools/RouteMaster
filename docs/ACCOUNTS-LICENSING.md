# Konti, organizācijas un licences: projekts apstiprināšanai

2027-01-02. **Statuss: APSTIPRINĀTS, notiek izstrāde tikai testa vidē.** Serveris, administratora panelis un kartīte «Licence» ir uzbūvēti (13. sadaļa). Neviena funkcija nav ierobežota, un publiskajā versijā nekā no tā nav. Organizācijas, cenas un automātiskus maksājumus pagaidām neievieš; 2., 3. un 4. sadaļā tie ir tikai kā vēlāka iespēja.

**Īpašnieka lēmums (2027-01-02):** RouteMaster un DRAYRAY ir pilnīgi neatkarīgi produkti. RouteMaster ir savs Worker, sava D1 datubāze, sava licencēšana un savs administratora panelis. Arhitektūras principi ir tie paši (**Cloudflare Worker + D1**, Google identitāte, parakstīta apliecība darbam bezsaistē, darba dati lietotāja Drive), bet kopīga koda, datubāzes, atslēgu vai izvietošanas nav.

**Īpašnieka lēmums (2027-01-02), vienkāršots modelis:** demonstrācija, pilns izmēģinājums, viena maksas licence visai RouteMaster saimei un atsevišķa beta piekļuve. Plāni ar dažādām funkcijām vai moduļiem netiek veidoti (aizstāj 2026-12-29 lēmumu par četriem plāniem), bet uzbūve tos vēlāk pieļauj.

## 1. Principi

1. **Dalībniekam licenci nekad nevajag.** RouteWrite, RouteGo, RoutePlay un RouteLab izdotie uzdevumi, QR, īsie kodi un rezultātu saites strādā bez konta, arī pēc vadītāja licences beigām.
2. **Datus nebloķē.** Bez licences vadītājs savus datus joprojām atver, saņem, pabeidz vērtēt, eksportē un sinhronizē. Apstājas tikai jauna darba sākšana un izdošana.
3. **Serverī nav darba datu.** Tur ir konts, organizācija, licence un žurnāls; nav dalībnieku, karšu, uzdevumu vai rezultātu.
4. **Kas šodien ir bez maksas, to klusi neatņem:** paziņojums un pārejas periods.
5. Dzinēju un moduļus nepārbūvē: klientā nāk klāt viens fails `apps/family/license.js` un pārbaude darbību sākumā.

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
| Sesija | Worker izsniegts marķieris, 1 stunda, tikai atmiņā |
| Apliecība | RS256, ar `kid` atslēgu maiņai. Privātā atslēga ir tikai Worker noslēpums |
| Panelis | Atsevišķa lapa tajā pašā Worker; tiesības nosaka serveris |
| Kods | Privātajā repozitorijā, mape `licences/` (`licences/README.md`); no pārējā tur neko nelieto |
| Adrese testā | Worker savas adreses nav: kopīgā testa adrese tam padod `/licences/…`, tāpēc priekšā ir piekļuves frāze un jauna adrese Google klientā nav vajadzīga |

## 3. Datu modelis

| Tabula | Galvenie lauki | Noteikums |
|---|---|---|
| `users` | `id`, `google_sub` (unikāls), `email`, `created_at`, `last_seen`, `blocked_at` | viens cilvēks, viens konts |
| `orgs` | `id`, `name`, `reg_no`, `contact_email`, `status` | |
| `org_members` | `org_id`, `user_id`, `role` | `owner`, `admin`, `leader`; vismaz viens `owner` |
| `org_invites` | `org_id`, `email`, `role`, `token_hash`, `expires_at`, `used_by` | vienreizējs; e-pasta domēns vien tiesības nedod |
| `licences` | `id`, `email`, `plan` (pagaidām vienmēr `full`), `user_id` **vai** `org_id`, `seats`, `kind`, `starts_at`, `ends_at`, `revoked_at`, `note` | `kind`: `paid`, `free`, `discount` |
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
| Piešķiršana | Administrators ieraksta Google e-pastu, arī pirms cilvēks pirmo reizi pieslēdzies. Termiņš ir jebkurš datums vai **beztermiņa**. Kodi pagaidām nav vajadzīgi |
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

**Demonstrācija (īpašnieks apstiprināja 2027-01-02).** Paraugam ir sava krātuve, tāpēc tas nesajaucas ar vadītāja datiem; sākot izmēģinājumu, paraugs pazūd. Izmanto esošos RouteGo, RoutePlay un RouteCards paraugus un simulāciju. Lapā vienmēr redzams «Demonstrācija» un poga «Sākt izmēģinājumu».

**Kam dati jau ir.** Kas lietotni lieto jau šodien, pēc ieslēgšanas saņem pārejas periodu ar visām funkcijām, tad izvēlas izmēģinājumu vai licenci. Demonstrācijā esošus datus nepārslēdz.

**Kartes avota uzraksti** paliek visiem, kā tagad. Iespēja tos izslēgt bija paredzēta atceltajam plānam; vieta kodā (`routeMapParticipant.marks({ texts })`) paliek.

### Kā vēlāk pievienot plānus, neko nepārbūvējot

- Katra darbība, kas prasa licenci, jau no sākuma jautā vienā vietā: `routeLicense.allows('go.issue')`. Šodien atbilde ir atkarīga tikai no stāvokļa.
- Apliecībā ir `plan: "full"` un `features: ["*"]`. Plāns ar mazāku apjomu būtu cits saraksts tajā pašā laukā; klients, apliecības formāts un jau izdotās licences nemainās.
- Datubāzē lauks `plan` jau ir. Plānu tabulu pieliktu ar vienu migrāciju.
- Tagad neveido ne plānu tabulu, ne paneli, ne salīdzināšanas lapu.

## 6. Pārbaude servera pusē un tās robeža

RouteMaster ir statiska lapa: pārlūkā veiktu pārbaudi tehniski zinošs cilvēks var apiet, turklāt repozitorijs ir publisks. Tāpēc ir trīs līmeņi:

| Līmenis | Kas pārbauda | Ko aizsargā |
|---|---|---|
| A. Serveris | Worker | licence, vietas, izmēģinājumi, kodi, panelis |
| B. Servera pakalpojums | Worker dod 10 minūšu atļauju, Apps Script to pārbauda pirms **jaunas** iesūtnes vai īsā koda izveides | attālināta izdošana; apiet nevar |
| C. Ierīce | `routeLicense.allows(feature)` pēc parakstītas apliecības | lokālās funkcijas; godīgam lietotājam |

B līmenī Worker un Apps Script lieto kopīgu noslēpumu (HMAC-SHA256), jo Apps Script RSA parakstu pārbaudīt neprot. Tas prasa jaunu `Code.gs` versiju; līdz tai esošais serveris strādā bez izmaiņām. Dalībnieka pieprasījumiem (`session.open`, `work.submit`, `work.result`) atļauju neprasa nekad. Demonstrācija serveri neizmanto.

Ja C līmeņa funkciju vajag aizsargāt stingrāk, tā jāpārceļ uz serveri vai kods jāpiegādā tikai licencētajiem. Tas ir liels darbs un pasliktina darbu bezsaistē; pagaidām neiesaku.

## 7. Darbs bezsaistē

Apliecība: `{iss, aud:"routemaster", sub, org, plan, features, licence, iat, exp, grace_until, kid}`.

- `exp` ir 30 dienas, bet ne ilgāk par licenci; tad 14 dienu pēctermiņš ar brīdinājumu. Tiešsaistē to atjauno klusi reizi dienā: ierīce derīgo apliecību apmaina pret jaunu, tāpēc nav jāpieslēdzas no jauna un anulēšanu redz dienas laikā.
- Glabājas `route-suite:license:v1`, tikai šajā ierīcē: nav Drive, kopijā, uzdevumos un saitēs.
- **Ja licenču serveris nav pieejams, strādā pēdējā derīgā apliecība.** Servera kļūda nekad nenozīmē «licences nav».
- Pulksteņa atgriešanu pamana pēc pēdējā redzētā laika; tad lūdz pieslēgties, nevis bloķē uzreiz.
- Lokālais režīms paliek: ar derīgu apliecību datus var glabāt tikai šajā ierīcē. Google konts vajadzīgs izmēģinājuma vai licences saņemšanai, nevis Drive lietošanai. Bez konta ir demonstrācija.

## 8. Administratora panelis

- **CADET administrators** (serverī noteikts Google `sub` saraksts): lietotāji un organizācijas ar meklēšanu, licences (izsniegt, pagarināt, anulēt ar iemeslu, atzīmēt apmaksātu), kodi, izmēģinājumi (arī pagarināt), žurnāls. Katram lietotājam redzams viens stāvoklis no 5. sadaļas un beta piekļuve atsevišķi.
- **Organizācijas administrators** (RouteMaster iestatījumos): savi vadītāji, uzaicinājumi, vietas, termiņš. Vadītāju darba datus neredz.
- Latviski un angliski, datorā un telefonā. Anulēšanai un vietu samazināšanai ir apstiprinājums.

API: `POST /v1/session`, `GET /v1/me`, `POST /v1/certificate`, `/v1/trial`, `/v1/codes/redeem`, `/v1/tickets`, `/v1/org/…`, `/v1/admin/…`.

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

**Dalībnieki testā.** Dalībniekam, kam beta testētājs iedod uzdevumu, Google kontu neprasa: izdotajā saitē ir atļauja tikai šim uzdevumam, un tā beidzas kopā ar testētāja piekļuvi. Šodien testa vidē arī dalībniekam jāievada kopīgā frāze.

**Kas no šīs sadaļas ir uzbūvēts (B1):** ieeja ar Google kontu, termiņš, moduļi, atsauksmes ar atbildēm, anulēšana, žurnāls. Kopīgā frāze strādā kā līdz šim un atver visu. Moduļa ierobežojums attiecas uz testa vides lapām, nevis datiem. Testa pastkasti testētājs neredz, jo tajā ir visu ziņas. Jauno funkciju saraksts pagaidām ir tukšs. Pārējais ir B2 (13. sadaļa).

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
| Slēdzis `ENFORCE` | var ieslēgt pārbaudei | izslēgts līdz īpašnieka vārdam |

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
| L2 | Administratora panelis: meklēšana, piešķiršana, termiņa maiņa, beztermiņa, anulēšana ar iemeslu, atļauja vēl vienam izmēģinājumam, žurnāls | UZBŪVĒTS |
| L3a | Kartīte «Licence» RouteMaster iestatījumos (`apps/licence/card.js`, `ROUTE_LICENCES=1`): stāvoklis, izmēģinājuma sākšana. Neko neierobežo | UZBŪVĒTS |
| L3b | Demonstrācijas režīms ar gatavu paraugu; `routeLicense.allows(…)`; `ENFORCE` izslēgts | nākamais |
| B1 | Beta testētāji (9. sadaļa) | uzbūvēts testa vidē, gaida aprobāciju |
| B2 | Beta papildinājumi: izdota saite dalībniekam bez frāzes; 14 dienas datu eksportam pēc termiņa; brīdinājums 7 dienas iepriekš; poga «Atsauksme» moduļos | pēc B1 aprobācijas |
| L4 | Organizācijas, uzaicinājumi, vietas | pagaidām neievieš |
| L5 | Apps Script atļauja (jauna `Code.gs`) | dalībnieku ceļš nemainīts |
| L6 | Ieslēgšana ar pārejas periodu | atsevišķs īpašnieka lēmums |

Atgriešanās: `ENFORCE` izslēgšana atver visas funkcijas bez jaunas lapas versijas; darba datus licences neskar.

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

Atsevišķs lēmums vēl vajadzīgs tikai pirms ierobežojumu ieslēgšanas (L6) un pirms jebkā publiskajā vidē.
