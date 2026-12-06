# Špecifikácia – Čo mám v chladničke

## 1. Účel dokumentu

Dokument popisuje, **čo** má aplikácia robiť: funkčné a nefunkčné požiadavky, dátové údaje a akceptačné kritériá pre MVP. Ako bude aplikácia postavená, popisuje [design.md](design.md).

## 2. Rozsah

Progresívna webová aplikácia (PWA) pre jedného používateľa, ktorá sa dá nainštalovať do mobilu (Android aj iPhone) a funguje úplne offline. Používateľ si eviduje potraviny a ich dátumy spotreby, dostáva upozornenia pred expiráciou a vidí štatistiku zjedených a vyhodených potravín.

Mimo rozsahu MVP je skenovanie čiarových kódov, zdieľanie medzi používateľmi, recepty, nákupný zoznam, publikovanie v obchodoch s aplikáciami a cloudová záloha (zdôvodnenie je v [project.md](project.md)).

## 3. Pojmy

| Pojem | Význam |
|---|---|
| Potravina | Položka v chladničke/špajzi s názvom, kategóriou, množstvom a dátumom spotreby |
| Dátum spotreby | Dátum, do ktorého treba potravinu minúť (zadáva používateľ) |
| Stav potraviny | Odvodený z dátumu spotreby: *OK*, *Čoskoro expiruje*, *Po spotrebe* |
| Záznam histórie | Údaj o odstránenej potravine: zjedená alebo vyhodená a kedy |

## 4. Dátové údaje

### Potravina
| Pole | Typ | Povinné | Pravidlá |
|---|---|---|---|
| id | celé číslo | áno | generuje sa automaticky |
| nazov | text | áno | 1 – 50 znakov |
| kategoria | výber | áno | Mliečne, Mäso a ryby, Ovocie a zelenina, Pečivo, Hotové jedlá, Iné |
| mnozstvo | text | nie | max. 20 znakov, napr. „500 g“, „2 ks“ |
| datumSpotreby | dátum | áno | môže byť aj v minulosti (zápis už expirovanej potraviny) |
| datumPridania | dátum | áno | nastaví sa automaticky na dnešný dátum |

### Záznam histórie
| Pole | Typ | Pravidlá |
|---|---|---|
| id | celé číslo | generuje sa automaticky |
| nazov | text | skopíruje sa z potraviny |
| kategoria | výber | skopíruje sa z potraviny |
| vysledok | výber | ZJEDENE / VYHODENE |
| datumOdstranenia | dátum | dnešný dátum |

### Pravidlo stavu potraviny
- **Po spotrebe** (červená): dátum spotreby < dnes
- **Čoskoro expiruje** (oranžová): dnes ≤ dátum spotreby ≤ dnes + 3 dni
- **OK** (zelená): dátum spotreby > dnes + 3 dni

## 5. Funkčné požiadavky

| ID | Požiadavka | User story |
|---|---|---|
| F1 | Používateľ vie pridať potravinu cez formulár s poľami podľa kap. 4. Dátum spotreby sa dá zadať aj rýchlymi voľbami (Dnes, Zajtra, +3 dni, +1 týždeň, +2 týždne). | US 1.1 |
| F2 | Formulár nedovolí uložiť potravinu bez názvu, kategórie alebo dátumu spotreby a pri chýbajúcom poli zobrazí chybovú hlášku. | US 1.1 |
| F3 | Používateľ vie upraviť ktorékoľvek pole existujúcej potraviny. | US 1.2 |
| F4 | Pri odstránení sa zobrazí dialóg s voľbou *Zjedené* / *Vyhodené* / *Zrušiť*. Po výbere sa vytvorí záznam histórie a potravina zmizne zo zoznamu. | US 1.3 |
| F5 | Hlavná obrazovka zobrazuje všetky potraviny zoradené podľa dátumu spotreby vzostupne. | US 2.1 |
| F6 | Každá položka zoznamu zobrazuje názov, množstvo, dátum spotreby, počet zostávajúcich dní a farbu stavu. | US 2.2 |
| F7 | Zoznam sa dá filtrovať podľa jednej kategórie alebo zobraziť všetky. | US 2.3 |
| F8 | Aplikácia skontroluje potraviny, ktorým zajtra končí spotreba, pri každom otvorení (a návrate do aplikácie) a v nainštalovanej aplikácii v Chrome aj na pozadí (Periodic Background Sync). Zobrazí notifikáciu, pri viacerých potravinách jednu súhrnnú. Každá potravina sa v jeden deň oznámi najviac raz. | US 3.1 |
| F9 | Kliknutie na notifikáciu jednej potraviny otvorí jej detail, pri súhrnnej notifikácii sa otvorí hlavný zoznam. | US 3.2 |
| F10 | V nastaveniach sa dajú notifikácie zapnúť a vypnúť (predvolene vypnuté). Pri zapnutí aplikácia požiada prehliadač o povolenie. Ak ho používateľ odmietne, prepínač zostane vypnutý a zobrazí sa vysvetlenie. | US 3.3 |
| F11 | Obrazovka štatistiky zobrazuje pre aktuálny mesiac počet zjedených a vyhodených potravín a percento vyhodených. | US 4.1 |
| F12 | Štatistika zobrazuje rozdiel percenta vyhodených oproti predchádzajúcemu mesiacu (lepšie / horšie / bez zmeny). | US 4.2 |
| F13 | Pri prázdnom zozname aplikácia zobrazí informačný text a výzvu na pridanie prvej potraviny. | – |
| F14 | V nastaveniach je tlačidlo *Skontrolovať teraz*, ktoré okamžite pošle notifikáciu o potravinách expirujúcich zajtra (aj na predvedenie funkcie). | US 3.1 |
| F15 | Nastavenia obsahujú návod na inštaláciu aplikácie na plochu pre Android a iPhone. | US 5.1 |
| F16 | V nastaveniach si používateľ vyberie farebný režim: *Svetlý*, *Tmavý* alebo *Podľa zariadenia* (predvolené). Pri voľbe *Podľa zariadenia* sa aplikácia prepne hneď, keď sa zmení režim telefónu. Voľba sa zapamätá. | US 5.3 |

## 6. Nefunkčné požiadavky

| ID | Požiadavka |
|---|---|
| N1 | **Platforma:** aktuálne verzie prehliadačov Chrome (Android, počítač), Safari (iOS 16.4+), Firefox a Edge. Notifikácie na iPhone fungujú iba v aplikácii pridanej na plochu. |
| N2 | **Offline:** po prvom načítaní fungujú všetky funkcie bez internetu (service worker + cache). Aplikácia nekomunikuje so žiadnym serverom. |
| N3 | **Perzistencia:** dáta sú uložené v IndexedDB a prežijú zatvorenie aplikácie aj reštart telefónu. |
| N4 | **Rýchlosť:** pridanie potraviny zaberie bežnému používateľovi do 15 sekúnd, zoznam do 200 položiek sa načíta bez viditeľného oneskorenia. |
| N5 | **Použiteľnosť:** stav potraviny je okrem farby vyjadrený aj textom/ikonou (kvôli farbosleposti). Ovládacie prvky majú min. 48 dp. |
| N6 | **Jazyk:** používateľské rozhranie je v slovenčine vrátane správneho skloňovania (1 deň, 2 dni, 5 dní). |
| N7 | **Vzhľad:** mobile-first dizajn, svetlý a tmavý režim (podľa voľby používateľa alebo zariadenia). Pri otvorení aplikácie nesmie stránka bliknúť v nesprávnom režime. |
| N8 | **Súkromie:** dáta sa ukladajú iba lokálne v zariadení. |
| N9 | **Inštalovateľnosť:** aplikácia spĺňa podmienky PWA (manifest, ikony, service worker, HTTPS) a dá sa pridať na plochu. |
| N10 | **Bezpečnosť:** všetok text od používateľa sa pred vložením do stránky escapuje (ochrana pred XSS). |

## 7. Obrazovky (prehľad)

1. **Zoznam potravín** (hlavná): zoznam, filter kategórií, tlačidlo „+“, navigácia na štatistiku a nastavenia
2. **Pridať / upraviť potravinu:** formulár
3. **Detail potraviny:** údaje, tlačidlá *Upraviť* a *Odstrániť*
4. **Štatistika:** čísla za aktuálny mesiac a porovnanie s minulým
5. **Nastavenia:** výber farebného režimu, prepínač notifikácií, tlačidlo *Skontrolovať teraz*, návod na inštaláciu

## 8. Akceptačné kritériá (výber)

- **AK1 (F1, F5):** Keď pridám „Jogurt“ s dátumom o 2 dni a „Syr“ s dátumom o 10 dní, jogurt je v zozname nad syrom a je oranžový.
- **AK2 (F2):** Keď ukladám formulár bez názvu, potravina sa neuloží a pri poli sa zobrazí „Zadaj názov“.
- **AK3 (F4, F11):** Keď odstránim potravinu voľbou *Vyhodené*, zmizne zo zoznamu a počet vyhodených v štatistike sa zvýši o 1.
- **AK4 (F8):** Keď mám potravinu so spotrebou zajtra, notifikácie sú zapnuté a otvorím aplikáciu, dostanem notifikáciu s jej názvom. Po kliknutí na ňu sa otvorí detail potraviny.
- **AK5 (F10):** Keď notifikácie vypnem, žiadnu notifikáciu nedostanem.
- **AK6 (N3):** Keď aplikáciu zavriem a reštartujem telefón, všetky potraviny zostanú uložené.
- **AK7 (N2):** Keď zapnem režim lietadlo a otvorím nainštalovanú aplikáciu, načíta sa a viem pridať potravinu.
- **AK8 (F16):** Keď v nastaveniach vyberiem *Tmavý*, aplikácia sa hneď prepne do tmavého režimu a zostane v ňom aj po zatvorení a znovuotvorení, aj keď má telefón svetlý režim.
