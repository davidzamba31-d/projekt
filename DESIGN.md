# Dizajn dokument – Čo mám v chladničke

## 1. Účel dokumentu

Dokument popisuje, **ako** bude aplikácia postavená: architektúru, dátový model, obrazovky, notifikácie a hlavné technické rozhodnutia. Požiadavky sú v [SPEC.md](SPEC.md).

## 2. Prehľad architektúry

Aplikácia používa architektúru **MVVM** odporúčanú pre Android, s tromi vrstvami:

```mermaid
flowchart TD
    UI["UI vrstva<br/>Jetpack Compose obrazovky"] -->|udalosti| VM["ViewModel<br/>stav obrazovky (StateFlow)"]
    VM -->|stav| UI
    VM --> REPO["Repository<br/>PotravinyRepository, HistoriaRepository"]
    REPO --> DAO["Room DAO"]
    DAO --> DB[("SQLite databáza")]
    WORKER["ExpiryCheckWorker<br/>(WorkManager)"] --> REPO
    WORKER --> NOTIF["NotificationManager"]
    REPO2["SettingsRepository"] --> DS[("DataStore<br/>nastavenia")]
    VM --> REPO2
    WORKER --> REPO2
```

- **UI vrstva** iba zobrazuje stav a posiela udalosti (klik, zmena textu), neobsahuje logiku.
- **ViewModel** drží stav obrazovky ako `StateFlow`, spracúva udalosti a volá repository. Prežije otočenie obrazovky.
- **Data vrstva** (repository + Room + DataStore) je jediný zdroj pravdy pre dáta.

## 3. Štruktúra projektu

```
sk.example.chladnicka
├── data
│   ├── local
│   │   ├── AppDatabase.kt
│   │   ├── PotravinaEntity.kt, HistoriaEntity.kt
│   │   ├── PotravinaDao.kt, HistoriaDao.kt
│   │   └── Converters.kt          // LocalDate <-> Long
│   ├── PotravinyRepository.kt
│   ├── HistoriaRepository.kt
│   └── SettingsRepository.kt      // DataStore
├── domain
│   ├── Kategoria.kt               // enum
│   ├── StavPotraviny.kt           // enum + výpočet stavu
│   └── Statistika.kt              // výpočet percent
├── ui
│   ├── zoznam/    (ZoznamScreen, ZoznamViewModel)
│   ├── formular/  (FormularScreen, FormularViewModel)
│   ├── detail/    (DetailScreen, DetailViewModel)
│   ├── statistika/(StatistikaScreen, StatistikaViewModel)
│   ├── nastavenia/(NastaveniaScreen, NastaveniaViewModel)
│   ├── navigation/AppNavHost.kt
│   └── theme/
├── notifications
│   ├── ExpiryCheckWorker.kt
│   └── NotificationHelper.kt
└── MainActivity.kt
```

Závislosti (DAO, repository) sa vytvárajú ručne v triede `AppContainer` v `Application`, pre rozsah MVP nie je potrebný Hilt.

## 4. Dátový model (Room)

```mermaid
erDiagram
    POTRAVINA {
        int id PK
        string nazov
        string kategoria
        string mnozstvo "nullable"
        long datumSpotreby "epoch day"
        long datumPridania "epoch day"
    }
    HISTORIA {
        int id PK
        string nazov
        string kategoria
        string vysledok "ZJEDENE / VYHODENE"
        long datumOdstranenia "epoch day"
    }
```

- **Dve nezávislé tabuľky.** Záznam histórie si kopíruje názov a kategóriu, takže štatistika funguje aj po odstránení potraviny.
- **Dátumy** sa ukladajú ako `LocalDate.toEpochDay()` (Long) cez `TypeConverter`. Porovnávanie a triedenie sú tak jednoduché a nehrá úlohu časová zóna.
- **Kategória a výsledok** sú v kóde `enum`, v databáze sa ukladajú ako text.

### Hlavné dotazy
| DAO metóda | Účel |
|---|---|
| `getAll(): Flow<List<PotravinaEntity>>` | zoznam zoradený podľa `datumSpotreby ASC` |
| `getByKategoria(k): Flow<List<…>>` | filter |
| `getById(id)` | detail / úprava |
| `getExpiringOn(day: Long)` | pre worker – potraviny so spotrebou zajtra |
| `insert / update / delete` | CRUD |
| `HistoriaDao.countByVysledok(od, do)` | štatistika za mesiac |

Odstránenie potraviny spolu so zápisom do histórie prebieha v **jednej transakcii** (`@Transaction`), aby sa dáta nedostali do nekonzistentného stavu.

## 5. Obrazovky a navigácia

```mermaid
flowchart LR
    Z[Zoznam] -->|+| F[Formulár - nový]
    Z -->|klik na položku| D[Detail]
    D -->|Upraviť| F2[Formulár - úprava]
    D -->|Odstrániť| DLG{{Dialóg<br/>Zjedené / Vyhodené}}
    DLG --> Z
    Z --> S[Štatistika]
    Z --> N[Nastavenia]
    NOTIF([Notifikácia]) -.->|deep link id| D
```

Navigácia je cez **Navigation Compose**. Trasy: `zoznam`, `formular?id={id}` (bez id = nová potravina), `detail/{id}`, `statistika`, `nastavenia`.

### Stav obrazovky (príklad: Zoznam)
```kotlin
data class ZoznamUiState(
    val potraviny: List<PotravinaUi> = emptyList(),
    val vybranaKategoria: Kategoria? = null,
    val nacitava: Boolean = true
)

data class PotravinaUi(
    val id: Int,
    val nazov: String,
    val mnozstvo: String?,
    val datumSpotreby: LocalDate,
    val zostavaDni: Long,
    val stav: StavPotraviny   // OK / COSKORO / PO_SPOTREBE
)
```

Stav potraviny sa **nepočíta v databáze**, ale v doméne pri mapovaní, pretože závisí od dnešného dátumu.

## 6. Notifikácie

1. Pri štarte aplikácie sa naplánuje `PeriodicWorkRequest` (interval 24 h, prvý beh približne o 9:00) s `ExistingPeriodicWorkPolicy.KEEP`, aby nevznikali duplicity.
2. `ExpiryCheckWorker`:
   - prečíta nastavenie z DataStore, a ak sú notifikácie vypnuté, skončí,
   - zavolá `getExpiringOn(dnes + 1)`,
   - pri 1 potravine zobrazí notifikáciu s jej názvom a deep linkom na detail,
   - pri viacerých zobrazí jednu súhrnnú notifikáciu („3 potraviny ti zajtra expirujú“), ktorá otvorí zoznam.
3. WorkManager si naplánované úlohy pamätá aj po reštarte telefónu (požiadavka N3).
4. Na Androide 13+ sa za behu žiada povolenie `POST_NOTIFICATIONS`. Ak ho používateľ odmietne, nastavenie sa zobrazí ako vypnuté.

## 7. Technické rozhodnutia

| Rozhodnutie | Zvolené | Alternatíva | Prečo |
|---|---|---|---|
| UI | Jetpack Compose | XML layouty | moderný štandard, menej kódu, jednoduchšie stavy |
| Úložisko | Room | SharedPreferences, súbor | štruktúrované dáta, dotazy, triedenie, `Flow` |
| Nastavenia | DataStore | SharedPreferences | asynchrónne, odporúčané Googlom |
| Plánovanie | WorkManager | AlarmManager | prežije reštart, šetrí batériu; presný čas nie je nutný |
| DI | ručný `AppContainer` | Hilt | malý projekt, menej konfigurácie |
| Dátumy | `java.time.LocalDate` | `Date`, Long timestamp | čitateľné API bez časových zón, dostupné od API 26 |

## 8. Testovanie

- **Unit testy:** výpočet `StavPotraviny` (hraničné dni 0, 3, 4, −1), výpočet štatistiky a porovnania mesiacov, validácia formulára vo ViewModeli.
- **Testy databázy:** in-memory Room databáza, overenie triedenia, filtra a transakcie odstránenia.
- **Manuálne testy:** podľa akceptačných kritérií v SPEC.md, vrátane reštartu telefónu a tmavého režimu.

## 9. Možné rozšírenia po MVP

Skenovanie čiarových kódov (ML Kit), zdieľaná chladnička (Firebase), návrhy receptov, export/záloha dát. Architektúra s repository vrstvou umožňuje pridať vzdialený zdroj dát bez zmeny UI.
