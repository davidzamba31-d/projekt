# Backlog – Čo mám v chladničke

## Initiative

**Znížiť množstvo vyhodeného jedla u používateľov.** Podiel vyhodených potravín (vyhodené / všetky odstránené) klesne o 30 % počas prvých 2 mesiacov používania aplikácie.

*Meranie:* pri odstránení potraviny používateľ označí, či ju zjedol alebo vyhodil (pozri Epic 4).

---

## Epic 1: Evidencia potravín

Používateľ si vie rýchlo zapísať, čo má doma, a údaje upravovať.

**US 1.1:** Ako používateľ chcem pridať potravinu s názvom, kategóriou, množstvom a dátumom spotreby, aby som mal prehľad, čo mám doma.
- Tasks: úložisko `potraviny` v IndexedDB (db.js), obrazovka s formulárom, výber dátumu s rýchlymi voľbami (Zajtra, +3 dni…), validácia povinných polí (logic.js)

**US 1.2:** Ako používateľ chcem upraviť údaje potraviny, aby som mohol opraviť chybu alebo zmeniť množstvo.
- Tasks: obrazovka detailu, predvyplnený formulár na úpravu, uloženie zmien do IndexedDB

**US 1.3:** Ako používateľ chcem pri odstránení potraviny označiť, či som ju zjedol alebo vyhodil, aby aplikácia vedela počítať štatistiku.
- Tasks: dialóg „Zjedené / Vyhodené“, zápis do úložiska `historia` a odstránenie potraviny v jednej transakcii

---

## Epic 2: Prehľad dátumov spotreby

Používateľ na prvý pohľad vidí, čo treba minúť ako prvé.

**US 2.1:** Ako používateľ chcem vidieť zoznam potravín zoradený podľa dátumu spotreby, aby som vedel, čo mám zjesť najskôr.
- Tasks: hlavná obrazovka so zoznamom, funkcia `zoradit()` podľa dátumu spotreby, router medzi obrazovkami

**US 2.2:** Ako používateľ chcem, aby boli potraviny farebne odlíšené podľa stavu (zelená = OK, oranžová = do 3 dní, červená = po spotrebe), aby som problém videl bez čítania dátumov.
- Tasks: funkcia na výpočet stavu z dátumu, farebné označenie položky, legenda farieb

**US 2.3:** Ako používateľ chcem filtrovať potraviny podľa kategórie, aby som rýchlo našiel napr. všetky mliečne výrobky.
- Tasks: filtrovacie chipy nad zoznamom, funkcia `filtrovat()`

---

## Epic 3: Upozornenia na expiráciu

Aplikácia používateľovi pripomenie potraviny, aj keď ju práve nemá otvorenú.

**US 3.1:** Ako používateľ chcem dostať notifikáciu deň pred koncom spotreby, aby som nezabudol potravinu zjesť.
- Tasks: funkcia `expirujuZajtra()`, kontrola pri otvorení aplikácie, Periodic Background Sync v service workeri, zobrazenie notifikácie cez service worker

**US 3.2:** Ako používateľ chcem po kliknutí na notifikáciu otvoriť danú potravinu, aby som ju hneď mohol označiť ako zjedenú.
- Tasks: URL detailu v dátach notifikácie, obsluha `notificationclick` v service workeri

**US 3.3:** Ako používateľ chcem povoliť alebo zakázať notifikácie, aby ma aplikácia neotravovala, keď nechcem.
- Tasks: žiadosť o povolenie notifikácií (Notifications API), prepínač v nastaveniach, uloženie nastavenia do IndexedDB

---

## Epic 4: Štatistika plytvania

Používateľ vidí, či sa jeho návyky zlepšujú.

**US 4.1:** Ako používateľ chcem vidieť, koľko potravín som tento mesiac zjedol a koľko vyhodil, aby som vedel, či plytvám menej.
- Tasks: funkcia `statistikaMesiaca()`, obrazovka štatistiky, zobrazenie pomeru (čísla a pruhový graf)

**US 4.2:** Ako používateľ chcem porovnať aktuálny mesiac s predchádzajúcim, aby som videl, či sa zlepšujem.
- Tasks: funkcia `porovnanie()`, zobrazenie šípky hore/dole

---

## Epic 5: Inštalácia a offline režim

Aplikácia sa správa ako bežná mobilná aplikácia.

**US 5.1:** Ako používateľ chcem aplikáciu nainštalovať na plochu telefónu, aby som ju otváral ako bežnú aplikáciu.
- Tasks: Web App Manifest, ikony (aj maskable), návod na inštaláciu v nastaveniach

**US 5.2:** Ako používateľ chcem aplikáciu používať aj bez internetu, napr. v obchode bez signálu.
- Tasks: service worker s cache súborov aplikácie, verzovanie cache pri aktualizácii

**US 5.3:** Ako používateľ chcem si vybrať svetlý, tmavý alebo režim podľa zariadenia, aby sa mi aplikácia príjemne používala vo dne aj večer.
- Tasks: tmavé farby cez atribút `data-tema` v CSS, modul tema.js s uložením voľby do localStorage, skript v `<head>` proti bliknutiu, výber režimu v nastaveniach, sledovanie zmeny režimu zariadenia
