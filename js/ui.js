const INK = '#20345C';
const WEATHER_GROUPS = [
  [[0, 1], { text: 'Ясно', icon: 'sun', theme: 'sun', tip: 'идеальный день для стройки и пикника' }],
  [[2], { text: 'Переменная облачность', icon: 'partly', theme: 'cloud', tip: 'солнце играет в прятки с облаками' }],
  [[3], { text: 'Пасмурно', icon: 'cloud', theme: 'cloud', tip: 'жители включили свет в своих домах' }],
  [[45, 48], { text: 'Туман', icon: 'fog', theme: 'fog', tip: 'видимость почти как на старом мониторе' }],
  [[51, 53, 55, 56, 57], { text: 'Морось', icon: 'drizzle', theme: 'rain', tip: 'лёгкий дождик' }],
  [[61, 63, 65, 66, 67, 80, 81, 82], { text: 'Дождь', icon: 'rain', theme: 'rain', tip: 'самое время красить стены внутри дома' }],
  [[71, 73, 75, 77, 85, 86], { text: 'Снег', icon: 'snow', theme: 'snow', tip: 'лепим блочного снеговика во дворе' }],
  [[95, 96, 99], { text: 'Гроза', icon: 'thunder', theme: 'thunder', tip: 'все соседи забежали по домам' }]
];
const WEATHER = {};
WEATHER_GROUPS.forEach(([codes, info]) => codes.forEach(c => { WEATHER[c] = info; }));

function weatherInfo(code) {
  return WEATHER[code] || { text: 'Облачно', icon: 'cloud', theme: 'cloud', tip: 'небо что-то задумало' };
}

function makeElement(tag, className, text) {
  const el = document.createElement(tag);
  if (className) el.className = className;
  if (text !== undefined) el.textContent = text;
  if (tag === 'button') el.type = 'button';
  return el;
}

function makeSvg(tag, attrs) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  for (const key in attrs) el.setAttribute(key, attrs[key]);
  return el;
}

function iconSVG(kind) {
  const svg = makeSvg('svg', { viewBox: '0 0 64 64', class: 'wicon', 'aria-hidden': true });
  if (kind === 'sun' || kind === 'partly') {
    const sun = makeSvg('g', {});
    if (kind === 'partly') sun.setAttribute('transform', 'translate(2 2) scale(0.6)');
    for (let a = 0; a < 360; a += 45) {
      sun.append(makeSvg('rect', {
        x: 30, y: 3, width: 4, height: 9, rx: 2, fill: '#FFBE2E',
        stroke: INK, 'stroke-width': 2, transform: `rotate(${a} 32 32)`
      }));
    }
    sun.append(makeSvg('circle', {
      cx: 32, cy: 32, r: 13, fill: '#FFBE2E', stroke: INK, 'stroke-width': 3
    }));
    svg.append(sun);
    if (kind === 'sun') return svg;
  }

  let transform = 'translate(6 8) scale(2.1)';
  if (kind === 'partly') transform = 'translate(12 12) scale(1.9)';
  if (kind === 'fog') transform = 'translate(6 -2) scale(2.1)';
  if (['rain', 'drizzle', 'snow', 'thunder'].includes(kind)) transform = 'translate(6 0) scale(2.1)';
  svg.append(makeSvg('path', {
    d: 'M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z', fill: '#fff',
    stroke: INK, 'stroke-width': 1.7, 'stroke-linejoin': 'round', transform
  }));

  if (kind === 'rain' || kind === 'drizzle') {
    const rain = kind === 'rain';
    svg.append(makeSvg('path', {
      d: rain ? 'M20 48l-3 8M32 48l-3 8M44 48l-3 8' : 'M20 48l-1.5 4M32 50l-1.5 4M44 48l-1.5 4',
      stroke: '#2F7DE1', 'stroke-width': rain ? 4 : 3.5, 'stroke-linecap': 'round', fill: 'none'
    }));
  } else if (kind === 'snow') {
    const flakes = makeSvg('g', { fill: '#BFE3FF', stroke: INK, 'stroke-width': 2 });
    flakes.append(makeSvg('circle', { cx: 20, cy: 51, r: 3 }),
      makeSvg('circle', { cx: 32, cy: 57, r: 3 }),
      makeSvg('circle', { cx: 44, cy: 51, r: 3 }));
    svg.append(flakes);
  } else if (kind === 'fog') {
    svg.append(makeSvg('path', {
      d: 'M14 48h36M20 56h28', stroke: '#8FA6BC', 'stroke-width': 4, 'stroke-linecap': 'round'
    }));
  } else if (kind === 'thunder') {
    svg.append(makeSvg('path', {
      d: 'M33 40L23 53h7l-4 11 13-14h-7l5-10z', fill: '#FFBE2E',
      stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round'
    }));
  }
  return svg;
}

function fmtTemp(t) { return (t > 0 ? '+' : '') + t + '°'; }
function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
function fmtDateLong(d) {
  return cap(new Intl.DateTimeFormat('ru-RU', { weekday: 'long', day: 'numeric', month: 'long' }).format(d));
}
function fmtDateShort(iso) {
  return new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'short' }).format(new Date(iso + 'T12:00:00'));
}
function dayLabel(iso, i) {
  if (i === 0) return 'Сегодня';
  if (i === 1) return 'Завтра';
  return cap(new Intl.DateTimeFormat('ru-RU', { weekday: 'long' }).format(new Date(iso + 'T12:00:00')));
}
function fmtClock(d) { return d.toLocaleTimeString('ru-RU', { hour: '2-digit', minute: '2-digit' }); }
function fmtIsoTime(iso) { return iso ? iso.slice(11, 16) : '—'; }

function renderTabs(cities, activeId, weather) {
  const tabs = document.getElementById('tabs');
  tabs.replaceChildren();
  if (!cities.length) {
    tabs.append(makeElement('span', 'tabs-empty', 'В выпуске пока нет городов'));
    return;
  }
  cities.forEach(c => {
    const tab = makeElement('button', 'tab');
    tab.classList.toggle('active', c.id === activeId);
    tab.dataset.id = c.id;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-selected', c.id === activeId);
    tab.append(makeElement('span', 'tab-name', c_isGeo(c) + c.name));
    const w = weather[c.id];
    if (w && w.status === 'ok') tab.append(makeElement('b', '', fmtTemp(w.data.temp)));
    const remove = makeElement('span', 'tab-remove', '×');
    remove.dataset.remove = c.id;
    remove.title = 'Убрать из выпуска';
    tab.append(remove);
    tabs.append(tab);
  });
}

let tempAnim = null;

function animateTemp() {
  const el = document.querySelector('#current-card [data-count]');
  if (!el) return;
  const target = Number(el.dataset.count);
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { el.textContent = fmtTemp(target); return; }
  cancelAnimationFrame(tempAnim);
  const start = performance.now(), dur = 650;
  const step = now => {
    if (!el.isConnected) return;
    const p = Math.min(1, (now - start) / dur);
    const e = 1 - Math.pow(1 - p, 3);
    el.textContent = fmtTemp(Math.round(target * e));
    if (p < 1) tempAnim = requestAnimationFrame(step);
  };
  tempAnim = requestAnimationFrame(step);
}

function renderCurrent(city, w) {
  const card = document.getElementById('current-card');

  if (!w || w.status === 'loading') {
    card.dataset.weather = 'cloud';
    const title = makeElement('div', 'sk sk-line w60');
    title.style.marginTop = '40px';
    const main = makeElement('div', 'current-main');
    const lines = makeElement('div');
    lines.style.flex = '1';
    const temp = makeElement('div', 'sk sk-line w40');
    temp.style.height = '52px';
    lines.append(temp, makeElement('div', 'sk sk-line w60'));
    main.append(makeElement('div', 'sk sk-icon'), lines);
    card.replaceChildren(
      makeElement('span', 'sticker', 'ГЛАВНАЯ НОВОСТЬ'),
      title, makeElement('div', 'sk sk-line w40'), main,
      makeElement('div', 'sk sk-line w80'),
      makeElement('p', 'updated', 'Корреспондент добывает данные...')
    );
    return;
  }

  if (w.status === 'error') {
    card.dataset.weather = 'cloud';
    card.replaceChildren(errorBox(w.error));
    return;
  }

  const d = w.data, info = weatherInfo(d.code), today = d.days[0];
  card.dataset.weather = info.theme;
  const main = makeElement('div', 'current-main');
  const icon = makeElement('div', 'current-icon');
  icon.append(iconSVG(info.icon));
  const summary = makeElement('div');
  const temp = makeElement('div', 'current-temp', fmtTemp(d.temp));
  temp.dataset.count = d.temp;
  summary.append(temp, makeElement('div', 'current-text', info.text));
  main.append(icon, summary);

  const chips = makeElement('div', 'current-chips');
  chips.append(
    makeElement('span', 'chip', 'днём ' + fmtTemp(today.tmax)),
    makeElement('span', 'chip', 'ночью ' + fmtTemp(today.tmin)),
    makeElement('span', 'chip', 'ощущается ' + fmtTemp(d.feels))
  );
  card.replaceChildren(
    makeElement('span', 'sticker', 'ГЛАВНАЯ НОВОСТЬ'),
    makeElement('h2', 'current-city', c_isGeo(city) + city.name),
    makeElement('p', 'current-date', fmtDateLong(new Date())),
    main, chips,
    makeElement('p', 'updated', `Обновлено в ${fmtClock(d.updated)} · данные Open-Meteo`)
  );
  animateTemp();
}

function c_isGeo(city) { return city.isGeo ? '📍 ' : ''; }

function errorBox(msg) {
  const box = makeElement('div', 'error-box');
  const retry = makeElement('button', 'btn btn-retry', '⟳ Попробовать снова');
  retry.dataset.action = 'retry';
  box.append(makeElement('span', 'error-sticker', 'СБОЙ СВЯЗИ'),
    makeElement('p', 'error-text', msg), retry);
  return box;
}

function renderDetails(w) {
  const grid = document.getElementById('details-grid');
  if (!w || w.status === 'loading') {
    grid.replaceChildren();
    for (let i = 0; i < 6; i++) grid.append(makeElement('div', 'sk sk-tile'));
    return;
  }
  if (w.status !== 'ok') return;
  const d = w.data;
  const tiles = [
    ['🌡️ Ощущается', fmtTemp(d.feels)],
    ['💧 Влажность', d.humidity + '%'],
    ['💨 Ветер', d.wind + ' м/с'],
    ['🌧️ Осадки', d.days[0].pop + '%'],
    ['🌅 Восход', fmtIsoTime(d.sunrise)],
    ['🌇 Закат', fmtIsoTime(d.sunset)]
  ];
  grid.replaceChildren();
  tiles.forEach(([label, value], i) => {
    const tile = makeElement('div', 'd-tile fade-in');
    tile.style.setProperty('--i', i);
    tile.append(makeElement('span', 'd-label', label), makeElement('span', 'd-value', value));
    grid.append(tile);
  });
}

function renderForecast(w) {
  const row = document.getElementById('forecast-row');
  row.replaceChildren();
  if (!w || w.status === 'loading') {
    for (let i = 0; i < 3; i++) {
      const card = makeElement('div', 'fcard card');
      const title = makeElement('div', 'sk sk-line w60');
      title.style.margin = '0 auto';
      const icon = makeElement('div', 'sk sk-icon');
      icon.style.margin = '12px auto';
      const temp = makeElement('div', 'sk sk-line w40');
      temp.style.margin = '0 auto';
      const pop = makeElement('div', 'sk sk-line w80');
      pop.style.margin = '10px auto 0';
      card.append(title, icon, temp, pop);
      row.append(card);
    }
    return;
  }
  if (w.status === 'error') {
    row.append(makeElement('div', 'card fcard-empty', 'Прогноз недоступен: ' + w.error));
    return;
  }
  w.data.days.forEach((day, i) => {
    const card = makeElement('div', 'fcard card fade-in');
    card.style.setProperty('--i', i);
    if (i === 0) {
      card.classList.add('today');
      card.append(makeElement('span', 'sticker sticker-small', 'СЕГОДНЯ'));
    }
    const icon = makeElement('div', 'ficon');
    icon.append(iconSVG(weatherInfo(day.code).icon));
    const temps = makeElement('div', 'ftemps');
    temps.append(makeElement('span', 'tmax', fmtTemp(day.tmax)),
      makeElement('span', 'tmin', fmtTemp(day.tmin)));

    const pop = makeElement('div', 'fpop');
    const bar = makeElement('div', 'popbar');
    const fill = makeElement('div', 'popfill');
    fill.style.width = day.pop + '%';
    bar.append(fill);
    pop.append(bar, makeElement('span', 'poplabel', 'осадки ' + day.pop + '%'));
    card.append(makeElement('div', 'fday', dayLabel(day.date, i)),
      makeElement('div', 'fdate', fmtDateShort(day.date)), icon, temps, pop);
    row.append(card);
  });
}

function renderWelcome(msg) {
  document.getElementById('front').classList.add('single');
  document.getElementById('details-card').hidden = true;
  const card = document.getElementById('current-card');
  card.dataset.weather = 'cloud';
  const welcome = makeElement('div', 'welcome');
  const actions = makeElement('div', 'welcome-actions');
  const geo = makeElement('button', 'btn btn-geo', 'Определить моё местоположение');
  geo.dataset.action = 'geo';
  actions.append(geo);
  welcome.append(
    makeElement('h2', 'welcome-title', 'Выпуск пока пуст'),
    makeElement('p', 'welcome-text', msg), actions,
    makeElement('p', 'welcome-hint', '...или добавьте город в форме выше')
  );
  card.replaceChildren(welcome);
  document.getElementById('forecast-row').replaceChildren(
    makeElement('div', 'card fcard-empty', 'Прогноз появится, как только будет введён город.')
  );
}

function renderGeoWait() {
  document.getElementById('front').classList.add('single');
  document.getElementById('details-card').hidden = true;
  const card = document.getElementById('current-card');
  card.dataset.weather = 'cloud';
  const welcome = makeElement('div', 'welcome');
  welcome.append(makeElement('h2', 'welcome-title', 'Ловим сигнал со спутника...'),
    makeElement('p', 'welcome-text', 'Разрешите доступ к геолокации.'));
  card.replaceChildren(welcome);
  document.getElementById('forecast-row').replaceChildren(
    makeElement('div', 'card fcard-empty', 'Ждём координаты вашего дома.')
  );
}

function renderTicker(items) {
  const track = document.getElementById('ticker-track');
  const half = makeElement('div', 'ticker-half');
  items.forEach(t => {
    half.append(makeElement('span', '', t), makeElement('span', 'tick-sep', '✦'));
  });
  const copy = half.cloneNode(true);
  copy.setAttribute('aria-hidden', 'true');
  track.replaceChildren(half, copy);
  const dur = Math.max(24, Math.round(items.join(' ').length / 5));
  track.style.setProperty('--dur', dur + 's');
}

function showSuggestions(list) {
  const ul = document.getElementById('suggestions');
  ul.replaceChildren();
  if (!list.length) {
    ul.append(makeElement('li', 's-empty', 'Ничего не нашлось.'));
  } else {
    list.forEach((s, i) => {
      const item = makeElement('li');
      const button = makeElement('button', 's-item');
      button.dataset.idx = i;
      const region = [s.region, s.country].filter(Boolean).join(', ');
      button.append(makeElement('span', 's-name', s.name), makeElement('span', 's-region', region));
      item.append(button);
      ul.append(item);
    });
  }
  ul.hidden = false;
}
function showSuggestionsLoading() {
  const ul = document.getElementById('suggestions');
  ul.replaceChildren(makeElement('li', 's-empty', 'Редактор ищет города...'));
  ul.hidden = false;
}
function showSuggestionsError() {
  const ul = document.getElementById('suggestions');
  ul.replaceChildren(makeElement('li', 's-empty', 'Геокодер недоступен.'));
  ul.hidden = false;
}
function hideSuggestions() { document.getElementById('suggestions').hidden = true; }
function setSuggestActive(i) {
  const items = document.querySelectorAll('#suggestions .s-item');
  items.forEach((el, j) => el.classList.toggle('active', j === i));
  if (items[i]) items[i].scrollIntoView({ block: 'nearest' });
}

function setFieldError(msg) {
  const el = document.getElementById('city-error');
  if (!msg) { el.hidden = true; el.textContent = ''; return; }
  el.textContent = '⚠️ ' + msg;
  el.hidden = false;
  el.classList.remove('shake');
  void el.offsetWidth;
  el.classList.add('shake');
}

let toastTimer = null;

function showToast(msg, onUndo) {
  const t = document.getElementById('toast');
  clearTimeout(toastTimer);
  t.replaceChildren(makeElement('span', '', msg));
  if (onUndo) {
    const undo = makeElement('button', 'toast-undo', 'Вернуть');
    undo.onclick = () => { hideToast(); onUndo(); };
    t.append(undo);
  }
  t.hidden = false;
  t.classList.remove('show');
  void t.offsetWidth;
  t.classList.add('show');
  toastTimer = setTimeout(hideToast, 5000);
}
function hideToast() {
  clearTimeout(toastTimer);
  document.getElementById('toast').hidden = true;
}