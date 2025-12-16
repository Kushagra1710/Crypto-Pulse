import { useState, useEffect } from 'react';
import Header from './components/Header';
import NavigationTabs from './components/NavigationTabs';
import MarketSection from './components/MarketSection';
import NewsSection from './components/NewsSection';
import PortfolioSection from './components/PortfolioSection';
import UserProfile from './components/UserProfile';
import AuthPage from './components/AuthPage';
import StockMarketSection from './components/StockMarketSection';
import StockPortfolioSection from './components/StockPortfolioSection';
import { TabType, CryptoData, NewsArticle, PortfolioEntry, StockData, StockPortfolioEntry } from './types';
import { auth, isFirebaseConfigured } from './firebase';
import { onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getUserProfileFromDB, saveUserProfileToDB } from './db';

function App() {
  const [currentTab, setCurrentTab] = useState<TabType>('market');
  const [mode, setMode] = useState<'crypto' | 'stocks'>(() => {
    return (localStorage.getItem('marketMode') as 'crypto' | 'stocks') || 'crypto';
  });
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    return (localStorage.getItem('theme') as 'light' | 'dark') || 'light';
  });
  const [cryptoData, setCryptoData] = useState<CryptoData[]>([]);
  const [stockData, setStockData] = useState<StockData[]>([]);
  const [newsData, setNewsData] = useState<NewsArticle[]>([]);
  const [stockNewsData, setStockNewsData] = useState<NewsArticle[]>([]);
  const [portfolioData, setPortfolioData] = useState<PortfolioEntry[]>([]);
  const [stockPortfolioData, setStockPortfolioData] = useState<StockPortfolioEntry[]>([]);
  const [fxRates, setFxRates] = useState<Record<string, number>>({ USD: 1 });
  const [currencyCode, setCurrencyCode] = useState<string>(() => {
    return localStorage.getItem('currencyCode') || 'USD';
  });
  const [user, setUser] = useState<User | null>(null);
  const [userNickname, setUserNickname] = useState<string>('');
  const [userAvatar, setUserAvatar] = useState<string>('');
  const [authReady, setAuthReady] = useState(false);
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  useEffect(() => {
    localStorage.setItem('marketMode', mode);
  }, [mode]);

  useEffect(() => {
    localStorage.setItem('currencyCode', currencyCode);
  }, [currencyCode]);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth) {
      setConfigError(
        'Firebase environment variables are missing. Populate VITE_FIREBASE_* in frontend/.env (see frontend/.env.example).'
      );
      setAuthReady(true);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        // Fetch user profile
        try {
          // Try IndexedDB first
          let cachedProfile = await getUserProfileFromDB(firebaseUser.uid);
          if (cachedProfile) {
            setUserNickname(cachedProfile.nickname || cachedProfile.name || firebaseUser.email || '');
            setUserAvatar(cachedProfile.profilePhoto || '👤');
          }

          let response = await fetch(`/api/users/profile/${firebaseUser.uid}`);
          
          // Retry if profile not found (handling race condition during signup)
          if (!response.ok && !cachedProfile) {
            await new Promise(resolve => setTimeout(resolve, 1000));
            response = await fetch(`/api/users/profile/${firebaseUser.uid}`);
            
            // If still not found via API, check DB again as AuthPage saves to both
            if (!response.ok) {
              cachedProfile = await getUserProfileFromDB(firebaseUser.uid);
            }
          }

          if (response.ok) {
            const data = await response.json();
            setUserNickname(data.nickname || data.name || firebaseUser.email || '');
            setUserAvatar(data.profilePhoto || '👤');
            await saveUserProfileToDB(data);
          } else {
            if (cachedProfile) {
              setUserNickname(cachedProfile.nickname || cachedProfile.name || firebaseUser.email || '');
              setUserAvatar(cachedProfile.profilePhoto || '👤');
            } else {
              setUserNickname(firebaseUser.email || '');
              setUserAvatar('👤');
            }
          }
        } catch (error) {
          console.error('Error fetching user profile:', error);
          // Try IndexedDB as fallback if fetch failed and we haven't checked it yet (though we checked it above)
          // If we already checked and found nothing, then fallback to email
          const cachedProfile = await getUserProfileFromDB(firebaseUser.uid);
          if (cachedProfile) {
             setUserNickname(cachedProfile.nickname || cachedProfile.name || firebaseUser.email || '');
             setUserAvatar(cachedProfile.profilePhoto || '👤');
          } else {
             setUserNickname(firebaseUser.email || '');
             setUserAvatar('👤');
          }
        }
      } else {
        setUserNickname('');
        setUserAvatar('');
      }
      
      setAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    loadRates();
  }, []);

  const loadRates = async () => {
    try {
      const response = await fetch('/api/rates');
      if (!response.ok) throw new Error('Failed to load rates');
      const result = await response.json();
      setFxRates(result.data || { USD: 1 });
    } catch (error) {
      console.error('Error loading currency rates:', error);
      setFxRates({ USD: 1 });
    }
  };

  const toggleTheme = () => {
    setTheme(prev => prev === 'light' ? 'dark' : 'light');
  };

  const handleSignOut = async () => {
    try {
      if (auth) await signOut(auth);
    } catch (err) {
      console.error('Failed to sign out', err);
    }
  };

  if (!authReady) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="loading">
            <i className="fas fa-spinner fa-spin"></i>
            <p>Preparing app...</p>
          </div>
        </div>
      </div>
    );
  }

  if (configError || !isFirebaseConfigured || !auth) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-header">
            <i className="fas fa-exclamation-triangle"></i>
            <h1>Configuration needed</h1>
            <p>{configError}</p>
          </div>
          <ol style={{ paddingLeft: '1.2rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            <li>Create or edit <code>frontend/.env</code></li>
            <li>Copy keys from <code>frontend/.env.example</code></li>
            <li>Restart the frontend dev server</li>
          </ol>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthPage onAuthSuccess={() => setCurrentTab('market')} />;
  }

  return (
    <>
      <Header 
        theme={theme} 
        onToggleTheme={toggleTheme} 
        userName={userNickname}
        userAvatar={userAvatar}
        onProfileClick={() => setCurrentTab('profile')}
      />
      <div className="container" style={{ paddingTop: '1rem' }}>
        <div className="market-toggle">
          <button
            className={`toggle-btn ${mode === 'crypto' ? 'active' : ''}`}
            onClick={() => setMode('crypto')}
          >
            <i className="fas fa-coins"></i>
            <span>Crypto Mode</span>
          </button>
          <button
            className={`toggle-btn ${mode === 'stocks' ? 'active' : ''}`}
            onClick={() => setMode('stocks')}
          >
            <i className="fas fa-building-columns"></i>
            <span>Stock Mode</span>
          </button>
        </div>
      </div>
      <NavigationTabs currentTab={currentTab} onTabChange={setCurrentTab} />
      <main className="main-content">
        <div className="container">
          {currentTab === 'market' && (
            mode === 'crypto' ? (
              <MarketSection 
                cryptoData={cryptoData}
                setCryptoData={setCryptoData}
                currencyCode={currencyCode}
                onCurrencyChange={setCurrencyCode}
                fxRates={fxRates}
              />
            ) : (
              <StockMarketSection
                stockData={stockData}
                setStockData={setStockData}
                currencyCode={currencyCode}
                onCurrencyChange={setCurrencyCode}
                fxRates={fxRates}
              />
            )
          )}
          {currentTab === 'news' && (
            mode === 'crypto' ? (
              <NewsSection 
                newsData={newsData}
                setNewsData={setNewsData}
                title="Latest Crypto News"
                endpoint="/api/news"
              />
            ) : (
              <NewsSection
                newsData={stockNewsData}
                setNewsData={setStockNewsData}
                title="Latest Stock News"
                endpoint="/api/stock-news"
              />
            )
          )}
          {currentTab === 'portfolio' && (
            mode === 'crypto' ? (
              <PortfolioSection 
                portfolioData={portfolioData}
                setPortfolioData={setPortfolioData}
                cryptoData={cryptoData}
                currencyCode={currencyCode}
                fxRates={fxRates}
                uid={user?.uid}
              />
            ) : (
              <StockPortfolioSection
                stockData={stockData}
                stockPortfolio={stockPortfolioData}
                setStockPortfolio={setStockPortfolioData}
                currencyCode={currencyCode}
                fxRates={fxRates}
                uid={user?.uid}
              />
            )
          )}
          {currentTab === 'profile' && user && (
            <UserProfile 
              userId={user.uid}
              onSignOut={handleSignOut}
            />
          )}
        </div>
      </main>
    </>
  );
}

export default App;
