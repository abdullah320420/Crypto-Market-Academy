
const axios = require("axios");

// Binance API URLs
const BINANCE_API = "https://api.binance.com/api/v3";
const BINANCE_FUTURES_API = "https://fapi.binance.com";

// Shared REST API cache
const marketCache = new Map();

// Prevent duplicate requests for the same API data
const pendingRequests = new Map();

// Shared live Spot prices (also receives WebSocket updates)
const spotLiveCache = new Map();
let spotLiveCacheUpdatedAt = 0;

// Shared Futures prices
let futuresLiveCache = [];
let futuresLiveCacheUpdatedAt = 0;

// Cache settings
const REQUEST_TIMEOUT = 10000;
const SPOT_CACHE_DURATION = 1000;
const FUTURES_CACHE_DURATION = 1000;
const TICKER_CACHE_DURATION = 5000;
const CANDLE_CACHE_DURATION = 30000;
const GLOBAL_CACHE_DURATION = 300000;
const COIN_CACHE_DURATION = 60000;
const OPEN_INTEREST_CACHE_DURATION = 5000;
const OPEN_INTEREST_HISTORY_CACHE_DURATION = 30000;
const FUNDING_CACHE_DURATION = 5000;
const LIVE_CACHE_MAX_AGE = 3000;

// Generate a consistent cache key
const createCacheKey = (url, params = {}) => {
  return `${url}?${new URLSearchParams(
    Object.entries(params).map(([key, value]) => [key, String(value)])
  ).toString()}`;
};

// Remove expired cache entries and limit memory usage
const cleanMarketCache = () => {
  const now = Date.now();

  for (const [key, entry] of marketCache.entries()) {
    if (now - entry.timestamp > entry.duration * 3) {
      marketCache.delete(key);
    }
  }

  if (marketCache.size > 500) {
    const entries = Array.from(marketCache.entries())
      .sort((a, b) => a[1].timestamp - b[1].timestamp);

    entries.slice(0, marketCache.size - 400).forEach(([key]) => {
      marketCache.delete(key);
    });
  }
};

// Normal cached API request with duplicate-request protection
const cachedRequest = async (url, params = {}, cacheDuration = 1000) => {
  const cacheKey = createCacheKey(url, params);
  const now = Date.now();

  const cachedData = marketCache.get(cacheKey);

  if (cachedData && now - cachedData.timestamp < cachedData.duration) {
    return cachedData.data;
  }

  if (pendingRequests.has(cacheKey)) {
    return pendingRequests.get(cacheKey);
  }

  const requestPromise = axios
    .get(url, {
      params,
      timeout: REQUEST_TIMEOUT,
    })
    .then((response) => {
      marketCache.set(cacheKey, {
        data: response.data,
        timestamp: Date.now(),
        duration: cacheDuration,
      });

      cleanMarketCache();

      return response.data;
    })
    .finally(() => {
      pendingRequests.delete(cacheKey);
    });

  pendingRequests.set(cacheKey, requestPromise);

  return requestPromise;
};

// Fresh API request: deliberately bypasses normal cache
const freshRequest = async (url, params = {}) => {
  const response = await axios.get(url, {
    params,
    timeout: REQUEST_TIMEOUT,
  });

  return response.data;
};

// Get a snapshot of shared Spot prices
const getSpotCacheSnapshot = () => {
  return Array.from(spotLiveCache.values()).map((item) => ({
    symbol: item.symbol,
    price: item.price,
  }));
};

// Update shared Spot cache from REST API data
const updateSpotCacheFromREST = (prices, requestStartedAt) => {
  // Never overwrite newer WebSocket prices
  if (spotLiveCacheUpdatedAt > requestStartedAt) {
    return;
  }

  if (!Array.isArray(prices)) {
    return;
  }

  spotLiveCache.clear();

  prices.forEach((item) => {
    const price = Number(item.price);

    if (
      item.symbol &&
      item.symbol.endsWith("USDT") &&
      Number.isFinite(price) &&
      price > 0
    ) {
      spotLiveCache.set(item.symbol, {
        symbol: item.symbol,
        price: String(price),
      });
    }
  });

  spotLiveCacheUpdatedAt = Date.now();
};

// Update one Spot ticker from Binance WebSocket
const updateSpotTickerFromWebSocket = (ticker) => {
  if (!ticker || !ticker.symbol || !ticker.symbol.endsWith("USDT")) {
    return;
  }

  const price = Number(ticker.price);

  if (!Number.isFinite(price) || price <= 0) {
    return;
  }

  spotLiveCache.set(ticker.symbol, {
    ...ticker,
    price: String(price),
  });

  spotLiveCacheUpdatedAt = Date.now();
};

// Refresh Spot cache in background without delaying the response
const refreshSpotCacheInBackground = () => {
  const requestStartedAt = Date.now();

  cachedRequest(
    `${BINANCE_API}/ticker/price`,
    {},
    SPOT_CACHE_DURATION
  )
    .then((prices) => {
      updateSpotCacheFromREST(prices, requestStartedAt);
    })
    .catch((error) => {
      // Keep the previous cache if Binance is temporarily unavailable
      console.error("Background Spot Price Refresh Error:", error.message);
    });
};

// Get shared Spot prices
const getCurrentPrices = async () => {
  try {
    const cacheAge = Date.now() - spotLiveCacheUpdatedAt;

    // Return recent WebSocket prices immediately
    if (
      spotLiveCache.size > 0 &&
      cacheAge <= LIVE_CACHE_MAX_AGE
    ) {
      return getSpotCacheSnapshot();
    }

    // If old prices exist, return them immediately
    // and refresh the cache in the background
    if (spotLiveCache.size > 0) {
      refreshSpotCacheInBackground();

      return getSpotCacheSnapshot();
    }

    // First load: fetch prices because no cache exists yet
    const requestStartedAt = Date.now();

    const prices = await cachedRequest(
      `${BINANCE_API}/ticker/price`,
      {},
      SPOT_CACHE_DURATION
    );

    updateSpotCacheFromREST(prices, requestStartedAt);

    // Prefer WebSocket data if it arrived during the REST request
    if (spotLiveCache.size > 0) {
      return getSpotCacheSnapshot();
    }

    return prices;
  } catch (error) {
    console.error("Price API Error:", error.message);
    throw new Error("Unable to fetch current prices");
  }
};

// Always request fresh Spot prices (for trade execution)
const getFreshCurrentPrices = async () => {
  try {
    const requestStartedAt = Date.now();

    const prices = await freshRequest(
      `${BINANCE_API}/ticker/price`
    );

    updateSpotCacheFromREST(prices, requestStartedAt);

    return prices;
  } catch (error) {
    console.error("Fresh Spot Price API Error:", error.message);
    throw new Error("Unable to fetch current prices");
  }
};

// Get Binance 24-hour Spot market tickers
const getMarketTickers = async () => {
  try {
    return await cachedRequest(
      `${BINANCE_API}/ticker/24hr`,
      {},
      TICKER_CACHE_DURATION
    );
  } catch (error) {
    console.error("Market Ticker API Error:", error.message);
    throw new Error("Unable to fetch market tickers");
  }
};

// Get CoinPaprika global market data
const getGlobalMarketData = async () => {
  try {
    return await cachedRequest(
      "https://api.coinpaprika.com/v1/global",
      {},
      GLOBAL_CACHE_DURATION
    );
  } catch (error) {
    console.error("Global Market API Error:", error.message);
    throw new Error("Unable to fetch global market data");
  }
};

// Get historical Spot candlestick data
const getCandlestickData = async (
  symbol = "BTCUSDT",
  interval = "15m",
  limit = 100
) => {
  try {
    return await cachedRequest(
      `${BINANCE_API}/klines`,
      { symbol, interval, limit },
      CANDLE_CACHE_DURATION
    );
  } catch (error) {
    console.error("Candlestick API Error:", error.message);
    throw new Error("Unable to fetch candlestick data");
  }
};

// Get CoinPaprika individual coin market data
const getCoinMarketData = async (coinId) => {
  try {
    return await cachedRequest(
      `https://api.coinpaprika.com/v1/tickers/${coinId}`,
      {},
      COIN_CACHE_DURATION
    );
  } catch (error) {
    console.error("Coin Market API Error:", error.message);
    throw new Error("Unable to fetch coin market data");
  }
};

// Get cached Futures prices
const getFuturesCurrentPrices = async () => {
  try {
    if (
      futuresLiveCache.length > 0 &&
      Date.now() - futuresLiveCacheUpdatedAt <= FUTURES_CACHE_DURATION
    ) {
      return futuresLiveCache;
    }

    const prices = await cachedRequest(
      `${BINANCE_FUTURES_API}/fapi/v1/ticker/price`,
      {},
      FUTURES_CACHE_DURATION
    );

    futuresLiveCache = prices;
    futuresLiveCacheUpdatedAt = Date.now();

    return prices;
  } catch (error) {
    console.error("Futures Price API Error:", error.message);
    throw new Error("Unable to fetch futures prices");
  }
};

// Always request fresh Futures prices (for trade execution)
const getFreshFuturesCurrentPrices = async () => {
  try {
    const prices = await freshRequest(
      `${BINANCE_FUTURES_API}/fapi/v1/ticker/price`
    );

    futuresLiveCache = prices;
    futuresLiveCacheUpdatedAt = Date.now();

    return prices;
  } catch (error) {
    console.error("Fresh Futures Price API Error:", error.message);
    throw new Error("Unable to fetch futures prices");
  }
};

// Get Futures open interest
const getOpenInterest = async (symbol = "BTCUSDT") => {
  try {
    return await cachedRequest(
      `${BINANCE_FUTURES_API}/fapi/v1/openInterest`,
      { symbol },
      OPEN_INTEREST_CACHE_DURATION
    );
  } catch (error) {
    console.error("Open Interest API Error:", error.message);
    throw new Error("Unable to fetch open interest");
  }
};

// Get Futures open interest historical data
const getOpenInterestHistory = async (
  symbol = "BTCUSDT",
  period = "5m",
  limit = 30
) => {
  try {
    return await cachedRequest(
      `${BINANCE_FUTURES_API}/futures/data/openInterestHist`,
      { symbol, period, limit },
      OPEN_INTEREST_HISTORY_CACHE_DURATION
    );
  } catch (error) {
    console.error("Open Interest History API Error:", error.message);
    throw new Error("Unable to fetch open interest history");
  }
};

// Get Futures candlestick data
const getFuturesCandlestickData = async (
  symbol = "BTCUSDT",
  interval = "15m",
  limit = 100
) => {
  try {
    return await cachedRequest(
      `${BINANCE_FUTURES_API}/fapi/v1/klines`,
      { symbol, interval, limit },
      CANDLE_CACHE_DURATION
    );
  } catch (error) {
    console.error("Futures Candlestick API Error:", error.message);
    throw new Error("Unable to fetch futures candlestick data");
  }
};

// Get Futures funding rate
const getFundingRate = async (symbol = "BTCUSDT") => {
  try {
    return await cachedRequest(
      `${BINANCE_FUTURES_API}/fapi/v1/premiumIndex`,
      { symbol },
      FUNDING_CACHE_DURATION
    );
  } catch (error) {
    console.error("Funding Rate API Error:", error.message);
    throw new Error("Unable to fetch funding rate");
  }
};

// Get Futures 24-hour market ticker
const getFutures24hTicker = async (symbol = "BTCUSDT") => {
  try {
    return await cachedRequest(
      `${BINANCE_FUTURES_API}/fapi/v1/ticker/24hr`,
      { symbol },
      TICKER_CACHE_DURATION
    );
  } catch (error) {
    console.error("Futures 24h Ticker API Error:", error.message);
    throw new Error("Unable to fetch futures 24h ticker");
  }
};

module.exports = {
  getMarketTickers,
  getCurrentPrices,
  getFreshCurrentPrices,
  getGlobalMarketData,
  getCandlestickData,
  getCoinMarketData,
  getFuturesCurrentPrices,
  getFreshFuturesCurrentPrices,
  getOpenInterest,
  getOpenInterestHistory,
  getFuturesCandlestickData,
  getFundingRate,
  getFutures24hTicker,
  updateSpotTickerFromWebSocket,
};
