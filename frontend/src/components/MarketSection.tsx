import { useState, useEffect, useMemo } from 'react';
import { CryptoData } from '../types';
import CoinDetailModal from './CoinDetailModal';
import { formatLargeNumber, formatCurrency, formatCompactCurrency } from '../utils';

interface MarketSectionProps {
  cryptoData: CryptoData[];
  setCryptoData: (data: CryptoData[]) => void;
  currencyCode: string;
  onCurrencyChange: (code: string) => void;
  fxRates: Record<string, number>;
}

export default function MarketSection({ cryptoData, setCryptoData, currencyCode, onCurrencyChange, fxRates }: MarketSectionProps) {
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [sortKey, setSortKey] = useState<'rank' | 'price' | 'change24h' | 'marketCap' | 'volume24h'>('rank');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [selectedCoinId, setSelectedCoinId] = useState<number | null>(null);

  useEffect(() => {
    loadMarketData();
  }, []);

  const loadMarketData = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/cryptos');
      const result = await response.json();
      const dataWithRank: CryptoData[] = (result.data || []).map((coin: CryptoData, index: number) => ({
        ...coin,
        rank: (index ?? 0) + 1
      }));
      setCryptoData(dataWithRank);
    } catch (error) {
      console.error('Error loading market data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filteredCrypto = cryptoData.filter(coin => {
    const name = coin.name?.toLowerCase() || '';
    const symbol = coin.symbol?.toLowerCase() || '';
    return name.includes(searchQuery.toLowerCase()) || symbol.includes(searchQuery.toLowerCase());
  });

  const sortedCrypto = useMemo(() => {
    const compareNumbers = (a: number | null | undefined, b: number | null | undefined) => {
      const av = a ?? -Infinity;
      const bv = b ?? -Infinity;
      if (av === bv) return 0;
      return sortDir === 'desc' ? (av < bv ? 1 : -1) : (av > bv ? 1 : -1);
    };

    return [...filteredCrypto].sort((a, b) => {
      if (sortKey === 'rank') {
        const rankA = a.rank ?? Number.MAX_SAFE_INTEGER;
        const rankB = b.rank ?? Number.MAX_SAFE_INTEGER;
        return sortDir === 'desc' ? rankB - rankA : rankA - rankB;
      }
      if (sortKey === 'price') return compareNumbers(a.price, b.price);
      if (sortKey === 'change24h') return compareNumbers(a.change24h, b.change24h);
      if (sortKey === 'marketCap') return compareNumbers(a.marketCap, b.marketCap);
      if (sortKey === 'volume24h') return compareNumbers(a.volume24h, b.volume24h);
      return 0;
    });
  }, [filteredCrypto, sortDir, sortKey]);

  const totalMarketCap = cryptoData.reduce((sum, coin) => sum + (coin.marketCap || 0), 0);
  const totalVolume = cryptoData.reduce((sum, coin) => sum + (coin.volume24h || 0), 0);
  const currencyOptions = useMemo(
    () => Object.keys(fxRates || {}).sort((a, b) => a.localeCompare(b)),
    [fxRates]
  );

  return (
    <section className="tab-content active" id="market">
      <div className="section-header">
        <h1>
          <i className="fas fa-chart-line"></i>
          Cryptocurrency Market
        </h1>
        <div className="market-stats">
          <div className="market-stat">
            <span className="market-stat-label">Total Market Cap</span>
            <span className="market-stat-value">
              {formatCompactCurrency(totalMarketCap, currencyCode, fxRates)}
            </span>
          </div>
          <div className="market-stat">
            <span className="market-stat-label">24h Volume</span>
            <span className="market-stat-value">
              {formatCompactCurrency(totalVolume, currencyCode, fxRates)}
            </span>
          </div>
          <div className="market-stat">
            <span className="market-stat-label">Cryptocurrencies</span>
            <span className="market-stat-value">{cryptoData.length}</span>
          </div>
        </div>
      </div>

      <div className="search-filter">
        <div className="search-box">
          <i className="fas fa-search"></i>
          <input 
            type="text" 
            placeholder="Search cryptocurrencies..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        <div className="sort-group">
          <i className="fas fa-sort-amount-down"></i>
          <select value={sortKey} onChange={(e) => setSortKey(e.target.value as typeof sortKey)}>
            <option value="rank">Sort by Rank</option>
            <option value="price">Price</option>
            <option value="change24h">24h Change</option>
            <option value="marketCap">Market Cap</option>
            <option value="volume24h">24h Volume</option>
          </select>
          <button
            className="sort-dir-btn"
            title="Toggle sort direction"
            onClick={() => setSortDir(prev => prev === 'desc' ? 'asc' : 'desc')}
          >
            <i className={`fas fa-arrow-${sortDir === 'desc' ? 'down' : 'up'}-wide-short`}></i>
          </button>
        </div>
        <div className="currency-picker">
          <i className="fas fa-globe"></i>
          <select 
            value={currencyCode}
            onChange={(e) => onCurrencyChange(e.target.value)}
          >
            {currencyOptions.map(code => (
              <option key={code} value={code}>{code}</option>
            ))}
          </select>
        </div>
        <button className="refresh-btn" onClick={loadMarketData}>
          <i className="fas fa-sync-alt"></i>
          Refresh
        </button>
      </div>

      <div className="crypto-table-container">
        {loading ? (
          <div className="loading">
            <i className="fas fa-spinner fa-spin"></i>
            <p>Loading market data...</p>
          </div>
        ) : sortedCrypto.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-inbox"></i>
            <p>No cryptocurrencies found</p>
          </div>
        ) : (
          <table className="crypto-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Name</th>
                <th>Price</th>
                <th>24h %</th>
                <th>Market Cap</th>
                <th>Volume (24h)</th>
                <th>Supply</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {sortedCrypto.map((coin, index) => (
                <tr 
                  key={coin.id}
                  className="crypto-row"
                  onClick={() => setSelectedCoinId(coin.id)}
                >
                  <td className="rank-col">#{coin.rank || index + 1}</td>
                  <td className="name-col">
                    <div className="coin-info">
                      <span className="coin-name">{coin.name}</span>
                      <span className="coin-symbol">{coin.symbol}</span>
                    </div>
                  </td>
                  <td className="price-col">
                    {formatCurrency(coin.price, currencyCode, fxRates)}
                  </td>
                  <td className="change-col">
                    <span className={`change-badge ${(coin.change24h || 0) >= 0 ? 'positive' : 'negative'}`}>
                      <i className={`fas fa-${(coin.change24h || 0) >= 0 ? 'caret-up' : 'caret-down'}`}></i>
                      {Math.abs(coin.change24h || 0).toFixed(2)}%
                    </span>
                  </td>
                  <td className="market-cap-col">
                    {formatCompactCurrency(coin.marketCap || 0, currencyCode, fxRates)}
                  </td>
                  <td className="volume-col">
                    {formatCompactCurrency(coin.volume24h || 0, currencyCode, fxRates)}
                  </td>
                  <td className="supply-col">
                    {formatLargeNumber(coin.supply || 0)}
                  </td>
                  <td className="action-col">
                    <button className="trade-btn" onClick={(e) => {
                      e.stopPropagation();
                      setSelectedCoinId(coin.id);
                    }}>
                      Trade
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {selectedCoinId && (
        <CoinDetailModal 
          coinId={selectedCoinId}
          onClose={() => setSelectedCoinId(null)}
        />
      )}
    </section>
  );
}
