// Import Spot, market cap, and Futures market data functions
const {
  getMarketTickers,
  getGlobalMarketData,
  getCandlestickData,
    getFuturesCandlestickData,
  getCoinMarketData,
  getOpenInterest,
  getOpenInterestHistory,
  getFundingRate,
    getFutures24hTicker,
} = require("../services/marketService");

// Return market overview data for the Dashboard
const getMarketOverview = async (req, res) => {
  try {
    // Fetch 24-hour statistics from Binance
    const tickers = await getMarketTickers();

    // Find a specific coin using its Binance trading pair
    const findCoin = (symbol) => {
      return tickers.find((coin) => coin.symbol === symbol);
    };

    // Format coin information for the frontend
    const formatCoin = (coin, name) => ({
      name,
      symbol: coin.symbol.replace("USDT", ""),
      price: Number(coin.lastPrice),
      change: Number(coin.priceChangePercent),
      positive: Number(coin.priceChangePercent) >= 0,
    });

   // Coins displayed in the Market Data page with their CoinPaprika IDs
const selectedCoins = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', coinId: 'btc-bitcoin' },
  { symbol: 'ETHUSDT', name: 'Ethereum', coinId: 'eth-ethereum' },
  { symbol: 'SOLUSDT', name: 'Solana', coinId: 'sol-solana' },
  { symbol: 'XRPUSDT', name: 'XRP', coinId: 'xrp-xrp' },
  { symbol: 'BNBUSDT', name: 'BNB', coinId: 'bnb-binance-coin' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', coinId: 'doge-dogecoin' },
  { symbol: 'ADAUSDT', name: 'Cardano', coinId: 'ada-cardano' },
]
    const topCoins = selectedCoins
      .map(({ symbol, name }) => {
        const coin = findCoin(symbol);
        return coin ? formatCoin(coin, name) : null;
      })
      .filter(Boolean);

    // Exclude stablecoins and leveraged tokens from market movers
    const excludedSymbols = [
      "USDCUSDT", "FDUSDUSDT", "TUSDUSDT",
      "USDPUSDT", "BUSDUSDT", "DAIUSDT",
    ];

    const usdtPairs = tickers.filter((coin) => {
      const symbol = coin.symbol;

      return (
        symbol.endsWith("USDT") &&
        !excludedSymbols.includes(symbol) &&
        !/(UP|DOWN|BULL|BEAR)USDT$/.test(symbol) &&
        Number(coin.quoteVolume) > 1000000
      );
    });

    // Sort coins by their 24-hour percentage change
    const sortedCoins = [...usdtPairs].sort(
      (a, b) =>
        Number(b.priceChangePercent) - Number(a.priceChangePercent)
    );

    // Select the three highest and lowest performers
    const gainers = sortedCoins.slice(0, 3).map((coin) => ({
      name: coin.symbol.replace("USDT", ""),
      change: Number(coin.priceChangePercent),
    }));

    const losers = sortedCoins.slice(-3).reverse().map((coin) => ({
      name: coin.symbol.replace("USDT", ""),
      change: Number(coin.priceChangePercent),
    }));

    // Send organized market data to the frontend
    res.status(200).json({
      success: true,
      data: {
        topCoins,
        gainers,
        losers,
      },
    });
  } catch (error) {
    console.error("Dashboard Market Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch market overview",
    });
  }
};

// Return candlestick chart data for the selected cryptocurrency
const getMarketCandles = async (req, res) => {
  try {
    // Read chart settings from request query parameters
    const { symbol = "BTCUSDT", interval = "15m", limit = 100 } = req.query;

    // Allow only supported Binance trading pairs and intervals
    const allowedIntervals = [
      "1m", "5m", "15m", "30m",
      "1h", "4h", "1d", "1w",
    ];

    if (!/^[A-Z0-9]{2,20}$/.test(symbol) || !allowedIntervals.includes(interval)) {
      return res.status(400).json({
        success: false,
        message: "Invalid symbol or chart interval",
      });
    }

    // Keep the candle count within Binance API limits
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 1000);

    // Fetch candle data from Binance
    const candles = await getCandlestickData(symbol, interval, safeLimit);

    // Send candle data to the frontend
    res.status(200).json({
      success: true,
      data: candles,
    });
  } catch (error) {
    console.error("Market Candles Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch candlestick data",
    });
  }
};

// Return Futures candlestick chart data for the selected cryptocurrency
const getFuturesMarketCandles = async (req, res) => {
  try {
    // Read chart settings from request query parameters
    const { symbol = "BTCUSDT", interval = "15m", limit = 100 } = req.query;

    // Allow only supported Binance trading pairs and intervals
    const allowedIntervals = [
      "1m", "5m", "15m", "30m",
      "1h", "4h", "1d", "1w",
    ];

    if (!/^[A-Z0-9]{2,20}$/.test(symbol) || !allowedIntervals.includes(interval)) {
      return res.status(400).json({
        success: false,
        message: "Invalid symbol or chart interval",
      });
    }

    // Keep the candle count within Binance API limits
    const safeLimit = Math.min(Math.max(Number(limit) || 100, 1), 1000);

    // Fetch candle data from Binance Futures
    const candles = await getFuturesCandlestickData(
      symbol,
      interval,
      safeLimit
    );

    // Send Futures candle data to the frontend
    res.status(200).json({
      success: true,
      data: candles,
    });
  } catch (error) {
    console.error("Futures Market Candles Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch Futures candlestick data",
    });
  }
};

// Export controller for market routes
// Fetch global cryptocurrency market statistics
const getGlobalMarketOverview = async (req, res) => {
  try {
    // Get global market data from CoinPaprika
    const marketData = await getGlobalMarketData();

    // Send only the required statistics to the frontend
    res.status(200).json({
      success: true,
      data: {
        marketCap: marketData.market_cap_usd,
        marketCapChange: marketData.market_cap_change_24h,
        bitcoinDominance: marketData.bitcoin_dominance_percentage,
      },
    });
  } catch (error) {
    console.error("Global Market Controller Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch global market data",
    });
  }
};

// Return live prices and 24-hour changes for selected cryptocurrencies
const getMarketCoins = async (req, res) => {
  try {
    // Fetch 24-hour ticker statistics from Binance
    const tickers = await getMarketTickers()

    // Coins displayed in the Market Data page
   // Coins displayed in the Market Data page with their CoinPaprika IDs
const selectedCoins = [
  { symbol: 'BTCUSDT', name: 'Bitcoin', coinId: 'btc-bitcoin' },
  { symbol: 'ETHUSDT', name: 'Ethereum', coinId: 'eth-ethereum' },
  { symbol: 'SOLUSDT', name: 'Solana', coinId: 'sol-solana' },
  { symbol: 'XRPUSDT', name: 'XRP', coinId: 'xrp-xrp' },
  { symbol: 'BNBUSDT', name: 'BNB', coinId: 'bnb-binance-coin' },
  { symbol: 'DOGEUSDT', name: 'Dogecoin', coinId: 'doge-dogecoin' },
  { symbol: 'ADAUSDT', name: 'Cardano', coinId: 'ada-cardano' },
]
    // Match selected coins with Binance ticker data
    // Fetch market cap data for all selected coins from CoinPaprika
const marketCapResults = await Promise.all(
  selectedCoins.map(async (selected) => {
    try {
      const marketData = await getCoinMarketData(selected.coinId)

      return {
        symbol: selected.symbol,
        marketCap: marketData?.quotes?.USD?.market_cap || 0,
      }
    } catch (error) {
      // Keep the remaining coins available if one API request fails
      console.error(`Market Cap Error (${selected.name}):`, error.message)

      return {
        symbol: selected.symbol,
        marketCap: null,
      }
    }
  })
)
    // Match selected coins with Binance ticker and CoinPaprika market cap data
const marketCoins = selectedCoins.map((selected) => {
  const coin = tickers.find(
    (ticker) => ticker.symbol === selected.symbol
  )

  if (!coin) return null

  // Find the market cap belonging to the current coin
  const marketCapData = marketCapResults.find(
    (item) => item.symbol === selected.symbol
  )

  return {
    name: selected.name,
    symbol: selected.symbol.replace('USDT', '/USDT'),
    price: Number(coin.lastPrice),
    change: Number(coin.priceChangePercent),
    positive: Number(coin.priceChangePercent) >= 0,

    // Include live 24-hour market statistics
    high24h: Number(coin.highPrice),
    low24h: Number(coin.lowPrice),
    volume24h: Number(coin.quoteVolume),

    // Include market capitalization in USD
    marketCap: marketCapData?.marketCap ?? null,
  }
}).filter(Boolean)

    // Return live market data
    res.status(200).json({
      success: true,
      data: marketCoins,
    })
  } catch (error) {
    console.error('Market Coins Error:', error.message)

    res.status(500).json({
      success: false,
      message: 'Unable to fetch cryptocurrency prices',
    })
  }
}


// Return live Open Interest and Funding Rate for the selected futures pair
const getFuturesMarketData = async (req, res) => {
  try {
    // Read the selected trading pair from the frontend
    const { symbol = "BTCUSDT" } = req.query;

    // Validate the Binance trading pair
    if (!/^[A-Z0-9]{2,20}$/.test(symbol)) {
      return res.status(400).json({
        success: false,
        message: "Invalid futures trading pair",
      });
    }

    // Fetch current OI, its history, and funding information together
    const [openInterest, oiHistory, funding] = await Promise.all([
      getOpenInterest(symbol),
      getOpenInterestHistory(symbol),
      getFundingRate(symbol),
    ]);

    // Calculate current Open Interest value in USD
    const currentOIValue =
      Number(openInterest.openInterest) * Number(funding.markPrice);

    // Compare the oldest and latest available hourly OI values
    const oldestOI = oiHistory[0];
    const latestOI = oiHistory[oiHistory.length - 1];

    const oldestValue = Number(oldestOI?.sumOpenInterestValue);
    const latestValue = Number(latestOI?.sumOpenInterestValue);

    const oiChange =
      oldestValue > 0 && Number.isFinite(latestValue)
        ? ((latestValue - oldestValue) / oldestValue) * 100
        : null;

    // Send organized Futures data to the frontend
    res.status(200).json({
      success: true,
      data: {
        symbol,
        openInterest: Number(openInterest.openInterest),
        openInterestValue: currentOIValue,
        oiChange24h: oiChange,
        fundingRate: Number(funding.lastFundingRate) * 100,
        markPrice: Number(funding.markPrice),
        nextFundingTime: funding.nextFundingTime,
      },
    });
  } catch (error) {
    console.error("Futures Market Controller Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch Futures market data",
    });
  }
};

// Return 24-hour Futures statistics for the selected cryptocurrency
const getFutures24hMarketStats = async (req, res) => {
  try {
    // Read the selected trading pair
    const { symbol = "BTCUSDT" } = req.query;

    // Validate Binance trading pair
    if (!/^[A-Z0-9]{2,20}$/.test(symbol)) {
      return res.status(400).json({
        success: false,
        message: "Invalid trading pair",
      });
    }

    // Fetch 24-hour statistics from Binance Futures
    const stats = await getFutures24hTicker(symbol);

    // Return Futures market statistics
    res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    console.error("Futures 24h Stats Error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to fetch Futures market statistics",
    });
  }
};


// Export all market controllers
module.exports = {
  getMarketOverview,
  getGlobalMarketOverview,
  getMarketCandles,
    getFuturesMarketCandles,
  getMarketCoins,
  getFuturesMarketData,
    getFutures24hMarketStats,
};