# RouteTools un RouteDemo: kur apstājāmies

Šo lapu atjauno kopā ar katru saglabāto soli. Ar to un [AGENTS.md](../AGENTS.md) pietiek, lai turpinātu bez vecajām sarunām.

**Atjaunots:** 2026-12-28. **Posms:** sākums; GitHub stāvoklis pārbaudīts, zari izveidoti.

## 1. Kur ir darbs

| Repozitorijs | Zars | Bāze | Kas tur ir |
|---|---|---|---|
| `RouteMaster` (publisks) | `claude/project-thread-8yfqub` | `a939561` (Studio testa zars `claude/project-thread-yow1nj`, 5.19.503) | Jaunrakstīts kods, integrācija, dokumentācija |
| `virtual-compass-v2` (privāts) | `claude/project-thread-8yfqub` | `b1b03a6` (dzinēja zars `claude/project-thread-j83w82`) | RouteDemo tāfeles paka no V2 koda |

**Saderīgā fiksētā versija:** RouteMaster `a939561` ar dzinēju **0.32.0** no `b1b03a6`; SHA-256 ir `engine.lock.json` un sakrīt ar būvi no šī commit (pārbaudīts 2026-12-28).

Citi zari, kurus šis darbs nemaina: `main` (`d1198dd`, 5.18.0), Studio `yow1nj`, RouteGo `claude/project-thread-ul0i95` (`9dc528c`, PR 94).

## 2. Robežas

- Raksta tikai abos zaros augstāk. `main`, Studio un RouteGo zarus neaiztiek, neapvieno un neizmanto force push.
- Neko neizvieto: ne publisko vidi, ne Studio, RouteGo vai V2 testa vidi. Jaunai videi vai darbplūsmai vajag īpašnieka atļauju.
- Privātais V2 un dzinēja kods, to būves un avota kartes publiskajā repozitorijā nenonāk.
