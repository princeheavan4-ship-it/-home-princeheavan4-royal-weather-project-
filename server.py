from flask import Flask, request, jsonify, send_from_directory
import os
import requests
from dotenv import load_dotenv

# load .env if present
load_dotenv()

app = Flask(__name__, static_folder='.')

OPENWEATHER_API_KEY = os.environ.get('OPENWEATHER_API_KEY') or None
# Optional canonical domain; if set, server will redirect to it
CANONICAL_DOMAIN = os.environ.get('DOMAIN') or None



@app.route('/api/key-status')
def key_status():
    return jsonify({'available': bool(OPENWEATHER_API_KEY)})


@app.route('/api/weather')
def weather():
    lat = request.args.get('lat')
    lon = request.args.get('lon')
    if not lat or not lon:
        return jsonify({'error': 'lat/lon required'}), 400
    if not OPENWEATHER_API_KEY:
        return jsonify({'error': 'OpenWeather API key not configured on server'}), 403
    url = f'https://api.openweathermap.org/data/2.5/onecall?lat={lat}&lon={lon}&exclude=minutely,alerts&units=metric&appid={OPENWEATHER_API_KEY}'
    try:
        r = requests.get(url, timeout=10)
        return (r.content, r.status_code, {'Content-Type': r.headers.get('Content-Type', 'application/json')})
    except Exception as e:
        print('proxy error', e)
        return jsonify({'error': 'proxy failed'}), 500


@app.route('/', defaults={'path': 'index.html'})
@app.route('/<path:path>')
def static_proxy(path):
    # serve static files from repository root
    # redirect to canonical domain if configured
    if CANONICAL_DOMAIN:
        host = request.host.split(':')[0]
        if host != CANONICAL_DOMAIN:
            # permanent redirect
            from flask import redirect
            return redirect(f"https://{CANONICAL_DOMAIN}{request.path}", code=301)
    return send_from_directory('.', path)


if __name__ == '__main__':
    port = int(os.environ.get('PORT', 8001))
    print(f'Starting Flask server on port {port} (OPENWEATHER_API_KEY set: {bool(OPENWEATHER_API_KEY)})')
    app.run(host='0.0.0.0', port=port)
