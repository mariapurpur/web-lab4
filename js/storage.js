const STORAGE_KEY = 'bloxburg-weather';

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || !Array.isArray(data.cities)) return null;
    return data;
  } catch (e) {
    console.warn('Не смог прочитать сохранение:', e);
    return null;
  }
}

function saveState(state) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({
      cities: state.cities,
      activeId: state.activeId
    }));
  } catch (e) {
    console.warn('Не смог сохранить состояние:', e);
  }
}