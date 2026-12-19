const rawApiUrl = (import.meta.env.VITE_API_URL || '').trim().replace(/\/+$/, '');
const isLocalBrowser =
  typeof window !== 'undefined' &&
  ['localhost', '127.0.0.1'].includes(window.location.hostname);

const API_BASE = rawApiUrl
  ? rawApiUrl.endsWith('/api')
    ? rawApiUrl
    : `${rawApiUrl}/api`
  : import.meta.env.PROD || !isLocalBrowser
  ? '/api'
  : 'http://localhost:5000/api';

const getAuthHeaders = () => {
  const token = localStorage.getItem('sellersync_token');
  const serpApiKey = localStorage.getItem('sellersync_serpapi_key');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(serpApiKey ? { 'x-serpapi-key': serpApiKey } : {})
  };
};

export const api = {
  // Authentication
  async login(email, password) {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email, password })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Login failed');
    return data;
  },

  async register(userData) {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Registration failed');
    return data;
  },

  async getProfile() {
    const res = await fetch(`${API_BASE}/auth/me`, {
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch profile');
    return data;
  },

  // Products
  async getProducts() {
    const res = await fetch(`${API_BASE}/products`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch products');
    return await res.json();
  },

  async addProduct(productData) {
    const res = await fetch(`${API_BASE}/products`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(productData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to create product');
    return data;
  },

  async updateProduct(id, updateData) {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(updateData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to update product');
    return data;
  },

  async deleteProduct(id) {
    const res = await fetch(`${API_BASE}/products/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to delete product');
    return data;
  },

  async bulkDeleteProducts(ids) {
    const res = await fetch(`${API_BASE}/products/bulk-delete`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ ids })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to delete selected products');
    return data;
  },

  // Category 1: Bulk Import & Export
  async bulkImport(csvData) {
    const res = await fetch(`${API_BASE}/products/bulk-import`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ csvData })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Bulk import failed');
    return data;
  },

  async exportCSV() {
    const res = await fetch(`${API_BASE}/products/export`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Export failed');
    const blob = await res.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sellersync-inventory-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    a.remove();
  },

  // Category 1: Alerts Feed
  async getAlerts() {
    const res = await fetch(`${API_BASE}/products/alerts`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch alerts');
    return await res.json();
  },

  // Category 1: Price Sensitivity Simulation
  async simulatePrice(productId, candidatePrice) {
    const res = await fetch(`${API_BASE}/forecast/simulate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ productId, candidatePrice })
    });
    if (!res.ok) throw new Error('Simulation failed');
    return await res.json();
  },

  // Forecast & Pricing
  async runForecast(id) {
    const res = await fetch(`${API_BASE}/forecast/${id}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to run forecast');
    return await res.json();
  },

  async applyPrice(id, newPrice) {
    const res = await fetch(`${API_BASE}/forecast/apply/${id}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ newPrice })
    });
    if (!res.ok) throw new Error('Failed to apply price');
    return await res.json();
  },

  // Grok AI Seller Growth & Profit Playbook
  async getGrowthPlaybook(id, refresh = false) {
    const res = await fetch(`${API_BASE}/forecast/${id}/advisor?refresh=${refresh}`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ refresh })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to generate growth playbook');
    return data;
  },

  async askGrowthAdvisor(id, question) {
    const res = await fetch(`${API_BASE}/forecast/${id}/advisor/ask`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ question })
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to answer advisor question');
    return data;
  },

  // Prediction History
  async getHistory() {
    const res = await fetch(`${API_BASE}/forecast/history/all`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch history');
    return await res.json();
  },

  // Competitor Sync (Real-time Amazon lookup by product name)
  async syncCompetitors(id, domain = 'amazon.in') {
    const params = new URLSearchParams({ domain });
    const res = await fetch(`${API_BASE}/market/sync/${id}?${params.toString()}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to sync competitors');
    return await res.json();
  },

  // Real-Time Amazon Product Suggestions for Inventory Modal
  async suggestAmazon(query, domain = 'amazon.in', apiKey = null) {
    const params = new URLSearchParams({ query, domain });
    const headers = getAuthHeaders();
    if (apiKey) {
      headers['x-serpapi-key'] = apiKey;
    }
    const res = await fetch(`${API_BASE}/market/amazon/suggest?${params.toString()}`, {
      headers
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to fetch Amazon suggestions');
    if (data.staleClientKey) {
      localStorage.removeItem('sellersync_serpapi_key');
    }
    return data;
  },

  // Real-Time Amazon Search via SerpApi / SearchApi
  async searchAmazon(query, domain = 'amazon.in', apiKey = null) {
    const params = new URLSearchParams({ query, domain });
    const headers = getAuthHeaders();
    if (apiKey) {
      headers['x-serpapi-key'] = apiKey;
    }
    const res = await fetch(`${API_BASE}/market/amazon/search?${params.toString()}`, {
      headers
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || 'Failed to search Amazon');
    if (data.staleClientKey) {
      localStorage.removeItem('sellersync_serpapi_key');
    }
    return data;
  },

  // Category 2: Seller Analytics & ROI Performance
  async getROIAnalytics() {
    const res = await fetch(`${API_BASE}/analytics/overview`, {
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Failed to fetch ROI analytics');
    return await res.json();
  }
};

