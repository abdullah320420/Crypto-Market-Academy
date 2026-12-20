
const Parser = require("rss-parser");

// Create RSS parser to read news feeds
const parser = new Parser({
  timeout: 15000, // Stop waiting if the news feed takes too long
});

// Official CoinDesk RSS feed
const NEWS_FEED_URL =
  "https://www.coindesk.com/arc/outboundfeeds/rss/";

// Store news temporarily to avoid repeatedly requesting the feed
let cachedNews = [];
let lastFetched = 0;

// Fetch latest cryptocurrency news
const getLatestNews = async () => {
  try {
    // Reuse cached news for 5 minutes
    const currentTime = Date.now();

    if (cachedNews.length > 0 && currentTime - lastFetched < 300000) {
      return cachedNews;
    }

    // Read and parse the RSS feed
    const feed = await parser.parseURL(NEWS_FEED_URL);

    // Keep only the latest 10 news headlines
    const news = feed.items.slice(0, 10).map((item) => ({
      title: item.title || "Untitled News",
      link: item.link || "",
      publishedAt: item.isoDate || item.pubDate || null,
      source: "CoinDesk",
    }));

    // Update temporary cache
    cachedNews = news;
    lastFetched = currentTime;

    return news;
  } catch (error) {
    console.error("Crypto News Error:", error.message);
    throw new Error("Unable to fetch latest crypto news");
  }
};

// Export news function for the controller
module.exports = { getLatestNews };
