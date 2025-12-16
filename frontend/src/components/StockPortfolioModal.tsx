import { useState, FormEvent } from 'react';
import { StockData, StockPortfolioEntry } from '../types';

interface StockPortfolioModalProps {
  stockData: StockData[];
  onClose: () => void;
  onSave: (entry: StockPortfolioEntry) => void;
}

export default function StockPortfolioModal({ stockData, onClose, onSave }: StockPortfolioModalProps) {
  const [selectedStock, setSelectedStock] = useState('');
  const [amount, setAmount] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedStock) {
      alert('Please select a stock');
      return;
    }
    setSubmitting(true);
    const stock = JSON.parse(selectedStock) as { symbol: string; name: string };
    const now = new Date().toISOString();
    onSave({
      id: `${stock.symbol}-${Date.now()}`,
      symbol: stock.symbol,
      name: stock.name,
      amount: Number(amount) || 0,
      buyPrice: Number(buyPrice) || 0,
      createdAt: now,
      updatedAt: now,
    });
    setSubmitting(false);
  };

  return (
    <div className="modal active" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <i className="fas fa-plus-circle"></i>
            Add Stock
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="stockSelect">
                <i className="fas fa-building-columns"></i>
                Select Stock
              </label>
              <select
                id="stockSelect"
                value={selectedStock}
                onChange={(e) => setSelectedStock(e.target.value)}
                required
              >
                <option value="">Choose a stock...</option>
                {stockData.map((stock) => (
                  <option
                    key={stock.symbol}
                    value={JSON.stringify({ symbol: stock.symbol, name: stock.name })}
                  >
                    {stock.name} ({stock.symbol})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="stockAmount">
                <i className="fas fa-hashtag"></i>
                Shares
              </label>
              <input
                type="number"
                id="stockAmount"
                step="0.01"
                placeholder="0"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="stockBuyPrice">
                <i className="fas fa-dollar-sign"></i>
                Buy Price (USD)
              </label>
              <input
                type="number"
                id="stockBuyPrice"
                step="0.01"
                placeholder="0.00"
                value={buyPrice}
                onChange={(e) => setBuyPrice(e.target.value)}
                required
              />
            </div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button type="submit" className="btn-primary" disabled={submitting}>
                <i className="fas fa-check"></i>
                {submitting ? 'Adding...' : 'Add Stock'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
