# RouteLab un kopīgais serveris

Priekšlikums Studio un servera uzturētājam. **Serveris nav mainīts**, šeit ir tikai tas, kas jau strādā ar pašreizējo V12, un tas, kam vajadzētu jaunu versiju. Jaunu versiju gatavo atsevišķai testa integrācijai; publisko serveri izvieto tikai īpašnieks.

**Studio atbilde (2026-12-30, `docs/INTEGRATION-PLAN.md` Studio zarā):** priekšlikums ir derīgs, bet ne šajā laidienā. `Code.gs` paliek V12; nākamo versiju Studio gatavo vienu visiem moduļiem ar vispārīgiem nosaukumiem, RouteLab dod papildinājumu. Tāpēc 2. sadaļas ierobežojumi šajā laidienā paliek.

## 1. Kas strādā jau tagad, bez servera izmaiņām

| Vajadzība | Kā |
|---|---|
| Attālināta rezultāta nodošana | `inbox.put` ar tekstu `lab=1&submit=<šifrēts kods>`. Uzdevumā ir tikai iesūtnes publiskais numurs `ib`; atslēga paliek vadītājam. RouteMaster to saņem kā citus attālinātos darbus un apstiprina (`inbox.ack`) tikai pēc saglabāšanas |
| Atkārtota sūtīšana | dublikātu nerada: serverī pēc ieraksta ID, RouteMaster pēc satura kontrolsummas |
| Dalībnieks redz, vai saņemts | `inbox.status` |
| Nokavēts darbs | serveris pieraksta saņemšanas laiku. Vadītājs redz atzīmi «Serveris saņēma pēc termiņa» un «Ierīces pulkstenis nesakrīt ar serveri» |

Nosūtīšanu ieslēdz vadītājs katram darbam. QR, teksts un datne paliek vienmēr. Klients ir tas pats `routeInbox` un `routeShortcode`, ko lieto RouteCards un RouteWrite (būve to paņem no `family.js`).

## 2. Ko tas nenodrošina

Serveris nezina, kad darbs **sākts**, un uzdevums jau ir dalībnieka ierīcē. Tāpēc šodien nevar droši:

- neļaut sākt pirms sākuma vai pēc termiņa (pārbauda ierīce, pulksteni var pagriezt);
- ierobežot darba laiku no īstā sākuma un mēģinājumu skaitu (dzēšot pārlūka datus, var sākt no jauna);
- atsaukt vai pagarināt piekļuves kodu citā ierīcē. `access.js` ir **demonstrācija**, un saskarnē tas ir rakstīts.

## 3. Kas vajadzīgs jaunā servera versijā (V13, priekšlikums)

`session.open` un `work.submit` jau dod gandrīz visu: servera laiku, termiņu, vietas, personīgos kodus, vienu sesiju mēģinājumam. Tie prasa `grade.key` ar maršruta kartītes vērtēšanas datiem un atbilžu tabulu, un RouteLab darbam tādu nav. Priekšlikums ir sesija bez servera vērtēšanas:

| Izsaukums | Izmaiņa |
|---|---|
| `lab.open {inbox, key, task, meta}` | vadītājs reģistrē darbu: `meta` ir `from`, `dl`, `limit`, `attempts`, `access`, `seats`, `codes` (jaucējvērtības). Bez nosaukuma, vārdiem un uzdevumu satura |
| `session.open` | ja darbs reģistrēts ar `lab.open`, pārbauda arī `from` un mēģinājumu skaitu vienam `pid`; atdod `token`, `startedAt`, `deadline`, `now` kā tagad |
| `lab.submit {token, id, text}` | kā `work.submit`, bet bez `a` un bez vērtēšanas: atomāri saglabā šifrēto darbu un aizver sesiju; pēc termiņa saglabā ar `late: 1` |
| `inbox.take` | šiem ierakstiem pievieno `lab {startedAt, deadline, late, att, pid}` |
| `lab.set {inbox, key, task, meta}` | pagarināt vai atsaukt; tas pats aizstāj demonstrācijas piekļuves kodu |

**Kontrolētam darbam** papildus: uzdevuma datni var turēt serverī (`lab.sheet`) un izsniegt tikai pēc `session.open`. Tad to nevar atvērt pirms laika. Datne ar kartēm ir 0,3–5 MB, bet tagadējā teksta robeža ir 60 000 zīmju, tāpēc vajag citu krātuvi. To ieteicams atlikt.

**Paliek nemainīgs:** pareizās atbildes un vērtēšana ir vadītāja ierīcē, serveris saturu nevar atšifrēt, vārdu serverī nav, klients strādā ar serveri no V9 (vecākam rāda tikai QR, tekstu un datni). Maksas ierobežojumu tas neievieš.

## 4. Jautājumi Studio

1. Vai V13 veidot kā paplašinājumu `sessions` tabulai (kolonna `kind`) vai atsevišķu tabulu?
2. Kurš pavediens gatavo `Code.gs` un `tests/apps-script.cjs`, lai RouteGo, RoutePlay un RouteLab nemaina vienu failu vienlaikus? RouteLab var sagatavot savu daļu kā atsevišķu ielāpu.
3. Vai RoutePlay sesijām der tie paši `lab.open` un `lab.submit` ar vispārīgāku nosaukumu (`run.open`, `run.submit`)?
