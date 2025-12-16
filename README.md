# CryptoTracker Pro - React + TypeScript

## Tech Stack

### Frontend
- **React 18** - UI library
- **TypeScript** - Type safety
- **Vite** - Build tool and dev server
- **Chart.js** - Price charts
- **Font Awesome** - Icons

### Backend
- **Node.js** - Server runtime
- **MongoDB** - Database
- **CoinMarketCap API** - Crypto data
- **News API** - Crypto news

## Development

### Install Dependencies

```bash
# Install root dependencies
npm install

# Install frontend dependencies
cd frontend && npm install
```

### Run Development Mode

```bash
# Run both backend and frontend in dev mode
npm run dev

# Or run separately:
# Backend on http://localhost:3000
npm run server

# Frontend on http://localhost:3001 (with proxy to backend)
npm run client
```

### Build for Production

```bash
# Build React app
npm run build

# Start production server (serves built React app)
npm start
```

## Project Structure

```
/backend
  /data
  server.js              # Express-like server with API routes

/frontend
  /src
    /components          # React components
      Header.tsx
      NavigationTabs.tsx
      MarketSection.tsx
      NewsSection.tsx
      PortfolioSection.tsx
      CoinDetailModal.tsx
      AddPortfolioModal.tsx
    App.tsx             # Main app component
    main.tsx            # Entry point
    types.ts            # TypeScript interfaces
    utils.ts            # Utility functions
    styles.css          # Global styles (Instagram gradient theme)
  index.html
  vite.config.ts
  tsconfig.json
```

## Features

- ✅ **Market View** - Browse top 100 cryptocurrencies with search
- ✅ **Live Prices** - Real-time price updates from CoinMarketCap
- ✅ **Price Charts** - Stock-style charts with Chart.js (green for gains, red for losses)
- ✅ **Coin Details** - Detailed information modal with price history
- ✅ **News Feed** - Latest crypto news articles
- ✅ **Portfolio Tracker** - Track your crypto investments with P&L
- ✅ **Light/Dark Theme** - Toggle between themes
- ✅ **Instagram Gradient** - Beautiful purple-pink-orange gradient UI
- ✅ **Responsive Design** - Works on all devices

## API Endpoints

- `GET /api/cryptos` - Get top 100 cryptocurrencies
- `GET /api/crypto/:id` - Get detailed coin information
- `GET /api/news` - Get latest crypto news
- `GET /api/portfolio` - Get portfolio entries
- `POST /api/portfolio` - Add portfolio entry
- `PUT /api/portfolio/:id` - Update portfolio entry
- `DELETE /api/portfolio/:id` - Delete portfolio entry

## Environment Variables

Create a `.env` file in the root directory:

```env
CMC_API_KEY=your_coinmarketcap_api_key
NEWS_API_TOKEN=your_news_api_token
MONGODB_URI=your_mongodb_connection_string
PORT=3000
HOST=127.0.0.1
```

## Notes

- Frontend dev server runs on port 3001 with proxy to backend on port 3000
- All API calls are proxied through Vite dev server in development
- Production build is served directly by backend server
- UI design preserved exactly from original vanilla JS version
