import { TabType } from '../types';

interface NavigationTabsProps {
  currentTab: TabType;
  onTabChange: (tab: TabType) => void;
}

export default function NavigationTabs({ currentTab, onTabChange }: NavigationTabsProps) {
  return (
    <nav className="nav-tabs">
      <div className="container">
        <button 
          className={`tab-btn ${currentTab === 'market' ? 'active' : ''}`}
          onClick={() => onTabChange('market')}
        >
          <i className="fas fa-chart-line"></i>
          <span>Market</span>
        </button>
        <button 
          className={`tab-btn ${currentTab === 'news' ? 'active' : ''}`}
          onClick={() => onTabChange('news')}
        >
          <i className="fas fa-newspaper"></i>
          <span>News</span>
        </button>
        <button 
          className={`tab-btn ${currentTab === 'portfolio' ? 'active' : ''}`}
          onClick={() => onTabChange('portfolio')}
        >
          <i className="fas fa-wallet"></i>
          <span>Portfolio</span>
        </button>
      </div>
    </nav>
  );
}
