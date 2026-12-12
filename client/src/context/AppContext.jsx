import React, { createContext, useContext, useState, useEffect } from 'react';
import { INITIAL_PRODUCTS, INITIAL_PREDICTION_HISTORY } from '../data/mockData';
import { api } from '../services/api';
import { useAuth } from './AuthContext';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const { token, user, isAuthenticated } = useAuth();

  const [products, setProducts] = useState(() => {
    const hasToken = Boolean(localStorage.getItem('sellersync_token'));
    if (hasToken) return [];
    const saved = localStorage.getItem('sellersync_products');
    return saved ? JSON.parse(saved) : INITIAL_PRODUCTS;
  });

  const [selectedProductId, setSelectedProductId] = useState(() => {
    const hasToken = Boolean(localStorage.getItem('sellersync_token'));
    if (hasToken) return '';
    return INITIAL_PRODUCTS[0].id;
  });
  const [activeTab, setActiveTab] = useState('dashboard');
  const [viewMode, setViewMode] = useState('landing');
  const [history, setHistory] = useState(() => {
    const hasToken = Boolean(localStorage.getItem('sellersync_token'));
    if (hasToken) return [];
    const saved = localStorage.getItem('sellersync_history');
    return saved ? JSON.parse(saved) : INITIAL_PREDICTION_HISTORY;
  });

  const [isLoadingData, setIsLoadingData] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [notification, setNotification] = useState(null);

  // Reload data whenever auth session changes (login, signup, logout)
  useEffect(() => {
    let isCancelled = false;

    const loadData = async () => {
      if (token) {
        // Clear any guest/demo dummy data immediately on login
        localStorage.removeItem('sellersync_products');
        localStorage.removeItem('sellersync_history');
        setProducts([]);
        setHistory([]);
        setSelectedProductId('');
        setIsLoadingData(true);

        try {
          const [liveProducts, liveHistory] = await Promise.all([
            api.getProducts(),
            api.getHistory()
          ]);
          if (isCancelled) return;

          const normalizedProducts = Array.isArray(liveProducts) ? liveProducts : [];
          const normalizedHistory = Array.isArray(liveHistory) ? liveHistory : [];

          setProducts(normalizedProducts);
          setSelectedProductId(normalizedProducts[0]?.id || normalizedProducts[0]?._id || '');
          setHistory(normalizedHistory);
        } catch (err) {
          console.warn('Failed to load authenticated seller data:', err.message);
          if (!isCancelled) {
            setProducts([]);
            setHistory([]);
            setSelectedProductId('');
          }
        } finally {
          if (!isCancelled) setIsLoadingData(false);
        }
      } else {
        // Unauthenticated demo/guest mode
        localStorage.removeItem('sellersync_products');
        localStorage.removeItem('sellersync_history');
        setProducts(INITIAL_PRODUCTS);
        setSelectedProductId(INITIAL_PRODUCTS[0]?.id || '');
        setHistory(INITIAL_PREDICTION_HISTORY);
        try {
          const [guestProducts, guestHistory] = await Promise.all([
            api.getProducts(),
            api.getHistory()
          ]);
          if (isCancelled) return;
          if (guestProducts && guestProducts.length > 0) {
            setProducts(guestProducts);
            setSelectedProductId(guestProducts[0].id || guestProducts[0]._id);
          }
          if (guestHistory && guestHistory.length > 0) {
            setHistory(guestHistory);
          }
        } catch (err) {
          console.warn('API Gateway offline, running guest demo mode:', err.message);
        }
      }
    };

    loadData();

    return () => {
      isCancelled = true;
    };
  }, [token, user?._id]);

  useEffect(() => {
    if (!token) {
      localStorage.setItem('sellersync_products', JSON.stringify(products));
    }
  }, [products, token]);

  useEffect(() => {
    if (!token) {
      localStorage.setItem('sellersync_history', JSON.stringify(history));
    }
  }, [history, token]);

  const showNotification = (message, type = 'info') => {
    setNotification({ message, type, id: Date.now() });
    setTimeout(() => {
      setNotification(null);
    }, 4000);
  };

  const selectedProduct = products.find(p => (p.id === selectedProductId || p._id === selectedProductId)) || products[0] || null;

  const updateProductPrice = async (productId, newPrice) => {
    const parsedPrice = parseFloat(newPrice);
    if (isNaN(parsedPrice) || parsedPrice <= 0) return;

    // Optimistic UI update
    setProducts(prev => prev.map(p => {
      if (p.id === productId || p._id === productId) {
        return { ...p, currentPrice: parsedPrice, lastAnalyzed: new Date().toISOString().replace('T', ' ').slice(0, 16) };
      }
      return p;
    }));

    const target = products.find(p => (p.id === productId || p._id === productId));
    if (target) {
      const historyItem = {
        id: `hist-${Date.now()}`,
        productId: target.id || target._id,
        productName: target.name,
        sku: target.sku,
        appliedDate: new Date().toISOString().replace('T', ' ').slice(0, 16),
        oldPrice: target.currentPrice,
        recommendedPrice: parsedPrice,
        predictedDemand30d: target.forecast.predictedDemand30d,
        status: "Applied",
        primaryDriver: "Manual / Recommended Price Synchronization",
        confidence: `${target.forecast.confidenceScore}%`
      };
      setHistory(prev => [historyItem, ...prev]);
    }

    showNotification(`Updated price for ${target?.name?.slice(0, 25)}... to ₹${parsedPrice.toFixed(2)}`, 'success');

    // Persist to MongoDB Atlas
    try {
      await api.applyPrice(productId, parsedPrice);
    } catch (err) {
      console.warn('Persisted to local cache (Backend async update failed):', err.message);
    }
  };

  const updateProductStock = async (productId, newStock) => {
    const parsedStock = parseInt(newStock, 10);
    if (isNaN(parsedStock) || parsedStock < 0) return;

    setProducts(prev => prev.map(p => {
      if (p.id === productId || p._id === productId) {
        return { ...p, stock: parsedStock };
      }
      return p;
    }));

    showNotification(`Stock count updated to ${parsedStock} units`, 'success');

    // Persist to MongoDB Atlas and sync refreshed forecast
    try {
      const updated = await api.updateProduct(productId, { stock: parsedStock });
      if (updated) {
        setProducts(prev => prev.map(p => ((p.id === productId || p._id === productId) ? updated : p)));
      }
    } catch (err) {
      console.warn('Stock persisted locally:', err.message);
    }
  };

  const updateProduct = async (productId, updateData) => {
    try {
      const updated = await api.updateProduct(productId, updateData);
      setProducts(prev => prev.map(p => ((p.id === productId || p._id === productId) ? updated : p)));
      showNotification(`Updated "${updated.name.slice(0, 24)}..." successfully!`, 'success');
      return updated;
    } catch (err) {
      if (isAuthenticated) {
        showNotification(`Failed to update product: ${err.message}`, 'warning');
        throw err;
      }
      // Unauthenticated demo fallback
      let localUpdated = null;
      setProducts(prev => prev.map(p => {
        if (p.id === productId || p._id === productId) {
          localUpdated = {
            ...p,
            ...updateData,
            costPrice: updateData.costPrice !== undefined ? parseFloat(updateData.costPrice) : p.costPrice,
            currentPrice: updateData.currentPrice !== undefined ? parseFloat(updateData.currentPrice) : p.currentPrice,
            stock: updateData.stock !== undefined ? Math.max(0, parseInt(updateData.stock, 10) || 0) : p.stock,
            lowStockThreshold: updateData.lowStockThreshold !== undefined ? Math.max(0, parseInt(updateData.lowStockThreshold, 10) || 0) : p.lowStockThreshold,
            lastAnalyzed: new Date().toISOString().replace('T', ' ').slice(0, 16)
          };
          return localUpdated;
        }
        return p;
      }));
      showNotification('Product updated in demo mode!', 'success');
      return localUpdated;
    }
  };

  const deleteProduct = async (productId) => {
    try {
      if (isAuthenticated || !String(productId).startsWith('prod-')) {
        await api.deleteProduct(productId);
      }
      const remaining = products.filter(p => p.id !== productId && p._id !== productId);
      setProducts(remaining);
      setHistory(prev => prev.filter(h => h.productId !== productId));
      if (selectedProductId === productId) {
        setSelectedProductId(remaining[0]?.id || remaining[0]?._id || '');
      }
      showNotification('Product removed from inventory', 'success');
    } catch (err) {
      if (isAuthenticated) {
        showNotification(`Failed to delete product: ${err.message}`, 'warning');
        throw err;
      }
      const remaining = products.filter(p => p.id !== productId && p._id !== productId);
      setProducts(remaining);
      if (selectedProductId === productId) {
        setSelectedProductId(remaining[0]?.id || remaining[0]?._id || '');
      }
      showNotification('Product removed from inventory', 'success');
    }
  };

  const bulkDeleteProducts = async (productIds) => {
    if (!Array.isArray(productIds) || productIds.length === 0) return;
    try {
      const serverIds = productIds.filter(id => !String(id).startsWith('prod-'));
      if (serverIds.length > 0) {
        await api.bulkDeleteProducts(serverIds);
      }
      const idSet = new Set(productIds);
      const remaining = products.filter(p => !idSet.has(p.id) && !idSet.has(p._id));
      setProducts(remaining);
      setHistory(prev => prev.filter(h => !idSet.has(h.productId)));
      if (idSet.has(selectedProductId)) {
        setSelectedProductId(remaining[0]?.id || remaining[0]?._id || '');
      }
      showNotification(`Deleted ${productIds.length} product(s) from inventory`, 'success');
    } catch (err) {
      showNotification(`Failed to delete selected products: ${err.message}`, 'warning');
      throw err;
    }
  };

  const addProduct = async (productData) => {
    try {
      showNotification("Adding product to MongoDB Atlas...", "info");
      const created = await api.addProduct(productData);
      setProducts(prev => [created, ...prev]);
      setSelectedProductId(created.id || created._id);
      showNotification(`Product "${created.name.slice(0, 20)}..." created and saved to MongoDB!`, 'success');
      return created;
    } catch (err) {
      if (isAuthenticated) {
        showNotification(`Failed to add product: ${err.message}`, 'warning');
        throw err;
      }
      // Fallback local creation for unauthenticated demo mode only
      const newId = `prod-${Date.now()}`;
      const newSku = productData.sku || `SKU-${Math.floor(100 + Math.random() * 900)}`;
      const cost = parseFloat(productData.costPrice) || 100;
      const price = parseFloat(productData.currentPrice) || (cost * 1.6);
      const stock = productData.stock !== undefined && productData.stock !== '' ? Math.max(0, parseInt(productData.stock, 10) || 0) : 0;

      const newProd = {
        id: newId,
        sku: newSku,
        name: productData.name,
        category: productData.category || 'General',
        costPrice: cost,
        currentPrice: price,
        stock: stock,
        lowStockThreshold: parseInt(productData.lowStockThreshold, 10) || 20,
        rating: parseFloat(productData.rating) || 4.5,
        reviewCount: parseInt(productData.reviewCount, 10) || 15,
        marketplaces: productData.marketplaces || ['Amazon'],
        salesLast30Days: 45,
        lastAnalyzed: "Just added",
        competitors: [
          {
            id: `comp-${newId}-1`,
            name: "Market Leader Co.",
            marketplace: "Amazon",
            price: +(price * 0.96).toFixed(2),
            rating: 4.4,
            stockStatus: "In Stock",
            delivery: "Prime (Next Day)",
            reviews: 540
          }
        ],
        historicalTrend: [
          { day: "Day 1", sales: 2, price: price, competitorAvg: price * 0.98 },
          { day: "Day 15", sales: 4, price: price, competitorAvg: price * 0.97 },
          { day: "Day 30", sales: 4, price: price, competitorAvg: price * 0.97 },
        ],
        forecast: {
          predictedDemand7d: Math.round(stock * 0.25),
          predictedDemand30d: Math.round(stock * 1.1),
          demandChangePercent: "+12%",
          recommendedPrice: +(price * 0.97).toFixed(2),
          confidenceScore: 89,
          projectedMargin: `${Math.round(((price * 0.97 - cost) / (price * 0.97)) * 100)}%`,
          stockRunwayDays: Math.round(stock / 2.5),
          pricingRationale: `Recommended price of ₹${(price * 0.97).toFixed(2)} keeps your price close to top competitors while guaranteeing a solid profit margin above your cost (₹${cost.toFixed(2)}).`,
          shapDrivers: [
            { feature: "Close to Amazon competitor price", impact: -4.5, type: "negative", explanation: "Pricing within 3% of the Amazon competitor to attract buyers" },
            { feature: "Healthy profit margin", impact: +6.2, type: "positive", explanation: "Your cost allows room to earn good profit per sale" }
          ]
        }
      };

      setProducts(prev => [newProd, ...prev]);
      setSelectedProductId(newId);
      showNotification(`Product "${newProd.name.slice(0, 20)}..." created successfully!`, 'success');
    }
  };

  const runProductAnalysis = async (productId, { silent = false, syncCompetitors = true } = {}) => {
    setIsAnalyzing(true);
    if (!silent) {
      showNotification("Running real-time Stage 1 & Stage 2 ML evaluation...", "info");
    }

    try {
      if (syncCompetitors) {
        const syncResult = await api.syncCompetitors(productId);
        if (syncResult && Array.isArray(syncResult)) {
          setProducts(prev => prev.map(p => {
            if (p.id === productId || p._id === productId) {
              return {
                ...p,
                competitors: syncResult.map(c => ({
                  id: c._id || c.id,
                  name: c.name,
                  marketplace: c.marketplace,
                  price: c.price,
                  rating: c.rating,
                  stockStatus: c.stockStatus,
                  delivery: c.delivery,
                  reviews: c.reviews
                }))
              };
            }
            return p;
          }));
        }
      }

      // Run Stage 1 + Stage 2 ML forecast using latest competitors
      const forecastResult = await api.runForecast(productId);
      if (forecastResult && forecastResult.forecast) {
        setProducts(prev => prev.map(p => {
          if (p.id === productId || p._id === productId) {
            return {
              ...p,
              forecast: forecastResult.forecast,
              competitors: Array.isArray(forecastResult.competitors)
                ? forecastResult.competitors.map(c => ({
                    id: c._id || c.id,
                    name: c.name,
                    marketplace: c.marketplace,
                    price: c.price,
                    rating: c.rating,
                    stockStatus: c.stockStatus,
                    delivery: c.delivery,
                    reviews: c.reviews
                  }))
                : p.competitors,
              lastAnalyzed: new Date().toISOString().replace('T', ' ').slice(0, 16)
            };
          }
          return p;
        }));
      }

      setIsAnalyzing(false);
      if (!silent) {
        showNotification("Real-time ML demand score & optimal price updated!", "success");
      }
    } catch (err) {
      // Graceful local fallback for guest/offline mode
      setTimeout(() => {
        setProducts(prev => prev.map(p => {
          if (p.id === productId || p._id === productId) {
            const compMin = p.competitors?.length ? Math.min(...p.competitors.map(c => c.price)) : p.currentPrice;
            const recPrice = +(compMin * 0.98).toFixed(2);
            const margin = Math.round(((recPrice - p.costPrice) / recPrice) * 100);
            return {
              ...p,
              lastAnalyzed: new Date().toISOString().replace('T', ' ').slice(0, 16),
              forecast: {
                ...p.forecast,
                recommendedPrice: recPrice,
                projectedMargin: `${margin}%`,
                confidenceScore: p.forecast?.confidenceScore || 90,
              }
            };
          }
          return p;
        }));
        setIsAnalyzing(false);
        if (!silent) {
          showNotification("Forecast updated in offline mode.", "info");
        }
      }, 300);
    }
  };

  const refreshProducts = async () => {
    try {
      const liveProducts = await api.getProducts();
      if (Array.isArray(liveProducts)) {
        setProducts(liveProducts);
        if (liveProducts.length > 0 && !selectedProductId) {
          setSelectedProductId(liveProducts[0].id || liveProducts[0]._id);
        }
        if (!token) {
          localStorage.setItem('sellersync_products', JSON.stringify(liveProducts));
        }
      }
    } catch (err) {
      console.warn('Failed to refresh products:', err.message);
    }
  };

  return (
    <AppContext.Provider
      value={{
        products,
        selectedProductId,
        setSelectedProductId,
        selectedProduct,
        activeTab,
        setActiveTab,
        viewMode,
        setViewMode,
        history,
        updateProductPrice,
        updateProductStock,
        updateProduct,
        deleteProduct,
        bulkDeleteProducts,
        addProduct,
        refreshProducts,
        runProductAnalysis,
        isLoadingData,
        isAnalyzing,
        notification,
        showNotification
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);
