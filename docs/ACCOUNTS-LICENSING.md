# Konti, organizācijas un licences: projekts apstiprināšanai

2027-01-01. **Statuss: PROJEKTS, nekas nav ieviests.** Licences netiek pārbaudītas, un neviena funkcija nav ierobežota. Ieviešanu sāk tikai pēc īpašnieka atbildēm 13. sadaļā. Aizstāj 2026-12-18 plānu (Git vēsturē).

Pamats ir DRAYRAY pieeja (DrayRay `docs/CLOUDFLARE_D1.md`, zars `claude/project-thread-i44km8`, lēmumi L40 un L42): **Cloudflare Worker + D1**, Google identitāte, parakstīta apliecība darbam bezsaistē, darba dati lietotāja Drive. DRAYRAY serveris arī vēl nav uzbūvēts, tāpēc tagad ir īstais brīdis vienoties par kopīgu pamatu.

## 1. Principi

1. **Dalībniekam licenci nekad nevajag.** RouteWrite, RouteGo, RoutePlay un RouteLab izdotie uzdevumi, QR, īsie kodi un rezultātu saites strādā bez konta, arī pēc vadītāja licences beigām.
2. **Datus nebloķē.** Bez licences vadītājs savus datus joprojām atver, saņem, pabeidz vērtēt, eksportē un sinhronizē. Apstājas tikai jaunu maksas darbību sākšana.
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
| Worker | `cadet-licences-test` un `cadet-licences`, atsevišķi no lapu Workers: lapas izvietošana licences neskar |
| D1 | `cadet-licences-test` un `cadet-licences`, jurisdikcija `eu`; numurētas migrācijas |
| Identitāte | Google ID marķieris. Worker pats pārbauda parakstu, `iss`, `aud` (atļauto klientu saraksts pa produktiem) un termiņu. Lietotāju pazīst pēc `sub`, nevis e-pasta |
| Sesija | Worker izsniegts marķieris, 1 stunda, tikai atmiņā |
| Apliecība | RS256 (kā DRAYRAY), ar `kid` atslēgu maiņai. Privātā atslēga ir tikai Worker noslēpums |
| Panelis | Atsevišķa lapa tajā pašā Worker; tiesības nosaka serveris |

## 3. Datu modelis

| Tabula | Galvenie lauki | Noteikums |
|---|---|---|
| `users` | `id`, `google_sub` (unikāls), `email`, `created_at`, `last_seen`, `blocked_at` | viens cilvēks abos produktos |
| `orgs` | `id`, `name`, `reg_no`, `contact_email`, `status` | |
| `org_members` | `org_id`, `user_id`, `role` | `owner`, `admin`, `leader`; vismaz viens `owner` |
| `org_invites` | `org_id`, `email`, `role`, `token_hash`, `expires_at`, `used_by` | vienreizējs; e-pasta domēns vien tiesības nedod |
| `products` | `id`, `name`, `google_client_ids` | `routemaster`, `drayray` |
| `plans`, `plan_features` | `product_id`, `plan`, `feature`, `limit_value` | **funkciju sadalījumu maina datos, nevis kodā** |
| `licences` | `id`, `product_id`, `plan`, `user_id` **vai** `org_id`, `seats`, `kind`, `starts_at`, `ends_at`, `revoked_at`, `note` | `kind`: `paid`, `free`, `discount`, `trial` |
| `seats` | `licence_id`, `user_id`, `assigned_at`, `released_at` | aktīvās vietas nepārsniedz `seats`; pārbauda vienā transakcijā |
| `codes` | `code_hash`, licences nosacījumi, `expires_at`, `used_by`, `used_at` | vienreizējs; glabā tikai jaucējvērtību |
| `trials` | `product_id`, `user_id`/`org_id`, `started_at`, `ends_at`, `events` | viens izmēģinājums kontam; der termiņš (RouteMaster) vai skaits (DRAYRAY) |
| `audit` | kas, ko, kad, iepriekš un tagad | tikai pievieno, nelabo |

**Stāvokli nerēķina ar roku ievadītā laukā**, bet no datumiem: atsaukta → vēl nav sākusies → aktīva → pēctermiņš → beigusies. Ja der vairākas licences, spēkā ir augstākais plāns.

## 4. Licences dzīves cikls

| Darbība | Kā |
|---|---|
| Izmēģinājums | Vadītājs pieslēdzas un nospiež «Sākt izmēģinājumu»; serveris neļauj otrreiz |
| Aktivizēšana | Kods vai administrators piešķir kontam. Atkārtots pieprasījums to pašu kodu otrreiz neizlieto |
| Pagarināšana | Jauns termiņš no vecā beigām, ja licence vēl ir spēkā; citādi no šodienas |
| Anulēšana | `revoked_at` un iemesls. Tiešsaistē iedarbojas pie nākamās pārbaudes (ne vēlāk kā dienas laikā), bezsaistē ne vēlāk kā apliecības beigās |
| Vietas maiņa | Organizācijas administrators atbrīvo un piešķir; iepriekšējais vadītājs patur savus datus |
| Beigas | Brīdinājums 30, 7 un 1 dienu iepriekš, tad pēctermiņš, tad bezmaksas plāns |

Norēķini ir ārpus sistēmas: sākumā rēķins un administratora atzīme, kā DRAYRAY. Automātiska pārdošana ir vēlāks, atsevišķs lēmums.

## 5. Bezmaksas un maksas funkcijas

Īpašnieka lēmums (2026-12-29): plāni **Free, Basic, Premium, Premium Plus**. Izlemts arī: mazos avota uzrakstus kartē var izslēgt tikai Premium Plus; logo paliek visiem. Pārējais ir **priekšlikums**:

| Funkcija (`feature`) | Free | Basic | Premium | Premium Plus |
|---|---|---|---|---|
| Skatīt, saņemt, vērtēt iesākto, eksportēt, kopija | jā | jā | jā | jā |
| Dalībnieku moduļi, instrumenti, mācības | jā | jā | jā | jā |
| RouteCards klātienē, tiešsaistes karte | jā | jā | jā | jā |
| `sync.drive`: vairākas ierīces | – | jā | jā | jā |
| `remote.issue`: attālināta izdošana, īsie kodi, iesūtne | – | jā | jā | jā |
| `studio.local`, `studio.print`: sava karte, druka mērogā | – | – | jā | jā |
| `go.issue`, `lab.issue`: RouteGo, RoutePlay, RouteLab izdošana | – | – | jā | jā |
| `org.seats`: organizācija un vietas | – | – | – | jā |
| `map.marks_off`: bez mazajiem uzrakstiem | – | – | – | jā |

Kartes uzrakstiem tehniskā vieta ir gatava: `routeMapParticipant.marks({ texts })` (`apps/map/participant.js`). Ieviešot vajadzēs slēdzi un saderīgu pazīmi publicētajā kartē, lai dalībnieks redz to pašu.

## 6. Pārbaude servera pusē un tās robeža

RouteMaster ir statiska lapa: pārlūkā veiktu pārbaudi tehniski zinošs cilvēks var apiet, turklāt repozitorijs ir publisks. Tāpēc ir trīs līmeņi:

| Līmenis | Kas pārbauda | Ko aizsargā |
|---|---|---|
| A. Serveris | Worker | licence, vietas, izmēģinājumi, kodi, panelis |
| B. Servera pakalpojums | Worker dod 10 minūšu atļauju, Apps Script to pārbauda pirms **jaunas** iesūtnes vai īsā koda izveides | `remote.issue`; apiet nevar |
| C. Ierīce | `routeLicense.allows(feature)` pēc parakstītas apliecības | lokālās funkcijas; godīgam lietotājam |

B līmenī Worker un Apps Script lieto kopīgu noslēpumu (HMAC-SHA256), jo Apps Script RSA parakstu pārbaudīt neprot. Tas prasa jaunu `Code.gs` versiju; līdz tai esošais serveris strādā bez izmaiņām. Dalībnieka pieprasījumiem (`session.open`, `work.submit`, `work.result`) atļauju neprasa nekad.

Ja C līmeņa funkciju vajag aizsargāt stingrāk, tā jāpārceļ uz serveri vai kods jāpiegādā tikai licencētajiem. Tas ir liels darbs un pasliktina darbu bezsaistē; pagaidām neiesaku.

## 7. Darbs bezsaistē

Apliecība: `{iss, aud:"routemaster", sub, org, plan, features, licence, iat, exp, grace_until, kid}`.

- `exp` ir 30 dienas, bet ne ilgāk par licenci; tad 14 dienu pēctermiņš ar brīdinājumu. Tiešsaistē to atjauno klusi reizi dienā.
- Glabājas `route-suite:license:v1`, tikai šajā ierīcē: nav Drive, kopijā, uzdevumos un saitēs.
- **Ja licenču serveris nav pieejams, strādā pēdējā derīgā apliecība.** Servera kļūda nekad nenozīmē «licences nav».
- Pulksteņa atgriešanu pamana pēc pēdējā redzētā laika; tad lūdz pieslēgties, nevis bloķē uzreiz.
- Lokālais režīms bez konta paliek un nozīmē bezmaksas plānu.

## 8. Administratora panelis

- **CADET administrators** (serverī noteikts Google `sub` saraksts): lietotāji un organizācijas ar meklēšanu, licences (izsniegt, pagarināt, anulēt ar iemeslu, atzīmēt apmaksātu), kodi, izmēģinājumi, plānu funkcijas, žurnāls. Produkta filtrs: RouteMaster, DRAYRAY.
- **Organizācijas administrators** (RouteMaster iestatījumos): savi vadītāji, uzaicinājumi, vietas, termiņš. Vadītāju darba datus neredz.
- Latviski un angliski, datorā un telefonā. Anulēšanai un vietu samazināšanai ir apstiprinājums.

API: `POST /v1/session`, `GET /v1/me`, `POST /v1/certificate`, `/v1/trial`, `/v1/codes/redeem`, `/v1/tickets`, `/v1/org/…`, `/v1/admin/…`.

## 9. Drošība un privātums

- CORS tikai zināmajām adresēm; ātruma ierobežojums kodiem un sesijai; visi vaicājumi ar parametriem.
- Noslēpumi tikai Cloudflare: parakstīšanas atslēga, HMAC noslēpums, administratoru saraksts. Repozitorijs ir publisks, tāpēc licenču servera kods var būt tajā vai privātā repozitorijā (11. sadaļa).
- Neglabā IP adreses, ierīces pazīmes, dalībnieku datus.
- Lietotājs var saņemt un izdzēst savu kontu; grāmatvedībai vajadzīgo glabā atsevišķi. Pirms ieslēgšanas jāatjauno privātuma politika un noteikumi.
- D1 atjaunošana uz jebkuru brīdi: 30 dienas (maksas plāns); papildus nedēļas eksports.

## 10. Testa un produkcijas vide, izmaksas

| | Tests | Produkcija |
|---|---|---|
| Worker, D1 | `cadet-licences-test` | `cadet-licences` |
| Google klients | `RouteMaster TEST` ([GOOGLE-SYNC](GOOGLE-SYNC.md)) | publiskais RouteMaster klients |
| Parakstīšanas atslēga | sava; produkcija to nepieņem | sava |
| Izvietošana | no integrācijas zara | tikai ar īpašnieka atļauju |
| Slēdzis `ENFORCE` | var ieslēgt pārbaudei | izslēgts līdz īpašnieka vārdam |

DRAYRAY dokumentos kontam ir Workers Paid (5 USD mēnesī); tajā ietilpst 25 miljardi lasītu un 50 miljoni rakstītu rindu un 5 GB ([cenas](https://developers.cloudflare.com/d1/platform/pricing/)). Šim apjomam papildu izmaksas nav gaidāmas.

## 11. Vienota pārvaldība ar DRAYRAY

**Ieteikums: viens licenču serveris abiem produktiem**, ar lauku `product_id`. Google `sub` vienam cilvēkam ir vienāds visos Google projektos, tāpēc konts ir kopīgs arī tad, ja produktiem ir atsevišķi klienti. Licences, plāni un apliecības (`aud`) paliek atsevišķas: RouteMaster licence neatver DRAYRAY.

| Variants | Plusi | Mīnusi |
|---|---|---|
| **A. Viens serveris (ieteikts)** | viens panelis, konts un organizācija; vienreiz būvē un uztur | jāvienojas ar DRAYRAY aģentu pirms būves; kopīgs kritiens (mazina apliecība bezsaistei) |
| B. Divi serveri, vienāda uzbūve | neatkarīgi grafiki | divi paneļi; vēlāk jāapvieno konti |

DRAYRAY plāna tabulas (`users`, `licences`, `codes`, `trials`, `audit`) ietilpst 3. sadaļas modelī; klāt nāk `product_id`, organizācijas un plāni. DRAYRAY repozitorijā nekas nav mainīts.

## 12. Ieviešana pēc apstiprināšanas

| Posms | Saturs | Gatavs, kad |
|---|---|---|
| L1 | Worker, D1, identitāte, licences, kodi, izmēģinājumi, apliecība; tikai testā | testi: divkārša aktivizēšana, vietu robeža, svešs `aud`, termiņš, anulēšana, atslēgas maiņa |
| L2 | Administratora panelis | īpašnieks izsniedz, pagarina un anulē testa licenci |
| L3 | `license.js`, plāns profilā, iestatījumi; `ENFORCE` izslēgts | neviena funkcija nemainās; bezsaiste 30 dienas ar pārbīdītu pulksteni |
| L4 | Organizācijas, uzaicinājumi, vietas | divi vadītāji vienā organizācijā |
| L5 | Apps Script atļauja (jauna `Code.gs`) | dalībnieku ceļš nemainīts |
| L6 | Ieslēgšana ar pārejas periodu | atsevišķs īpašnieka lēmums |

Atgriešanās: `ENFORCE` izslēgšana atver visas funkcijas bez jaunas lapas versijas; darba datus licences neskar.

## 13. Jāizlemj īpašniekam

1. Viens licenču serveris ar DRAYRAY (ieteikts) vai atsevišķi?
2. Vai 5. sadaļas funkciju sadalījums der? Īpaši: vai Drive sinhronizācija, kas šodien ir bez maksas, drīkst kļūt par Basic funkciju, vai paliek bez maksas?
3. Izmēģinājums: 30 dienas ar visām Premium funkcijām (ieteikts)?
4. Organizācija: tikai Premium Plus, vai arī mazāka organizācijas licence? DRAYRAY pirmajā versijā ir tikai personīgas licences (L35).
5. Termiņi un cenas; vai ir vajadzīga beztermiņa licence?
6. Licenču servera kods: privātā repozitorijā (ieteikts) vai publiskajā?
7. Pārejas periods esošajiem lietotājiem: 90 dienas (ieteikts)?
