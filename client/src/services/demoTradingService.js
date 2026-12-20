
// Import the shared Axios instance
// It automatically attaches the logged-in user's JWT token
import API from './api'

// Get the logged-in user's Demo Trading account
export const getDemoAccount = async () => {
  const response = await API.get('/demo-trading/account')
  return response.data
}

// Get live cryptocurrency prices for Demo Trading
export const getDemoMarketPrices = async () => {
  const response = await API.get('/demo-trading/prices')
  return response.data
}

// Execute a Spot Buy or Sell order
export const executeSpotTrade = async (tradeData) => {
  const response = await API.post('/demo-trading/spot-trade', tradeData)
  return response.data
}

// Place a new Spot Limit Buy or Sell order
export const placeSpotLimitOrder = async (orderData) => {
  const response = await API.post('/demo-trading/spot-limit', orderData)
  return response.data
}

// Place a new Futures Limit Long or Short order
export const placeFuturesLimitOrder = async (orderData) => {
  const response = await API.post('/demo-trading/futures-limit', orderData)
  return response.data
}

// Cancel an existing pending Spot Limit Order
export const cancelPendingLimitOrder = async (orderId) => {
  const response = await API.post('/demo-trading/limit/cancel', {
    orderId,
  })
  return response.data
}

// Open a new Futures Long or Short position
export const openFuturesPosition = async (positionData) => {
  const response = await API.post('/demo-trading/futures/open', positionData)
  return response.data
}

// Close an existing Futures position
export const closeFuturesPosition = async (positionId) => {
  const response = await API.post('/demo-trading/futures/close', {
    positionId,
  })
  return response.data
}

// Get all open Futures positions with unrealized PnL
export const getFuturesPositions = async () => {
  const response = await API.get('/demo-trading/futures/positions')
  return response.data
}

// Check whether the user can claim another 1000 demo USDT
export const checkRewardEligibility = async () => {
  const response = await API.get('/demo-trading/reward/eligibility')
  return response.data
}

// Claim another 1000 virtual USDT
export const claimDemoReward = async () => {
  const response = await API.post('/demo-trading/reward/claim')
  return response.data
}
