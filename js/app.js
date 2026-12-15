const MAX_CITIES = 6;

const state = {
  cities: [],
  activeId: null,
  weather: {}
};

const els = {};
let searchTimer = null;
let searchSeq = 0;
let suggestions = [];
let suggestIndex = -1;
let selectedCity = null;
let refreshing = false;
let geoNoteMsg = '';

function activeCity() { return state.cities.find(c => c.id === state.activeId) || null; }

function friendlyError(e) {
  if (e instanceof TypeError) return 'Не удалось связаться с сервером погоды. Проверьте соединение.';
  return e.message || 'Неизвестная ошибка';
}

function setGeoNote(msg) {
  els.geoNote.textContent = msg || '';
  els.geoNote.hidden = !msg;
}

function tickerItems() {
  const items = [];
  state.cities.forEach(c => {
    const w = state.weather[c.id];
    if (w && w.status === 'ok') {
      const info = weatherInfo(w.data.code);
      items.push(`${c.name}: ${fmtTemp(w.data.temp)}, ${info.text.toLowerCase()} — ${info.tip}`);
    }
  });
  if (!state.cities.length) items.push('Добавьте город и получите прогноз на 3 дня!');
  items.push('Совет редакции: поливайте газон утром, пока солнце доброе.');
  items.push('Реклама: в городском магазине новые обои и неоновые вывески.');
  return items;
}

function updateTitle(city, w) {
  document.title = (city && w && w.status === 'ok')
    ? `${fmtTemp(w.data.temp)} ${city.name} — Bloxburg News`
    : 'Bloxburg News';
}

function renderAll() {
  renderTabs(state.cities, state.activeId, state.weather);
  const city = activeCity();

  if (!city) {
    renderWelcome(geoNoteMsg || 'Разрешите доступ к геолокации или добавьте город вручную.');
    renderTicker(tickerItems());
    updateTitle(null, null);
    return;
  }

  const w = state.weather[city.id];
  if (w && w.status === 'error') {
    els.front.classList.add('single');
    els.detailsCard.hidden = true;
  } else {
    els.front.classList.remove('single');
    els.detailsCard.hidden = false;
  }
  renderCurrent(city, w);
  renderDetails(w);
  renderForecast(w);
  renderTicker(tickerItems());
  updateTitle(city, w);
}

async function refreshCity(id) {
  const city = state.cities.find(c => c.id === id);
  if (!city) return;
  state.weather[id] = { status: 'loading' };
  if (id === state.activeId) renderAll();
  try {
    const data = await fetchWeather(city.lat, city.lon);
    if (!state.cities.some(c => c.id === id)) return;
    state.weather[id] = { status: 'ok', data };
  } catch (e) {
    if (!state.cities.some(c => c.id === id)) return;
    state.weather[id] = { status: 'error', error: friendlyError(e) };
  }
  renderTabs(state.cities, state.activeId, state.weather);
  if (id === state.activeId) renderAll();
  renderTicker(tickerItems());
}

async function refreshAll(notify = true) {
  if (refreshing) return;
  if (!state.cities.length) { showToast('Сначала добавьте город в выпуск.'); return; }
  refreshing = true;
  els.refreshBtn.disabled = true;
  els.refreshBtn.classList.add('spinning');
  await Promise.all(state.cities.map(c => refreshCity(c.id)));
  refreshing = false;
  els.refreshBtn.disabled = false;
  els.refreshBtn.classList.remove('spinning');
  if (notify) {
    const bad = state.cities.filter(c => state.weather[c.id] && state.weather[c.id].status === 'error').length;
    if (!bad) showToast('Свежий выпуск готов!');
    else if (bad < state.cities.length) showToast('Часть городов не ответила.');
    else showToast('Сервер погоды недоступен.');
  }
}

function requestGeo(manual) {
  if (!navigator.geolocation) {
    geoNoteMsg = 'Браузер не поддерживает геолокацию.';
    setGeoNote(geoNoteMsg);
    if (!state.cities.length) renderAll();
    return;
  }
  els.geoBtn.disabled = true;
  if (!state.cities.length) renderGeoWait();
  else setGeoNote('Определяем местоположение...');

  navigator.geolocation.getCurrentPosition(pos => {
    els.geoBtn.disabled = false;
    setGeoNote(null);
    geoNoteMsg = '';
    const coords = { lat: +pos.coords.latitude.toFixed(4), lon: +pos.coords.longitude.toFixed(4) };
    let geo = state.cities.find(c => c.isGeo);
    if (geo) Object.assign(geo, coords);
    else {
      geo = { id: 'geo', name: 'Текущее местоположение', isGeo: true, ...coords };
      state.cities.unshift(geo);
    }
    state.activeId = geo.id;
    saveState(state);
    els.addPanel.classList.remove('attention');
    renderAll();
    refreshCity(geo.id);
    showToast('Местоположение определено');
  }, err => {
    els.geoBtn.disabled = false;
    geoNoteMsg = err.code === 1 ? 'Доступ к геолокации отклонён.'
      : err.code === 3 ? 'Геолокация не успела ответить.'
      : 'Не удалось определить местоположение.';
    setGeoNote(geoNoteMsg);
    if (!state.cities.length) {
      els.addPanel.classList.add('attention');
      renderAll();
      els.input.focus();
    } else if (manual) {
      showToast(geoNoteMsg);
    }
  }, { timeout: 10000, maximumAge: 300000 });
}

function addSelectedCity() {
  const s = selectedCity;
  if (state.cities.length >= MAX_CITIES) {
    setFieldError(`В выпуске максимум ${MAX_CITIES} городов. Удалите один.`);
    return;
  }
  const dup = state.cities.some(c => !c.isGeo && Math.abs(c.lat - s.lat) < 0.01 && Math.abs(c.lon - s.lon) < 0.01);
  if (dup) { setFieldError('Этот город уже есть в выпуске.'); return; }

  const city = { id: 'c' + Date.now(), name: s.name, region: s.region, country: s.country, lat: s.lat, lon: s.lon };
  
  state.cities.push(city);
  state.activeId = city.id;
  saveState(state);
  els.input.value = '';
  selectedCity = null;
  suggestIndex = -1;
  hideSuggestions();
  setFieldError(null);
  els.addPanel.classList.remove('attention');
  renderAll();
  refreshCity(city.id);
  showToast(`"${s.name}" добавлен в выпуск!`);
}

function selectCity(id) {
  if (id === state.activeId) return;
  state.activeId = id;
  saveState(state);
  renderAll();
  const w = state.weather[id];
  if (!w || w.status === 'error') refreshCity(id);
}

function removeCity(id) {
  const idx = state.cities.findIndex(c => c.id === id);
  if (idx === -1) return;
  const removed = state.cities[idx];
  state.cities.splice(idx, 1);
  delete state.weather[id];
  if (state.activeId === id) {
    const next = state.cities[Math.min(idx, state.cities.length - 1)];
    state.activeId = next ? next.id : null;
  }
  saveState(state);
  renderAll();
  if (state.activeId && !state.weather[state.activeId]) refreshCity(state.activeId);

  showToast(`"${removed.name}" убрали из выпуска.`, () => {
    state.cities.splice(Math.min(idx, state.cities.length), 0, removed);
    state.activeId = removed.id;
    saveState(state);
    renderAll();
    if (!state.weather[removed.id]) refreshCity(removed.id);
  });
}

function onSearchInput() {
  const q = els.input.value.trim();
  selectedCity = null;
  suggestIndex = -1;
  setFieldError(null);
  clearTimeout(searchTimer);
  if (q.length < 2) { hideSuggestions(); return; }
  showSuggestionsLoading();
  searchTimer = setTimeout(async () => {
    const seq = ++searchSeq;
    try {
      const list = await searchCities(q);
      if (seq !== searchSeq) return;
      suggestions = list;
      showSuggestions(list);
    } catch (e) {
      if (seq === searchSeq) { suggestions = []; showSuggestionsError(); }
    }
  }, 350);
}

function pickSuggestion(i) {
  if (!suggestions[i]) return;
  selectedCity = suggestions[i];
  els.input.value = selectedCity.label;
  suggestIndex = -1;
  hideSuggestions();
  setFieldError(null);
}

function onSearchKey(e) {
  const open = !els.suggestions.hidden && suggestions.length > 0;
  if (e.key === 'ArrowDown' && open) {
    e.preventDefault();
    suggestIndex = (suggestIndex + 1) % suggestions.length;
    setSuggestActive(suggestIndex);
  } else if (e.key === 'ArrowUp' && open) {
    e.preventDefault();
    suggestIndex = (suggestIndex - 1 + suggestions.length) % suggestions.length;
    setSuggestActive(suggestIndex);
  } else if (e.key === 'Enter' && open && suggestIndex >= 0) {
    e.preventDefault();
    pickSuggestion(suggestIndex);
  } else if (e.key === 'Escape') {
    hideSuggestions();
  }
}

function onAddSubmit(e) {
  e.preventDefault();
  const q = els.input.value.trim();
  if (!q) { setFieldError('Введите название города.'); return; }
  if (!selectedCity) {
    if (suggestIndex >= 0 && suggestions[suggestIndex]) {
      pickSuggestion(suggestIndex);
    } else {
      setFieldError('Выберите город из выпадающего списка.');
      return;
    }
  }
  addSelectedCity();
}

function init() {
  els.tabs = document.getElementById('tabs');
  els.refreshBtn = document.getElementById('refresh-btn');
  els.addForm = document.getElementById('add-form');
  els.input = document.getElementById('city-input');
  els.suggestions = document.getElementById('suggestions');
  els.geoBtn = document.getElementById('geo-btn');
  els.geoNote = document.getElementById('geo-note');
  els.addPanel = document.getElementById('add-panel');
  els.front = document.getElementById('front');
  els.detailsCard = document.getElementById('details-card');
  els.todayDate = document.getElementById('today-date');
  els.todayDate.textContent = fmtDateLong(new Date());
  els.refreshBtn.addEventListener('click', () => refreshAll(true));
  els.geoBtn.addEventListener('click', () => requestGeo(true));
  els.addForm.addEventListener('submit', onAddSubmit);
  els.input.addEventListener('input', onSearchInput);
  els.input.addEventListener('keydown', onSearchKey);
  els.input.addEventListener('focus', () => {
    if (suggestions.length && els.input.value.trim().length >= 2 && !selectedCity) showSuggestions(suggestions);
  });

  els.suggestions.addEventListener('click', e => {
    const item = e.target.closest('.s-item');
    if (item) pickSuggestion(Number(item.dataset.idx));
  });

  els.tabs.addEventListener('click', e => {
    const rm = e.target.closest('[data-remove]');
    if (rm) { removeCity(rm.dataset.remove); return; }
    const tab = e.target.closest('.tab');
    if (tab) selectCity(tab.dataset.id);
  });

  document.addEventListener('click', e => {
    const action = e.target.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'retry') refreshCity(state.activeId);
      if (action.dataset.action === 'geo') requestGeo(true);
    }
    if (!e.target.closest('.search-box')) hideSuggestions();
  });

  const saved = loadState();
  if (saved && saved.cities.length) {
    state.cities = saved.cities;
    state.activeId = saved.cities.some(c => c.id === saved.activeId) ? saved.activeId : saved.cities[0].id;
    renderAll();
    refreshAll(false);
  } else {
    renderAll();
    requestGeo(false);
  }
}

init();