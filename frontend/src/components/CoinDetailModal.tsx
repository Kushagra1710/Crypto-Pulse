import { useState, useEffect, useRef } from 'react';
import { CoinDetail } from '../types';
import { formatNumber, formatLargeNumber } from '../utils';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

interface CoinDetailModalProps {
  coinId: number;
  onClose: () => void;
}

export default function CoinDetailModal({ coinId, onClose }: CoinDetailModalProps) {
  const [coin, setCoin] = useState<CoinDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const chartRef = useRef<HTMLCanvasElement>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    loadCoinDetail();
    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }
    };
  }, [coinId]);

  useEffect(() => {
    if (coin && chartRef.current) {
      renderChart();
    }
  }, [coin]);

  const loadCoinDetail = async () => {
    setLoading(true);
    try {
      const response = await fetch(`/api/crypto/${coinId}`);
      const data = await response.json();
      setCoin(data);
    } catch (error) {
      console.error('Error loading coin details:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderChart = () => {
    if (!coin || !chartRef.current) return;
    if (chartInstanceRef.current) {
      chartInstanceRef.current.destroy();
    }

    const sparkline = coin.sparkline || [];
    const labels = sparkline.map(point => point.label);
    const prices = sparkline.map(point => point.price);

    const firstPrice = prices[0] || coin.price || 0;
    const lastPrice = prices[prices.length - 1] || coin.price || 0;
    const isPositive = lastPrice >= firstPrice;

    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';

    const ctx = chartRef.current.getContext('2d')!;
    const gradient = ctx.createLinearGradient(0, 0, 0, 300);
    
    if (isPositive) {
      gradient.addColorStop(0, 'rgba(16, 185, 129, 0.4)');
      gradient.addColorStop(1, 'rgba(16, 185, 129, 0.01)');
    } else {
      gradient.addColorStop(0, 'rgba(253, 29, 29, 0.3)');
      gradient.addColorStop(1, 'rgba(253, 29, 29, 0.01)');
    }

    chartInstanceRef.current = new Chart(ctx, {
      type: 'line',
      data: {
        labels: labels,
        datasets: [{
          label: 'Price',
          data: prices,
          borderColor: isPositive ? '#10b981' : '#FD1D1D',
          backgroundColor: gradient,
          borderWidth: 3,
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: isPositive ? '#10b981' : '#FD1D1D',
          pointBorderColor: '#fff',
          pointBorderWidth: 2,
          pointHoverRadius: 6,
          pointHoverBackgroundColor: isPositive ? '#10b981' : '#FD1D1D',
          pointHoverBorderColor: '#fff',
          pointHoverBorderWidth: 3
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: {
          intersect: false,
          mode: 'index'
        },
        plugins: {
          legend: {
            display: false
          },
          tooltip: {
            enabled: true,
            backgroundColor: isDark ? '#1e293b' : '#ffffff',
            titleColor: isDark ? '#f1f5f9' : '#1a1a2e',
            bodyColor: isDark ? '#cbd5e1' : '#6b7280',
            borderColor: isDark ? '#334155' : '#e5e7eb',
            borderWidth: 1,
            padding: 12,
            displayColors: false,
            callbacks: {
              label: function(context) {
                return '$' + formatNumber(context.parsed.y, 12);
              }
            }
          }
        },
        scales: {
          x: {
            grid: {
              display: true,
              color: gridColor
            },
            ticks: {
              color: textColor,
              font: {
                size: 11
              }
            }
          },
          y: {
            grid: {
              display: true,
              color: gridColor
            },
            ticks: {
              color: textColor,
              font: {
                size: 11
              },
              callback: function(value) {
                return '$' + formatLargeNumber(Number(value));
              }
            }
          }
        }
      }
    });
  };

  return (
    <div className="modal active" onClick={onClose}>
      <div className="modal-content modal-large" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>
            <i className="fas fa-info-circle"></i>
            {coin ? `${coin.name} (${coin.symbol})` : 'Loading...'}
          </h2>
          <button className="close-btn" onClick={onClose}>
            <i className="fas fa-times"></i>
          </button>
        </div>
        <div className="modal-body">
          {loading ? (
            <div className="loading">
              <i className="fas fa-spinner fa-spin"></i>
              <p>Loading details...</p>
            </div>
          ) : coin ? (
            <div style={{ display: 'grid', gap: '1.5rem' }}>
              {/* Price Chart */}
              <div style={{ background: 'var(--bg-card)', borderRadius: 'var(--border-radius-lg)', padding: '1.5rem', border: '2px solid var(--border-color)' }}>
                <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <i className="fas fa-chart-line"></i> Price History
                </h3>
                <div style={{ position: 'relative', height: '300px' }}>
                  <canvas ref={chartRef}></canvas>
                </div>
              </div>

              {/* Stats Grid */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
                <div className="stat-item">
                  <span className="stat-label">Current Price</span>
                  <span className="stat-value" style={{ fontSize: '1.5rem', color: 'var(--color-primary)' }}>
                    ${formatNumber(coin.price || 0, 12)}
                  </span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Market Cap</span>
                  <span className="stat-value">${formatLargeNumber(coin.marketCap || 0)}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Volume 24h</span>
                  <span className="stat-value">${formatLargeNumber(coin.volume24h || 0)}</span>
                </div>
                <div className="stat-item">
                  <span className="stat-label">Supply</span>
                  <span className="stat-value">{formatLargeNumber(coin.supply || 0)}</span>
                </div>
              </div>

              {/* Price Changes */}
              <div style={{ borderTop: '2px solid var(--border-color)', paddingTop: '1rem' }}>
                <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>
                  <i className="fas fa-chart-area"></i> Price Changes
                </h3>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '1rem' }}>
                  {[
                    { label: '1 Hour', value: coin.change1h },
                    { label: '24 Hours', value: coin.change24h },
                    { label: '7 Days', value: coin.change7d },
                    { label: '30 Days', value: coin.change30d },
                    { label: '90 Days', value: coin.change90d }
                  ].map(item => (
                    <div key={item.label} className="stat-item">
                      <span className="stat-label">{item.label}</span>
                      <span className={`stat-value ${(item.value || 0) >= 0 ? 'text-success' : 'text-danger'}`}>
                        {(item.value || 0) >= 0 ? '+' : ''}{item.value?.toFixed(2)}%
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Description */}
              {coin.description && (
                <div style={{ borderTop: '2px solid var(--border-color)', paddingTop: '1rem' }}>
                  <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>
                    <i className="fas fa-file-alt"></i> Description
                  </h3>
                  <p style={{ color: 'var(--text-secondary)', lineHeight: 1.6 }}>{coin.description}</p>
                </div>
              )}

              {/* Links */}
              {coin.urls && (
                <div style={{ borderTop: '2px solid var(--border-color)', paddingTop: '1rem' }}>
                  <h3 style={{ marginBottom: '1rem', color: 'var(--text-primary)' }}>
                    <i className="fas fa-link"></i> Links
                  </h3>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {coin.urls.website?.map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="news-link" style={{ margin: 0 }}>
                        <i className="fas fa-globe"></i> Website
                      </a>
                    ))}
                    {coin.urls.twitter?.map((url, idx) => (
                      <a key={idx} href={url} target="_blank" rel="noopener noreferrer" className="news-link" style={{ margin: 0, background: 'var(--gradient-info)' }}>
                        <i className="fab fa-twitter"></i> Twitter
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-state">
              <i className="fas fa-exclamation-triangle"></i>
              <p>Failed to load details</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
