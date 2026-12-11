// Canonical Amazon Brand & Category Seasonal Trend Index Catalog
// Contains only category, marketplace, brand popularity, and seasonal trend indices (no specific product names).

const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];

// Monthly baseline seasonal demand curves per category (1.00 = annual average demand)
const CATEGORY_MONTHLY_CURVES = {
  'Electronics': [0.95, 0.90, 0.92, 0.94, 0.98, 1.00, 1.06, 1.02, 1.12, 1.32, 1.28, 1.24],
  'Smartphones & Accessories': [0.96, 0.91, 0.94, 0.95, 0.98, 0.99, 1.05, 1.04, 1.15, 1.34, 1.26, 1.20],
  'Computers & Accessories': [0.98, 0.94, 0.96, 0.98, 1.02, 1.08, 1.10, 1.08, 1.06, 1.22, 1.18, 1.14],
  'Home Appliances': [0.88, 0.92, 1.08, 1.22, 1.30, 1.24, 1.05, 0.96, 1.02, 1.18, 1.10, 0.98],
  'Home & Kitchen': [0.96, 0.94, 0.98, 1.02, 1.04, 1.00, 1.02, 1.04, 1.12, 1.30, 1.24, 1.16],
  'Beauty & Personal Care': [1.02, 1.00, 1.04, 1.06, 1.08, 1.04, 1.02, 1.02, 1.06, 1.14, 1.16, 1.15],
  'Apparel & Fashion': [1.06, 0.94, 0.98, 1.02, 1.04, 0.98, 0.95, 1.02, 1.10, 1.28, 1.24, 1.22],
  'Fitness & Sports': [1.26, 1.14, 1.08, 1.04, 1.06, 1.05, 0.98, 0.96, 0.98, 1.02, 1.00, 1.04],
  'Grocery & Gourmet': [1.02, 0.98, 1.00, 1.00, 1.02, 1.00, 1.00, 1.02, 1.05, 1.12, 1.10, 1.08],
  'Health & Supplements': [1.18, 1.10, 1.06, 1.02, 1.00, 0.98, 0.98, 0.98, 1.00, 1.04, 1.04, 1.06],
  'Baby Care': [1.00, 0.98, 1.00, 1.00, 1.01, 1.00, 1.01, 1.02, 1.04, 1.08, 1.08, 1.06],
  'Toys & Games': [0.90, 0.88, 0.92, 0.96, 1.06, 1.02, 0.98, 0.98, 1.06, 1.24, 1.28, 1.38],
  'Books & Stationery': [1.04, 0.98, 1.10, 1.16, 1.08, 1.22, 1.20, 1.08, 1.02, 0.98, 0.96, 0.98],
  'Luggage & Travel': [0.98, 0.95, 1.04, 1.14, 1.22, 1.18, 1.04, 0.98, 1.02, 1.12, 1.14, 1.18],
  'Watches & Eyewear': [0.98, 1.02, 1.02, 1.04, 1.06, 1.02, 1.00, 1.00, 1.06, 1.22, 1.24, 1.20],
  'Automotive & Tools': [0.96, 0.95, 1.00, 1.04, 1.06, 1.04, 1.02, 1.00, 1.04, 1.12, 1.08, 1.04],
  'Pet Supplies': [1.00, 0.98, 1.00, 1.01, 1.02, 1.01, 1.01, 1.02, 1.03, 1.06, 1.06, 1.05],
  'General': [0.98, 0.96, 0.98, 1.00, 1.02, 1.00, 1.00, 1.01, 1.05, 1.14, 1.12, 1.10]
};

// Amazon brands organized by category and market popularity tier (ordered from highest to lower popularity within tier)
const CATEGORY_BRANDS = {
  'Electronics': {
    Flagship: [
      'Apple', 'Samsung', 'Sony', 'Bose', 'JBL', 'Sennheiser', 'Canon', 'Nikon',
      'GoPro', 'Anker', 'Logitech', 'SanDisk', 'Western Digital', 'Seagate',
      'TP-Link', 'Marshall', 'Belkin', 'Razer', 'Corsair', 'Garmin', 'Fitbit',
      'DJI', 'Amazon Basics', 'Audio-Technica', 'Ring', 'Sonos', 'Netgear', 'D-Link'
    ],
    Popular: [
      'boAt', 'Noise', 'Fire-Boltt', 'Amazfit', 'Skullcandy', 'Boult Audio', 'Portronics',
      'Zebronics', 'Ambrane', 'Mi', 'Realme', 'OnePlus', 'Spigen', 'ESR', 'OtterBox',
      'UAG', 'UGREEN', 'Elgato', 'HyperX', 'SteelSeries', 'Beats', 'Jabra', 'Roku',
      'Google', 'Hammer', 'Bang & Olufsen'
    ],
    Emerging: [
      'pTron', 'Mivi', 'CrossBeats', 'Tagg', 'iBall', 'Stuffcool', 'DailyObjects',
      'Quantum', 'Lapcare', 'Terabyte'
    ]
  },
  'Smartphones & Accessories': {
    Flagship: [
      'Apple', 'Samsung', 'OnePlus', 'Google', 'Xiaomi', 'Vivo', 'Oppo', 'Spigen', 'Anker', 'Belkin'
    ],
    Popular: [
      'Realme', 'iQOO', 'Motorola', 'Nothing', 'Poco', 'Redmi', 'Honor', 'Asus', 'ESR', 'OtterBox', 'UAG'
    ],
    Emerging: [
      'Lava', 'Infinix', 'Tecno', 'Nokia', 'Itel', 'DailyObjects', 'Stuffcool'
    ]
  },
  'Computers & Accessories': {
    Flagship: [
      'Apple', 'Dell', 'HP', 'Lenovo', 'Asus', 'Acer', 'Microsoft', 'MSI', 'LG',
      'BenQ', 'Logitech', 'Samsung', 'SanDisk', 'Western Digital', 'Seagate', 'Epson', 'Brother'
    ],
    Popular: [
      'Gigabyte', 'Zotac', 'AMD', 'Intel', 'NVIDIA', 'Crucial', 'Kingston', 'Corsair',
      'Keychron', 'Wacom', 'Huion', 'ViewSonic', 'APC', 'CyberPower', 'Ant Esports', 'Redragon', 'TP-Link'
    ],
    Emerging: [
      'Zebronics', 'Cosmic Byte', 'iBall', 'Lapcare', 'Frontech', 'Consistent', 'Portronics'
    ]
  },
  'Home Appliances': {
    Flagship: [
      'LG', 'Samsung', 'Whirlpool', 'Bosch', 'IFB', 'Dyson', 'Philips', 'Voltas',
      'Daikin', 'Hitachi', 'Carrier', 'Blue Star', 'Haier', 'Godrej', 'Panasonic', 'Eureka Forbes', 'Kent'
    ],
    Popular: [
      'Havells', 'Crompton', 'Bajaj', 'Orient Electric', 'Usha', 'Atomberg', 'AO Smith',
      'Racold', 'iRobot', 'Ecovacs', 'Xiaomi', 'Aquaguard', 'Pureit', 'Livpure',
      'Syska', 'Wipro', 'Symphony', 'Kenstar'
    ],
    Emerging: [
      'V-Guard', 'Maharaja Whiteline', 'Inalsa', 'Agaro', 'Orpat', 'Lifelong'
    ]
  },
  'Home & Kitchen': {
    Flagship: [
      'Prestige', 'Hawkins', 'Milton', 'Cello', 'Borosil', 'Instant Pot', 'KitchenAid',
      'DeLonghi', 'Nespresso', 'Tupperware', 'Corelle', 'Pyrex', '3M', 'IKEA',
      'Philips', 'Wakefit', 'Sleepwell', 'Duroflex', 'Asian Paints', 'Pidilite'
    ],
    Popular: [
      'Pigeon', 'Butterfly', 'Preethi', 'Sujata', 'Morphy Richards', 'Black+Decker',
      'NutriBullet', 'Wonderchef', 'Meyer', 'Vinod', 'Bergner', 'Signoraware',
      'Solimo', 'Amazon Basics', 'Kurlon', 'Bombay Dyeing', 'Spaces', 'Joseph Joseph',
      'OXO', 'Simplehuman', 'Rubbermaid', 'Brita'
    ],
    Emerging: [
      'Femora', 'Clay Craft', 'Larah', 'Kuber Industries', 'Gluman', 'Jaypee', 'Nayasa', 'Story@Home'
    ]
  },
  'Beauty & Personal Care': {
    Flagship: [
      'LOreal Paris', 'Garnier', 'Nivea', 'Dove', 'Neutrogena', 'Cetaphil',
      'La Roche-Posay', 'CeraVe', 'Maybelline', 'MAC', 'Clinique', 'Estee Lauder',
      'Olay', 'Gillette', 'Oral-B', 'Braun', 'Philips', 'Dyson', 'Colgate',
      'Listerine', 'Dettol', 'Aveeno'
    ],
    Popular: [
      'Minimalist', 'The Derma Co', 'Mamaearth', 'Plum', 'Lakme', 'Sugar Cosmetics',
      'Nykaa', 'Forest Essentials', 'Kama Ayurveda', 'Biotique', 'Himalaya',
      'Dot & Key', 'mCaffeine', 'WOW Skin Science', 'Beardo', 'Ustraa',
      'Bombay Shaving Company', 'Sebamed', 'Bioderma', 'The Ordinary', 'Innisfree',
      'Laneige', 'COSRX', 'Head & Shoulders', 'Pantene', 'Tresemme', 'Schwarzkopf', 'Ponds', 'Vaseline'
    ],
    Emerging: [
      'Pilgrim', 'Aqualogica', 'Foxtale', 'Swiss Beauty', 'Blue Heaven', 'Renee', 'Bella Vita'
    ]
  },
  'Apparel & Fashion': {
    Flagship: [
      'Nike', 'Adidas', 'Puma', 'Levis', 'Tommy Hilfiger', 'Calvin Klein', 'Ralph Lauren',
      'Zara', 'H&M', 'Uniqlo', 'Under Armour', 'Reebok', 'Skechers', 'Crocs',
      'Bata', 'Woodland', 'Clarks', 'Allen Solly', 'Peter England', 'Van Heusen',
      'Louis Philippe', 'U.S. Polo Assn.', 'Gap', 'Columbia', 'The North Face'
    ],
    Popular: [
      'Fabindia', 'Biba', 'W for Woman', 'Aurelia', 'Manyavar', 'Jack & Jones',
      'Vero Moda', 'Only', 'Pepe Jeans', 'Wrangler', 'Lee', 'Spykar', 'Flying Machine',
      'Mufti', 'Bewakoof', 'The Souled Store', 'HRX', 'Campus', 'Sparx', 'Red Tape',
      'Metro', 'Mochi', 'Jockey', 'Amazon Brand - Symbol', 'Marks & Spencer'
    ],
    Emerging: [
      'Max Fashion', 'Highlander', 'Roadster', 'Tokyo Talkies', 'Libas', 'Zudio'
    ]
  },
  'Fitness & Sports': {
    Flagship: [
      'Nike', 'Adidas', 'Puma', 'Under Armour', 'Reebok', 'ASICS', 'New Balance',
      'Decathlon', 'Yonex', 'Wilson', 'Head', 'Babolat', 'Garmin', 'Fitbit', 'Speedo'
    ],
    Popular: [
      'Boldfit', 'Strauss', 'Nivia', 'Cosco', 'SG', 'SS', 'MRF', 'Kookaburra',
      'Vector X', 'Lifelong', 'PowerMax Fitness', 'Sparnod', 'Fitkit', 'Domyos',
      'Kalenji', 'Quechua', 'Arena', 'Kore', 'Aurion'
    ],
    Emerging: [
      'Cockatoo', 'Kobo', 'USI Universal', 'Protoner', 'Vifitkit'
    ]
  },
  'Health & Supplements': {
    Flagship: [
      'Optimum Nutrition', 'Myprotein', 'MuscleTech', 'Isopure', 'GNC',
      'Dabur', 'Himalaya', 'Ensure', 'Protinex', 'Centrum', 'Omron', 'Dr. Morepen'
    ],
    Popular: [
      'MuscleBlaze', 'AS-IT-IS', 'Bigmuscles Nutrition', 'Carbamide Forte',
      'HealthKart', 'Kapiva', 'Patanjali', 'Baidyanath', 'Zandu', 'Neuherbs',
      'TrueBasics', 'Oziva', 'Fast&Up', 'Himalayan Organics'
    ],
    Emerging: [
      'Wellbeing Nutrition', 'Plix', 'Gynoveda', 'Bold Care', 'Man Matters', 'Beurer'
    ]
  },
  'Grocery & Gourmet': {
    Flagship: [
      'Tata Consumer', 'Amul', 'Nestle', 'Nescafe', 'Kelloggs', 'Quaker', 'Maggi',
      'Britannia', 'Parle', 'ITC Aashirvaad', 'Sunfeast', 'Cadbury', 'Ferrero',
      'Lindt', 'Heinz', 'Kissan', 'Dabur', 'Saffola', 'Fortune', 'Lipton',
      'Twinings', 'Starbucks', 'Coca-Cola', 'PepsiCo', 'Red Bull'
    ],
    Popular: [
      'Patanjali', '24 Mantra', 'Organic India', 'Bru', 'MTR', 'Haldirams', 'Bikano',
      'Yogabar', 'Pintola', 'Alpino', 'The Whole Truth', 'Slurrp Farm', 'Happilo',
      'True Elements', 'Epigamia', 'Veeba', 'Wingreens', 'Sleepy Owl', 'Blue Tokai',
      'Davidoff', 'Paper Boat', 'Vedaka', 'Amazon Fresh'
    ],
    Emerging: [
      'Open Secret', 'Farmley', 'Nutraj', 'Borges', 'Disano', 'Del Monte', 'Raw Pressery'
    ]
  },
  'Baby Care': {
    Flagship: [
      'Pampers', 'Huggies', 'MamyPoko', 'Johnsons Baby', 'Sebamed Baby',
      'Chicco', 'Philips Avent', 'Dr. Browns', 'Graco', 'Fisher-Price'
    ],
    Popular: [
      'Himalaya Baby', 'Mamaearth Baby', 'Cetaphil Baby', 'Aveeno Baby',
      'LuvLap', 'Mee Mee', 'R for Rabbit', 'Tommee Tippee', 'Pigeon', 'Mothercare', 'Babyhug'
    ],
    Emerging: [
      'Supples', 'Bumtum', 'Littles', 'Bey Bee'
    ]
  },
  'Toys & Games': {
    Flagship: [
      'LEGO', 'Mattel', 'Hasbro', 'Hot Wheels', 'Barbie', 'Nerf', 'Monopoly',
      'Play-Doh', 'Fisher-Price', 'Nintendo', 'Sony PlayStation', 'Xbox'
    ],
    Popular: [
      'Funskool', 'Skillmatics', 'Einstein Box', 'Smartivity', 'Simba',
      'Majorette', 'Zephyr', 'Frank', 'Toyshine', 'Webby', 'Centy Toys', 'Shumee'
    ],
    Emerging: [
      'Storio', 'Jam & Honey', 'Mirada', 'Imagimake'
    ]
  },
  'Books & Stationery': {
    Flagship: [
      'Penguin Random House', 'HarperCollins', 'Bloomsbury', 'Scholastic',
      'Oxford University Press', 'Pearson', 'McGraw Hill', 'Parker', 'Cross',
      'Lamy', 'Moleskine', 'Faber-Castell', 'Staedtler', 'Casio', 'Texas Instruments'
    ],
    Popular: [
      'Classmate', 'Cello', 'Reynolds', 'Pilot', 'Uni-ball', 'Pentel',
      'Camlin', 'Doms', 'Apsara', 'Nataraj', 'Luxor', 'Rorito', 'Post-it',
      '3M', 'Arihant', 'Oswaal', 'Disha Publication'
    ],
    Emerging: [
      'Factor Notes', 'Doodle', 'Brustro', 'Solimo'
    ]
  },
  'Luggage & Travel': {
    Flagship: [
      'Samsonite', 'American Tourister', 'Tumi', 'Victorinox', 'Delsey',
      'VIP', 'Skybags', 'Safari', 'Wildcraft'
    ],
    Popular: [
      'Aristocrat', 'Nasher Miles', 'Mokobara', 'Assembly', 'F Gear',
      'Lavie', 'Caprese', 'Baggit', 'Da Milano', 'Hidesign', 'Tommy Hilfiger'
    ],
    Emerging: [
      'Gear', 'Wesley', 'Genie', 'Fur Jaden', 'Arctic Fox'
    ]
  },
  'Watches & Eyewear': {
    Flagship: [
      'Casio', 'Seiko', 'Citizen', 'Tissot', 'Fossil', 'Titan', 'Ray-Ban',
      'Oakley', 'Maui Jim', 'Apple', 'Samsung', 'Garmin'
    ],
    Popular: [
      'Fastrack', 'Sonata', 'Timex', 'Armani Exchange', 'Michael Kors',
      'Daniel Wellington', 'Guess', 'Diesel', 'G-Shock', 'Lenskart',
      'John Jacobs', 'Vincent Chase', 'Vogue Eyewear', 'Polaroid', 'Carrera', 'boAt', 'Noise'
    ],
    Emerging: [
      'Joker & Witch', 'Sylvi', 'Timewear', 'Fastrack Reflex'
    ]
  },
  'Automotive & Tools': {
    Flagship: [
      'Bosch', '3M', 'Makita', 'DeWalt', 'Stanley', 'Black+Decker', 'Castrol',
      'Mobil', 'Shell', 'Michelin', 'MRF', 'Apollo', 'CEAT', 'Exide', 'Amaron', 'Philips', 'Osram'
    ],
    Popular: [
      'Taparia', 'Ingco', 'JPT', 'Cheston', 'Agaro', 'Karcher', 'Motul',
      'Gulf', 'Wavex', 'Turtle Wax', 'Meguiars', 'Formula 1', 'Steelbird',
      'Studds', 'Vega', 'Axor', 'Portronics'
    ],
    Emerging: [
      'Bergmann', 'Qubo', '70mai', 'Tusa'
    ]
  },
  'Pet Supplies': {
    Flagship: [
      'Pedigree', 'Royal Canin', 'Whiskas', 'Purina', 'Drools', 'Farmina', 'Hills Science Diet', 'Kong'
    ],
    Popular: [
      'Purepet', 'Meat Up', 'Sheba', 'Temptations', 'Me-O',
      'Heads Up For Tails', 'Himalaya Pet', 'Petstages', 'Choostix', 'Jerhigh'
    ],
    Emerging: [
      'Bark Out Loud', 'Captain Zack', 'Pets Empire'
    ]
  },
  'General': {
    Flagship: ['Amazon Basics', '3M', 'Philips', 'Samsung', 'Sony'],
    Popular: ['Solimo', 'Presto', 'Cello', 'Milton', 'Portronics'],
    Emerging: ['Lifelong', 'Agaro']
  }
};

// Popularity multiplier bands: Flagship > Popular > Emerging > Generic
const TIER_RANGE = {
  Flagship: { max: 1.18, min: 1.09 },
  Popular: { max: 1.07, min: 1.00 },
  Emerging: { max: 0.98, min: 0.92 },
  Generic: { max: 0.88, min: 0.88 }
};

function computePopularityScore(tier, indexInTier, tierLength) {
  const { max, min } = TIER_RANGE[tier];
  if (tierLength <= 1) return Number(max.toFixed(3));
  const ratio = indexInTier / (tierLength - 1);
  return Number((max - ratio * (max - min)).toFixed(3));
}

function round3(n) {
  return Math.round(n * 1000) / 1000;
}

export function buildSeasonalTrendsRecords({ monthIndex = new Date().getMonth(), marketplace = 'Amazon' } = {}) {
  const records = [];
  const activeMonthKey = MONTHS[monthIndex] || 'dec';

  for (const [category, tiers] of Object.entries(CATEGORY_BRANDS)) {
    const baseCurve = CATEGORY_MONTHLY_CURVES[category] || CATEGORY_MONTHLY_CURVES['General'];

    for (const tierName of ['Flagship', 'Popular', 'Emerging']) {
      const brands = tiers[tierName] || [];
      brands.forEach((brandName, idx) => {
        const popularityScore = computePopularityScore(tierName, idx, brands.length);
        const monthlyIndices = {};
        MONTHS.forEach((m, mIdx) => {
          monthlyIndices[m] = round3(baseCurve[mIdx] * popularityScore);
        });

        records.push({
          category,
          marketplace,
          brandName,
          brandPopularityTier: tierName,
          brandPopularityScore: popularityScore,
          seasonalTrendIndex: monthlyIndices[activeMonthKey],
          monthlyIndices
        });
      });
    }

    // Add category fallback entry for unbranded / unseen Amazon brands
    const genericScore = TIER_RANGE.Generic.max;
    const genericMonthly = {};
    MONTHS.forEach((m, mIdx) => {
      genericMonthly[m] = round3(baseCurve[mIdx] * genericScore);
    });

    records.push({
      category,
      marketplace,
      brandName: 'Generic / Unbranded',
      brandPopularityTier: 'Generic',
      brandPopularityScore: genericScore,
      seasonalTrendIndex: genericMonthly[activeMonthKey],
      monthlyIndices: genericMonthly
    });
  }

  return records;
}
