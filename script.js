// Enhanced Royal Weather client
// Uses Nominatim for geocoding and Open-Meteo for weather (no API key)
// Optional: If you provide OpenWeatherMap API key in config, it can be used for richer data.

const els = {
  temperature: document.getElementById('temperature'),
  unit: document.getElementById('unit'),
  location: document.getElementById('locationName'),
  description: document.getElementById('description'),
  details: document.getElementById('details'),
  error: document.getElementById('error'),
  cityInput: document.getElementById('cityInput'),
  searchBtn: document.getElementById('searchBtn'),
  geolocateBtn: document.getElementById('geolocateBtn'),
  refreshBtn: document.getElementById('refreshBtn'),
  unitToggle: document.getElementById('unitToggle'),
  unitLabel: document.getElementById('unitLabel'),
  forecast: document.getElementById('forecast')
};

// Optional config: set OPENWEATHER_API_KEY in localStorage or here for OpenWeatherMap use
const CONFIG = {
  OPENWEATHER_API_KEY: null // e.g. 'your_key_here'
};

let lastCoords = null;
let useFahrenheit = true;

// Persistence helpers
const LS_KEYS = { UNIT: 'royal_weather_unit_f', LAST: 'royal_weather_last' };
const LS_RECENT = 'royal_weather_recent';
function loadPrefs(){
  const u = localStorage.getItem(LS_KEYS.UNIT);
  useFahrenheit = u === null ? true : u === '1';
  els.unitToggle.checked = useFahrenheit;
  els.unitLabel.textContent = useFahrenheit ? '°F' : '°C';
  const last = localStorage.getItem(LS_KEYS.LAST);
  if(last){
    try{ lastCoords = JSON.parse(last); }catch(e){ lastCoords = null; }
  }
  // recent searches
  const raw = localStorage.getItem(LS_RECENT);
  if(raw){
    try{ renderRecent(JSON.parse(raw)); }catch(e){}
  }
}
function savePrefs(){
  localStorage.setItem(LS_KEYS.UNIT, useFahrenheit ? '1' : '0');
  if(lastCoords) localStorage.setItem(LS_KEYS.LAST, JSON.stringify(lastCoords));
}

function saveRecent(place){
  if(!place || !place.display_name) return;
  const raw = localStorage.getItem(LS_RECENT);
  let arr = raw ? JSON.parse(raw) : [];
  // dedupe by display_name
  arr = arr.filter(x => x.display_name !== place.display_name);
  arr.unshift(place);
  if(arr.length>5) arr = arr.slice(0,5);
  localStorage.setItem(LS_RECENT, JSON.stringify(arr));
  renderRecent(arr);
}

function renderRecent(list){
  const container = document.getElementById('recentList');
  if(!container) return;
  container.innerHTML = '';
  list.forEach(item => {
    const btn = document.createElement('button');
    btn.className = 'recent-btn';
    btn.type = 'button';
    btn.textContent = item.display_name.split(',')[0];
    btn.addEventListener('click', ()=>{
      lastCoords = {lat: item.lat, lon: item.lon, name: item.display_name};
      refresh();
    });
    container.appendChild(btn);
  });
}

function setError(msg){ els.error.textContent = msg || ''; }

function toFahrenheit(c){ return Math.round((c * 9/5) + 32); }
function toCelsius(f){ return Math.round((f - 32) * 5/9); }

function weatherCodeToEmoji(code){
  // Open-Meteo weather codes simplified mapping
  // 0: clear, 1-3: partly/cloudy, 45-48: fog, 51-67: drizzle/rain, 71-77: snow, 80-86: showers, 95-99: thunder
  if(code === 0) return '☀️';
  if(code >= 1 && code <= 3) return '⛅';
  if(code >= 45 && code <= 48) return '🌫️';
  if(code >= 51 && code <= 67) return '🌧️';
  if(code >= 71 && code <= 77) return '❄️';
  if(code >= 80 && code <= 86) return '⛈️';
  if(code >= 95 && code <= 99) return '⚡';
  return '🌤️';
}

function setIcon(name){
  const useEl = document.querySelector('.weather-icon use');
  if(!useEl) return;
  // map name to sprite id
  const map = {sun:'icon-sun', cloud:'icon-cloud', rain:'icon-rain', snow:'icon-snow', thunder:'icon-thunder'};
  const id = map[name] || 'icon-sun';
  useEl.setAttribute('href', `#${id}`);
  const svg = document.querySelector('.weather-icon');
  svg.classList.add('spin');
  setTimeout(()=>svg.classList.remove('spin'), 800);
}

function renderForecast(days){
  if(!els.forecast) return;
  els.forecast.innerHTML = '';
  days.forEach(d => {
    const div = document.createElement('div');
    div.className = 'forecast-item';
    const date = document.createElement('div'); date.className = 'forecast-date'; date.textContent = d.date;
    const icon = document.createElement('div'); icon.className = 'forecast-icon'; icon.textContent = d.icon;
    const temps = document.createElement('div'); temps.className = 'forecast-temp'; temps.textContent = d.temp;
    div.appendChild(date); div.appendChild(icon); div.appendChild(temps);
    els.forecast.appendChild(div);
  });
}

function renderWeather(data, placeName){
  setError();
  if(!data || !data.current_weather){ setError('Weather data unavailable'); return; }
  const celsius = data.current_weather.temperature;
  const temp = useFahrenheit ? toFahrenheit(celsius) : Math.round(celsius);
  els.temperature.textContent = temp;
  els.unit.textContent = useFahrenheit ? '°F' : '°C';
  els.location.textContent = placeName || `Lat ${data.latitude.toFixed(2)}, Lon ${data.longitude.toFixed(2)}`;
  els.description.textContent = `Wind ${Math.round(data.current_weather.windspeed)} km/h • ${data.timezone}`;
  els.details.textContent = `Observed at: ${data.current_weather.time}`;

  // If OpenWeather data present, show humidity and set icon from OpenWeather
  if(data.openweather && data.openweather.current){
    const h = data.openweather.current.humidity;
    els.details.textContent += ` • Humidity: ${h}%`;
    const owid = data.openweather.current.weather && data.openweather.current.weather[0] && data.openweather.current.weather[0].main && data.openweather.current.weather[0].main.toLowerCase();
    if(owid){
      if(owid.includes('cloud')) setIcon('cloud');
      else if(owid.includes('rain') || owid.includes('drizzle')) setIcon('rain');
      else if(owid.includes('snow')) setIcon('snow');
      else if(owid.includes('thunder')) setIcon('thunder');
      else setIcon('sun');
    }
    // render hourly chart if available
    if(data.openweather.hourly) renderHourlyChart(data.openweather);
  } else {
    // fallback: derive icon from weathercode
    const code = (data.current_weather && data.current_weather.weathercode) || 0;
    if(code === 0) setIcon('sun');
    else if(code >=1 && code <=3) setIcon('cloud');
    else if(code >=51 && code <=67) setIcon('rain');
    else if(code >=71 && code <=77) setIcon('snow');
    else if(code >=95 && code <=99) setIcon('thunder');
    else setIcon('cloud');
  }

  // forecast: daily temps from Open-Meteo if present
  if(data.daily && data.daily.time && data.daily.temperature_2m_max){
    const days = [];
    for(let i=0;i<Math.min(3,data.daily.time.length);i++){
      const d = data.daily.time[i];
      const maxc = data.daily.temperature_2m_max[i];
      const codec = data.daily.weathercode ? data.daily.weathercode[i] : (data.current_weather.weathercode || 0);
      const t = useFahrenheit ? `${toFahrenheit(maxc)}°F` : `${Math.round(maxc)}°C`;
      days.push({date: d, icon: weatherCodeToEmoji(codec), temp: t});
    }
    renderForecast(days);
  }
}

// Call server-side OpenWeather proxy at /api/weather which hides the API key
async function fetchOpenWeatherByCoordsProxy(lat, lon){
  const url = `/api/weather?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('OpenWeather proxy request failed');
  return res.json();
}

// Hourly chart (Chart.js)
let hourlyChart = null;
function renderHourlyChart(openweather){
  try{
    const ctx = document.getElementById('hourlyChart');
    if(!ctx || !openweather || !openweather.hourly) return;
    const times = openweather.hourly.dt.slice(0,24).map(t => new Date(t*1000).getHours() + ':00');
    const temps = openweather.hourly.temp.slice(0,24);
    // destroy previous
    if(hourlyChart) { try{ hourlyChart.destroy(); }catch(e){} }
    hourlyChart = new Chart(ctx.getContext('2d'), {
      type: 'line',
      data: {
        labels: times,
        datasets: [{
          label: 'Temp (°C)',
          data: temps,
          borderColor: 'rgba(94,234,212,0.9)',
          backgroundColor: 'rgba(94,234,212,0.12)',
          tension: 0.3,
          fill: true,
          pointRadius: 2
        }]
      },
      options: {
        scales: { y: { beginAtZero: false } },
        plugins: { legend: { display: false } }
      }
    });
  }catch(e){ console.warn('Chart render failed', e); }
}

async function fetchWeatherByCoords(lat, lon){
  // Try server-side OpenWeather proxy first (preferred for richer data)
  try{
    const status = await fetch('/api/key-status').then(r => r.json()).catch(()=>({available:false}));
    if(status && status.available){
      const ow = await fetchOpenWeatherByCoordsProxy(lat, lon);
      const adapted = {
        latitude: lat, longitude: lon,
        timezone: ow.timezone || 'UTC',
        current_weather: {
          temperature: ow.current.temp,
          windspeed: ow.current.wind_speed,
          time: new Date(ow.current.dt*1000).toISOString(),
          weathercode: ow.current.weather && ow.current.weather[0] && ow.current.weather[0].id
        },
        daily: {
          time: ow.daily.map(d => new Date(d.dt*1000).toISOString().slice(0,10)),
          temperature_2m_max: ow.daily.map(d => d.temp.max),
          weathercode: ow.daily.map(d => (d.weather && d.weather[0] && d.weather[0].id) || 0)
        },
        openweather: ow
      };
      return adapted;
    }
  }catch(e){
    console.warn('OpenWeather proxy check failed', e);
  }

  // Fallback to Open-Meteo
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current_weather=true&daily=temperature_2m_max,weathercode&timezone=auto`;
  const res = await fetch(url);
  if(!res.ok) throw new Error('Open-Meteo request failed');
  const data = await res.json(); data.latitude = lat; data.longitude = lon; return data;
}

async function geocodeCity(query){
  const q = encodeURIComponent(query);
  const url = `https://nominatim.openstreetmap.org/search?format=json&q=${q}&limit=1`;
  const res = await fetch(url, {headers:{'User-Agent':'royal-weather-demo/1.0'}});
  if(!res.ok) throw new Error('Geocoding failed');
  const list = await res.json(); if(!list || list.length === 0) return null; const item = list[0];
  return {lat: parseFloat(item.lat), lon: parseFloat(item.lon), display_name: item.display_name};
}

async function refresh(){
  setError('');
  if(!lastCoords) { setError('No location selected. Use search or "Use my location".'); return; }
  try{
    const data = await fetchWeatherByCoords(lastCoords.lat, lastCoords.lon);
    renderWeather(data, lastCoords.name || lastCoords.display_name || lastCoords.label);
    savePrefs();
    if(lastCoords && lastCoords.display_name) saveRecent({lat:lastCoords.lat, lon:lastCoords.lon, display_name:lastCoords.display_name});
  } catch(err){ console.error(err); setError(err.message || 'Failed to fetch weather'); }
}

async function onSearch(){
  const q = els.cityInput.value.trim(); if(!q) { setError('Please enter a city name'); return; }
  try{
    setError('Searching...');
    const place = await geocodeCity(q);
    if(!place) { setError('Location not found'); return; }
    lastCoords = {lat: place.lat, lon: place.lon, name: place.display_name, display_name: place.display_name};
    saveRecent(place);
    await refresh();
  } catch(err){ console.error(err); setError(err.message || 'Search failed'); }
}

function onToggle(){ useFahrenheit = els.unitToggle.checked; els.unitLabel.textContent = useFahrenheit ? '°F' : '°C'; savePrefs(); if(lastCoords) refresh(); }

function onGeolocate(){
  if(!navigator.geolocation){ setError('Geolocation not supported in this browser'); return; }
  setError('Locating...');
  navigator.geolocation.getCurrentPosition(async pos => {
    const lat = pos.coords.latitude; const lon = pos.coords.longitude;
    const label = `Your location (${lat.toFixed(2)},${lon.toFixed(2)})`;
    lastCoords = {lat, lon, label, display_name: label};
    try{ await refresh(); }catch(err){ setError(err.message || 'Failed to fetch weather') }
  }, err => { console.error(err); setError('Permission denied or location unavailable'); }, {timeout:10000});
}

// Wire up
els.searchBtn.addEventListener('click', onSearch);
els.cityInput.addEventListener('keydown', (e)=>{ if(e.key==='Enter') onSearch(); });
els.geolocateBtn.addEventListener('click', onGeolocate);
els.refreshBtn.addEventListener('click', refresh);
els.unitToggle.addEventListener('change', onToggle);

// Init: load prefs and possibly use last location
loadPrefs();
if(lastCoords){
  // try to render from persisted last location
  refresh();
} else if(navigator.geolocation){
  // try a silent geolocation
  navigator.geolocation.getCurrentPosition(async pos => {
    lastCoords = {lat: pos.coords.latitude, lon: pos.coords.longitude, label: 'Your location'};
    try{ await refresh(); }catch(e){ console.warn(e); }
  }, ()=>{}, {maximumAge:60000, timeout:3000});
}

