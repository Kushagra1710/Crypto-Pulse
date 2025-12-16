interface HeaderProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  userName?: string;
  userAvatar?: string;
  onProfileClick?: () => void;
}

export default function Header({ theme, onToggleTheme, userName, userAvatar, onProfileClick }: HeaderProps) {
  return (
    <header className="header">
      <div className="container">
        <div className="header-content">
          <div className="logo">
            <img src="/logo.svg" alt="CoinEquityX" className="logo-image" />
            <span>CoinEquity<span className="pro">X</span></span>
          </div>
          <div className="header-actions">
            {userName && onProfileClick && (
              <button className="user-chip" title={userName} onClick={onProfileClick}>
                <span className="user-avatar-small">{userAvatar || '👤'}</span>
                <span>{userName}</span>
              </button>
            )}
            <button 
              className="theme-toggle" 
              id="themeToggle" 
              title="Toggle Theme"
              onClick={onToggleTheme}
            >
              <i className={`fas fa-${theme === 'light' ? 'moon' : 'sun'}`}></i>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
