
const { getLatestNews } = require("../services/newsService");

// Send latest cryptocurrency news to the frontend
const fetchLatestNews = async (req, res) => {
  try {
    const news = await getLatestNews();

    res.status(200).json({
      success: true,
      count: news.length,
      data: news,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch latest crypto news",
    });
  }
};

// Export controller for the news route
module.exports = { fetchLatestNews };
