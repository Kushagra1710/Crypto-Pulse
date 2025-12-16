import { useState, useEffect } from 'react';
import { PortfolioEntry, CryptoData } from '../types';
import { formatNumber, formatCurrency } from '../utils';
import AddPortfolioModal from './AddPortfolioModal';

interface PortfolioSectionProps {
  portfolioData: PortfolioEntry[];
  setPortfolioData: (data: PortfolioEntry[]) => void;
  cryptoData: CryptoData[];
  currencyCode: string;
  fxRates: Record<string, number>;
  uid?: string;
}

export default function PortfolioSection({ portfolioData, setPortfolioData, cryptoData, currencyCode, fxRates, uid }: PortfolioSectionProps) {
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [enrichedData, setEnrichedData] = useState<PortfolioEntry[]>([]);

  useEffect(() => {
    if (uid) {
      loadPortfolioData();
    } else {
      setPortfolioData([]);
      setLoading(false);
    }
  }, [uid]);

  useEffect(() => {
    enrichPortfolio();
  }, [portfolioData, cryptoData]);

  const loadPortfolioData = async () => {
    if (!uid) return;
    setLoading(true);
    try {
      const response = await fetch(`/api/portfolio?uid=${uid}`);
      const result = await response.json();
      const allItems = result.data || [];
      setPortfolioData(allItems.filter((item: any) => item.type === 'crypto' || !item.type));
    } catch (error) {
      console.error('Error loading portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const enrichPortfolio = () => {
    const enriched = portfolioData.map(item => {
      const crypto = cryptoData.find(c => c.id === item.coinId);
      if (crypto) {
        const currentPrice = crypto.price || 0;
        const currentValue = item.amount * currentPrice;
        const investedValue = item.amount * item.buyPrice;
        const profitLoss = currentValue - investedValue;
        const profitLossPercent = investedValue > 0 ? ((profitLoss / investedValue) * 100) : 0;

        return {
          ...item,
          currentPrice,
          currentValue,
          investedValue,
          profitLoss,
          profitLossPercent
        };
      }
      return item;
    });
    setEnrichedData(enriched);
  };

  const deleteItem = async (id: string) => {
    if (!confirm('Are you sure you want to delete this item?')) return;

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

  const totalValue = enrichedData.reduce((sum, item) => sum + (item.currentValue || 0), 0);
  const totalInvested = enrichedData.reduce((sum, item) => sum + (item.investedValue || 0), 0);
  const totalGain = totalValue - totalInvested;

  return (
    <section className="tab-content active" id="portfolio">
      <div className="section-header">
        <h1>
          <i className="fas fa-wallet"></i>
          My Portfolio
        </h1>
        <button className="add-btn" onClick={() => setShowAddModal(true)}>
          <i className="fas fa-plus"></i>
          Add Asset
        </button>
      </div>

      <div className="portfolio-summary">
        <div className="summary-card">
          <div className="summary-icon">
            <i className="fas fa-coins"></i>
          </div>
          <div className="summary-content">
            <div className="summary-label">Total Value</div>
            <div className="summary-value">
              {formatCurrency(totalValue, currencyCode, fxRates)}
            </div>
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
            <div className="summary-label">Assets</div>
            <div className="summary-value">{portfolioData.length}</div>
          </div>
        </div>
      </div>

      <div className="portfolio-list">
        {loading ? (
          <div className="loading">
            <i className="fas fa-spinner fa-spin"></i>
            <p>Loading portfolio...</p>
          </div>
        ) : enrichedData.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-wallet"></i>
            <p>Your portfolio is empty</p>
            <button className="add-btn" onClick={() => setShowAddModal(true)} style={{ marginTop: '1rem' }}>
              <i className="fas fa-plus"></i>
              Add Your First Asset
            </button>
          </div>
        ) : (
          enrichedData.map(item => (
            <div key={item.id} className="portfolio-item">
              <div className="portfolio-coin">
                <div className="portfolio-coin-name">{item.name}</div>
                <div className="portfolio-coin-symbol">{item.symbol}</div>
              </div>

              <div className="portfolio-details">
                <div className="portfolio-detail">
                  <span className="portfolio-detail-label">Amount</span>
                  <span className="portfolio-detail-value">{formatNumber(item.amount, 8)}</span>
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
                  <span className={`portfolio-detail-value ${(item.profitLoss || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                    {(item.profitLoss || 0) >= 0 ? '+' : ''}
                    {formatCurrency(Math.abs(item.profitLoss || 0), currencyCode, fxRates)}
                    ({(item.profitLoss || 0) >= 0 ? '+' : ''}{(item.profitLossPercent || 0).toFixed(2)}%)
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

      {showAddModal && (
        <AddPortfolioModal 
          cryptoData={cryptoData}
          onClose={() => setShowAddModal(false)}
          onSuccess={() => {
            setShowAddModal(false);
            loadPortfolioData();
          }}          uid={uid}        />
      )}
    </section>
  );
}
