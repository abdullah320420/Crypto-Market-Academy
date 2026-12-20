
import API from './api'

// Get all saved AI conversations
export const getAIChats = async () => {
  const response = await API.get('/ai-chats')
  return response.data
}

// Create a new AI conversation
export const createAIChat = async () => {
  const response = await API.post('/ai-chats')
  return response.data
}

// Send a message with a unique ID to support safe retry handling
export const sendAIMessage = async (chatId, message, requestId) => {
  const response = await API.post(`/ai-chats/${chatId}/messages`, {
    message,
    requestId,
  })

  return response.data
}

// Delete an existing AI conversation
export const deleteAIChat = async (chatId) => {
  const response = await API.delete(`/ai-chats/${chatId}`)
  return response.data
}

// Generate a trading strategy using the selected configuration
export const generateAIStrategy = async (strategyConfig) => {
  const response = await API.post('/ai-strategy/generate', strategyConfig)
  return response.data
}

// Run historical backtesting using the selected strategy configuration
export const runAIStrategyBacktest = async (strategyConfig) => {
  const response = await API.post('/backtest/run', strategyConfig)
  return response.data
}