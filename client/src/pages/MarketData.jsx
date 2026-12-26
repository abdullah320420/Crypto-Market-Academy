
import { useEffect, useState } from 'react'
import {
  getMarketCandles,
  getFuturesMarketCandles,
  getMarketCoins,
  getFuturesMarketData,
  getFutures24hMarketStats,
} from '../services/marketService'
import MarketCandlestickChart from '../components/MarketCandlestickChart'
import {
  Search,
  TrendingUp,
  TrendingDown,
  Activity,
  Clock,
  CandlestickChart,
} from 'lucide-react'

const initialCoins = [
  { name: 'Bitcoin', symbol: 'BTC/USDT', price: null, change: 0, positive: true },
  { name: 'Ethereum', symbol: 'ETH/USDT', price: null, change: 0, positive: true },
  { name: 'Solana', symbol: 'SOL/USDT', price: null, change: 0, positive: true },
  { name: 'XRP', symbol: 'XRP/USDT', price: null, change: 0, positive: true },
  { name: 'BNB', symbol: 'BNB/USDT', price: null, change: 0, positive: true },
  { name: 'Dogecoin', symbol: 'DOGE/USDT', price: null, change: 0, positive: true },
  { name: 'Cardano', symbol: 'ADA/USDT', price: null, change: 0, positive: true },
]

const timeframes = ['1m', '5m', '15m', '1H', '4H', '1D', '1W']
const indicators = ['RSI', 'EMA']
const emaPeriods = [9, 20, 30, 50, 100, 200]
const CHART_CANDLE_LIMIT = 500

const formatPrice = (price) => {
  const value = Number(price)
  if (!Number.isFinite(value)) return '—'
  return value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}

const formatChange = (change) => {
  const value = Number(change)
  if (!Number.isFinite(value)) return '0.00%'
  return `${value > 0 ? '+' : ''}${value.toFixed(2)}%`
}

const formatVolume = (volume) => {
  const value = Number(volume)
  if (!Number.isFinite(value)) return '—'
  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`
  return `$${value.toLocaleString('en-US', { maximumFractionDigits: 2 })}`
}

const toNumberOrNull = (value) => {
  if (value === null || value === undefined || value === '') return null
  const number = Number(value)
  return Number.isFinite(number) ? number : null
}

const getMarketWebSocketUrl = () => {
  const configuredWsUrl = import.meta.env.VITE_WS_URL
  if (configuredWsUrl) return configuredWsUrl

  const configuredApiUrl = import.meta.env.VITE_API_URL
  if (configuredApiUrl) {
    return configuredApiUrl
      .replace(/^https:/i, 'wss:')
      .replace(/^http:/i, 'ws:')
      .replace(/\/api\/?$/i, '') + '/ws/market'
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:'
  return `${protocol}//${window.location.hostname}:5000/ws/market`
}

const normalizeMarketCoin = (coin, existingCoin = {}) => {
  const price = toNumberOrNull(coin.price ?? coin.lastPrice ?? coin.last)
  const change = toNumberOrNull(
    coin.change ?? coin.priceChangePercent ?? coin.changePercent
  )

  return {
    ...existingCoin,
    ...coin,
    price: price ?? existingCoin.price ?? null,
    change: change ?? existingCoin.change ?? 0,
    positive: (change ?? existingCoin.change ?? 0) >= 0,
    high24h: toNumberOrNull(
      coin.high24h ?? coin.highPrice ?? coin.high ?? existingCoin.high24h
    ),
    low24h: toNumberOrNull(
      coin.low24h ?? coin.lowPrice ?? coin.low ?? existingCoin.low24h
    ),
    volume24h: toNumberOrNull(
      coin.volume24h ?? coin.quoteVolume ?? coin.volume ?? existingCoin.volume24h
    ),
    marketCap: toNumberOrNull(coin.marketCap ?? existingCoin.marketCap),
  }
}

function MarketData() {
  const [coins, setCoins] = useState(initialCoins)
  const [lastMarketUpdate, setLastMarketUpdate] = useState(null)
  const [selectedCoin, setSelectedCoin] = useState(initialCoins[0])

  const [timeframe, setTimeframe] = useState('15m')
  const [marketType, setMarketType] = useState('Spot')
  const [search, setSearch] = useState('')
  const [activeIndicators, setActiveIndicators] = useState([])

  const [drawingTool, setDrawingTool] = useState(null)
  const [clearLinesTrigger, setClearLinesTrigger] = useState(0)
  const [selectedEmaPeriods, setSelectedEmaPeriods] = useState([])

  const [candles, setCandles] = useState([])
  const [chartLoading, setChartLoading] = useState(false)
  const [chartError, setChartError] = useState('')

  const [futuresData, setFuturesData] = useState(null)
  const [futuresStats, setFuturesStats] = useState(null)
  const [futuresLoading, setFuturesLoading] = useState(false)
  const [futuresError, setFuturesError] = useState('')

  // Load real Spot prices and 24-hour statistics on the first render.
  useEffect(() => {
    let isActive = true

    const fetchMarketCoins = async () => {
      try {
        const marketCoins = await getMarketCoins()
        if (!isActive || !Array.isArray(marketCoins) || !marketCoins.length) return

        setCoins((currentCoins) => {
          const updatedCoins = currentCoins.map((currentCoin) => {
            const incomingCoin = marketCoins.find(
              (item) => item.symbol === currentCoin.symbol
            )
            return incomingCoin
              ? normalizeMarketCoin(incomingCoin, currentCoin)
              : currentCoin
          })

          setSelectedCoin((currentSelected) =>
            updatedCoins.find((coin) => coin.symbol === currentSelected.symbol) ||
            currentSelected
          )
          return updatedCoins
        })

        setLastMarketUpdate(new Date())
      } catch (error) {
        console.error('Initial Market Data Fetch Error:', error)
      }
    }

    fetchMarketCoins()
    return () => {
      isActive = false
    }
  }, [])

  // Connect using the configured Railway WebSocket URL in production.
  useEffect(() => {
    let isActive = true
    let marketSocket = null
    let reconnectTimer = null
    let reconnectAttempts = 0

    const connectMarketSocket = () => {
      if (!isActive) return

      try {
        marketSocket = new WebSocket(getMarketWebSocketUrl())

        marketSocket.onopen = () => {
          reconnectAttempts = 0
          console.log('Market Data WebSocket connected')
        }

        marketSocket.onmessage = (event) => {
          if (!isActive) return

          try {
            const liveData = JSON.parse(event.data)
            if (!Array.isArray(liveData.marketCoins) || !liveData.marketCoins.length) {
              return
            }

            setCoins((currentCoins) => {
              const updatedCoins = liveData.marketCoins.map((liveCoin) => {
                const existingCoin = currentCoins.find(
                  (coin) => coin.symbol === liveCoin.symbol
                )
                return normalizeMarketCoin(liveCoin, existingCoin || {})
              })

              setSelectedCoin((currentSelected) =>
                updatedCoins.find((coin) => coin.symbol === currentSelected.symbol) ||
                currentSelected
              )
              return updatedCoins
            })

            setLastMarketUpdate(new Date())
          } catch (error) {
            console.error('Live Market Data Parse Error:', error)
          }
        }

        marketSocket.onerror = (error) => {
          console.error('Market Data WebSocket Error:', error)
        }

        marketSocket.onclose = () => {
          if (!isActive) return
          reconnectAttempts += 1
          const delay = Math.min(2000 * (2 ** (reconnectAttempts - 1)), 30000)
          console.warn(`Market Data reconnecting in ${Math.round(delay / 1000)}s`)
          reconnectTimer = setTimeout(connectMarketSocket, delay)
        }
      } catch (error) {
        console.error('Market WebSocket Setup Error:', error)
        if (isActive) {
          reconnectAttempts += 1
          const delay = Math.min(2000 * (2 ** (reconnectAttempts - 1)), 30000)
          reconnectTimer = setTimeout(connectMarketSocket, delay)
        }
      }
    }

    connectMarketSocket()

    return () => {
      isActive = false
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (marketSocket) {
        marketSocket.onclose = null
        marketSocket.close()
      }
    }
  }, [])

  // Refresh Futures Open Interest and Funding data without excessive polling.
  useEffect(() => {
    if (marketType !== 'Futures') return

    let isActive = true
    let requestInProgress = false

    const fetchFuturesData = async (showLoading = false) => {
      if (requestInProgress) return
      requestInProgress = true

      try {
        if (showLoading) setFuturesLoading(true)
        setFuturesError('')

        const symbol = selectedCoin.symbol.replace('/', '')
        const data = await getFuturesMarketData(symbol)
        if (isActive && data) setFuturesData(data)
      } catch (error) {
        console.error('Futures Data Error:', error)
        if (isActive) setFuturesError('Unable to load Futures data.')
      } finally {
        requestInProgress = false
        if (isActive && showLoading) setFuturesLoading(false)
      }
    }

    setFuturesData(null)
    fetchFuturesData(true)
    const refreshInterval = setInterval(() => fetchFuturesData(false), 5000)

    return () => {
      isActive = false
      clearInterval(refreshInterval)
    }
  }, [selectedCoin.symbol, marketType])

  // Live Binance Futures Mark Price WebSocket.
  useEffect(() => {
    if (marketType !== 'Futures') return

    const symbol = selectedCoin.symbol.replace('/', '').toLowerCase()
    let socket = null
    let reconnectTimer = null
    let isActive = true
    let reconnectAttempts = 0

    const connectMarkPriceStream = () => {
      if (!isActive) return

      try {
        socket = new WebSocket(
          `wss://fstream.binance.com/ws/${symbol}@markPrice@1s`
        )

        socket.onopen = () => {
          reconnectAttempts = 0
          console.log(`Futures Mark Price connected: ${symbol.toUpperCase()}`)
        }

        socket.onmessage = (event) => {
          if (!isActive) return

          try {
            const update = JSON.parse(event.data)
            const markPrice = Number(update.p)
            const fundingRate = Number(update.r)
            const nextFundingTime = Number(update.T)

            if (!Number.isFinite(markPrice) || markPrice <= 0) return

            setFuturesData((currentData) => ({
              ...(currentData || {}),
              markPrice,
              ...(Number.isFinite(fundingRate)
                ? { fundingRate: fundingRate * 100 }
                : {}),
              ...(Number.isFinite(nextFundingTime) ? { nextFundingTime } : {}),
            }))
          } catch (error) {
            console.error('Futures Mark Price Update Error:', error)
          }
        }

        socket.onerror = (error) => {
          console.error('Futures Mark Price WebSocket Error:', error)
        }

        socket.onclose = () => {
          if (!isActive) return
          reconnectAttempts += 1
          const delay = Math.min(2000 * (2 ** (reconnectAttempts - 1)), 30000)
          console.warn(`Futures Mark Price reconnecting in ${Math.round(delay / 1000)}s`)
          reconnectTimer = setTimeout(connectMarkPriceStream, delay)
        }
      } catch (error) {
        console.error('Futures WebSocket Setup Error:', error)
        if (isActive) {
          reconnectAttempts += 1
          const delay = Math.min(2000 * (2 ** (reconnectAttempts - 1)), 30000)
          reconnectTimer = setTimeout(connectMarkPriceStream, delay)
        }
      }
    }

    connectMarkPriceStream()

    return () => {
      isActive = false
      if (reconnectTimer) clearTimeout(reconnectTimer)
      if (socket) {
        socket.onclose = null
        if (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        ) {
          socket.close()
        }
      }
    }
  }, [selectedCoin.symbol, marketType])

  // Fetch Futures 24-hour statistics at a moderate interval.
  useEffect(() => {
    if (marketType !== 'Futures') return

    let isActive = true
    let requestInProgress = false

    const fetchFuturesStats = async () => {
      if (requestInProgress) return
      requestInProgress = true

      try {
        const symbol = selectedCoin.symbol.replace('/', '')
        const data = await getFutures24hMarketStats(symbol)
        if (isActive) setFuturesStats(data)
      } catch (error) {
        console.error('Futures Statistics Error:', error)
      } finally {
        requestInProgress = false
      }
    }

    setFuturesStats(null)
    fetchFuturesStats()
    const refreshInterval = setInterval(fetchFuturesStats, 10000)

    return () => {
      isActive = false
      clearInterval(refreshInterval)
    }
  }, [selectedCoin.symbol, marketType])

  // Fetch historical candles when symbol, timeframe or market changes.
  useEffect(() => {
    let isActive = true
    const symbol = selectedCoin.symbol.replace('/', '')
    const interval = timeframe.toLowerCase()

    const fetchCandles = async () => {
      setCandles([])
      try {
        setChartLoading(true)
        setChartError('')

        const data =
          marketType === 'Futures'
            ? await getFuturesMarketCandles(symbol, interval, CHART_CANDLE_LIMIT)
            : await getMarketCandles(symbol, interval, CHART_CANDLE_LIMIT)

        if (!isActive) return
        if (Array.isArray(data) && data.length) {
          setCandles(data)
        } else {
          setChartError('No chart data available for this selection.')
        }
      } catch (error) {
        console.error('Chart Data Error:', error)
        if (isActive) {
          setChartError('Unable to load chart data. Please try again.')
        }
      } finally {
        if (isActive) setChartLoading(false)
      }
    }

    fetchCandles()
    return () => {
      isActive = false
    }
  }, [selectedCoin.symbol, timeframe, marketType])

  const filteredCoins = coins.filter((coin) =>
    `${coin.name} ${coin.symbol}`.toLowerCase().includes(search.toLowerCase())
  )

  const toggleIndicator = (indicator) => {
    setActiveIndicators((current) =>
      current.includes(indicator)
        ? current.filter((item) => item !== indicator)
        : [...current, indicator]
    )
  }

  const toggleEmaPeriod = (period) => {
    setSelectedEmaPeriods((current) =>
      current.includes(period)
        ? current.filter((item) => item !== period)
        : [...current, period]
    )
  }

  return (
    <div className="market-page">
      <div className="market-page-heading">
        <div>
          <h1>Market Data</h1>
          <p>Explore cryptocurrency markets and analyze price movements.</p>
        </div>
        <div className="market-live-status">
          <span className="status-dot"></span>
          Live Market Data
        </div>
      </div>

      <div className="market-scroll-content">
        <div className="market-type-tabs">
          {['Spot', 'Futures'].map((type) => (
            <button
              key={type}
              className={marketType === type ? 'selected' : ''}
              onClick={() => setMarketType(type)}
            >
              {type}
            </button>
          ))}
        </div>

        <section className="market-coin-overview">
          <div>
            <span className="market-label">Selected Trading Pair</span>
            <h2>{selectedCoin.symbol}</h2>
            <p>{selectedCoin.name}</p>
          </div>
          <div className="selected-price">
            <span className="market-label">Last Price</span>
            <h2>
              ${formatPrice(
                marketType === 'Futures' && futuresData?.markPrice
                  ? futuresData.markPrice
                  : selectedCoin.price
              )}
            </h2>
            <span className={selectedCoin.positive ? 'positive' : 'negative'}>
              {formatChange(selectedCoin.change)} (24h)
            </span>
          </div>
        </section>

        <div className="market-main-grid">
          <section className="market-panel coin-list-panel">
            <div className="market-panel-heading">
              <h3>Cryptocurrencies</h3>
            </div>
            <div className="coin-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search coins..."
                value={search}
                onChange={(event) => setSearch(event.target.value)}
              />
            </div>
            <div className="market-coin-list">
              {filteredCoins.map((coin) => (
                <button
                  key={coin.symbol}
                  className={`market-coin-item ${
                    selectedCoin.symbol === coin.symbol ? 'active' : ''
                  }`}
                  onClick={() => setSelectedCoin(coin)}
                >
                  <div>
                    <strong>{coin.symbol.split('/')[0]}</strong>
                    <span>{coin.name}</span>
                  </div>
                  <div className="market-coin-price">
                    <strong>${formatPrice(coin.price)}</strong>
                    <span className={coin.positive ? 'positive' : 'negative'}>
                      {formatChange(coin.change)}
                    </span>
                  </div>
                </button>
              ))}
              {filteredCoins.length === 0 && (
                <p className="no-coins">No matching coins found.</p>
              )}
            </div>
          </section>

          <section className="market-panel chart-panel">
            <div className="market-panel-heading chart-heading">
              <div>
                <h3>
                  <CandlestickChart size={18} /> Price Chart
                </h3>
                <p>{selectedCoin.symbol} · {marketType}</p>
              </div>
              <span className="chart-sample-label">Live Binance Chart</span>
            </div>

            <div className="timeframe-buttons">
              {timeframes.map((frame) => (
                <button
                  key={frame}
                  className={timeframe === frame ? 'active' : ''}
                  onClick={() => setTimeframe(frame)}
                >
                  {frame}
                </button>
              ))}
            </div>

            <div className="market-chart-placeholder">
              {candles.length > 0 ? (
                <MarketCandlestickChart
                  key={`${marketType}-${selectedCoin.symbol}-${timeframe}`}
                  candles={candles}
                  symbol={selectedCoin.symbol}
                  timeframe={timeframe}
                  marketType={marketType}
                  activeIndicators={activeIndicators}
                  selectedEmaPeriods={selectedEmaPeriods}
                  drawingTool={drawingTool}
                  setDrawingTool={setDrawingTool}
                  clearLinesTrigger={clearLinesTrigger}
                  height={270}
                />
              ) : chartLoading ? (
                <p>Loading live chart data...</p>
              ) : chartError ? (
                <p className="negative">{chartError}</p>
              ) : (
                <p>No chart data available.</p>
              )}
            </div>

            <div className="indicator-section">
              <h4
                style={{
                  fontSize: '15px',
                  fontWeight: 700,
                  color: '#AAB2C8',
                  marginBottom: '12px',
                  letterSpacing: '0.3px',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #252B40 0%, #101426 100%)',
                  border: '1px solid #30364D',
                }}
              >
                Technical Indicators & Tools
              </h4>

              <div className="indicator-buttons">
                {indicators.map((indicator) => (
                  <button
                    key={indicator}
                    className={activeIndicators.includes(indicator) ? 'active' : ''}
                    onClick={() => toggleIndicator(indicator)}
                  >
                    {indicator}
                  </button>
                ))}
                <button
                  className={drawingTool === 'horizontal' ? 'active' : ''}
                  onClick={() =>
                    setDrawingTool((current) =>
                      current === 'horizontal' ? null : 'horizontal'
                    )
                  }
                >
                  Horizontal Line
                </button>
                <button
                  className={drawingTool === 'vertical' ? 'active' : ''}
                  onClick={() =>
                    setDrawingTool((current) =>
                      current === 'vertical' ? null : 'vertical'
                    )
                  }
                >
                  Vertical Line
                </button>
                <button
                  onClick={() => {
                    setDrawingTool(null)
                    setClearLinesTrigger((previous) => previous + 1)
                  }}
                >
                  Clear Lines
                </button>
              </div>
            </div>

            {activeIndicators.includes('EMA') && (
              <div className="indicator-buttons" style={{ marginTop: 12 }}>
                {emaPeriods.map((period) => (
                  <button
                    key={period}
                    className={selectedEmaPeriods.includes(period) ? 'active' : ''}
                    onClick={() => toggleEmaPeriod(period)}
                  >
                    EMA {period}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {marketType === 'Futures' && (
          <div className="market-analysis-grid">
            <section className="market-panel analysis-panel">
              <div className="market-panel-heading">
                <h3><Activity size={18} /> Open Interest</h3>
                <span className="analysis-tag">Futures Data</span>
              </div>
              <div className="analysis-value">
                <span>Current Open Interest (USD)</span>
                <h2>
                  {futuresLoading
                    ? 'Loading...'
                    : futuresData?.openInterestValue != null
                      ? `$${(futuresData.openInterestValue / 1e9).toFixed(2)}B`
                      : '—'}
                </h2>
                {futuresData?.oiChange24h != null && (
                  <strong className={futuresData.oiChange24h >= 0 ? 'positive' : 'negative'}>
                    {futuresData.oiChange24h >= 0
                      ? <TrendingUp size={15} />
                      : <TrendingDown size={15} />}
                    {futuresData.oiChange24h > 0 ? '+' : ''}
                    {futuresData.oiChange24h.toFixed(2)}%
                  </strong>
                )}
              </div>
              <div className="analysis-detail-row">
                <span>24h OI Change</span>
                <strong className={futuresData?.oiChange24h >= 0 ? 'positive' : 'negative'}>
                  {futuresData?.oiChange24h != null
                    ? `${futuresData.oiChange24h > 0 ? '+' : ''}${futuresData.oiChange24h.toFixed(2)}%`
                    : '—'}
                </strong>
              </div>
              <div className="analysis-detail-row">
                <span>Open Interest (Quantity)</span>
                <strong>
                  {futuresData?.openInterest != null
                    ? Number(futuresData.openInterest).toLocaleString('en-US')
                    : '—'}
                </strong>
              </div>
              <div className="analysis-detail-row">
                <span>OI History</span>
                <strong>{futuresData ? 'Hourly data available' : '—'}</strong>
              </div>
              {futuresError && <p className="negative">{futuresError}</p>}
            </section>

            <section className="market-panel analysis-panel">
              <div className="market-panel-heading">
                <h3><Clock size={18} /> Funding Rate</h3>
                <span className="analysis-tag">Futures Data</span>
              </div>
              <div className="analysis-value">
                <span>Current Funding Rate</span>
                <h2 className={futuresData?.fundingRate >= 0 ? 'positive' : 'negative'}>
                  {futuresLoading
                    ? 'Loading...'
                    : futuresData?.fundingRate != null
                      ? `${futuresData.fundingRate > 0 ? '+' : ''}${futuresData.fundingRate.toFixed(4)}%`
                      : '—'}
                </h2>
                <strong>
                  {futuresData ? 'Live Binance funding rate' : 'Waiting for data'}
                </strong>
              </div>
              <div className="analysis-detail-row">
                <span>Next Funding</span>
                <strong>
                  {futuresData?.nextFundingTime
                    ? new Date(futuresData.nextFundingTime).toLocaleTimeString()
                    : '—'}
                </strong>
              </div>
              <div className="analysis-detail-row">
                <span>Mark Price</span>
                <strong>
                  {futuresData?.markPrice
                    ? `$${formatPrice(futuresData.markPrice)}`
                    : '—'}
                </strong>
              </div>
              <div className="analysis-detail-row">
                <span>Funding Schedule</span>
                <strong>Binance schedule</strong>
              </div>
              {futuresError && <p className="negative">{futuresError}</p>}
            </section>
          </div>
        )}

        <section className="market-panel market-statistics-panel">
          <div className="market-panel-heading">
            <h3>Market Statistics</h3>
            <span className="market-label">Selected Coin</span>
          </div>
          <div className="market-statistics-grid">
            <div>
              <span>24h High</span>
              <strong>
                {marketType === 'Futures'
                  ? futuresStats?.highPrice
                    ? `$${formatPrice(futuresStats.highPrice)}`
                    : 'Loading...'
                  : selectedCoin.high24h != null
                    ? `$${formatPrice(selectedCoin.high24h)}`
                    : '—'}
              </strong>
            </div>
            <div>
              <span>24h Low</span>
              <strong>
                {marketType === 'Futures'
                  ? futuresStats?.lowPrice
                    ? `$${formatPrice(futuresStats.lowPrice)}`
                    : 'Loading...'
                  : selectedCoin.low24h != null
                    ? `$${formatPrice(selectedCoin.low24h)}`
                    : '—'}
              </strong>
            </div>
            <div>
              <span>24h Volume</span>
              <strong>
                {marketType === 'Futures'
                  ? futuresStats?.quoteVolume != null
                    ? formatVolume(futuresStats.quoteVolume)
                    : 'Loading...'
                  : selectedCoin.volume24h != null
                    ? formatVolume(selectedCoin.volume24h)
                    : '—'}
              </strong>
            </div>
            <div>
              <span>Market Cap</span>
              <strong>
                {selectedCoin.marketCap != null
                  ? `$${(selectedCoin.marketCap / 1e9).toFixed(2)}B`
                  : 'Not Available'}
              </strong>
            </div>
            <div>
              <span>Last Updated</span>
              <strong>
                {lastMarketUpdate
                  ? lastMarketUpdate.toLocaleTimeString()
                  : 'Waiting for feed...'}
              </strong>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}

export default MarketData
