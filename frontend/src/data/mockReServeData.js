export const ACTIVE_NGO_PROFILE = {
  id: 'ngo-hope-haven',
  name: 'Hope Haven Shelter & Kitchen',
  registration_number: 'NGO-2022-8812',
  address: '10 Railway Colony Road, Sector 18',
  latitude: 28.5720,
  longitude: 77.3260,
  total_capacity_meals: 150,
  current_capacity_meals: 115,
  verified: true,
  accepted_types: ['cooked_meals', 'bakery', 'produce', 'packaged'],
  cold_storage: true,
  pickup_hours: '07:00 – 23:30',
};

export const PARTNER_NGOS = [
  ACTIVE_NGO_PROFILE,
  {
    id: 'ngo-anna-seva',
    name: 'Anna Seva Foundation',
    registration_number: 'NGO-2021-4491',
    address: '5 Community Center, Sector 12',
    latitude: 28.5900,
    longitude: 77.3050,
    total_capacity_meals: 80,
    current_capacity_meals: 62,
    verified: true,
    accepted_types: ['cooked_meals', 'produce'],
    cold_storage: true,
    pickup_hours: '08:00 – 22:00',
  },
  {
    id: 'ngo-city-bread',
    name: 'City Bread Relief Network',
    registration_number: 'NGO-2023-1029',
    address: '88 Industrial Area Phase 1',
    latitude: 28.5500,
    longitude: 77.3400,
    total_capacity_meals: 200,
    current_capacity_meals: 165,
    verified: true,
    accepted_types: ['bakery', 'packaged', 'cooked_meals'],
    cold_storage: true,
    pickup_hours: '06:00 – 23:00',
  },
];

export const ACTIVE_DONOR_PROFILE = {
  id: 'donor-golden-crust',
  name: 'Golden Crust Bakery & Kitchen',
  address: '12 High Street Arcade, Sector 18',
  latitude: 28.5625,
  longitude: 77.3315,
  verified: true,
  avg_meal_value_usd: 4.0,
  kg_per_meal: 0.35,
  co2_kg_per_meal: 0.88,
};

export function defaultStorageForFoodType(foodType) {
  if (foodType === 'bakery' || foodType === 'packaged') return 'ambient';
  if (foodType === 'produce') return 'chilled_4c';
  return 'hot_65c';
}

export function defaultPackagingForFoodType(foodType) {
  if (foodType === 'bakery') return 'sealed_crates';
  if (foodType === 'produce') return 'ventilated_crates';
  return 'sealed_containers';
}

export function formatStorageTempLabel(temp) {
  const labels = {
    ambient: 'Ambient / Room Temp',
    chilled_4c: 'Chilled (≤ 4°C)',
    hot_65c: 'Hot Hold (≥ 65°C)',
    frozen_18c: 'Frozen (≤ -18°C)',
  };
  return labels[temp] || String(temp || '').replace(/_/g, ' ');
}

export const IMPACT_METRICS = [
  {
    id: 'meals',
    label: 'Meals Rescued',
    value: '14,820',
    delta: '+340 this week',
    detail: 'Verified kitchen-to-shelter handoffs',
  },
  {
    id: 'kg',
    label: 'Food Diverted',
    value: '5,187 kg',
    delta: '96.4% utilization',
    detail: 'Intercepted before landfill disposal',
  },
  {
    id: 'co2',
    label: 'CO₂e Avoided',
    value: '12.9 t',
    delta: 'EPA food-waste factor',
    detail: 'Methane & cold-chain emissions prevented',
  },
  {
    id: 'pickup',
    label: 'Avg Pickup Time',
    value: '18.4 min',
    delta: '20m safety buffer',
    detail: 'From listing broadcast to dispatch scan',
  },
];

export const PRODUCT_JOURNEY_STEPS = [
  {
    step: '01',
    phase: 'Predict',
    title: 'Kitchen predicts surplus',
    summary:
      '7-day XGBoost demand model analyzes weekday footfall, batch logs, and weekend spikes before evening prep begins.',
    telemetryLabel: 'Tomorrow Forecast',
    telemetryValue: '42 meals • 91% confidence',
    sampleCard: {
      badge: 'ML Forecast • Golden Crust Bakery',
      headline: 'Predicted Friday Surplus: 38–46 meals',
      meta: 'Action: Reduce evening croissant tray by 10% & pre-book 8:30 PM rescue slot.',
    },
  },
  {
    step: '02',
    phase: 'Broadcast',
    title: 'Kitchen posts food in 15s',
    summary:
      'Chef logs portion count, prep time, dietary flags, and safe pickup window—no phone trees or spreadsheets.',
    telemetryLabel: 'Perishability Window',
    telemetryValue: '03h 15m remaining',
    sampleCard: {
      badge: 'OPEN LISTING • #RS-4082',
      headline: '35 Artisan Sourdough & Croissants',
      meta: '12 High Street Arcade • Sealed bakery crates • Veg / Dairy',
    },
  },
  {
    step: '03',
    phase: 'Match',
    title: 'AI ranks the best NGO',
    summary:
      'Deterministic engine scores verified shelters by expiry margin (45%), Haversine distance (30%), and available capacity (25%).',
    telemetryLabel: 'Top Match Score',
    telemetryValue: '0.92 • Hope Haven (1.2 km)',
    sampleCard: {
      badge: 'EXPLAINABLE MATCH AUDIT',
      headline: 'Hope Haven Shelter & Kitchen selected',
      meta: 'Matched because: 1.2 km away, capacity available, accepts bakery items, pickup window compatible.',
    },
  },
  {
    step: '04',
    phase: 'Rescue',
    title: 'Food arrives warm & verified',
    summary:
      'Courier receives route & ETA, shelter confirms pickup with timestamped audit log, and waste savings update immediately.',
    telemetryLabel: 'Handoff Completed',
    telemetryValue: '17 min transit • 0 waste',
    sampleCard: {
      badge: 'CONFIRMED RESCUE • VERIFIED',
      headline: '35 meals delivered (+12.3 kg saved)',
      meta: 'Saved $140 kitchen cost • Prevented 30.8 kg CO₂e • Evidence #AUD-9914 verified',
    },
  },
];

export const CASE_STUDY_DATA = {
  partner: 'Golden Crust Bakery — Sector 18 Pilot',
  headline: 'A local bakery saved 120 meals in one week.',
  story:
    'Before ReServe, Golden Crust discarded 15–22 unsold loaves and pastries every night because calling volunteers after closing took too long. With tomorrow’s surplus forecast and automated 1.2 km shelter matching, staff posted evening crates in 20 seconds and cleared every batch before closing.',
  stats: [
    { label: 'Meals Rescued (7d)', value: '120' },
    { label: 'Food Saved', value: '42.0 kg' },
    { label: 'Kitchen Savings', value: '$480' },
    { label: 'Avg Pickup ETA', value: '19 min' },
  ],
};

export function createSampleListings(nowMs) {
  const isoAt = (offsetMins) => new Date(nowMs + offsetMins * 60000).toISOString().slice(0, 19);
  return [
    {
      id: 'lst-bakery-101',
      donor_id: 'donor-golden-crust',
      donor_name: 'Golden Crust Bakery',
      title: 'Artisan Sourdough Loaves & Butter Croissants',
      food_type: 'bakery',
      quantity_meals: 35,
      storage_temp: 'ambient',
      packaging_condition: 'sealed_crates',
      description: 'Baked 6:00 AM today. Individually packed in food-grade kraft bakery crates.',
      pickup_address: '12 High Street Arcade, Sector 18',
      latitude: 28.5665,
      longitude: 77.3335,
      prep_time: isoAt(-360),
      expiry_time: isoAt(105),
      minutes_to_expiry: 105,
      is_expired: false,
      status: 'open',
      dietary_flags: ['vegetarian', 'dairy'],
      created_at: isoAt(-25),
      updated_at: isoAt(-25),
      handling_note: 'Keep dry at room temp; side bakery door pickup.',
    },
    {
      id: 'lst-bistro-102',
      donor_id: 'donor-green-fork',
      donor_name: 'Green Fork Bistro & Cafe',
      title: 'Fresh Dal Tadka, Jeera Rice & Phulkas',
      food_type: 'cooked_meals',
      quantity_meals: 45,
      description: 'Lunch buffet surplus packed in sealed stainless gastronorm pans (68°C core temp).',
      pickup_address: '42 Market Street, Sector 18',
      latitude: 28.5700,
      longitude: 77.3200,
      prep_time: isoAt(-120),
      expiry_time: isoAt(58),
      minutes_to_expiry: 58,
      is_expired: false,
      status: 'open',
      dietary_flags: ['vegetarian', 'hot_meal'],
      created_at: isoAt(-18),
      updated_at: isoAt(-18),
      handling_note: 'Insulated hot-box required; kitchen loading bay B.',
    },
    {
      id: 'lst-mess-103',
      donor_id: 'donor-campus-mess',
      donor_name: 'Central Campus Mega Mess',
      title: 'Rajma Curry & Steamed Basmati Rice',
      food_type: 'cooked_meals',
      quantity_meals: 90,
      description: 'Unserved hostel dinner batch stored in sanitized cambro thermal containers.',
      pickup_address: 'Block C, University Campus North',
      latitude: 28.5850,
      longitude: 77.3100,
      prep_time: isoAt(-75),
      expiry_time: isoAt(210),
      minutes_to_expiry: 210,
      is_expired: false,
      status: 'open',
      dietary_flags: ['vegetarian', 'high_protein'],
      created_at: isoAt(-12),
      updated_at: isoAt(-12),
      handling_note: '2 thermal drums; bring volunteer trolley.',
    },
    {
      id: 'lst-bistro-104',
      donor_id: 'donor-green-fork',
      donor_name: 'Green Fork Bistro & Cafe',
      title: 'Paneer Butter Masala & Tandoori Roti',
      food_type: 'cooked_meals',
      quantity_meals: 25,
      description: 'Corporate lunch overflow allocated to Hope Haven Shelter. Ready for handoff.',
      pickup_address: '42 Market Street, Sector 18',
      latitude: 28.5700,
      longitude: 77.3200,
      prep_time: isoAt(-140),
      expiry_time: isoAt(74),
      minutes_to_expiry: 74,
      is_expired: false,
      status: 'allocated',
      allocated_ngo_name: 'Hope Haven Shelter & Kitchen',
      allocation_explanation:
        'Matched because: 0.6 km away, capacity available (115 slots), accepts cooked meals items, pickup window compatible.',
      dietary_flags: ['vegetarian'],
      created_at: isoAt(-45),
      updated_at: isoAt(-10),
      handling_note: 'Courier code #HV-204 at reception.',
    },
    {
      id: 'lst-bakery-105',
      donor_id: 'donor-golden-crust',
      donor_name: 'Golden Crust Bakery',
      title: 'Morning Brioche & Multigrain Rolls',
      food_type: 'bakery',
      quantity_meals: 40,
      storage_temp: 'ambient',
      packaging_condition: 'sealed_crates',
      description: 'Picked up by Hope Haven Shelter van in 17 minutes.',
      pickup_address: '12 High Street Arcade, Sector 18',
      latitude: 28.5665,
      longitude: 77.3335,
      prep_time: isoAt(-480),
      expiry_time: isoAt(180),
      minutes_to_expiry: 180,
      is_expired: false,
      status: 'picked_up',
      allocated_ngo_name: 'Hope Haven Shelter & Kitchen',
      pickup_duration_min: 17,
      allocation_explanation:
        'Matched because: 1.2 km away, capacity available, accepts bakery items, pickup window compatible.',
      dietary_flags: ['vegetarian'],
      created_at: isoAt(-210),
      updated_at: isoAt(-193),
    },
    {
      id: 'lst-mess-106',
      donor_id: 'donor-campus-mess',
      donor_name: 'Central Campus Mega Mess',
      title: 'Seasonal Vegetable Pulao & Cucumber Raita',
      food_type: 'cooked_meals',
      quantity_meals: 45,
      description: 'Verified handoff to Anna Seva Foundation evening distribution.',
      pickup_address: 'Block C, University Campus North',
      latitude: 28.5850,
      longitude: 77.3100,
      prep_time: isoAt(-540),
      expiry_time: isoAt(140),
      minutes_to_expiry: 140,
      is_expired: false,
      status: 'picked_up',
      allocated_ngo_name: 'Anna Seva Foundation',
      pickup_duration_min: 22,
      allocation_explanation:
        'Matched because: 0.7 km away, capacity available, accepts cooked meals items, pickup window compatible.',
      dietary_flags: ['vegetarian'],
      created_at: isoAt(-320),
      updated_at: isoAt(-298),
    },
  ];
}

export function createSampleForecasts(nowMs) {
  const baseMeals = [42, 36, 48, 54, 62, 58, 39];
  const reasons = [
    'Pre-schedule 8:30 PM Hope Haven pickup & trim evening loaf batch by 10%.',
    'Standard Thursday bakery & lunch prep; reserve 2 ambient crates for 7:45 PM pickup.',
    'Friday evening surge (+18%); notify Anna Seva Foundation ahead of 8:00 PM rush.',
    'Weekend brunch buffet peak; split bulk trays between Hope Haven & City Bread.',
    'Sunday family dining peak; pre-book insulated van dispatch at 8:15 PM.',
    'Monday batch calibration; shift 15% of cooked lunch portions to early prep.',
    'Tuesday baseline lunch surplus; maintain single courier slot at 7:30 PM.',
  ];
  return baseMeals.map((qty, idx) => {
    const d = new Date(nowMs + (idx + 1) * 86400000);
    return {
      id: `fc-${idx + 1}`,
      donor_id: '1',
      forecast_for_date: d.toISOString(),
      predicted_quantity_meals: qty,
      confidence_lower: Math.max(10, qty - 6),
      confidence_upper: qty + 7,
      confidence_pct: 91 - (idx % 3) * 2,
      recommended_action: reasons[idx % reasons.length],
      estimated_savings_usd: Math.round(qty * 4.0),
      features_used: {
        day_of_week: d.getDay(),
        is_weekend: d.getDay() === 0 || d.getDay() === 6 ? 1 : 0,
      },
      model_version: 'demo_forecast_v1',
    };
  });
}

export const RESCUE_ROUTES = [
  {
    id: 'route-bakery-hope',
    from: 'donor-bakery',
    to: 'ngo-hope',
    foodItem: 'Artisan sourdough & pastry crates',
    ngoName: 'Hope Haven Shelter',
    expiryMinutes: 58,
    mealsLabel: '35 meals available',
    distanceLabel: '1.2 km away',
    etaLabel: '4 min pickup ETA',
    expiryLabel: 'Expiry: 58 min',
    matchLabel: 'Match score: 92%',
    shortTag: 'Bakery → Hope Haven',
    reason:
      'Matched because Golden Crust Bakery has 35 bakery meals 1.2 km away, Hope Haven accepts bakery crates with 115 slots open, and arrives with a +34 min safety margin before expiry.',
    color: '#52B788',
  },
  {
    id: 'route-bistro-hope',
    from: 'donor-bistro',
    to: 'ngo-hope',
    foodItem: 'Herb rice & lentil trays',
    ngoName: 'Hope Haven Shelter',
    expiryMinutes: 48,
    mealsLabel: '45 meals available',
    distanceLabel: '0.7 km away',
    etaLabel: '3 min pickup ETA',
    expiryLabel: 'Expiry: 48 min',
    matchLabel: 'Match score: 95%',
    shortTag: 'Bistro → Hope Haven',
    reason:
      'Matched because Green Fork Bistro is just 0.7 km away (3 min ETA), 48-minute cooked meals trigger top urgency weight (45%), and Hope Haven has hot-tray bay capacity open.',
    color: '#E8A33D',
  },
  {
    id: 'route-mess-anna',
    from: 'donor-mess',
    to: 'ngo-anna',
    foodItem: 'Cooked grain & curry containers',
    ngoName: 'Anna Seva Foundation',
    expiryMinutes: 115,
    mealsLabel: '90 meals available',
    distanceLabel: '1.8 km away',
    etaLabel: '5 min pickup ETA',
    expiryLabel: 'Expiry: 115 min',
    matchLabel: 'Match score: 89%',
    shortTag: 'Campus → Anna Seva',
    reason:
      'Matched because Anna Seva Foundation is 1.8 km away with 160 open cold-storage slots, handling all 90 bulk cooked trays within a +90 min pickup buffer.',
    color: '#52B788',
  },
];
