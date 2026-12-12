import React, { useState, useMemo, useEffect, useRef } from 'react';
import { useApp } from '../context/AppContext';
import { api } from '../services/api';
import { 
  Package, 
  Plus, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Sparkles, 
  Edit3, 
  Check, 
  X,
  Download,
  UploadCloud,
  FileSpreadsheet,
  Loader2,
  Trash2,
  Pencil,
  ArrowUpDown,
  IndianRupee,
  TrendingUp,
  Star,
  Key
} from 'lucide-react';

const SAMPLE_CSV_TEMPLATE = `Product Code,Product Name,Category,Buying Cost,Current Selling Price,Stock Count,Low Stock Limit
TECH-505,Wireless Noise Cancelling Over-Ear Headphones,Electronics,3400.00,6799.00,65,15
FIT-702,Adjustable Neoprene Dumbbell Set (Pair),Fitness & Sports,1450.00,2799.00,40,10
HOME-803,Electric Gooseneck Pour-Over Kettle 1.0L,Home & Kitchen,2100.00,3999.00,30,8`;

const EMPTY_FORM = {
  name: '',
  sku: '',
  category: 'Electronics',
  costPrice: '',
  currentPrice: '',
  stock: '',
  lowStockThreshold: '20',
  salesLast30Days: '0',
  rating: '4.5',
  reviewCount: '0',
  marketplaces: ['Amazon']
};

const CATEGORIES = [
  'Electronics',
  'Smartphones & Accessories',
  'Computers & Accessories',
  'Home Appliances',
  'Home & Kitchen',
  'Beauty & Personal Care',
  'Apparel & Fashion',
  'Fitness & Sports',
  'Health & Supplements',
  'Grocery & Gourmet',
  'Baby Care',
  'Toys & Games',
  'Books & Stationery',
  'Luggage & Travel',
  'Watches & Eyewear',
  'Automotive & Tools',
  'Pet Supplies',
  'General'
];

const getProductId = (p) => p?.id || p?._id;

export const Inventory = () => {
  const {
    products,
    setSelectedProductId,
    setActiveTab,
    updateProductStock,
    updateProductPrice,
    addProduct,
    updateProduct,
    deleteProduct,
    bulkDeleteProducts,
    refreshProducts,
    showNotification
  } = useApp();

  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [sortConfig, setSortConfig] = useState({ key: 'updatedAt', direction: 'desc' });

  // Unified Add / Edit Product Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState(null);
  const [formData, setFormData] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState(null);
  const [isSubmittingForm, setIsSubmittingForm] = useState(false);

  // Real-time Amazon product suggestion state
  const [amazonSuggestions, setAmazonSuggestions] = useState([]);
  const [isSuggestingAmazon, setIsSuggestingAmazon] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionMode, setSuggestionMode] = useState('');
  const [selectedAmazonPreview, setSelectedAmazonPreview] = useState(null);
  const skipNextSuggestRef = useRef(false);
  const [serpKeyInput, setSerpKeyInput] = useState(() => localStorage.getItem('sellersync_serpapi_key') || '');
  const [showKeyInput, setShowKeyInput] = useState(false);

  useEffect(() => {
    if (!isModalOpen) {
      setAmazonSuggestions([]);
      setShowSuggestions(false);
      return;
    }
    if (skipNextSuggestRef.current) {
      skipNextSuggestRef.current = false;
      return;
    }
    const q = (formData.name || '').trim();
    if (q.length < 2) {
      setAmazonSuggestions([]);
      setShowSuggestions(false);
      return;
    }

    let isCancelled = false;
    const timer = setTimeout(async () => {
      try {
        setIsSuggestingAmazon(true);
        const res = await api.suggestAmazon(q, 'amazon.in', serpKeyInput.trim() || null);
        if (!isCancelled && res) {
          setAmazonSuggestions(res.suggestions || []);
          setSuggestionMode(res.mode || 'demo');
          setShowSuggestions((res.suggestions || []).length > 0);
        }
      } catch (err) {
        if (!isCancelled) {
          setAmazonSuggestions([]);
          setShowSuggestions(false);
        }
      } finally {
        if (!isCancelled) setIsSuggestingAmazon(false);
      }
    }, 280);

    return () => {
      isCancelled = true;
      clearTimeout(timer);
    };
  }, [formData.name, isModalOpen, serpKeyInput]);

  // Delete confirmation modal state
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'single', product } | { type: 'bulk', ids }
  const [isDeleting, setIsDeleting] = useState(false);

  // Bulk selection state
  const [selectedIds, setSelectedIds] = useState([]);

  // Bulk CSV Import / Export states
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importCsvText, setImportCsvText] = useState('');
  const [isImporting, setIsImporting] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [importError, setImportError] = useState(null);
  const [importSuccess, setImportSuccess] = useState(null);

  // Inline editing state
  const [editingStockId, setEditingStockId] = useState(null);
  const [tempStock, setTempStock] = useState('');
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [tempPrice, setTempPrice] = useState('');

  // Inventory Summary Metrics
  const inventoryStats = useMemo(() => {
    const totalSkus = products.length;
    let totalUnits = 0;
    let totalCostValue = 0;
    let totalRetailValue = 0;
    let lowCount = 0;
    let outCount = 0;
    let marginSum = 0;

    for (const p of products) {
      totalUnits += p.stock || 0;
      totalCostValue += (p.costPrice || 0) * (p.stock || 0);
      totalRetailValue += (p.currentPrice || 0) * (p.stock || 0);
      if (p.stock === 0) outCount++;
      else if (p.stock <= p.lowStockThreshold) lowCount++;
      if (p.currentPrice > 0) {
        marginSum += ((p.currentPrice - p.costPrice) / p.currentPrice) * 100;
      }
    }

    return {
      totalSkus,
      totalUnits,
      totalCostValue: Math.round(totalCostValue),
      totalRetailValue: Math.round(totalRetailValue),
      lowCount,
      outCount,
      optimalCount: totalSkus - lowCount - outCount,
      avgMargin: totalSkus > 0 ? Math.round(marginSum / totalSkus) : 0
    };
  }, [products]);

  const categories = useMemo(
    () => ['ALL', ...new Set(products.map(p => p.category).filter(Boolean))],
    [products]
  );

  const filteredAndSortedProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    const filtered = products.filter(p => {
      const matchesSearch =
        !query ||
        p.name.toLowerCase().includes(query) ||
        p.sku.toLowerCase().includes(query);
      const matchesCategory = categoryFilter === 'ALL' || p.category === categoryFilter;
      const matchesStatus =
        statusFilter === 'ALL' ? true :
        statusFilter === 'OUT_OF_STOCK' ? p.stock === 0 :
        statusFilter === 'LOW_STOCK' ? (p.stock > 0 && p.stock <= p.lowStockThreshold) :
        statusFilter === 'IN_STOCK' ? p.stock > p.lowStockThreshold : true;

      return matchesSearch && matchesCategory && matchesStatus;
    });

    if (sortConfig.key === 'updatedAt') return filtered;

    const dir = sortConfig.direction === 'asc' ? 1 : -1;
    return [...filtered].sort((a, b) => {
      if (sortConfig.key === 'name') return a.name.localeCompare(b.name) * dir;
      if (sortConfig.key === 'margin') {
        const mA = a.currentPrice > 0 ? (a.currentPrice - a.costPrice) / a.currentPrice : 0;
        const mB = b.currentPrice > 0 ? (b.currentPrice - b.costPrice) / b.currentPrice : 0;
        return (mA - mB) * dir;
      }
      return ((a[sortConfig.key] || 0) - (b[sortConfig.key] || 0)) * dir;
    });
  }, [products, searchTerm, categoryFilter, statusFilter, sortConfig]);

  const toggleSort = (key) => {
    setSortConfig(prev =>
      prev.key === key
        ? { key, direction: prev.direction === 'asc' ? 'desc' : 'asc' }
        : { key, direction: key === 'name' ? 'asc' : 'desc' }
    );
  };

  const visibleIds = filteredAndSortedProducts.map(getProductId);
  const allVisibleSelected = visibleIds.length > 0 && visibleIds.every(id => selectedIds.includes(id));

  const toggleSelectAll = () => {
    if (allVisibleSelected) {
      setSelectedIds(prev => prev.filter(id => !visibleIds.includes(id)));
    } else {
      setSelectedIds(prev => [...new Set([...prev, ...visibleIds])]);
    }
  };

  const toggleRowSelect = (id) => {
    setSelectedIds(prev => (prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]));
  };

  const openAddModal = () => {
    setEditingProductId(null);
    setFormData(EMPTY_FORM);
    setSelectedAmazonPreview(null);
    setAmazonSuggestions([]);
    setShowSuggestions(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const openEditModal = (product) => {
    skipNextSuggestRef.current = true;
    setEditingProductId(getProductId(product));
    setFormData({
      name: product.name || '',
      sku: product.sku || '',
      category: product.category || 'Electronics',
      costPrice: String(product.costPrice ?? ''),
      currentPrice: String(product.currentPrice ?? ''),
      stock: String(product.stock ?? 0),
      lowStockThreshold: String(product.lowStockThreshold ?? 20),
      salesLast30Days: String(product.salesLast30Days ?? 0),
      rating: String(product.rating ?? 4.5),
      reviewCount: String(product.reviewCount ?? 0),
      marketplaces: ['Amazon']
    });
    setSelectedAmazonPreview(null);
    setAmazonSuggestions([]);
    setShowSuggestions(false);
    setFormError(null);
    setIsModalOpen(true);
  };

  const handleSelectAmazonSuggestion = (item) => {
    skipNextSuggestRef.current = true;
    setShowSuggestions(false);
    setSelectedAmazonPreview(item);
    setFormData(prev => ({
      ...prev,
      name: item.title || prev.name,
      sku: prev.sku.trim() ? prev.sku : (item.asin || prev.sku),
      category: CATEGORIES.includes(item.categoryHint) ? item.categoryHint : prev.category,
      currentPrice: prev.currentPrice ? prev.currentPrice : (item.price > 0 ? String(item.price) : prev.currentPrice),
      rating: item.rating ? String(item.rating) : prev.rating,
      reviewCount: item.reviews !== undefined ? String(item.reviews) : prev.reviewCount,
      amazonCompetitor: item.price > 0 ? {
        name: item.title,
        price: Number(item.price),
        rating: item.rating,
        reviews: item.reviews,
        stockStatus: item.stockStatus || 'In Stock',
        delivery: item.delivery || 'Prime Delivery',
        asin: item.asin
      } : null
    }));
  };

  const handleSaveSerpKey = () => {
    const clean = serpKeyInput.trim();
    if (clean) {
      localStorage.setItem('sellersync_serpapi_key', clean);
    } else {
      localStorage.removeItem('sellersync_serpapi_key');
    }
    setShowKeyInput(false);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    const cost = parseFloat(formData.costPrice);
    const price = formData.currentPrice !== '' ? parseFloat(formData.currentPrice) : +(cost * 1.5).toFixed(2);
    if (!formData.name.trim()) {
      setFormError('Product name is required.');
      return;
    }
    if (Number.isNaN(cost) || cost <= 0) {
      setFormError('Buying cost must be greater than ₹0.');
      return;
    }
    if (Number.isNaN(price) || price <= 0) {
      setFormError('Selling price must be greater than ₹0.');
      return;
    }

    try {
      setIsSubmittingForm(true);
      const payload = {
        ...formData,
        name: formData.name.trim(),
        sku: formData.sku.trim(),
        costPrice: cost,
        currentPrice: price,
        stock: formData.stock !== '' ? Math.max(0, parseInt(formData.stock, 10) || 0) : 0,
        lowStockThreshold: formData.lowStockThreshold !== '' ? Math.max(0, parseInt(formData.lowStockThreshold, 10) || 0) : 20,
        salesLast30Days: formData.salesLast30Days !== '' ? Math.max(0, parseInt(formData.salesLast30Days, 10) || 0) : 0,
        rating: formData.rating !== '' ? Math.min(5, Math.max(1, parseFloat(formData.rating) || 4.5)) : 4.5,
        reviewCount: formData.reviewCount !== '' ? Math.max(0, parseInt(formData.reviewCount, 10) || 0) : 0
      };

      if (editingProductId) {
        await updateProduct(editingProductId, payload);
      } else {
        await addProduct(payload);
      }
      setIsModalOpen(false);
      setFormData(EMPTY_FORM);
      setEditingProductId(null);
    } catch (err) {
      setFormError(err.message || 'Failed to save product');
    } finally {
      setIsSubmittingForm(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      setIsDeleting(true);
      if (deleteTarget.type === 'single') {
        const id = getProductId(deleteTarget.product);
        await deleteProduct(id);
        setSelectedIds(prev => prev.filter(item => item !== id));
      } else if (deleteTarget.type === 'bulk') {
        await bulkDeleteProducts(deleteTarget.ids);
        setSelectedIds([]);
      }
      setDeleteTarget(null);
    } catch (err) {
      // Notification handled in context
    } finally {
      setIsDeleting(false);
    }
  };

  const handleStockSave = (id) => {
    updateProductStock(id, tempStock);
    setEditingStockId(null);
  };

  const handlePriceSave = (id) => {
    updateProductPrice(id, tempPrice);
    setEditingPriceId(null);
  };

  const handleExportCSV = async () => {
    try {
      setIsExporting(true);
      await api.exportCSV();
      if (showNotification) showNotification('Inventory CSV downloaded successfully!', 'success');
    } catch (err) {
      if (showNotification) showNotification('Failed to export CSV: ' + err.message, 'error');
    } finally {
      setIsExporting(false);
    }
  };

  const handleBulkImport = async () => {
    if (!importCsvText.trim()) {
      setImportError('Please paste CSV data or load the sample template.');
      return;
    }
    try {
      setIsImporting(true);
      setImportError(null);
      const res = await api.bulkImport(importCsvText);
      setImportSuccess(`Successfully imported ${res.count || 'all'} products into MongoDB Atlas!`);
      if (showNotification) showNotification(`Imported ${res.count || ''} products successfully!`, 'success');
      if (refreshProducts) await refreshProducts();
      setTimeout(() => {
        setIsImportModalOpen(false);
        setImportSuccess(null);
        setImportCsvText('');
      }, 1500);
    } catch (err) {
      setImportError(err.message || 'Import failed');
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      setImportCsvText(event.target.result);
      setImportError(null);
    };
    reader.readAsText(file);
  };

  // Live modal margin calculation
  const previewCost = parseFloat(formData.costPrice) || 0;
  const previewPrice = formData.currentPrice !== '' ? (parseFloat(formData.currentPrice) || 0) : +(previewCost * 1.5).toFixed(2);
  const previewProfit = previewPrice - previewCost;
  const previewMarginPct = previewPrice > 0 ? Math.round((previewProfit / previewPrice) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl bg-slate-900 border border-slate-800">
        <div>
          <h1 className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
            <Package className="w-5 h-5 text-brand-400" />
            My Inventory & Products
          </h1>
          <p className="text-xs text-slate-400 mt-1">
            Add, edit, restock, or remove products, monitor profit margins in ₹, and import/export via CSV.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* Export CSV Button */}
          <button
            onClick={handleExportCSV}
            disabled={isExporting || products.length === 0}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 hover:border-slate-600 transition-all disabled:opacity-50"
            title="Download complete catalog as CSV with margins, competitor prices, and demand predictions"
          >
            {isExporting ? (
              <Loader2 className="w-4 h-4 animate-spin text-brand-400" />
            ) : (
              <Download className="w-4 h-4 text-emerald-400" />
            )}
            <span>Export CSV</span>
          </button>

          {/* Bulk Import Button */}
          <button
            onClick={() => {
              setIsImportModalOpen(true);
              setImportError(null);
              setImportSuccess(null);
            }}
            className="flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 hover:border-slate-600 transition-all"
            title="Upload CSV or paste product rows to batch import into MongoDB Atlas"
          >
            <UploadCloud className="w-4 h-4 text-brand-400" />
            <span>Bulk Import</span>
          </button>

          {/* Add New Product Button */}
          <button
            onClick={openAddModal}
            className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-lg shadow-brand-600/30 transition-all"
          >
            <Plus className="w-4 h-4" />
            <span>Add Product</span>
          </button>
        </div>
      </div>

      {/* Inventory Summary KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Catalog Size</span>
            <Package className="w-4 h-4 text-brand-400" />
          </div>
          <div className="text-xl font-extrabold text-white">{inventoryStats.totalSkus} SKUs</div>
          <div className="text-[11px] text-slate-400 mt-0.5">{inventoryStats.totalUnits.toLocaleString('en-IN')} total units in stock</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Stock Retail Value</span>
            <IndianRupee className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="text-xl font-extrabold text-white">₹{inventoryStats.totalRetailValue.toLocaleString('en-IN')}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Cost basis: ₹{inventoryStats.totalCostValue.toLocaleString('en-IN')}</div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Stock Health</span>
            <AlertTriangle className="w-4 h-4 text-amber-400" />
          </div>
          <div className="text-xl font-extrabold text-white">{inventoryStats.optimalCount} Healthy</div>
          <div className="text-[11px] text-slate-400 mt-0.5">
            <span className="text-amber-400">{inventoryStats.lowCount} low</span> • <span className="text-rose-400">{inventoryStats.outCount} sold out</span>
          </div>
        </div>

        <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
          <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
            <span>Average Margin</span>
            <TrendingUp className="w-4 h-4 text-indigo-400" />
          </div>
          <div className="text-xl font-extrabold text-emerald-400">{inventoryStats.avgMargin}%</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Gross margin across catalog</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800 flex flex-col md:flex-row items-center justify-between gap-4">
        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product name or code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-4 py-2 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
          />
        </div>

        {/* Category & Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-300 focus:outline-none focus:ring-2 focus:ring-brand-500/50 cursor-pointer"
          >
            {categories.map(c => (
              <option key={c} value={c}>
                Category: {c}
              </option>
            ))}
          </select>

          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs">
            {[
              { id: 'ALL', label: 'All Items' },
              { id: 'IN_STOCK', label: 'In Stock' },
              { id: 'LOW_STOCK', label: 'Low Stock' },
              { id: 'OUT_OF_STOCK', label: 'Out of Stock' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3 py-1.5 rounded-lg font-medium transition-all ${
                  statusFilter === tab.id
                    ? 'bg-brand-600 text-white shadow-sm'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="px-4 py-3 rounded-xl bg-brand-950/60 border border-brand-500/40 flex items-center justify-between text-xs">
          <span className="font-semibold text-brand-200">
            {selectedIds.length} product{selectedIds.length > 1 ? 's' : ''} selected
          </span>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setSelectedIds([])}
              className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
            >
              Clear
            </button>
            <button
              onClick={() => setDeleteTarget({ type: 'bulk', ids: selectedIds })}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-semibold transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Delete Selected</span>
            </button>
          </div>
        </div>
      )}

      {/* Product Table */}
      <div className="rounded-2xl bg-slate-900 border border-slate-800 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="bg-slate-950/60 border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider text-[11px]">
                <th className="py-3.5 px-4 w-10">
                  <input
                    type="checkbox"
                    checked={allVisibleSelected}
                    onChange={toggleSelectAll}
                    disabled={visibleIds.length === 0}
                    className="rounded border-slate-700 bg-slate-900 accent-brand-500 cursor-pointer"
                    title="Select all visible products"
                  />
                </th>
                <th className="py-3.5 px-3">
                  <button onClick={() => toggleSort('name')} className="inline-flex items-center gap-1 hover:text-white transition-colors">
                    <span>Product Details</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3">Category</th>
                <th className="py-3.5 px-3">
                  <button onClick={() => toggleSort('stock')} className="inline-flex items-center gap-1 hover:text-white transition-colors">
                    <span>Units in Stock</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3">
                  <button onClick={() => toggleSort('costPrice')} className="inline-flex items-center gap-1 hover:text-white transition-colors">
                    <span>Your Cost</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3">
                  <button onClick={() => toggleSort('currentPrice')} className="inline-flex items-center gap-1 hover:text-white transition-colors">
                    <span>Selling Price</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3">
                  <button onClick={() => toggleSort('margin')} className="inline-flex items-center gap-1 hover:text-white transition-colors">
                    <span>Profit Margin</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-3">Stock Status</th>
                <th className="py-3.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60 font-sans">
              {filteredAndSortedProducts.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-slate-400">
                    {products.length === 0 ? (
                      <div className="space-y-3">
                        <p className="text-sm font-semibold text-slate-200">Your inventory is empty</p>
                        <p className="text-xs text-slate-400">Add your first product or bulk-import a CSV file to start tracking stock, margins, and competitor prices.</p>
                        <button
                          onClick={openAddModal}
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold transition-colors"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>Add First Product</span>
                        </button>
                      </div>
                    ) : (
                      'No products found matching your search or filter.'
                    )}
                  </td>
                </tr>
              ) : (
                filteredAndSortedProducts.map((p) => {
                  const pid = getProductId(p);
                  const marginPct = p.currentPrice > 0
                    ? (((p.currentPrice - p.costPrice) / p.currentPrice) * 100).toFixed(0)
                    : '0';
                  const isLow = p.stock > 0 && p.stock <= p.lowStockThreshold;
                  const isOut = p.stock === 0;
                  const isChecked = selectedIds.includes(pid);

                  return (
                    <tr key={pid} className={`hover:bg-slate-800/40 transition-colors ${isChecked ? 'bg-brand-950/20' : ''}`}>
                      {/* Checkbox */}
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleRowSelect(pid)}
                          className="rounded border-slate-700 bg-slate-900 accent-brand-500 cursor-pointer"
                        />
                      </td>

                      {/* Product Name & Code */}
                      <td className="py-3.5 px-3">
                        <div className="font-semibold text-slate-200 line-clamp-1 max-w-xs">{p.name}</div>
                        <div className="flex items-center gap-2 mt-0.5">
                          <span className="text-[10px] text-slate-400 font-mono">Code: {p.sku}</span>
                          <span className="text-slate-600">•</span>
                          <span className="text-[10px] text-amber-400 font-semibold">★ {p.rating} ({p.reviewCount} reviews)</span>
                        </div>
                      </td>

                      {/* Category */}
                      <td className="py-3.5 px-3">
                        <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 text-[11px] whitespace-nowrap">
                          {p.category}
                        </span>
                      </td>

                      {/* Stock Units (Quick +/- & Click to edit) */}
                      <td className="py-3.5 px-3">
                        {editingStockId === pid ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              min="0"
                              value={tempStock}
                              onChange={(e) => setTempStock(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleStockSave(pid);
                                if (e.key === 'Escape') setEditingStockId(null);
                              }}
                              className="w-16 bg-slate-950 border border-brand-500 rounded px-2 py-1 text-xs text-white"
                              autoFocus
                            />
                            <button onClick={() => handleStockSave(pid)} className="p-1 text-emerald-400 hover:text-emerald-300" title="Save stock">
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => setEditingStockId(null)} className="p-1 text-slate-400 hover:text-slate-300" title="Cancel">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div className="flex items-center gap-1.5 group">
                            <button
                              onClick={() => updateProductStock(pid, Math.max(0, p.stock - 1))}
                              disabled={p.stock <= 0}
                              className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity disabled:opacity-30"
                              title="Decrease stock by 1"
                            >
                              -
                            </button>
                            <div
                              onClick={() => {
                                setEditingStockId(pid);
                                setTempStock(p.stock);
                              }}
                              className="flex items-center gap-1 cursor-pointer px-1"
                              title="Click to edit stock"
                            >
                              <span className="font-bold text-slate-200 text-sm">{p.stock}</span>
                              <Edit3 className="w-3 h-3 text-slate-600 group-hover:text-slate-400" />
                            </div>
                            <button
                              onClick={() => updateProductStock(pid, p.stock + 1)}
                              className="w-5 h-5 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                              title="Increase stock by 1"
                            >
                              +
                            </button>
                          </div>
                        )}
                      </td>

                      {/* Buying Cost */}
                      <td className="py-3.5 px-3 text-slate-400 font-mono">
                        ₹{p.costPrice.toFixed(2)}
                      </td>

                      {/* Selling Price (Click to edit) */}
                      <td className="py-3.5 px-3">
                        {editingPriceId === pid ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="number"
                              step="0.01"
                              min="0.01"
                              value={tempPrice}
                              onChange={(e) => setTempPrice(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handlePriceSave(pid);
                                if (e.key === 'Escape') setEditingPriceId(null);
                              }}
                              className="w-20 bg-slate-950 border border-brand-500 rounded px-2 py-1 text-xs text-white"
                              autoFocus
                            />
                            <button onClick={() => handlePriceSave(pid)} className="p-1 text-emerald-400 hover:text-emerald-300" title="Save price">
                              <Check className="w-3.5 h-3.5" />
                            </button>
                            <button onClick={() => setEditingPriceId(null)} className="p-1 text-slate-400 hover:text-slate-300" title="Cancel">
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <div
                            onClick={() => {
                              setEditingPriceId(pid);
                              setTempPrice(p.currentPrice);
                            }}
                            className="flex items-center gap-1.5 cursor-pointer group font-mono"
                            title="Click to edit price"
                          >
                            <span className="font-bold text-white text-sm">₹{p.currentPrice.toFixed(2)}</span>
                            <Edit3 className="w-3 h-3 text-slate-600 group-hover:text-slate-400" />
                          </div>
                        )}
                      </td>

                      {/* Profit Margin */}
                      <td className={`py-3.5 px-3 font-semibold whitespace-nowrap ${Number(marginPct) >= 20 ? 'text-emerald-400' : 'text-amber-400'}`}>
                        {marginPct}% profit
                      </td>

                      {/* Stock Health */}
                      <td className="py-3.5 px-3">
                        {isOut ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 whitespace-nowrap">
                            <XCircle className="w-3 h-3" />
                            Sold Out
                          </span>
                        ) : isLow ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-400 border border-amber-500/20 whitespace-nowrap">
                            <AlertTriangle className="w-3 h-3" />
                            Low ({p.stock} left)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 whitespace-nowrap">
                            <CheckCircle2 className="w-3 h-3" />
                            In Stock
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white transition-colors"
                            title="Edit product details"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setDeleteTarget({ type: 'single', product: p })}
                            className="p-1.5 rounded-lg bg-slate-800 hover:bg-rose-600/20 text-slate-400 hover:text-rose-400 border border-transparent hover:border-rose-500/30 transition-colors"
                            title="Delete product"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => {
                              setSelectedProductId(pid);
                              setActiveTab('competitors');
                            }}
                            className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium transition-colors"
                          >
                            Competitors
                          </button>
                          <button
                            onClick={() => {
                              setSelectedProductId(pid);
                              setActiveTab('forecast');
                            }}
                            className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold shadow-sm transition-all"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Forecast</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add / Edit Product Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <h3 className="font-bold text-base text-white flex items-center gap-2">
                {editingProductId ? (
                  <Pencil className="w-4 h-4 text-brand-400" />
                ) : (
                  <Plus className="w-4 h-4 text-brand-400" />
                )}
                <span>{editingProductId ? 'Edit Product Details' : 'Add New Product'}</span>
              </h3>
              <button
                onClick={() => setIsModalOpen(false)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleFormSubmit} className="space-y-3.5 text-xs">
              <div className="relative">
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-slate-300 font-medium">
                    Exact Amazon Product Title / Name *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowKeyInput(prev => !prev)}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border transition-colors ${
                      serpKeyInput.trim()
                        ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                        : 'bg-slate-800 text-slate-300 border-slate-700 hover:border-amber-500/40'
                    }`}
                    title="Configure SerpApi key for live Amazon listings"
                  >
                    <Key className="w-2.5 h-2.5 text-amber-400" />
                    <span>{serpKeyInput.trim() ? 'Live Amazon Active' : 'Connect Live Key'}</span>
                  </button>
                </div>

                {showKeyInput && (
                  <div className="mb-2 p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center gap-2">
                    <input
                      type="text"
                      value={serpKeyInput}
                      onChange={(e) => setSerpKeyInput(e.target.value)}
                      placeholder="Paste SerpApi key for live Amazon stream..."
                      className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-2.5 py-1.5 text-[11px] text-white placeholder-slate-500 focus:outline-none focus:ring-1 focus:ring-brand-500"
                    />
                    <button
                      type="button"
                      onClick={handleSaveSerpKey}
                      className="px-2.5 py-1.5 rounded-lg bg-brand-600 hover:bg-brand-500 text-white text-[11px] font-semibold"
                    >
                      Save
                    </button>
                  </div>
                )}

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    required
                    placeholder="Type product name to get Amazon suggestions (e.g. Sony WH-1000XM5)..."
                    value={formData.name}
                    onFocus={() => {
                      if (amazonSuggestions.length > 0) setShowSuggestions(true);
                    }}
                    onChange={(e) => {
                      setSelectedAmazonPreview(null);
                      setFormData({ ...formData, name: e.target.value });
                    }}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg pl-8 pr-8 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                  {isSuggestingAmazon && (
                    <Loader2 className="w-3.5 h-3.5 text-brand-400 animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
                  )}
                </div>

                {/* Real-Time Amazon Product Suggestions Dropdown */}
                {showSuggestions && amazonSuggestions.length > 0 && (
                  <div className="absolute z-30 left-0 right-0 mt-1.5 rounded-xl bg-slate-950 border border-slate-700 shadow-2xl overflow-hidden max-h-64 overflow-y-auto">
                    <div className="px-3 py-1.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between text-[10px]">
                      <span className="font-semibold text-amber-400 uppercase tracking-wider">
                        Amazon Product Suggestions
                      </span>
                      <span className="text-slate-400">
                        {suggestionMode === 'live' ? '● Live Amazon' : '⚡ Amazon Catalog'}
                      </span>
                    </div>
                    {amazonSuggestions.map((item, idx) => (
                      <button
                        type="button"
                        key={`${item.asin || 'amz'}-${idx}`}
                        onClick={() => handleSelectAmazonSuggestion(item)}
                        className="w-full text-left px-3 py-2.5 hover:bg-slate-900 border-b border-slate-800/60 last:border-b-0 flex items-center gap-3 transition-colors"
                      >
                        <img
                          src={item.thumbnail}
                          alt={item.title}
                          className="w-9 h-9 rounded-lg object-contain bg-slate-900 border border-slate-800 shrink-0"
                          onError={(e) => {
                            e.target.style.display = 'none';
                          }}
                        />
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-semibold text-slate-100 line-clamp-1">
                            {item.title}
                          </div>
                          <div className="flex items-center gap-2 text-[10px] text-slate-400 mt-0.5">
                            <span className="text-emerald-400 font-bold">
                              {item.priceRaw || (item.price ? `₹${item.price}` : 'Amazon')}
                            </span>
                            <span>•</span>
                            <span className="inline-flex items-center gap-0.5 text-amber-400">
                              <Star className="w-2.5 h-2.5 fill-amber-400" />
                              {item.rating}
                            </span>
                            <span>({Number(item.reviews || 0).toLocaleString('en-IN')})</span>
                            {item.asin && (
                              <>
                                <span>•</span>
                                <span className="font-mono">{item.asin}</span>
                              </>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                {selectedAmazonPreview && (
                  <div className="mt-1.5 px-2.5 py-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-[11px] text-emerald-300 flex items-center justify-between">
                    <span>
                      Amazon Competitor Price set: {selectedAmazonPreview.priceRaw || `₹${selectedAmazonPreview.price}`}
                    </span>
                    <span className="font-mono text-[10px] text-emerald-400">{selectedAmazonPreview.asin}</span>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Product ID / SKU</label>
                  <input
                    type="text"
                    placeholder="e.g. AUDIO-99"
                    value={formData.sku}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 uppercase focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Category</label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  >
                    {CATEGORIES.map(c => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Your Buying Cost (₹) *</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="1200.00"
                    value={formData.costPrice}
                    onChange={(e) => setFormData({ ...formData, costPrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Current Selling Price (₹)</label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="2499.00"
                    value={formData.currentPrice}
                    onChange={(e) => setFormData({ ...formData, currentPrice: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
              </div>

              {previewCost > 0 && (
                <div className="p-2.5 rounded-xl bg-slate-950 border border-slate-800 flex items-center justify-between text-[11px]">
                  <span className="text-slate-400">Estimated Unit Margin:</span>
                  <span className={`font-bold ${previewProfit >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
                    ₹{previewProfit.toFixed(2)} ({previewMarginPct}%)
                  </span>
                </div>
              )}

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Stock Count</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="50"
                    value={formData.stock}
                    onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">Low Stock Limit</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="20"
                    value={formData.lowStockThreshold}
                    onChange={(e) => setFormData({ ...formData, lowStockThreshold: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
                <div>
                  <label className="block text-slate-300 font-medium mb-1">30-Day Sales</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="0"
                    value={formData.salesLast30Days}
                    onChange={(e) => setFormData({ ...formData, salesLast30Days: e.target.value })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-slate-200 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                  />
                </div>
              </div>

              <div>
                <label className="block text-slate-300 font-medium mb-1.5">Marketplace</label>
                <div className="py-1.5 px-3 rounded-lg border font-semibold bg-brand-600/20 text-brand-300 border-brand-500/40 inline-block">
                  Amazon
                </div>
              </div>

              <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingForm}
                  className="flex items-center gap-2 px-4 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white font-semibold shadow-lg shadow-brand-600/30 transition-all disabled:opacity-50"
                >
                  {isSubmittingForm && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                  <span>{editingProductId ? 'Update Product' : 'Save Product'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white">
                  {deleteTarget.type === 'bulk'
                    ? `Delete ${deleteTarget.ids.length} Selected Products?`
                    : 'Delete Product?'}
                </h3>
                <p className="text-xs text-slate-400">
                  This removes the item, its competitor listings, and price history.
                </p>
              </div>
            </div>

            {deleteTarget.type === 'single' && (
              <div className="p-3 rounded-xl bg-slate-950 border border-slate-800 text-xs">
                <div className="font-semibold text-white">{deleteTarget.product.name}</div>
                <div className="text-slate-400 font-mono mt-0.5">SKU: {deleteTarget.product.sku}</div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDelete}
                disabled={isDeleting}
                className="flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold transition-colors disabled:opacity-50"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Permanently</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Bulk CSV Import Modal */}
      {isImportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-white">Bulk Import Products</h3>
                  <p className="text-xs text-slate-400">Import multiple products at once via CSV into MongoDB Atlas</p>
                </div>
              </div>
              <button
                onClick={() => setIsImportModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl bg-slate-950/70 border border-slate-800 text-xs text-slate-300">
                <div>
                  <span className="font-semibold text-slate-200 block mb-0.5">Need a starting template?</span>
                  <span className="text-[11px] text-slate-400">Columns: Product Code, Name, Category, Buying Cost, Price, Stock</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImportCsvText(SAMPLE_CSV_TEMPLATE);
                    setImportError(null);
                  }}
                  className="px-3 py-1.5 rounded-lg bg-brand-600/20 hover:bg-brand-600/30 text-brand-300 border border-brand-500/30 text-xs font-semibold whitespace-nowrap transition-colors"
                >
                  Load Sample Template
                </button>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Option 1: Upload a .CSV File
                </label>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-slate-400 file:mr-3 file:py-2 file:px-3 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-slate-800 file:text-brand-300 hover:file:bg-slate-700 cursor-pointer"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-slate-300">
                    Option 2: Or Paste CSV / Excel Data Below
                  </label>
                  {importCsvText.trim().split(/\r?\n/).length > 1 && (
                    <span className="text-[11px] text-emerald-400 font-medium">
                      ~{importCsvText.trim().split(/\r?\n/).length - 1} items detected
                    </span>
                  )}
                </div>
                <textarea
                  rows={6}
                  value={importCsvText}
                  onChange={(e) => {
                    setImportCsvText(e.target.value);
                    setImportError(null);
                  }}
                  placeholder="Product Code,Product Name,Category,Buying Cost,Current Selling Price,Stock Count,Low Stock Limit..."
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-3 text-xs font-mono text-slate-200 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-brand-500/50"
                />
              </div>

              {importError && (
                <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{importError}</span>
                </div>
              )}

              {importSuccess && (
                <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{importSuccess}</span>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-800">
                <button
                  type="button"
                  onClick={() => setIsImportModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleBulkImport}
                  disabled={isImporting || !importCsvText.trim()}
                  className="flex items-center gap-2 px-5 py-2 rounded-xl bg-brand-600 hover:bg-brand-500 text-white text-xs font-semibold shadow-lg shadow-brand-600/30 transition-all disabled:opacity-50"
                >
                  {isImporting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Importing to MongoDB...</span>
                    </>
                  ) : (
                    <>
                      <UploadCloud className="w-4 h-4" />
                      <span>Import Products</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
