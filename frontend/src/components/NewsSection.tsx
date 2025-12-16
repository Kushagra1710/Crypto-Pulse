import { useState, useEffect } from 'react';
import { NewsArticle } from '../types';
import { formatDate } from '../utils';

interface NewsSectionProps {
  newsData: NewsArticle[];
  setNewsData: (data: NewsArticle[]) => void;
  endpoint?: string;
  title?: string;
}

export default function NewsSection({ newsData, setNewsData, endpoint = '/api/news', title = 'Latest Crypto News' }: NewsSectionProps) {
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadNewsData();
  }, [endpoint]);

  const loadNewsData = async () => {
    setLoading(true);
    try {
      const response = await fetch(endpoint);
      const result = await response.json();
      setNewsData(result.data || []);
    } catch (error) {
      console.error('Error loading news:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="tab-content active" id="news">
      <div className="section-header">
        <h1>
          <i className="fas fa-newspaper"></i>
          {title}
        </h1>
      </div>

      <div className="news-grid">
        {loading ? (
          <div className="loading">
            <i className="fas fa-spinner fa-spin"></i>
            <p>Loading news...</p>
          </div>
        ) : newsData.length === 0 ? (
          <div className="empty-state">
            <i className="fas fa-inbox"></i>
            <p>No news available</p>
          </div>
        ) : (
          newsData.map(article => (
            <div key={article.id} className="news-card">
              {article.imageUrl && (
                <img 
                  src={article.imageUrl} 
                  alt={article.title} 
                  className="news-image"
                  onError={(e) => { e.currentTarget.style.display = 'none' }}
                />
              )}
              <div className="news-content">
                <h3 className="news-title">{article.title}</h3>
                <p className="news-description">{article.description || 'No description available'}</p>
                <div className="news-footer">
                  <span className="news-source">
                    <i className="fas fa-building"></i>
                    {article.source}
                  </span>
                  <span className="news-date">{formatDate(article.publishedAt)}</span>
                </div>
                <a href={article.url} target="_blank" rel="noopener noreferrer" className="news-link">
                  Read More
                  <i className="fas fa-arrow-right"></i>
                </a>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
