
const mongoose = require("mongoose");

// Store individual spot holdings
const holdingSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      default: 0,
    },
    averagePrice: {
      type: Number,
      default: 0,
    },

    // Track coin quantity reserved by pending Sell orders
reservedQuantity: {
  type: Number,
  default: 0,
},
  },
  { _id: false }
);

// Store open futures positions
const positionSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
    },
    side: {
      type: String,
      enum: ["Long", "Short"],
      required: true,
    },
    entryPrice: {
      type: Number,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    margin: {
      type: Number,
      required: true,
    },
    leverage: {
      type: Number,
      default: 1,
    },
    marginMode: {
      type: String,
      enum: ["Isolated", "Cross"],
      default: "Isolated",
    },
    stopLoss: {
      type: Number,
      default: null,
    },
    takeProfit: {
      type: Number,
      default: null,
    },
  },
  { timestamps: true }
);


// Store Spot and Futures Limit Orders waiting for execution
const pendingOrderSchema = new mongoose.Schema(
  {
    symbol: {
      type: String,
      required: true,
    },
    type: {
      type: String,
      enum: ["Spot", "Futures"],
      required: true,
    },
    side: {
      type: String,
    enum: ["BUY", "SELL", "Long", "Short"],
      required: true,
    },
    orderPrice: {
      type: Number,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
    },
    leverage: {
      type: Number,
      default: 1,
    },
    marginMode: {
      type: String,
      enum: ["Isolated", "Cross"],
      default: "Isolated",
    },
    stopLoss: {
      type: Number,
      default: null,
    },
    takeProfit: {
      type: Number,
      default: null,
    },
    reservedAmount: {
      type: Number,
      default: 0,
    },

    // Reserve coin quantity for pending Spot Sell orders
reservedQuantity: {
  type: Number,
  default: 0,
},
  },
  { timestamps: true }
);


// Store completed and executed trade records
const tradeHistorySchema = new mongoose.Schema(
  {
    // Link a Futures history record with its original position
    positionId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },

    symbol: String,
    type: String,
    side: String,
    quantity: Number,

    // Entry and exit prices for Futures trades
    entryPrice: {
      type: Number,
      default: null,
    },
    exitPrice: {
      type: Number,
      default: null,
    },

    // Keep price field for existing Spot history compatibility
    price: Number,
    value: Number,
    closeValue: {
      type: Number,
      default: null,
    },

    pnl: {
      type: Number,
      default: 0,
    },

    // Track whether a Futures position is still open or closed
    status: {
      type: String,
      enum: ["Open", "Closed"],
      default: "Closed",
    },

    date: {
      type: Date,
      default: Date.now,
    },
    closeDate: {
      type: Date,
      default: null,
    },
  },
  { _id: true }
);
// Main Demo Trading account for each user
const demoTradingSchema = new mongoose.Schema(
  {
    // Each user gets one separate demo trading account
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },

    // Initial virtual trading balance
    balance: {
      type: Number,
      default: 1000,
      min: 0,
    },

    // Store user's current spot holdings
    holdings: {
      type: [holdingSchema],
      default: [],
    },

    // Store user's open futures positions
    positions: {
      type: [positionSchema],
      default: [],
    },

    // Store user's trading history
    history: {
      type: [tradeHistorySchema],
      default: [],
    },


// Store limit orders waiting for their target market price
pendingOrders: {
  type: [pendingOrderSchema],
  default: [],
},


    // Track how many times the user has claimed a demo reward
    rewardClaims: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  { timestamps: true }
);

// Export Demo Trading model
module.exports = mongoose.model("DemoTrading", demoTradingSchema);
