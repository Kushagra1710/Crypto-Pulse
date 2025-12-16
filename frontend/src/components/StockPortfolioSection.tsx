import { useEffect, useMemo, useState } from 'react';
import { StockData, StockPortfolioEntry } from '../types';
import { formatCurrency, formatNumber } from '../utils';
import StockPortfolioModal from './StockPortfolioModal';

interface StockPortfolioSectionProps {
  stockData: StockData[];
  stockPortfolio: StockPortfolioEntry[];
  setStockPortfolio: (data: StockPortfolioEntry[]) => void;
  currencyCode: string;
  fxRates: Record<string, number>;
  uid?: string;
}

const STORAGE_KEY = 'stockPortfolio';

export default function StockPortfolioSection({
  stockData,
  stockPortfolio,
  setStockPortfolio,
  currencyCode,
  fxRates,
  uid,
}: StockPortfolioSectionProps) {
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  useEffect(() => {
    if (uid) {
      loadPortfolioData();
    } else {
      setStockPortfolio([]);
      setLoading(false);
    }
  }, [uid]);

  const loadPortfolioData = async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/portfolio?uid=${uid}`);
      const result = await response.json();
      const allItems = result.data || [];
      setStockPortfolio(allItems.filter((item: any) => item.type === 'stock'));
    } catch (error) {
      console.error('Error loading stock portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const enriched = useMemo(() => {
    return stockPortfolio.map((item) => {
      const stock = stockData.find((s) => s.symbol === item.symbol);
      const currentPrice = stock?.price || 0;
      const currentValue = item.amount * currentPrice;
      const investedValue = item.amount * item.buyPrice;
      const profitLoss = currentValue - investedValue;
      const profitLossPercent = investedValue > 0 ? (profitLoss / investedValue) * 100 : 0;
      return {
        ...item,
        currentPrice,
        currentValue,
        investedValue,
        profitLoss,
        profitLossPercent,
      };
    });
  }, [stockPortfolio, stockData]);

  const deleteItem = async (id: string) => {
    if (!confirm('Delete this stock from portfolio?')) return;
    
    try {
      const response = await fetch(`/api/portfolio/${id}`, { method: 'DELETE' });
      if (response.ok) {
        loadPortfolioData();
      } else {
        alert('Failed to delete item');
      }
    } catch (error) {
      console.error('Error deleting portfolio item:', error);
      alert('Failed to delete item');
    }
  };

  const totalValue = enriched.reduce((sum, item) => sum + (item.currentValue || 0), 0);
  const totalInvested = enriched.reduce((sum, item) => sum + (item.investedValue || 0), 0);
  const totalGain = totalValue - totalInvested;

  return (
    <section className="tab-content active" id="portfolio">
      <div className="section-header">
        <h1>
          <i className="fas fa-wallet"></i>
          Stock Portfolio
        </h1>
        <button className="add-btn" onClick={() => setShowModal(true)}>
          <i className="fas fa-plus"></i>
          Add Stock
        </button>
      </div>

      <div className="portfolio-summary">
        <div className="summary-card">
          <div className="summary-icon">
            <i className="fas fa-briefcase"></i>
          </div>
          <div className="summary-content">
            <div className="summary-label">Total Value</div>
            <div className="summary-value">{formatCurrency(totalValue, currencyCode, fxRates)}</div>
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-icon gain">
            <i className="fas fa-arrow-trend-up"></i>
          </div>
          <div className="summary-content">
            <div className="summary-label">Total Gain/Loss</div>
            <div className={`summary-value ${totalGain >= 0 ? 'text-success' : 'text-danger'}`}>
              {formatCurrency(Math.abs(totalGain), currencyCode, fxRates)}
            </div>
          </div>
        </div>
        <div className="summary-card">
          <div className="summary-icon assets">
            <i className="fas fa-layer-group"></i>
          </div>
          <div className="summary-content">
            <div className="summary-label">Stocks</div>
            <div className="summary-value">{stockPortfolio.length}</div>
          </div>
        </div>
      </div>

      <div className="portfolio-list">
        {loading ? (
          <div className="loading">
            <i className="fas fa-spinner fa-spin"></i>
            <p>Loading portfolio...</p>
          </div>
        ) : enriched.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-wallet"></i>
            <p>Your stock portfolio is empty</p>
            <button className="add-btn" onClick={() => setShowModal(true)} style={{ marginTop: '1rem' }}>
              <i className="fas fa-plus"></i>
              Add Your First Stock
            </button>
          </div>
        ) : (
          enriched.map((item) => (
            <div key={item.id} className="portfolio-item">
              <div className="portfolio-coin">
                <div className="portfolio-coin-name">{item.name}</div>
                <div className="portfolio-coin-symbol">{item.symbol}</div>
              </div>

              <div className="portfolio-details">
                <div className="portfolio-detail">
                  <span className="portfolio-detail-label">Shares</span>
                  <span className="portfolio-detail-value">{formatNumber(item.amount, 2)}</span>
                </div>
                <div className="portfolio-detail">
                  <span className="portfolio-detail-label">Buy Price</span>
                  <span className="portfolio-detail-value">
                    {formatCurrency(item.buyPrice, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="portfolio-detail">
                  <span className="portfolio-detail-label">Current Price</span>
                  <span className="portfolio-detail-value">
                    {formatCurrency(item.currentPrice || 0, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="portfolio-detail">
                  <span className="portfolio-detail-label">Current Value</span>
                  <span className="portfolio-detail-value">
                    {formatCurrency(item.currentValue || 0, currencyCode, fxRates)}
                  </span>
                </div>
                <div className="portfolio-detail">
                  <span className="portfolio-detail-label">P&L</span>
                  <span
                    className={`portfolio-detail-value ${(item.profitLoss || 0) >= 0 ? 'text-success' : 'text-danger'}`}
                  >
                    {(item.profitLoss || 0) >= 0 ? '+' : ''}
                    {formatCurrency(Math.abs(item.profitLoss || 0), currencyCode, fxRates)} (
                    {(item.profitLoss || 0) >= 0 ? '+' : ''}
                    {(item.profitLossPercent || 0).toFixed(2)}%)
                  </span>
                </div>
              </div>

              <div className="portfolio-actions">
                <button className="action-btn delete" onClick={() => deleteItem(item.id)} title="Delete">
                  <i className="fas fa-trash"></i>
                </button>
              </div>
            </div>
          ))
        )}
      </div>

      {showModal && (
        <StockPortfolioModal
          stockData={stockData}
          onClose={() => setShowModal(false)}
          onSave={async (entry) => {
            if (!uid) {
              alert('User not authenticated');
              return;
            }
            try {
              const response = await fetch('/api/portfolio', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                  uid,
                  type: 'stock',
                  name: entry.name,
                  symbol: entry.symbol,
                  amount: entry.amount,
                  buyPrice: entry.buyPrice,
                }),
              });
              if (response.ok) {
                loadPortfolioData();
                setShowModal(false);
              } else {
                alert('Failed to save stock');
              }
            } catch (error) {
              console.error('Error saving stock:', error);
              alert('Failed to save stock');
            }
          }}
        />
      )}
    </section>
  );
}
