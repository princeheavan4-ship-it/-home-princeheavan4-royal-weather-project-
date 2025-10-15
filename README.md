# Royal Weather (demo)

Simple, static weather page that uses Nominatim (OpenStreetMap) for geocoding and Open-Meteo for current weather and a short forecast. No API keys required for the default behavior.

Files
- `index.html` — main page (search, geolocate, unit toggle, forecast)
- `style.css` — styles and accessibility helpers
- `script.js` — client-side logic (geocoding, weather fetch, UI, persistence)

Run locally
The included Node.js server can be used to serve the static files and provide a secure OpenWeather proxy (set env var `OPENWEATHER_API_KEY` on the server).

### Local Development

To set up the project for local development, follow these steps:

1.  **Install dependencies:**

    ```bash
    npm install
    ```

2.  **Set up the `.env` file:**

    Create a `.env` file in the root of the project and add the following line:

    ```
    OPENWEATHER_API_KEY=your_key_here
    ```

    Replace `your_key_here` with your actual OpenWeather API key.

3.  **Start the server:**

    ```bash
    node server.js
    ```

3. Open http://localhost:8001 in your browser.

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

4. Configure your webserver (e.g., nginx) to proxy requests to the Node.js server and manage TLS termination there. The Node server does not handle canonical domain redirects itself.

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
OPENWEATHER_API_KEY=your_key_here npx playwright test
```

Notes
- Geolocation will ask for permission in the browser.
- Nominatim requires a User-Agent header for bulk use; the script sets a simple User-Agent when calling their endpoint.
- Open-Meteo provides temperature in Celsius; the app toggles to Fahrenheit client-side.

Privacy
- Your location is used only to fetch weather and is not stored by this project except in your browser `localStorage` (when you choose to persist the last location). Requests go directly to Open-Meteo and Nominatim.
