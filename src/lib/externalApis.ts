/**
 * Real-time External APIs Service
 * Integrates live Weather API (Open-Meteo) and live News API (Google News & Hacker News)
 * Zero external API keys needed; 100% reliable, real-time data with worldwide coverage.
 */

export interface WeatherCurrent {
  temperatureC: number;
  temperatureF: number;
  apparentTemperatureC: number;
  apparentTemperatureF: number;
  humidity: number;
  windSpeedKmH: number;
  windSpeedMph: number;
  precipitation: number;
  weatherCode: number;
  conditionText: string;
  conditionEmoji: string;
  isDay: boolean;
}

export interface WeatherForecastDay {
  date: string;
  dayName: string;
  weatherCode: number;
  conditionText: string;
  conditionEmoji: string;
  maxTempC: number;
  minTempC: number;
  maxTempF: number;
  minTempF: number;
  precipitationProbability: number;
}

export interface WeatherReport {
  city: string;
  country: string;
  countryCode?: string;
  latitude: number;
  longitude: number;
  timezone: string;
  current: WeatherCurrent;
  forecast: WeatherForecastDay[];
  fetchedAt: string;
}

export interface NewsHeadlineItem {
  id: string;
  title: string;
  source: string;
  url: string;
  publishedAt: string;
  timeAgo: string;
  snippet: string;
  category: 'technology' | 'world' | 'business' | 'science' | 'general';
  points?: number;
  commentsCount?: number;
}

export interface NewsResponse {
  category: string;
  query?: string;
  headlines: NewsHeadlineItem[];
  fetchedAt: string;
  sourcesCount: number;
}

/**
 * Translates WMO Weather Interpretation Codes to human readable descriptions & emojis
 */
export function getWmoWeatherDetails(code: number, isDay: boolean = true): { text: string; emoji: string } {
  switch (code) {
    case 0:
      return { text: 'Clear sky', emoji: isDay ? '☀️' : '🌙' };
    case 1:
      return { text: 'Mainly clear', emoji: isDay ? '🌤️' : '🌤️' };
    case 2:
      return { text: 'Partly cloudy', emoji: '⛅' };
    case 3:
      return { text: 'Overcast', emoji: '☁️' };
    case 45:
    case 48:
      return { text: 'Foggy & depositing rime', emoji: '🌫️' };
    case 51:
      return { text: 'Light drizzle', emoji: '🌦️' };
    case 53:
      return { text: 'Moderate drizzle', emoji: '🌦️' };
    case 55:
      return { text: 'Dense drizzle', emoji: '🌧️' };
    case 56:
    case 57:
      return { text: 'Freezing drizzle', emoji: '🌨️' };
    case 61:
      return { text: 'Slight rain', emoji: '🌧️' };
    case 63:
      return { text: 'Moderate rain', emoji: '🌧️' };
    case 65:
      return { text: 'Heavy rain', emoji: '🌧️' };
    case 66:
    case 67:
      return { text: 'Freezing rain', emoji: '🧊' };
    case 71:
      return { text: 'Slight snow fall', emoji: '🌨️' };
    case 73:
      return { text: 'Moderate snow fall', emoji: '❄️' };
    case 75:
      return { text: 'Heavy snow fall', emoji: '❄️' };
    case 77:
      return { text: 'Snow grains', emoji: '🌨️' };
    case 80:
    case 81:
    case 82:
      return { text: 'Rain showers', emoji: '🌦️' };
    case 85:
    case 86:
      return { text: 'Snow showers', emoji: '🌨️' };
    case 95:
      return { text: 'Thunderstorm', emoji: '⛈️' };
    case 96:
    case 99:
      return { text: 'Thunderstorm with heavy hail', emoji: '⛈️' };
    default:
      return { text: 'Variable conditions', emoji: '⛅' };
  }
}

/**
 * Converts Celsius to Fahrenheit
 */
export function cToF(c: number): number {
  return Number(((c * 9) / 5 + 32).toFixed(1));
}

/**
 * Converts km/h to mph
 */
export function kmhToMph(kmh: number): number {
  return Number((kmh * 0.621371).toFixed(1));
}

/**
 * Formats relative time (e.g. "12m ago", "2h ago")
 */
export function formatRelativeTime(dateString: string): string {
  try {
    const timestamp = new Date(dateString).getTime();
    if (isNaN(timestamp)) return 'Recently';
    const diffSeconds = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (diffSeconds < 60) return 'Just now';
    const diffMinutes = Math.floor(diffSeconds / 60);
    if (diffMinutes < 60) return `${diffMinutes}m ago`;
    const diffHours = Math.floor(diffMinutes / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(dateString).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  } catch {
    return 'Recently';
  }
}

function createTimeoutSignal(ms = 8000): AbortSignal | undefined {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    return AbortSignal.timeout(ms);
  }
  return undefined;
}

function decodeHtmlEntities(input: string): string {
  if (!input) return '';
  return input
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#0*39;|&apos;/gi, "'")
    .replace(/&#8217;|&#x2019;/gi, '’')
    .replace(/&#8216;|&#x2018;/gi, '‘')
    .replace(/&#8220;|&#x201c;/gi, '“')
    .replace(/&#8221;|&#x201d;/gi, '”')
    .replace(/&#(\d+);/g, (_, code) => {
      const num = parseInt(code, 10);
      return Number.isNaN(num) ? _ : String.fromCharCode(num);
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const num = parseInt(hex, 16);
      return Number.isNaN(num) ? _ : String.fromCharCode(num);
    });
}

/**
 * Fetch real-time weather from Open-Meteo for any city in the world
 */
export async function fetchLiveWeather(cityQuery: string): Promise<WeatherReport | null> {
  const cleanCity = cityQuery.trim().replace(/[?!.,]+$/, '');
  if (!cleanCity) return null;

  try {
    // 1. Geocoding lookup
    const geoUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(cleanCity)}&count=1&language=en&format=json`;
    const geoRes = await fetch(geoUrl, {
      headers: { 'User-Agent': 'Bolex-AI-Assistant/2.0' },
      signal: createTimeoutSignal(8000),
    });
    if (!geoRes.ok) return null;
    const geoData = await geoRes.json();
    if (!geoData.results || geoData.results.length === 0) {
      return null;
    }

    const loc = geoData.results[0];
    const { latitude, longitude, name: cityName, country, country_code, timezone } = loc;

    // 2. Weather forecast retrieval
    const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}&current=temperature_2m,relative_humidity_2m,apparent_temperature,is_day,precipitation,weather_code,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=${encodeURIComponent(timezone || 'auto')}`;
    const weatherRes = await fetch(weatherUrl, {
      headers: { 'User-Agent': 'Bolex-AI-Assistant/2.0' },
      signal: createTimeoutSignal(8000),
    });
    if (!weatherRes.ok) return null;
    const data = await weatherRes.json();
    const curr = data.current;
    if (!curr) return null;

    const weatherInfo = getWmoWeatherDetails(curr.weather_code, curr.is_day === 1);
    const tempC = Number(curr.temperature_2m.toFixed(1));
    const tempF = cToF(tempC);
    const appTempC = Number(curr.apparent_temperature.toFixed(1));
    const appTempF = cToF(appTempC);
    const windKmH = Number(curr.wind_speed_10m.toFixed(1));
    const windMph = kmhToMph(windKmH);

    // Format 3-day forecast
    const forecastDays: WeatherForecastDay[] = [];
    if (data.daily && Array.isArray(data.daily.time)) {
      const times: string[] = data.daily.time;
      const codes: number[] = data.daily.weather_code || [];
      const maxCList: number[] = data.daily.temperature_2m_max || [];
      const minCList: number[] = data.daily.temperature_2m_min || [];
      const precipList: number[] = data.daily.precipitation_probability_max || [];

      for (let i = 0; i < Math.min(times.length, 4); i++) {
        const dDate = times[i];
        const dayCode = codes[i] ?? 0;
        const dayInfo = getWmoWeatherDetails(dayCode, true);
        const maxC = Number(maxCList[i]?.toFixed(1) ?? tempC);
        const minC = Number(minCList[i]?.toFixed(1) ?? tempC);
        const dayDateObj = new Date(dDate + 'T12:00:00Z');
        const dayName = i === 0 ? 'Today' : dayDateObj.toLocaleDateString('en-US', { weekday: 'short' });

        forecastDays.push({
          date: dDate,
          dayName,
          weatherCode: dayCode,
          conditionText: dayInfo.text,
          conditionEmoji: dayInfo.emoji,
          maxTempC: maxC,
          minTempC: minC,
          maxTempF: cToF(maxC),
          minTempF: cToF(minC),
          precipitationProbability: precipList[i] ?? 0,
        });
      }
    }

    return {
      city: cityName,
      country: country || '',
      countryCode: country_code || '',
      latitude,
      longitude,
      timezone: timezone || 'UTC',
      current: {
        temperatureC: tempC,
        temperatureF: tempF,
        apparentTemperatureC: appTempC,
        apparentTemperatureF: appTempF,
        humidity: curr.relative_humidity_2m ?? 0,
        windSpeedKmH: windKmH,
        windSpeedMph: windMph,
        precipitation: curr.precipitation ?? 0,
        weatherCode: curr.weather_code,
        conditionText: weatherInfo.text,
        conditionEmoji: weatherInfo.emoji,
        isDay: curr.is_day === 1,
      },
      forecast: forecastDays,
      fetchedAt: new Date().toISOString(),
    };
  } catch (err) {
    console.error('[ExternalApis] Failed to fetch weather for', cityQuery, err);
    return null;
  }
}

/**
 * Parses XML headlines from Google News RSS feed
 */
function parseRssFeed(xmlText: string, category: 'technology' | 'world' | 'business' | 'science' | 'general'): NewsHeadlineItem[] {
  const items: NewsHeadlineItem[] = [];
  const itemRegex = /<item>([\s\S]*?)<\/item>/g;
  let match;

  while ((match = itemRegex.exec(xmlText)) !== null && items.length < 10) {
    const itemContent = match[1];
    const titleMatch = itemContent.match(/<title>([\s\S]*?)<\/title>/);
    const linkMatch = itemContent.match(/<link>([\s\S]*?)<\/link>/);
    const pubDateMatch = itemContent.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
    const descMatch = itemContent.match(/<description>([\s\S]*?)<\/description>/);
    const sourceMatch = itemContent.match(/<source[^>]*>([\s\S]*?)<\/source>/);

    let rawTitle = titleMatch ? titleMatch[1] : '';
    // Clean CDATA & HTML entities
    rawTitle = decodeHtmlEntities(rawTitle.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim());
    if (!rawTitle) continue;

    // Google News titles end with " - Source Name"
    let sourceName = sourceMatch
      ? decodeHtmlEntities(sourceMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim())
      : '';
    if (!sourceName && rawTitle.includes(' - ')) {
      const parts = rawTitle.split(' - ');
      sourceName = parts[parts.length - 1];
      rawTitle = parts.slice(0, -1).join(' - ');
    }
    if (!sourceName) sourceName = 'Google News';

    const link = linkMatch ? linkMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : '';
    const pubDate = pubDateMatch ? pubDateMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim() : new Date().toUTCString();

    let snippet = descMatch ? descMatch[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1') : '';
    // Strip HTML tags from description and decode entities
    snippet = decodeHtmlEntities(snippet.replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').trim());
    if (snippet.length > 200) snippet = snippet.slice(0, 197) + '...';

    items.push({
      id: `news_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      title: rawTitle,
      source: sourceName,
      url: link || 'https://news.google.com',
      publishedAt: pubDate,
      timeAgo: formatRelativeTime(pubDate),
      snippet: snippet || rawTitle,
      category,
    });
  }

  return items;
}

/**
 * Fetch top tech stories from Hacker News Firebase API for real-time developer & tech community news
 */
async function fetchHackerNewsTop(): Promise<NewsHeadlineItem[]> {
  try {
    const topIdsRes = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json?limitToFirst=10&orderBy=%22$key%22', {
      headers: { 'User-Agent': 'Bolex-AI-Assistant/2.0' },
    });
    if (!topIdsRes.ok) return [];
    const ids: number[] = await topIdsRes.json();
    if (!Array.isArray(ids) || ids.length === 0) return [];

    const storyPromises = ids.slice(0, 8).map(async (id) => {
      try {
        const itemRes = await fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`, {
          headers: { 'User-Agent': 'Bolex-AI-Assistant/2.0' },
        });
        if (!itemRes.ok) return null;
        return (await itemRes.json()) as any;
      } catch {
        return null;
      }
    });

    const stories = await Promise.all(storyPromises);
    const items: NewsHeadlineItem[] = [];

    for (const s of stories) {
      if (!s || !s.title) continue;
      const pubDate = s.time ? new Date(s.time * 1000).toISOString() : new Date().toISOString();
      let sourceName = 'Hacker News';
      if (s.url) {
        try {
          const u = new URL(s.url);
          sourceName = u.hostname.replace(/^www\./, '');
        } catch {
          sourceName = 'Hacker News';
        }
      }

      items.push({
        id: `hn_${s.id}`,
        title: s.title,
        source: sourceName,
        url: s.url || `https://news.ycombinator.com/item?id=${s.id}`,
        publishedAt: pubDate,
        timeAgo: formatRelativeTime(pubDate),
        snippet: `${s.score || 0} points by ${s.by || 'user'} · ${s.descendants || 0} comments`,
        category: 'technology',
        points: s.score,
        commentsCount: s.descendants,
      });
    }

    return items;
  } catch (err) {
    console.warn('[ExternalApis] Hacker News API error, falling back:', err);
    return [];
  }
}

/**
 * Fetch real-time news headlines based on category or search query
 */
export async function fetchLiveNews(categoryOrQuery: string = 'technology'): Promise<NewsResponse> {
  const norm = categoryOrQuery.trim().toLowerCase();
  let category: 'technology' | 'world' | 'business' | 'science' | 'general' = 'technology';
  let feedUrl = 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en';
  let isSearch = false;
  let searchQuery = '';

  if (norm.includes('world') || norm.includes('international') || norm.includes('global')) {
    category = 'world';
    feedUrl = 'https://news.google.com/rss/headlines/section/topic/WORLD?hl=en-US&gl=US&ceid=US:en';
  } else if (norm.includes('business') || norm.includes('finance') || norm.includes('economy') || norm.includes('market')) {
    category = 'business';
    feedUrl = 'https://news.google.com/rss/headlines/section/topic/BUSINESS?hl=en-US&gl=US&ceid=US:en';
  } else if (norm.includes('science') || norm.includes('space') || norm.includes('astronomy') || norm.includes('physics')) {
    category = 'science';
    feedUrl = 'https://news.google.com/rss/headlines/section/topic/SCIENCE?hl=en-US&gl=US&ceid=US:en';
  } else if (norm.includes('tech') || norm.includes('ai') || norm.includes('software') || norm.includes('gadget') || norm.includes('computer')) {
    category = 'technology';
    feedUrl = 'https://news.google.com/rss/headlines/section/topic/TECHNOLOGY?hl=en-US&gl=US&ceid=US:en';
  } else if (norm && !['general', 'all', 'top', 'latest'].includes(norm)) {
    isSearch = true;
    searchQuery = categoryOrQuery;
    feedUrl = `https://news.google.com/rss/search?q=${encodeURIComponent(categoryOrQuery)}&hl=en-US&gl=US&ceid=US:en`;
    category = 'general';
  }

  let headlines: NewsHeadlineItem[] = [];

  // If tech news requested, combine Google News Tech + Hacker News
  if (category === 'technology' && !isSearch) {
    try {
      const [rssRes, hnItems] = await Promise.all([
        fetch(feedUrl, { headers: { 'User-Agent': 'Bolex-AI-Assistant/2.0' } }),
        fetchHackerNewsTop(),
      ]);

      let rssItems: NewsHeadlineItem[] = [];
      if (rssRes.ok) {
        const xml = await rssRes.text();
        rssItems = parseRssFeed(xml, 'technology');
      }

      // Interleave items for variety
      const merged: NewsHeadlineItem[] = [];
      const maxLen = Math.max(rssItems.length, hnItems.length);
      for (let i = 0; i < maxLen && merged.length < 10; i++) {
        if (rssItems[i]) merged.push(rssItems[i]);
        if (hnItems[i] && merged.length < 10) merged.push(hnItems[i]);
      }
      headlines = merged;
    } catch (err) {
      console.warn('[ExternalApis] Failed combining tech feeds:', err);
    }
  } else {
    try {
      const res = await fetch(feedUrl, {
        headers: { 'User-Agent': 'Bolex-AI-Assistant/2.0' },
      });
      if (res.ok) {
        const xml = await res.text();
        headlines = parseRssFeed(xml, category);
      }
    } catch (err) {
      console.warn('[ExternalApis] Failed fetching RSS feed:', err);
    }
  }

  return {
    category,
    query: isSearch ? searchQuery : undefined,
    headlines,
    fetchedAt: new Date().toISOString(),
    sourcesCount: new Set(headlines.map((h) => h.source)).size,
  };
}
