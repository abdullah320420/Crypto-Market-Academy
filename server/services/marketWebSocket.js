
const WebSocket = require("ws");

const {
  getMarketTickers,
  updateSpotTickerFromWebSocket,
} = require("./marketService");

const createMarketWebSocket = (server) => {
  // Create WebSocket server for the Dashboard
  const wss = new WebSocket.Server({
    server,
    path: "/ws/market",
  });

  // Store the latest market data for each trading pair
  const tickerCache = new Map();

  let latestMarketData = {
    topCoins: [],
    gainers: [],
    losers: [],
    marketCoins: [],
  };

  let binanceSocket = null;
  let reconnectTimer = null;
  let snapshotRetryTimer = null;
  let reconnectAttempts = 0;
  let isShuttingDown = false;

  // Exclude stablecoins from market movers
  const excludedSymbols = [
    "USDCUSDT",
    "FDUSDUSDT",
    "TUSDUSDT",
    "USDPUSDT",
    "BUSDUSDT",
    "DAIUSDT",
  ];

  // Coins displayed on the Dashboard
  const selectedCoins = [
    { symbol: "BTCUSDT", name: "Bitcoin" },
    { symbol: "ETHUSDT", name: "Ethereum" },
    { symbol: "SOLUSDT", name: "Solana" },
    { symbol: "XRPUSDT", name: "XRP" },
    { symbol: "BNBUSDT", name: "BNB" },
    { symbol: "DOGEUSDT", name: "Dogecoin" },
    { symbol: "ADAUSDT", name: "Cardano" },
  ];

  // Check whether a value is a valid number
  const isValidNumber = (value) =>
    Number.isFinite(Number(value));

  // Check whether a coin qualifies for market movers
  const isEligibleMarketMover = (coin) =>
    coin.symbol.endsWith("USDT") &&
    !excludedSymbols.includes(coin.symbol) &&
    !/(UP|DOWN|BULL|BEAR)USDT$/.test(coin.symbol) &&
    coin.quoteVolume > 1000000;

  // Build Dashboard data from the latest ticker cache
  const buildDashboardData = () => {
    const eligibleCoins = [...tickerCache.values()].filter(
      isEligibleMarketMover
    );

    const sortedCoins = [...eligibleCoins].sort(
      (a, b) => b.change - a.change
    );

    const topCoins = selectedCoins
      .map(({ symbol, name }) => {
        const coin = tickerCache.get(symbol);

        if (!coin) return null;

        return {
          name,
          symbol: symbol.replace("USDT", ""),
          price: coin.price,
          change: coin.change,
          positive: coin.change >= 0,
          high24h: coin.high24h,
          low24h: coin.low24h,
          volume24h: coin.quoteVolume,
        };
      })
      .filter(Boolean);

    const gainers = sortedCoins.slice(0, 3).map((coin) => ({
      name: coin.symbol.replace("USDT", ""),
      change: coin.change,
    }));

    const losers = sortedCoins.slice(-3).reverse().map((coin) => ({
      name: coin.symbol.replace("USDT", ""),
      change: coin.change,
    }));

    const marketCoins = selectedCoins
      .map(({ symbol, name }) => {
        const coin = tickerCache.get(symbol);

        if (!coin) return null;

        return {
          name,
          symbol: symbol.replace("USDT", "/USDT"),
          price: coin.price,
          change: coin.change,
          positive: coin.change >= 0,
          high24h: coin.high24h,
          low24h: coin.low24h,
          volume24h: coin.quoteVolume,
        };
      })
      .filter(Boolean);

    return {
      topCoins,
      gainers,
      losers,
      marketCoins,
    };
  };

  // Send the latest market data to connected Dashboard clients
  const broadcastMarketData = () => {
    latestMarketData = buildDashboardData();

    const payload = JSON.stringify(latestMarketData);

    wss.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(payload);
      }
    });
  };

  // Update both local and shared Spot ticker caches
  const updateTickerCache = (ticker) => {
    // Binance miniTicker uses "s" for symbol
    const symbol = ticker?.s;

    if (!symbol || !symbol.endsWith("USDT")) {
      return;
    }

    const openPrice = Number(ticker.o);
    const currentPrice = Number(ticker.c);
    const quoteVolume = Number(ticker.q);
    const high24h = Number(ticker.h);
    const low24h = Number(ticker.l);

    if (
      !isValidNumber(openPrice) ||
      openPrice <= 0 ||
      !isValidNumber(currentPrice) ||
      currentPrice <= 0 ||
      !isValidNumber(quoteVolume) ||
      !isValidNumber(high24h) ||
      high24h <= 0 ||
      !isValidNumber(low24h) ||
      low24h <= 0
    ) {
      return;
    }

    const change =
      ((currentPrice - openPrice) / openPrice) * 100;

    if (!Number.isFinite(change)) {
      return;
    }

    const normalizedTicker = {
      symbol,
      price: currentPrice,
      change,
      quoteVolume,
      high24h,
      low24h,
    };

    // Save in WebSocket's local cache
    tickerCache.set(symbol, normalizedTicker);

    // Save in shared marketService cache
    updateSpotTickerFromWebSocket(normalizedTicker);
  };

  // Schedule Binance WebSocket reconnection
  const scheduleReconnect = () => {
    if (isShuttingDown || reconnectTimer) {
      return;
    }

    reconnectAttempts += 1;

    const delay = Math.min(
      2000 * Math.pow(2, reconnectAttempts - 1),
      30000
    );

    console.log(
      `Binance reconnect scheduled in ${delay / 1000}s`
    );

    reconnectTimer = setTimeout(() => {
      reconnectTimer = null;
      startBinanceStream();
    }, delay);
  };

  // Connect to Binance all-market mini ticker stream
  const startBinanceStream = () => {
    if (isShuttingDown) {
      return;
    }

    if (
      binanceSocket &&
      (
        binanceSocket.readyState === WebSocket.OPEN ||
        binanceSocket.readyState === WebSocket.CONNECTING
      )
    ) {
      return;
    }

    const socket = new WebSocket(
      "wss://stream.binance.com:9443/ws/!miniTicker@arr"
    );

    binanceSocket = socket;

    socket.on("open", () => {
      reconnectAttempts = 0;

      console.log(
        "Connected to Binance all-market mini ticker stream"
      );
    });

    socket.on("message", (message) => {
      try {
        const updates = JSON.parse(message);

        if (!Array.isArray(updates)) {
          return;
        }

        // Update local and shared caches
        updates.forEach(updateTickerCache);

        // Broadcast updated data to Dashboard clients
        broadcastMarketData();

      } catch (error) {
        console.error(
          "Binance market update error:",
          error.message
        );
      }
    });

    socket.on("error", (error) => {
      console.error(
        "Binance WebSocket error:",
        error.message
      );

      if (socket.readyState !== WebSocket.CLOSED) {
        socket.terminate();
      }
    });

    socket.on("close", () => {
      if (binanceSocket === socket) {
        binanceSocket = null;
      }

      console.warn("Binance WebSocket disconnected");

      scheduleReconnect();
    });
  };

  // Load initial market data using Binance REST API
  const loadInitialSnapshot = async () => {
    try {
      const tickers = await getMarketTickers();

      if (!Array.isArray(tickers)) {
        throw new Error(
          "Invalid Binance REST ticker response"
        );
      }

      tickers.forEach((ticker) => {
        const symbol = ticker?.symbol;

        if (!symbol || !symbol.endsWith("USDT")) {
          return;
        }

        const price = Number(ticker.lastPrice);
        const change = Number(ticker.priceChangePercent);
        const quoteVolume = Number(ticker.quoteVolume);
        const high24h = Number(ticker.highPrice);
        const low24h = Number(ticker.lowPrice);

        if (
          !isValidNumber(price) ||
          price <= 0 ||
          !isValidNumber(change) ||
          !isValidNumber(quoteVolume) ||
          !isValidNumber(high24h) ||
          high24h <= 0 ||
          !isValidNumber(low24h) ||
          low24h <= 0
        ) {
          return;
        }

        const normalizedTicker = {
          symbol,
          price,
          change,
          quoteVolume,
          high24h,
          low24h,
        };

        // Save initial snapshot in local cache
        tickerCache.set(symbol, normalizedTicker);

        // Also populate shared Spot cache
        updateSpotTickerFromWebSocket(normalizedTicker);
      });

      latestMarketData = buildDashboardData();

      console.log("Initial market snapshot loaded");

      // Start live Binance updates
      if (!binanceSocket) {
        startBinanceStream();
      }

    } catch (error) {
      console.error(
        "Initial market snapshot failed:",
        error.message
      );

      if (!isShuttingDown && !snapshotRetryTimer) {
        snapshotRetryTimer = setTimeout(() => {
          snapshotRetryTimer = null;
          loadInitialSnapshot();
        }, 10000);
      }
    }
  };

  // Send latest available data to newly connected clients
  wss.on("connection", (client) => {
    console.log("Dashboard connected to market WebSocket");

    if (tickerCache.size > 0) {
      client.send(JSON.stringify(latestMarketData));
    }
  });

  // Clean up connections and timers when the server shuts down
  wss.on("close", () => {
    isShuttingDown = true;

    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }

    if (snapshotRetryTimer) {
      clearTimeout(snapshotRetryTimer);
      snapshotRetryTimer = null;
    }

    if (binanceSocket) {
      binanceSocket.removeAllListeners();
      binanceSocket.close();
      binanceSocket = null;
    }
  });

  // Load initial data and start the live stream
  loadInitialSnapshot();

  return wss;
};

module.exports = createMarketWebSocket;
