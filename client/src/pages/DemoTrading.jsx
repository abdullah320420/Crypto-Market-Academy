
import { useEffect, useMemo, useState } from 'react'

import {
  getDemoAccount,
  placeSpotLimitOrder,
  placeFuturesLimitOrder,
  cancelPendingLimitOrder,
  getDemoMarketPrices,
  executeSpotTrade,
  openFuturesPosition,
  closeFuturesPosition,
  getFuturesPositions,
  checkRewardEligibility,
  claimDemoReward,
} from '../services/demoTradingService'

import {
  Wallet,
  TrendingUp,
  TrendingDown,
  RefreshCw,
  History,
  BriefcaseBusiness,
  ChartNoAxesCombined,
} from 'lucide-react'

const initialMarketCoins = [
  { symbol: 'BTC/USDT', name: 'Bitcoin', price: 96420.5, change: 2.45 },
  { symbol: 'ETH/USDT', name: 'Ethereum', price: 3245.8, change: 1.82 },
  { symbol: 'SOL/USDT', name: 'Solana', price: 185.4, change: 3.21 },
  { symbol: 'BNB/USDT', name: 'BNB', price: 695.2, change: -0.85 },
  { symbol: 'XRP/USDT', name: 'XRP', price: 2.18, change: 4.15 },
  { symbol: 'DOGE/USDT', name: 'Dogecoin', price: 0.32, change: -1.25 },
]

function DemoTrading() {
  // Read navigation parameters to open a requested account tab
  const searchParams = new URLSearchParams(window.location.search)

  const [tradingMode, setTradingMode] = useState('Spot')
  const [selectedCoin, setSelectedCoin] = useState('BTC/USDT')
  const [orderType, setOrderType] = useState('Market')
  const [tradeSide, setTradeSide] = useState('Buy')

  const [amount, setAmount] = useState('100')
  const [limitPrice, setLimitPrice] = useState('')
  const [leverage, setLeverage] = useState('5')
  const [marginMode, setMarginMode] = useState('Isolated')
  const [stopLoss, setStopLoss] = useState('')
  const [takeProfit, setTakeProfit] = useState('')

  const [balance, setBalance] = useState(1000)

  // Store reward eligibility returned by the backend
  const [rewardEligible, setRewardEligible] = useState(false)

  // Store cryptocurrency market data
  const [marketCoins, setMarketCoins] = useState(initialMarketCoins)
  const [holdings, setHoldings] = useState([])

  // Store Spot and Futures Limit Orders waiting for execution
  const [pendingOrders, setPendingOrders] = useState([])
  const [positions, setPositions] = useState([])
  const [history, setHistory] = useState([])

  // Open Trade History automatically when requested from Dashboard
  const [activeTab, setActiveTab] = useState(
    searchParams.get('tab') === 'history' ? 'Trade History' : 'Positions'
  )

  const [notice, setNotice] = useState('')

  // Display a message inside the trading page
  const showNotice = (message) => {
    setNotice(message)
  }

  // =========================================
  // COORDINATED DATA REFRESH
  // =========================================

  useEffect(() => {
    let isMounted = true

    // Prevent overlapping requests
    let accountLoading = false
    let pricesLoading = false
    let positionsLoading = false
    let rewardLoading = false

    // -----------------------------------------
    // REFRESH ACCOUNT, BALANCE, HOLDINGS, HISTORY
    // -----------------------------------------

    const refreshAccount = async () => {
      if (accountLoading) return

      accountLoading = true

      try {
        const response = await getDemoAccount()
        const account = response.data

        if (!isMounted || !account) return

        setBalance(account.balance ?? 1000)
        setHoldings(account.holdings ?? [])
        setPendingOrders(account.pendingOrders ?? [])

        setHistory(
          (account.history ?? []).map((trade, index) => ({
            ...trade,
            id: trade._id || index,
            date: trade.date
              ? new Date(trade.date).toLocaleString()
              : '',
          }))
        )
      } catch (error) {
        console.error(
          'Failed to refresh Demo Trading account:',
          error.response?.data?.message || error.message
        )
      } finally {
        accountLoading = false
      }
    }

    // -----------------------------------------
    // REFRESH LIVE MARKET PRICES
    // -----------------------------------------

    const refreshMarketPrices = async () => {
      if (pricesLoading) return

      pricesLoading = true

      try {
        const response = await getDemoMarketPrices()

        if (!isMounted) return

        setMarketCoins((previousCoins) =>
          previousCoins.map((coin) => {
            const liveCoin = response.data.find(
              (item) => item.symbol === coin.symbol
            )

            return liveCoin
              ? {
                  ...coin,
                  price: Number(liveCoin.price),
                }
              : coin
          })
        )
      } catch (error) {
        console.error(
          'Unable to refresh Demo Trading prices:',
          error.response?.data?.message || error.message
        )
      } finally {
        pricesLoading = false
      }
    }

    // -----------------------------------------
    // REFRESH FUTURES POSITIONS AND UNREALIZED PNL
    // -----------------------------------------

    const refreshFuturesPositions = async () => {
      if (positionsLoading) return

      positionsLoading = true

      try {
        const response = await getFuturesPositions()

        if (!isMounted) return

        setPositions(
          (response.data ?? []).map((position) => ({
            ...position,
            id: position._id,
          }))
        )
      } catch (error) {
        console.error(
          'Unable to refresh Futures positions:',
          error.response?.data?.message || error.message
        )
      } finally {
        positionsLoading = false
      }
    }

    // -----------------------------------------
    // REFRESH DEMO REWARD ELIGIBILITY
    // -----------------------------------------

    const refreshRewardEligibility = async () => {
      if (rewardLoading) return

      rewardLoading = true

      try {
        const response = await checkRewardEligibility()

        if (!isMounted) return

        setRewardEligible(
          Boolean(response.eligible ?? response.data?.eligible)
        )
      } catch (error) {
        console.error(
          'Unable to check reward eligibility:',
          error.response?.data?.message || error.message
        )
      } finally {
        rewardLoading = false
      }
    }

    // -----------------------------------------
    // INITIAL DATA LOAD
    // -----------------------------------------

    refreshAccount()
    refreshMarketPrices()
    refreshFuturesPositions()
    refreshRewardEligibility()

    // -----------------------------------------
    // REFRESH INTERVALS
    // -----------------------------------------

    const accountInterval = setInterval(
      refreshAccount,
      10000
    )

    const marketInterval = setInterval(
      refreshMarketPrices,
      3000
    )

    const positionsInterval = setInterval(
      refreshFuturesPositions,
      3000
    )

    const rewardInterval = setInterval(
      refreshRewardEligibility,
      30000
    )

    // -----------------------------------------
    // CLEANUP
    // -----------------------------------------

    return () => {
      isMounted = false

      clearInterval(accountInterval)
      clearInterval(marketInterval)
      clearInterval(positionsInterval)
      clearInterval(rewardInterval)
    }
  }, [])

  // =========================================
  // ACCOUNT CALCULATIONS
  // =========================================

  const coin = marketCoins.find((item) => item.symbol === selectedCoin)
  const currentPrice = coin?.price ?? 0

  const executionPrice =
    orderType === 'Limit' && Number(limitPrice) > 0
      ? Number(limitPrice)
      : currentPrice

  const totalHoldingsValue = useMemo(() => {
    return holdings.reduce((total, item) => {
      const marketCoin = marketCoins.find(
        (marketItem) => marketItem.symbol === item.symbol
      )

      return total + item.quantity * (marketCoin?.price ?? item.averagePrice)
    }, 0)
  }, [holdings, marketCoins])

  const totalUnrealizedPnL = useMemo(() => {
    return positions.reduce((total, position) => {
      const marketCoin = marketCoins.find(
        (item) => item.symbol === position.symbol
      )

      const price = marketCoin?.price ?? position.currentPrice ?? position.entryPrice

      const pnl =
        position.side === 'Long'
          ? (price - position.entryPrice) * position.quantity
          : (position.entryPrice - price) * position.quantity

      return total + pnl
    }, 0)
  }, [positions, marketCoins])

  const totalEquity =
    balance +
    totalHoldingsValue +
    positions.reduce((total, position) => total + position.margin, 0) +
    totalUnrealizedPnL

  const totalTrades = history.length

  const realizedPnL = history.reduce(
    (total, trade) => total + (trade.pnl ?? 0),
    0
  )

  const canClaimReward = rewardEligible

  const formatPrice = (value) =>
    Number(value).toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })

  const addToHistory = (trade) => {
    setHistory((previous) => [
      {
        id: Date.now() + Math.random(),
        date: new Date().toLocaleString(),
        ...trade,
      },
      ...previous,
    ])
  }

  // =========================================
  // SPOT BUY / SELL
  // =========================================

  const executeSpotOrder = async () => {
    const enteredAmount = Number(amount)

    if (!enteredAmount || enteredAmount <= 0) {
      showNotice('Please enter a valid USDT amount.')
      return
    }

    // Place Spot Limit Order
    if (orderType === 'Limit') {
      const enteredLimitPrice = Number(limitPrice)

      if (!enteredLimitPrice || enteredLimitPrice <= 0) {
        showNotice('Please enter a valid Limit Price.')
        return
      }

      const quantity = enteredAmount / enteredLimitPrice

      try {
        const response = await placeSpotLimitOrder({
          symbol: selectedCoin,
          side: tradeSide.toUpperCase(),
          quantity,
          orderPrice: enteredLimitPrice,
        })

        const account = response.data

        setBalance(account.balance ?? 1000)
        setHoldings(account.holdings ?? [])
        setPendingOrders(account.pendingOrders ?? [])

        showNotice(`Spot Limit ${tradeSide} order placed successfully.`)
      } catch (error) {
        showNotice(
          error.response?.data?.message ||
          'Unable to place Spot Limit Order.'
        )
      }

      return
    }

    if (!currentPrice || currentPrice <= 0) {
      showNotice('Current market price is unavailable.')
      return
    }

    const quantity = enteredAmount / currentPrice

    try {
      const response = await executeSpotTrade({
        symbol: selectedCoin,
        side: tradeSide.toUpperCase(),
        quantity,
      })

      const account = response.data

      setBalance(account.balance ?? 1000)
      setHoldings(account.holdings ?? [])

      setHistory(
        (account.history ?? []).map((trade, index) => ({
          ...trade,
          id: index,
          date: new Date(trade.date).toLocaleString(),
        }))
      )

      showNotice(
        `${tradeSide} order successful: ${quantity.toFixed(6)} ${selectedCoin.split('/')[0]}`
      )
    } catch (error) {
      showNotice(
        error.response?.data?.message ||
        'Unable to execute Spot trade. Please try again.'
      )
    }
  }

  // =========================================
  // FUTURES LONG / SHORT
  // =========================================

  const executeFuturesOrder = async () => {
    const margin = Number(amount)
    const selectedLeverage = Number(leverage)

    if (!margin || margin <= 0) {
      showNotice('Please enter a valid margin amount.')
      return
    }

    if (margin > balance) {
      showNotice('Insufficient virtual USDT balance.')
      return
    }

    // Place Futures Limit Order
    if (orderType === 'Limit') {
      const enteredLimitPrice = Number(limitPrice)

      if (!enteredLimitPrice || enteredLimitPrice <= 0) {
        showNotice('Please enter a valid Limit Price.')
        return
      }

      if (!selectedLeverage || selectedLeverage < 1 || selectedLeverage > 20) {
        showNotice('Leverage must be between 1x and 20x.')
        return
      }

      const positionValue = margin * selectedLeverage
      const quantity = positionValue / enteredLimitPrice

      try {
        const response = await placeFuturesLimitOrder({
          symbol: selectedCoin,
          side: tradeSide,
          quantity,
          orderPrice: enteredLimitPrice,
          leverage: selectedLeverage,
          marginMode,
          stopLoss: Number(stopLoss) || null,
          takeProfit: Number(takeProfit) || null,
        })

        const account = response.data

        setBalance(account.balance ?? 1000)
        setPendingOrders(account.pendingOrders ?? [])

        showNotice(`Futures Limit ${tradeSide} order placed successfully.`)
      } catch (error) {
        showNotice(
          error.response?.data?.message ||
          'Unable to place Futures Limit Order.'
        )
      }

      return
    }

    if (!selectedLeverage || selectedLeverage < 1 || selectedLeverage > 20) {
      showNotice('Leverage must be between 1x and 20x.')
      return
    }

    if (!currentPrice || currentPrice <= 0) {
      showNotice('Current market price is unavailable.')
      return
    }

    const positionValue = margin * selectedLeverage
    const quantity = positionValue / currentPrice

    try {
      const response = await openFuturesPosition({
        symbol: selectedCoin,
        side: tradeSide,
        quantity,
        leverage: selectedLeverage,
        marginMode,
        stopLoss: Number(stopLoss) || null,
        takeProfit: Number(takeProfit) || null,
      })

      const account = response.data

      setBalance(account.balance ?? 1000)
      setHoldings(account.holdings ?? [])

      setPositions(
        (account.positions ?? []).map((position) => ({
          ...position,
          id: position._id,
        }))
      )

      setHistory(
        (account.history ?? []).map((trade, index) => ({
          ...trade,
          id: index,
          date: new Date(trade.date).toLocaleString(),
        }))
      )

      showNotice(`${tradeSide} position opened successfully.`)
    } catch (error) {
      showNotice(
        error.response?.data?.message ||
        'Unable to open Futures position. Please try again.'
      )
    }
  }

  // =========================================
  // CANCEL PENDING LIMIT ORDER
  // =========================================

  const cancelLimitOrder = async (orderId) => {
    try {
      const response = await cancelPendingLimitOrder(orderId)
      const account = response.data

      setBalance(account.balance ?? 1000)
      setHoldings(account.holdings ?? [])
      setPendingOrders(account.pendingOrders ?? [])

      showNotice('Limit Order cancelled successfully.')
    } catch (error) {
      showNotice(
        error.response?.data?.message ||
        'Unable to cancel Limit Order.'
      )
    }
  }

  // =========================================
  // CLOSE FUTURES POSITION
  // =========================================

  const closePosition = async (position) => {
    try {
      const response = await closeFuturesPosition(position.id)
      const account = response.data

      setBalance(account.balance ?? 1000)
      setHoldings(account.holdings ?? [])

      setPositions(
        (account.positions ?? []).map((item) => ({
          ...item,
          id: item._id,
        }))
      )

      setHistory(
        (account.history ?? []).map((trade, index) => ({
          ...trade,
          id: index,
          date: new Date(trade.date).toLocaleString(),
        }))
      )

      const pnl = response.data.realizedPnL ?? 0

      showNotice(
        `Position closed. PnL: ${pnl >= 0 ? '+' : ''}${formatPrice(pnl)} USDT`
      )
    } catch (error) {
      showNotice(
        error.response?.data?.message ||
        'Unable to close Futures position. Please try again.'
      )
    }
  }

  // =========================================
  // EXECUTE SELECTED ORDER
  // =========================================

  const executeOrder = () => {
    setNotice('')

    if (tradingMode === 'Spot') {
      executeSpotOrder()
    } else {
      executeFuturesOrder()
    }
  }

  // =========================================
  // CLAIM DEMO REWARD
  // =========================================

  const claimReward = async () => {
    try {
      const response = await claimDemoReward()
      const account = response.data

      setBalance(account.balance ?? 1000)
      setHoldings(account.holdings ?? [])

      setPositions(
        (account.positions ?? []).map((position) => ({
          ...position,
          id: position._id,
        }))
      )

      setHistory(
        (account.history ?? []).map((trade, index) => ({
          ...trade,
          id: index,
          date: new Date(trade.date).toLocaleString(),
        }))
      )

      showNotice(
        'Congratulations! 1,000 virtual USDT added to your demo wallet.'
      )
    } catch (error) {
      showNotice(
        error.response?.data?.message ||
        'Unable to claim demo reward. Please try again.'
      )
    }
  }

  // =========================================
  // PAGE UI
  // =========================================

  return (
    <div className="demo-page">

      {/* Fixed Header */}
      <div className="demo-header">
        <div>
          <h1>Demo Trading</h1>
          <p>Practice Spot and Futures trading with virtual funds.</p>
        </div>

        <div className="demo-header-label">
          <span className="demo-status-dot"></span>
          Demo Mode
        </div>
      </div>

      {/* Scrollable Content */}
      <div className="demo-scroll-content">

        <div className="demo-account-grid">
          <div className="demo-account-card">
            <Wallet size={21} />
            <p>Available Balance</p>
            <h2>${formatPrice(balance)}</h2>
            <span>Virtual USDT</span>
          </div>

          <div className="demo-account-card">
            <BriefcaseBusiness size={21} />
            <p>Total Equity</p>
            <h2>${formatPrice(totalEquity)}</h2>
            <span>Estimated account value</span>
          </div>

          <div className="demo-account-card">
            <TrendingUp size={21} />
            <p>Unrealized PnL</p>
            <h2 className={totalUnrealizedPnL >= 0 ? 'positive' : 'negative'}>
              {totalUnrealizedPnL >= 0 ? '+' : ''}
              ${formatPrice(totalUnrealizedPnL)}
            </h2>
            <span>Open futures positions</span>
          </div>

          <div className="demo-account-card">
            <History size={21} />
            <p>Total Trades</p>
            <h2>{totalTrades}</h2>
            <span>Completed and opened trades</span>
          </div>
        </div>

        <div className="demo-terminal-grid">

          {/* Order Placement Panel */}
          <section className="demo-panel demo-order-panel">
            <div className="demo-panel-heading">
              <h2>Place Order</h2>
              <span>Virtual Trading</span>
            </div>

            <div className="demo-mode-tabs">
              <button
                className={tradingMode === 'Spot' ? 'active' : ''}
                onClick={() => {
                  setTradingMode('Spot')
                  setTradeSide('Buy')
                  setNotice('')
                }}
              >
                Spot
              </button>

              <button
                className={tradingMode === 'Futures' ? 'active' : ''}
                onClick={() => {
                  setTradingMode('Futures')
                  setTradeSide('Long')
                  setNotice('')
                }}
              >
                Futures
              </button>
            </div>

            <div className="demo-form-group">
              <label>Trading Pair</label>
              <select
                value={selectedCoin}
                onChange={(event) => setSelectedCoin(event.target.value)}
              >
                {marketCoins.map((item) => (
                  <option key={item.symbol} value={item.symbol}>
                    {item.symbol}
                  </option>
                ))}
              </select>
            </div>

            <div className="demo-current-price">
              <span>Current Market Price</span>
              <strong>${formatPrice(currentPrice)}</strong>
            </div>

            <div className="demo-form-group">
              <label>Order Type</label>
              <select
                value={orderType}
                onChange={(event) => setOrderType(event.target.value)}
              >
                <option value="Market">Market Order</option>
                <option value="Limit">Limit Order</option>
              </select>
            </div>

            {orderType === 'Limit' && (
              <div className="demo-form-group">
                <label>Limit Price (USDT)</label>
                <input
                  type="number"
                  value={limitPrice}
                  onChange={(event) => setLimitPrice(event.target.value)}
                  placeholder="Enter limit price"
                  min="0"
                />
              </div>
            )}

            <div className="demo-side-buttons">
              {tradingMode === 'Spot' ? (
                <>
                  <button
                    className={tradeSide === 'Buy' ? 'long active' : 'long'}
                    onClick={() => setTradeSide('Buy')}
                  >
                    Buy
                  </button>

                  <button
                    className={tradeSide === 'Sell' ? 'short active' : 'short'}
                    onClick={() => setTradeSide('Sell')}
                  >
                    Sell
                  </button>
                </>
              ) : (
                <>
                  <button
                    className={tradeSide === 'Long' ? 'long active' : 'long'}
                    onClick={() => setTradeSide('Long')}
                  >
                    Long
                  </button>

                  <button
                    className={tradeSide === 'Short' ? 'short active' : 'short'}
                    onClick={() => setTradeSide('Short')}
                  >
                    Short
                  </button>
                </>
              )}
            </div>

            <div className="demo-form-group">
              <label>
                {tradingMode === 'Spot'
                  ? 'Order Amount (USDT)'
                  : 'Margin (USDT)'}
              </label>

              <input
                type="number"
                min="0"
                value={amount}
                onChange={(event) => setAmount(event.target.value)}
                placeholder="Enter amount"
              />
            </div>

            {tradingMode === 'Futures' && (
              <>
                <div className="demo-form-group">
                  <label>Leverage</label>
                  <select
                    value={leverage}
                    onChange={(event) => setLeverage(event.target.value)}
                  >
                    <option value="1">1x</option>
                    <option value="2">2x</option>
                    <option value="3">3x</option>
                    <option value="5">5x</option>
                    <option value="10">10x</option>
                    <option value="20">20x</option>
                  </select>
                </div>

                <div className="demo-form-group">
                  <label>Margin Mode</label>
                  <select
                    value={marginMode}
                    onChange={(event) => setMarginMode(event.target.value)}
                  >
                    <option value="Isolated">Isolated</option>
                    <option value="Cross">Cross</option>
                  </select>
                </div>

                <div className="demo-form-group">
                  <label>Stop Loss (Optional)</label>
                  <input
                    type="number"
                    min="0"
                    value={stopLoss}
                    onChange={(event) => setStopLoss(event.target.value)}
                    placeholder="Stop loss price"
                  />
                </div>

                <div className="demo-form-group">
                  <label>Take Profit (Optional)</label>
                  <input
                    type="number"
                    min="0"
                    value={takeProfit}
                    onChange={(event) => setTakeProfit(event.target.value)}
                    placeholder="Take profit price"
                  />
                </div>
              </>
            )}

            <button className="demo-primary-button" onClick={executeOrder}>
              {tradingMode === 'Spot'
                ? `Place ${tradeSide} Order`
                : `Open ${tradeSide} Position`}
            </button>

            {notice && <p className="demo-notice">{notice}</p>}

            <p className="demo-disclaimer">
              Demo trading only. No real funds or exchange orders are involved.
            </p>
          </section>

          {/* Market Watch Panel */}
          <section className="demo-panel demo-market-panel">
            <div className="demo-panel-heading">
              <h2>Market Watch</h2>
              <ChartNoAxesCombined size={20} />
            </div>

            <div className="demo-market-list">
              {marketCoins.map((item) => (
                <button
                  key={item.symbol}
                  className={
                    selectedCoin === item.symbol
                      ? 'demo-market-item selected'
                      : 'demo-market-item'
                  }
                  onClick={() => setSelectedCoin(item.symbol)}
                >
                  <div>
                    <strong>{item.symbol}</strong>
                    <span>{item.name}</span>
                  </div>

                  <div>
                    <strong>${formatPrice(item.price)}</strong>
                    <span className={item.change >= 0 ? 'positive' : 'negative'}>
                      {item.change >= 0 ? '+' : ''}
                      {item.change}%
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* Demo Reward Section */}
            <div className="demo-reward-panel">
              <div>
                <h3>Demo Balance Reward</h3>
                <p>
                  Claim another 1,000 virtual USDT when your current demo funds
                  and assets are fully used.
                </p>
              </div>

              <button
                className="demo-primary-button"
                onClick={claimReward}
                disabled={!canClaimReward}
              >
                <RefreshCw size={16} />
                Claim 1,000 USDT
              </button>

              <span>
                {canClaimReward
                  ? 'Reward available'
                  : 'Reward locked — use your current funds first'}
              </span>
            </div>
          </section>
        </div>

        {/* Trading Account Section */}
        <section className="demo-panel demo-bottom-panel">
          <div className="demo-panel-heading">
            <h2>Trading Account</h2>
            <span>Manage your demo activity</span>
          </div>

          <div className="demo-tabs">
            {['Positions', 'Holdings', 'Pending Orders', 'Trade History'].map((tab) => (
              <button
                key={tab}
                className={activeTab === tab ? 'active' : ''}
                onClick={() => setActiveTab(tab)}
              >
                {tab}
              </button>
            ))}
          </div>

          {/* Futures Positions Table */}
          {activeTab === 'Positions' && (
            <div className="demo-table-wrapper">
              <table className="demo-table">
                <thead>
                  <tr>
                    <th>Pair</th>
                    <th>Side</th>
                    <th>Entry Price</th>
                    <th>Quantity</th>
                    <th>Margin</th>
                    <th>Leverage</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {positions.length === 0 ? (
                    <tr>
                      <td colSpan="7">No open futures positions.</td>
                    </tr>
                  ) : (
                    positions.map((position) => (
                      <tr key={position.id}>
                        <td>{position.symbol}</td>

                        <td className={position.side === 'Long' ? 'positive' : 'negative'}>
                          {position.side}
                        </td>

                        <td>${formatPrice(position.entryPrice)}</td>
                        <td>{Number(position.quantity).toFixed(6)}</td>
                        <td>${formatPrice(position.margin)}</td>
                        <td>{position.leverage}x</td>

                        <td>
                          <button
                            className="demo-close-button"
                            onClick={() => closePosition(position)}
                          >
                            Close
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Spot Holdings Table */}
          {activeTab === 'Holdings' && (
            <div className="demo-table-wrapper">
              <table className="demo-table">
                <thead>
                  <tr>
                    <th>Coin</th>
                    <th>Quantity</th>
                    <th>Average Price</th>
                    <th>Current Price</th>
                    <th>Market Value</th>
                  </tr>
                </thead>

                <tbody>
                  {holdings.filter(
                    (item) => Number(item.quantity) > 0.0000005
                  ).length === 0 ? (
                    <tr>
                      <td colSpan="5">No Spot holdings yet.</td>
                    </tr>
                  ) : (
                    holdings
                      .filter((item) => Number(item.quantity) > 0.0000005)
                      .map((item) => {
                        const marketCoin = marketCoins.find(
                          (marketItem) => marketItem.symbol === item.symbol
                        )

                        const price = marketCoin?.price ?? item.averagePrice

                        return (
                          <tr key={item.symbol}>
                            <td>{item.symbol}</td>
                            <td>{Number(item.quantity).toFixed(6)}</td>
                            <td>${formatPrice(item.averagePrice)}</td>
                            <td>${formatPrice(price)}</td>
                            <td>${formatPrice(item.quantity * price)}</td>
                          </tr>
                        )
                      })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Pending Spot and Futures Limit Orders */}
          {activeTab === 'Pending Orders' && (
            <div className="demo-table-wrapper">
              <table className="demo-table">
                <thead>
                  <tr>
                    <th>Pair</th>
                    <th>Type</th>
                    <th>Side</th>
                    <th>Limit Price</th>
                    <th>Quantity</th>
                    <th>Reserved USDT</th>
                    <th>Action</th>
                  </tr>
                </thead>

                <tbody>
                  {pendingOrders.length === 0 ? (
                    <tr>
                      <td colSpan="7">No pending Limit Orders.</td>
                    </tr>
                  ) : (
                    pendingOrders.map((order) => (
                      <tr key={order._id}>
                        <td>{order.symbol}</td>
                        <td>{order.type}</td>
                        <td>{order.side}</td>
                        <td>${formatPrice(order.orderPrice)}</td>
                        <td>{Number(order.quantity).toFixed(6)}</td>
                        <td>${formatPrice(order.reservedAmount ?? 0)}</td>

                        <td>
                          <button
                            className="demo-close-button"
                            onClick={() => cancelLimitOrder(order._id)}
                          >
                            Cancel
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}

          {/* Completed and Open Trade History */}
          {activeTab === 'Trade History' && (
            <div className="demo-table-wrapper">
              <table className="demo-table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Pair</th>
                    <th>Type</th>
                    <th>Side</th>
                    <th>Price / Entry</th>
                    <th>Exit Price</th>
                    <th>Quantity</th>
                    <th>PnL</th>
                    <th>Status</th>
                  </tr>
                </thead>

                <tbody>
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan="9">No trading history available.</td>
                    </tr>
                  ) : (
                    history.map((trade) => (
                      <tr key={trade.id}>
                        <td>{trade.date}</td>
                        <td>{trade.symbol}</td>
                        <td>{trade.type}</td>
                        <td>{trade.side}</td>

                        <td>
                          ${formatPrice(trade.entryPrice ?? trade.price)}
                        </td>

                        <td>
                          {trade.exitPrice != null
                            ? `$${formatPrice(trade.exitPrice)}`
                            : '—'}
                        </td>

                        <td>{Number(trade.quantity ?? 0).toFixed(6)}</td>

                        <td className={(trade.pnl ?? 0) >= 0 ? 'positive' : 'negative'}>
                          {trade.pnl === undefined
                            ? '—'
                            : `${trade.pnl >= 0 ? '+' : ''}$${formatPrice(trade.pnl)}`}
                        </td>

                        <td>
                          {trade.type === 'Futures' ? trade.status : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Demo Trading Summary */}
        <div className="demo-summary-row">
          <div>
            <TrendingUp size={19} />
            <span>Realized PnL</span>
            <strong className={realizedPnL >= 0 ? 'positive' : 'negative'}>
              {realizedPnL >= 0 ? '+' : ''}${formatPrice(realizedPnL)}
            </strong>
          </div>

          <div>
            <TrendingDown size={19} />
            <span>Open Positions</span>
            <strong>{positions.length}</strong>
          </div>

          <div>
            <Wallet size={19} />
            <span>Spot Asset Value</span>
            <strong>${formatPrice(totalHoldingsValue)}</strong>
          </div>
        </div>

      </div>
    </div>
  )
}

export default DemoTrading
