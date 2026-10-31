# Backlog – Čo mám v chladničke

## Initiative

**Znížiť množstvo vyhodeného jedla u používateľov.** Podiel vyhodených potravín (vyhodené / všetky odstránené) klesne o 30 % počas prvých 2 mesiacov používania aplikácie.

*Meranie:* pri odstránení potraviny používateľ označí, či ju zjedol alebo vyhodil (pozri Epic 4).

---

## Epic 1: Evidencia potravín

Používateľ si vie rýchlo zapísať, čo má doma, a údaje upravovať.

**US 1.1:** Ako používateľ chcem pridať potravinu s názvom, kategóriou, množstvom a dátumom spotreby, aby som mal prehľad, čo mám doma.
- Tasks: Room entita `Potravina` a DAO, obrazovka s formulárom, výber dátumu (DatePicker), validácia povinných polí

**US 1.2:** Ako používateľ chcem upraviť údaje potraviny, aby som mohol opraviť chybu alebo zmeniť množstvo.
- Tasks: detail potraviny, predvyplnený formulár na úpravu, update v databáze

**US 1.3:** Ako používateľ chcem pri odstránení potraviny označiť, či som ju zjedol alebo vyhodil, aby aplikácia vedela počítať štatistiku.
- Tasks: dialóg „Zjedené / Vyhodené“, uloženie záznamu do histórie, odstránenie zo zoznamu

---

## Epic 2: Prehľad dátumov spotreby

Používateľ na prvý pohľad vidí, čo treba minúť ako prvé.

**US 2.1:** Ako používateľ chcem vidieť zoznam potravín zoradený podľa dátumu spotreby, aby som vedel, čo mám zjesť najskôr.
- Tasks: hlavná obrazovka so zoznamom (LazyColumn), dotaz s triedením podľa dátumu, ViewModel so StateFlow

**US 2.2:** Ako používateľ chcem, aby boli potraviny farebne odlíšené podľa stavu (zelená = OK, oranžová = do 3 dní, červená = po spotrebe), aby som problém videl bez čítania dátumov.
- Tasks: funkcia na výpočet stavu z dátumu, farebné označenie položky, legenda farieb

**US 2.3:** Ako používateľ chcem filtrovať potraviny podľa kategórie, aby som rýchlo našiel napr. všetky mliečne výrobky.
- Tasks: filtrovacie chipy nad zoznamom, filtrovanie vo ViewModeli

---

## Epic 3: Upozornenia na expiráciu

Aplikácia používateľovi pripomenie potraviny, aj keď ju práve nemá otvorenú.

**US 3.1:** Ako používateľ chcem dostať notifikáciu deň pred koncom spotreby, aby som nezabudol potravinu zjesť.
- Tasks: notifikačný kanál, denný WorkManager job, ktorý vyhľadá potraviny s expiráciou zajtra, zobrazenie notifikácie

**US 3.2:** Ako používateľ chcem po kliknutí na notifikáciu otvoriť danú potravinu, aby som ju hneď mohol označiť ako zjedenú.
- Tasks: PendingIntent s ID potraviny, navigácia na detail

**US 3.3:** Ako používateľ chcem povoliť alebo zakázať notifikácie, aby ma aplikácia neotravovala, keď nechcem.
- Tasks: žiadosť o povolenie notifikácií (Android 13+), prepínač v nastaveniach, uloženie nastavenia (DataStore)

---

## Epic 4: Štatistika plytvania

Používateľ vidí, či sa jeho návyky zlepšujú.

**US 4.1:** Ako používateľ chcem vidieť, koľko potravín som tento mesiac zjedol a koľko vyhodil, aby som vedel, či plytvám menej.
- Tasks: dotaz na históriu podľa mesiaca, obrazovka štatistiky, zobrazenie pomeru (napr. percentá alebo jednoduchý graf)

**US 4.2:** Ako používateľ chcem porovnať aktuálny mesiac s predchádzajúcim, aby som videl, či sa zlepšujem.
- Tasks: výpočet rozdielu oproti minulému mesiacu, zobrazenie šípky hore/dole
