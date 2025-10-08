# Royal Weather (demo)

Simple, static weather page that uses Nominatim (OpenStreetMap) for geocoding and Open-Meteo for current weather and a short forecast. No API keys required for the default behavior.

Files
- `index.html` — main page (search, geolocate, unit toggle, forecast)
- `style.css` — styles and accessibility helpers
- `script.js` — client-side logic (geocoding, weather fetch, UI, persistence)

Run locally
1. Start a local static server from the `royal-weather-project` folder. Using Python 3:

```bash
cd royal-weather-project
python3 -m http.server 8001
```

2. Open http://localhost:8001 in your browser.

Alternatively you can run the included Node server which also provides a secure OpenWeather proxy (set env var OPENWEATHER_API_KEY on the server):

```bash
cd royal-weather-project
npm install
OPENWEATHER_API_KEY=your_key_here node server.js
```

Then open http://localhost:8001.

Python proxy (no npm required)
---------------------------------
If you don't want to use Node, a minimal Flask proxy is included. It serves the static files and proxies OpenWeather requests using the `OPENWEATHER_API_KEY` environment variable.

```bash
cd royal-weather-project
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
export OPENWEATHER_API_KEY=your_key_here
python3 server.py
```

Then open http://localhost:8001

Note: This repository includes `requirements.txt`. Install the Python dependencies before running the Flask server. If you see "ModuleNotFoundError: No module named 'flask'", run the pip install step above.

Using a custom domain (royalweather.org)
---------------------------------------
If you want to serve the project at `royalweather.org`, these are the typical steps:

1. Add a DNS A record for `royalweather.org` (and optionally `www`) pointing to your server's public IP address.
2. Ensure port 80 and 443 are open on the server firewall.
3. Obtain a TLS certificate (Let's Encrypt is recommended).
	- Example using certbot (Debian/Ubuntu):

```bash
sudo apt update
sudo apt install certbot python3-certbot-nginx  # or certbot for standalone
sudo certbot --nginx -d royalweather.org -d www.royalweather.org
```

4. Configure the server to set the canonical domain and enable HTTPS redirects. You can set the `DOMAIN` environment variable before starting the Flask server:

```bash
export DOMAIN=royalweather.org
export OPENWEATHER_API_KEY=your_key_here
python3 server.py
```

5. Alternatively, run the Node server variant and configure your webserver (nginx) to proxy to the Node/Flask server and manage TLS there.

CNAME
-----
I also added a `CNAME` file set to `royalweather.org` for static-hosting providers (GitHub Pages / Netlify) that read `CNAME` for custom domains. If you deploy to GitHub Pages, also configure DNS as in step 1 and enable HTTPS in the Pages settings.

New features
- Persistence: the app remembers your preferred unit (°C/°F) and the last-used location using `localStorage`.
- Short forecast: a 3-day max-temperature forecast is shown (icons + temps) using Open-Meteo's daily data.
- Accessibility: improved focus outlines, ARIA attributes, and semantic labels for controls.

Optional: OpenWeatherMap (richer data)
- The app can be extended to use OpenWeatherMap if you provide an API key. For privacy and to avoid committing keys, the demo expects an API key to be placed in the `CONFIG.OPENWEATHER_API_KEY` variable inside `script.js` or provided via runtime injection.

OpenWeatherMap API key (optional)
- To use OpenWeatherMap, you can set the API key in one of two ways:
	1. Edit `script.js` and set `CONFIG.OPENWEATHER_API_KEY = 'your_key'` (not recommended for production).
	2. Store it in browser `localStorage` under key `OPENWEATHER_API_KEY` before loading the page (e.g., in browser console):

```js
localStorage.setItem('OPENWEATHER_API_KEY','your_key_here')
```

Playwright E2E tests
- Install dev deps and run tests:

```bash
cd royal-weather-project
npm install
# Start the server (in a separate terminal)
python3 -m http.server 8001
# In this terminal run:
npx playwright test
```

With the Node server and the updated tests you can run:

```bash
cd royal-weather-project
npm install
OPENWEATHER_API_KEY=your_key_here npx playwright test
```

Notes
- Geolocation will ask for permission in the browser.
- Nominatim requires a User-Agent header for bulk use; the script sets a simple User-Agent when calling their endpoint.
- Open-Meteo provides temperature in Celsius; the app toggles to Fahrenheit client-side.

Privacy
- Your location is used only to fetch weather and is not stored by this project except in your browser `localStorage` (when you choose to persist the last location). Requests go directly to Open-Meteo and Nominatim.
