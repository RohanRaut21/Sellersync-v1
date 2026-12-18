import axios from 'axios';

/**
 * Curated high-fidelity Amazon datasets for demo/fallback mode
 */
const DEMO_AMAZON_CATALOG = [
  // Smartphones & Electronics
  {
    keywords: ['phone', 'oneplus', 'mobile', 'nord', 'smartphone', 'android', 'samsung', 'galaxy'],
    categoryHint: 'Smartphones & Accessories',
    items: [
      {
        asin: 'B0BY8JZ22K',
        title: 'OnePlus Nord CE 3 Lite 5G (Pastel Lime, 8GB RAM, 128GB Storage)',
        price: 17999,
        priceRaw: '₹17,999',
        currency: 'INR',
        rating: 4.2,
        reviews: 18450,
        isPrime: true,
        delivery: 'FREE delivery Tomorrow, 2 PM - 6 PM',
        thumbnail: 'https://images.unsplash.com/photo-1598327105666-5b89351aff97?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      },
      {
        asin: 'B0C7JLL82F',
        title: 'OnePlus 12R (Iron Gray, 16GB RAM, 256GB Storage) | 120Hz ProXDR Display',
        price: 39999,
        priceRaw: '₹39,999',
        currency: 'INR',
        rating: 4.5,
        reviews: 6210,
        isPrime: true,
        delivery: 'FREE Next-Day Delivery with Prime',
        thumbnail: 'https://images.unsplash.com/photo-1511707171634-5f897ff02aa9?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      },
      {
        asin: 'B0BDJH5699',
        title: 'Samsung Galaxy A54 5G (Awesome Graphite, 128GB) | Nightography Camera',
        price: 28999,
        priceRaw: '₹28,999',
        currency: 'INR',
        rating: 4.3,
        reviews: 9840,
        isPrime: false,
        delivery: 'Standard Delivery within 2 days',
        thumbnail: 'https://images.unsplash.com/photo-1610945415295-d9bbf067e59c?w=300&auto=format&fit=crop&q=80',
        badge: null
      }
    ]
  },
  // Audio & Headphones
  {
    keywords: ['earbuds', 'headphone', 'headphones', 'audio', 'sony', 'wireless', 'bluetooth', 'earphone', 'boat'],
    categoryHint: 'Electronics',
    items: [
      {
        asin: 'B09XS7JWHH',
        title: 'Sony WH-1000XM5 Wireless Industry Leading Noise Canceling Headphones',
        price: 29990,
        priceRaw: '₹29,990',
        currency: 'INR',
        rating: 4.6,
        reviews: 14200,
        isPrime: true,
        delivery: 'FREE One-Day Prime Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1505740420928-5e560c06d30e?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      },
      {
        asin: 'B0BYR48F7G',
        title: 'OnePlus Buds Pro 2 Wireless Earbuds with Dual Drivers & Spatial Audio',
        price: 9999,
        priceRaw: '₹9,999',
        currency: 'INR',
        rating: 4.3,
        reviews: 4520,
        isPrime: true,
        delivery: 'FREE delivery by 8 PM Tomorrow',
        thumbnail: 'https://images.unsplash.com/photo-1590658268037-6bf12165a8df?w=300&auto=format&fit=crop&q=80',
        badge: 'Deal of the Day'
      },
      {
        asin: 'B08G8Y5C8B',
        title: 'boAt Rockerz 450 Bluetooth On Ear Headphones with Mic (Matte Black)',
        price: 1499,
        priceRaw: '₹1,499',
        currency: 'INR',
        rating: 4.1,
        reviews: 84300,
        isPrime: true,
        delivery: 'FREE Delivery with Prime',
        thumbnail: 'https://images.unsplash.com/photo-1484704849700-f032a568e944?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      }
    ]
  },
  // Smartwatches & Wearables
  {
    keywords: ['watch', 'smartwatch', 'apple', 'fitness', 'tracker', 'wearable', 'noise'],
    categoryHint: 'Watches & Eyewear',
    items: [
      {
        asin: 'B0CHX3L3R6',
        title: 'Apple Watch Series 9 [GPS 45mm] Smartwatch with Midnight Aluminum Case',
        price: 41900,
        priceRaw: '₹41,900',
        currency: 'INR',
        rating: 4.7,
        reviews: 11980,
        isPrime: true,
        delivery: 'FREE Next-Day Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      },
      {
        asin: 'B09N3P9N1Z',
        title: 'Noise ColorFit Pulse Grand Smart Watch with 1.69" HD Display & 60 Sports Modes',
        price: 1799,
        priceRaw: '₹1,799',
        currency: 'INR',
        rating: 4.0,
        reviews: 58200,
        isPrime: true,
        delivery: 'FREE Delivery Tomorrow',
        thumbnail: 'https://images.unsplash.com/photo-1508685096489-7aacd43bd3b1?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      }
    ]
  },
  // Shoes & Apparel
  {
    keywords: ['shoe', 'shoes', 'running', 'nike', 'pegasus', 'sneaker', 'sport', 'puma', 'adidas', 'socks'],
    categoryHint: 'Apparel & Fashion',
    items: [
      {
        asin: 'B0C5R9KM87',
        title: 'Nike Air Zoom Pegasus 40 Mens Road Running Shoes',
        price: 10795,
        priceRaw: '₹10,795',
        currency: 'INR',
        rating: 4.5,
        reviews: 3200,
        isPrime: true,
        delivery: 'FREE Prime Shipping',
        thumbnail: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      },
      {
        asin: 'B0B8Y187Q2',
        title: 'Puma Mens Tazon 6 Fracture Running Shoe (Black/Silver)',
        price: 4499,
        priceRaw: '₹4,499',
        currency: 'INR',
        rating: 4.4,
        reviews: 18230,
        isPrime: true,
        delivery: 'FREE Delivery Tomorrow with Prime',
        thumbnail: 'https://images.unsplash.com/photo-1584735935682-2f2b69dff9d2?w=300&auto=format&fit=crop&q=80',
        badge: null
      }
    ]
  },
  // Home & Kitchen
  {
    keywords: ['kettle', 'tumbler', 'bottle', 'prestige', 'milton', 'kitchen', 'coffee', 'cooker', 'pan', 'steel'],
    categoryHint: 'Home & Kitchen',
    items: [
      {
        asin: 'B07WHS23P1',
        title: 'Prestige PKOSS 1.5 Litre Electric Kettle (1500W, Stainless Steel)',
        price: 699,
        priceRaw: '₹699',
        currency: 'INR',
        rating: 4.2,
        reviews: 46200,
        isPrime: true,
        delivery: 'FREE Delivery Tomorrow with Prime',
        thumbnail: 'https://images.unsplash.com/photo-1517668808822-9ebb02f2a0e6?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      },
      {
        asin: 'B08L5V8N1M',
        title: 'Milton Thermosteel Flip Lid Flask 1000ml Stainless Steel Bottle',
        price: 949,
        priceRaw: '₹949',
        currency: 'INR',
        rating: 4.4,
        reviews: 31800,
        isPrime: true,
        delivery: 'FREE One-Day Prime Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1602143407151-7111542de6e8?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      },
      {
        asin: 'B09K4M7X2P',
        title: 'Borosil Hydra Trek Stainless Steel Vacuum Insulated Tumbler 500ml',
        price: 1299,
        priceRaw: '₹1,299',
        currency: 'INR',
        rating: 4.3,
        reviews: 4120,
        isPrime: true,
        delivery: 'FREE Delivery Tomorrow',
        thumbnail: 'https://images.unsplash.com/photo-1514228742587-6b1558fcca3d?w=300&auto=format&fit=crop&q=80',
        badge: null
      }
    ]
  },
  // Beauty & Personal Care
  {
    keywords: ['serum', 'face', 'minimalist', 'mamaearth', 'skincare', 'cream', 'cleanser', 'cetaphil', 'sunscreen', 'beauty'],
    categoryHint: 'Beauty & Personal Care',
    items: [
      {
        asin: 'B08F9P2M3K',
        title: 'Minimalist 10% Niacinamide Face Serum with Zinc (30ml)',
        price: 569,
        priceRaw: '₹569',
        currency: 'INR',
        rating: 4.3,
        reviews: 28900,
        isPrime: true,
        delivery: 'FREE Delivery Tomorrow with Prime',
        thumbnail: 'https://images.unsplash.com/photo-1620916566398-39f1143ab7be?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      },
      {
        asin: 'B07K8X4L9N',
        title: 'Cetaphil Gentle Skin Cleanser Hydrating Face Wash (250ml)',
        price: 649,
        priceRaw: '₹649',
        currency: 'INR',
        rating: 4.5,
        reviews: 39400,
        isPrime: true,
        delivery: 'FREE One-Day Prime Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1556228720-195a672e8a03?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      }
    ]
  },
  // Fitness & Sports
  {
    keywords: ['dumbbell', 'resistance', 'band', 'yoga', 'mat', 'protein', 'whey', 'fitness', 'boldfit', 'gym'],
    categoryHint: 'Fitness & Sports',
    items: [
      {
        asin: 'B08P5L9W2Q',
        title: 'Boldfit Heavy Resistance Exercise Bands Set for Home Workout (5 Levels)',
        price: 699,
        priceRaw: '₹699',
        currency: 'INR',
        rating: 4.3,
        reviews: 19400,
        isPrime: true,
        delivery: 'FREE Delivery Tomorrow with Prime',
        thumbnail: 'https://images.unsplash.com/photo-1598289431512-b97b0917affc?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      },
      {
        asin: 'B07G5V3N8Y',
        title: 'Optimum Nutrition (ON) Gold Standard 100% Whey Protein Powder (2 lbs)',
        price: 2999,
        priceRaw: '₹2,999',
        currency: 'INR',
        rating: 4.5,
        reviews: 52100,
        isPrime: true,
        delivery: 'FREE Next-Day Prime Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1593095948071-474c5cc2989d?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      }
    ]
  },
  // Electronics - Cameras & Peripherals
  {
    keywords: ['webcam', 'camera', 'logitech', 'mouse', 'keyboard', 'laptop', 'monitor', 'ssd', 'sandisk'],
    categoryHint: 'Electronics',
    items: [
      {
        asin: 'B006JH8T3S',
        title: 'Logitech C920 HD Pro Webcam, Full HD 1080p with Dual Microphones',
        price: 6495,
        priceRaw: '₹6,495',
        currency: 'INR',
        rating: 4.5,
        reviews: 16800,
        isPrime: true,
        delivery: 'FREE Next-Day Prime Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1587826080692-f439cd0b70da?w=300&auto=format&fit=crop&q=80',
        badge: 'Amazon\'s Choice'
      },
      {
        asin: 'B087LXCTFJ',
        title: 'Logitech MX Master 3S Wireless Performance Mouse (Graphite)',
        price: 8995,
        priceRaw: '₹8,995',
        currency: 'INR',
        rating: 4.6,
        reviews: 9420,
        isPrime: true,
        delivery: 'FREE One-Day Prime Delivery',
        thumbnail: 'https://images.unsplash.com/photo-1527864550417-7fd91fc51a46?w=300&auto=format&fit=crop&q=80',
        badge: 'Best Seller'
      }
    ]
  }
];

/**
 * Generate synthetic realistic Amazon items for arbitrary queries in demo mode
 */
const generateDynamicAmazonDemo = (query, domain) => {
  const baseCurrency = 'INR';
  const symbol = '₹';
  const multiplier = 80;

  const basePrice1 = Math.round((29.99 + (Math.abs(hashString(query) % 70))) * multiplier);
  const basePrice2 = Math.round((basePrice1 * 1.35));
  const basePrice3 = Math.round((basePrice1 * 0.78));

  return [
    {
      position: 1,
      asin: `B0${Math.abs(hashString(query + '1')).toString(36).substring(0, 8).toUpperCase()}`,
      title: `${capitalize(query)} - Top Rated Commercial Edition with Fast Sync`,
      price: basePrice1,
      priceRaw: `${symbol}${basePrice1.toLocaleString()}`,
      currency: baseCurrency,
      rating: 4.4,
      reviews: 3420,
      isPrime: true,
      delivery: 'FREE Next-Day Prime Delivery',
      thumbnail: 'https://images.unsplash.com/photo-1526170375885-4d8ecf77b99f?w=300&auto=format&fit=crop&q=80',
      badge: 'Best Seller',
      link: `https://www.${domain || 'amazon.com'}/s?k=${encodeURIComponent(query)}`
    },
    {
      position: 2,
      asin: `B0${Math.abs(hashString(query + '2')).toString(36).substring(0, 8).toUpperCase()}`,
      title: `${capitalize(query)} Pro Max - Premium Heavy Duty Bundle`,
      price: basePrice2,
      priceRaw: `${symbol}${basePrice2.toLocaleString()}`,
      currency: baseCurrency,
      rating: 4.6,
      reviews: 1890,
      isPrime: true,
      delivery: 'FREE Two-Day Delivery',
      thumbnail: 'https://images.unsplash.com/photo-1546868871-7041f2a55e12?w=300&auto=format&fit=crop&q=80',
      badge: 'Amazon\'s Choice',
      link: `https://www.${domain || 'amazon.com'}/s?k=${encodeURIComponent(query)}`
    },
    {
      position: 3,
      asin: `B0${Math.abs(hashString(query + '3')).toString(36).substring(0, 8).toUpperCase()}`,
      title: `Value Choice ${capitalize(query)} - Compact Model (Pack of 2)`,
      price: basePrice3,
      priceRaw: `${symbol}${basePrice3.toLocaleString()}`,
      currency: baseCurrency,
      rating: 4.1,
      reviews: 840,
      isPrime: false,
      delivery: 'Standard Delivery (2-3 business days)',
      thumbnail: 'https://images.unsplash.com/photo-1583394838336-acd977736f90?w=300&auto=format&fit=crop&q=80',
      badge: null,
      link: `https://www.${domain || 'amazon.com'}/s?k=${encodeURIComponent(query)}`
    }
  ];
};

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}

function capitalize(str) {
  if (!str) return 'Product';
  return str.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
}

/**
 * Filter out sponsored ads and specifically unwanted persistent tracking ad cards
 */
export const isUnwantedOrSponsoredAmazonItem = (item) => {
  if (!item) return true;

  // 1. Sponsored flags
  if (item.sponsored || item.is_sponsored || item.is_ad) {
    return true;
  }

  // 2. Tracking click ad links
  const link = (item.link || '').toLowerCase();
  if (
    link.includes('/sspa/click') || 
    link.includes('sspa') || 
    link.includes('sp_atf') || 
    link.includes('sp_csd') ||
    link.includes('ref=sr_1_2_sspa')
  ) {
    return true;
  }

  // 3. Exact ASIN blacklist for persistent Amazon ads
  const asin = (item.asin || '').toUpperCase();
  if (asin === 'B0F6VB8K86') {
    return true;
  }

  // 4. Title blacklist patterns
  const title = (item.title || '').toLowerCase();
  if (
    title.includes('dark edition 35 l') ||
    title.includes('fits 15.6 inch laptop | padded shoulder straps') ||
    title.includes('wildcraft-backpack') ||
    (title.includes('wildcraft') && title.includes('35 l')) ||
    (title.includes('laptop backpack') && title.includes('anti-theft') && title.includes('dark black'))
  ) {
    return true;
  }

  return false;
};

/**
 * Main service to search Amazon real-time via SerpApi with automated fallback
 */
export const searchAmazonProducts = async ({ query, domain = 'amazon.in', apiKey = null, page = 1 }) => {
  const cleanQuery = (query || '').trim();
  if (!cleanQuery) {
    throw new Error('Query parameter is required for Amazon search');
  }

  const envApiKey = (process.env.SERPAPI_API_KEY || '').trim();
  const passedApiKey = (apiKey || '').trim();
  const isValidCandidate = (k) => Boolean(k && k !== 'DEMO_KEY' && k !== 'YOUR_SERPAPI_KEY');

  const candidateKeys = [];
  if (isValidCandidate(passedApiKey)) {
    candidateKeys.push({ key: passedApiKey, origin: 'client' });
  }
  if (isValidCandidate(envApiKey) && envApiKey !== passedApiKey) {
    candidateKeys.push({ key: envApiKey, origin: 'env' });
  }

  let effectiveApiKey = candidateKeys[0]?.key || '';
  let clientKeyFailed = false;

  // Support both 64-char hex SerpApi keys (serpapi.com) and SearchApi.io tokens (searchapi.io)
  for (const candidate of candidateKeys) {
    const activeKey = candidate.key;
    const isSerpApiHex = /^[0-9a-f]{64}$/i.test(activeKey);
    const provider = isSerpApiHex ? 'serpapi' : 'searchapi';
    try {
      console.log(`[MarketSearch:${provider}] Initiating live Amazon search for: "${cleanQuery}" on ${domain}...`);
      const response = isSerpApiHex
        ? await axios.get('https://serpapi.com/search.json', {
            params: {
              engine: 'amazon',
              k: cleanQuery,
              amazon_domain: domain,
              page: page || 1,
              api_key: activeKey
            },
            timeout: 12000
          })
        : await axios.get('https://www.searchapi.io/api/v1/search', {
            params: {
              engine: 'amazon_search',
              q: cleanQuery,
              amazon_domain: domain,
              page: page || 1,
              api_key: activeKey
            },
            timeout: 12000
          });

      const organicResults = response.data.organic_results || [];

      // Filter out sponsored and blacklisted items
      const cleanOrganic = organicResults.filter(item => !isUnwantedOrSponsoredAmazonItem(item));

      if (cleanOrganic.length > 0) {
        const formatted = cleanOrganic.slice(0, 12).map((item, index) => {
          let priceNum = 0;
          let priceStr = '';

          if (typeof item.price === 'object' && item.price !== null) {
            priceNum = Number(item.price.value) || 0;
            priceStr = item.price.raw || `${item.price.symbol || '₹'}${priceNum.toFixed(2)}`;
          } else if (typeof item.price === 'string') {
            priceStr = item.price;
            priceNum = parseFloat(item.price.replace(/[^0-9.]/g, '')) || 0;
          } else if (typeof item.price === 'number') {
            priceNum = item.price;
            priceStr = `₹${item.price.toFixed(2)}`;
          } else if (item.extracted_price) {
            priceNum = Number(item.extracted_price) || 0;
            priceStr = `₹${priceNum.toFixed(2)}`;
          }

          const normalizeText = (val, fallback = '') => {
            if (Array.isArray(val)) {
              const joined = val.map(v => String(v ?? '').trim()).filter(Boolean).join(' • ');
              return joined || fallback;
            }
            if (val && typeof val === 'object') {
              return String(val.text || val.raw || val.label || fallback).trim() || fallback;
            }
            const str = String(val ?? '').trim();
            return str || fallback;
          };

          const rawAvailText = normalizeText(item.availability || item.stock_status, '');
          const rawAvailLower = rawAvailText.toLowerCase();
          const stockStatus =
            rawAvailLower.includes('out of stock') || rawAvailLower.includes('unavailable')
              ? 'Out of Stock'
              : rawAvailLower.includes('left in stock') || rawAvailLower.includes('low stock')
              ? rawAvailText
              : 'In Stock';

          const deliveryInput =
            item.delivery ||
            [item.fulfillment?.fastest_delivery?.text, item.fulfillment?.standard_delivery?.text].filter(Boolean);

          return {
            position: item.position || index + 1,
            asin: item.asin || `B0${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
            title: normalizeText(item.title, 'Amazon Product'),
            link: item.link || `https://www.${domain}/dp/${item.asin}`,
            thumbnail: item.thumbnail || 'https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=300&auto=format&fit=crop&q=80',
            price: priceNum,
            priceRaw: priceStr || (priceNum ? `₹${priceNum.toFixed(2)}` : 'Check on Amazon'),
            currency: item.price?.currency || 'INR',
            rating: Number(item.rating) > 0 ? Number(item.rating) : 4.2,
            reviews: Number(item.ratings_total || item.reviews) || 0,
            isPrime: Boolean(item.prime || item.is_prime || item.fulfillment?.is_prime),
            delivery: normalizeText(deliveryInput, 'Prime Delivery Available'),
            stockStatus,
            badge: item.badge ? normalizeText(item.badge, null) : null,
            source: provider === 'searchapi' ? 'searchapi_live' : 'serpapi_live'
          };
        });

        return {
          success: true,
          mode: 'live',
          source: provider === 'searchapi' ? 'searchapi_live' : 'serpapi_live',
          staleClientKey: clientKeyFailed && candidate.origin === 'env',
          query: cleanQuery,
          domain,
          totalResults: response.data.search_information?.total_results || formatted.length,
          resultsCount: formatted.length,
          results: formatted,
          message: `Live data streamed from Amazon (${domain})`
        };
      }
    } catch (serpError) {
      if (candidate.origin === 'client') {
        clientKeyFailed = true;
      }
      console.warn(`[MarketSearch:${provider}] Live call failed (${serpError.response?.status || serpError.message}). Trying next option.`);
    }
  }

  // Fallback mode: score and match items from curated catalog by title/keyword overlap
  const lowerQuery = cleanQuery.toLowerCase();
  const queryTokens = lowerQuery.split(/\s+/).filter(t => t.length >= 2);
  const scoredItems = [];

  for (const cat of DEMO_AMAZON_CATALOG) {
    const keywordBoost = cat.keywords.some(kw => lowerQuery.includes(kw) || queryTokens.includes(kw)) ? 2 : 0;
    for (const item of cat.items) {
      if (isUnwantedOrSponsoredAmazonItem(item)) continue;
      const titleLower = item.title.toLowerCase();
      let tokenMatches = 0;
      for (const tok of queryTokens) {
        if (titleLower.includes(tok)) tokenMatches += 3;
      }
      const score = tokenMatches + keywordBoost;
      if (score > 0) {
        scoredItems.push({ item, categoryHint: cat.categoryHint || 'General', score });
      }
    }
  }

  // Also match against category's Electronics/Fitness keywords if needed
  const hasDirectTitleMatch = scoredItems.some(entry =>
    queryTokens.some(tok => entry.item.title.toLowerCase().includes(tok))
  );
  const filteredScored = hasDirectTitleMatch
    ? scoredItems.filter(entry => queryTokens.some(tok => entry.item.title.toLowerCase().includes(tok)))
    : scoredItems;

  filteredScored.sort((a, b) => b.score - a.score);

  let results = filteredScored.slice(0, 8).map((entry, idx) => ({
    position: idx + 1,
    ...entry.item,
    categoryHint: entry.categoryHint,
    stockStatus: entry.item.stockStatus || 'In Stock',
    link: `https://www.${domain}/dp/${entry.item.asin}`,
    source: 'demo_catalog'
  }));

  if (results.length === 0) {
    results = generateDynamicAmazonDemo(cleanQuery, domain)
      .filter(item => !isUnwantedOrSponsoredAmazonItem(item))
      .map(item => ({ ...item, stockStatus: item.stockStatus || 'In Stock' }));
  }

  return {
    success: true,
    mode: 'demo',
    source: 'simulated_live',
    query: cleanQuery,
    domain,
    resultsCount: results.length,
    results,
    message: effectiveApiKey 
      ? 'Displaying fallback Amazon market dataset. Check your live feed configuration.' 
      : 'Interactive Mode: Displaying curated Amazon market listings.'
  };
};

/**
 * Autocomplete / product name suggestions from Amazon for Inventory creation
 */
export const suggestAmazonProducts = async ({ query, domain = 'amazon.in', apiKey = null }) => {
  const cleanQuery = (query || '').trim();
  if (cleanQuery.length < 2) {
    return { success: true, mode: 'idle', query: cleanQuery, suggestions: [] };
  }

  const searchOutcome = await searchAmazonProducts({
    query: cleanQuery,
    domain,
    apiKey,
    page: 1
  });

  const suggestions = (searchOutcome.results || []).slice(0, 7).map(item => ({
    asin: item.asin,
    title: item.title,
    price: item.price,
    priceRaw: item.priceRaw,
    rating: item.rating,
    reviews: item.reviews,
    stockStatus: item.stockStatus || 'In Stock',
    delivery: item.delivery,
    thumbnail: item.thumbnail,
    isPrime: Boolean(item.isPrime),
    categoryHint: item.categoryHint || 'Electronics',
    source: item.source || searchOutcome.source
  }));

  return {
    success: true,
    mode: searchOutcome.mode,
    staleClientKey: Boolean(searchOutcome.staleClientKey),
    query: cleanQuery,
    domain,
    suggestions
  };
};
