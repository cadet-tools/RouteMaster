# RouteCheck 6.26.5 · CADET.LV

Digitāla topogrāfijas maršruta kartīšu aizpildīšana un automātiska vērtēšana. Strādā pārlūkā bez servera, konta un instalācijas. Nodarbību vadītājs un izglītojamie sazinās tikai ar QR kodiem.

**Atvērt:** https://cadet-tools.github.io/RouteCheck/

**Instrukcija nodarbību vadītājam:** [docs/INSTRUKCIJA.md](docs/INSTRUKCIJA.md) · [English guide](docs/GUIDE.en.md)

[Privātuma politika](https://cadet-tools.github.io/RouteCheck/privatums.html) · [Privacy policy](https://cadet-tools.github.io/RouteCheck/privacy-en.html)

## Kā tas darbojas

1. **Nodarbību vadītājs** atver rīku un ievada maršruta pareizās atbildes un pielaides. Tad viņš publicē uzdevumu, un rīks izveido uzdevuma QR.
2. **Izglītojamais** noskenē QR ar telefonu vai ielīmē uzdevuma saiti RouteWrite sākuma ekrānā. Viņš iziet obligāto pamācību un aizpilda kartīti pa posmiem. Beigās izglītojamais pārskata savas atbildes un iesniedz darbu.
3. Izglītojamā telefons parāda **šifrētu iesnieguma QR**. To var atšifrēt tikai tā nodarbību vadītāja ierīce, kurā uzdevums izveidots.
4. **Nodarbību vadītājs** ieslēdz kameru un skenē iesniegumus pēc kārtas. Katrs darbs uzreiz tiek novērtēts un saglabāts. Rezultātus var lejupielādēt CSV failā (Excel) vai izdrukāt.
5. **Godīgas izpildes režīms:** kopēšana, ielīmēšana vai drukāšana aptur izglītojamā darbu. Atbloķēt to var tikai ar nodarbību vadītāja parakstītu QR kodu.

## Funkcijas

- **Jauns dizains:** gaišā un tumšā tēma, ērts telefonā un uz projektora (QR pilnekrāns ar lielu laika atskaiti).
- **Kopīgs grupas laiks** pēc pasaules (servera) pulksteņa: sagatavošanās laiks, sākums apaļā minūtē, kopīgas beigas. Nākamajai grupai jauns kods ar vienu klikšķi.
- **Vērtēšana pēc nodarbību vadītāja izvēles:** apguves līmenis AP / DA / NA ar paša noteiktām procentu robežām, 10 ballu skala, abi vai procenti. Punkti katram laukam, daļēji punkti atbildei pielaidē. Kartīti var koplietot kopā ar tās vērtēšanas iestatījumiem.
- **Godīga izpilde:** ūdenszīme ar izglītojamā vārdu un darba kodu, satura paslēpšana, kopēšanas, ielīmēšanas, drukāšanas un datora ekrānuzņēmuma taustiņu bloķēšana un reģistrēšana. Telefona ekrānuzņēmumu tīmekļa lapa bloķēt nevar (sk. SECURITY.md).

- Vairāki uzdevumi vienā ierīcē. Katram uzdevumam ir savas atbildes, atslēgas, rezultāti un incidenti. Viss saglabājas pārlūkā un pārdzīvo lapas pārlādi.
- Ievadot iesniegumu, rīks pats atrod, kuram uzdevumam tas pieder.
- Rezerves kopija (JSON fails): datu atjaunošanai un pārnešanai uz citu datoru vai telefonu.
- Rezultāti: kopsavilkuma tabula, katra darba pārbaude pa šūnām, CSV eksports (kopsavilkums un detalizēts), druka, darba dzēšana.
- Izglītojamā atbildes saglabājas telefonā. Ja lapa nejauši aizveras, darbu var turpināt. Iesnieguma QR paliek redzams arī pēc pārlādes.
- Koordinātēm katrā kartītē izvēlas 4, 6, 8, 10 vai 12 ciparus. X un Y pielaidi piemēro atsevišķi (noklusējums ±2). Direkcijas leņķis ±2° ar 0°/360° robežu. Attālums ±1 mm kartē (1:25 000 → ±25 m) vai pielaide metros. Katram posmam var iestatīt individuālu pielaidi.
- QR lasīšana visos pārlūkos: BarcodeDetector, ja pārlūks to atbalsta, citādi jsQR (ielādējas tikai tad, kad vajag).
- Kompakti QR kodi: ECDH P-256 + AES-GCM un saspiešana. 11 posmu darba iesniegums ir aptuveni QR versija 19.

## Lokāla palaišana un testi

```sh
python3 -m http.server 8000     # atver http://localhost:8000/
node tests/run.cjs              # Node.js 22, bez npm atkarībām
```

Kameras piekļuvei un šifrēšanai vajag HTTPS vai `localhost`. Ja `index.html` atver kā failu, kamera nedarbojas.

## Mapju struktūra

```text
index.html             Lapas karkass un skriptu secība
css/main.css           Dizains, responsivitāte, druka
js/core/state.js       Kopīgais stāvoklis un noklusējumi
js/core/clock.js       Pasaules pulkstenis, grupas laika logs
js/core/store.js       Nodarbību vadītāja darba vide (localStorage), rezerves kopija
js/core/grading.js     Vērtēšana
js/core/tasks.js       Aktīvais uzdevums
js/core/crypto.js      ECDH/HKDF/AES-GCM, ECDSA, saspiešana
js/core/qr.js          QR zīmēšana, kameras skeneris, sērijveida skenēšana
js/core/submissions.js Publicēšana, iesniegšana, imports
js/core/security.js    Incidenti, bloķējums, izglītojamā melnraksts
js/ui/*.js             Skati
js/vendor/             qrcode.js (MIT), jsQR.js (Apache-2.0)
assets/fonts/          Barlow, IBM Plex Mono (OFL)
tests/run.cjs          Automatizētie testi
docs/                  Instrukcija, arhitektūra, drošība, testēšana
```

## Ierobežojumi

Skatīt [docs/SECURITY.md](docs/SECURITY.md). Galvenais: dati glabājas tikai nodarbību vadītāja pārlūkā, tāpēc regulāri jālejupielādē rezerves kopija. Godīgas izpildes režīms ir atturēšanas līdzeklis, nevis neapejama kontrole.
