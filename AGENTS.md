# RouteMaster izstrādes noteikumi

- Jauno Route ekosistēmu izstrādā `cadet-tools/RouteMaster`. Publisko `cadet-tools/RouteCheck` izmanto lasīšanai un avota versiju pārbaudei.
- `baseline/routecheck` ir fiksēta RouteCheck kopija salīdzināšanas testiem. Moduļus veido ārpus šīs mapes. Avota izcelsmi un pārbaudes skaties [Stage 0 pārskatā](docs/STAGE-0.md).
- Lieto jēdzienus «vadītājs», «dalībnieks», «aktivitāte», «grupa» un «rezultāts». Pārnesto saskarni uztur latviski un angliski, gaišajā un tumšajā tēmā, datorā un telefonā.
- Saglabā veco saišu, QR kodu un datu formātu saderību. Pārbaudi saglabāšanu, dublikātus, incidentus, atļaujas un pārkārtojumus pēc moduļa robežas maiņas.
- Testos lieto izdomātus datus. Reāli iesniegumi, rezultāti, piekļuves dati, privātās atslēgas un darba vides faili nedrīkst nonākt repozitorijā.
- Jaunajiem moduļiem paredzi Route saimes glabātuves vārdtelpu un ierobežo servisa darbinieka tvērumu. Avota kopiju darbini atsevišķā tīmekļa izcelsmē. Testos izmanto lokālo režīmu un izolētus pārlūka profilus.
- Dalībnieka saite piešķir piekļuvi konkrētai aktivitātei. Vadītāja darbību autorizāciju pārbauda darbības ieejas punktā. Privātus ierakstus aizsargā to glabāšana un piekļuves robežas.
- Pirms katra pārnešanas posma izpildi `node baseline/routecheck/tests/run.cjs`. Jaunajam modulim pārbaudi arī tam atbilstošo plūsmu no [testu matricas](docs/STAGE-0.md). Lomu vai datu formāta izmaiņas dokumentē [arhitektūrā](docs/ARCHITECTURE.md).
- Pirms sākt RouteWrite nodalīšanu, sagaidi 0. posma apstiprinājumu.
