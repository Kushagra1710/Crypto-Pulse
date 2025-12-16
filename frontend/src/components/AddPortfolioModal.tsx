import { useState, FormEvent } from 'react';
import { CryptoData } from '../types';

interface AddPortfolioModalProps {
  cryptoData: CryptoData[];
  onClose: () => void;
  onSuccess: () => void;
  uid?: string;
}

export default function AddPortfolioModal({ cryptoData, onClose, onSuccess, uid }: AddPortfolioModalProps) {
  const [selectedCoin, setSelectedCoin] = useState('');
  const [amount, setAmount] = useState('');
  const [buyPrice, setBuyPrice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    
    if (!selectedCoin) {
      alert('Please select a cryptocurrency');
      return;
    }

    if (!uid) {
      alert('User not authenticated');
      return;
    }

    setSubmitting(true);
    
    try {
      const coinData = JSON.parse(selectedCoin);
      const response = await fetch('/api/portfolio', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          uid,
          type: 'crypto',
          coinId: coinData.id,
          name: coinData.name,
          symbol: coinData.symbol,
          amount: parseFloat(amount),
          buyPrice: parseFloat(buyPrice)
        })
      });

      if (response.ok) {
        onSuccess();
      } else {
        alert('Failed to add to portfolio');
      }
    } catch (error) {
      console.error('Error adding to portfolio:', error);
      alert('Failed to add to portfolio');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal active" onClick={onClose}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <i className="fas fa-plus-circle"></i>
            Add to Portfolio
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div className="modal-body">
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label htmlFor="coinSelect">
                <i className="fas fa-coins"></i>
                Select Cryptocurrency
              </label>
              <select 
                id="coinSelect" 
                value={selectedCoin}
                onChange={(e) => setSelectedCoin(e.target.value)}
                required
              >
                <option value="">Choose a coin...</option>
                {cryptoData.map(coin => (
                  <option 
                    key={coin.id} 
                    value={JSON.stringify({ id: coin.id, name: coin.name, symbol: coin.symbol })}
                  >
                    {coin.name} ({coin.symbol})
                  </option>
                ))}
              </select>
            </div>
            <div className="form-group">
              <label htmlFor="amountInput">
                <i className="fas fa-hashtag"></i>
                Amount
              </label>
              <input 
                type="number" 
                id="amountInput" 
                step="0.00000001" 
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="form-group">
              <label htmlFor="buyPriceInput">
                <i className="fas fa-dollar-sign"></i>
                Buy Price (USD)
              </label>
              <input 
                type="number" 
                id="buyPriceInput" 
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
                {submitting ? 'Adding...' : 'Add to Portfolio'}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}
