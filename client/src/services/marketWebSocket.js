
import { useEffect } from 'react';

// Shared Dashboard market WebSocket connection.
// This connection stays alive when the Dashboard component unmounts.

const listeners = new Set();

let marketSocket = null;
let reconnectTimer = null;
let reconnectAttempts = 0;

let isConnected = false;
let latestMarketData = null;
let lastUpdateTime = 0;

// Determine the correct backend WebSocket URL.
const getMarketSocketUrl = () => {
  if (import.meta.env.VITE_WS_URL) {
    return import.meta.env.VITE_WS_URL;
  }

  const apiBaseUrl =
    import.meta.env.VITE_API_URL ||
    'http://localhost:5000/api';

  return apiBaseUrl
    .replace(/\/api\/?$/, '')
    .replace(/^http:/, 'ws:')
    .replace(/^https:/, 'wss:')
    .replace(/\/$/, '') + '/ws/market';
};

// Notify all currently subscribed Dashboard components.
const notifyListeners = () => {
  const update = {
    data: latestMarketData,
    connected: isConnected,
    updatedAt: lastUpdateTime,
  };

  listeners.forEach((listener) => {
    listener(update);
  });
};

// Schedule automatic reconnection.
const scheduleReconnect = () => {
  if (reconnectTimer) return;

  reconnectAttempts += 1;

  const delay = Math.min(
    2000 * Math.pow(2, reconnectAttempts - 1),
    30000
  );

  console.warn(
    `Market WebSocket reconnecting in ${delay / 1000} seconds.`
  );

  reconnectTimer = setTimeout(() => {
    reconnectTimer = null;
    connectMarketSocket();
  }, delay);
};

// Create the shared WebSocket connection.
const connectMarketSocket = () => {
  if (
    marketSocket &&
    (
      marketSocket.readyState === WebSocket.OPEN ||
      marketSocket.readyState === WebSocket.CONNECTING
    )
  ) {
    return;
  }

  try {
    const socket = new WebSocket(getMarketSocketUrl());

    marketSocket = socket;

    socket.onopen = () => {
      if (marketSocket !== socket) return;

      reconnectAttempts = 0;
      isConnected = true;

      console.log('Live market WebSocket connected.');

      notifyListeners();
    };

    socket.onmessage = (event) => {
      if (marketSocket !== socket) return;

      try {
        const liveData = JSON.parse(event.data);

        const validPayload =
          liveData &&
          Array.isArray(liveData.topCoins) &&
          Array.isArray(liveData.gainers) &&
          Array.isArray(liveData.losers);

        if (!validPayload) return;

        latestMarketData = liveData;
        lastUpdateTime = Date.now();

        notifyListeners();
      } catch (error) {
        console.error(
          'Market WebSocket message error:',
          error.message
        );
      }
    };

    socket.onerror = () => {
      // onclose handles reconnection.
    };

    socket.onclose = () => {
      if (marketSocket !== socket) return;

      marketSocket = null;
      isConnected = false;

      notifyListeners();

      scheduleReconnect();
    };

  } catch (error) {
    isConnected = false;

    notifyListeners();

    console.error(
      'Market WebSocket connection error:',
      error.message
    );

    scheduleReconnect();
  }
};

// Subscribe to the shared market connection.
export const subscribeToMarketSocket = (listener) => {
  listeners.add(listener);

  // Immediately provide the latest available data.
  listener({
    data: latestMarketData,
    connected: isConnected,
    updatedAt: lastUpdateTime,
  });

  // Start the connection only if needed.
  connectMarketSocket();

  // Remove the component listener without closing the socket.
  return () => {
    listeners.delete(listener);
  };
};
