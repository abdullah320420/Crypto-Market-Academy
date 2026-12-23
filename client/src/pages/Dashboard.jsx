
import { useEffect, useRef, useState } from 'react'
import ReactMarkdown from 'react-markdown'
import { useNavigate } from 'react-router-dom'

import { getAllLessons } from '../services/lessonService'
import { getLatestNews } from '../services/newsService'

import {
  getUserWatchlist,
  addWatchlistCoin,
  removeWatchlistCoin,
} from '../services/watchlistService'

import {
  getMarketOverview,
  getGlobalMarketData,
} from '../services/marketService'

import {
  getDemoAccount,
  getFuturesPositions,
} from '../services/demoTradingService'

import {
  Bitcoin,
  TrendingUp,
  TrendingDown,
  Newspaper,
  BookOpen,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Star,
} from 'lucide-react'

function Dashboard() {
  const navigate = useNavigate()

  // Store live market data
  const [marketData, setMarketData] = useState({
    topCoins: [],
    gainers: [],
    losers: [],
  })

  // Store global market statistics
  const [globalMarketData, setGlobalMarketData] = useState({
    marketCap: null,
    marketCapChange: null,
    bitcoinDominance: null,
  })

  const [latestNews, setLatestNews] = useState([])
  const [newsLoading, setNewsLoading] = useState(true)
  const [newsError, setNewsError] = useState('')

  const [learningLessons, setLearningLessons] = useState([])
  const [learningLoading, setLearningLoading] = useState(true)
  const [selectedLearningLesson, setSelectedLearningLesson] =
    useState(null)

  // Watchlist states
  const [watchlist, setWatchlist] = useState([])
  const [watchlistLoading, setWatchlistLoading] = useState(true)
  const [watchlistError, setWatchlistError] = useState('')
  const [selectedCoin, setSelectedCoin] = useState('BTC')

  // Market loading states
  const [marketLoading, setMarketLoading] = useState(true)
  const [marketError, setMarketError] = useState('')
  const [marketSocketConnected, setMarketSocketConnected] =
    useState(false)

  const lastWebSocketUpdateRef = useRef(0)

  // Demo Trading states
  const [demoAccount, setDemoAccount] = useState(null)
  const [demoFuturesPositions, setDemoFuturesPositions] =
    useState([])

  // Fetch Demo Account and Futures Positions independently
  // Prevent overlapping requests and update each section separately
  useEffect(() => {
    let isMounted = true
    let accountRequestRunning = false
    let positionsRequestRunning = false

    const fetchDemoAccountData = async () => {
      if (accountRequestRunning) return

      accountRequestRunning = true

      try {
        const result = await getDemoAccount()

        if (!isMounted) return

        setDemoAccount(result?.data || null)
      } catch (error) {
        if (isMounted) {
          console.error(
            'Unable to load Dashboard Demo Trading account:',
            error.message
          )
        }
      } finally {
        accountRequestRunning = false
      }
    }

    const fetchFuturesPositionsData = async () => {
      if (positionsRequestRunning) return

      positionsRequestRunning = true

      try {
        const result = await getFuturesPositions()

        if (!isMounted) return

        const positions = result?.data

        setDemoFuturesPositions(
          Array.isArray(positions) ? positions : []
        )
      } catch (error) {
        if (isMounted) {
          console.error(
            'Unable to load Dashboard Futures positions:',
            error.message
          )
        }
      } finally {
        positionsRequestRunning = false
      }
    }

    const fetchDemoTradingData = () => {
      fetchDemoAccountData()
      fetchFuturesPositionsData()
    }

    fetchDemoTradingData()

    const refreshInterval = setInterval(
      fetchDemoTradingData,
      15000
    )

    return () => {
      isMounted = false
      clearInterval(refreshInterval)
    }
  }, [])

  // REST supplies initial and fallback market data.
  // Recent WebSocket updates take priority over older REST responses.
  useEffect(() => {
    let isMounted = true
    let requestRunning = false

    const fetchMarketData = async () => {
      if (requestRunning) return

      requestRunning = true

      try {
        const data = await getMarketOverview()

        if (!isMounted) return

        const validPayload =
          data &&
          Array.isArray(data.topCoins) &&
          Array.isArray(data.gainers) &&
          Array.isArray(data.losers)

        if (!validPayload) {
          throw new Error('Invalid market overview response')
        }

        const websocketWasRecentlyFresh =
          Date.now() - lastWebSocketUpdateRef.current < 75000

        if (!websocketWasRecentlyFresh) {
          setMarketData((previous) => ({
            ...previous,
            ...data,
          }))
        }

        setMarketError('')
      } catch (error) {
        if (isMounted) {
          setMarketError(
            'Unable to load live market data.'
          )

          console.error(
            'Dashboard market REST error:',
            error.message
          )
        }
      } finally {
        requestRunning = false

        if (isMounted) {
          setMarketLoading(false)
        }
      }
    }

    fetchMarketData()

    const interval = setInterval(
      fetchMarketData,
      60000
    )

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  // Fetch global market statistics
  useEffect(() => {
    let isMounted = true
    let requestRunning = false

    const fetchGlobalMarketData = async () => {
      if (requestRunning) return

      requestRunning = true

      try {
        const data = await getGlobalMarketData()

        if (isMounted && data) {
          setGlobalMarketData(data)
        }
      } catch (error) {
        if (isMounted) {
          console.error(
            'Global market data error:',
            error.message
          )
        }
      } finally {
        requestRunning = false
      }
    }

    fetchGlobalMarketData()

    const interval = setInterval(
      fetchGlobalMarketData,
      300000
    )

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  // Fetch latest crypto news
  useEffect(() => {
    let isMounted = true
    let requestRunning = false

    const fetchNews = async () => {
      if (requestRunning) return

      requestRunning = true

      try {
        const news = await getLatestNews()

        if (isMounted) {
          setLatestNews(
            Array.isArray(news) ? news : []
          )

          setNewsError('')
        }
      } catch (error) {
        if (isMounted) {
          setNewsError(
            'Unable to load crypto news right now.'
          )

          console.error(
            'Latest crypto news error:',
            error.message
          )
        }
      } finally {
        requestRunning = false

        if (isMounted) {
          setNewsLoading(false)
        }
      }
    }

    fetchNews()

    const interval = setInterval(
      fetchNews,
      300000
    )

    return () => {
      isMounted = false
      clearInterval(interval)
    }
  }, [])

  // Fetch learning lessons
  useEffect(() => {
    let isMounted = true

    const fetchLearningLessons = async () => {
      try {
        const lessons = await getAllLessons()

        if (isMounted) {
          setLearningLessons(
            Array.isArray(lessons) ? lessons : []
          )
        }
      } catch (error) {
        if (isMounted) {
          console.error(
            'Learning lessons error:',
            error.message
          )
        }
      } finally {
        if (isMounted) {
          setLearningLoading(false)
        }
      }
    }

    fetchLearningLessons()

    return () => {
      isMounted = false
    }
  }, [])

  // Fetch user's saved watchlist
  useEffect(() => {
    let isMounted = true

    const fetchWatchlist = async () => {
      try {
        const savedCoins = await getUserWatchlist()

        if (isMounted) {
          setWatchlist(
            Array.isArray(savedCoins) ? savedCoins : []
          )

          setWatchlistError('')
        }
      } catch (error) {
        if (isMounted) {
          setWatchlistError(
            'Unable to load your watchlist.'
          )

          console.error(
            'Watchlist loading error:',
            error.message
          )
        }
      } finally {
        if (isMounted) {
          setWatchlistLoading(false)
        }
      }
    }

    fetchWatchlist()

    return () => {
      isMounted = false
    }
  }, [])

  // Connect to backend live market WebSocket.
  // Automatically use the current browser hostname.
  // REST polling remains available as fallback.
  useEffect(() => {
    let marketSocket = null
    let reconnectTimer = null
    let reconnectAttempts = 0
    let isMounted = true

    const connectMarketSocket = () => {
      if (!isMounted) return

      try {
        const protocol =
          window.location.protocol === 'https:'
            ? 'wss:'
            : 'ws:'

        const socketUrl =
  import.meta.env.VITE_WS_URL ||
  `${protocol}//${window.location.hostname}:5000/ws/market`

        marketSocket = new WebSocket(socketUrl)

        marketSocket.onopen = () => {
          if (!isMounted) return

          reconnectAttempts = 0

          setMarketSocketConnected(true)

          console.log(
            'Live market WebSocket connected.'
          )
        }

        marketSocket.onmessage = (event) => {
          try {
            const liveData = JSON.parse(event.data)

            const validPayload =
              liveData &&
              Array.isArray(liveData.topCoins) &&
              Array.isArray(liveData.gainers) &&
              Array.isArray(liveData.losers)

            if (!validPayload || !isMounted) return

            lastWebSocketUpdateRef.current = Date.now()

            setMarketData((previous) => ({
              ...previous,
              ...liveData,
            }))

            setMarketError('')
            setMarketLoading(false)
          } catch (error) {
            console.error(
              'Live market update error:',
              error.message
            )
          }
        }

        marketSocket.onerror = () => {
          // onclose handles reconnection
        }

        marketSocket.onclose = () => {
          if (!isMounted) return

          setMarketSocketConnected(false)

          reconnectAttempts += 1

          const reconnectDelay = Math.min(
            2000 * reconnectAttempts,
            30000
          )

          console.warn(
            `Market WebSocket disconnected. Retrying in ${
              reconnectDelay / 1000
            } seconds.`
          )

          if (reconnectTimer) {
            clearTimeout(reconnectTimer)
          }

          reconnectTimer = setTimeout(
            connectMarketSocket,
            reconnectDelay
          )
        }
      } catch (error) {
        if (!isMounted) return

        setMarketSocketConnected(false)

        reconnectAttempts += 1

        const reconnectDelay = Math.min(
          2000 * reconnectAttempts,
          30000
        )

        reconnectTimer = setTimeout(
          connectMarketSocket,
          reconnectDelay
        )

        console.warn(
          'Market WebSocket connection failed:',
          error.message
        )
      }
    }

    connectMarketSocket()

    return () => {
      isMounted = false

      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
      }

      if (marketSocket) {
        marketSocket.onclose = null
        marketSocket.close()
      }
    }
  }, [])

  // Calculate Demo Trading PnL
  const realizedPnL = (
    demoAccount?.history || []
  ).reduce(
    (total, trade) =>
      total + (Number(trade.pnl) || 0),
    0
  )

  const unrealizedPnL =
    demoFuturesPositions.reduce(
      (total, position) =>
        total +
        (Number(position.unrealizedPnL) || 0),
      0
    )

  const totalDemoPnL =
    realizedPnL + unrealizedPnL

  const virtualBalance =
    Number(demoAccount?.balance) || 0

  const openPositionsCount =
    demoAccount?.positions?.length || 0

  const totalTradesCount =
    demoAccount?.history?.length || 0

  // Format Demo Trading currency
  const formatDemoCurrency = (value) =>
    `$${(
      Number.isFinite(Number(value))
        ? Number(value)
        : 0
    ).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`

  // Find Bitcoin and Ethereum
  const bitcoin = marketData.topCoins.find(
    (coin) => coin.symbol === 'BTC'
  )

  const ethereum = marketData.topCoins.find(
    (coin) => coin.symbol === 'ETH'
  )

  // Format market price with higher precision
  const formatPrice = (price) =>
    price !== undefined &&
    price !== null &&
    Number.isFinite(Number(price))
      ? Number(price).toLocaleString('en-US', {
          style: 'currency',
          currency: 'USD',
          minimumFractionDigits: 2,
          maximumFractionDigits: 8,
        })
      : 'Loading...'

  // Format percentage changes
  const formatChange = (change) => {
    const numericChange =
      Number.parseFloat(change)

    return Number.isFinite(numericChange)
      ? `${
          numericChange >= 0 ? '+' : ''
        }${numericChange.toFixed(2)}%`
      : '—'
  }

  // Format market capitalization
  const formatMarketCap = (value) => {
    if (value === null || value === undefined) {
      return 'Loading...'
    }

    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      notation: 'compact',
      maximumFractionDigits: 2,
    }).format(value)
  }

  // Dashboard market statistics
  const marketStats = [
    {
      label: 'BTC Price',
      value: formatPrice(bitcoin?.price),
      change: formatChange(bitcoin?.change),
      positive: (bitcoin?.change ?? 0) >= 0,
    },
    {
      label: 'ETH Price',
      value: formatPrice(ethereum?.price),
      change: formatChange(ethereum?.change),
      positive: (ethereum?.change ?? 0) >= 0,
    },
    {
      label: 'Total Market Cap',
      value: formatMarketCap(
        globalMarketData.marketCap
      ),
      change: formatChange(
        globalMarketData.marketCapChange
      ),
      positive:
        (globalMarketData.marketCapChange ?? 0) >= 0,
    },
    {
      label: 'BTC Dominance',
      value:
        globalMarketData.bitcoinDominance !== null
          ? `${globalMarketData.bitcoinDominance.toFixed(2)}%`
          : 'Loading...',
      change: null,
      positive: true,
    },
  ]

  // Add a coin to the watchlist
  const handleAddCoin = async () => {
    try {
      const updatedWatchlist =
        await addWatchlistCoin(selectedCoin)

      setWatchlist(updatedWatchlist)
      setWatchlistError('')
    } catch (error) {
      console.error(
        'Add watchlist coin error:',
        error.message
      )

      setWatchlistError(
        'Unable to add this coin.'
      )
    }
  }

  // Remove a coin from the watchlist
  const handleRemoveCoin = async (symbol) => {
    try {
      const updatedWatchlist =
        await removeWatchlistCoin(symbol)

      setWatchlist(updatedWatchlist)
      setWatchlistError('')
    } catch (error) {
      console.error(
        'Remove watchlist coin error:',
        error.message
      )

      setWatchlistError(
        'Unable to remove this coin.'
      )
    }
  }

  return (
    <div className="dashboard-page">

      {/* Fixed Dashboard Header */}
      <div className="dashboard-heading">
        <div>
          <h1>Dashboard</h1>
          <p>
            Welcome back! Here's your crypto market overview.
          </p>
        </div>

        <div className="dashboard-date">
          <span>Market Status</span>
          <strong>
            <span className="status-dot"></span>
            {marketSocketConnected
              ? ' Live Market'
              : ' Market Reconnecting'}
          </strong>
        </div>
      </div>

      {/* Scrollable Dashboard Content */}
      <div className="dashboard-scroll-content">

        {/* Market Statistics */}
        <div className="market-stats-grid">
          {marketStats.map((stat) => (
            <div
              className="market-stat-card"
              key={stat.label}
            >
              <p>{stat.label}</p>
              <h2>{stat.value}</h2>

              {stat.change !== null && (
                <span
                  className={
                    stat.positive
                      ? 'positive'
                      : 'negative'
                  }
                >
                  {stat.positive ? (
                    <ArrowUpRight size={16} />
                  ) : (
                    <ArrowDownRight size={16} />
                  )}

                  {stat.change}
                  <small>24h</small>
                </span>
              )}
            </div>
          ))}
        </div>

        {/* Main Dashboard Sections */}
        <div className="dashboard-main-grid">

          {/* Top Coins */}
          <section className="dashboard-panel coins-panel">
            <div className="panel-heading">
              <div>
                <h3>Top Coins</h3>
                <p>Popular cryptocurrencies</p>
              </div>

              <Bitcoin size={21} />
            </div>

            {marketError &&
              marketData.topCoins.length === 0 && (
                <p className="market-error">
                  {marketError}
                </p>
              )}

            {marketLoading &&
              marketData.topCoins.length === 0 && (
                <p>Loading market prices...</p>
              )}

            <div className="coin-table">
              {marketData.topCoins.map((coin) => (
                <div
                  className="coin-row"
                  key={coin.symbol}
                >
                  <div className="coin-name">
                    <strong>{coin.symbol}</strong>
                    <span>{coin.name}</span>
                  </div>

                  <div className="coin-price">
                    <strong>
                      {formatPrice(coin.price)}
                    </strong>

                    <span
                      className={
                        coin.positive
                          ? 'positive'
                          : 'negative'
                      }
                    >
                      {coin.change}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Gainers and Losers */}
          <section className="dashboard-panel movers-panel">
            <div className="panel-heading">
              <div>
                <h3>Top Gainers</h3>
                <p>Best performing coins</p>
              </div>

              <TrendingUp
                size={21}
                className="positive"
              />
            </div>

            {marketData.gainers.map((coin) => (
              <div
                className="mover-row"
                key={coin.name}
              >
                <strong>{coin.name}</strong>

                <span className="positive">
                  {formatChange(coin.change)}
                </span>
              </div>
            ))}

            <div className="panel-divider"></div>

            <div className="panel-heading losers-heading">
              <div>
                <h3>Top Losers</h3>
                <p>Lowest performing coins</p>
              </div>

              <TrendingDown
                size={21}
                className="negative"
              />
            </div>

            {marketData.losers.map((coin) => (
              <div
                className="mover-row"
                key={coin.name}
              >
                <strong>{coin.name}</strong>

                <span className="negative">
                  {formatChange(coin.change)}
                </span>
              </div>
            ))}

          </section>

        </div>

        {/* Bottom Dashboard Sections */}
        <div className="dashboard-bottom-grid">

          {/* Watchlist */}
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h3>My Watchlist</h3>
                <p>Your favourite cryptocurrencies</p>
              </div>

              <Star size={20} />
            </div>

            <div className="watchlist-controls">
              <select
                value={selectedCoin}
                onChange={(e) =>
                  setSelectedCoin(e.target.value)
                }
              >
                <option value="BTC">
                  Bitcoin (BTC)
                </option>
                <option value="ETH">
                  Ethereum (ETH)
                </option>
                <option value="SOL">
                  Solana (SOL)
                </option>
                <option value="XRP">XRP</option>
              </select>

              <button
                onClick={handleAddCoin}
                disabled={watchlist.includes(selectedCoin)}
              >
                Add Coin
              </button>
            </div>

            {watchlistError && (
              <p className="watchlist-error">
                {watchlistError}
              </p>
            )}

            <div className="watchlist-list">
              {watchlistLoading ? (
                <p>Loading your watchlist...</p>
              ) : watchlist.length > 0 ? (
                watchlist.map((symbol) => {
                  const coin = marketData.topCoins.find(
                    (item) => item.symbol === symbol
                  )

                  return (
                    <div
                      className="watchlist-item"
                      key={symbol}
                    >
                      <div>
                        <strong>{symbol}</strong>

                        <span>
                          {coin
                            ? formatPrice(coin.price)
                            : 'Price unavailable'}
                        </span>
                      </div>

                      <button
                        onClick={() =>
                          handleRemoveCoin(symbol)
                        }
                      >
                        Remove
                      </button>
                    </div>
                  )
                })
              ) : (
                <div className="empty-state">
                  <Star size={25} />

                  <p>
                    Your watchlist is empty. Add your
                    favourite coins.
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Latest Crypto News */}
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h3>Latest Crypto News</h3>
                <p>Market news highlights</p>
              </div>

              <Newspaper size={20} />
            </div>

            <div className="news-list">
              {latestNews.length > 0 ? (
                latestNews.slice(0, 5).map(
                  (news, index) => (
                    <article
                      className="news-item"
                      key={`${news.link}-${index}`}
                    >
                      <a
                        href={news.link}
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        {news.title}
                      </a>

                      <div className="news-meta">
                        <span>{news.source}</span>

                        <span>
                          {news.publishedAt
                            ? new Date(
                                news.publishedAt
                              ).toLocaleString()
                            : 'Date unavailable'}
                        </span>
                      </div>
                    </article>
                  )
                )
              ) : (
                <div className="empty-state">
                  <Newspaper size={25} />

                  <p>
                    {newsLoading
                      ? 'Loading latest crypto news...'
                      : newsError ||
                        'No news available right now.'}
                  </p>
                </div>
              )}
            </div>
          </section>

          {/* Learning Content Preview */}
          <section className="dashboard-panel">
            <div className="panel-heading">
              <div>
                <h3>Learning Content</h3>
                <p>Continue your learning journey</p>
              </div>

              <BookOpen size={20} />
            </div>

            <div className="learning-shortcut-list">
              {learningLoading ? (
                <p>Loading learning lessons...</p>
              ) : learningLessons.length > 0 ? (
                learningLessons.slice(0, 3).map(
                  (lesson) => (
                    <div
                      className="learning-shortcut-item"
                      key={lesson._id}
                      onClick={() =>
                        setSelectedLearningLesson(lesson)
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (
                          e.key === 'Enter' ||
                          e.key === ' '
                        ) {
                          e.preventDefault()

                          setSelectedLearningLesson(
                            lesson
                          )
                        }
                      }}
                    >
                      <div>
                        <strong>{lesson.title}</strong>

                        <p>
                          {lesson.category} • {lesson.level}
                        </p>
                      </div>
                    </div>
                  )
                )
              ) : (
                <div className="empty-state">
                  <BookOpen size={25} />

                  <p>No learning lessons available.</p>
                </div>
              )}
            </div>

            <button
              className="learning-view-all-btn"
              onClick={() => navigate('/learning')}
            >
              View All Lessons
            </button>
          </section>

        </div>

        {/* Demo Trading Summary */}
        <section className="dashboard-panel demo-dashboard-panel">
          <div className="panel-heading">
            <div>
              <h3>Demo Trading Summary</h3>
              <p>
                Your virtual trading account overview
              </p>
            </div>

            <Wallet size={21} />
          </div>

          <div className="demo-stats-grid">
            <div>
              <p>Available Balance</p>

              <h2>
                {demoAccount
                  ? formatDemoCurrency(virtualBalance)
                  : 'Loading...'}
              </h2>
            </div>

            <div>
              <p>Total PnL</p>

              <h2
                className={
                  totalDemoPnL >= 0
                    ? 'positive'
                    : 'negative'
                }
              >
                {demoAccount
                  ? `${
                      totalDemoPnL >= 0 ? '+' : '-'
                    }${formatDemoCurrency(
                      Math.abs(totalDemoPnL)
                    )}`
                  : 'Loading...'}
              </h2>
            </div>

            <div>
              <p>Open Positions</p>

              <h2>
                {demoAccount
                  ? openPositionsCount
                  : 'Loading...'}
              </h2>
            </div>

            <div>
              <p>Total Trades</p>

              <h2>
                {demoAccount
                  ? totalTradesCount
                  : 'Loading...'}
              </h2>
            </div>
          </div>

          {/* Recent Trading Activities */}
          <div className="demo-recent-trades">
            <div className="panel-heading">
              <div>
                <h3>Recent Trades</h3>
                <p>Your latest trading activity</p>
              </div>
            </div>

            {(demoAccount?.history || []).length > 0 ? (
              [...demoAccount.history]
                .reverse()
                .slice(0, 5)
                .map((trade, index) => (
                  <div
                    className="demo-trade-row"
                    key={trade._id || index}
                  >
                    <div>
                      <strong>
                        {trade.symbol?.replace(
                          'USDT',
                          ''
                        ) || 'Crypto'}
                      </strong>

                      <span>
                        {trade.type} {trade.side || ''}
                      </span>
                    </div>

                    <div>
                      <strong>
                        {formatDemoCurrency(
                          trade.value || 0
                        )}
                      </strong>

                      <span
                        className={
                          (Number(trade.pnl) || 0) >= 0
                            ? 'positive'
                            : 'negative'
                        }
                      >
                        PnL:{' '}
                        {formatDemoCurrency(
                          trade.pnl || 0
                        )}
                      </span>
                    </div>

                    <span className="demo-trade-date">
                      {trade.date
                        ? new Date(
                            trade.date
                          ).toLocaleDateString()
                        : 'Date unavailable'}
                    </span>
                  </div>
                ))
            ) : (
              <div className="empty-state">
                <Wallet size={25} />

                <p>
                  No trading activity yet. Start Demo
                  Trading to see your trades here.
                </p>
              </div>
            )}
          </div>

          <button
            className="learning-view-all-btn"
            onClick={() =>
              navigate('/demo-trading?tab=history')
            }
          >
            View All Trades
          </button>
        </section>

      </div>

      {/* Dashboard Learning Lesson Preview Modal */}
      {selectedLearningLesson && (
        <div
          className="lesson-modal-backdrop"
          onClick={() =>
            setSelectedLearningLesson(null)
          }
        >
          <div
            className="lesson-modal"
            onClick={(event) =>
              event.stopPropagation()
            }
          >
            <div className="lesson-modal-heading">
              <span>Lesson Preview</span>

              <button
                onClick={() =>
                  setSelectedLearningLesson(null)
                }
              >
                ✕
              </button>
            </div>

            <span className="lesson-category">
              {selectedLearningLesson.category}
            </span>

            <h2>{selectedLearningLesson.title}</h2>

            <p>
              {selectedLearningLesson.description}
            </p>

            <div className="lesson-preview-info">
              <span>
                {selectedLearningLesson.level}
              </span>

              <span>
                {selectedLearningLesson.duration}
              </span>
            </div>

            {/* Display the complete learning article */}
            <div className="lesson-preview-note">
              <BookOpen size={20} />

              <div className="lesson-article-content">
                {selectedLearningLesson.content ? (
                  <ReactMarkdown>
                    {selectedLearningLesson.content}
                  </ReactMarkdown>
                ) : (
                  <p>Full article is coming soon.</p>
                )}
              </div>
            </div>

            <button
              className="lesson-close-button"
              onClick={() =>
                setSelectedLearningLesson(null)
              }
            >
              Close Preview
            </button>
          </div>
        </div>
      )}

    </div>
  )
}

export default Dashboard
