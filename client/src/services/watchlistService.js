
import API from './api'

// Get the logged-in user's saved watchlist
export const getUserWatchlist = async () => {
  const response = await API.get('/watchlist')
  return response.data.data
}

// Add a cryptocurrency to the watchlist
export const addWatchlistCoin = async (symbol) => {
  const response = await API.post('/watchlist', { symbol })
  return response.data.data
}

// Remove a cryptocurrency from the watchlist
export const removeWatchlistCoin = async (symbol) => {
  const response = await API.delete(`/watchlist/${symbol}`)
  return response.data.data
}
