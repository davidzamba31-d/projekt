# Čo mám v chladničke

Mobilná aplikácia na sledovanie potravín doma a ich dátumov spotreby, aby menej jedla skončilo v koši.

## Aký problém riešim

Ľudia vyhadzujú jedlo, pretože zabudnú, čo majú doma a kedy mu končí spotreba.

## Kto sú moji používatelia

- **Študenti a mladí ľudia, ktorí bývajú sami alebo na intráku.** Nakupujú nepravidelne, majú malý rozpočet a nechcú vyhadzovať peniaze.
- **Zaneprázdnení ľudia a menšie domácnosti.** Nakúpia vo veľkom na celý týždeň a v strede týždňa už nevedia, čo v chladničke je.

Spoločné majú to, že chcú šetriť peniaze aj jedlo, no nechcú tomu venovať veľa času. Aplikácia preto musí byť rýchla na zápis aj prehľad.

## Ako chcem problém vyriešiť (MVP)

Jednoduchá aplikácia pre jedného používateľa, ktorá funguje offline:

1. **Pridanie potraviny:** názov, kategória (mliečne, mäso, zelenina…), množstvo a dátum spotreby.
2. **Zoznam potravín zoradený podľa dátumu spotreby.** Najbližšia expirácia je hore, farebne odlíšené: zelená = v poriadku, oranžová = končí do 3 dní, červená = po spotrebe.
3. **Notifikácia** deň pred koncom spotreby, napríklad „Jogurt ti zajtra expiruje“.
4. **Úprava a odstránenie potraviny.** Pri odstránení si používateľ vyberie, či ju *zjedol* alebo *vyhodil*.
5. **Jednoduchá štatistika:** koľko potravín za mesiac zjedol a koľko vyhodil. Používateľ tak vidí, či sa zlepšuje.

## Čo v MVP nebude (non-goals) a prečo

- **Skenovanie čiarových kódov a bločkov.** Vyžaduje externé databázy produktov alebo OCR, čo je veľa práce navyše. Ručný zápis na overenie nápadu stačí.
- **Zdieľanie chladničky s ostatnými (rodina, spolubývajúci).** Potrebovalo by účty, prihlasovanie, server a synchronizáciu. To je samostatný projekt.
- **Návrhy receptov z toho, čo mám doma.** Pekná funkcia, ale nerieši hlavný problém (zabúdanie na expiráciu) a vyžaduje externé API.
- **Nákupný zoznam.** Je to iný problém. Najprv chcem overiť, či ľudia budú potraviny vôbec zapisovať.
- **Verzia pre iOS a web.** Sústredím sa na jednu platformu, aby bola aplikácia dotiahnutá.
- **Cloudová záloha dát.** Pre MVP stačí lokálne úložisko v telefóne.

## Aké technológie potrebujem

| Oblasť | Technológia |
|---|---|
| Platforma | Android |
| Jazyk | Kotlin |
| UI | Jetpack Compose (Material 3) |
| Architektúra | MVVM (ViewModel + StateFlow) |
| Lokálna databáza | Room (SQLite) |
| Notifikácie / plánovanie | WorkManager + NotificationManager |
| Vývojové prostredie | Android Studio |
| Verzovanie | Git + GitHub |
