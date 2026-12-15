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

function iconSVG(kind) {
  const rays = [0, 45, 90, 135, 180, 225, 270, 315].map(a =>
    `<rect x="30" y="3" width="4" height="9" rx="2" fill="#FFBE2E" stroke="${INK}" stroke-width="2" transform="rotate(${a} 32 32)"/>`
  ).join('');
  const sunCore = `<circle cx="32" cy="32" r="13" fill="#FFBE2E" stroke="${INK}" stroke-width="3"/>`;
  const sun = `<g>${rays}${sunCore}</g>`;
  const smallSun = `<g transform="translate(2 2) scale(0.6)">${rays}${sunCore}</g>`;

  const cloud = (tx, ty, s) =>
    `<path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z" fill="#fff" stroke="${INK}" stroke-width="1.7" stroke-linejoin="round" transform="translate(${tx} ${ty}) scale(${s})"/>`;

  const rainDrops = `<path d="M20 48l-3 8M32 48l-3 8M44 48l-3 8" stroke="#2F7DE1" stroke-width="4" stroke-linecap="round" fill="none"/>`;
  const drizzle = `<path d="M20 48l-1.5 4M32 50l-1.5 4M44 48l-1.5 4" stroke="#2F7DE1" stroke-width="3.5" stroke-linecap="round" fill="none"/>`;
  const flakes = `<g fill="#BFE3FF" stroke="${INK}" stroke-width="2"><circle cx="20" cy="51" r="3"/><circle cx="32" cy="57" r="3"/><circle cx="44" cy="51" r="3"/></g>`;
  const fogLines = `<path d="M14 48h36M20 56h28" stroke="#8FA6BC" stroke-width="4" stroke-linecap="round"/>`;
  const bolt = `<path d="M33 40L23 53h7l-4 11 13-14h-7l5-10z" fill="#FFBE2E" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>`;

  const parts = {
    sun,
    partly: smallSun + cloud(12, 12, 1.9),
    cloud: cloud(6, 8, 2.1),
    fog: cloud(6, -2, 2.1) + fogLines,
    drizzle: cloud(6, 0, 2.1) + drizzle,
    rain: cloud(6, 0, 2.1) + rainDrops,
    snow: cloud(6, 0, 2.1) + flakes,
    thunder: cloud(6, 0, 2.1) + bolt
  };
  return `<svg viewBox="0 0 64 64" class="wicon" aria-hidden="true">${parts[kind] || parts.cloud}</svg>`;
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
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
  if (!cities.length) {
    tabs.innerHTML = '<span class="tabs-empty">В выпуске пока нет городов</span>';
    return;
  }
  tabs.innerHTML = cities.map(c => {
    const w = weather[c.id];
    const temp = w && w.status === 'ok' ? `<b>${fmtTemp(w.data.temp)}</b>` : '';
    return `<button type="button" class="tab ${c.id === activeId ? 'active' : ''}" data-id="${c.id}" role="tab" aria-selected="${c.id === activeId}">
      <span class="tab-name">${c.isGeo ? '📍 ' : ''}${esc(c.name)}</span>${temp}
      <span class="tab-remove" data-remove="${c.id}" title="Убрать из выпуска">×</span>
    </button>`;
  }).join('');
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
    card.innerHTML = `
      <span class="sticker">ГЛАВНАЯ НОВОСТЬ</span>
      <div class="sk sk-line w60" style="margin-top:40px"></div>
      <div class="sk sk-line w40"></div>
      <div class="current-main"><div class="sk sk-icon"></div><div style="flex:1"><div class="sk sk-line w40" style="height:52px"></div><div class="sk sk-line w60"></div></div></div>
      <div class="sk sk-line w80"></div>
      <p class="updated">Корреспондент добывает данные...</p>`;
    return;
  }

  if (w.status === 'error') {
    card.dataset.weather = 'cloud';
    card.innerHTML = errorBox(w.error);
    return;
  }

  const d = w.data, info = weatherInfo(d.code), today = d.days[0];
  card.dataset.weather = info.theme;
  card.innerHTML = `
    <span class="sticker">ГЛАВНАЯ НОВОСТЬ</span>
    <h2 class="current-city">${c_isGeo(city)}${esc(city.name)}</h2>
    <p class="current-date">${fmtDateLong(new Date())}</p>
    <div class="current-main">
      <div class="current-icon">${iconSVG(info.icon)}</div>
      <div>
        <div class="current-temp" data-count="${d.temp}">${fmtTemp(d.temp)}</div>
        <div class="current-text">${info.text}</div>
      </div>
    </div>
    <div class="current-chips">
      <span class="chip">днём ${fmtTemp(today.tmax)}</span>
      <span class="chip">ночью ${fmtTemp(today.tmin)}</span>
      <span class="chip">ощущается ${fmtTemp(d.feels)}</span>
    </div>
    <p class="updated">Обновлено в ${fmtClock(d.updated)} · данные Open-Meteo</p>`;
  animateTemp();
}

function c_isGeo(city) { return city.isGeo ? '📍 ' : ''; }

function errorBox(msg) {
  return `<div class="error-box">
    <span class="error-sticker">СБОЙ СВЯЗИ</span>
    <p class="error-text">${esc(msg)}</p>
    <button type="button" class="btn btn-retry" data-action="retry">⟳ Попробовать снова</button>
  </div>`;
}

function renderDetails(w) {
  const grid = document.getElementById('details-grid');
  if (!w || w.status === 'loading') {
    grid.innerHTML = Array.from({ length: 6 }, () => '<div class="sk sk-tile"></div>').join('');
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
  grid.innerHTML = tiles.map(([label, value], i) =>
    `<div class="d-tile fade-in" style="--i:${i}"><span class="d-label">${label}</span><span class="d-value">${value}</span></div>`
  ).join('');
}

function renderForecast(w) {
  const row = document.getElementById('forecast-row');
  if (!w || w.status === 'loading') {
    row.innerHTML = Array.from({ length: 3 }, () =>
      '<div class="fcard card"><div class="sk sk-line w60" style="margin:0 auto"></div><div class="sk sk-icon" style="margin:12px auto"></div><div class="sk sk-line w40" style="margin:0 auto"></div><div class="sk sk-line w80" style="margin:10px auto 0"></div></div>'
    ).join('');
    return;
  }
  if (w.status === 'error') {
    row.innerHTML = `<div class="card fcard-empty">Прогноз недоступен: ${esc(w.error)}</div>`;
    return;
  }
  row.innerHTML = w.data.days.map((day, i) => {
    const info = weatherInfo(day.code);
    return `<div class="fcard card fade-in ${i === 0 ? 'today' : ''}" style="--i:${i}">
      ${i === 0 ? '<span class="sticker sticker-small">СЕГОДНЯ</span>' : ''}
      <div class="fday">${dayLabel(day.date, i)}</div>
      <div class="fdate">${fmtDateShort(day.date)}</div>
      <div class="ficon">${iconSVG(info.icon)}</div>
      <div class="ftemps"><span class="tmax">${fmtTemp(day.tmax)}</span><span class="tmin">${fmtTemp(day.tmin)}</span></div>
      <div class="fpop">
        <div class="popbar"><div class="popfill" style="width:${day.pop}%"></div></div>
        <span class="poplabel">осадки ${day.pop}%</span>
      </div>
    </div>`;
  }).join('');
}

function renderWelcome(msg) {
  document.getElementById('front').classList.add('single');
  document.getElementById('details-card').hidden = true;
  const card = document.getElementById('current-card');
  card.dataset.weather = 'cloud';
  card.innerHTML = `<div class="welcome">
    <h2 class="welcome-title">Выпуск пока пуст</h2>
    <p class="welcome-text">${esc(msg)}</p>
    <div class="welcome-actions"><button type="button" class="btn btn-geo" data-action="geo">Определить моё местоположение</button></div>
    <p class="welcome-hint">...или добавьте город в форме выше</p>
  </div>`;
  document.getElementById('forecast-row').innerHTML =
    '<div class="card fcard-empty">Прогноз появится, как только будет введён город.</div>';
}

function renderGeoWait() {
  document.getElementById('front').classList.add('single');
  document.getElementById('details-card').hidden = true;
  const card = document.getElementById('current-card');
  card.dataset.weather = 'cloud';
  card.innerHTML = `<div class="welcome">
    <h2 class="welcome-title">Ловим сигнал со спутника...</h2>
    <p class="welcome-text">Разрешите доступ к геолокации.</p>
  </div>`;
  document.getElementById('forecast-row').innerHTML =
    '<div class="card fcard-empty">Ждём координаты вашего дома.</div>';
}

function renderTicker(items) {
  const track = document.getElementById('ticker-track');
  const half = items.map(t => `<span>${esc(t)}</span><span class="tick-sep">✦</span>`).join('');
  track.innerHTML = `<div class="ticker-half">${half}</div><div class="ticker-half" aria-hidden="true">${half}</div>`;
  const dur = Math.max(24, Math.round(items.join(' ').length / 5));
  track.style.setProperty('--dur', dur + 's');
}

function showSuggestions(list) {
  const ul = document.getElementById('suggestions');
  if (!list.length) {
    ul.innerHTML = '<li class="s-empty">Ничего не нашлось.</li>';
  } else {
    ul.innerHTML = list.map((s, i) =>
      `<li><button type="button" class="s-item" data-idx="${i}">
        <span class="s-name">${esc(s.name)}</span>
        <span class="s-region">${esc([s.region, s.country].filter(Boolean).join(', '))}</span>
      </button></li>`
    ).join('');
  }
  ul.hidden = false;
}
function showSuggestionsLoading() {
  const ul = document.getElementById('suggestions');
  ul.innerHTML = '<li class="s-empty">Редактор ищет города...</li>';
  ul.hidden = false;
}
function showSuggestionsError() {
  const ul = document.getElementById('suggestions');
  ul.innerHTML = '<li class="s-empty">Геокодер недоступен.</li>';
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
  t.innerHTML = `<span>${esc(msg)}</span>` + (onUndo ? '<button type="button" class="toast-undo">Вернуть</button>' : '');
  if (onUndo) t.querySelector('.toast-undo').onclick = () => { hideToast(); onUndo(); };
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