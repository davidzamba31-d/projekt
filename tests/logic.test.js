// Unit testy logiky aplikácie. Spustenie: node --test  (alebo npm test)
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../js/logic.js';

const DNES = '2026-12-03';

describe('dátumy', () => {
  test('dnesISO vráti lokálny dátum vo formáte RRRR-MM-DD', () => {
    assert.equal(L.dnesISO(new Date(2026, 0, 5, 23, 59)), '2026-01-05');
  });

  test('rozdielDni počíta aj cez koniec mesiaca a roka', () => {
    assert.equal(L.rozdielDni('2026-12-31', '2027-01-01'), 1);
    assert.equal(L.rozdielDni('2026-03-01', '2026-02-27'), -2);
    assert.equal(L.rozdielDni(DNES, DNES), 0);
  });

  test('pridajDni', () => {
    assert.equal(L.pridajDni('2026-02-28', 1), '2026-03-01');
    assert.equal(L.pridajDni('2028-02-28', 1), '2028-02-29'); // priestupný rok
    assert.equal(L.pridajDni('2026-01-01', -1), '2025-12-31');
  });

  test('jePlatnyDatum odmietne neexistujúce dátumy', () => {
    assert.equal(L.jePlatnyDatum('2026-12-03'), true);
    assert.equal(L.jePlatnyDatum('2026-02-30'), false);
    assert.equal(L.jePlatnyDatum('3.12.2026'), false);
    assert.equal(L.jePlatnyDatum(''), false);
  });
});

describe('stav potraviny (hraničné hodnoty)', () => {
  const stav = (dni) => L.stavPotraviny(L.pridajDni(DNES, dni), DNES);

  test('včera → po spotrebe', () => assert.equal(stav(-1), L.STAV.PO_SPOTREBE));
  test('dnes → čoskoro', () => assert.equal(stav(0), L.STAV.COSKORO));
  test('o 3 dni → čoskoro', () => assert.equal(stav(3), L.STAV.COSKORO));
  test('o 4 dni → OK', () => assert.equal(stav(4), L.STAV.OK));
});

describe('zoznam', () => {
  const potraviny = [
    { id: 1, nazov: 'Syr', kategoria: 'Mliečne', datumSpotreby: '2026-12-13' },
    { id: 2, nazov: 'Jogurt', kategoria: 'Mliečne', datumSpotreby: '2026-12-05' },
    { id: 3, nazov: 'Šunka', kategoria: 'Mäso a ryby', datumSpotreby: '2026-12-05' },
    { id: 4, nazov: 'Chlieb', kategoria: 'Pečivo', datumSpotreby: '2026-12-01' },
  ];

  test('AK1: zoradenie podľa dátumu spotreby, pri zhode podľa názvu', () => {
    assert.deepEqual(L.zoradit(potraviny).map((p) => p.nazov), ['Chlieb', 'Jogurt', 'Šunka', 'Syr']);
  });

  test('zoradit nemení pôvodné pole', () => {
    const kopia = [...potraviny];
    L.zoradit(potraviny);
    assert.deepEqual(potraviny, kopia);
  });

  test('filter podľa kategórie', () => {
    assert.deepEqual(L.filtrovat(potraviny, 'Mliečne').map((p) => p.id), [1, 2]);
    assert.equal(L.filtrovat(potraviny, null).length, 4);
  });

  test('expirujuZajtra', () => {
    assert.deepEqual(L.expirujuZajtra(potraviny, '2026-12-04').map((p) => p.id), [2, 3]);
    assert.deepEqual(L.expirujuZajtra(potraviny, DNES), []);
  });
});

describe('validácia formulára', () => {
  const platne = { nazov: 'Jogurt', kategoria: 'Mliečne', mnozstvo: '2 ks', datumSpotreby: DNES };

  test('platné údaje nemajú chyby', () => assert.deepEqual(L.validovat(platne), {}));

  test('AK2: chýbajúci názov → „Zadaj názov“', () => {
    assert.equal(L.validovat({ ...platne, nazov: '   ' }).nazov, 'Zadaj názov');
  });

  test('príliš dlhý názov a množstvo', () => {
    const chyby = L.validovat({ ...platne, nazov: 'x'.repeat(51), mnozstvo: 'y'.repeat(21) });
    assert.ok(chyby.nazov);
    assert.ok(chyby.mnozstvo);
  });

  test('neplatná kategória a dátum', () => {
    const chyby = L.validovat({ ...platne, kategoria: 'Nápoje', datumSpotreby: '2026-02-30' });
    assert.equal(chyby.kategoria, 'Vyber kategóriu');
    assert.equal(chyby.datumSpotreby, 'Neplatný dátum');
  });

  test('chýbajúci dátum', () => {
    assert.equal(L.validovat({ ...platne, datumSpotreby: '' }).datumSpotreby, 'Zadaj dátum spotreby');
  });
});

describe('texty', () => {
  test('skloňovanie dní', () => {
    assert.equal(L.textZostava(-1), '1 deň po spotrebe');
    assert.equal(L.textZostava(0), 'spotreba končí dnes');
    assert.equal(L.textZostava(1), 'spotreba končí zajtra');
    assert.equal(L.textZostava(3), 'ešte 3 dni');
    assert.equal(L.textZostava(12), 'ešte 12 dní');
  });

  test('notifikácia pre jednu potravinu otvorí jej detail', () => {
    const n = L.textNotifikacie([{ id: 7, nazov: 'Jogurt' }]);
    assert.equal(n.titulok, 'Jogurt ti zajtra expiruje');
    assert.equal(n.url, '#/detail/7');
  });

  test('súhrnná notifikácia pre viac potravín', () => {
    const tri = L.textNotifikacie([1, 2, 3].map((id) => ({ id, nazov: `P${id}` })));
    assert.equal(tri.titulok, '3 potraviny ti zajtra expirujú');
    assert.equal(tri.text, 'P1, P2, P3');
    assert.equal(tri.url, '#/');
    const pat = L.textNotifikacie([1, 2, 3, 4, 5].map((id) => ({ id, nazov: `P${id}` })));
    assert.equal(pat.titulok, '5 potravín ti zajtra expiruje');
  });
});

describe('štatistika', () => {
  const historia = [
    { vysledok: 'ZJEDENE', datumOdstranenia: '2026-12-01' },
    { vysledok: 'ZJEDENE', datumOdstranenia: '2026-12-02' },
    { vysledok: 'ZJEDENE', datumOdstranenia: '2026-12-03' },
    { vysledok: 'VYHODENE', datumOdstranenia: '2026-12-03' },
    { vysledok: 'VYHODENE', datumOdstranenia: '2026-11-10' },
    { vysledok: 'ZJEDENE', datumOdstranenia: '2026-11-11' },
  ];

  test('AK3: počty a percento za mesiac', () => {
    assert.deepEqual(L.statistikaMesiaca(historia, 2026, 12),
      { zjedene: 3, vyhodene: 1, spolu: 4, percentoVyhodenych: 25 });
  });

  test('prázdny mesiac má percento null', () => {
    assert.equal(L.statistikaMesiaca(historia, 2026, 10).percentoVyhodenych, null);
  });

  test('predchádzajúci mesiac cez prelom roka', () => {
    assert.deepEqual(L.predchadzajuciMesiac(2026, 1), { rok: 2025, mesiac: 12 });
    assert.deepEqual(L.predchadzajuciMesiac(2026, 12), { rok: 2026, mesiac: 11 });
  });

  test('porovnanie: 25 % oproti 50 % je zlepšenie', () => {
    const akt = L.statistikaMesiaca(historia, 2026, 12);
    const pred = L.statistikaMesiaca(historia, 2026, 11);
    assert.deepEqual(L.porovnanie(akt, pred), { vysledok: 'LEPSIE', rozdiel: -25 });
  });

  test('porovnanie bez dát z minulého mesiaca', () => {
    const akt = L.statistikaMesiaca(historia, 2026, 12);
    const prazdny = L.statistikaMesiaca([], 2026, 11);
    assert.equal(L.porovnanie(akt, prazdny).vysledok, 'NEDOSTATOK_DAT');
  });
});

describe('farebný režim', () => {
  test('svetlý a tmavý platia bez ohľadu na zariadenie', () => {
    assert.equal(L.vyslednaTema('svetly', true), 'svetly');
    assert.equal(L.vyslednaTema('tmavy', false), 'tmavy');
  });

  test('podľa zariadenia kopíruje režim telefónu', () => {
    assert.equal(L.vyslednaTema('system', true), 'tmavy');
    assert.equal(L.vyslednaTema('system', false), 'svetly');
  });

  test('neznáma alebo chýbajúca voľba = podľa zariadenia', () => {
    assert.equal(L.platnaTema(null), 'system');
    assert.equal(L.platnaTema('biely'), 'system');
    assert.equal(L.vyslednaTema(undefined, true), 'tmavy');
  });
});
