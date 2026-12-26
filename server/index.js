
const express = require("express");
const http = require("http");
const cors = require("cors");
require("dotenv").config();

const connectDB = require("./config/db");
const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const marketRoutes = require("./routes/marketRoutes");
const newsRoutes = require("./routes/newsRoutes");
const watchlistRoutes = require("./routes/watchlistRoutes");
const lessonRoutes = require("./routes/lessonRoutes");
const adminRoutes = require("./routes/adminRoutes");
const demoTradingRoutes = require("./routes/demoTradingRoutes");
const aiChatRoutes = require("./routes/aiChatRoutes");
const aiStrategyRoutes = require("./routes/aiStrategyRoutes");
const backtestRoutes = require("./routes/backtestRoutes");
const createMarketWebSocket = require("./services/marketWebSocket");
const { startFuturesMonitor } = require("./services/futuresMonitor");

const app = express();
const server = http.createServer(app);

// Diagnostic: Detect incoming WebSocket upgrade requests
server.on("upgrade", (request, socket, head) => {
  console.log("[WS DIAGNOSTIC] Upgrade request received:", {
    url: request.url,
    host: request.headers.host,
    origin: request.headers.origin,
    upgrade: request.headers.upgrade,
    connection: request.headers.connection,
    websocketVersion: request.headers["sec-websocket-version"],
  });

  socket.on("close", () => {
    console.log(
      "[WS DIAGNOSTIC] Upgrade socket closed:",
      request.url
    );
  });

  socket.on("error", (error) => {
    console.error(
      "[WS DIAGNOSTIC] Upgrade socket error:",
      request.url,
      error.message
    );
  });
});

// Initialize live market WebSocket
createMarketWebSocket(server);

// Middleware
app.use(cors());
app.use(express.json({ limit: "8mb" }));

// Test Route
app.get("/", (req, res) => {
  res.send("Crypto Market Academy Backend is Running!");
});

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/market", marketRoutes);
app.use("/api/news", newsRoutes);
app.use("/api/watchlist", watchlistRoutes);
app.use("/api/lessons", lessonRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/demo-trading", demoTradingRoutes);
app.use("/api/ai-chats", aiChatRoutes);
app.use("/api/ai-strategy", aiStrategyRoutes);
app.use("/api/backtest", backtestRoutes);

// Server Configuration
const PORT = process.env.PORT || 5000;
const HOST = "0.0.0.0";

const startServer = async () => {
  await connectDB();

  startFuturesMonitor();

  server.listen(PORT, HOST, () => {
    console.log(`Server is running on ${HOST}:${PORT}`);
  });
};

startServer().catch((error) => {
  console.error("Server startup failed:", error);
  process.exit(1);
});
