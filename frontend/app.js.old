// ===============================================
// State Management
// ===============================================
let cryptoData = [];
let portfolioData = [];
let currentTab = 'market';
let currentTheme = localStorage.getItem('theme') || 'light';
let fxRates = { USD: 1 };
let currencyCode = 'USD';
let searchQuery = '';
let sortKey = 'rank';
let sortDir = 'desc';

// ===============================================
// Initialization
// ===============================================
document.addEventListener('DOMContentLoaded', () => {
    initTheme();
    initTabs();
    initModals();
    initSearch();
    initCurrencyPicker();
    startApp();
});

async function startApp() {
    await loadRates();
    await loadMarketData();
    await loadNewsData();
    await loadPortfolioData();
}

// ===============================================
// Theme Management
// ===============================================
function initTheme() {
    document.documentElement.setAttribute('data-theme', currentTheme);
    updateThemeIcon();
    
    document.getElementById('themeToggle').addEventListener('click', toggleTheme);
}

function toggleTheme() {
    currentTheme = currentTheme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', currentTheme);
    localStorage.setItem('theme', currentTheme);
    updateThemeIcon();
}

function updateThemeIcon() {
    const icon = document.querySelector('#themeToggle i');
    icon.className = currentTheme === 'light' ? 'fas fa-moon' : 'fas fa-sun';
}

// ===============================================
// Tab Management
// ===============================================
function initTabs() {
    const tabButtons = document.querySelectorAll('.tab-btn');
    
    tabButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            const tab = btn.getAttribute('data-tab');
            switchTab(tab);
        });
    });
}

function switchTab(tab) {
    currentTab = tab;
    
    // Update buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
        if (btn.getAttribute('data-tab') === tab) {
            btn.classList.add('active');
        }
    });
    
    // Update content
    document.querySelectorAll('.tab-content').forEach(content => {
        content.classList.remove('active');
        if (content.id === tab) {
            content.classList.add('active');
        }
    });
}

// ===============================================
// Modal Management
// ===============================================
function initModals() {
    const addModal = document.getElementById('addModal');
    const detailModal = document.getElementById('detailModal');
    
    document.getElementById('addPortfolioBtn').addEventListener('click', () => {
        openAddModal();
    });
    
    document.getElementById('closeModal').addEventListener('click', () => {
        addModal.classList.remove('active');
    });
    
    document.getElementById('cancelBtn').addEventListener('click', () => {
        addModal.classList.remove('active');
    });
    
    document.getElementById('closeDetailModal').addEventListener('click', () => {
        detailModal.classList.remove('active');
    });
    
    // Close on background click
    addModal.addEventListener('click', (e) => {
        if (e.target === addModal) {
            addModal.classList.remove('active');
        }
    });
    
    detailModal.addEventListener('click', (e) => {
        if (e.target === detailModal) {
            detailModal.classList.remove('active');
        }
    });
    
    // Form submission
    document.getElementById('addPortfolioForm').addEventListener('submit', handleAddPortfolio);
}

function openAddModal() {
    const modal = document.getElementById('addModal');
    const select = document.getElementById('coinSelect');
    
    // Populate coin select
    select.innerHTML = '<option value="">Choose a coin...</option>';
    cryptoData.forEach(coin => {
        const option = document.createElement('option');
        option.value = JSON.stringify({
            id: coin.id,
            name: coin.name,
            symbol: coin.symbol
        });
        option.textContent = `${coin.name} (${coin.symbol})`;
        select.appendChild(option);
    });
    
    modal.classList.add('active');
}

async function handleAddPortfolio(e) {
    e.preventDefault();
    
    const coinData = JSON.parse(document.getElementById('coinSelect').value);
    const amount = parseFloat(document.getElementById('amountInput').value);
    const buyPrice = parseFloat(document.getElementById('buyPriceInput').value);
    
    try {
        const response = await fetch('/api/portfolio', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                coinId: coinData.id,
                name: coinData.name,
                symbol: coinData.symbol,
                amount: amount,
                buyPrice: buyPrice
            })
        });
        
        if (response.ok) {
            document.getElementById('addModal').classList.remove('active');
            document.getElementById('addPortfolioForm').reset();
            loadPortfolioData();
        } else {
            alert('Failed to add to portfolio');
        }
    } catch (error) {
        console.error('Error adding to portfolio:', error);
        alert('Failed to add to portfolio');
    }
}

// ===============================================
// Search Functionality
// ===============================================
function initSearch() {
    const searchInput = document.getElementById('searchInput');
    searchInput.addEventListener('input', (e) => {
        searchQuery = e.target.value.toLowerCase();
        renderMarketView();
    });
    
    document.getElementById('refreshBtn').addEventListener('click', () => {
        loadMarketData();
    });
}

function initCurrencyPicker() {
    const select = document.getElementById('currencySelect');
    if (!select) return;
    select.addEventListener('change', (e) => {
        currencyCode = e.target.value;
        renderMarketView();
        enrichPortfolioWithPrices();
        renderPortfolio();
        updatePortfolioSummary();
    });

    const sortSelect = document.getElementById('sortSelect');
    const sortDirBtn = document.getElementById('sortDirBtn');
    if (sortSelect) {
        sortSelect.addEventListener('change', (e) => {
            sortKey = e.target.value;
            renderMarketView();
        });
    }
    if (sortDirBtn) {
        sortDirBtn.addEventListener('click', () => {
            sortDir = sortDir === 'desc' ? 'asc' : 'desc';
            sortDirBtn.querySelector('i').className =
                sortDir === 'desc' ? 'fas fa-arrow-down-wide-short' : 'fas fa-arrow-up-wide-short';
            renderMarketView();
        });
    }
}

function filterCryptoCards(query) {
    const cards = document.querySelectorAll('.crypto-card');
    cards.forEach(card => {
        const name = card.dataset.name?.toLowerCase() || '';
        const symbol = card.dataset.symbol?.toLowerCase() || '';
        
        if (name.includes(query) || symbol.includes(query)) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// ===============================================
// Currency Rates
// ===============================================
async function loadRates() {
    const select = document.getElementById('currencySelect');
    if (!select) return;
    try {
        const response = await fetch('/api/rates');
        if (!response.ok) throw new Error('Failed to load rates');
        const result = await response.json();
        fxRates = result.data || { USD: 1 };
        if (!fxRates.USD) fxRates.USD = 1;
        populateCurrencyOptions();
        renderMarketView();
        enrichPortfolioWithPrices();
        renderPortfolio();
        updatePortfolioSummary();
    } catch (error) {
        console.error('Error loading currency rates:', error);
        fxRates = { USD: 1 };
        populateCurrencyOptions();
    }
}

function populateCurrencyOptions() {
    const select = document.getElementById('currencySelect');
    if (!select) return;
    const options = Object.keys(fxRates || {}).sort((a, b) => a.localeCompare(b));
    select.innerHTML = options
        .map(code => `<option value="${code}" ${code === currencyCode ? 'selected' : ''}>${code}</option>`)
        .join('');
    if (!options.includes(currencyCode)) {
        currencyCode = options.includes('USD') ? 'USD' : options[0] || 'USD';
        select.value = currencyCode;
    }
}

function getRate(code = currencyCode) {
    const rate = Number(fxRates[code]);
    return Number.isFinite(rate) ? rate : 1;
}

function formatCurrency(value, decimals = 12) {
    if (value === null || value === undefined || Number.isNaN(value)) return '—';
    const amount = value * getRate();
    const maxFractionDigits = amount > 10 ? 2 : decimals;
    const minFractionDigits = amount > 10 ? 2 : Math.min(decimals, 8);
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currencyCode,
            minimumFractionDigits: minFractionDigits,
            maximumFractionDigits: maxFractionDigits
        }).format(amount);
    } catch {
        return `$${formatNumber(amount, decimals)}`;
    }
}

function formatCompactCurrency(value) {
    if (value === null || value === undefined || Number.isNaN(value)) return '—';
    const amount = value * getRate();
    try {
        return new Intl.NumberFormat('en-US', {
            style: 'currency',
            currency: currencyCode,
            notation: 'compact',
            maximumFractionDigits: 2
        }).format(amount);
    } catch {
        return `$${formatLargeNumber(amount)}`;
    }
}

// ===============================================
// Market Data
// ===============================================
async function loadMarketData() {
    const container = document.getElementById('cryptoGrid');
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading market data...</p></div>';
    
    try {
        const response = await fetch('/api/cryptos');
        const result = await response.json();
        cryptoData = result.data || [];
        
        renderMarketView();
        if (portfolioData.length) {
            await enrichPortfolioWithPrices();
            renderPortfolio();
            updatePortfolioSummary();
        }
    } catch (error) {
        console.error('Error loading market data:', error);
        container.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Failed to load market data</p></div>';
    }
}

function renderMarketView() {
    const filtered = cryptoData.filter((coin) => {
        if (!searchQuery) return true;
        const name = coin.name?.toLowerCase() || '';
        const symbol = coin.symbol?.toLowerCase() || '';
        return name.includes(searchQuery) || symbol.includes(searchQuery);
    });
    const sorted = [...filtered].sort((a, b) => {
        const dir = sortDir === 'desc' ? -1 : 1;
        if (sortKey === 'rank') {
            return dir * (a.rank - b.rank || a.id - b.id);
        }
        const av = a[sortKey] ?? 0;
        const bv = b[sortKey] ?? 0;
        if (av === bv) return 0;
        return dir * (av < bv ? 1 : -1);
    });
    renderCryptoGrid(sorted);
    updateMarketStats(sorted);
}

function renderCryptoGrid(data) {
    const container = document.getElementById('cryptoGrid');
    
    if (data.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No cryptocurrencies found</p></div>';
        return;
    }
    
    container.innerHTML = data.map((coin, idx) => `
        <div class="crypto-card" data-name="${coin.name}" data-symbol="${coin.symbol}" data-id="${coin.id}" onclick="showCoinDetail(${coin.id})">
            <div class="crypto-header">
                <div class="crypto-name">
                    <h3>${coin.name}</h3>
                </div>
                <span class="crypto-symbol">${coin.symbol}</span>
            </div>
            <div class="crypto-price">${formatCurrency(coin.price, 12)}</div>
            <div class="crypto-change ${coin.change24h >= 0 ? 'positive' : 'negative'}">
                <i class="fas fa-${coin.change24h >= 0 ? 'arrow-up' : 'arrow-down'}"></i>
                ${Math.abs(coin.change24h).toFixed(2)}%
            </div>
            <div class="crypto-stats">
                <div class="stat-item">
                    <span class="stat-label">Market Cap</span>
                    <span class="stat-value">${formatCompactCurrency(coin.marketCap)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Volume 24h</span>
                    <span class="stat-value">${formatCompactCurrency(coin.volume24h)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Supply</span>
                    <span class="stat-value">${formatLargeNumber(coin.supply)}</span>
                </div>
                <div class="stat-item">
                    <span class="stat-label">Rank</span>
                    <span class="stat-value">#${idx + 1}</span>
                </div>
            </div>
        </div>
    `).join('');
}

function updateMarketStats(data) {
    const totalMarketCap = data.reduce((sum, coin) => sum + (coin.marketCap || 0), 0);
    const totalVolume = data.reduce((sum, coin) => sum + (coin.volume24h || 0), 0);
    
    const statsContainer = document.getElementById('marketStats');
    statsContainer.innerHTML = `
        <div class="market-stat">
            <span class="market-stat-label">Total Market Cap</span>
            <span class="market-stat-value">${formatCompactCurrency(totalMarketCap)}</span>
        </div>
        <div class="market-stat">
            <span class="market-stat-label">24h Volume</span>
            <span class="market-stat-value">${formatCompactCurrency(totalVolume)}</span>
        </div>
        <div class="market-stat">
            <span class="market-stat-label">Cryptocurrencies</span>
            <span class="market-stat-value">${data.length}</span>
        </div>
    `;
}

let priceChart = null;

async function showCoinDetail(coinId) {
    const modal = document.getElementById('detailModal');
    const content = document.getElementById('detailContent');
    
    modal.classList.add('active');
    content.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading details...</p></div>';
    
    try {
        const response = await fetch(`/api/crypto/${coinId}`);
        const coin = await response.json();
        
        document.getElementById('detailTitle').innerHTML = `
            <i class="fas fa-info-circle"></i>
            ${coin.name} (${coin.symbol})
        `;
        
        content.innerHTML = `
            <div style="display: grid; gap: 1.5rem;">
                <!-- Price Chart -->
                <div style="background: var(--bg-card); border-radius: var(--border-radius-lg); padding: 1.5rem; border: 2px solid var(--border-color);">
                    <h3 style="margin-bottom: 1rem; color: var(--text-primary); display: flex; align-items: center; gap: 0.5rem;">
                        <i class="fas fa-chart-line"></i> Price History
                    </h3>
                    <div style="position: relative; height: 300px;">
                        <canvas id="priceChart"></canvas>
                    </div>
                </div>

                <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 1rem;">
                    <div class="stat-item">
                        <span class="stat-label">Current Price</span>
                        <span class="stat-value" style="font-size: 1.5rem; color: var(--color-primary);">${formatCurrency(coin.price, 12)}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Market Cap</span>
                        <span class="stat-value">${formatCompactCurrency(coin.marketCap)}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Volume 24h</span>
                        <span class="stat-value">${formatCompactCurrency(coin.volume24h)}</span>
                    </div>
                    <div class="stat-item">
                        <span class="stat-label">Supply</span>
                        <span class="stat-value">${formatLargeNumber(coin.supply)}</span>
                    </div>
                </div>
                
                <div style="border-top: 2px solid var(--border-color); padding-top: 1rem;">
                    <h3 style="margin-bottom: 1rem; color: var(--text-primary);">
                        <i class="fas fa-chart-area"></i> Price Changes
                    </h3>
                    <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 1rem;">
                        <div class="stat-item">
                            <span class="stat-label">1 Hour</span>
                            <span class="stat-value ${coin.change1h >= 0 ? 'text-success' : 'text-danger'}">
                                ${coin.change1h >= 0 ? '+' : ''}${coin.change1h?.toFixed(2)}%
                            </span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">24 Hours</span>
                            <span class="stat-value ${coin.change24h >= 0 ? 'text-success' : 'text-danger'}">
                                ${coin.change24h >= 0 ? '+' : ''}${coin.change24h?.toFixed(2)}%
                            </span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">7 Days</span>
                            <span class="stat-value ${coin.change7d >= 0 ? 'text-success' : 'text-danger'}">
                                ${coin.change7d >= 0 ? '+' : ''}${coin.change7d?.toFixed(2)}%
                            </span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">30 Days</span>
                            <span class="stat-value ${coin.change30d >= 0 ? 'text-success' : 'text-danger'}">
                                ${coin.change30d >= 0 ? '+' : ''}${coin.change30d?.toFixed(2)}%
                            </span>
                        </div>
                        <div class="stat-item">
                            <span class="stat-label">90 Days</span>
                            <span class="stat-value ${coin.change90d >= 0 ? 'text-success' : 'text-danger'}">
                                ${coin.change90d >= 0 ? '+' : ''}${coin.change90d?.toFixed(2)}%
                            </span>
                        </div>
                    </div>
                </div>
                
                ${coin.description ? `
                    <div style="border-top: 2px solid var(--border-color); padding-top: 1rem;">
                        <h3 style="margin-bottom: 1rem; color: var(--text-primary);">
                            <i class="fas fa-file-alt"></i> Description
                        </h3>
                        <p style="color: var(--text-secondary); line-height: 1.6;">${coin.description}</p>
                    </div>
                ` : ''}
                
                ${coin.urls ? `
                    <div style="border-top: 2px solid var(--border-color); padding-top: 1rem;">
                        <h3 style="margin-bottom: 1rem; color: var(--text-primary);">
                            <i class="fas fa-link"></i> Links
                        </h3>
                        <div style="display: flex; flex-wrap: wrap; gap: 0.5rem;">
                            ${coin.urls.website ? coin.urls.website.map(url => `
                                <a href="${url}" target="_blank" class="news-link" style="margin: 0;">
                                    <i class="fas fa-globe"></i> Website
                                </a>
                            `).join('') : ''}
                            ${coin.urls.twitter ? coin.urls.twitter.map(url => `
                                <a href="${url}" target="_blank" class="news-link" style="margin: 0; background: var(--gradient-info);">
                                    <i class="fab fa-twitter"></i> Twitter
                                </a>
                            `).join('') : ''}
                        </div>
                    </div>
                ` : ''}
            </div>
        `;
        
        // Render the price chart
        renderPriceChart(coin);
    } catch (error) {
        console.error('Error loading coin details:', error);
        content.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Failed to load details</p></div>';
    }
}

function renderPriceChart(coin) {
    // Destroy previous chart if exists
    if (priceChart) {
        priceChart.destroy();
    }
    
    const ctx = document.getElementById('priceChart');
    if (!ctx) return;
    
    // Prepare data from sparkline
    const sparkline = coin.sparkline || [];
    const labels = sparkline.map(point => point.label);
    const prices = sparkline.map(point => point.price);
    
    // Determine if price is going up or down
    const firstPrice = prices[0] || coin.price;
    const lastPrice = prices[prices.length - 1] || coin.price;
    const isPositive = lastPrice >= firstPrice;
    
    // Get current theme
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#6b7280';
    const gridColor = isDark ? '#334155' : '#e5e7eb';
    
    // Create gradient
    const gradient = ctx.getContext('2d').createLinearGradient(0, 0, 0, 300);
    if (isPositive) {
        gradient.addColorStop(0, 'rgba(16, 185, 129, 0.4)');
        gradient.addColorStop(1, 'rgba(16, 185, 129, 0.01)');
    } else {
        gradient.addColorStop(0, 'rgba(253, 29, 29, 0.3)');
        gradient.addColorStop(1, 'rgba(253, 29, 29, 0.01)');
    }
    
    priceChart = new Chart(ctx, {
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
                            return formatCurrency(context.parsed.y, 12);
                        }
                    }
                }
            },
            scales: {
                x: {
                    grid: {
                        display: true,
                        color: gridColor,
                        drawBorder: false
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
                        color: gridColor,
                        drawBorder: false
                    },
                    ticks: {
                        color: textColor,
                        font: {
                            size: 11
                        },
                        callback: function(value) {
                            return formatCompactCurrency(value);
                        }
                    }
                }
            }
        }
    });
}

// ===============================================
// News Data
// ===============================================
async function loadNewsData() {
    const container = document.getElementById('newsGrid');
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading news...</p></div>';
    
    try {
        const response = await fetch('/api/news');
        const result = await response.json();
        const news = result.data || [];
        
        renderNewsGrid(news);
    } catch (error) {
        console.error('Error loading news:', error);
        container.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Failed to load news</p></div>';
    }
}

function renderNewsGrid(news) {
    const container = document.getElementById('newsGrid');
    
    if (news.length === 0) {
        container.innerHTML = '<div class="empty-state"><i class="fas fa-inbox"></i><p>No news available</p></div>';
        return;
    }
    
    container.innerHTML = news.map(article => `
        <div class="news-card">
            ${article.imageUrl ? `
                <img src="${article.imageUrl}" alt="${article.title}" class="news-image" onerror="this.style.display='none'">
            ` : ''}
            <div class="news-content">
                <h3 class="news-title">${article.title}</h3>
                <p class="news-description">${article.description || 'No description available'}</p>
                <div class="news-footer">
                    <span class="news-source">
                        <i class="fas fa-building"></i>
                        ${article.source}
                    </span>
                    <span class="news-date">${formatDate(article.publishedAt)}</span>
                </div>
                <a href="${article.url}" target="_blank" class="news-link">
                    Read More
                    <i class="fas fa-arrow-right"></i>
                </a>
            </div>
        </div>
    `).join('');
}

// ===============================================
// Portfolio Data
// ===============================================
async function loadPortfolioData() {
    const container = document.getElementById('portfolioList');
    container.innerHTML = '<div class="loading"><i class="fas fa-spinner fa-spin"></i><p>Loading portfolio...</p></div>';
    
    try {
        const response = await fetch('/api/portfolio');
        const result = await response.json();
        portfolioData = result.data || [];
        
        await enrichPortfolioWithPrices();
        renderPortfolio();
        updatePortfolioSummary();
    } catch (error) {
        console.error('Error loading portfolio:', error);
        container.innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Failed to load portfolio</p></div>';
    }
}

async function enrichPortfolioWithPrices() {
    for (let item of portfolioData) {
        const crypto = cryptoData.find(c => c.id === item.coinId);
        if (crypto) {
            item.currentPrice = crypto.price;
            item.currentValue = item.amount * crypto.price;
            item.investedValue = item.amount * item.buyPrice;
            item.profitLoss = item.currentValue - item.investedValue;
            item.profitLossPercent = ((item.profitLoss / item.investedValue) * 100) || 0;
        }
    }
}

function renderPortfolio() {
    const container = document.getElementById('portfolioList');
    
    if (portfolioData.length === 0) {
        container.innerHTML = `
            <div class="empty-state">
                <i class="fas fa-wallet"></i>
                <p>Your portfolio is empty</p>
                <button class="add-btn" onclick="document.getElementById('addPortfolioBtn').click()" style="margin-top: 1rem;">
                    <i class="fas fa-plus"></i>
                    Add Your First Asset
                </button>
            </div>
        `;
        return;
    }
    
    container.innerHTML = portfolioData.map(item => `
        <div class="portfolio-item">
            <div class="portfolio-coin">
                <div class="portfolio-coin-name">${item.name}</div>
                <div class="portfolio-coin-symbol">${item.symbol}</div>
            </div>
            
            <div class="portfolio-details">
                <div class="portfolio-detail">
                    <span class="portfolio-detail-label">Amount</span>
                    <span class="portfolio-detail-value">${formatNumber(item.amount, 8)}</span>
                </div>
                <div class="portfolio-detail">
                    <span class="portfolio-detail-label">Buy Price</span>
                    <span class="portfolio-detail-value">${formatCurrency(item.buyPrice, 8)}</span>
                </div>
                <div class="portfolio-detail">
                    <span class="portfolio-detail-label">Current Price</span>
                    <span class="portfolio-detail-value">${formatCurrency(item.currentPrice, 8)}</span>
                </div>
                <div class="portfolio-detail">
                    <span class="portfolio-detail-label">Current Value</span>
                    <span class="portfolio-detail-value">${formatCurrency(item.currentValue, 6)}</span>
                </div>
                <div class="portfolio-detail">
                    <span class="portfolio-detail-label">P&L</span>
                    <span class="portfolio-detail-value ${item.profitLoss >= 0 ? 'text-success' : 'text-danger'}">
                        ${item.profitLoss >= 0 ? '+' : ''}${formatCurrency(Math.abs(item.profitLoss), 6)}
                        (${item.profitLoss >= 0 ? '+' : ''}${item.profitLossPercent.toFixed(2)}%)
                    </span>
                </div>
            </div>
            
            <div class="portfolio-actions">
                <button class="action-btn delete" onclick="deletePortfolioItem('${item.id}')" title="Delete">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `).join('');
}

function updatePortfolioSummary() {
    const totalValue = portfolioData.reduce((sum, item) => sum + (item.currentValue || 0), 0);
    const totalInvested = portfolioData.reduce((sum, item) => sum + (item.investedValue || 0), 0);
    const totalGain = totalValue - totalInvested;
    
    document.getElementById('totalValue').textContent = formatCurrency(totalValue, 2);
    document.getElementById('totalGain').textContent = formatCurrency(Math.abs(totalGain), 2);
    document.getElementById('totalGain').className = `summary-value ${totalGain >= 0 ? 'text-success' : 'text-danger'}`;
    document.getElementById('totalAssets').textContent = portfolioData.length;
}

async function deletePortfolioItem(id) {
    if (!confirm('Are you sure you want to delete this item?')) {
        return;
    }
    
    try {
        const response = await fetch(`/api/portfolio/${id}`, {
            method: 'DELETE'
        });
        
        if (response.ok) {
            loadPortfolioData();
        } else {
            alert('Failed to delete item');
        }
    } catch (error) {
        console.error('Error deleting portfolio item:', error);
        alert('Failed to delete item');
    }
}

// ===============================================
// Utility Functions
// ===============================================
function formatNumber(num, decimals = 2) {
    if (num === null || num === undefined) return '0.00';
    return parseFloat(num).toLocaleString('en-US', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
    });
}

function formatLargeNumber(num) {
    if (num === null || num === undefined) return '0';
    
    if (num >= 1e12) {
        return (num / 1e12).toFixed(2) + 'T';
    } else if (num >= 1e9) {
        return (num / 1e9).toFixed(2) + 'B';
    } else if (num >= 1e6) {
        return (num / 1e6).toFixed(2) + 'M';
    } else if (num >= 1e3) {
        return (num / 1e3).toFixed(2) + 'K';
    }
    
    return num.toFixed(2);
}

function formatDate(dateString) {
    if (!dateString) return 'Unknown';
    
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));
    
    if (diffHours < 1) {
        return 'Just now';
    } else if (diffHours < 24) {
        return `${diffHours}h ago`;
    } else if (diffDays < 7) {
        return `${diffDays}d ago`;
    } else {
        return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
}
