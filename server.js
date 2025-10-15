require('dotenv').config();
const express = require('express');
const fetch = require('node-fetch');
const path = require('path');
const app = express();

const PORT = process.env.PORT || 8001;
// For the OpenWeather integration to work, you need to add your API key to a .env file.
// For example:
// OPENWEATHER_API_KEY=your_key_here
const OPENWEATHER_API_KEY = process.env.OPENWEATHER_API_KEY || null;

app.use(express.json());

// Serve static files from project root
app.use(express.static(path.join(__dirname)));

// Proxy endpoint for OpenWeather OneCall (server-side hides API key)
app.get('/api/weather', async (req, res) => {
  const { lat, lon } = req.query;
  if(!lat || !lon) return res.status(400).json({ error: 'lat/lon required' });
  if(!OPENWEATHER_API_KEY) return res.status(403).json({ error: 'OpenWeather API key not configured on server' });
  try{
    const url = `https://api.openweathermap.org/data/2.5/onecall?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&exclude=minutely,alerts&units=metric&appid=${OPENWEATHER_API_KEY}`;
    const r = await fetch(url);
    const body = await r.text();
    res.status(r.status).set('content-type', r.headers.get('content-type') || 'application/json').send(body);
  }catch(err){
    console.error(err);
    res.status(500).json({ error: 'proxy failed' });
  }
});

app.get('/api/key-status', (req,res)=>{
  res.json({ available: !!OPENWEATHER_API_KEY });
});

app.listen(PORT, ()=>{
  console.log(`Server listening on http://0.0.0.0:${PORT}`);
});
