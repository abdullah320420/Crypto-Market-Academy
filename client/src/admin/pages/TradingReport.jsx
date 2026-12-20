
import { useEffect, useState } from 'react'

import {
  ChartNoAxesCombined,
  Users,
  Activity,
  TrendingUp,
  TrendingDown,
  Clock,
  RefreshCw,
  Wallet,
  Target,
} from 'lucide-react'

// Import Admin Trading Report API
import { getTradingReport } from '../../services/adminService'

// Admin page for monitoring demo trading activity
function TradingReport() {
  const [report, setReport] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Store the selected user for individual Trading Report filtering
  const [selectedUserId, setSelectedUserId] = useState('')

  // Fetch trading report from the backend
  const fetchReport = async () => {
    try {
      setLoading(true)
      setError('')

      const data = await getTradingReport()
      setReport(data)
    } catch (err) {
      console.error('Trading Report Error:', err)

      setError(
        err.response?.data?.message ||
        'Unable to load Trading Report'
      )
    } finally {
      setLoading(false)
    }
  }

  // Load report when the page opens
  useEffect(() => {
    fetchReport()
  }, [])

  // Get all users from the trading report
  const users = report?.users || []

  // Automatically select the first available user
  useEffect(() => {
    if (
      users.length > 0 &&
      !users.some((user) => user.userId === selectedUserId)
    ) {
      setSelectedUserId(users[0].userId)
    }
  }, [users, selectedUserId])

  // Read overall statistics and individual user records
  const stats = report?.stats || {}

  // Get only the selected user's trading statistics
  const selectedUser = users.find(
    (user) => user.userId === selectedUserId
  )

  // Use selected user's data for all trading cards
  const displayStats = selectedUser || {}

  // Prepare statistics for the currently selected user
  const statCards = [
    {
      label: 'Trading Accounts',
      value: selectedUser ? 1 : 0,
      icon: Users,
    },
    {
      label: 'Total Trades',
      value: displayStats.totalTrades || 0,
      icon: Activity,
    },
    {
      label: 'Spot Trades',
      value: displayStats.spotTrades || 0,
      icon: Wallet,
    },
    {
      label: 'Futures Trades',
      value: displayStats.futuresTrades || 0,
      icon: ChartNoAxesCombined,
    },
    {
      label: 'Open Trades',
      value: displayStats.openTrades || 0,
      icon: Clock,
    },
    {
      label: 'Closed Trades',
      value: displayStats.closedTrades || 0,
      icon: Target,
    },
    {
      label: 'Profitable Trades',
      value: displayStats.profitableTrades || 0,
      icon: TrendingUp,
    },
    {
      label: 'Losing Trades',
      value: displayStats.losingTrades || 0,
      icon: TrendingDown,
    },
  ]

  // Individual user trading summary cards
  const summaryCards = [
    {
      label: 'Realized PnL',
      value: `${(displayStats.totalRealizedPnL || 0) >= 0 ? '+' : ''}${Number(displayStats.totalRealizedPnL || 0).toFixed(2)} USDT`,
      className:
        (displayStats.totalRealizedPnL || 0) >= 0
          ? 'positive-pnl'
          : 'negative-pnl',
      icon: TrendingUp,
    },
    {
      label: 'Open Futures Positions',
      value: displayStats.openPositions || 0,
      className: '',
      icon: Activity,
    },
    {
      label: 'Pending Limit Orders',
      value: displayStats.pendingOrders || 0,
      className: '',
      icon: Clock,
    },
  ]

  // Format currency values for table display
  const formatAmount = (amount) => {
    return Number(amount || 0).toFixed(2)
  }

  return (
    <div className="admin-trading-report-page">

      {/* Fixed Trading Report heading */}
      <div className="admin-page-heading admin-trading-report-header">
        <div>
          <h1>Trading Report</h1>
          <p>Monitor platform demo trading performance</p>
        </div>

        {/* Refresh report data */}
        <button
          className="admin-report-refresh"
          onClick={fetchReport}
          disabled={loading}
          title="Refresh Trading Report"
        >
          <RefreshCw size={18} />
          Refresh
        </button>
      </div>

      {/* Independently scrollable Trading Report content */}
      <div className="admin-trading-report-scroll">

        {/* Loading state */}
        {loading && (
          <div className="admin-trading-state-card">
            <RefreshCw size={25} className="admin-trading-loading-icon" />
            <h3>Loading Trading Report</h3>
            <p>Please wait while trading data is being fetched.</p>
          </div>
        )}

        {/* Error state */}
        {!loading && error && (
          <div className="admin-trading-state-card admin-trading-error">
            <Activity size={28} />
            <h3>Unable to Load Report</h3>
            <p>{error}</p>

            <button onClick={fetchReport}>
              <RefreshCw size={16} />
              Try Again
            </button>
          </div>
        )}

        {/* Trading report after successful API response */}
        {!loading && !error && (
          <>
            {/* Trading performance overview */}
            <div className="admin-page-content admin-trading-overview">

              <div className="admin-section-heading">
                <div>
                  <h2>Trading Performance Overview</h2>
                  <p>Individual Demo Trading account statistics</p>
                </div>

                {/* Select user for individual trading statistics */}
                <div className="admin-trading-filter">
                  <label htmlFor="trading-user-select">
                    Select Trading Account
                  </label>

                  <select
                    id="trading-user-select"
                    className="admin-trading-user-select"
                    value={selectedUserId}
                    onChange={(e) => setSelectedUserId(e.target.value)}
                    disabled={users.length === 0}
                  >
                    {users.length === 0 && (
                      <option value="">No users available</option>
                    )}

                    {users.map((user) => (
                      <option key={user.userId} value={user.userId}>
                        {user.name} (@{user.username})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Individual user statistics cards */}
              <div className="admin-stats-grid admin-trading-stats-grid">
                {statCards.map((card) => {
                  const Icon = card.icon

                  return (
                    <div className="admin-stat-card" key={card.label}>
                      <div className="admin-stat-info">
                        <p>{card.label}</p>
                        <h3>{Number(card.value).toLocaleString()}</h3>
                      </div>

                      <Icon size={27} />
                    </div>
                  )
                })}
              </div>

              {/* Additional trading summary cards */}
              <div className="admin-trading-summary-grid">
                {summaryCards.map((card) => {
                  const Icon = card.icon

                  return (
                    <div
                      className="admin-trading-summary-card"
                      key={card.label}
                    >
                      <div className="admin-trading-summary-info">
                        <span>{card.label}</span>
                        <h3 className={card.className}>{card.value}</h3>
                      </div>

                      <div className="admin-trading-summary-icon">
                        <Icon size={23} />
                      </div>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Individual user trading activity */}
            <div className="admin-page-content admin-trading-users">

              <div className="admin-section-heading">
                <div>
                  <h2>Individual Trading Activity</h2>
                  <p>Demo Trading performance of registered users</p>
                </div>

                <div className="admin-trading-user-count">
                  <Users size={16} />
                  {users.length} Accounts
                </div>
              </div>

              {users.length === 0 ? (
                <div className="admin-trading-empty">
                  <Wallet size={30} />
                  <h3>No Trading Accounts Found</h3>
                  <p>No users have started Demo Trading yet.</p>
                </div>
              ) : (
                <div className="admin-table-wrapper">
                  <table className="admin-users-table">
                    <thead>
                      <tr>
                        <th>User</th>
                        <th>Email</th>
                        <th>Balance</th>
                        <th>Total Trades</th>
                        <th>Spot</th>
                        <th>Futures</th>
                        <th>Open</th>
                        <th>Closed</th>
                        <th>Realized PnL</th>
                        <th>Pending Orders</th>
                      </tr>
                    </thead>

                    <tbody>
                      {users.map((user) => (
                        <tr key={user.userId || user.email}>
                          <td>
                            <div className="admin-trading-user-cell">
                              <strong>{user.name || 'N/A'}</strong>
                              <small>@{user.username || 'N/A'}</small>
                            </div>
                          </td>

                          <td>{user.email}</td>

                          <td className="admin-trading-balance">
                            {formatAmount(user.balance)} USDT
                          </td>

                          <td>{user.totalTrades || 0}</td>
                          <td>{user.spotTrades || 0}</td>
                          <td>{user.futuresTrades || 0}</td>
                          <td>{user.openTrades || 0}</td>
                          <td>{user.closedTrades || 0}</td>

                          <td
                            className={
                              Number(user.totalRealizedPnL || 0) >= 0
                                ? 'positive-pnl'
                                : 'negative-pnl'
                            }
                          >
                            {Number(user.totalRealizedPnL || 0) >= 0 ? '+' : ''}
                            {formatAmount(user.totalRealizedPnL)} USDT
                          </td>

                          <td>{user.pendingOrders || 0}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  )
}

export default TradingReport
