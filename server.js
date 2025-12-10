const http = require('http');
const https = require('https');
const fs = require('fs');
const path = require('path');

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.CMC_API_KEY || '';

const API_URL = new URL(
  'https://pro-api.coinmarketcap.com/v1/cryptocurrency/listings/latest?start=1&limit=100&sort=market_cap&cryptocurrency_type=all&tag=all'
);
const INFO_URL = 'https://pro-api.coinmarketcap.com/v2/cryptocurrency/info';
const QUOTES_URL = 'https://pro-api.coinmarketcap.com/v2/cryptocurrency/quotes/latest';
const DATA_DIR = path.join(__dirname, 'data');
const PORTFOLIO_FILE = path.join(DATA_DIR, 'portfolio.json');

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

const readPortfolio = async () => {
  try {
    const data = await fs.promises.readFile(PORTFOLIO_FILE, 'utf8');
    return JSON.parse(data);
  } catch (err) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
};

const writePortfolio = async (items) => {
  await fs.promises.mkdir(DATA_DIR, { recursive: true });
  await fs.promises.writeFile(PORTFOLIO_FILE, JSON.stringify(items, null, 2));
};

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
  const url = new URL(INFO_URL);
  url.searchParams.append('id', id);
  return cmcRequest(url);
};

const fetchCoinQuotes = (id) => {
  const url = new URL(QUOTES_URL);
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
  const publicDir = path.join(__dirname, 'public');
  const safePath = path.normalize(path.join(publicDir, pathname === '/' ? 'index.html' : pathname));

  if (!safePath.startsWith(publicDir)) {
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

  if (url.pathname === '/api/portfolio' && req.method === 'GET') {
    try {
      const items = await readPortfolio();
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
      const coinId = Number(body.coinId);
      const name = (body.name || '').trim();
      const symbol = (body.symbol || '').trim();
      const amount = Number(body.amount) || 0;
      const buyPrice = Number(body.buyPrice) || 0;

      if (!coinId || !name || !symbol) {
        sendJson(res, 400, { message: 'coinId, name, and symbol are required' });
        return;
      }

      const items = await readPortfolio();
      const entry = {
        id: `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`,
        coinId,
        name,
        symbol,
        amount,
        buyPrice,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      items.push(entry);
      await writePortfolio(items);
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
      const items = await readPortfolio();
      const idx = items.findIndex((it) => it.id === entryId);
      if (idx === -1) {
        sendJson(res, 404, { message: 'Portfolio entry not found' });
        return;
      }
      const current = items[idx];
      const updated = {
        ...current,
        coinId: body.coinId ? Number(body.coinId) : current.coinId,
        name: body.name ? String(body.name).trim() : current.name,
        symbol: body.symbol ? String(body.symbol).trim() : current.symbol,
        amount: body.amount !== undefined ? Number(body.amount) || 0 : current.amount,
        buyPrice: body.buyPrice !== undefined ? Number(body.buyPrice) || 0 : current.buyPrice,
        updatedAt: new Date().toISOString(),
      };
      items[idx] = updated;
      await writePortfolio(items);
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
      const items = await readPortfolio();
      const next = items.filter((it) => it.id !== entryId);
      if (next.length === items.length) {
        sendJson(res, 404, { message: 'Portfolio entry not found' });
        return;
      }
      await writePortfolio(next);
      sendJson(res, 204, {});
    } catch (err) {
      console.error(err);
      sendJson(res, 500, { message: 'Unable to delete portfolio entry', error: err.message });
    }
    return;
  }

  serveStatic(req, res, url.pathname);
});

server.listen(PORT, () => {
  console.log(`Crypto server running on http://localhost:${PORT}`);
});
