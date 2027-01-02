CADET.LV ACCOUNTS & LICENSING STANDARD V1.2
Datums: 02.01.2027.
Produktu īpašnieks: Jānis Eglis
Īpašnieka konts: cadet.latvia@gmail.com
Attiecas uz: RouteMaster, DRYRAY un nākamajiem CADET.LV digitālajiem produktiem.
Redakcija: V1.2 — konsolidētā standarta redakcija, kas ietver īpašnieka 02.01.2027. lēmumu atcelt RouteMaster 90 dienu esošo lietotāju pārejas periodu. Aizstāj V1.1 un iepriekšējās redakcijas. Iepriekš apstiprinātie projekta uzdevumi paliek spēkā, izņemot tos konkrētos nosacījumus, kurus īpašnieks ar jaunāko lēmumu ir mainījis.
S01. Standarta mērķis un spēkā esošās prasības
Visiem CADET.LV produktiem ir vienoti kontu, licenču, administratoru, beta testēšanas, piekļuves kontroles un datu aizsardzības principi.
Šis standarts papildina visus iepriekš apstiprinātos abu produktu uzdevumus un lēmumus, nevis tos aizstāj, izņemot konkrētos nosacījumus, kas ar īpašnieka jaunākajiem lēmumiem nepārprotami mainīti V1.2 redakcijā. Kopīgos lēmumus piemēro abiem produktiem, bet produkta specifiskos lēmumus — attiecīgajam produktam.
Nedrīkst:

* Dzēst vai aizmirst iepriekš apstiprinātas prasības.
* Atkārtoti izstrādāt jau realizētu funkcionalitāti.
* Patstāvīgi mainīt komerciālos nosacījumus.
* Veidot paralēlas lietotāju, licenču vai projektu pārvaldības sistēmas.

Ja konstatē pretrunu starp iepriekš apstiprinātu lēmumu un standartu, to fiksē CONTROL un nodod izlemšanai īpašniekam.
S02. Produktu tehniskā neatkarība
RouteMaster un DRYRAY saglabā pilnīgu tehnisko neatkarību.
Katram produktam ir:

* Savs GitHub repozitorijs un pirmkods.
* Savs Cloudflare Worker.
* Sava D1 datubāze.
* Savs API.
* Sava lietotāju identitātes sistēma.
* Sava licenču sistēma.
* Savs ADMIN panelis.
* Sava testa un publiskā vide.
* Savas parakstīšanas atslēgas un noslēpumi.
* Savs izvietošanas un atjaunošanas process.
* Sava darba datu krātuve.

Produkti izmanto kopīgo CADET Cloudflare kontu, taču viena produkta darbības traucējumi nedrīkst ietekmēt otru.
Nākotnē paredz iespēju izveidot vienotu CADET.LV administrēšanas paneli virs neatkarīgiem produktu API. Šajā posmā to neizstrādā un datubāzes neapvieno.
S03. Lietotāju identitāte
Katram lietotājam ir pastāvīgs produkta lietotāja ID, kas nav atkarīgs no Google identifikatora vai e-pasta.
Google identitāti piesaista šim ID kā autentifikācijas metodi.
Serveris pārbauda Google identitātes marķiera parakstu, izdevēju, auditoriju, termiņu un nepieciešamo e-pasta verifikāciju.
Ārējo identitāti atpazīst pēc autentifikācijas sniedzēja un tā nemainīgā identifikatora, nevis tikai pēc e-pasta adreses.
Identitāšu piesaistīšanai jābūt aizsargātai pret kontu neatļautu pārņemšanu:

* E-pasta adreses sakritība viena pati nedod tiesības apvienot divus pastāvošus kontus.
* Vienu Google identitāti nevar nepamatoti piesaistīt vairākiem produkta kontiem.
* Ja vēlāk pievieno citu autentifikācijas metodi, lietotājam droši jāpierāda tiesības uz attiecīgo kontu.
* Konfliktējošus kontu ierakstus nedrīkst automātiski apvienot.

Licences, izmēģinājumus, beta statusu, anketas un citus lietotāja ierakstus sasaista ar pastāvīgo produkta lietotāja ID.
Reģistrāciju ar Google nodrošina sākotnēji. Citas autentifikācijas metodes paredz arhitektūrā, bet šobrīd neizstrādā.
S04. Vienota pieslēgšanās un Google Drive
Lietotājam produkta ietvaros ir viena skaidri saprotama konta identitāte.
Programma parāda:

* Pieslēgšanās iespēju.
* Aktīvo kontu.
* Licences stāvokli un termiņu.
* Pieejamos izmēģinājumus.
* Konta maiņu.
* Izrakstīšanos.

Licencēšanai un Google Drive nedrīkst rasties divi savstarpēji nesaistīti lietotāja konti.
Google Drive atļauja ir atsevišķa autorizācija, ko prasa tikai sinhronizācijai.
Drive piekļuves atļauja nav obligāta, lai pieslēgtos vai saņemtu licenci.
Konta maiņas gadījumā nepieļauj cita lietotāja licences vai darba datu nepamatotu izmantošanu.
RouteMaster vadītāja pilnai darba videi nepieciešama autentificēta konta piekļuve un derīgas tiesības. Iepriekšējā anonīmā lokālā ieeja netiek izmantota kā alternatīva licencei. Demonstrācija un autorizēta dalībnieku piekļuve paliek bez obligāta Google konta; bezsaistes piekļuve un savu datu apskate, eksports un sinhronizācija paliek atbilstoši S13–S15.
S05. Produkta īpašnieka tiesības
Abu produktu īpašnieks ir cadet.latvia@gmail.com.
Īpašnieka tiesības piesaista droši verificētai, pastāvīgai identitātei serverī.
Īpašniekam pēc autorizētas pieslēgšanās ir pilna piekļuve produkta funkcionalitātei neatkarīgi no parasto lietotāju licenču un izmēģinājumu ierobežojumiem.
Īpašniekam nav pašam sev jāiegādājas licence.
Īpašnieka piekļuve nenozīmē administratora autentifikācijas, MFA vai citu drošības pārbaužu apiešanu.
Privātais Jāņa konts var būt parasts lietotājs, maksas licences īpašnieks vai beta testētājs, ja tam nav atsevišķi piešķirtas administratora tiesības.
S06. ADMIN panelis
Katram produktam ir pilnvērtīgs ADMIN panelis savā adresē un savā apstiprinātajā produkta dizainā.
ADMIN paneli izvieto neatkarīgi no regulāras produkta moduļu izvietošanas, ciktāl to pieļauj esošā arhitektūra.
ADMIN ir paredzētas šādas pārvaldības iespējas:

* Pārskats.
* Lietotāji.
* Licences.
* Izmēģinājumi.
* Beta testētāji.
* Atsauksmes un anketas atbilstoši produktam.
* Lietojuma statistika.
* Administratora darbību žurnāls.
* Drošība un sesijas.
* Rezerves kopijas un atjaunošanas statuss.

Sadaļas drīkst loģiski apvienot, nedublējot navigāciju.
Administratora konta izvēlnē jābūt aktīvajam kontam un izrakstīšanās iespējai.
Serverī nodrošina:

* Administratora tiesību pārbaudi katrā aizsargātā pieprasījumā.
* Ierobežota termiņa sesijas.
* Sesiju anulēšanu izrakstoties.
* Iespēju anulēt citas aktīvās administratora sesijas.
* Aizsardzību pret neatļautiem un pārmērīgiem pieprasījumiem.
* Drošu, nelabojamu administratora darbību uzskaiti.

Paneļi ir lietojami datorā un telefonā, latviešu un angļu valodā.
S07. Cloudflare Access un administratora papildu drošība
ADMIN adresi papildus aizsargā ar Cloudflare Access un obligātu divpakāpju autentifikāciju.
Aizsardzība attiecas tikai uz administratora vidi un administratora API darbībām.
Tā nedrīkst ierobežot:

* Parasto lietotāju Google pieslēgšanos.
* Demonstrācijas.
* Licenču saņemšanu.
* Beta testētāju individuālo piekļuvi.
* Dalībnieku pieslēgšanos.
* Jau izdoto uzdevumu apstrādi.
* Publiski nepieciešamās produkta funkcijas.

Serverim jāpārbauda arī Access autorizācija un produkta administratora tiesības. Viena pārbaude neaizstāj otru.
Pēc Access ieslēgšanas nedrīkst palikt alternatīva ADMIN adrese vai API ceļš, kas ļauj apiet šo aizsardzību.
Pirms ieslēgšanas pārbauda īpašnieka piekļuvi un dokumentē atjaunošanas kārtību, ja īpašnieks nevar pieslēgties.
Cloudflare konfigurācijas izmaiņas, kurām nepieciešama īpašnieka darbība, sagatavo kā konkrētu instrukciju.
Neveido jaunus maksas pakalpojumus bez īpašnieka apstiprinājuma.
S08. Licenču piešķiršana un veidi
Primārais licences piešķiršanas veids ir tieši lietotāja kontam.
ADMIN jāvar:

* Piešķirt licenci jau reģistrētam lietotājam.
* Piešķirt licenci pēc e-pasta pirms pirmās reģistrācijas.
* Izsniegt maksas, bezmaksas un atlaides licences.
* Atzīmēt apmaksas faktu.
* Mainīt licences termiņu.
* Apturēt licenci un atjaunot tās darbību.
* Atsaukt licenci ar iemeslu.

Pirms reģistrācijas piešķirta licence ir gaidošs licences ieraksts. Tā tiek droši piesaistīta lietotāja ID pēc verificētas identitātes pārbaudes.
Jau citam lietotājam piesaistītu licenci nedrīkst pārņemt tikai ar e-pasta adreses sakritību.
Aktivizācijas kodi ir papildu licences saņemšanas metode, nevis atsevišķa licenču sistēma.
Aktivizācijas kodus nodrošina abos produktos jau šajā posmā. DRYRAY saglabā esošo kodu sistēmu, bet RouteMaster papildina jau esošo licences serveri; neveido atsevišķu reģistru.
ADMIN var izsniegt, apskatīt koda statusu un anulēt neizmantotu kodu. Kodu glabā droši (neatjaunojama jaucējvērtība, nevis atklāts kods), izpirkšanu veic autentificētam lietotājam vienreiz un atomāri, ievērojot piešķirtās licences nosacījumus. Atkārtots izpirkšanas pieprasījums nedrīkst radīt otru licenci vai pārstartēt termiņu. Ja kods iepriekš piešķirts konkrētam kontam vai e-pastam, ievēro šo piesaisti. Kodu izsniegšanu, izpirkšanu un atsaukšanu reģistrē auditā; aizsargā koda pārbaudi pret pārmērīgiem mēģinājumiem.
Viena pilna licence katram produktam:

* RouteMaster — viena pilna licence visai RouteMaster saimei.
* DRYRAY — viena pilna licence visai DRYRAY funkcionalitātei, aptverot individuālo un vadītāja vidi. Atsevišķus individuālās un vadītāja piekļuves licences plānus vairs neveido.

Produkta lietotāju lomas un drošības tiesības saglabā neatkarīgi no licences veida. Pilna licence pati par sevi nedod ADMIN tiesības. Esošās DRYRAY licences un kodus pielāgo vienotajam pilnas licences modelim, saglabājot lietotājus, termiņus, izsniegšanas un apmaksas vēsturi; nedzēš vai nepārstartē esošās licences. Maksas, bezmaksas un atlaides apmaksas nosacījumi nav atšķirīgi funkciju komplekti.
Viena produkta licence nedod licenci otram produktam.
Cenas, jaunus abonementu plānus, organizāciju licences un automātiskos maksājumus šajā posmā neizstrādā.
S09. Licences termiņa sākums
Administratoram jāvar izvēlēties vienu no trim licences termiņa modeļiem.
A. Fiksēts derīguma periods
Administrators nosaka licences sākuma un beigu datumu.
Licence beidzas noteiktajā datumā neatkarīgi no tā, kad lietotājs pirmo reizi pieslēdzies.
Pirms sākuma datuma licence nav aktīva.
B. Termiņš no pirmās aktivizācijas
Administrators nosaka licences ilgumu.
Licences termiņš sākas, kad lietotājs pirmo reizi sekmīgi aktivizē vai saņem attiecīgo licenci saskaņā ar produkta noteikumiem.
Termiņu nesāk automātiski licences izveidošanas brīdī.
Aktivizācijas datumu serveris reģistrē vienreiz.
Atkārtota pieslēgšanās, cita ierīce un atkārtots pieprasījums termiņu nesāk no jauna.
Saglabā RouteMaster jau apstiprināto principu, ka gaidošu termiņa licenci nesāk, kamēr lietotājam vēl ir cita piemērota aktīva licence.
C. Beztermiņa licence
Licence darbojas līdz tās apturēšanai vai atsaukšanai.
Beztermiņa statuss jāizvēlas nepārprotami. Tukšs vai kļūdains datuma lauks nedrīkst nejauši izveidot beztermiņa licenci.
Katrā licences ierakstā skaidri nošķir izsniegšanas, plānoto sākuma, faktiskās aktivizācijas un beigu datumu.
Apturēšana automātiski nepagarina un nepārstartē termiņu, ja īpašnieks to nav apstiprinājis.
S10. Lietotāja piekļuves stāvokļi
Vienādo lietotājam redzamos stāvokļus un to nozīmi:

* Demonstrācija.
* Izmēģinājums.
* Licence gaida sākumu vai aktivizāciju.
* Aktīva licence.
* Licence beigusies.
* Licence apturēta.
* Licence atsaukta.
* Nepieciešama licences pārbaude.

Licences stāvokli aprēķina no servera datiem, nevis patvaļīgi iestatīta klienta statusa.
Ja der vairākas licences, izmanto attiecīgajai darbībai piemērotu aktīvu licenci.
Saglabā visu licenču vēsturi.
Beta statuss un beta piekļuves atļauja nav komerciālās licences stāvokļi.
S11. Demonstrācija un izmēģinājumi
Katram produktam paredz demonstrāciju bez obligātas reģistrācijas.
Demonstrācijā izmanto gatavus paraugus bez savu darba datu saglabāšanas, izdošanas dalībniekiem vai sinhronizācijas. Demonstrācijas dati ir nodalīti no lietotāja īstajiem datiem. Paraugu izmainīšana vai demonstrācijas aizvēršana nedrīkst pārrakstīt īstos darba datus. Demonstrācijas paraugu pagaidu lokālais stāvoklis nav lietotāja īsto darba datu krātuve.
Demonstrācijas saturs ir produkta specifisks.
Izmēģinājumus uzskaita serverī un piesaista lietotāja ID.
Administratoram ir iespēja piešķirt papildu izmēģinājumu vai pagarinājumu.
Atkārtots pieprasījums par vienu notikumu nedrīkst atkārtoti samazināt izmēģinājumu skaitu.
Izmēģinājumu nosacījumi ir regulējami ADMIN panelī: īpašnieks var mainīt noklusējuma ilgumu un/vai lietošanas reižu limitu, kā arī individuāli piešķirt papildu izmēģinājumu vai pagarinājumu. Nosacījumus un izmantošanu pārbauda serveris. Izmaiņas fiksē auditā; jau sāktus izmēģinājumus nepārstartē un nepamatoti nesaīsina.
Pašreizējie apstiprinātie noklusējumi:

* RouteMaster — 30 dienu pilns izmēģinājums.
* DRYRAY — divas bezmaksas lietošanas reizes.

Izmēģinājuma piekļuves nosacījumus organizē tā, lai tos varētu mainīt ADMIN bez visas sistēmas pārbūves.
Neievieš jaunus komerciālos ierobežojumus bez īpašnieka lēmuma.
S12. Beta programma
Savstarpēji neatkarīgi pārvalda:

1. Lietotāja identitāti.
2. Produkta licenci.
3. Beta testētāja statusu.
4. Testa vides beta piekļuvi.
5. Publiskās vides beta piekļuvi.
6. Anketu izpildes prasības.
7. Administratora tiesības.

ADMIN jāvar beta testētāju pievienot pēc konta vai e-pasta, noteikt termiņu, pagarināt, apturēt, anulēt piekļuvi un apskatīt aktivitāti.
Testa un publiskās vides beta piekļuves piešķir neatkarīgi: var piešķirt vienu, otru, abas vai nevienu. Katras vides atļaujai ir savs termiņš un stāvoklis. Vienas vides piekļuves atsaukšana neatsauc otru. Beta statuss viens pats nedod ne testa, ne publiskās vides papildu piekļuves tiesības. Publiskās vides beta piekļuve ir skaidri piešķirama atļauja, nevis automātiska maksas licence; ja beta testētājam piešķir bezmaksas pilnu produkta licenci, to reģistrē atsevišķi.
Vides nodala arī tehniski: testa apliecības un atļaujas nepieņem publiskais API un otrādi. Testa beta piekļuve nedod tiesības uz publiskās vides darba datiem, un publiskās vides beta piekļuve nedod tiesības uz testa vides datiem.
Ja produktā paredzētas moduļu un funkciju atļaujas, tās saglabā.
Beta testētājs testa vidē pieslēdzas individuāli ar savu Google kontu.
Kopīgā testa frāze paliek īpašniekam un esošajiem automatizētajiem testiem, taču nedod administratora tiesības.
Beta piekļuves atsaukšana neanulē komerciālo licenci.
Komerciālās licences saņemšana nedzēš beta statusu.
Beta testētājam var piešķirt pilnu bezmaksas vai maksas licenci, saglabājot kontu, datus un vēsturi.
Saglabā DRYRAY anketu veidotāju, obligātās anketas, atbrīvojumus, anketu versijas, atbildes, glabāšanas nosacījumus un statistiku.
Saglabā RouteMaster atsauksmju un beta moduļu kontroles sistēmu. DRYRAY anketu veidotāju RouteMaster šajā posmā nekopē.
S13. Dalībnieku piekļuve
Dalībniekam nav nepieciešama sava licence vai Google konts, lai autorizētā veidā pieslēgtos vadītāja izveidotai aktivitātei.
Saglabā jau apstiprinātos QR, saišu un citu dalībnieku pieslēgšanās ceļus.
Licences, administratoru un beta aizsardzība nedrīkst nepamatoti traucēt dalībnieku darbu, rezultātu nodošanu vai jau izdotu uzdevumu pabeigšanu.
S14. Licences beigas un lietotāja dati
Licences beigas, apturēšana vai atsaukšana nedrīkst dzēst lietotāja darba datus.
Atbilstoši produkta apstiprinātajiem noteikumiem saglabā iespēju:

* Apskatīt savus datus un rezultātus.
* Eksportēt datus.
* Sinhronizēt savus datus.
* Pabeigt jau sāktus darbus.
* Saņemt un apstrādāt jau izdotu uzdevumu rezultātus.

Komerciālās licences pēctermiņa perioda nav. Iepriekš paredzētais 14 dienu pilnas funkcionalitātes pēctermiņš ir atcelts abiem produktiem. Termiņa licence beidzas administratora noteiktajā vai pēc aktivizācijas aprēķinātajā beigu brīdī. Pēc tam nedrīkst sākt jaunas licencējamas darbības, ja lietotājam nav citas derīgas piekļuves (piemēram, citas aktīvas licences vai atsevišķi piešķirtas beta atļaujas ar atbilstošām tiesībām). Saglabā iepriekš uzskaitītās savu datu un jau iesākto darbu apstrādes iespējas.
Paredz lietotājam skaidri redzamus brīdinājumus 30, 7 un 1 dienu pirms licences beigām, ja termiņš to pieļauj. Beztermiņa licencei termiņa beigu brīdinājumu nav.
RouteMaster esošo lietotāju 90 dienu pārejas periods līdz 03.04.2027. ir atcelts. Īpašnieks to apstiprinājis, jo šobrīd produkta reālais lietotājs ir pats īpašnieks. Esoši lokālie vai importētie darba dati paši par sevi nedod pilnas funkcionalitātes piekļuvi. Nekādu jaunu pārejas atļauju neizsniedz. Saglabā apstiprināto 14 dienu beta datu eksporta periodu pēc beta piekļuves beigām un citus agrāk apstiprinātos beta datu pieejamības nosacījumus. Beta eksporta periods nav komerciālās licences pēctermiņš un nedod tiesības sākt jaunu licencējamu darbu.
DRYRAY pārejas periodu saglabā tikai tad, ja tas atsevišķi apstiprināts; ja tāda nav, jaunu pārejas periodu neievieš. RouteMaster pārejas perioda atcelšana pati par sevi nemaina DRYRAY apstiprinātos specifiskos nosacījumus. Komerciālās licences pēctermiņa nav arī DRYRAY.
S15. Bezsaistes apliecības, apturēšana un atsaukšana
Katrs produkts izmanto savas servera parakstītās licences apliecības.
Pārbauda parakstu, produkta un vides identifikatoru, lietotāja ID, izsniegšanas laiku, termiņu un piešķirtās tiesības.
Apliecības derīgums ir līdz 30 dienām no izsniegšanas un nekādā gadījumā ilgāk par attiecīgās termiņa licences vai citas piekļuvi pamatojošās termiņa atļaujas beigām. Beztermiņa licencei apliecību izsniedz ne ilgāk kā uz 30 dienām, pēc tam to atjauno. Apliecībā norāda nepārprotamu parakstītu beigu brīdi; klients nedrīkst patstāvīgi pagarināt apliecību. Komerciālās licences pēctermiņš netiek piešķirts.
Tiešsaistē apliecību automātiski atjauno.
Servera īslaicīgas nepieejamības gadījumā turpina izmantot pēdējo derīgo un pārbaudīto apliecību.
Apturētas vai atsauktas licences gadījumā:

* Serveris pārtrauc izsniegt jaunas tiesības, apliecības un to atjaunojumus.
* Tiešsaistes lietotājam ierobežojums stājas spēkā pie nākamās sekmīgās licences pārbaudes.
* Pēc apstiprinātas atsaukšanas klients saglabā saņemto stāvokli un nedrīkst atgriezties pie vecām tiesībām.
* Ierīce bez interneta nevar nekavējoties uzzināt par serverī veiktu atsaukšanu. Jau izsniegtā apliecība var palikt izmantojama līdz tās parakstītajai derīguma robežai.
* Pēc savienojuma atjaunošanas piemēro aktuālo servera lēmumu.
* Jau izsniegtiem papildu servera atļauju marķieriem dokumentē atsevišķu derīguma un atsaukšanas robežu. Šādi marķieri nedrīkst atļaut jaunu licencējamu darbību pēc attiecīgās licences vai termiņa atļaujas beigām.

Nedrīkst solīt tūlītēju atsaukšanu ierīcē, kas nav sasniedzama.
Iepriekš izsniegtu apliecību pāreju uz aktuālā standarta noteikumiem sagatavo un pārbauda pirms ierobežojumu aktivizēšanas publiskajā vidē. Ja veca apliecība tehniski paredzēja atcelto pēctermiņu, to tiešsaistē aizstāj ar korektu apliecību un pārbauda klienta licences beigu kontroli. Jau izsniegtas apliecības attālināti neanulē ierīcē, kas nav sasniedzama; atlikušo tehnisko robežu dokumentē CONTROL. Jaunu pēctermiņa piekļuvi neizsniedz.
Nodrošina drošu parakstīšanas atslēgu nomaiņu ar atslēgas identifikatoru, uzticamu atslēgu avotu, pārejas periodu un iepriekš izsniegto apliecību korektu apstrādi.
Privātās atslēgas nekad neglabā repozitorijā.
S16. D1 datu aizsardzība un atjaunošana
D1 glabā tikai kontu, licenču, piekļuves, apstiprināto anketu, statistikas un pārvaldības datus.
Produkta darba dati saglabājas lietotāja ierīcē vai Google Drive atbilstoši produkta arhitektūrai.
Nodrošina:

* Automātiskas ikdienas rezerves kopijas.
* Kopiju glabāšanu nodalīti no avota datubāzes.
* Kopijas izveides datuma un rezultāta uzskaiti.
* Brīdinājumu par neveiksmīgu kopēšanu.
* Praktisku atjaunošanas pārbaudi izolētā datubāzē.
* Atjaunoto ierakstu un savstarpējo saišu pārbaudi.
* Dokumentētu manuālas atjaunošanas kārtību.
* Īpašniekam pieejamu rezerves kopiju statusu.

Izmēģinājuma atjaunošana nedrīkst pārrakstīt dzīvo datubāzi.
Kopiju glabāšanas termiņus saskaņo ar jau apstiprināto datu glabāšanas politiku. RouteMaster esošo kopiju politiku saglabā.
Datubāzes struktūru maina ar secīgām migrācijām, saglabājot esošos ierakstus.
Pirms datu migrācijas izveido pārbaudāmu atjaunošanas punktu.
Kopijās nedrīkst nepamatoti saglabāt jau dzēstus personas datus vai tos padarīt pieejamus neautorizētām personām.
S17. Izstrāde, testēšana un izvietošana
Pirms izstrādes pārbauda jaunākos commit, aktīvos zarus, CONTROL, prasību reģistru, HANDOFF un citu aģentu darbu.
Realizētus punktus pārbauda un saglabā. Atkārtoti tos neizstrādā.
Pārbaudes ietver:

* Reālu un imitētu Google pieslēgšanos, tos skaidri nošķirot.
* Licences piešķiršanu tieši kontam, pirms reģistrācijas un ar aktivizācijas kodu; vienreizēju koda izpirkšanu.
* Fiksētu, no aktivizācijas atkarīgu un beztermiņa licenci.
* Apturēšanu, atsākšanu, atsaukšanu un termiņu beigas bez komerciālās licences pēctermiņa, tostarp savlaicīgus brīdinājumus.
* Konta maiņu un izrakstīšanos; RouteMaster ieeju bez derīgām tiesībām, tostarp ar veciem lokāliem vai importētiem datiem, neuzskatot tos par licences aizstājēju.
* Administratora sesijas un Access/MFA aizsardzību.
* Neatkarīgi piešķirtu testa un publiskās vides beta piekļuvi, abu atļauju atsaukšanu neatkarīgi un dalībnieku piekļuvi.
* Bezsaistes apliecības un atslēgu nomaiņu.
* Demonstrācijas datu nodalīšanu un savu darba datu nesaglabāšanu.
* ADMIN regulējamo izmēģinājumu noklusējumus, individuālos piešķīrumus un vienas pilnas licences tiesības.
* D1 migrācijas, kopijas un atjaunošanu.
* Google Drive sinhronizāciju.
* Esošās funkcionalitātes regresiju.
* Datora un telefona saskarni LV un EN.

Saglabā katra produkta esošos testus, apstiprināto dizainu, versiju vēsturi un izstrādes kārtību.
Testa un publiskās vides datus, atslēgas un piekļuves nodala.
Publiskajā vidē licenču ierobežojumus neieslēdz un PR neapvieno bez īpašnieka atsevišķa apstiprinājuma.
Ja izmaiņas skar datus, piekļuvi vai ārējos pakalpojumus, atjauno privātuma politiku, noteikumus un palīdzību.
S18. Standarta versēšana un CONTROL
Abu produktu GitHub repozitorijos glabā identisku dokumentu:
`docs/CADET-ACCOUNTS-LICENSING-STANDARD.md`
Dokumenta versija: V1.2.
Standarta kopijas abos repozitorijos ir identiskas, ieskaitot prasību identifikatorus S01–S18. Atbilstību pārbauda ar SHA-256 kontrolsummu, izmantojot vienādu UTF-8 kodējumu un LF rindu beigas. Īpašnieka nodoto V1.2 dokumentu kopē nemainītā veidā; katrs aģents nedrīkst radīt savu redakciju. V1.0 un V1.1 paliek Git vēsturē; tām vairs nav priekšroka pār V1.2 jaunākajiem lēmumiem.
Uz dokumentu atsaucas AGENTS.md, HANDOFF vai līdzvērtīgajā pārņemšanas dokumentācijā.
Standarta saturu nemaina atsevišķi katram produktam.
Turpmākās standarta versijas apstiprina tikai produktu īpašnieks. Jauns standarts neaizstāj spēkā esošo, pirms tas nav apstiprināts.
Katra produkta specifiskos nosacījumus glabā tā esošajā produkta dokumentācijā, nevis pārveido kopīgo standartu.
Visas prasības sasaista ar jau esošajiem CONTROL vai prasību reģistra ierakstiem.
Katram punktam norāda:

* Standarta prasības identifikatoru.
* Atbilstošo esošā projekta prasības numuru.
* Atbildīgo aģentu.
* Faktisko realizācijas stāvokli.
* Zaru, commit un versiju.
* Veiktās pārbaudes un pierādījumus.
* Neatrisinātos riskus.
* Aprobācijas statusu.
* Izvietošanas statusu.

Ja punkts jau reģistrēts, papildina esošo ierakstu, nevis veido dublikātu.
Nošķir statusus: plānots, izstrādē, realizēts, automātiski pārbaudīts, pārbaudīts ar imitāciju, gaida testa vidi, gaida aprobāciju, apstiprināts un publicēts.
Neveidot jaunu CONTROL paneli vai paralēlu izstrādes plānu šī standarta ieviešanai.
