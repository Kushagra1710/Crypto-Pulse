const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');
const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: path.join(__dirname, '..', '.env') });

const PORT = process.env.PORT || 3000;
const HOST = process.env.HOST || '127.0.0.1';
const CMC_BASE_URL = process.env.CMC_BASE_URL || 'https://pro-api.coinmarketcap.com';
const API_KEY = process.env.CMC_API_KEY || '';
const NEWS_API_URL = process.env.NEWS_API_URL || 'https://api.marketaux.com/v1/news/all';
const NEWS_API_TOKEN = process.env.NEWS_API_TOKEN || '';
const NEWS_COUNTRIES = process.env.NEWS_COUNTRIES || 'us';
const NEWS_PUBLISHED_AFTER = process.env.NEWS_PUBLISHED_AFTER || '2025-12-12T20:28';
const FX_API_URL = process.env.CURRENCY_API_URL || 'https://api.freecurrencyapi.com/v1/latest';
const FX_API_KEY = process.env.CURRENCY_API_KEY || '';
const MONGODB_URI = process.env.MONGODB_URI || '';
const MONGODB_DB = process.env.MONGODB_DB || 'crypto';
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_KEY = process.env.SUPABASE_KEY;
const FINNHUB_API_KEY = process.env.FINNHUB_API_KEY || 'd50qqshr01qm94qnmd6gd50qqshr01qm94qnmd70';
const FINNHUB_FALLBACK_KEY = 'd50qqshr01qm94qnmd6gd50qqshr01qm94qnmd70';
const FINNHUB_BASE_URL = process.env.FINNHUB_BASE_URL || 'https://finnhub.io';
const DEFAULT_STOCK_SYMBOLS = (process.env.STOCK_SYMBOLS ||
  'AAPL,MSFT,GOOGL,NVDA,AMZN,META,TSLA,BRK.B,AVGO,LLY,JPM,V,MA,HD,COST,KO,PEP,NFLX,ADBE,CRM'
).split(',').map((s) => s.trim()).filter(Boolean);
const STOCK_SYMBOL_CACHE_MS = 60 * 60 * 1000;
let cachedStockSymbols = null;
let cachedStockSymbolsFetchedAt = 0;
const FINNHUB_NEWS_CATEGORY = process.env.FINNHUB_NEWS_CATEGORY || 'general';

// Initialize Supabase client
let supabase;
if (SUPABASE_URL && SUPABASE_KEY) {
  supabase = createClient(SUPABASE_URL, SUPABASE_KEY);
} else {
  console.warn('Supabase credentials missing. User profile features may not work.');
}

const mongoOptions = {
  serverApi: {
    version: ServerApiVersion.v1,
    strict: true,
    deprecationErrors: true,
  },
};
let mongoClient;
let mongoClientPromise;
const FRONTEND_DIR = path.join(__dirname, '..', 'frontend');

const API_URL = new URL('/v1/cryptocurrency/listings/latest', CMC_BASE_URL);
API_URL.searchParams.set('start', '1');
API_URL.searchParams.set('limit', '100');
API_URL.searchParams.set('sort', 'market_cap');
API_URL.searchParams.set('cryptocurrency_type', 'all');
API_URL.searchParams.set('tag', 'all');
const INFO_URL = new URL('/v2/cryptocurrency/info', CMC_BASE_URL);
const QUOTES_URL = new URL('/v2/cryptocurrency/quotes/latest', CMC_BASE_URL);

const CONTENT_TYPE = {
  '.html': 'text/html; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const sendJson = (res, statusCode, payload) => {
  res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=UTF-8' });
  res.end(JSON.stringify(payload));
};

const toObjectId = (value) => {
  try {
    return new ObjectId(String(value));
  } catch {
    return null;
  }
};

const getMongoDb = async () => {
  if (!MONGODB_URI) {
    throw new Error('Missing MONGODB_URI environment variable');
  }

  if (!mongoClient) {
    mongoClient = new MongoClient(MONGODB_URI, mongoOptions);
  }

  if (!mongoClientPromise) {
    mongoClientPromise = mongoClient.connect().catch((err) => {
      mongoClientPromise = null;
      throw err;
    });
  }

  await mongoClientPromise;
  return mongoClient.db(MONGODB_DB);
};

const getPortfolioCollection = async () => {
  const db = await getMongoDb();
  return db.collection('portfolio');
};

// Removed getUsersCollection as we are now using Supabase for user profiles

const formatPortfolioEntry = (doc) => ({
  id: doc._id.toString(),
  uid: doc.uid,
  type: doc.type || 'crypto',
  coinId: doc.coinId,
  name: doc.name,
  symbol: doc.symbol,
  amount: doc.amount,
  buyPrice: doc.buyPrice,
  createdAt: doc.createdAt,
  updatedAt: doc.updatedAt,
});

const readPortfolio = async (uid) => {
  const collection = await getPortfolioCollection();
  const query = uid ? { uid } : {};
  const docs = await collection.find(query).sort({ createdAt: 1 }).toArray();
  return docs.map(formatPortfolioEntry);
};

const createPortfolioEntry = async (entry) => {
  const collection = await getPortfolioCollection();
  const now = new Date().toISOString();
  const doc = { ...entry, createdAt: now, updatedAt: now };
  const result = await collection.insertOne(doc);
  return formatPortfolioEntry({ ...doc, _id: result.insertedId });
};

const updatePortfolioEntry = async (id, updates) => {
  const collection = await getPortfolioCollection();
  const objectId = toObjectId(id);
  if (!objectId) return null;

  const result = await collection.findOneAndUpdate(
    { _id: objectId },
    { $set: { ...updates, updatedAt: new Date().toISOString() } },
    { returnDocument: 'after' }
  );

  return result.value ? formatPortfolioEntry(result.value) : null;
};

const deletePortfolioEntry = async (id) => {
  const collection = await getPortfolioCollection();
  const objectId = toObjectId(id);
  if (!objectId) return false;

  const result = await collection.deleteOne({ _id: objectId });
  return result.deletedCount === 1;
};

const createUserProfile = async (profileData) => {
  if (!supabase) {
    throw new Error('Supabase client not initialized');
  }

  const now = new Date().toISOString();
  const { data, error } = await supabase
    .from('profiles')
    .insert([
      {
        uid: profileData.uid,
        email: profileData.email,
        name: profileData.name,
        phone: profileData.phone || '',
        address: profileData.address || '',
        dob: profileData.dob || '',
        gender: profileData.gender || '',
        nickname: profileData.nickname || '',
        profession: profileData.profession || '',
        experience: profileData.experience || '',
        goal: profileData.goal || '',
        profile_photo: profileData.profilePhoto || '👤',
        created_at: now,
        updated_at: now,
      },
    ])
    .select();

  if (error) {
    console.error('Error creating user profile in Supabase:', error);
    throw error;
  }

  const user = data[0];
  return {
    uid: user.uid,
    email: user.email,
    name: user.name,
    phone: user.phone,
    address: user.address,
    dob: user.dob,
    gender: user.gender,
    nickname: user.nickname,
    profession: user.profession,
    experience: user.experience,
    goal: user.goal,
    profilePhoto: user.profile_photo,
  };
};

const getUserProfile = async (uid) => {
  if (!supabase) {
    throw new Error('Supabase client not initialized');
  }

  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('uid', uid)
    .single();

  if (error) {
    console.error('Error fetching user profile from Supabase:', error);
    // If the error is "PGRST116" (JSON object returned 0 results), it means not found.
    // We should return null in that case.
    if (error.code === 'PGRST116') {
      return null;
    }
    throw new Error(error.message);
  }

  if (!data) return null;

  return {
    uid: data.uid,
    email: data.email,
    name: data.name,
    phone: data.phone || '',
    address: data.address || '',
    dob: data.dob || '',
    gender: data.gender || '',
    nickname: data.nickname || '',
    profession: data.profession || '',
    experience: data.experience || '',
    goal: data.goal || '',
    profilePhoto: data.profile_photo || '👤',
  };
};

const fetchCurrencyRates = () =>
  new Promise((resolve, reject) => {
    if (!FX_API_KEY) {
      reject(new Error('Missing CURRENCY_API_KEY environment variable'));
      return;
    }

    const url = new URL(FX_API_URL);
    url.searchParams.set('apikey', FX_API_KEY);
    url.searchParams.set('base_currency', 'USD');

    const request = https.request(url, { method: 'GET' }, (apiRes) => {
      let raw = '';
      apiRes.on('data', (chunk) => {
        raw += chunk;
      });
      apiRes.on('end', () => {
        if (apiRes.statusCode >= 400) {
          reject(new Error(`Currency API responded with ${apiRes.statusCode}: ${raw}`));
          return;
        }
        try {
          resolve(JSON.parse(raw));
        } catch (err) {
          reject(err);
        }
      });
    });

    request.setTimeout(10000, () => {
      request.destroy();
      reject(new Error('Currency request timed out'));
    });

    request.on('error', reject);
    request.end();
  });

const buildNewsUrl = () => {
  const url = new URL(NEWS_API_URL);
  url.searchParams.set('countries', NEWS_COUNTRIES);
  url.searchParams.set('filter_entities', 'true');
  url.searchParams.set('limit', '10');
  url.searchParams.set('published_after', NEWS_PUBLISHED_AFTER);
  url.searchParams.set('api_token', NEWS_API_TOKEN);
  return url;
};

const fetchNews = () =>
  new Promise((resolve, reject) => {
    if (!NEWS_API_TOKEN) {
      reject(new Error('Missing NEWS_API_TOKEN environment variable'));
      return;
    }

    const url = buildNewsUrl();
    const request = https.request(url, { method: 'GET' }, (apiRes) => {
      let raw = '';
      apiRes.on('data', (chunk) => {
        raw += chunk;
      });
      apiRes.on('end', () => {
        if (apiRes.statusCode >= 400) {
          reject(new Error(`News API responded with ${apiRes.statusCode}: ${raw}`));
          return;
        }
        try {
          resolve(JSON.parse(raw));
        } catch (err) {
          reject(err);
        }
      });
    });

    request.setTimeout(10000, () => {
      request.destroy();
      reject(new Error('News request timed out'));
    });

    request.on('error', reject);
    request.end();
  });

const finnhubRequest = (pathname, params = {}, apiKey = FINNHUB_API_KEY) =>
  new Promise((resolve, reject) => {
    if (!apiKey) {
      reject(new Error('Missing FINNHUB_API_KEY environment variable'));
      return;
    }

    const url = new URL(pathname, FINNHUB_BASE_URL);
    Object.entries(params || {}).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        url.searchParams.set(key, value);
      }
    });
    url.searchParams.set('token', apiKey);

    const request = https.request(url, { method: 'GET' }, (apiRes) => {
      let raw = '';
      apiRes.on('data', (chunk) => {
        raw += chunk;
      });
      apiRes.on('end', () => {
        if (apiRes.statusCode >= 400) {
          reject(new Error(`Finnhub responded with ${apiRes.statusCode}: ${raw}`));
          return;
        }
        try {
          resolve(JSON.parse(raw || '{}'));
        } catch (err) {
          reject(err);
        }
      });
    });

    request.setTimeout(10000, () => {
      request.destroy();
      reject(new Error('Finnhub request timed out'));
    });

    request.on('error', reject);
    request.end();
  });

const fetchStockSymbols = (exchange = 'US') => finnhubRequest('/api/v1/stock/symbol', { exchange });
const fetchStockQuote = (symbol) => finnhubRequest('/api/v1/quote', { symbol });
const fetchStockMetrics = (symbol) => finnhubRequest('/api/v1/stock/metric', { symbol, metric: 'all' });
const fetchStockNews = () => finnhubRequest('/api/v1/news', { category: FINNHUB_NEWS_CATEGORY });

const fetchStockNewsFallback = async () => {
  // Try with the fallback key using built-in fetch as an extra safety net
  const url = new URL('/api/v1/news', FINNHUB_BASE_URL);
  url.searchParams.set('category', FINNHUB_NEWS_CATEGORY);
  url.searchParams.set('token', FINNHUB_FALLBACK_KEY);
  const res = await fetch(url, { method: 'GET' });
  if (!res.ok) {
    throw new Error(`Finnhub fallback responded with ${res.status}`);
  }
  return res.json();
};

const getCachedStockSymbols = async (exchange = 'US') => {
  const now = Date.now();
  if (cachedStockSymbols && now - cachedStockSymbolsFetchedAt < STOCK_SYMBOL_CACHE_MS) {
    return cachedStockSymbols;
  }
  const payload = await fetchStockSymbols(exchange);
  cachedStockSymbols = payload || [];
  cachedStockSymbolsFetchedAt = now;
  return cachedStockSymbols;
};

const readBodyJson = (req) =>
  new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1e6) {
        reject(new Error('Payload too large'));
        req.destroy();
      }
    });
    req.on('end', () => {
      if (!raw) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });

const cmcRequest = (url) =>
  new Promise((resolve, reject) => {
    if (!API_KEY) {
      reject(new Error('Missing CoinMarketCap API key. Set CMC_API_KEY.'));
      return;
    }

    const request = https.request(
      url,
      {
        method: 'GET',
        headers: {
          'X-CMC_PRO_API_KEY': API_KEY,
          Accept: 'application/json',
        },
      },
      (apiRes) => {
        let raw = '';
        apiRes.on('data', (chunk) => {
          raw += chunk;
        });

        apiRes.on('end', () => {
          if (apiRes.statusCode >= 400) {
            reject(new Error(`CoinMarketCap responded with ${apiRes.statusCode}: ${raw}`));
            return;
          }

          try {
            resolve(JSON.parse(raw));
          } catch (err) {
            reject(err);
          }
        });
      }
    );

    request.setTimeout(10000, () => {
      request.destroy();
      reject(new Error('CoinMarketCap request timed out'));
    });

    request.on('error', reject);
    request.end();
  });

const fetchCryptocurrencies = () =>
  new Promise((resolve, reject) => {
    cmcRequest(API_URL).then(resolve).catch(reject);
  });

const fetchCoinInfo = (id) => {
  const url = new URL(INFO_URL.href);
  url.searchParams.append('id', id);
  return cmcRequest(url);
};

const fetchCoinQuotes = (id) => {
  const url = new URL(QUOTES_URL.href);
  url.searchParams.append('id', id);
  url.searchParams.append('convert', 'USD');
  return cmcRequest(url);
};

const buildSparkline = (price, quote) => {
  if (typeof price !== 'number') return [];

  const points = [
    { label: '-90d', key: 'percent_change_90d' },
    { label: '-30d', key: 'percent_change_30d' },
    { label: '-7d', key: 'percent_change_7d' },
    { label: '-24h', key: 'percent_change_24h' },
    { label: '-1h', key: 'percent_change_1h' },
  ];

  const spark = points
    .map(({ label, key }) => {
      const pct = quote?.USD?.[key];
      if (typeof pct !== 'number') return null;
      const pastPrice = price / (1 + pct / 100);
      if (!Number.isFinite(pastPrice)) return null;
      return { label, price: pastPrice };
    })
    .filter(Boolean);

  spark.push({ label: 'now', price });
  return spark;
};

const serveStatic = (req, res, pathname) => {
  const safePath = path.normalize(
    path.join(FRONTEND_DIR, pathname === '/' ? 'index.html' : pathname)
  );

  if (!safePath.startsWith(FRONTEND_DIR)) {
    res.writeHead(403);
    res.end('Forbidden');
    return;
  }

  fs.readFile(safePath, (err, data) => {
    if (err) {
      res.writeHead(err.code === 'ENOENT' ? 404 : 500);
      res.end(err.code === 'ENOENT' ? 'Not found' : 'Server error');
      return;
    }

    const ext = path.extname(safePath);
    res.writeHead(200, { 'Content-Type': CONTENT_TYPE[ext] || 'text/plain' });
    res.end(data);
  });
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);

  if (url.pathname === '/api/cryptos' && req.method === 'GET') {
    try {
      const payload = await fetchCryptocurrencies();
      const formatted = (payload.data || []).map((item) => ({
        id: item.id,
        name: item.name,
        symbol: item.symbol,
        slug: item.slug,
        price: item.quote?.USD?.price ?? null,
        change24h: item.quote?.USD?.percent_change_24h ?? null,
        marketCap: item.quote?.USD?.market_cap ?? null,
        volume24h: item.quote?.USD?.volume_24h ?? null,
        supply: item.circulating_supply ?? null,
        lastUpdated: item.quote?.USD?.last_updated ?? null,
      }));

      sendJson(res, 200, {
        data: formatted,
        sourceTimestamp: payload.status?.timestamp || new Date().toISOString(),
      });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch crypto listings', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/stock-news' || url.pathname === '/api/stock-news/') {
    if (req.method !== 'GET') {
      sendJson(res, 405, { message: 'Method not allowed' });
      return;
    }
    try {
      let payload;
      try {
        payload = await fetchStockNews();
      } catch (primaryErr) {
        console.error('Primary stock news fetch failed:', primaryErr.message || primaryErr);
        if (FINNHUB_API_KEY !== FINNHUB_FALLBACK_KEY) {
          try {
            payload = await finnhubRequest('/api/v1/news', { category: FINNHUB_NEWS_CATEGORY }, FINNHUB_FALLBACK_KEY);
          } catch (secondaryErr) {
            console.error('Secondary stock news fetch failed:', secondaryErr.message || secondaryErr);
            payload = await fetchStockNewsFallback();
          }
        } else {
          payload = await fetchStockNewsFallback();
        }
      }
      const articles = (payload || []).map((item) => ({
        id: item.id || item.image || item.headline,
        title: item.headline,
        description: item.summary,
        url: item.url,
        source: item.source,
        publishedAt: item.datetime ? new Date(item.datetime * 1000).toISOString() : null,
        imageUrl: item.image,
      }));
      sendJson(res, 200, { data: articles });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch stock news', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/stocks' && req.method === 'GET') {
    try {
      const symbolsParam = url.searchParams.get('symbols');
      const requestedSymbols = symbolsParam
        ? symbolsParam.split(',').map((s) => s.trim()).filter(Boolean)
        : DEFAULT_STOCK_SYMBOLS;

      const symbolDirectory = await getCachedStockSymbols().catch((err) => {
        console.error('Error loading stock symbol directory:', err.message || err);
        return [];
      });
      const symbolMap = new Map();
      (symbolDirectory || []).forEach((item) => {
        const key = item.symbol || item.displaySymbol;
        if (key) symbolMap.set(key, item);
      });

      const rows = await Promise.all(
        requestedSymbols.map(async (symbol, index) => {
          try {
            const [quote, metrics] = await Promise.all([
              fetchStockQuote(symbol),
              fetchStockMetrics(symbol),
            ]);
            const metricData = metrics?.metric || metrics?.data?.metric || {};
            const marketCap = Number(metricData.marketCapitalization) || null;
            const volume =
              Number(metricData['10DayAverageTradingVolume']) ||
              Number(metricData['3MonthAverageTradingVolume']) ||
              null;
            const shares =
              Number(metricData.sharesOutstanding) ||
              Number(metricData.shareOutstanding) ||
              Number(metricData.totalSharesOutstanding) ||
              null;
            const nameEntry = symbolMap.get(symbol);
            const name = nameEntry?.description || nameEntry?.displaySymbol || symbol;
            return {
              id: symbol,
              symbol,
              name,
              rank: index + 1,
              price: typeof quote?.c === 'number' ? quote.c : null,
              change24h:
                typeof quote?.dp === 'number'
                  ? quote.dp
                  : typeof quote?.d === 'number' && typeof quote?.pc === 'number'
                  ? (quote.d / quote.pc) * 100
                  : null,
              marketCap,
              volume24h: volume,
              supply: shares,
              lastUpdated: quote?.t ? new Date(quote.t * 1000).toISOString() : null,
              peRatio:
                Number(metricData.peBasicExclExtraTTM) ||
                Number(metricData.peTTM) ||
                Number(metricData.peNormalizedAnnual) ||
                null,
              week52High: Number(metricData['52WeekHigh']) || null,
              week52Low: Number(metricData['52WeekLow']) || null,
              beta: Number(metricData.beta) || null,
            };
          } catch (err) {
            console.error(`Error loading stock data for ${symbol}:`, err.message || err);
            return null;
          }
        })
      );

      sendJson(res, 200, { data: rows.filter(Boolean) });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch stock listings', error: err.message });
    }
    return;
  }

  if (url.pathname.startsWith('/api/stocks/') && req.method === 'GET') {
    const symbol = decodeURIComponent(url.pathname.replace('/api/stocks/', ''));
    if (!symbol) {
      sendJson(res, 400, { message: 'Missing stock symbol' });
      return;
    }
    try {
      const [quote, metrics, directory] = await Promise.all([
        fetchStockQuote(symbol),
        fetchStockMetrics(symbol),
        getCachedStockSymbols().catch(() => []),
      ]);
      const metricData = metrics?.metric || metrics?.data?.metric || {};
      const volume =
        Number(metricData['10DayAverageTradingVolume']) ||
        Number(metricData['3MonthAverageTradingVolume']) ||
        null;
      const shares =
        Number(metricData.sharesOutstanding) ||
        Number(metricData.shareOutstanding) ||
        Number(metricData.totalSharesOutstanding) ||
        null;
      const nameEntry = (directory || []).find(
        (item) => item.symbol === symbol || item.displaySymbol === symbol
      );
      const name = nameEntry?.description || nameEntry?.displaySymbol || symbol;
      sendJson(res, 200, {
        id: symbol,
        symbol,
        name,
        price: typeof quote?.c === 'number' ? quote.c : null,
        change24h:
          typeof quote?.dp === 'number'
            ? quote.dp
            : typeof quote?.d === 'number' && typeof quote?.pc === 'number'
            ? (quote.d / quote.pc) * 100
            : null,
        marketCap: Number(metricData.marketCapitalization) || null,
        volume24h: volume,
        supply: shares,
        lastUpdated: quote?.t ? new Date(quote.t * 1000).toISOString() : null,
        peRatio:
          Number(metricData.peBasicExclExtraTTM) ||
          Number(metricData.peTTM) ||
          Number(metricData.peNormalizedAnnual) ||
          null,
        week52High: Number(metricData['52WeekHigh']) || null,
        week52Low: Number(metricData['52WeekLow']) || null,
        beta: Number(metricData.beta) || null,
      });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch stock details', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/rates' && req.method === 'GET') {
    try {
      const payload = await fetchCurrencyRates();
      sendJson(res, 200, { data: payload.data || {} });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch currency rates', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/news' && req.method === 'GET') {
    try {
      const payload = await fetchNews();
      const articles = (payload.data || []).map((item) => ({
        id: item.uuid || item.id || item.url,
        title: item.title,
        description: item.description,
        url: item.url,
        source: item.source || item.source_domain,
        publishedAt: item.published_at,
        imageUrl: item.image_url,
      }));
      sendJson(res, 200, { data: articles });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch news', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/portfolio' && req.method === 'GET') {
    try {
      const uid = url.searchParams.get('uid');
      if (!uid) {
        sendJson(res, 400, { message: 'uid is required' });
        return;
      }
      const items = await readPortfolio(uid);
      sendJson(res, 200, { data: items });
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to read portfolio', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/portfolio' && req.method === 'POST') {
    try {
      const body = await readBodyJson(req);
      const uid = body.uid;
      const type = body.type || 'crypto';
      const name = (body.name || '').trim();
      const symbol = (body.symbol || '').trim();
      const amount = Number(body.amount) || 0;
      const buyPrice = Number(body.buyPrice) || 0;
      
      if (!uid) {
        sendJson(res, 400, { message: 'uid is required' });
        return;
      }

      let coinId = null;
      if (type === 'crypto') {
        coinId = Number(body.coinId);
        if (!coinId) {
             sendJson(res, 400, { message: 'coinId is required for crypto' });
             return;
        }
      }

      if (!name || !symbol) {
        sendJson(res, 400, { message: 'name and symbol are required' });
        return;
      }

      const entry = await createPortfolioEntry({
        uid,
        type,
        coinId,
        name,
        symbol,
        amount,
        buyPrice,
      });
      sendJson(res, 201, entry);
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to save portfolio entry', error: err.message });
    }
    return;
  }

  const detailMatch = url.pathname.match(/^\/api\/crypto\/(\d+)$/);
  if (detailMatch && req.method === 'GET') {
    const id = detailMatch[1];
    try {
      const [info, quotes] = await Promise.all([fetchCoinInfo(id), fetchCoinQuotes(id)]);
      const infoData = info.data?.[id];
      const quoteData = quotes.data?.[id]?.quote?.USD;

      if (!infoData || !quoteData) {
        sendJson(res, 404, { message: 'Coin not found' });
        return;
      }

      const currentPrice = quoteData.price ?? null;
      const payload = {
        id: Number(id),
        name: infoData.name,
        symbol: infoData.symbol,
        slug: infoData.slug,
        logo: infoData.logo,
        category: infoData.category,
        description: infoData.description,
        urls: infoData.urls,
        tags: infoData.tags,
        dateAdded: infoData.date_added,
        price: currentPrice,
        marketCap: quoteData.market_cap ?? null,
        volume24h: quoteData.volume_24h ?? null,
        supply: infoData.circulating_supply ?? null,
        maxSupply: infoData.max_supply ?? null,
        change1h: quoteData.percent_change_1h ?? null,
        change24h: quoteData.percent_change_24h ?? null,
        change7d: quoteData.percent_change_7d ?? null,
        change30d: quoteData.percent_change_30d ?? null,
        change90d: quoteData.percent_change_90d ?? null,
        lastUpdated: quoteData.last_updated ?? null,
        sparkline: buildSparkline(currentPrice, quotes.data?.[id]?.quote),
      };

      sendJson(res, 200, payload);
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch coin details', error: err.message });
    }
    return;
  }

  const portfolioMatch = url.pathname.match(/^\/api\/portfolio\/([A-Za-z0-9_-]+)$/);
  if (portfolioMatch && req.method === 'PUT') {
    const entryId = portfolioMatch[1];
    try {
      const body = await readBodyJson(req);
      const updates = {};
      if (body.coinId !== undefined) updates.coinId = Number(body.coinId) || 0;
      if (body.name !== undefined) updates.name = String(body.name).trim();
      if (body.symbol !== undefined) updates.symbol = String(body.symbol).trim();
      if (body.amount !== undefined) updates.amount = Number(body.amount) || 0;
      if (body.buyPrice !== undefined) updates.buyPrice = Number(body.buyPrice) || 0;

      const updated = await updatePortfolioEntry(entryId, updates);
      if (!updated) {
        sendJson(res, 404, { message: 'Portfolio entry not found' });
        return;
      }

      sendJson(res, 200, updated);
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to update portfolio entry', error: err.message });
    }
    return;
  }

  if (portfolioMatch && req.method === 'DELETE') {
    const entryId = portfolioMatch[1];
    try {
      const deleted = await deletePortfolioEntry(entryId);
      if (!deleted) {
        sendJson(res, 404, { message: 'Portfolio entry not found' });
        return;
      }
      sendJson(res, 204, {});
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to delete portfolio entry', error: err.message });
    }
    return;
  }

  if (url.pathname === '/api/users/profile' && req.method === 'POST') {
    try {
      const body = await readBodyJson(req);
      const profile = await createUserProfile(body);
      sendJson(res, 201, profile);
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to create user profile', error: err.message });
    }
    return;
  }

  const userProfileMatch = url.pathname.match(/^\/api\/users\/profile\/([A-Za-z0-9_-]+)$/);
  if (userProfileMatch && req.method === 'GET') {
    const uid = userProfileMatch[1];
    try {
      const profile = await getUserProfile(uid);
      if (!profile) {
        sendJson(res, 404, { message: 'User profile not found' });
        return;
      }
      sendJson(res, 200, profile);
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to fetch user profile', error: err.message });
    }
    return;
  }

  serveStatic(req, res, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`Crypto server running on http://${HOST}:${PORT}`);
});
