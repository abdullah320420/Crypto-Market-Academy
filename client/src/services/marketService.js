
import API from "./api";

// =========================================
// FRONTEND MARKET DATA CACHE
// =========================================

// Store previously fetched market data in memory
const marketCache = new Map();

// Prevent duplicate requests for the same endpoint
const pendingRequests = new Map();

// Cache duration for different market data
const CACHE_DURATION = {
  overview: 3000,
  global: 300000,
  coins: 5000,
  futures: 2000,
  futuresStats: 3000,
  candles: 30000,
};

// =========================================
// SHARED CACHED API REQUEST
// =========================================

const cachedRequest = async (key, request, ttl) => {
  const cached = marketCache.get(key);

  // Return cached data immediately while it is still valid
  if (cached && Date.now() - cached.timestamp < ttl) {
    return cached.data;
  }

  // Reuse an existing request instead of making duplicates
  if (pendingRequests.has(key)) {
    return pendingRequests.get(key);
  }

  const requestPromise = (async () => {
    try {
      const response = await request();

      const data = response.data.data;

      // Save successful response in cache
      marketCache.set(key, {
        data,
        timestamp: Date.now(),
      });

      return data;
    } finally {
      pendingRequests.delete(key);
    }
  })();

  pendingRequests.set(key, requestPromise);

  return requestPromise;
};

// =========================================
// MARKET OVERVIEW
// =========================================

export const getMarketOverview = async () => {
  return cachedRequest(
    "market-overview",
    () => API.get("/market/overview"),
    CACHE_DURATION.overview
  );
};

// =========================================
// GLOBAL CRYPTO MARKET DATA
// =========================================

export const getGlobalMarketData = async () => {
  return cachedRequest(
    "market-global",
    () => API.get("/market/global"),
    CACHE_DURATION.global
  );
};

// =========================================
// MARKET COINS
// =========================================

export const getMarketCoins = async () => {
  return cachedRequest(
    "market-coins",
    () => API.get("/market/coins"),
    CACHE_DURATION.coins
  );
};

// =========================================
// FUTURES MARKET DATA
// =========================================

export const getFuturesMarketData = async (
  symbol = "BTCUSDT"
) => {
  return cachedRequest(
    `futures-${symbol}`,
    () =>
      API.get("/market/futures", {
        params: { symbol },
      }),
    CACHE_DURATION.futures
  );
};

// =========================================
// FUTURES 24H MARKET STATISTICS
// =========================================

export const getFutures24hMarketStats = async (
  symbol = "BTCUSDT"
) => {
  return cachedRequest(
    `futures-stats-${symbol}`,
    () =>
      API.get("/market/futures-stats", {
        params: { symbol },
      }),
    CACHE_DURATION.futuresStats
  );
};

// =========================================
// SPOT MARKET CANDLES
// =========================================

export const getMarketCandles = async (
  symbol = "BTCUSDT",
  interval = "15m",
  limit = 100
) => {
  return cachedRequest(
    `spot-candles-${symbol}-${interval}-${limit}`,
    () =>
      API.get("/market/candles", {
        params: { symbol, interval, limit },
      }),
    CACHE_DURATION.candles
  );
};

// =========================================
// FUTURES MARKET CANDLES
// =========================================

export const getFuturesMarketCandles = async (
  symbol = "BTCUSDT",
  interval = "15m",
  limit = 100
) => {
  return cachedRequest(
    `futures-candles-${symbol}-${interval}-${limit}`,
    () =>
      API.get("/market/futures-candles", {
        params: { symbol, interval, limit },
      }),
    CACHE_DURATION.candles
  );
};

// =========================================
// CLEAR MARKET CACHE WHEN REQUIRED
// =========================================

export const clearMarketCache = (key = null) => {
  if (key) {
    marketCache.delete(key);
    return;
  }

  marketCache.clear();
};
