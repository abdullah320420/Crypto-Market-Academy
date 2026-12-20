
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
  { name: 'Bitcoin', symbol: 'BTC/USDT', price: '96,420.50', change: '+2.45%', positive: true },
  { name: 'Ethereum', symbol: 'ETH/USDT', price: '3,245.80', change: '+1.82%', positive: true },
  { name: 'Solana', symbol: 'SOL/USDT', price: '185.30', change: '-1.24%', positive: false },
  { name: 'XRP', symbol: 'XRP/USDT', price: '2.42', change: '+3.16%', positive: true },
  { name: 'BNB', symbol: 'BNB/USDT', price: '645.20', change: '+0.85%', positive: true },
  { name: 'Dogecoin', symbol: 'DOGE/USDT', price: '0.32', change: '-0.75%', positive: false },
  { name: 'Cardano', symbol: 'ADA/USDT', price: '0.89', change: '+1.20%', positive: true },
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

  const sign = value > 0 ? '+' : ''
  return `${sign}${value.toFixed(2)}%`
}

const formatVolume = (volume) => {
  const value = Number(volume)

  if (!Number.isFinite(value)) return '—'

  if (value >= 1e9) return `$${(value / 1e9).toFixed(2)}B`
  if (value >= 1e6) return `$${(value / 1e6).toFixed(2)}M`

  return `$${value.toLocaleString('en-US', {
    maximumFractionDigits: 2,
  })}`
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

  // Fetch market capitalization once.
  useEffect(() => {
    let isActive = true

    const fetchMarketCaps = async () => {
      try {
        const marketCoins = await getMarketCoins()

        if (!isActive || !marketCoins?.length) return

        setCoins((currentCoins) =>
          currentCoins.map((coin) => {
            const updatedCoin = marketCoins.find(
              (item) => item.symbol === coin.symbol
            )

            return {
              ...coin,
              marketCap: updatedCoin?.marketCap ?? coin.marketCap ?? null,
            }
          })
        )

        setSelectedCoin((currentCoin) => {
          const updatedCoin = marketCoins.find(
            (item) => item.symbol === currentCoin.symbol
          )

          return updatedCoin
            ? {
                ...currentCoin,
                marketCap: updatedCoin.marketCap ?? null,
              }
            : currentCoin
        })
      } catch (error) {
        console.error('Market Cap Fetch Error:', error)
      }
    }

    fetchMarketCaps()

    return () => {
      isActive = false
    }
  }, [])

  // Connect to the existing backend Spot market WebSocket.
  useEffect(() => {
    let isActive = true
    let marketSocket

    try {
      const protocol =
        window.location.protocol === 'https:' ? 'wss:' : 'ws:'

      const socketUrl = `${protocol}//${window.location.hostname}:5000/ws/market`

      marketSocket = new WebSocket(socketUrl)

      marketSocket.onmessage = (event) => {
        if (!isActive) return

        try {
          const liveData = JSON.parse(event.data)

          if (liveData.marketCoins?.length > 0) {
            setCoins((currentCoins) =>
              liveData.marketCoins.map((liveCoin) => {
                const existingCoin = currentCoins.find(
                  (coin) => coin.symbol === liveCoin.symbol
                )

                return {
                  ...liveCoin,
                  marketCap: existingCoin?.marketCap ?? null,
                }
              })
            )

            setLastMarketUpdate(new Date())

            setSelectedCoin((currentCoin) => {
              const updatedCoin = liveData.marketCoins.find(
                (coin) => coin.symbol === currentCoin.symbol
              )

              if (!updatedCoin) return currentCoin

              return {
                ...updatedCoin,
                marketCap: currentCoin.marketCap ?? null,
              }
            })
          }
        } catch (error) {
          console.error('Live Market Data Error:', error)
        }
      }

      marketSocket.onerror = () => {
        console.error('Market Data WebSocket connection error')
      }
    } catch (error) {
      console.error('Market WebSocket Setup Error:', error)
    }

    return () => {
      isActive = false

      if (marketSocket) {
        marketSocket.close()
      }
    }
  }, [])

  // Fetch initial Futures Open Interest and Funding information.
  useEffect(() => {
    if (marketType !== 'Futures') return

    let isActive = true
    let requestInProgress = false

    const fetchFuturesData = async (showLoading = false) => {
      if (requestInProgress) return

      requestInProgress = true

      try {
        if (showLoading) {
          setFuturesLoading(true)
        }

        setFuturesError('')

        const symbol = selectedCoin.symbol.replace('/', '')
        const data = await getFuturesMarketData(symbol)

        if (isActive) {
          setFuturesData(data)
        }
      } catch (error) {
        console.error('Futures Data Error:', error)

        if (isActive) {
          setFuturesError('Unable to load Futures data.')
        }
      } finally {
        requestInProgress = false

        if (isActive && showLoading) {
          setFuturesLoading(false)
        }
      }
    }

    fetchFuturesData(true)

    const refreshInterval = setInterval(
      () => fetchFuturesData(false),
      1000
    )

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
        const socketUrl =
          `wss://fstream.binance.com/ws/${symbol}@markPrice@1s`

        socket = new WebSocket(socketUrl)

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

            if (!Number.isFinite(markPrice) || markPrice <= 0) {
              return
            }

            setFuturesData((currentData) => {
              if (!currentData) {
                return {
                  markPrice,
                  fundingRate: Number.isFinite(fundingRate)
                    ? fundingRate * 100
                    : 0,
                  nextFundingTime: Number.isFinite(nextFundingTime)
                    ? nextFundingTime
                    : null,
                }
              }

              return {
                ...currentData,
                markPrice,
                ...(Number.isFinite(fundingRate)
                  ? { fundingRate: fundingRate * 100 }
                  : {}),
                ...(Number.isFinite(nextFundingTime)
                  ? { nextFundingTime }
                  : {}),
              }
            })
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

          const delay = Math.min(
            2000 * Math.pow(2, reconnectAttempts - 1),
            1000
          )

          console.warn(
            `Futures Mark Price reconnecting in ${delay / 1000}s`
          )

          reconnectTimer = setTimeout(
            connectMarkPriceStream,
            delay
          )
        }
      } catch (error) {
        console.error('Futures WebSocket Setup Error:', error)

        if (isActive) {
          reconnectTimer = setTimeout(
            connectMarkPriceStream,
            5000
          )
        }
      }
    }

    connectMarkPriceStream()

    return () => {
      isActive = false

      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
      }

      if (
        socket &&
        (
          socket.readyState === WebSocket.OPEN ||
          socket.readyState === WebSocket.CONNECTING
        )
      ) {
        socket.close()
      }
    }
  }, [selectedCoin.symbol, marketType])

  // Fetch Futures 24-hour statistics.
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

        if (isActive) {
          setFuturesStats(data)
        }
      } catch (error) {
        console.error('Futures Statistics Error:', error)
      } finally {
        requestInProgress = false
      }
    }

    fetchFuturesStats()

    const refreshInterval = setInterval(fetchFuturesStats, 1000)

    return () => {
      isActive = false
      clearInterval(refreshInterval)
    }
  }, [selectedCoin.symbol, marketType])

  // Fetch historical candles once when symbol, timeframe or market changes.
  // Live candle updates are handled by MarketCandlestickChart WebSocket.
  useEffect(() => {
    let isActive = true

    const symbol = selectedCoin.symbol.replace('/', '')
    const interval = timeframe.toLowerCase()

    const fetchCandles = async () => {
      try {
        setChartLoading(true)
        setChartError('')

        const data =
          marketType === 'Futures'
            ? await getFuturesMarketCandles(
                symbol,
                interval,
                CHART_CANDLE_LIMIT
              )
            : await getMarketCandles(
                symbol,
                interval,
                CHART_CANDLE_LIMIT
              )

        if (isActive && Array.isArray(data)) {
          setCandles(data)
        }
      } catch (error) {
        console.error('Chart Data Error:', error)

        if (isActive) {
          setChartError('Unable to load chart data. Please try again.')
        }
      } finally {
        if (isActive) {
          setChartLoading(false)
        }
      }
    }

    fetchCandles()

    return () => {
      isActive = false
    }
  }, [selectedCoin.symbol, timeframe, marketType])

  const filteredCoins = coins.filter((coin) =>
    `${coin.name} ${coin.symbol}`
      .toLowerCase()
      .includes(search.toLowerCase())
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
              $
              {formatPrice(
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
                    className={
                      activeIndicators.includes(indicator) ? 'active' : ''
                    }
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
                    className={
                      selectedEmaPeriods.includes(period) ? 'active' : ''
                    }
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
                  <strong
                    className={
                      futuresData.oiChange24h >= 0 ? 'positive' : 'negative'
                    }
                  >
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
                <strong
                  className={
                    futuresData?.oiChange24h >= 0 ? 'positive' : 'negative'
                  }
                >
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

              {futuresError && (
                <p className="negative">{futuresError}</p>
              )}
            </section>

            <section className="market-panel analysis-panel">
              <div className="market-panel-heading">
                <h3><Clock size={18} /> Funding Rate</h3>
                <span className="analysis-tag">Futures Data</span>
              </div>

              <div className="analysis-value">
                <span>Current Funding Rate</span>

                <h2
                  className={
                    futuresData?.fundingRate >= 0 ? 'positive' : 'negative'
                  }
                >
                  {futuresLoading
                    ? 'Loading...'
                    : futuresData?.fundingRate != null
                      ? `${futuresData.fundingRate > 0 ? '+' : ''}${futuresData.fundingRate.toFixed(4)}%`
                      : '—'}
                </h2>

                <strong>
                  {futuresData
                    ? 'Live Binance funding rate'
                    : 'Waiting for data'}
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

              {futuresError && (
                <p className="negative">{futuresError}</p>
              )}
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
