import { useState, useEffect, useMemo, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import { MapContainer, TileLayer, Marker, Popup, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import '../styles/GeoWeather.css';
import Header from '../components/common/Header';
import { useLanguage } from '../context/LanguageContext';
import { useTravel } from '../context/TravelContext';
import {
  fetchWeatherForecast,
  searchLocationGeocoding,
  reverseGeocodeCoords
} from '../services/apiService';

// Fix for default Leaflet marker icon in React
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon-2x.png',
  iconUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-icon.png',
  shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
});

// Custom marker matching the glowing orange/purple style

// Custom numbered trail stop pin icon for food trail integration
const createStopIcon = (stopNumber) => new L.DivIcon({
  className: 'custom-trail-stop-marker',
  html: `<div style="background: linear-gradient(135deg, #9333EA, #EC4899); color: white; width: 30px; height: 30px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 13px; box-shadow: 0 0 12px rgba(147, 51, 234, 0.7); border: 2px solid white;">${stopNumber}</div>`,
  iconSize: [30, 30],
  iconAnchor: [15, 15]
});

const customIcon = new L.DivIcon({
  className: 'custom-map-marker',
  html: `<div class="marker-circle"></div>`,
  iconSize: [24, 24],
  iconAnchor: [12, 12]
});

const WEATHER_CONDITIONS_MAP = {
  0: { en: 'Clear sky', ja: '快晴', es: 'Cielo despejado', fr: 'Ciel dégagé', de: 'Klarer Himmel', it: 'Cielo sereno' },
  1: { en: 'Mainly clear', ja: 'おおむね晴れ', es: 'Mayormente despejado', fr: 'Généralement dégagé', de: 'Überwiegend klar', it: 'Prevalentemente sereno' },
  2: { en: 'Partly cloudy', ja: '晴れ時々曇り', es: 'Parcialmente nublado', fr: 'Partiellement nuageux', de: 'Teilweise bewölkt', it: 'Parzialmente nuvoloso' },
  3: { en: 'Overcast', ja: '曇り', es: 'Nublado', fr: 'Couvert', de: 'Bedeckt', it: 'Coperto' },
  45: { en: 'Fog', ja: '霧', es: 'Niebla', fr: 'Brouillard', de: 'Nebel', it: 'Nebbia' },
  48: { en: 'Depositing rime fog', ja: '着氷性の霧', es: 'Niebla con escarcha', fr: 'Brouillard givrant', de: 'Reifnebel', it: 'Nebbia con brina' },
  51: { en: 'Light drizzle', ja: '小雨・霧雨', es: 'Llovizna ligera', fr: 'Bruine légère', de: 'Leichter Nieselregen', it: 'Pioggerella leggera' },
  53: { en: 'Moderate drizzle', ja: '適度な霧雨', es: 'Llovizna moderada', fr: 'Bruine modérée', de: 'Mäßiger Nieselregen', it: 'Pioggerella moderata' },
  55: { en: 'Dense drizzle', ja: '濃い霧雨', es: 'Llovizna densa', fr: 'Bruine dense', de: 'Dichter Nieselregen', it: 'Pioggerella fitta' },
  56: { en: 'Light freezing drizzle', ja: '着氷性の小雨', es: 'Llovizna helada ligera', fr: 'Bruine verglaçante légère', de: 'Leichter Gefrierregen', it: 'Pioggerella gelata' },
  57: { en: 'Dense freezing drizzle', ja: '濃い着氷性霧雨', es: 'Llovizna helada densa', fr: 'Bruine verglaçante dense', de: 'Dichter Gefrierregen', it: 'Pioggerella gelata fitta' },
  61: { en: 'Slight rain', ja: '小雨', es: 'Lluvia ligera', fr: 'Pluie faible', de: 'Leichter Regen', it: 'Pioggia debole' },
  63: { en: 'Moderate rain', ja: '雨', es: 'Lluvia moderada', fr: 'Pluie modérée', de: 'Mäßiger Regen', it: 'Pioggia moderata' },
  65: { en: 'Heavy rain', ja: '大雨', es: 'Lluvia fuerte', fr: 'Forte pluie', de: 'Starker Regen', it: 'Forte pioggia' },
  66: { en: 'Light freezing rain', ja: '弱い雨氷', es: 'Lluvia helada ligera', fr: 'Pluie verglaçante faible', de: 'Leichter gefrierender Regen', it: 'Pioggia gelata debole' },
  67: { en: 'Heavy freezing rain', ja: '強い雨氷', es: 'Lluvia helada fuerte', fr: 'Pluie verglaçante forte', de: 'Starker gefrierender Regen', it: 'Pioggia gelata forte' },
  71: { en: 'Slight snowfall', ja: '小雪', es: 'Nevada ligera', fr: 'Chute de neige faible', de: 'Leichter Schneefall', it: 'Nevicata debole' },
  73: { en: 'Moderate snowfall', ja: '雪', es: 'Nevada moderada', fr: 'Chute de neige modérée', de: 'Mäßiger Schneefall', it: 'Nevicata moderata' },
  75: { en: 'Heavy snowfall', ja: '大雪', es: 'Nevada intensa', fr: 'Forte chute de neige', de: 'Starker Schneefall', it: 'Forte nevicata' },
  77: { en: 'Snow grains', ja: '霧雪', es: 'Granos de nieve', fr: 'Grains de neige', de: 'Schneegriesel', it: 'Neve granulosa' },
  80: { en: 'Slight rain showers', ja: 'にわか雨', es: 'Chubascos ligeros', fr: 'Averses faibles', de: 'Leichte Regenschauer', it: 'Rovesci deboli' },
  81: { en: 'Moderate rain showers', ja: '雨のシャワー', es: 'Chubascos moderados', fr: 'Averses modérées', de: 'Mäßige Regenschauer', it: 'Rovesci moderati' },
  82: { en: 'Violent rain showers', ja: '激しいにわか雨', es: 'Chubascos violentos', fr: 'Averses violentes', de: 'Heftige Regenschauer', it: 'Rovesci violenti' },
  85: { en: 'Slight snow showers', ja: 'にわか雪', es: 'Chubascos de nieve ligeros', fr: 'Averses de neige faibles', de: 'Leichte Schneeschauer', it: 'Rovesci di neve deboli' },
  86: { en: 'Heavy snow showers', ja: '激しいにわか雪', es: 'Chubascos de nieve fuertes', fr: 'Fortes averses de neige', de: 'Starke Schneeschauer', it: 'Forti rovesci di neve' },
  95: { en: 'Thunderstorm', ja: '雷雨', es: 'Tormenta eléctrica', fr: 'Orage', de: 'Gewitter', it: 'Temporale' },
  96: { en: 'Thunderstorm with slight hail', ja: '雹を伴う雷雨', es: 'Tormenta con granizo ligero', fr: 'Orage avec petite grêle', de: 'Gewitter mit leichtem Hagel', it: 'Temporale con grandine lieve' },
  99: { en: 'Thunderstorm with heavy hail', ja: '大粒の雹を伴う雷雨', es: 'Tormenta con granizo fuerte', fr: 'Orage avec grosse grêle', de: 'Gewitter mit schwerem Hagel', it: 'Temporale con grandine forte' }
};

const getLocale = (lang) => {
  switch (lang) {
    case 'ja': return 'ja-JP';
    case 'es': return 'es-ES';
    case 'fr': return 'fr-FR';
    case 'de': return 'de-DE';
    case 'it': return 'it-IT';
    default: return 'en-US';
  }
};


// Safe update of map view in useEffect (avoids React render-phase side effects)
function ChangeView({ center, zoom }) {
  const map = useMap();
  useEffect(() => {
    if (center && center[0] !== undefined && center[1] !== undefined && map) {
      map.setView(center, zoom);
    }
  }, [center, zoom, map]);
  return null;
}

// Controller for the full modal map: invalidates container size on modal open and handles map clicks
function MapModalController({ center, zoom, onLocationSelect, trailStops = [] }) {
  const map = useMap();

  useEffect(() => {
    const timer = setTimeout(() => {
      map.invalidateSize();
      if (trailStops && trailStops.length > 1) {
        const validCoords = trailStops.filter(s => typeof s.lat === 'number' && typeof s.lng === 'number' && !isNaN(s.lat) && !isNaN(s.lng));
        if (validCoords.length > 1) {
          const bounds = L.latLngBounds(validCoords.map(s => [s.lat, s.lng]));
          map.fitBounds(bounds, { padding: [50, 50], maxZoom: 15 });
          return;
        }
      }
      if (trailStops && trailStops.length === 1 && typeof trailStops[0].lat === 'number' && typeof trailStops[0].lng === 'number') {
        map.setView([trailStops[0].lat, trailStops[0].lng], 15);
      } else if (center && center[0] !== undefined && center[1] !== undefined) {
        map.setView(center, zoom);
      }
    }, 150);
    return () => clearTimeout(timer);
  }, [center, zoom, map, trailStops]);

  useMapEvents({
    click(e) {
      if (onLocationSelect) {
        onLocationSelect(e.latlng.lat, e.latlng.lng);
      }
    }
  });

  return null;
}

const GeoWeather = () => {
  const { t, language, locale } = useLanguage();
  const { showToast } = useTravel();
  const routerLocation = useLocation();

  const initialIncoming = routerLocation.state && routerLocation.state.from === 'food-guide' ? routerLocation.state : null;

  const [trailInfo, setTrailInfo] = useState(() => {
    if (initialIncoming && Array.isArray(initialIncoming.trailStops)) {
      return {
        trailName: initialIncoming.trailName || 'Food Trail',
        trailStops: initialIncoming.trailStops
      };
    }
    return null;
  });

  const [searchQuery, setSearchQuery] = useState('');
  const [location, setLocation] = useState(() => {
    if (initialIncoming?.location && typeof initialIncoming.location.lat === 'number' && typeof initialIncoming.location.lon === 'number') {
      return {
        name: initialIncoming.location.name || 'Food Trail Location',
        lat: initialIncoming.location.lat,
        lon: initialIncoming.location.lon
      };
    }
    if (initialIncoming?.trailStops?.[0]?.lat && initialIncoming?.trailStops?.[0]?.lng) {
      return {
        name: initialIncoming.trailName || initialIncoming.trailStops[0].restaurantName || 'Food Trail Location',
        lat: initialIncoming.trailStops[0].lat,
        lon: initialIncoming.trailStops[0].lng
      };
    }
    return { name: 'Brooklyn, New York, USA', lat: 40.6501, lon: -73.9495 };
  });
  const [weatherData, setWeatherData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState(null);
  
  const [recentSearches, setRecentSearches] = useState(() => {
    try {
      const saved = localStorage.getItem('geoweather_recent');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.warn('Could not load recent searches', e);
    }
    return [
      { name: 'Liverpool, UK', lat: 53.4084, lon: -2.9916, temp: 16, desc: 'Partly Cloudy', icon: 'partly_cloudy_day' },
      { name: 'Palermo, Italy', lat: 38.1157, lon: 13.3615, temp: -2, desc: 'Rain/Thunder', icon: 'thunderstorm' }
    ];
  });

  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMapExpanded, setIsMapExpanded] = useState(() => Boolean(initialIncoming));
  const [showDetails, setShowDetails] = useState(false);
  const [showAllRecent, setShowAllRecent] = useState(false);
  const [activeBgUrl, setActiveBgUrl] = useState('/images/weather/bg_default.webp');
  const [isCompactViewport, setIsCompactViewport] = useState(() => (
    typeof window !== 'undefined' ? window.innerWidth <= 640 : false
  ));

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return undefined;
    const mq = window.matchMedia('(max-width: 640px)');
    const update = () => setIsCompactViewport(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);


  // Listen for navigation state transitions from Food Guide
  useEffect(() => {
    if (routerLocation.state && routerLocation.state.from === 'food-guide') {
      const incoming = routerLocation.state;
      if (incoming.location && typeof incoming.location.lat === 'number' && typeof incoming.location.lon === 'number') {
        setLocation({
          name: incoming.location.name || 'Food Trail Location',
          lat: incoming.location.lat,
          lon: incoming.location.lon
        });
      } else if (incoming.trailStops?.[0]?.lat && incoming.trailStops?.[0]?.lng) {
        setLocation({
          name: incoming.trailName || incoming.trailStops[0].restaurantName || 'Food Trail Location',
          lat: incoming.trailStops[0].lat,
          lon: incoming.trailStops[0].lng
        });
      }
      if (Array.isArray(incoming.trailStops) && incoming.trailStops.length > 0) {
        setTrailInfo({
          trailName: incoming.trailName || 'Food Trail',
          trailStops: incoming.trailStops
        });
      }
      setIsMapExpanded(true);
    }
  }, [routerLocation.state]);

  // Filter valid coordinates for map markers
  const validTrailStops = useMemo(() => {
    if (!trailInfo || !Array.isArray(trailInfo.trailStops)) return [];
    return trailInfo.trailStops.filter(
      (s) => typeof s.lat === 'number' && typeof s.lng === 'number' && !isNaN(s.lat) && !isNaN(s.lng)
    );
  }, [trailInfo]);

  useEffect(() => {
    fetchWeather(location.lat, location.lon);
  }, [location.lat, location.lon]);

  // Persist recent searches
  useEffect(() => {
    try {
      localStorage.setItem('geoweather_recent', JSON.stringify(recentSearches));
    } catch (e) {
      console.warn('Could not save recent searches', e);
    }
  }, [recentSearches]);

  const getWeatherDesc = useCallback((code) => {
    const item = WEATHER_CONDITIONS_MAP[code];
    if (item) return item[language] || item.en;
    return WEATHER_CONDITIONS_MAP[0]?.[language] || t('weather.clearSky', 'Clear sky');
  }, [language, t]);

  // Update recent searches entry for current location only when temp or condition actually changed
  useEffect(() => {
    if (weatherData?.current && typeof weatherData.current.temperature_2m === 'number') {
      const curTemp = Math.round(weatherData.current.temperature_2m);
      const curDesc = getWeatherDesc(weatherData.current.weather_code);
      setRecentSearches((prev) => {
        let changed = false;
        const next = prev.map((item) => {
          if (item.name === location.name && (item.temp !== curTemp || item.desc !== curDesc)) {
            changed = true;
            return { ...item, temp: curTemp, desc: curDesc };
          }
          return item;
        });
        return changed ? next : prev;
      });
    }
  }, [weatherData, location.name, getWeatherDesc]);

  const fetchWeather = async (lat, lon) => {
    setLoading(true);
    setFetchError(null);
    try {
      const data = await fetchWeatherForecast({ lat, lon });
      setWeatherData(data);
    } catch (error) {
      console.error('Error fetching weather:', error);
      setFetchError(t('Unable to fetch weather data. Please check your internet connection.'));
    } finally {
      setLoading(false);
    }
  };

  const translateCondition = (desc) => {
    if (!desc) return '';
    return t(desc, desc);
  };

  const renderLocationHeadline = () => {
    const city = t(location.name.split(',')[0].trim());
    if (language === 'ja') return `${city}の現在気象`;
    if (language === 'es') return `en ${city}`;
    if (language === 'fr') return `à ${city}`;
    if (language === 'it') return `a ${city}`;
    if (language === 'de') return `in ${city}`;
    return `in ${city}`;
  };
  
  const getBackgroundImage = (code, isDay = 1) => {
    // Clear / Sunny
    if (code === 0 || code === 1) return isDay ? '/images/weather/bg_sunny.webp' : '/images/weather/bg_clear.webp';
    // Partly Cloudy
    if (code === 2) return '/images/weather/bg_default.webp';
    // Overcast
    if (code === 3) return '/images/weather/bg_overcast.webp';
    // Fog
    if (code === 45 || code === 48) return '/images/weather/bg_fog.webp';
    // Rain / Drizzle / Showers
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return '/images/weather/bg_rain.webp';
    // Snow
    if ((code >= 71 && code <= 77) || (code >= 85 && code <= 86)) return '/images/weather/bg_snow.webp';
    // Thunderstorm
    if (code >= 95) return '/images/weather/bg_thunderstorm.webp';
    
    // Default
    return '/images/weather/bg_default.webp';
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    const query = searchQuery.trim();
    if (!query) return;
    try {
      const data = await searchLocationGeocoding(query);
      if (data.results && data.results.length > 0) {
        const result = data.results[0];
        const newLocation = {
          name: `${result.name}${result.admin1 ? ', ' + result.admin1 : ''}, ${result.country}`,
          lat: result.latitude,
          lon: result.longitude
        };
        setLocation(newLocation);

        setRecentSearches((prev) => {
          const newItem = {
            name: newLocation.name,
            lat: newLocation.lat,
            lon: newLocation.lon,
            temp: weatherData?.current?.temperature_2m !== null && weatherData?.current?.temperature_2m !== undefined ? Math.round(weatherData.current.temperature_2m) : 0,
            desc: weatherData?.current?.weather_code !== null && weatherData?.current?.weather_code !== undefined ? getWeatherDesc(weatherData.current.weather_code) : 'Clear',
            icon: 'location_on'
          };
          const filtered = prev.filter((item) => item.name !== newLocation.name);
          return [newItem, ...filtered].slice(0, 10);
        });

        setIsSearchOpen(false);
        setSearchQuery('');
      } else {
        showToast(t('Location not found. Please try a different city name.'), 'info');
      }
    } catch (err) {
      console.error('Geocoding error', err);
      showToast(t('Error searching location. Please check your internet connection.'), 'error');
    }
  };

  const handleMapSelect = async (lat, lon) => {
    const rLat = parseFloat(lat.toFixed(4));
    const rLon = parseFloat(lon.toFixed(4));
    let displayName = `Area (${rLat}, ${rLon})`;

    try {
      const data = await reverseGeocodeCoords(rLat, rLon);
      if (data && data.address) {
        const addr = data.address;
        const city = addr.city || addr.town || addr.village || addr.county || 'Custom Area';
        const country = addr.country || '';
        displayName = `${city}${country ? ', ' + country : ''}`;
      }
    } catch {
      // Use coordinate string if reverse lookup is rate limited or unavailable
    }

    const newLoc = { name: displayName, lat: rLat, lon: rLon };
    setLocation(newLoc);

    setRecentSearches((prev) => {
      const newItem = {
        name: displayName,
        lat: rLat,
        lon: rLon,
        temp: weatherData?.current?.temperature_2m !== null && weatherData?.current?.temperature_2m !== undefined ? Math.round(weatherData.current.temperature_2m) : 0,
        desc: 'Selected Pin',
        icon: 'pin_drop'
      };
      const filtered = prev.filter((item) => item.name !== displayName);
      return [newItem, ...filtered].slice(0, 10);
    });
  };

  const targetBgUrl = weatherData?.current
    ? getBackgroundImage(
      weatherData.current.weather_code ?? 0,
      weatherData.current.is_day ?? 1
    )
    : '/images/weather/bg_default.webp';

  useEffect(() => {
    let active = true;
    const preload = new Image();
    preload.onload = () => {
      if (active) setActiveBgUrl(targetBgUrl);
    };
    preload.src = targetBgUrl;
    return () => {
      active = false;
    };
  }, [targetBgUrl]);

  const getDayName = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString(getLocale(language), {
      weekday: isCompactViewport ? 'short' : 'long'
    });
  };

  if (loading && !weatherData) {
    return (
      <>
        <Header />
        <div
          className="geoweather-container normal-bg"
          style={{ backgroundImage: `url(${activeBgUrl})` }}
        >
          <div className="bg-overlay"></div>
          <div className="geoweather-loading">
            <span className="material-symbols-rounded" style={{ fontSize: '3rem', animation: 'spin 1.5s linear infinite' }}>
              progress_activity
            </span>
            <span>{t('weather.loadingLive', 'Loading live weather...')}</span>
          </div>
        </div>
      </>
    );
  }

  if (fetchError && !weatherData) {
    return (
      <>
        <Header />
        <div className="geoweather-error">
          <span className="material-symbols-rounded" style={{ fontSize: '3rem', color: '#f87171' }}>cloud_off</span>
          <p>{fetchError}</p>
          <button type="button" className="retry-btn" onClick={() => fetchWeather(location.lat, location.lon)}>
            {t('weather.tryAgain', 'Try Again')}
          </button>
        </div>
      </>
    );
  }

  const currentTemp = weatherData?.current?.temperature_2m !== null && weatherData?.current?.temperature_2m !== undefined ? Math.round(weatherData.current.temperature_2m) : 0;
  const maxTemp = weatherData?.daily?.temperature_2m_max?.[0] !== null && weatherData?.daily?.temperature_2m_max?.[0] !== undefined ? Math.round(weatherData.daily.temperature_2m_max[0]) : currentTemp;
  const minTemp = weatherData?.daily?.temperature_2m_min?.[0] !== null && weatherData?.daily?.temperature_2m_min?.[0] !== undefined ? Math.round(weatherData.daily.temperature_2m_min[0]) : currentTemp;
  const currentCode = weatherData?.current?.weather_code !== null && weatherData?.current?.weather_code !== undefined ? weatherData.current.weather_code : 0;
  const currentDesc = getWeatherDesc(currentCode);
  const isThunderstorm = currentCode >= 95;
  const isRain = (currentCode >= 51 && currentCode <= 67) || (currentCode >= 80 && currentCode <= 82);
  const isSnow = (currentCode >= 71 && currentCode <= 77) || (currentCode >= 85 && currentCode <= 86);

  // 7 days forecast from API
  const temps7 = weatherData?.daily?.temperature_2m_max?.slice(0, 7) || [];
  const dates7 = weatherData?.daily?.time?.slice(0, 7) || [];
  const minTemps7 = weatherData?.daily?.temperature_2m_min?.slice(0, 7) || [];
  
  // Align the chart highlight with the first forecast date that is not in the past.
  const todayDateStr = new Date().toISOString().split('T')[0];
  let todayIndex = dates7.findIndex(t => t >= todayDateStr);
  if (todayIndex === -1) todayIndex = 0;
  
  const maxT = temps7.length > 0 ? Math.max(...temps7) : 30;
  const minT = temps7.length > 0 ? Math.min(...temps7) : 10;
  const range = maxT - minT === 0 ? 1 : maxT - minT;
  
  // Scale forecast temperatures into SVG coordinates, then join them into a smooth curve.
  const points = temps7.map((temp, i) => {
    const x = i * 100 + 50;
    const y = 40 - ((temp - minT) / range) * 30;
    return { x, y };
  });

  let dynamicPath = points.length > 0 ? `M ${points[0].x},${points[0].y}` : 'M 50,25';
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i];
    const next = points[i + 1];
    const midX = (current.x + next.x) / 2;
    dynamicPath += ` C ${midX},${current.y} ${midX},${next.y} ${next.x},${next.y}`;
  }

  const todayX = points[todayIndex]?.x ?? 50;
  const todayY = points[todayIndex]?.y ?? 25;
  
  // keyPoints animate from right (1.0) to today's position
  const targetStop = points.length > 1 ? (todayIndex / (points.length - 1)).toFixed(2) : '0';
  const keyPointsValue = `1;${targetStop}`;
  
  const currentMax = Math.round(temps7[todayIndex] ?? maxTemp);
  const currentMin = Math.round(minTemps7[todayIndex] ?? minTemp);

  return (
    <>
      <Header />
      <div
        className={`geoweather-container ${isThunderstorm ? 'thunderstorm-bg' : 'normal-bg'}`}
        style={{ backgroundImage: `url(${activeBgUrl})` }}
      >
      <div className="bg-overlay"></div>
      
      {/* Weather & Particle Animations */}
      <div className="dust-particles"></div>
      <div className="dust-particles dust-2"></div>
      {isThunderstorm && <div className="lightning-flash"></div>}
      {isRain && <div className="rain-animation"></div>}
      {isSnow && <div className="snow-animation"></div>}
      
      {/* MAP MODAL */}
      {isMapExpanded && (
        <div className="map-modal-overlay" onClick={() => setIsMapExpanded(false)}>
          <div className="map-modal-content" onClick={e => e.stopPropagation()}>
            <div className="modal-header-tip">
              <span className="material-symbols-rounded" style={{ fontSize: '1rem', color: '#60a5fa' }}>touch_app</span>
              <span>{t('weather.clickMapTip', 'Click anywhere on the map to inspect weather')}</span>
            </div>
            <button className="close-modal-btn" onClick={() => setIsMapExpanded(false)}>
              <span className="material-symbols-rounded">close</span>
            </button>
            {trailInfo?.trailName && (
              <div style={{
                position: 'absolute',
                top: '16px',
                left: '64px',
                zIndex: 1000,
                background: 'rgba(15, 23, 42, 0.88)',
                backdropFilter: 'blur(8px)',
                border: '1px solid rgba(168, 85, 247, 0.5)',
                padding: '8px 16px',
                borderRadius: '12px',
                color: '#F8F7FF',
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                fontSize: '13px',
                fontWeight: 600,
                boxShadow: '0 4px 16px rgba(0,0,0,0.4)'
              }}>
                <span style={{ color: '#C084FC', fontSize: '16px' }}>🗺️</span>
                <span>{t(trailInfo.trailName)}</span>
                <span style={{ background: '#7C3AED', padding: '2px 8px', borderRadius: '8px', fontSize: '11px', color: '#fff' }}>
                  {validTrailStops.length} {validTrailStops.length === 1 ? t('weather.stop', 'Stop') : t('weather.stops', 'Stops')}
                </span>
              </div>
            )}
            <MapContainer 
              center={[location.lat, location.lon]} 
              zoom={10} 
              style={{ height: "100%", width: "100%", borderRadius: "20px" }}
              zoomControl={true}
            >
              <TileLayer 
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                className="map-tiles"
              />
              {validTrailStops.length > 0 ? (
                validTrailStops.map((stop, i) => (
                  <Marker
                    key={stop.stopNumber || i}
                    position={[stop.lat, stop.lng]}
                    icon={createStopIcon(stop.stopNumber || i + 1)}
                  >
                    <Popup className="trail-stop-popup">
                      <div style={{ minWidth: '180px', color: '#1F2937', padding: '4px' }}>
                        {stop.dishImage && (
                          <img
                            src={stop.dishImage}
                            alt={t(stop.dishName || 'Dish')}
                            style={{ width: '100%', height: '85px', objectFit: 'cover', borderRadius: '8px', marginBottom: '6px' }}
                          />
                        )}
                        <div style={{ fontSize: '11px', color: '#7C3AED', fontWeight: 700, textTransform: 'uppercase' }}>
                          {t('weather.stop', 'Stop')} {stop.stopNumber || i + 1}
                        </div>
                        <div style={{ fontWeight: 700, fontSize: '14px', margin: '2px 0' }}>
                          {t(stop.restaurantName || stop.dishName)}
                        </div>
                        {stop.dishName && stop.restaurantName && stop.dishName !== stop.restaurantName && (
                          <div style={{ fontSize: '12px', color: '#4B5563', marginBottom: '4px' }}>
                            ✨ {t('weather.mustOrder', 'Must Order')}: <strong>{t(stop.dishName)}</strong>
                          </div>
                        )}
                        {stop.address && (
                          <div style={{ fontSize: '11px', color: '#6B7280', marginTop: '2px' }}>
                            📍 {t(stop.address)}
                          </div>
                        )}
                        {stop.priceEstimate && (
                          <div style={{ fontSize: '12px', color: '#059669', fontWeight: 700, marginTop: '4px' }}>
                            {t(stop.priceEstimate)}
                          </div>
                        )}
                        {stop.notes && (
                          <div style={{ fontSize: '11px', color: '#8B5CF6', marginTop: '2px', fontStyle: 'italic' }}>
                            💡 {t(stop.notes)}
                          </div>
                        )}
                      </div>
                    </Popup>
                  </Marker>
                ))
              ) : (
                <Marker position={[location.lat, location.lon]} icon={customIcon} />
              )}
              <MapModalController 
                center={[location.lat, location.lon]} 
                zoom={10} 
                onLocationSelect={handleMapSelect} 
                trailStops={validTrailStops}
              />
            </MapContainer>
          </div>
        </div>
      )}
      
      <div className="gw-content">
        {/* SIDEBAR (Status + Map) */}
        <div className="gw-sidebar">
          <div className="gw-brand">GeoWeather</div>

          <div className="gw-card status-card">
            <div className="status-header">
              <span className="status-title">{t('weather.status', 'Status')}</span>
            </div>
            
            {showDetails ? (
              <div className="status-details">
                <div className="detail-item">
                  <span>{t('weather.humidity', 'Humidity')}:</span>
                  <span>{weatherData?.current?.relative_humidity_2m}%</span>
                </div>
                <div className="detail-item">
                  <span>{t('weather.wind', 'Wind')}:</span>
                  <span>{weatherData?.current?.wind_speed_10m} km/h</span>
                </div>
                <div className="detail-item">
                  <span>{t('weather.pressure', 'Pressure')}:</span>
                  <span>{weatherData?.current?.surface_pressure} hPa</span>
                </div>
              </div>
            ) : (
              <div className="status-graph">
                <div className="status-curve-container">
                  <div className="status-pill">{currentTemp > 30 ? t('weather.hot', 'Hot') : currentTemp < 5 ? t('weather.cold', 'Cold') : t('weather.normal', 'Normal')}</div>
                  <svg viewBox="0 0 100 40" className="status-svg">
                    <path d="M 0,35 Q 50,35 100,5" fill="none" stroke="url(#gradient)" strokeWidth="3" />
                    <defs>
                      <linearGradient id="gradient" x1="0%" y1="0%" x2="100%" y2="0%">
                        <stop offset="0%" stopColor="#00d2ff" />
                        <stop offset="100%" stopColor="#ff9a44" />
                      </linearGradient>
                    </defs>
                    <circle cx="80" cy="11" r="3" fill="#fff" />
                  </svg>
                </div>
              </div>
            )}
            
            <div className="status-footer" onClick={() => setShowDetails(!showDetails)}>
              {showDetails ? `${t('weather.hideDetails', 'Hide details')} <` : `${t('weather.seeMore', 'See More details')} >`}
            </div>
          </div>

          <div className="gw-card map-card" onClick={() => setIsMapExpanded(true)} title={t('weather.expandMap', 'Click to expand interactive map')}>
            <div className="map-header">
              <span>{t('weather.selectArea', 'Select Area')}</span>
              <span className="material-symbols-rounded">near_me</span>
            </div>
            <div className="map-container-small">
              <div className="globe-glow"></div>
              <MapContainer 
                center={[location.lat, location.lon]} 
                zoom={10} 
                style={{ height: "100%", width: "100%", borderRadius: "50%", background: "transparent" }}
                zoomControl={false}
                attributionControl={false}
                dragging={false}
                scrollWheelZoom={false}
                doubleClickZoom={false}
              >
                <TileLayer
                  url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                  attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                  className="map-tiles"
                />
                {validTrailStops.length > 0 ? (
                  validTrailStops.map((stop, i) => (
                    <Marker
                      key={stop.stopNumber || i}
                      position={[stop.lat, stop.lng]}
                      icon={createStopIcon(stop.stopNumber || i + 1)}
                    />
                  ))
                ) : (
                  <Marker position={[location.lat, location.lon]} icon={customIcon} />
                )}
                <ChangeView center={[location.lat, location.lon]} zoom={validTrailStops.length > 0 ? 12 : 10} />
              </MapContainer>
            </div>
            <div className="map-footer-label">{t(location.name.split(',')[0])}</div>
          </div>
        </div>

        {/* MAIN AREA */}
        <div className="gw-main">
          <div className="gw-topbar">
            <div className="location-info">
              <span className="material-symbols-rounded">location_on</span>
              <span>{t(location.name)} ( {new Date().toLocaleDateString(locale || getLocale(language), { weekday: 'long', month: 'long', day: 'numeric' })} )</span>
            </div>
            <div className="topbar-actions">
              {isSearchOpen ? (
                <form onSubmit={handleSearch} className="search-form">
                  <input 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder={t('weather.searchCityPlaceholder', 'Search city...')} 
                    autoFocus
                  />
                  <button type="submit" className="icon-btn" title={t('Search')}><span className="material-symbols-rounded">search</span></button>
                  <button type="button" onClick={() => setIsSearchOpen(false)} className="icon-btn" title={t('Close')}><span className="material-symbols-rounded">close</span></button>
                </form>
              ) : (
                <button className="icon-btn search-btn" onClick={() => setIsSearchOpen(true)} title={t('weather.searchCity', 'Search city')}>
                  <span className="material-symbols-rounded">search</span>
                </button>
              )}
              <button 
                className="download-btn" 
                onClick={() => fetchWeather(location.lat, location.lon)}
                title={t('weather.refresh', 'Refresh Weather Data')}
              >
                <span className="material-symbols-rounded" style={{ fontSize: '1rem' }}>refresh</span>
                <span>{t('weather.refreshBtn', 'Refresh')}</span>
              </button>
            </div>
          </div>

          <div className="gw-middle">
            <div className="gw-middle-left">
              <div className="temp-section">
                <div className="temp-main">
                  <span className="huge-temp">{currentTemp}&deg;</span>
                  <div className="high-low">
                    <div><span>H</span> {currentMax}&deg;</div>
                    <div><span>L</span> {currentMin}&deg;</div>
                  </div>
                </div>
              </div>
              <div className="desc-section">
                <h1>{currentDesc}</h1>
                <h2>{renderLocationHeadline()}</h2>
              </div>
            </div>
            
            <div className="right-info">
              <p className="info-text">
                {t('weather.realtimeIntro', 'With real-time data and advanced technology, we provide reliable forecasts for any location around the world.')}
              </p>
              
              <div className="gw-card recent-section">
                <div className="recent-header">
                  <span className="recent-title">{t('weather.recentlySearched', 'Recently Searched')}</span>
                  <span className="recent-see-all" onClick={() => setShowAllRecent(true)}>{t('weather.seeAll', 'See All')} &gt;</span>
                </div>
                <div className="recent-cards">
                  {recentSearches.slice(0, 2).map((city, idx) => (
                    <div className="r-card" key={idx} onClick={() => setLocation({ name: city.name, lat: city.lat, lon: city.lon })}>
                      <div className="r-card-top">
                        <span className="material-symbols-rounded">{city.icon || 'location_on'}</span>
                        <span className="r-temp">{city.temp}&deg;</span>
                      </div>
                      <div className="r-card-bottom">
                        <div className="r-name">{t(city.name.split(',')[0])}</div>
                        <div className="r-desc">{translateCondition(city.desc)}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="gw-bottom">
            <div className="forecast-chart">
              <div className="days-row">
                {dates7.map((time, idx) => (
                  <div key={time} className={`day-label ${idx === todayIndex ? 'active' : ''}`}>{getDayName(time)}</div>
                ))}
              </div>
              <div className="chart-line-container">
                <svg viewBox="0 0 700 50" preserveAspectRatio="none" className="forecast-svg" style={{ overflow: "visible" }}>
                  <defs>
                    <filter id="glow-filter" x="-50%" y="-50%" width="200%" height="200%">
                      <feGaussianBlur stdDeviation="3" result="blur1" />
                      <feGaussianBlur stdDeviation="6" result="blur2" />
                      <feMerge>
                        <feMergeNode in="blur2" />
                        <feMergeNode in="blur1" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  
                  <path id="tempPath" d={dynamicPath} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1.5" />
                  
                  {/* The sparkling glowing aura that follows the line */}
                  <circle r="15" fill="rgba(0, 210, 255, 0.6)" filter="url(#glow-filter)">
                    <animateMotion dur="3.5s" fill="freeze" keyPoints={keyPointsValue} keyTimes="0;1" calcMode="spline" keySplines="0.42 0 0.58 1">
                      <mpath href="#tempPath" />
                    </animateMotion>
                  </circle>
                  
                  {/* The bright white dot */}
                  <circle r="4" fill="#fff">
                    <animateMotion dur="3.5s" fill="freeze" keyPoints={keyPointsValue} keyTimes="0;1" calcMode="spline" keySplines="0.42 0 0.58 1">
                      <mpath href="#tempPath" />
                    </animateMotion>
                  </circle>
                  
                  {/* The vertical dashed line */}
                  <line x1={todayX} y1={todayY} x2={todayX} y2="50" stroke="rgba(255,255,255,0.3)" strokeDasharray="4 4" className="glowing-line" />
                </svg>
              </div>
              <div className="temps-row">
                {temps7.map((t, idx) => (
                  <div key={idx} className="temp-label">{Math.round(t)}&deg;</div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* RECENT SEARCHES MODAL */}
      {showAllRecent && (
        <div className="map-modal-overlay" onClick={() => setShowAllRecent(false)}>
          <div className="map-modal-content" style={{ padding: '2rem', display: 'flex', flexDirection: 'column', gap: '1.25rem', height: 'auto', maxHeight: '80vh' }} onClick={e => e.stopPropagation()}>
            <button className="close-modal-btn" onClick={() => setShowAllRecent(false)}>
              <span className="material-symbols-rounded">close</span>
            </button>
            <h2 style={{ margin: 0, fontSize: '1.4rem' }}>{t('weather.allRecentSearches', 'All Recent Searches')}</h2>
            <div className="recent-cards" style={{ flexWrap: 'wrap', overflowY: 'auto', maxHeight: '55vh', padding: '4px' }}>
              {recentSearches.map((city, idx) => (
                <div 
                  className="r-card" 
                  key={idx} 
                  style={{ minWidth: '160px', flex: '0 1 calc(33.333% - 0.85rem)' }}
                  onClick={() => { 
                    setLocation({ name: city.name, lat: city.lat, lon: city.lon }); 
                    setShowAllRecent(false); 
                  }}
                >
                  <div className="r-card-top">
                    <span className="material-symbols-rounded">{city.icon || 'location_on'}</span>
                    <span className="r-temp">{city.temp}&deg;</span>
                  </div>
                  <div className="r-card-bottom">
                    <div className="r-name">{city.name.split(',')[0]}</div>
                    <div className="r-desc">{translateCondition(city.desc)}</div>
                  </div>
                </div>
              ))}
              {recentSearches.length === 0 && <p style={{ color: 'rgba(255,255,255,0.6)' }}>{t('weather.noRecentSearches', 'No recent searches.')}</p>}
            </div>
          </div>
        </div>
      )}
      </div>
    </>
  );
};

export default GeoWeather;
