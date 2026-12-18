import axios from 'axios';

const XAI_CHAT_URL = 'https://api.x.ai/v1/chat/completions';
const DEFAULT_MODELS = ['grok-3-mini', 'grok-3-latest', 'grok-2-latest'];

const formatInr = (num) => {
  const n = Number(num) || 0;
  return `₹${n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
};

/**
 * Computes baseline vs optimal Stage-2 economics for consistent grounding in both Grok prompts and fallback mode.
 */
export const buildSellerMetricsContext = (product, competitors = []) => {
  const forecast = product.forecast || {};
  const s1 = forecast.stage1Features || {};
  const validCompPrices = competitors.map((c) => Number(c.price)).filter((p) => p > 0);
  const compPrice = s1.competitorPrice || (validCompPrices.length > 0 ? Math.min(...validCompPrices) : product.currentPrice);
  const compRating =
    s1.competitorRating ||
    (competitors.length > 0
      ? +(competitors.reduce((sum, c) => sum + (Number(c.rating) || 4.2), 0) / competitors.length).toFixed(2)
      : 4.2);
  const compInStockPct = s1.competitorInStockPct ?? 100;

  const currentPrice = Number(product.currentPrice) || 0;
  const costPrice = Number(product.costPrice) || 0;
  const recommendedPrice = Number(forecast.recommendedPrice) || currentPrice;
  const predictedDemand30d = Number(forecast.predictedDemand30d) || Math.max(1, Number(product.salesLast30Days) || 30);
  const baselineDemand30d = Math.max(1, Number(product.salesLast30Days) || Math.round(predictedDemand30d * 0.9));

  const currentUnitProfit = currentPrice - costPrice;
  const optimalUnitProfit = recommendedPrice - costPrice;
  const currentMonthlyProfit = Math.round(currentUnitProfit * baselineDemand30d);
  const optimalMonthlyProfit = Math.round(optimalUnitProfit * predictedDemand30d);
  const profitDeltaMonthly = optimalMonthlyProfit - currentMonthlyProfit;

  const optimalMarginPct = recommendedPrice > 0 ? Math.round((optimalUnitProfit / recommendedPrice) * 100) : 0;
  const currentMarginPct = currentPrice > 0 ? Math.round((currentUnitProfit / currentPrice) * 100) : 0;
  const priceVsCompPct = compPrice > 0 ? +(((recommendedPrice - compPrice) / compPrice) * 100).toFixed(1) : 0;
  const seasonalIndex = Number(s1.seasonalTrendIndex || 1.0);
  const stock = Number(product.stock) || 0;
  const lowStockThreshold = Number(product.lowStockThreshold) || 20;
  const runwayDays = Number(forecast.stockRunwayDays) || (predictedDemand30d > 0 ? Math.round(stock / (predictedDemand30d / 30)) : 0);

  return {
    name: product.name,
    sku: product.sku,
    brand: s1.matchedBrand || product.brand || 'Generic / Unbranded',
    brandTier: s1.brandPopularityTier || 'Standard',
    category: product.category || 'General',
    costPrice,
    currentPrice,
    recommendedPrice,
    compPrice,
    hasCompetitor: validCompPrices.length > 0 || (s1.competitorCount || 0) > 0,
    priceVsCompPct,
    currentMarginPct,
    optimalMarginPct,
    baselineDemand30d,
    predictedDemand30d,
    demandScore: Number(forecast.demandScore) || 65,
    demandTier: forecast.demandTier || 'High Demand',
    currentMonthlyProfit,
    optimalMonthlyProfit,
    profitDeltaMonthly,
    stock,
    lowStockThreshold,
    runwayDays,
    ownRating: Number(product.rating) || 4.5,
    reviewCount: Number(product.reviewCount) || 0,
    compRating,
    compInStockPct,
    seasonalIndex,
    shapDrivers: Array.isArray(forecast.shapDrivers) ? forecast.shapDrivers.slice(0, 5) : [],
    pricingRationale: forecast.pricingRationale || ''
  };
};

/**
 * Deterministic fallback playbook derived directly from live Stage 1/2 ML signals and Amazon seller economics.
 */
const buildSmartPlaybookFallback = (m) => {
  const levers = [];

  // Lever 1: Optimal Price & Buy-Box Execution
  const isPriceDrop = m.recommendedPrice < m.currentPrice - 0.5;
  const isPriceRise = m.recommendedPrice > m.currentPrice + 0.5;
  const undercutAmt = Math.max(0, m.compPrice - m.recommendedPrice);
  levers.push({
    title: isPriceDrop
      ? `Apply Optimal Price ${formatInr(m.recommendedPrice)} to Capture Buy Box`
      : isPriceRise
      ? `Reprice Up to ${formatInr(m.recommendedPrice)} Without Losing Edge`
      : `Hold Optimal Price ${formatInr(m.recommendedPrice)} & Lock Margin`,
    category: 'Pricing & Buy-Box',
    priority: 'High',
    expectedImpact:
      m.profitDeltaMonthly > 0
        ? `+${formatInr(m.profitDeltaMonthly)}/mo projected profit`
        : `${m.optimalMarginPct}% net margin • ${m.predictedDemand30d} units/mo`,
    actionSteps: [
      m.hasCompetitor
        ? `Keep price at ${formatInr(m.recommendedPrice)} (${formatInr(undercutAmt)} below Amazon rival's ${formatInr(m.compPrice)}) to maximize Buy-Box win probability.`
        : `Maintain price at ${formatInr(m.recommendedPrice)} (${m.optimalMarginPct}% margin above ${formatInr(m.costPrice)} cost).`,
      'Enable Prime / fastest dispatch badge on this SKU so shoppers see equal or faster delivery alongside your lower price.',
      'Pair the competitive price with an Amazon Business (B2B) 2% tiered quantity discount on 2+ units to raise average order value.'
    ]
  });

  // Lever 2: Inventory & Stockout Protection
  const needReorder = m.stock === 0 || m.stock <= m.lowStockThreshold || m.runwayDays <= 12;
  const targetReorderUnits = Math.max(m.lowStockThreshold * 2, Math.round(m.predictedDemand30d * 1.5));
  levers.push({
    title:
      m.stock === 0
        ? 'Emergency Restock to Recover Lost Sales Velocity'
        : needReorder
        ? `Replenish ${targetReorderUnits} Units Before ${m.runwayDays}-Day Stockout`
        : 'Protect Healthy Fulfillment & Avoid Storage Drag',
    category: 'Inventory & Fulfillment',
    priority: needReorder ? 'High' : 'Medium',
    expectedImpact: needReorder ? 'Prevents Buy-Box loss & ranking drop' : 'Sustains 30-day fulfillment velocity',
    actionSteps: needReorder
      ? [
          `Current inventory (${m.stock} units) covers ~${m.runwayDays} days at ${m.predictedDemand30d} units/mo. Place replenishment order for ${targetReorderUnits} units immediately.`,
          'Temporarily pause high-ACoS Sponsored Ads if runway drops below 5 days so organic margin stays protected until stock arrives.'
        ]
      : [
          `Your ${m.stock} units give a ~${m.runwayDays}-day runway—allocate a small 5–8% Amazon coupon or combo bundle to accelerate turn rate.`,
          'Pre-stage safety stock 2 weeks ahead of peak seasonal demand shifts.'
        ]
  });

  // Lever 3: Reviews, Rating & Conversion Optimization
  const ratingGap = +(m.ownRating - m.compRating).toFixed(1);
  const lowReviews = m.reviewCount < 150;
  levers.push({
    title:
      lowReviews || ratingGap < 0
        ? 'Close Social-Proof Gap to Boost Listing Conversion'
        : `Monetize Your ${m.ownRating}★ Rating Advantage in Creative`,
    category: 'Conversion & Reviews',
    priority: lowReviews || ratingGap < 0 ? 'High' : 'Medium',
    expectedImpact: '+10% to +18% session conversion lift',
    actionSteps: [
      ratingGap >= 0
        ? `Highlight your ${m.ownRating}★ rating (ahead of competitor's ${m.compRating}★) in the first bullet point and A+ comparison chart.`
        : `Audit recent 3-star & 4-star competitor reviews to fix common buyer complaints in your product images and FAQ bullets.`,
      lowReviews
        ? `Enroll SKU in Amazon "Request a Review" automation (and Amazon Vine if under 30 reviews) to cross 150+ verified reviews quickly.`
        : `Pin top helpful positive review themes into your 2nd & 3rd gallery infographics to reinforce trust at checkout.`
    ]
  });

  // Lever 4: Seasonal & Margin Expansion
  const strongSeason = m.seasonalIndex >= 1.1;
  levers.push({
    title: strongSeason
      ? `Capitalize on ${m.seasonalIndex.toFixed(2)}x Seasonal Surge (${m.brand})`
      : `Expand Basket Margin via Bundles & Long-Tail SEO`,
    category: 'Growth & Seasonal',
    priority: strongSeason ? 'High' : 'Medium',
    expectedImpact: strongSeason ? `+${Math.round((m.seasonalIndex - 1) * 100)}% category demand wave` : '+4% to +8% net margin via AOV',
    actionSteps: [
      strongSeason
        ? `With a ${m.seasonalIndex.toFixed(2)}x seasonal index for ${m.category}, shift 20% more budget to exact-match high-converting Amazon keywords while keeping unit price at ${formatInr(m.recommendedPrice)}.`
        : `Seasonal demand is steady (${m.seasonalIndex.toFixed(2)}x). Create a 2-pack or accessory bundle priced just under ${formatInr(m.compPrice * 1.65)} to dilute shipping fees per unit.`,
      `Keep unit cost below ${formatInr(m.costPrice)} by negotiating 5–10% volume rebates with your supplier tied to your ${m.predictedDemand30d} units/mo forecast.`
    ]
  });

  return {
    headline: m.hasCompetitor
      ? `Set price to ${formatInr(m.recommendedPrice)} (${formatInr(undercutAmt)} below Amazon competitor) and execute ${needReorder ? 'urgent stock replenishment' : 'conversion & seasonal growth levers'} to maximize 30-day profit.`
      : `Target ${formatInr(m.recommendedPrice)} (${m.optimalMarginPct}% margin) and focus on review velocity and bundle AOV to scale monthly profit.`,
    summary: `At the ML-optimized price of ${formatInr(m.recommendedPrice)}, Stage-1 XGBoost projects ${m.predictedDemand30d} units/month (${m.demandScore}/100 demand score, ${m.optimalMarginPct}% unit margin), yielding an estimated ${formatInr(m.optimalMonthlyProfit)}/month in gross profit. Combining Buy-Box price positioning with conversion and inventory execution compounds both sales volume and net take-home profit.`,
    recommendedPrice: m.recommendedPrice,
    estimatedMonthlyProfit: m.optimalMonthlyProfit,
    baselineMonthlyProfit: m.currentMonthlyProfit,
    profitUpliftMonthly: m.profitDeltaMonthly,
    levers,
    quickWins: [
      `Price at ${formatInr(m.recommendedPrice)} (${m.priceVsCompPct}% vs competitor) to win price-filtered Amazon searches.`,
      `Use exact-match title keywords + high-contrast main image to improve CTR before spending more on PPC.`,
      needReorder
        ? `Schedule restock within ${Math.max(1, Math.min(7, m.runwayDays))} days so Buy-Box eligibility never drops.`
        : `Test a ₹${Math.max(20, Math.round(m.recommendedPrice * 0.03))} "Save with coupon" badge if unit margin exceeds 18%.`
    ]
  };
};

const callGrokJson = async (messages, temperature = 0.35) => {
  const apiKey = (process.env.GROK_API_KEY || '').trim();
  if (!apiKey) {
    return { ok: false, reason: 'GROK_API_KEY is not configured in server/.env' };
  }

  const preferredModel = (process.env.GROK_MODEL || '').trim();
  const modelsToTry = preferredModel
    ? [preferredModel, ...DEFAULT_MODELS.filter((m) => m !== preferredModel)]
    : DEFAULT_MODELS;

  let lastError = 'Unknown xAI API error';
  for (const model of modelsToTry) {
    try {
      const response = await axios.post(
        XAI_CHAT_URL,
        {
          model,
          messages,
          temperature,
          response_format: { type: 'json_object' }
        },
        {
          headers: {
            Authorization: `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          timeout: 18000
        }
      );

      const content = response.data?.choices?.[0]?.message?.content;
      if (content) {
        const parsed = JSON.parse(content);
        return { ok: true, model, data: parsed };
      }
    } catch (err) {
      const status = err.response?.status;
      const errMsg = err.response?.data?.error || err.message;
      lastError = status ? `HTTP ${status}: ${typeof errMsg === 'string' ? errMsg : JSON.stringify(errMsg)}` : err.message;
      // Billing / auth errors won't resolve by switching model names, break immediately
      if (status === 401 || status === 402 || status === 403) {
        break;
      }
    }
  }

  return { ok: false, reason: lastError };
};

export const generateSellerGrowthPlaybook = async (product, competitors = []) => {
  const metrics = buildSellerMetricsContext(product, competitors);
  const fallback = buildSmartPlaybookFallback(metrics);

  const systemPrompt = [
    'You are SellerSync Growth Advisor, an elite Amazon India e-commerce pricing, profit-maximization, and conversion strategist.',
    'Analyze the product data, Stage-1 XGBoost demand signals, Stage-2 optimal selling price, competitor benchmark, inventory runway, rating/reviews, and TreeSHAP drivers.',
    'Never suggest raising the price above the Amazon competitor price when cost_price < competitor_price; respect the Stage-2 optimal recommendedPrice.',
    'Return ONLY valid JSON matching this exact schema:',
    '{',
    '  "headline": "concise 1-sentence profit + growth strategy",',
    '  "summary": "2-3 sentence plain-English breakdown tying price, margin, demand, and actions to max profit",',
    '  "levers": [',
    '    {',
    '      "title": "short action title",',
    '      "category": "Pricing & Buy-Box | Inventory & Fulfillment | Conversion & Reviews | Growth & Seasonal",',
    '      "priority": "High | Medium",',
    '      "expectedImpact": "quantified profit or sales lift",',
    '      "actionSteps": ["concrete step 1", "concrete step 2"]',
    '    }',
    '  ],',
    '  "quickWins": ["3 short same-day wins using ₹ INR numbers"]',
    '}'
  ].join('\n');

  const userPrompt = `Analyze this Amazon India listing and generate a tailored profit-maximizing & sales-growth playbook:\n${JSON.stringify(metrics, null, 2)}`;

  const grokRes = await callGrokJson([
    { role: 'system', content: systemPrompt },
    { role: 'user', content: userPrompt }
  ]);

  if (grokRes.ok && grokRes.data && Array.isArray(grokRes.data.levers)) {
    return {
      source: 'grok',
      model: grokRes.model,
      grokStatus: { connected: true, model: grokRes.model },
      playbook: {
        headline: grokRes.data.headline || fallback.headline,
        summary: grokRes.data.summary || fallback.summary,
        recommendedPrice: metrics.recommendedPrice,
        estimatedMonthlyProfit: metrics.optimalMonthlyProfit,
        baselineMonthlyProfit: metrics.currentMonthlyProfit,
        profitUpliftMonthly: metrics.profitDeltaMonthly,
        levers: grokRes.data.levers.slice(0, 4),
        quickWins: Array.isArray(grokRes.data.quickWins) ? grokRes.data.quickWins.slice(0, 4) : fallback.quickWins
      },
      metrics
    };
  }

  return {
    source: 'smart_playbook',
    model: 'sellersync-playbook-v1',
    grokStatus: {
      connected: false,
      reason: grokRes.reason || 'Using local ML growth engine'
    },
    playbook: fallback,
    metrics
  };
};

export const answerSellerAdvisorQuestion = async (product, competitors = [], question = '') => {
  const cleanQ = (question || '').trim();
  if (!cleanQ) {
    throw new Error('Please enter a question for the AI Growth Advisor.');
  }

  const metrics = buildSellerMetricsContext(product, competitors);

  const systemPrompt = [
    'You are SellerSync Growth Advisor powered by Grok.',
    'Answer the seller question concisely using their exact INR metrics, Stage-2 optimal selling price, competitor benchmark, stock runway, and seasonal trend.',
    'Keep price recommendations <= competitor price whenever cost permits.',
    'Return ONLY valid JSON: { "answer": "clear 2-4 sentence direct recommendation", "actionItems": ["step 1", "step 2", "step 3"] }'
  ].join('\n');

  const userPrompt = `Product context:\n${JSON.stringify(metrics, null, 2)}\n\nSeller question: "${cleanQ}"`;

  const grokRes = await callGrokJson(
    [
      { role: 'system', content: systemPrompt },
      { role: 'user', content: userPrompt }
    ],
    0.4
  );

  if (grokRes.ok && grokRes.data?.answer) {
    return {
      source: 'grok',
      model: grokRes.model,
      grokStatus: { connected: true, model: grokRes.model },
      answer: grokRes.data.answer,
      actionItems: Array.isArray(grokRes.data.actionItems) ? grokRes.data.actionItems.slice(0, 4) : []
    };
  }

  // Deterministic grounded Q&A fallback
  const q = cleanQ.toLowerCase();
  let answer;
  let actionItems;
  if (q.includes('ad') || q.includes('ppc') || q.includes('market') || q.includes('traffic')) {
    const breakEvenAcos = Math.max(8, metrics.optimalMarginPct - 4);
    answer = `At the optimal price of ${formatInr(metrics.recommendedPrice)} (${metrics.optimalMarginPct}% margin), cap Sponsored Products target ACoS at ~${breakEvenAcos}% so every ad-driven sale stays profitable. Focus exact-match bids on high-intent keywords while keeping price below your competitor's ${formatInr(metrics.compPrice)}.`;
    actionItems = [
      `Set target ACoS <= ${breakEvenAcos}% based on ${formatInr(metrics.recommendedPrice - metrics.costPrice)} unit profit.`,
      `Bid aggressively only while stock runway (${metrics.runwayDays} days) stays above 10 days.`,
      'Highlight Prime delivery and main-image value props so ad clicks convert above category average.'
    ];
  } else if (q.includes('stock') || q.includes('inventory') || q.includes('restock') || q.includes('reorder')) {
    const reorderQty = Math.max(metrics.lowStockThreshold * 2, Math.round(metrics.predictedDemand30d * 1.5));
    answer = `With ${metrics.stock} units on hand and Stage-1 demand projecting ${metrics.predictedDemand30d} units/month, your estimated runway is ${metrics.runwayDays} days. Plan a restock batch of ${reorderQty} units to sustain Buy-Box eligibility through the ${metrics.seasonalIndex.toFixed(2)}x seasonal window.`;
    actionItems = [
      `Reorder ~${reorderQty} units to cover 45 days of ${metrics.predictedDemand30d} units/mo demand.`,
      `Hold selling price at ${formatInr(metrics.recommendedPrice)} until replenishment arrives to avoid unnecessary stockout.`,
      'Split shipment across regional FBA fulfillment centers if lead time exceeds 10 days.'
    ];
  } else {
    answer = `To maximize total monthly profit (projected ${formatInr(metrics.optimalMonthlyProfit)}/mo at ${metrics.predictedDemand30d} units), set your listing price to ${formatInr(metrics.recommendedPrice)}—keeping it ${formatInr(Math.max(0, metrics.compPrice - metrics.recommendedPrice))} under Amazon competitor's ${formatInr(metrics.compPrice)} while preserving a ${metrics.optimalMarginPct}% margin. Pair that pricing edge with review growth (${metrics.reviewCount} reviews, ${metrics.ownRating}★) and a small multi-unit bundle.`;
    actionItems = [
      `Apply Stage-2 price ${formatInr(metrics.recommendedPrice)} to gain Buy-Box preference.`,
      `Keep stock above ${metrics.lowStockThreshold} units (${metrics.runwayDays}d runway currently).`,
      `Automate Amazon "Request a Review" to lift conversion without cutting price further.`
    ];
  }

  return {
    source: 'smart_playbook',
    model: 'sellersync-playbook-v1',
    grokStatus: {
      connected: false,
      reason: grokRes.reason || 'Using local ML growth engine'
    },
    answer,
    actionItems
  };
};
