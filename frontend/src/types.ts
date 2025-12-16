export interface CryptoData {
  id: number;
  name: string;
  symbol: string;
  slug: string;
  rank?: number | null;
  price: number | null;
  change24h: number | null;
  marketCap: number | null;
  volume24h: number | null;
  supply: number | null;
  lastUpdated: string | null;
}

export interface CoinDetail extends CryptoData {
  logo?: string;
  category?: string;
  description?: string;
  urls?: {
    website?: string[];
    twitter?: string[];
  };
  tags?: string[];
  dateAdded?: string;
  maxSupply?: number | null;
  change1h?: number | null;
  change7d?: number | null;
  change30d?: number | null;
  change90d?: number | null;
  sparkline?: Array<{ label: string; price: number }>;
}

export interface NewsArticle {
  id: string;
  title: string;
  description: string;
  url: string;
  source: string;
  publishedAt: string;
  imageUrl?: string;
}

export interface PortfolioEntry {
  id: string;
  type?: 'crypto' | 'stock';
  coinId?: number;
  name: string;
  symbol: string;
  amount: number;
  buyPrice: number;
  createdAt: string;
  updatedAt: string;
  currentPrice?: number;
  currentValue?: number;
  investedValue?: number;
  profitLoss?: number;
  profitLossPercent?: number;
}

export interface StockData {
  id: string;
  name: string;
  symbol: string;
  rank?: number | null;
  price: number | null;
  change24h: number | null;
  marketCap: number | null;
  volume24h: number | null;
  supply: number | null;
  lastUpdated: string | null;
  peRatio?: number | null;
  week52High?: number | null;
  week52Low?: number | null;
  beta?: number | null;
}

export interface StockDetail extends StockData {}

export type TabType = 'market' | 'news' | 'portfolio' | 'profile';

export interface StockPortfolioEntry {
  id: string;
  symbol: string;
  name: string;
  amount: number;
  buyPrice: number;
  createdAt: string;
  updatedAt: string;
  currentPrice?: number;
  currentValue?: number;
  investedValue?: number;
  profitLoss?: number;
  profitLossPercent?: number;
}
