/**
 * src/data/definitions.js
 *
 * All static configuration lives here:
 *   - CreditId  — canonical string enum for every credit type
 *   - CardId    — canonical string enum for every card
 *   - CREDIT_DEFINITIONS — display metadata keyed by CreditId
 *   - CARD_DEFINITIONS   — card configs referencing CreditId
 *   - USERS              — per-user card ownership referencing CardId
 *
 * IMPORTANT: CreditId and CardId values are persisted in DynamoDB as part of
 * credit instance IDs (e.g. "amex_gold_uber_2026-01-01_2026-01-31").
 * They must NEVER be renamed without a data migration.
 * Add new entries freely; only rename/delete requires care.
 */

// ---------------------------------------------------------------------------
// Enums
// ---------------------------------------------------------------------------

export const CreditId = Object.freeze({
  // Dining
  RESY:               "resy",
  DUNKIN:             "dunkin",
  DINING:             "dining",
  GRUBHUB:            "grubhub",

  // Shopping
  LULU:               "lulu",
  SAKS:               "saks",
  SPLURGE:            "splurge",
  OURA:               "oura",
  DELL:               "dell",
  WALGREENS:          "walgreens",

  // Flights
  COMPANION:          "companion",
  AIRLINE_INCIDENTAL: "airline_incidental",
  FLIGHT:             "flight",
  AIRLINE:            "airline",
  UNITED_TRAVELBANK:  "united_travelbank",

  // Hotels
  HILTON_RESORT:      "hilton_resort",
  HILTON_CREDIT:      "hilton_credit",
  FREE_NIGHT:         "free_night",
  SPEND_FREE_NIGHT:   "spend_free_night",
  SPEND_FREE_NIGHT_2: "spend_free_night_2",
  IHG_DINING:         "ihg_dining",
  HOTEL:              "hotel",
  FHR:                "fhr",
  TRAVEL:             "travel",

  // Misc
  UBER:               "uber",
  UBER_ONE:           "uber_one",
  DIGITAL_ENTERTAINMENT: "digital_entertainment",
  WALMART_PLUS:       "walmart_plus",
  EQUINOX:            "equinox",
  CLEAR:              "clear",
  GLOBAL_ENTRY:       "global_entry",
  WIRELESS:           "wireless",
  INDEED:             "indeed",
  ADOBE:              "adobe",
  CHATGPT:            "chatgpt",
  BLACKLANE:          "blacklane",
  WIFI_PASSES:        "wifi_passes",
  LOUNGE_PASSES:      "lounge_passes",
});

export const CardId = Object.freeze({
  AMEX_GOLD_PERSONAL:  "amex_gold_personal",
  AMEX_GOLD_BUSINESS:  "amex_gold_business",
  AMEX_PLAT_PERSONAL:  "amex_plat_personal",
  AMEX_PLAT_BUSINESS:  "amex_plat_business",

  VENTURE_X:           "venture_x",

  CITI_STRATA_ELITE:   "citi_strata_elite",

  HILTON_ASPIRE:       "hilton_aspire",
  HILTON_SURPASS:      "hilton_surpass",

  WORLD_OF_HYATT:      "world_of_hyatt",

  MARRIOT_BOUNDLESS:   "marriot_boundless",

  IHG_PREMIER:         "ihg_premier",

  BILT_PALLADIUM:      "bilt_palladium",

  ATMOS_ASCENT:        "atmos_ascent",
  ATMOS_SUMMIT:        "atmos_summit",
});

export const Cadence = Object.freeze({
  MONTHLY:   "monthly",
  QUARTERLY: "quarterly",
  BIANNUAL:  "biannual",
  ANNUAL:    "annual",
  // Periods are fixed 4-year windows (2024-2027, 2028-2031...), an approximation of
  // "once every 4 years from when you last used it".
  EVERY_4_YEARS: "every_4_years",
});

export const PeriodType = Object.freeze({
  CALENDAR:    "calendar",
  ANNIVERSARY: "anniversary",
});

export const CardType = Object.freeze({
  HOTEL:   "hotel",
  TRAVEL:  "travel",
  GENERAL: "general",
});

// ---------------------------------------------------------------------------
// Credit definitions
// Display name for each credit type. Keyed by CreditId value.
// ---------------------------------------------------------------------------

export const CREDIT_DEFINITIONS = {
  // Dining
  [CreditId.RESY]:               { name: "Resy Credit" },
  [CreditId.DUNKIN]:             { name: "Dunkin Credit" },
  [CreditId.DINING]:             { name: "Dining Credit" },
  [CreditId.GRUBHUB]:            { name: "BiltCash Grubhub GC" },

  // Shopping
  [CreditId.LULU]:               { name: "Lululemon Credit" },
  [CreditId.SAKS]:               { name: "Saks Credit" },
  [CreditId.SPLURGE]:            { name: "Splurge Credit" },
  [CreditId.OURA]:               { name: "Oura Ring Credit" },
  [CreditId.DELL]:               { name: "Dell Credit" },
  [CreditId.WALGREENS]:          { name: "BiltCash Walgreens GC" },

  // Flights
  [CreditId.COMPANION]:          { name: "Companion Fare Award" },
  [CreditId.AIRLINE_INCIDENTAL]: { name: "Airline Incidental Credit" },
  [CreditId.FLIGHT]:             { name: "Flight Credit" },
  [CreditId.AIRLINE]:            { name: "Airline Credit" },
  [CreditId.UNITED_TRAVELBANK]:  { name: "United TravelBank Cash" },

  // Hotels
  [CreditId.HILTON_RESORT]:      { name: "Hilton Resort Credit" },
  [CreditId.HILTON_CREDIT]:      { name: "Hilton Credit" },
  [CreditId.FREE_NIGHT]:         { name: "Free Night Award" },
  [CreditId.SPEND_FREE_NIGHT]:   { name: "Spend Free Night" },
  [CreditId.SPEND_FREE_NIGHT_2]: { name: "Second Spend Free Night" },
  [CreditId.IHG_DINING]:         { name: "IHG Food & Beverage Credit" },
  [CreditId.HOTEL]:              { name: "Hotel Credit" },
  [CreditId.FHR]:                { name: "FHR Credit" },
  [CreditId.TRAVEL]:             { name: "Travel Credit" },

  // Misc
  [CreditId.UBER]:               { name: "Uber Credit" },
  [CreditId.UBER_ONE]:           { name: "Uber One Credit" },
  [CreditId.DIGITAL_ENTERTAINMENT]: { name: "Digital Entertainment Credit" },
  [CreditId.WALMART_PLUS]:       { name: "Walmart+ Credit" },
  [CreditId.EQUINOX]:            { name: "Equinox Credit" },
  [CreditId.CLEAR]:              { name: "CLEAR+ Credit" },
  [CreditId.GLOBAL_ENTRY]:       { name: "Global Entry / TSA PreCheck Credit" },
  [CreditId.WIRELESS]:           { name: "Wireless Credit" },
  [CreditId.INDEED]:             { name: "Indeed Credit" },
  [CreditId.ADOBE]:              { name: "Adobe Credit" },
  [CreditId.CHATGPT]:            { name: "ChatGPT Business Credit" },
  [CreditId.BLACKLANE]:          { name: "Blacklane Credit" },
  [CreditId.WIFI_PASSES]:        { name: "Wi-Fi Passes (2)" },
  [CreditId.LOUNGE_PASSES]:      { name: "Alaska Lounge Passes (2)" },
};

// ---------------------------------------------------------------------------
// Card definitions
// Each card lists the credits it offers, with cadence/amount/periodType.
// A credit may set validFrom / validTo (ISO dates) when an issuer adds or drops it,
// name to override the shared display name on this card, and amountByMonth
// ({ month: amount }, months 1-12) when one month's period pays a different amount.
// Keyed by CardId value.
// ---------------------------------------------------------------------------

export const CARD_DEFINITIONS = {
  [CardId.AMEX_GOLD_PERSONAL]: {
    name: "Amex Gold",
    type: CardType.GENERAL,
    annualFee: 325,
    multipliers: [
      { category: "Dining & Groceries",  multiplier: 4 },
      { category: "Flights (Amex)",      multiplier: 3 },
    ],
    benefits: [
      "No foreign transaction fees",
      "Purchase Protection",
    ],
    credits: [
      { creditId: CreditId.UBER,   cadence: Cadence.MONTHLY,  amount: 10, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.DINING, cadence: Cadence.MONTHLY,  amount: 10, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.DUNKIN, cadence: Cadence.MONTHLY,  amount: 7,  periodType: PeriodType.CALENDAR },
      { creditId: CreditId.RESY,   cadence: Cadence.BIANNUAL, amount: 50, periodType: PeriodType.CALENDAR },
    ],
  },

  [CardId.AMEX_PLAT_PERSONAL]: {
    name: "Amex Personal Platinum",
    type: CardType.TRAVEL,
    annualFee: 895,
    multipliers: [
      { category: "Flights",   multiplier: 5 },
      { category: "[Amex Travel] Flights & Hotels",    multiplier: 5 },
    ],
    benefits: [
      "Purchase Protection",
      "Centurion Lounge",
      "Priority Pass",
      "Delta Sky Club",
      "No foreign transaction fees",
      "Hilton Honors Gold Status",
      "Marriott Bonvoy Gold Elite Status",
      "Global Entry / TSA PreCheck"
    ],
    credits: [
      { creditId: CreditId.UBER,               cadence: Cadence.MONTHLY,   amount: 15,  periodType: PeriodType.CALENDAR, amountByMonth: { 12: 35 }, description: "Uber Cash: $15 a month, $35 in December." },
      { creditId: CreditId.LULU,               cadence: Cadence.QUARTERLY, amount: 75,  periodType: PeriodType.CALENDAR },
      { creditId: CreditId.RESY,               cadence: Cadence.QUARTERLY, amount: 100, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.FHR,                cadence: Cadence.BIANNUAL,  amount: 300, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.UBER_ONE,           cadence: Cadence.ANNUAL,    amount: 120, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.AIRLINE_INCIDENTAL, cadence: Cadence.ANNUAL,    amount: 200, periodType: PeriodType.CALENDAR, description: "Recommended use is Southwest airfare cancel exploit" },
      { creditId: CreditId.OURA,               cadence: Cadence.ANNUAL,    amount: 200, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.SAKS,               cadence: Cadence.BIANNUAL,  amount: 50,  periodType: PeriodType.CALENDAR, validTo: "2026-06-30", description: "Ended July 1, 2026. Kept so earlier marks still show." },
      { creditId: CreditId.DIGITAL_ENTERTAINMENT, cadence: Cadence.MONTHLY, amount: 25, periodType: PeriodType.CALENDAR, description: "Disney+, Hulu, ESPN, Peacock, Paramount+, The New York Times and others. Enrollment required." },
      { creditId: CreditId.WALMART_PLUS,       cadence: Cadence.MONTHLY,   amount: 12.95, periodType: PeriodType.CALENDAR, description: "Covers a monthly Walmart+ membership." },
      { creditId: CreditId.EQUINOX,            cadence: Cadence.ANNUAL,    amount: 300, periodType: PeriodType.CALENDAR, description: "Equinox memberships. Enroll at platinum.equinox.com." },
      { creditId: CreditId.CLEAR,              cadence: Cadence.ANNUAL,    amount: 219, periodType: PeriodType.CALENDAR, description: "CLEAR+ membership. Was $209 before July 2026." },
      { creditId: CreditId.GLOBAL_ENTRY,       cadence: Cadence.EVERY_4_YEARS, amount: 120, periodType: PeriodType.CALENDAR, description: "$120 Global Entry, or TSA PreCheck. Real rule: once every 4 to 4.5 years from when you last used it." },
    ],
  },

  [CardId.AMEX_PLAT_BUSINESS]: {
    name: "Amex Business Platinum",
    type: CardType.TRAVEL,
    annualFee: 895,
    multipliers: [
      { category: "[Amex Travel] Flights & Hotels",    multiplier: 5 },
    ],
    benefits: [
      "Purchase Protection",
      "Centurion Lounge",
      "Priority Pass",
      "Delta Sky Club",
      "No foreign transaction fees",
      "Hilton Honors Gold Status",
      "Marriott Bonvoy Gold Elite Status"
    ],
    credits: [
      { creditId: CreditId.AIRLINE_INCIDENTAL, cadence: Cadence.ANNUAL,    amount: 200, periodType: PeriodType.CALENDAR,    description: "" },
      { creditId: CreditId.FHR,                cadence: Cadence.BIANNUAL,  amount: 300, periodType: PeriodType.CALENDAR,    description: "" },
      { creditId: CreditId.DELL,               cadence: Cadence.ANNUAL,    amount: 150, periodType: PeriodType.CALENDAR,    description: "" },
      { creditId: CreditId.HILTON_CREDIT,      cadence: Cadence.QUARTERLY, amount: 50,  periodType: PeriodType.CALENDAR,    description: "" },
      { creditId: CreditId.WIRELESS,           cadence: Cadence.MONTHLY,   amount: 10,  periodType: PeriodType.CALENDAR, description: "U.S. wireless service bought directly from the carrier. From Feb 17, 2027, listed carriers only (Verizon, AT&T, T-Mobile, Spectrum, Mint and others). Enrollment required." },
      { creditId: CreditId.INDEED,             cadence: Cadence.QUARTERLY, amount: 90,  periodType: PeriodType.CALENDAR, description: "Enrollment required." },
      { creditId: CreditId.ADOBE,              cadence: Cadence.ANNUAL,    amount: 250, periodType: PeriodType.CALENDAR, description: "Paid once you spend $600 or more on eligible Adobe purchases in the year." },
      { creditId: CreditId.CHATGPT,            cadence: Cadence.ANNUAL,    amount: 300, periodType: PeriodType.CALENDAR, description: "Since Dec 22, 2026, only for 2 or more ChatGPT Business seats bought in one transaction. Enrollment required." },
      { creditId: CreditId.CLEAR,              cadence: Cadence.ANNUAL,    amount: 219, periodType: PeriodType.CALENDAR, description: "CLEAR+ membership. Was $209 before July 2026." },
      { creditId: CreditId.GLOBAL_ENTRY,       cadence: Cadence.EVERY_4_YEARS, amount: 120, periodType: PeriodType.CALENDAR, description: "$120 Global Entry, or TSA PreCheck. Real rule: once every 4 to 4.5 years from when you last used it." },
    ],
  },

  [CardId.VENTURE_X]: {
    name: "Capital One Venture X",
    type: CardType.TRAVEL,
    annualFee: 395,
    multipliers: [
      { category: "[C1 Travel] Hotels & Rental Cars",   multiplier: 10 },
      { category: "[C1 Travel] Flights", multiplier: 5 },
      { category: "Everything else",     multiplier: 2 },
    ],
    benefits: [
      "10,000 miles every anniversary",
      "Capital One Lounges",
      "Priority Pass",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.TRAVEL, cadence: Cadence.ANNUAL, amount: 300, periodType: PeriodType.ANNIVERSARY, description: "Bookings must be made through Capital One Travel Portal" },
      { creditId: CreditId.GLOBAL_ENTRY,       cadence: Cadence.EVERY_4_YEARS, amount: 120, periodType: PeriodType.CALENDAR, description: "$120 Global Entry, or TSA PreCheck. Real rule: once every 4 years from when you last used it." },
    ],
  },

  [CardId.CITI_STRATA_ELITE]: {
    name: "Citi Strata Elite",
    type: CardType.TRAVEL,
    annualFee: 595,
    multipliers: [
      { category: "[Citi Travel] Hotels & Car Rentals", multiplier: 12 },
      { category: "[Citi Travel] Flights",                   multiplier: 6 },
      { category: "Restaurants (Fri-Sat 6PM-6AM)",  multiplier: 6 },
      { category: "Restaurants",                      multiplier: 3 },
      { category: "Everything else",          multiplier: 1.5 },
    ],
    benefits: [
      "Priority Pass",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.SPLURGE, cadence: Cadence.ANNUAL, amount: 200, periodType: PeriodType.CALENDAR, description: "Eligible Partners: Best Buy, Ticketmaster, AA" },
      { creditId: CreditId.HOTEL,   cadence: Cadence.ANNUAL, amount: 300, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.BLACKLANE, cadence: Cadence.BIANNUAL, amount: 100, periodType: PeriodType.CALENDAR, description: "Blacklane chauffeur service." },
      { creditId: CreditId.GLOBAL_ENTRY,       cadence: Cadence.EVERY_4_YEARS, amount: 120, periodType: PeriodType.CALENDAR, description: "$120 Global Entry, or TSA PreCheck. Real rule: once every 4 years from when you last used it." },
    ],
  },

  [CardId.HILTON_ASPIRE]: {
    name: "Amex Hilton Aspire",
    type: CardType.HOTEL,
    annualFee: 550,
    multipliers: [
      { category: "Hilton Hotels & Resorts", multiplier: 14 },
      { category: "Flights (booked directly with airlines)", multiplier: 7 },
      { category: "Car rentals (booked directly)", multiplier: 7 },
      { category: "U.S. restaurants", multiplier: 7 },
      { category: "Everything else", multiplier: 3 },
    ],
    benefits: [
      "Hilton Honors Diamond Status",
      "Priority Pass",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.FLIGHT,        cadence: Cadence.QUARTERLY, amount: 50,  periodType: PeriodType.CALENDAR },
      { creditId: CreditId.HILTON_RESORT, cadence: Cadence.BIANNUAL,  amount: 200, periodType: PeriodType.CALENDAR, description: "This credit must be used IN PERSON at the time of the stay or when checking out" },
      { creditId: CreditId.FREE_NIGHT,    cadence: Cadence.ANNUAL,    amount: 0,   periodType: PeriodType.ANNIVERSARY, name: "Free Night (anniversary)" },
      { creditId: CreditId.SPEND_FREE_NIGHT,   cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.CALENDAR, name: "Free Night ($30k spend)", description: "Earned after $30,000 of spending in a calendar year." },
      { creditId: CreditId.SPEND_FREE_NIGHT_2, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.CALENDAR, name: "Free Night ($60k spend)", description: "Earned after $60,000 of spending in a calendar year." },
      { creditId: CreditId.CLEAR,         cadence: Cadence.ANNUAL,    amount: 219, periodType: PeriodType.CALENDAR, description: "CLEAR+ membership. Was $209 before July 2026." },
    ],
  },

  [CardId.HILTON_SURPASS]: {
    name: "Amex Hilton Surpass",
    type: CardType.HOTEL,
    annualFee: 150,
    multipliers: [
      { category: "Hilton Hotels & Resorts", multiplier: 12 },
      { category: "U.S. restaurants, supermarkets, gas stations", multiplier: 6 },
      { category: "Everything else", multiplier: 3 },
    ],
    benefits: [
      "Hilton Honors Gold Status",
      "National Car Rental Emerald Club Executive Status",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.HILTON_CREDIT, cadence: Cadence.QUARTERLY, amount: 50, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.FREE_NIGHT,    cadence: Cadence.ANNUAL,    amount: 0,  periodType: PeriodType.CALENDAR, name: "Free Night ($15k spend)", description: "Awarded after $15,000 spend in a calendar year. Expires 1 year after earning." },
    ],
  },

  [CardId.WORLD_OF_HYATT]: {
    name: "World of Hyatt",
    type: CardType.HOTEL,
    annualFee: 95,
    multipliers: [
      { category: "Hyatt Hotels & Resorts", multiplier: 4 },
      { category: "Dining", multiplier: 2 },
      { category: "Airline tickets (purchased directly)", multiplier: 2 },
      { category: "Local transit & commuting", multiplier: 2 },
      { category: "Fitness clubs & gym memberships", multiplier: 2 },
    ],
    benefits: [
      "World of Hyatt Discoverist Status",
      "5 qualifying night credits toward Hyatt status annually",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.FREE_NIGHT, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.ANNIVERSARY, name: "Free Night (Cat 1-4)" },
      { creditId: CreditId.SPEND_FREE_NIGHT, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.CALENDAR, name: "Free Night (Cat 1-4, $15k spend)", description: "Earned after $15,000 of spending in a calendar year." },
    ],
  },

  [CardId.MARRIOT_BOUNDLESS]: {
    name: "Marriott Bonvoy Boundless",
    type: CardType.HOTEL,
    annualFee: 95,
    multipliers: [
      { category: "Marriott Bonvoy Hotels & Resorts", multiplier: 6 },
      { category: "Everything else", multiplier: 2 },
    ],
    benefits: [
      "Marriott Bonvoy Silver Elite Status",
      "15 Elite Night Credits annually",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.FREE_NIGHT, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.ANNIVERSARY, name: "Free Night (up to 35k)" },
      { creditId: CreditId.AIRLINE,    cadence: Cadence.BIANNUAL, amount: 50, periodType: PeriodType.CALENDAR, validFrom: "2026-01-01", validTo: "2026-12-31", description: "Limited-time: $50 each half of 2026 after $250 bought directly from airlines. Needed one-time activation." },
    ],
  },

  [CardId.IHG_PREMIER]: {
    name: "IHG One Rewards Premier",
    type: CardType.HOTEL,
    annualFee: 150,
    multipliers: [
      { category: "IHG Hotels & Resorts", multiplier: 10 }, 
      { category: "Travel (non-IHG), Gas stations, Dining", multiplier: 5 },
      { category: "Everything else", multiplier: 3 },
    ],
    benefits: [
      "IHG One Rewards Platinum Elite Status for existing cardholders through 2027, then Gold",
      "Annual fee rose from $99 to $150 in Oct 2026, from each card's 2027 renewal",
      "Fourth Reward Night Free on points stays of 4+ nights",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.FREE_NIGHT, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.ANNIVERSARY, name: "Free Night (up to 50k)", description: "Up to 40,000 points before the Oct 2026 refresh; up to 50,000 from the card's next anniversary. Top up with your own points." },
      { creditId: CreditId.IHG_DINING, cadence: Cadence.QUARTERLY, amount: 25, periodType: PeriodType.CALENDAR, validFrom: "2026-10-01", description: "Food and drink at IHG hotels." },
      { creditId: CreditId.AIRLINE,    cadence: Cadence.ANNUAL, amount: 100, periodType: PeriodType.CALENDAR, validFrom: "2026-01-01", validTo: "2027-12-31", description: "After $250 bought directly from an airline. Offered for 2026 and 2027 (one source says once only)." },
      { creditId: CreditId.UNITED_TRAVELBANK, cadence: Cadence.ANNUAL, amount: 50, periodType: PeriodType.CALENDAR, description: "United TravelBank cash. Register the card with your MileagePlus account." },
      { creditId: CreditId.GLOBAL_ENTRY,       cadence: Cadence.EVERY_4_YEARS, amount: 120, periodType: PeriodType.CALENDAR, description: "$120 Global Entry, TSA PreCheck or NEXUS. Real rule: once every 4 years from when you last used it." },
    ],
  },

  [CardId.BILT_PALLADIUM]: {
    name: "Bilt Palladium",
    type: CardType.TRAVEL,
    annualFee: 495,
    multipliers: [
      { category: "Everything",                 multiplier: 2 },
    ],
    benefits: [
      "$200 Bilt cash annually",
      "Priority Pass",
      "No foreign transaction fees",
    ],
    credits: [
      { creditId: CreditId.HOTEL, cadence: Cadence.BIANNUAL, amount: 200, periodType: PeriodType.CALENDAR, description: "Used at time of booking. Use with Bilt Cash hotel credit redemption" },
      { creditId: CreditId.GRUBHUB, cadence: Cadence.MONTHLY, amount: 10, periodType: PeriodType.CALENDAR },
      { creditId: CreditId.WALGREENS, cadence: Cadence.MONTHLY, amount: 10, periodType: PeriodType.CALENDAR },
    ],
  },

  [CardId.ATMOS_ASCENT]: {
    name: "Atmos Ascent",
    type: CardType.TRAVEL,
    annualFee: 95,
    multipliers: [
      { category: "Atmos / Alaska & Hawaiian Airlines purchases", multiplier: 3 },
      { category: "Gas, EV charging, cable/streaming, transit & rideshare", multiplier: 2 },
    ],
    benefits: [
      "Free checked bag for you + up to 6 guests on the same reservation",
      "20% back on Alaska/Hawaiian in-flight purchases",
      "Priority boarding on Alaska Airlines flights",
      "No foreign transaction fees",
      "10% rewards bonus with eligible Bank of America account",
      "Global Entry / TSA PreCheck"
    ],
    credits: [
      { creditId: CreditId.COMPANION, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.ANNIVERSARY, description: "Companion ticket for a $99 fare plus taxes. The $99 is what you pay, not a credit." },
    ],
  },

  [CardId.ATMOS_SUMMIT]: {
    name: "Atmos Summit",
    type: CardType.TRAVEL,
    annualFee: 395,
    multipliers: [
      { category: "Alaska & Hawaiian purchases", multiplier: 3 },
      { category: "Dining", multiplier: 3 },
      { category: "Foreign purchases", multiplier: 3 },
    ],
    benefits: [
      "8 Alaska Lounge passes per year",
      "Free checked bag + preferred boarding for you + up to 6 guests",
      "Priority boarding on Alaska Airlines",
      "10,000 status points every account anniversary",
      "Earn Atmos status points (1 per $2 spent)",
      "Instant $50 travel delay credit for qualifying delays/cancellations",
      "Waived same-day flight change fees",
      "No foreign transaction fees",
      "Points sharing with up to 10 Atmos members",
    ],
    credits: [
      { creditId: CreditId.COMPANION, cadence: Cadence.ANNUAL, amount: 0, periodType: PeriodType.ANNIVERSARY, description: "Global Companion Awards (25K annually + up to 100K with $60K spend)" },
      { creditId: CreditId.WIFI_PASSES,   cadence: Cadence.QUARTERLY, amount: 0, periodType: PeriodType.CALENDAR, description: "8 in-flight Wi-Fi passes a year, 2 each quarter, on Alaska flights." },
      { creditId: CreditId.LOUNGE_PASSES, cadence: Cadence.QUARTERLY, amount: 0, periodType: PeriodType.CALENDAR, description: "8 Alaska Lounge passes a year, 2 each quarter." },
      { creditId: CreditId.GLOBAL_ENTRY,       cadence: Cadence.EVERY_4_YEARS, amount: 120, periodType: PeriodType.CALENDAR, description: "$120 Global Entry, or TSA PreCheck. Real rule: once every 4 years from when you last used it." },
    ],
  },
};

// ---------------------------------------------------------------------------
// Users
// Per-user card ownership. The map key is the DynamoDB partition (pk = "USER#<key>").
// Cards may also set openedDate / closedDate (ISO dates) to limit which periods appear.
// ---------------------------------------------------------------------------

export const USERS = {
  ue: {
    name: "Peng Lee",
    cards: [
      { id: CardId.AMEX_PLAT_BUSINESS, anniversaryDate: "10-25" },
      { id: CardId.AMEX_PLAT_PERSONAL, anniversaryDate: "11-26" },
      { id: CardId.CITI_STRATA_ELITE,  anniversaryDate: "08-10" },
      { id: CardId.HILTON_ASPIRE,      anniversaryDate: "06-26" },
      { id: CardId.HILTON_SURPASS,     anniversaryDate: "09-25" },
      { id: CardId.WORLD_OF_HYATT,     anniversaryDate: "06-25" },
      { id: CardId.MARRIOT_BOUNDLESS,  anniversaryDate: "04-03" },
      { id: CardId.IHG_PREMIER,        anniversaryDate: "09-25" },
      { id: CardId.BILT_PALLADIUM,     anniversaryDate: "02-07" },
      { id: CardId.ATMOS_SUMMIT,       anniversaryDate: "12-15" },
    ],
  },
  john: {
    name: "John",
    cards: [
      { id: CardId.AMEX_PLAT_PERSONAL, anniversaryDate: "09-23" },
      { id: CardId.BILT_PALLADIUM,     anniversaryDate: "02-07" },
      { id: CardId.VENTURE_X,          anniversaryDate: "05-11" },
      { id: CardId.ATMOS_ASCENT,       anniversaryDate: "12-29" },
      { id: CardId.ATMOS_SUMMIT,       anniversaryDate: "06-20", openedDate: "2026-06-20" },
    ],
  },
  amy: {
    name: "Amy",
    cards: [
      { id: CardId.AMEX_PLAT_PERSONAL, anniversaryDate: "12-29" },
      { id: CardId.CITI_STRATA_ELITE,  anniversaryDate: "08-20" },
      { id: CardId.HILTON_ASPIRE,      anniversaryDate: "02-12" },
      { id: CardId.HILTON_SURPASS,     anniversaryDate: "09-25" },
      { id: CardId.WORLD_OF_HYATT,     anniversaryDate: "06-01" },
      { id: CardId.MARRIOT_BOUNDLESS,  anniversaryDate: "11-01" },
      { id: CardId.IHG_PREMIER,        anniversaryDate: "06-01" },
      { id: CardId.BILT_PALLADIUM,     anniversaryDate: "02-07" },
      { id: CardId.ATMOS_SUMMIT,       anniversaryDate: "10-03" },
      { id: CardId.VENTURE_X,          anniversaryDate: "11-14" },
    ],
  },
};
