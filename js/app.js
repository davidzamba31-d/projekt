// Hlavný súbor aplikácie: smerovanie (router) a vykresľovanie obrazoviek.
// Obrazovky: #/ (zoznam), #/pridat, #/upravit/:id, #/detail/:id, #/statistika, #/nastavenia

import * as L from './logic.js';
import * as db from './db.js';
import * as notif from './notifications.js';
import * as tema from './tema.js';

const app = document.getElementById('app');
const nadpis = document.getElementById('nadpis');
const tlacidloSpat = document.getElementById('spat');
const tlacidloPridat = document.getElementById('pridat');
const dialogOdstranit = document.getElementById('dialog-odstranit');
const toast = document.getElementById('toast');

let vybranaKategoria = null;

const STAV_UI = {
  [L.STAV.OK]: { trieda: 'ok', text: 'V poriadku', ikona: '✓' },
  [L.STAV.COSKORO]: { trieda: 'coskoro', text: 'Čoskoro expiruje', ikona: '!' },
  [L.STAV.PO_SPOTREBE]: { trieda: 'po', text: 'Po spotrebe', ikona: '✕' },
};

const MESIACE = ['január', 'február', 'marec', 'apríl', 'máj', 'jún', 'júl', 'august',
  'september', 'október', 'november', 'december'];

// ---------- Pomocné funkcie ----------

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) =>
    ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

const formatDatum = (iso) => {
  const [r, m, d] = iso.split('-');
  return `${Number(d)}. ${Number(m)}. ${r}`;
};

function zobrazToast(text) {
  toast.textContent = text;
  toast.classList.add('viditelny');
  clearTimeout(zobrazToast.casovac);
  zobrazToast.casovac = setTimeout(() => toast.classList.remove('viditelny'), 2500);
}

function nastavHlavicku({ titulok, spat = false, pridat = false }) {
  nadpis.textContent = titulok;
  document.title = titulok === 'Chladnička' ? 'Čo mám v chladničke' : `${titulok} – Chladnička`;
  tlacidloSpat.hidden = !spat;
  tlacidloPridat.hidden = !pridat;
}

function oznacNavigaciu(cesta) {
  const aktivna = { '': 'zoznam', statistika: 'statistika', nastavenia: 'nastavenia' }[cesta];
  document.querySelectorAll('.navigacia a').forEach((a) => {
    const je = a.dataset.nav === aktivna;
    a.classList.toggle('aktivna', je);
    if (je) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

function nenajdene() {
  nastavHlavicku({ titulok: 'Nenájdené', spat: true });
  app.innerHTML = `<div class="prazdne"><p>Táto potravina už neexistuje.</p>
    <a class="tlacidlo" href="#/">Späť na zoznam</a></div>`;
}

// ---------- Router ----------

async function router() {
  const [, cesta = '', id] = (location.hash || '#/').split('/');
  const cisloId = id ? Number(id) : null;
  try {
    switch (cesta) {
      case '': await obrazovkaZoznam(); break;
      case 'pridat': await obrazovkaFormular(null); break;
      case 'upravit': await obrazovkaFormular(cisloId); break;
      case 'detail': await obrazovkaDetail(cisloId); break;
      case 'statistika': await obrazovkaStatistika(); break;
      case 'nastavenia': await obrazovkaNastavenia(); break;
      default: location.replace('#/'); return;
    }
  } catch (e) {
    console.error(e);
    app.innerHTML = `<p class="chyba-box">Nastala chyba: ${esc(e.message)}</p>`;
  }
  oznacNavigaciu(cesta);
  window.scrollTo(0, 0);
}

// ---------- Zoznam potravín ----------

async function obrazovkaZoznam() {
  nastavHlavicku({ titulok: 'Chladnička', pridat: true });
  const dnes = L.dnesISO();
  const vsetky = await db.vsetkyPotraviny();

  if (!vsetky.length) {
    app.innerHTML = `
      <div class="prazdne">
        <div class="prazdne-ikona" aria-hidden="true">🧊</div>
        <h2>Chladnička je prázdna</h2>
        <p>Pridaj potraviny, ktoré máš doma, a aplikácia ti pripomenie, čo treba minúť ako prvé.</p>
        <a class="tlacidlo" href="#/pridat">Pridať prvú potravinu</a>
      </div>`;
    return;
  }

  const sAtributom = vsetky.map((p) => ({
    ...p,
    zostava: L.rozdielDni(dnes, p.datumSpotreby),
    stav: L.stavPotraviny(p.datumSpotreby, dnes),
  }));
  const poSpotrebe = sAtributom.filter((p) => p.stav === L.STAV.PO_SPOTREBE).length;
  const coskoro = sAtributom.filter((p) => p.stav === L.STAV.COSKORO).length;
  const zobrazene = L.zoradit(L.filtrovat(sAtributom, vybranaKategoria));

  const chip = (kat, text) => `
    <button type="button" class="chip ${vybranaKategoria === kat ? 'vybrany' : ''}"
      data-kategoria="${esc(kat ?? '')}" aria-pressed="${vybranaKategoria === kat}">${esc(text)}</button>`;

  app.innerHTML = `
    ${poSpotrebe || coskoro ? `
      <div class="suhrn">
        ${poSpotrebe ? `<span class="suhrn-polozka po">${poSpotrebe} po spotrebe</span>` : ''}
        ${coskoro ? `<span class="suhrn-polozka coskoro">${coskoro} čoskoro expiruje</span>` : ''}
      </div>` : ''}
    <div class="filtre" role="group" aria-label="Filter kategórie">
      ${chip(null, 'Všetky')}
      ${L.KATEGORIE.map((k) => chip(k, k)).join('')}
    </div>
    ${zobrazene.length ? `
      <ul class="zoznam">
        ${zobrazene.map((p) => {
          const s = STAV_UI[p.stav];
          return `
          <li>
            <a class="polozka ${s.trieda}" href="#/detail/${p.id}">
              <span class="stav-ikona" aria-hidden="true">${s.ikona}</span>
              <span class="polozka-text">
                <span class="polozka-nazov">${esc(p.nazov)}${p.mnozstvo ? ` <small>· ${esc(p.mnozstvo)}</small>` : ''}</span>
                <span class="polozka-info">${formatDatum(p.datumSpotreby)} · ${L.textZostava(p.zostava)}</span>
              </span>
              <span class="sr-only">${s.text}</span>
            </a>
          </li>`;
        }).join('')}
      </ul>` : `<p class="prazdne-filter">V kategórii „${esc(vybranaKategoria)}“ nemáš žiadne potraviny.</p>`}
    <p class="legenda">
      <span><i class="bodka ok"></i>v poriadku</span>
      <span><i class="bodka coskoro"></i>do ${L.DNI_COSKORO} dní</span>
      <span><i class="bodka po"></i>po spotrebe</span>
    </p>`;

  app.querySelectorAll('.chip').forEach((btn) =>
    btn.addEventListener('click', () => {
      vybranaKategoria = btn.dataset.kategoria || null;
      obrazovkaZoznam();
    }));
}

// ---------- Formulár (pridať / upraviť) ----------

async function obrazovkaFormular(id) {
  const uprava = id != null;
  let p = { nazov: '', kategoria: '', mnozstvo: '', datumSpotreby: '' };
  if (uprava) {
    p = await db.potravina(id);
    if (!p) return nenajdene();
  }
  nastavHlavicku({ titulok: uprava ? 'Upraviť potravinu' : 'Nová potravina', spat: true });
  const dnes = L.dnesISO();
  const rychle = [['Dnes', 0], ['Zajtra', 1], ['+3 dni', 3], ['+1 týždeň', 7], ['+2 týždne', 14]];

  app.innerHTML = `
    <form class="formular" novalidate>
      <label>Názov *
        <input name="nazov" maxlength="50" autocomplete="off" value="${esc(p.nazov)}"
          placeholder="napr. Jogurt" ${uprava ? '' : 'autofocus'}>
        <span class="chyba" data-pre="nazov"></span>
      </label>

      <label>Kategória *
        <select name="kategoria">
          <option value="">— vyber —</option>
          ${L.KATEGORIE.map((k) => `<option ${p.kategoria === k ? 'selected' : ''}>${esc(k)}</option>`).join('')}
        </select>
        <span class="chyba" data-pre="kategoria"></span>
      </label>

      <label>Množstvo
        <input name="mnozstvo" maxlength="20" autocomplete="off" value="${esc(p.mnozstvo)}" placeholder="napr. 500 g, 2 ks">
        <span class="chyba" data-pre="mnozstvo"></span>
      </label>

      <label>Dátum spotreby *
        <input type="date" name="datumSpotreby" value="${esc(p.datumSpotreby)}">
        <span class="chyba" data-pre="datumSpotreby"></span>
      </label>
      <div class="rychle-datumy" aria-label="Rýchly výber dátumu">
        ${rychle.map(([t, n]) => `<button type="button" class="chip" data-dni="${n}">${t}</button>`).join('')}
      </div>

      <button class="tlacidlo plne" type="submit">${uprava ? 'Uložiť zmeny' : 'Pridať potravinu'}</button>
    </form>`;

  const form = app.querySelector('form');
  form.querySelectorAll('[data-dni]').forEach((b) =>
    b.addEventListener('click', () => {
      form.datumSpotreby.value = L.pridajDni(dnes, Number(b.dataset.dni));
      form.querySelector('[data-pre="datumSpotreby"]').textContent = '';
    }));

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const chyby = L.validovat(data);
    form.querySelectorAll('.chyba').forEach((el) => {
      el.textContent = chyby[el.dataset.pre] ?? '';
    });
    const prvaChyba = Object.keys(chyby)[0];
    if (prvaChyba) {
      form.elements[prvaChyba].focus();
      return;
    }
    const zaznam = {
      ...(uprava ? p : {}),
      nazov: data.nazov.trim(),
      kategoria: data.kategoria,
      mnozstvo: data.mnozstvo.trim() || null,
      datumSpotreby: data.datumSpotreby,
      datumPridania: p.datumPridania ?? dnes,
    };
    await db.ulozPotravinu(zaznam);
    zobrazToast(uprava ? 'Zmeny uložené' : `Pridané: ${zaznam.nazov}`);
    notif.skontroluj();
    if (uprava) history.back();
    else location.replace('#/');
  });
}

// ---------- Detail potraviny ----------

async function obrazovkaDetail(id) {
  const p = await db.potravina(id);
  if (!p) return nenajdene();
  nastavHlavicku({ titulok: 'Detail', spat: true });

  const dnes = L.dnesISO();
  const zostava = L.rozdielDni(dnes, p.datumSpotreby);
  const s = STAV_UI[L.stavPotraviny(p.datumSpotreby, dnes)];

  app.innerHTML = `
    <article class="detail">
      <div class="detail-stav ${s.trieda}">
        <span class="stav-ikona" aria-hidden="true">${s.ikona}</span>
        <div><strong>${s.text}</strong><br>${L.textZostava(zostava)}</div>
      </div>
      <h2>${esc(p.nazov)}</h2>
      <dl>
        <dt>Kategória</dt><dd>${esc(p.kategoria)}</dd>
        <dt>Množstvo</dt><dd>${esc(p.mnozstvo || '—')}</dd>
        <dt>Dátum spotreby</dt><dd>${formatDatum(p.datumSpotreby)}</dd>
        <dt>Pridané</dt><dd>${formatDatum(p.datumPridania)}</dd>
      </dl>
      <div class="detail-akcie">
        <a class="tlacidlo" href="#/upravit/${p.id}">Upraviť</a>
        <button type="button" class="tlacidlo plne" id="odstranit">Odstrániť</button>
      </div>
    </article>`;

  app.querySelector('#odstranit').addEventListener('click', () => {
    dialogOdstranit.querySelector('.dialog-nazov').textContent = p.nazov;
    dialogOdstranit.returnValue = '';
    dialogOdstranit.showModal();
    dialogOdstranit.addEventListener('close', async () => {
      const volba = dialogOdstranit.returnValue;
      if (volba !== L.VYSLEDOK.ZJEDENE && volba !== L.VYSLEDOK.VYHODENE) return;
      await db.odstranPotravinu(p.id, volba, L.dnesISO());
      zobrazToast(volba === L.VYSLEDOK.ZJEDENE ? 'Dobrú chuť! 🍽️' : 'Zapísané ako vyhodené');
      location.replace('#/');
    }, { once: true });
  });
}

// ---------- Štatistika ----------

async function obrazovkaStatistika() {
  nastavHlavicku({ titulok: 'Štatistika' });
  const teraz = new Date();
  const rok = teraz.getFullYear();
  const mesiac = teraz.getMonth() + 1;
  const vsetka = await db.historia();
  const akt = L.statistikaMesiaca(vsetka, rok, mesiac);
  const pm = L.predchadzajuciMesiac(rok, mesiac);
  const pred = L.statistikaMesiaca(vsetka, pm.rok, pm.mesiac);
  const por = L.porovnanie(akt, pred);

  const percZjedene = akt.spolu ? 100 - akt.percentoVyhodenych : 0;
  const porovnanieHtml = {
    LEPSIE: `<p class="porovnanie lepsie">▼ o ${-por.rozdiel} p. b. menej vyhodených ako v mesiaci ${MESIACE[pm.mesiac - 1]}. Výborne!</p>`,
    HORSIE: `<p class="porovnanie horsie">▲ o ${por.rozdiel} p. b. viac vyhodených ako v mesiaci ${MESIACE[pm.mesiac - 1]}.</p>`,
    BEZ_ZMENY: `<p class="porovnanie">● Rovnako ako v mesiaci ${MESIACE[pm.mesiac - 1]}.</p>`,
    NEDOSTATOK_DAT: `<p class="porovnanie">Na porovnanie s minulým mesiacom zatiaľ nie je dosť údajov.</p>`,
  }[por.vysledok];

  app.innerHTML = `
    <section class="karta">
      <h2>${MESIACE[mesiac - 1]} ${rok}</h2>
      ${akt.spolu ? `
        <div class="cisla">
          <div class="cislo ok"><strong>${akt.zjedene}</strong><span>zjedených</span></div>
          <div class="cislo po"><strong>${akt.vyhodene}</strong><span>vyhodených</span></div>
          <div class="cislo"><strong>${akt.percentoVyhodenych} %</strong><span>vyhodených</span></div>
        </div>
        <div class="pruh" role="img" aria-label="${percZjedene} % zjedených, ${akt.percentoVyhodenych} % vyhodených">
          <span class="pruh-ok" style="width:${percZjedene}%"></span>
          <span class="pruh-po" style="width:${akt.percentoVyhodenych}%"></span>
        </div>
        ${porovnanieHtml}
      ` : `<p>Tento mesiac si zatiaľ neodstránil žiadnu potravinu. Keď potravinu odstrániš, označ, či si ju zjedol alebo vyhodil, a tu uvidíš, ako sa ti darí.</p>`}
    </section>
    <section class="karta">
      <h2>${MESIACE[pm.mesiac - 1]} ${pm.rok}</h2>
      <p>${pred.spolu
        ? `${pred.zjedene} zjedených, ${pred.vyhodene} vyhodených (${pred.percentoVyhodenych} % vyhodených)`
        : 'Bez záznamov.'}</p>
    </section>`;
}

// ---------- Nastavenia ----------

async function obrazovkaNastavenia() {
  nastavHlavicku({ titulok: 'Nastavenia' });
  const zapnute = await notif.suZapnute();
  const povolenie = notif.povolenie();

  const infoPovolenie = {
    nepodporovane: 'Tento prehliadač notifikácie nepodporuje. Na iPhone si aplikáciu najprv pridaj na plochu.',
    denied: 'Notifikácie sú v prehliadači zablokované. Povoľ ich v nastaveniach stránky a skús znova.',
  }[povolenie] ?? '';

  const aktualnaTema = tema.volba();
  const moznostiTemy = [
    [L.TEMY.SVETLY, '☀️', 'Svetlý'],
    [L.TEMY.TMAVY, '🌙', 'Tmavý'],
    [L.TEMY.SYSTEM, '📱', 'Podľa zariadenia'],
  ];

  app.innerHTML = `
    <section class="karta">
      <fieldset class="vyber-temy">
        <legend>Farebný režim</legend>
        <p>Pri voľbe „Podľa zariadenia“ sa aplikácia prispôsobí nastaveniu telefónu.</p>
        <div class="segmenty">
          ${moznostiTemy.map(([hodnota, ikona, text]) => `
            <label>
              <input type="radio" name="tema" value="${hodnota}" ${aktualnaTema === hodnota ? 'checked' : ''}>
              <span aria-hidden="true">${ikona}</span>${text}
            </label>`).join('')}
        </div>
      </fieldset>
    </section>
    <section class="karta">
      <label class="prepinac">
        <span>
          <strong>Upozornenia na expiráciu</strong><br>
          <small>Deň pred koncom spotreby ti príde notifikácia.</small>
        </span>
        <input type="checkbox" id="notifikacie" role="switch" ${zapnute ? 'checked' : ''}
          ${povolenie === 'nepodporovane' ? 'disabled' : ''}>
      </label>
      <p class="info" id="info-notifikacie">${infoPovolenie}</p>
      <button type="button" class="tlacidlo" id="skontrolovat" ${zapnute ? '' : 'hidden'}>Skontrolovať teraz</button>
    </section>
    <section class="karta">
      <h2>Inštalácia do mobilu</h2>
      <p><strong>Android (Chrome):</strong> menu ⋮ → <em>Pridať na plochu</em> / <em>Nainštalovať aplikáciu</em>.</p>
      <p><strong>iPhone (Safari):</strong> tlačidlo Zdieľať → <em>Pridať na plochu</em>.</p>
      <p><small>Aplikácia funguje aj offline. Všetky údaje sú uložené iba v tvojom zariadení.</small></p>
    </section>`;

  app.querySelectorAll('input[name="tema"]').forEach((radio) =>
    radio.addEventListener('change', () => tema.nastav(radio.value)));

  const prepinac = app.querySelector('#notifikacie');
  const info = app.querySelector('#info-notifikacie');
  const skontrolovat = app.querySelector('#skontrolovat');

  prepinac.addEventListener('change', async () => {
    if (prepinac.checked) {
      const vysledok = await notif.zapnut();
      if (vysledok !== 'granted') {
        prepinac.checked = false;
        info.textContent = vysledok === 'denied'
          ? 'Notifikácie sú v prehliadači zablokované. Povoľ ich v nastaveniach stránky.'
          : 'Bez povolenia notifikácie nemôžu fungovať.';
        return;
      }
      info.textContent = '';
      zobrazToast('Upozornenia zapnuté');
      notif.skontroluj();
    } else {
      await notif.vypnut();
      zobrazToast('Upozornenia vypnuté');
    }
    skontrolovat.hidden = !prepinac.checked;
  });

  skontrolovat.addEventListener('click', async () => {
    const pocet = await notif.skontroluj({ vynutit: true });
    zobrazToast(pocet ? `Odoslaná notifikácia (${pocet})` : 'Zajtra ti nič neexpiruje 👍');
  });
}

// ---------- Štart aplikácie ----------

tlacidloSpat.addEventListener('click', () => {
  if (history.length > 1) history.back();
  else location.replace('#/');
});

tema.inicializuj();
window.addEventListener('hashchange', router);
router();

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.register('sw.js').then(() => {
    notif.inicializuj();
    notif.skontroluj();
  }).catch((e) => console.warn('Service worker sa nepodarilo zaregistrovať:', e));
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible') notif.skontroluj();
});
