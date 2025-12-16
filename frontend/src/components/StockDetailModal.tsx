import { useEffect, useState } from 'react';
import { StockDetail } from '../types';
import { formatCurrency, formatLargeNumber, formatNumber } from '../utils';

interface StockDetailModalProps {
  symbol: string;
  onClose: () => void;
  currencyCode: string;
  fxRates: Record<string, number>;
}

export default function StockDetailModal({
  symbol,
  onClose,
  currencyCode,
  fxRates,
}: StockDetailModalProps) {
  const [stock, setStock] = useState<StockDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadStockDetail();
  }, [symbol]);

  const loadStockDetail = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/stocks/${encodeURIComponent(symbol)}`);
      const data = await response.json();
      setStock(data);
    } catch (error) {
      console.error('Error loading stock details:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="modal active" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <i className="fas fa-briefcase"></i>
            {stock ? `${stock.name} (${stock.symbol})` : 'Loading...'}
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div className="loading">
              <i className="fas fa-spinner fa-spin"></i>
              <p>Loading stock details...</p>
            </div>
          ) : stock ? (
            <div style={{ display: 'grid', gap: '1.25rem' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div className="stat-item">
                  <span className="stat-label">Current Price</span>
                  <span className="stat-value" style={{ fontSize: '1.4rem', color: 'var(--color-primary)' }}>
                    {formatCurrency(stock.price, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">24h Change</span>
                  <span className={`stat-value ${(stock.change24h || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                    {(stock.change24h || 0) >= 0 ? '+' : ''}
                    {formatNumber(stock.change24h || 0, 2)}%
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Market Cap</span>
                  <span className="stat-value">
                    {formatCurrency(stock.marketCap ?? null, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Avg Volume</span>
                  <span className="stat-value">{formatLargeNumber(stock.volume24h || 0)}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Shares Outstanding</span>
                  <span className="stat-value">{formatLargeNumber(stock.supply || 0)}</span>
                </div>
              </div>

              <div style={{ borderTop: '2px solid var(--border-color)', paddingTop: '1rem', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1rem' }}>
                <div className="stat-item">
                  <span className="stat-label">P/E Ratio</span>
                  <span className="stat-value">
                    {stock.peRatio !== null && stock.peRatio !== undefined
                      ? formatNumber(stock.peRatio, 2)
                      : '—'}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">52 Week High</span>
                  <span className="stat-value">
                    {formatCurrency(stock.week52High ?? null, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">52 Week Low</span>
                  <span className="stat-value">
                    {formatCurrency(stock.week52Low ?? null, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Beta</span>
                  <span className="stat-value">{stock.beta ? formatNumber(stock.beta, 2) : '—'}</span>
                </div>
              </div>

              {stock.lastUpdated && (
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                  Last updated {new Date(stock.lastUpdated).toLocaleString()}
                </p>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <i className="fas fa-inbox"></i>
              <p>Stock details unavailable</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
