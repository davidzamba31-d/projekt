# 🧊 Čo mám v chladničke

Mobilná webová aplikácia (PWA) na sledovanie potravín doma a ich dátumov spotreby. Pripomenie ti, čo treba minúť ako prvé, aby menej jedla skončilo v koši.

Semestrálny projekt na predmet **Vývoj mobilných aplikácií**.

📄 Dokumentácia: [project.md](project.md) · [backlog.md](backlog.md) · [spec.md](spec.md) · [design.md](design.md)

## Funkcie

- ➕ pridanie, úprava a odstránenie potraviny (názov, kategória, množstvo, dátum spotreby)
- 📋 zoznam zoradený podľa dátumu spotreby s farebným stavom: 🟢 v poriadku, 🟠 do 3 dní, 🔴 po spotrebe
- 🏷️ filter podľa kategórie
- 🔔 notifikácia deň pred koncom spotreby
- 🗑️ pri odstránení sa zapíše, či bola potravina zjedená alebo vyhodená
- 📊 štatistika za mesiac a porovnanie s minulým mesiacom
- 📴 funguje offline, dá sa nainštalovať na plochu telefónu
- 🌙 farebný režim: svetlý, tmavý alebo podľa zariadenia

Všetky údaje sú uložené iba v zariadení (IndexedDB), aplikácia nepoužíva server.

## Spustenie

Aplikácia je statická stránka bez buildu. Service worker funguje iba cez `https://` alebo `localhost`, preto ju neotváraj dvojklikom na `index.html`, ale cez lokálny server:

```bash
# možnosť 1 – Node.js
npx serve .

# možnosť 2 – Python
python -m http.server 8000
```

Potom otvor v prehliadači adresu, ktorú server vypíše (napr. `http://localhost:8000`).

### Zverejnenie cez GitHub Pages

1. V repozitári otvor **Settings → Pages**.
2. V časti **Build and deployment** vyber **Source: Deploy from a branch**, vetvu **main** a priečinok **/ (root)**. Klikni **Save**.
3. Po minúte bude aplikácia dostupná na adrese `https://<pouzivatel>.github.io/<repozitar>/`.

> GitHub Pages pre **súkromný** repozitár vyžaduje GitHub Pro, ktorý študenti dostanú zadarmo v GitHub Student Developer Packu. Inak treba repozitár prepnúť na Public.

### Inštalácia do mobilu

- **Android (Chrome):** otvor adresu aplikácie → menu ⋮ → *Nainštalovať aplikáciu* / *Pridať na plochu*.
- **iPhone (Safari):** tlačidlo Zdieľať → *Pridať na plochu*. Notifikácie fungujú na iOS 16.4+ iba v aplikácii pridanej na plochu.

## Testy

Unit testy logiky (stav potraviny, triedenie, validácia, štatistika, texty notifikácií) bežia v Node.js 20+ bez ďalších knižníc:

```bash
npm test
# alebo
node --test
```

## Štruktúra projektu

```
├── index.html              # kostra stránky, navigácia, dialóg
├── manifest.webmanifest    # názov, ikony a vzhľad nainštalovanej aplikácie
├── sw.js                   # service worker: offline cache, kontrola na pozadí, klik na notifikáciu
├── css/style.css           # vzhľad (mobile-first, svetlý/tmavý režim)
├── js/
│   ├── app.js              # router a obrazovky (zoznam, formulár, detail, štatistika, nastavenia)
│   ├── logic.js            # čistá logika bez DOM – testovaná
│   ├── db.js               # práca s IndexedDB
│   ├── notifications.js    # povolenie a odosielanie notifikácií
│   └── tema.js             # farebný režim (svetlý / tmavý / podľa zariadenia)
├── icons/                  # ikony aplikácie
├── tests/logic.test.js     # unit testy
└── package.json            # skripty npm start / npm test
```

## Aktualizácia aplikácie

Pri zmene ľubovoľného súboru zvýš konštantu `VERZIA` v `sw.js` (napr. z `chladnicka-v2` na `chladnicka-v3`). Inak budú mať nainštalované aplikácie stále starú verziu z cache.

## Technológie

HTML, CSS, JavaScript (ES moduly) · IndexedDB · Service Worker · Web App Manifest · Notifications API · Periodic Background Sync · Node.js test runner
