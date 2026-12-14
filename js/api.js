const GEO_SEARCH_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';

async function searchCities(query) {
  const url = `${GEO_SEARCH_URL}?name=${encodeURIComponent(query)}&count=6&language=ru&format=json`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Геокодер ответил ошибкой ' + res.status);
  const data = await res.json();
  return (data.results || []).map(r => ({
    name: r.name,
    lat: r.latitude,
    lon: r.longitude,
    region: r.admin1 || '',
    country: r.country || '',
    label: [r.name, r.admin1, r.country].filter(Boolean).join(', ')
  }));
}

async function fetchWeather(lat, lon) {
  const params = new URLSearchParams({
    latitude: lat,
    longitude: lon,
    current: 'temperature_2m,apparent_temperature,relative_humidity_2m,weather_code,wind_speed_10m',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset',
    timezone: 'auto',
    forecast_days: '3',
    wind_speed_unit: 'ms'
  });
  const res = await fetch(FORECAST_URL + '?' + params);
  if (!res.ok) throw new Error('Сервер погоды ответил ошибкой ' + res.status);
  const d = await res.json();
  if (!d.current || !d.daily) throw new Error('Сервер прислал непонятные данные');

  return {
    temp: Math.round(d.current.temperature_2m),
    feels: Math.round(d.current.apparent_temperature),
    humidity: d.current.relative_humidity_2m,
    wind: Math.round(d.current.wind_speed_10m),
    code: d.current.weather_code,
    days: d.daily.time.map((date, i) => ({
      date,
      code: d.daily.weather_code[i],
      tmax: Math.round(d.daily.temperature_2m_max[i]),
      tmin: Math.round(d.daily.temperature_2m_min[i]),
      pop: d.daily.precipitation_probability_max[i] ?? 0
    })),
    sunrise: d.daily.sunrise[0],
    sunset: d.daily.sunset[0],
    updated: new Date()
  };
}