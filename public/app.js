const tableBody = document.getElementById('tableBody');
const searchInput = document.getElementById('searchInput');
const statusText = document.getElementById('statusText');
const refreshBtn = document.getElementById('refreshBtn');
const lastUpdated = document.getElementById('lastUpdated');
const detailOverlay = document.getElementById('detailOverlay');
const detailContent = document.getElementById('detailContent');
const closeDetail = document.getElementById('closeDetail');
const tabs = document.querySelectorAll('.tab');
const views = {
  market: document.getElementById('marketView'),
  portfolio: document.getElementById('portfolioView'),
};
const addEntryBtn = document.getElementById('addEntryBtn');
const portfolioForm = document.getElementById('portfolioForm');
const coinSelect = document.getElementById('coinSelect');
const amountInput = document.getElementById('amountInput');
const buyInput = document.getElementById('buyInput');
const saveEntryBtn = document.getElementById('saveEntryBtn');
const cancelEntryBtn = document.getElementById('cancelEntryBtn');
const portfolioBody = document.getElementById('portfolioBody');
const summaryValue = document.getElementById('summaryValue');
const summaryCost = document.getElementById('summaryCost');
const summaryPL = document.getElementById('summaryPL');

let listings = [];
let sparkChart = null;
let portfolio = [];
let editingId = null;

const currency = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
});

const number = new Intl.NumberFormat('en-US', {
  maximumFractionDigits: 0,
});

const formatChange = (value) =>
  typeof value === 'number' ? `${value > 0 ? '+' : ''}${value.toFixed(2)}%` : '—';

const sanitize = (text = '') => text.replace(/</g, '&lt;').replace(/>/g, '&gt;');

const switchView = (view) => {
  Object.keys(views).forEach((key) => {
    if (key === view) {
      views[key].classList.remove('hidden');
      views[key].classList.add('visible');
    } else {
      views[key].classList.add('hidden');
      views[key].classList.remove('visible');
    }
  });
  tabs.forEach((tab) => tab.classList.toggle('active', tab.dataset.view === view));
};

const resetForm = () => {
  coinSelect.value = '';
  amountInput.value = '';
  buyInput.value = '';
  editingId = null;
  portfolioForm.classList.add('hidden');
};

const openForm = (entry) => {
  portfolioForm.classList.remove('hidden');
  if (entry) {
    editingId = entry.id;
    coinSelect.value = String(entry.coinId);
    amountInput.value = entry.amount ?? '';
    buyInput.value = entry.buyPrice ?? '';
  } else {
    resetForm();
    portfolioForm.classList.remove('hidden');
  }
};

const populateCoinSelect = () => {
  const current = coinSelect.value;
  coinSelect.innerHTML = `<option value="">Select coin</option>`;
  listings.forEach((item) => {
    const opt = document.createElement('option');
    opt.value = item.id;
    opt.textContent = `${item.name} (${item.symbol})`;
    coinSelect.appendChild(opt);
  });
  if (current) {
    coinSelect.value = current;
  }
};

const toggleModal = (show) => {
  if (show) {
    detailOverlay.classList.add('visible');
    detailOverlay.classList.remove('hidden');
  } else {
    detailOverlay.classList.remove('visible');
    detailOverlay.classList.add('hidden');
  }
};

const renderSparkline = (points = [], symbol = '') => {
  const canvas = document.getElementById('sparkline');
  if (!canvas || !window.Chart) return;

  if (sparkChart) {
    sparkChart.destroy();
  }

  if (!points.length) {
    canvas.replaceWith('No sparkline data.');
    return;
  }

  const labels = points.map((p) => p.label);
  const data = points.map((p) => p.price);

  sparkChart = new Chart(canvas, {
    type: 'line',
    data: {
      labels,
      datasets: [
        {
          label: `${symbol} price`,
          data,
          borderColor: '#7ae2e7',
          backgroundColor: 'rgba(122, 226, 231, 0.2)',
          tension: 0.35,
          fill: true,
        },
      ],
    },
    options: {
      plugins: { legend: { display: false } },
      scales: {
        x: { display: true, ticks: { color: '#9aa3c1' } },
        y: {
          display: true,
          ticks: {
            color: '#9aa3c1',
            callback: (val) => currency.format(val),
          },
        },
      },
    },
  });
};

const renderDetail = (data) => {
  const website = data.urls?.website?.[0];
  const explorer = data.urls?.explorer?.[0];
  const twitter = data.urls?.twitter?.[0];
  const tags = (data.tags || []).slice(0, 4);

  detailContent.innerHTML = `
    <div class="detail-header">
      <div class="detail-logo">
        ${data.logo ? `<img src="${data.logo}" alt="${data.name} logo" width="48" height="48">` : data.symbol}
      </div>
      <div>
        <p class="eyebrow">#${data.id}</p>
        <h2 class="detail-title">${data.name} <span class="ticker">${data.symbol}</span></h2>
        ${data.category ? `<span class="tag">${data.category}</span>` : ''}
        ${tags.length ? `<div class="tag">Tags: ${tags.join(', ')}</div>` : ''}
      </div>
    </div>

    <div class="detail-grid">
      <div class="stat"><label>Price</label><strong>${data.price ? currency.format(data.price) : '—'}</strong></div>
      <div class="stat"><label>Market Cap</label><strong>${data.marketCap ? currency.format(data.marketCap) : '—'}</strong></div>
      <div class="stat"><label>Volume 24h</label><strong>${data.volume24h ? currency.format(data.volume24h) : '—'}</strong></div>
      <div class="stat"><label>Circulating Supply</label><strong>${data.supply ? number.format(data.supply) : '—'}</strong></div>
      <div class="stat"><label>Max Supply</label><strong>${data.maxSupply ? number.format(data.maxSupply) : '—'}</strong></div>
      <div class="stat"><label>1h</label><strong class="change ${data.change1h > 0 ? 'positive' : data.change1h < 0 ? 'negative' : ''}">${formatChange(data.change1h)}</strong></div>
      <div class="stat"><label>24h</label><strong class="change ${data.change24h > 0 ? 'positive' : data.change24h < 0 ? 'negative' : ''}">${formatChange(data.change24h)}</strong></div>
      <div class="stat"><label>7d</label><strong class="change ${data.change7d > 0 ? 'positive' : data.change7d < 0 ? 'negative' : ''}">${formatChange(data.change7d)}</strong></div>
      <div class="stat"><label>30d</label><strong class="change ${data.change30d > 0 ? 'positive' : data.change30d < 0 ? 'negative' : ''}">${formatChange(data.change30d)}</strong></div>
      <div class="stat"><label>90d</label><strong class="change ${data.change90d > 0 ? 'positive' : data.change90d < 0 ? 'negative' : ''}">${formatChange(data.change90d)}</strong></div>
    </div>

    <div class="sparkline-block">
      <div class="meta">Sparkline (90d → now)</div>
      <canvas id="sparkline" height="120"></canvas>
    </div>

    <p class="detail-description">${sanitize(data.description || 'No description available.')}</p>

    <div class="link-row">
      ${website ? `<a href="${website}" target="_blank" rel="noreferrer">Website ↗</a>` : ''}
      ${explorer ? `<a href="${explorer}" target="_blank" rel="noreferrer">Explorer ↗</a>` : ''}
      ${twitter ? `<a href="${twitter}" target="_blank" rel="noreferrer">Twitter ↗</a>` : ''}
    </div>
  `;

  renderSparkline(data.sparkline || [], data.symbol);
};

const renderTable = (rows) => {
  if (!rows.length) {
    tableBody.innerHTML = `<tr><td colspan="7" class="placeholder">No assets match your search.</td></tr>`;
    return;
  }

  const fragment = document.createDocumentFragment();

  rows.forEach((item, idx) => {
    const tr = document.createElement('tr');
    const changeClass = item.change24h > 0 ? 'positive' : item.change24h < 0 ? 'negative' : '';

    tr.dataset.id = item.id;
    tr.innerHTML = `
      <td>${idx + 1}</td>
      <td class="name">${item.name}<span class="ticker">${item.symbol}</span></td>
      <td>${item.price ? currency.format(item.price) : '—'}</td>
      <td class="change ${changeClass}">${formatChange(item.change24h)}</td>
      <td>${item.marketCap ? currency.format(item.marketCap) : '—'}</td>
      <td>${item.volume24h ? currency.format(item.volume24h) : '—'}</td>
      <td>${item.supply ? number.format(item.supply) : '—'}</td>
    `;

    tr.addEventListener('click', () => loadDetail(item.id));
    fragment.appendChild(tr);
  });

  tableBody.innerHTML = '';
  tableBody.appendChild(fragment);
};

const renderPortfolio = () => {
  if (!portfolio.length) {
    portfolioBody.innerHTML = `<tr><td colspan="7" class="placeholder">No holdings yet. Add your first coin.</td></tr>`;
    summaryValue.textContent = '—';
    summaryCost.textContent = '—';
    summaryPL.textContent = '—';
    return;
  }

  const fragment = document.createDocumentFragment();
  let totalValue = 0;
  let totalCost = 0;

  portfolio.forEach((entry) => {
    const market = listings.find((c) => c.id === entry.coinId);
    const currentPrice = market?.price ?? null;
    const value = currentPrice && entry.amount ? currentPrice * entry.amount : null;
    const cost = entry.buyPrice && entry.amount ? entry.buyPrice * entry.amount : null;
    const pl = value !== null && cost !== null ? value - cost : null;

    if (value !== null) totalValue += value;
    if (cost !== null) totalCost += cost;

    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td class="name">${entry.name}<span class="ticker">${entry.symbol}</span></td>
      <td>${entry.amount !== undefined ? Number(entry.amount).toLocaleString('en-US') : 0}</td>
      <td>${entry.buyPrice ? currency.format(entry.buyPrice) : '—'}</td>
      <td>${currentPrice ? currency.format(currentPrice) : '—'}</td>
      <td>${value ? currency.format(value) : '—'}</td>
      <td class="change ${pl > 0 ? 'positive' : pl < 0 ? 'negative' : ''}">${pl !== null ? currency.format(pl) : '—'}</td>
      <td>
        <div class="action-buttons">
          <button data-id="${entry.id}" class="edit-btn">Edit</button>
          <button data-id="${entry.id}" class="danger delete-btn">Delete</button>
        </div>
      </td>
    `;
    fragment.appendChild(tr);
  });

  portfolioBody.innerHTML = '';
  portfolioBody.appendChild(fragment);

  summaryValue.textContent = currency.format(totalValue);
  summaryCost.textContent = currency.format(totalCost);
  const net = totalValue - totalCost;
  summaryPL.textContent = currency.format(net);

  portfolioBody.querySelectorAll('.edit-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const entry = portfolio.find((p) => p.id === btn.dataset.id);
      if (entry) openForm(entry);
    });
  });

  portfolioBody.querySelectorAll('.delete-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      deleteEntry(btn.dataset.id);
    });
  });
};

const filterData = () => {
  const query = searchInput.value.trim().toLowerCase();

  if (!query) {
    renderTable(listings);
    return;
  }

  const filtered = listings.filter(
    (item) =>
      item.name.toLowerCase().includes(query) || item.symbol.toLowerCase().includes(query)
  );

  renderTable(filtered);
};

const setStatus = (text) => {
  statusText.textContent = text;
};

const setLastUpdated = (timestamp) => {
  if (!timestamp) {
    lastUpdated.textContent = '—';
    return;
  }

  const dt = new Date(timestamp);
  lastUpdated.textContent = `${dt.toLocaleDateString()} ${dt.toLocaleTimeString()}`;
};

const loadPortfolio = async () => {
  try {
    const res = await fetch('/api/portfolio');
    if (!res.ok) throw new Error('Unable to load portfolio');
    const payload = await res.json();
    portfolio = payload.data || [];
    renderPortfolio();
  } catch (err) {
    console.error(err);
    portfolioBody.innerHTML = `<tr><td colspan="7" class="placeholder">Could not load portfolio.</td></tr>`;
  }
};

const saveEntry = async () => {
  const coinId = Number(coinSelect.value);
  const amount = Number(amountInput.value) || 0;
  const buyPrice = Number(buyInput.value) || 0;
  const selected = listings.find((c) => c.id === coinId);

  if (!coinId || !selected) {
    alert('Select a coin from the list.');
    return;
  }

  const payload = {
    coinId,
    name: selected.name,
    symbol: selected.symbol,
    amount,
    buyPrice,
  };

  try {
    const res = await fetch(editingId ? `/api/portfolio/${editingId}` : '/api/portfolio', {
      method: editingId ? 'PUT' : 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error('Save failed');
    await loadPortfolio();
    resetForm();
  } catch (err) {
    console.error(err);
    alert('Could not save entry. Please try again.');
  }
};

const deleteEntry = async (id) => {
  if (!confirm('Remove this holding?')) return;
  try {
    const res = await fetch(`/api/portfolio/${id}`, { method: 'DELETE' });
    if (!res.ok && res.status !== 204) throw new Error('Delete failed');
    await loadPortfolio();
  } catch (err) {
    console.error(err);
    alert('Could not delete entry.');
  }
};

const loadDetail = async (id) => {
  detailContent.innerHTML = `<p class="placeholder">Loading detail…</p>`;
  toggleModal(true);

  try {
    const res = await fetch(`/api/crypto/${id}`);
    if (!res.ok) {
      throw new Error('Failed to load coin detail');
    }
    const payload = await res.json();
    renderDetail(payload);
  } catch (err) {
    console.error(err);
    detailContent.innerHTML = `<p class="placeholder">Could not load detail. Please try again.</p>`;
  }
};

const loadData = async () => {
  setStatus('Fetching latest market data…');
  refreshBtn.disabled = true;

  try {
    const res = await fetch('/api/cryptos');
    if (!res.ok) {
      throw new Error('Failed to fetch prices');
    }

    const payload = await res.json();
    listings = payload.data || [];
    renderTable(listings);
    populateCoinSelect();
    renderPortfolio();
    setLastUpdated(payload.sourceTimestamp);
    setStatus('Live feed connected');
  } catch (err) {
    console.error(err);
    tableBody.innerHTML = `<tr><td colspan="7" class="placeholder">Could not load data. Please try again.</td></tr>`;
    setStatus('Error loading data');
  } finally {
    refreshBtn.disabled = false;
  }
};

refreshBtn.addEventListener('click', loadData);
searchInput.addEventListener('input', filterData);
closeDetail.addEventListener('click', () => toggleModal(false));
detailOverlay.addEventListener('click', (e) => {
  if (e.target === detailOverlay || e.target.classList.contains('modal-backdrop')) {
    toggleModal(false);
  }
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') toggleModal(false);
});

tabs.forEach((tab) =>
  tab.addEventListener('click', () => {
    switchView(tab.dataset.view);
  })
);

addEntryBtn.addEventListener('click', () => openForm());
saveEntryBtn.addEventListener('click', (e) => {
  e.preventDefault();
  saveEntry();
});
cancelEntryBtn.addEventListener('click', (e) => {
  e.preventDefault();
  resetForm();
});

loadData();
loadPortfolio();
