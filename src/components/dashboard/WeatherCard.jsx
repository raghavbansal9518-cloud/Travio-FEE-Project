import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../../context/LanguageContext';

const CITIES = [
  { name: 'New Delhi', lat: 28.6139, lon: 77.2090, bestTime: 'Oct – Mar' },
  { name: 'Bali, Indonesia', lat: -8.4095, lon: 115.1889, bestTime: 'Apr – Oct' },
  { name: 'Tokyo, Japan', lat: 35.6762, lon: 139.6503, bestTime: 'Mar – May' },
  { name: 'Dubai, UAE', lat: 25.2048, lon: 55.2708, bestTime: 'Nov – Mar' },
  { name: 'Paris, France', lat: 48.8566, lon: 2.3522, bestTime: 'Jun – Aug' },
  { name: 'Switzerland', lat: 46.8182, lon: 8.2275, bestTime: 'Jun – Sep' },
  { name: 'Maldives', lat: 4.1755, lon: 73.5093, bestTime: 'Nov – Apr' }
];

const DEFAULT_WEATHER = {
  0: { temp: 22, humidity: 58, maxTemp: 26, minTemp: 14, isDay: 1, code: 2 },
  1: { temp: 28, humidity: 65, maxTemp: 31, minTemp: 23, isDay: 1, code: 0 },
  2: { temp: 19, humidity: 55, maxTemp: 22, minTemp: 14, isDay: 1, code: 1 },
  3: { temp: 32, humidity: 45, maxTemp: 35, minTemp: 26, isDay: 1, code: 0 },
  4: { temp: 16, humidity: 70, maxTemp: 19, minTemp: 11, isDay: 1, code: 2 },
  5: { temp: 12, humidity: 60, maxTemp: 15, minTemp: 7, isDay: 1, code: 3 },
  6: { temp: 29, humidity: 75, maxTemp: 31, minTemp: 26, isDay: 1, code: 1 }
};

const WEATHER_TTL_MS = 10 * 60 * 1000;
const sessionWeatherStore = {};

function getWeatherIcon(code, isDay) {
  if (code === 0 || code === 1) return isDay ? { icon: 'wb_sunny', color: '#F59E0B', desc: 'Sunny' } : { icon: 'clear_night', color: '#93C5FD', desc: 'Clear' };
  if (code === 2) return { icon: 'partly_cloudy_day', color: '#9CA3AF', desc: 'Partly Cloudy' };
  if (code === 3) return { icon: 'cloud', color: '#9CA3AF', desc: 'Cloudy' };
  if (code >= 45 && code <= 48) return { icon: 'foggy', color: '#D1D5DB', desc: 'Fog' };
  if (code >= 51 && code <= 67) return { icon: 'rainy', color: '#60A5FA', desc: 'Rain' };
  if (code >= 71 && code <= 82) return { icon: 'ac_unit', color: '#93C5FD', desc: 'Snow' };
  if (code >= 95) return { icon: 'thunderstorm', color: '#FCD34D', desc: 'Thunderstorm' };
  return { icon: 'wb_cloudy', color: '#9CA3AF', desc: 'Cloudy' };
}

const WeatherCard = () => {
  const { t } = useLanguage();
  const [cityIndex, setCityIndex] = useState(0);
  const [weatherCache, setWeatherCache] = useState(() => ({ ...DEFAULT_WEATHER }));
  const [isFading, setIsFading] = useState(false);
  const fadeTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    };
  }, []);

  // Fetch only the currently displayed city and cache responses for 10 minutes
  useEffect(() => {
    const city = CITIES[cityIndex];
    if (!city) return undefined;

    const cached = sessionWeatherStore[cityIndex];
    if (cached && Date.now() - cached.fetchedAt < WEATHER_TTL_MS) {
      setWeatherCache((prev) => ({ ...prev, [cityIndex]: cached.data }));
      return undefined;
    }

    const controller = new AbortController();
    fetch(
      `https://api.open-meteo.com/v1/forecast?latitude=${city.lat}&longitude=${city.lon}&current=temperature_2m,relative_humidity_2m,is_day,weather_code&daily=temperature_2m_max,temperature_2m_min&timezone=auto`,
      { signal: controller.signal }
    )
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data) => {
        if (!data?.current || typeof data.current.temperature_2m !== 'number') return;
        const fallback = DEFAULT_WEATHER[cityIndex] || DEFAULT_WEATHER[0];
        const parsed = {
          temp: Math.round(data.current.temperature_2m),
          humidity: data.current.relative_humidity_2m ?? fallback.humidity,
          maxTemp: Array.isArray(data.daily?.temperature_2m_max) ? Math.round(data.daily.temperature_2m_max[0]) : fallback.maxTemp,
          minTemp: Array.isArray(data.daily?.temperature_2m_min) ? Math.round(data.daily.temperature_2m_min[0]) : fallback.minTemp,
          isDay: data.current.is_day ?? 1,
          code: data.current.weather_code ?? 0
        };
        sessionWeatherStore[cityIndex] = { data: parsed, fetchedAt: Date.now() };
        setWeatherCache((prev) => ({ ...prev, [cityIndex]: parsed }));
      })
      .catch((err) => {
        if (err.name !== 'AbortError') {
          console.warn(`Weather fallback applied for ${city.name}:`, err.message);
        }
      });

    return () => controller.abort();
  }, [cityIndex]);

  useEffect(() => {
    const interval = setInterval(() => {
      setIsFading(true);
      if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
      fadeTimerRef.current = setTimeout(() => {
        setCityIndex((prev) => (prev + 1) % CITIES.length);
        setIsFading(false);
      }, 350);
    }, 6000);

    return () => clearInterval(interval);
  }, []);

  const currentCity = CITIES[cityIndex] || CITIES[0];
  const weather = weatherCache[cityIndex] || DEFAULT_WEATHER[cityIndex] || DEFAULT_WEATHER[0];
  const weatherInfo = getWeatherIcon(weather.code, weather.isDay);

  const handleSelectCity = (idx) => {
    if (idx === cityIndex) return;
    setIsFading(true);
    if (fadeTimerRef.current) clearTimeout(fadeTimerRef.current);
    fadeTimerRef.current = setTimeout(() => {
      setCityIndex(idx);
      setIsFading(false);
    }, 200);
  };

  return (
    <section className="weather-card weather-card--compact">
      <div
        className="weather-card-body"
        style={{
          opacity: isFading ? 0 : 1,
          transform: isFading ? 'translateY(4px)' : 'translateY(0)',
          transition: 'opacity 0.3s ease, transform 0.3s ease'
        }}
      >
        <div className="weather-left">
          <span className="material-symbols-rounded weather-main-icon" style={{ color: weatherInfo.color }}>
            {weatherInfo.icon}
          </span>
        </div>

        <div className="weather-center">
          <div className="weather-city-row">
            <span className="weather-city-name">{currentCity.name}</span>
            <span className="material-symbols-rounded weather-pin-icon">location_on</span>
          </div>
          <div className="weather-temp-row">{weather.temp}°C</div>
          <div className="weather-cond-row">{weatherInfo.desc}</div>
        </div>

        <div className="weather-right">
          <div className="weather-hl-item"><span>H:</span> {weather.maxTemp}°</div>
          <div className="weather-hl-item"><span>L:</span> {weather.minTemp}°</div>
          <div className="weather-best-time" title={`${t('details.bestSeason', 'Best time to visit')}: ${currentCity.bestTime}`}>
            {currentCity.bestTime}
          </div>
        </div>
      </div>

      <div className="weather-dots">
        {CITIES.map((city, idx) => (
          <button
            type="button"
            key={city.name}
            onClick={() => handleSelectCity(idx)}
            aria-label={`Show weather for ${city.name}`}
            className={`weather-dot ${idx === cityIndex ? 'active' : ''}`}
          />
        ))}
      </div>
    </section>
  );
};

export default WeatherCard;
