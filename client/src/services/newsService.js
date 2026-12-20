
import API from './api'

// Fetch the latest crypto news from our backend
export const getLatestNews = async () => {
  const response = await API.get('/news/latest')
  return response.data.data
}
