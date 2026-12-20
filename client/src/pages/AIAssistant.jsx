// React hooks for chat state, loading and automatic history loading
import { useEffect, useState } from 'react'

// Icons used throughout the AI Assistant
import {
  Bot,
  Plus,
  Send,
  Trash2,
  MessageSquare,
  TrendingUp,
  BookOpen,
  Lightbulb,
  Activity,
  Sparkles,
  UserRound,
  Menu,
  X,
} from 'lucide-react'

// AI Assistant backend API functions
import {
  getAIChats,
  createAIChat,
  sendAIMessage,
  deleteAIChat,
  generateAIStrategy,
  runAIStrategyBacktest,
} from '../services/aiService'

// Render AI responses with proper Markdown formatting
import ReactMarkdown from 'react-markdown'

const quickPrompts = [
  {
    title: 'Trading Questions',
    description: 'Ask anything about crypto trading',
    icon: TrendingUp,
    prompt: 'Explain the basics of cryptocurrency trading.',
  },
  {
    title: 'Concept Explanation',
    description: 'Understand ICT, SMC and technical concepts',
    icon: BookOpen,
    prompt: 'Explain liquidity, order blocks and fair value gaps.',
  },
  {
    title: 'Strategy Guidance',
    description: 'Learn about trading strategies',
    icon: Lightbulb,
    prompt: 'Give me a simple trading strategy for beginners.',
  },
  {
    title: 'OI & Funding Analysis',
    description: 'Understand open interest and funding rates',
    icon: Activity,
    prompt: 'Explain how open interest and funding rates help in market analysis.',
  },
]

function AIAssistant() {
  // Store conversations loaded from MongoDB
  const [chats, setChats] = useState([])
  const [activeChatId, setActiveChatId] = useState(null)
  const [message, setMessage] = useState('')

  // Control mobile chat history drawer
  const [historyOpen, setHistoryOpen] = useState(false)

  // Track the selected AI Assistant mode
  const [assistantMode, setAssistantMode] = useState('questioning')

  // Track the selected section inside Strategy Mode
  const [strategyType, setStrategyType] = useState(null)

  // Store the generated trading strategy
  const [generatedStrategy, setGeneratedStrategy] = useState('')

  // Track strategy generation loading state
  const [isGeneratingStrategy, setIsGeneratingStrategy] = useState(false)

  // Store any strategy generation error
  const [strategyError, setStrategyError] = useState('')

  // Track historical backtesting loading status
  const [isRunningBacktest, setIsRunningBacktest] = useState(false)

  // Store historical backtesting results
  const [backtestResult, setBacktestResult] = useState(null)

  // Store any backtesting error
  const [backtestError, setBacktestError] = useState('')

  // Strategy configuration settings
  const [strategyConfig, setStrategyConfig] = useState({
    symbol: 'BTCUSDT',
    marketType: 'spot',
    timeframe: '1h',
    direction: 'both',

    // EMA indicator settings
    useEMA: true,
    fastEMA: 9,
    slowEMA: 21,

    // RSI indicator settings
    useRSI: true,
    rsiPeriod: 14,
    rsiOversold: 30,
    rsiOverbought: 70,

    // Risk management settings
    stopLoss: 2,
    takeProfit: 4,
  })

  // Update an individual strategy setting
  function updateStrategyConfig(field, value) {
    setStrategyConfig((previous) => ({
      ...previous,
      [field]: value,
    }))
  }

  // Send selected settings to backend and generate a trading strategy
  async function handleGenerateStrategy() {
    try {
      setIsGeneratingStrategy(true)
      setStrategyError('')
      setGeneratedStrategy('')

      // Request strategy from the backend
      const response = await generateAIStrategy(strategyConfig)

      // Save the generated strategy
      setGeneratedStrategy(response.strategy)
    } catch (error) {
      console.error('Strategy generation error:', error)

      // Show a useful error message
      setStrategyError(
        error.response?.data?.message ||
          'Unable to generate strategy. Please try again.'
      )
    } finally {
      setIsGeneratingStrategy(false)
    }
  }

  // Run historical strategy backtesting using backend API
  async function handleRunBacktest() {
    try {
      // Start loading and clear previous results/errors
      setIsRunningBacktest(true)
      setBacktestError('')
      setBacktestResult(null)

      // Send selected strategy settings to the backtesting engine
      const response = await runAIStrategyBacktest(strategyConfig)

      // Store calculated backtesting results
      setBacktestResult(response)
    } catch (error) {
      console.error('Strategy backtesting error:', error)

      // Display a useful error message
      setBacktestError(
        error.response?.data?.message ||
          'Unable to run backtesting. Please try again.'
      )
    } finally {
      // Stop the loading state
      setIsRunningBacktest(false)
    }
  }

  // Track chat history loading status
  const [loadingChats, setLoadingChats] = useState(true)

  // Track message sending status
  const [sendingMessage, setSendingMessage] = useState(false)

  // Store failed messages so they can be retried with the same request ID
  const [failedRequest, setFailedRequest] = useState(null)

  // Load saved conversations when the AI Assistant page opens
  useEffect(() => {
    const loadChats = async () => {
      try {
        const savedChats = await getAIChats()

        // Convert MongoDB chat data into the frontend format
        const formattedChats = savedChats.map((chat) => ({
          id: chat._id,
          title: chat.title,
          messages: chat.messages.map((item) => ({
            role: item.role,
            text: item.content,
          })),
        }))

        setChats(formattedChats)

        // Automatically open the most recent conversation
        if (formattedChats.length > 0) {
          setActiveChatId(formattedChats[0].id)
        }
      } catch (error) {
        console.error('Failed to load AI chat history:', error)
      } finally {
        setLoadingChats(false)
      }
    }

    loadChats()
  }, [])

  // Find the currently selected conversation
  const activeChat = chats.find((chat) => chat.id === activeChatId)

  // Create a new conversation in the backend
  async function createNewChat() {
    try {
      const newChat = await createAIChat()

      // Convert backend chat into frontend format
      const formattedChat = {
        id: newChat._id,
        title: newChat.title,
        messages: [],
      }

      // Add the new conversation to the sidebar
      setChats((previous) => [formattedChat, ...previous])

      // Open the newly created conversation
      setActiveChatId(formattedChat.id)
      setMessage('')

      // Close mobile history drawer
      setHistoryOpen(false)
    } catch (error) {
      console.error('Failed to create new AI chat:', error)
      alert('Unable to create a new conversation. Please try again.')
    }
  }

  // Delete a conversation from MongoDB
  async function deleteChat(chatId) {
    try {
      // Delete the selected conversation from the backend
      await deleteAIChat(chatId)

      // Remove the deleted conversation from frontend state
      const remainingChats = chats.filter((chat) => chat.id !== chatId)

      setChats(remainingChats)

      // If the active conversation was deleted, open another one
      if (activeChatId === chatId) {
        if (remainingChats.length > 0) {
          setActiveChatId(remainingChats[0].id)
        } else {
          setActiveChatId(null)
        }
      }
    } catch (error) {
      console.error('Failed to delete AI chat:', error)
      alert('Unable to delete this conversation. Please try again.')
    }
  }

  // Send a message to the real AI Assistant
  async function sendMessage(text = message) {
    const cleanMessage = text.trim()

    if (!cleanMessage || !activeChat || sendingMessage) return

    // Store the current conversation ID before sending
    const currentChatId = activeChatId

    // Reuse the failed request ID when retrying the same message
    const requestId =
      failedRequest?.chatId === currentChatId &&
      failedRequest?.message === cleanMessage
        ? failedRequest.requestId
        : crypto.randomUUID()

    // Do not add the same user message again when retrying
    const isRetryRequest =
      failedRequest?.chatId === currentChatId &&
      failedRequest?.message === cleanMessage

    if (!isRetryRequest) {
      // Show a new user message immediately
      setChats((previous) =>
        previous.map((chat) =>
          chat.id === currentChatId
            ? {
                ...chat,
                messages: [
                  ...chat.messages,
                  { role: 'user', text: cleanMessage },
                ],
              }
            : chat
        )
      )
    }

    // Clear the input and show loading state
    setMessage('')
    setSendingMessage(true)

    try {
      // Send the message to the backend and receive the AI response
      const response = await sendAIMessage(
        currentChatId,
        cleanMessage,
        requestId
      )

      // Clear the previous failed request after a successful response
      setFailedRequest(null)

      // Use the complete backend conversation, including the AI reply
      const updatedChat = {
        id: response.chat._id,
        title: response.chat.title,
        messages: response.chat.messages.map((item) => ({
          role: item.role,
          text: item.content,
        })),
      }

      // Update the conversation with saved messages and AI response
      setChats((previous) =>
        previous.map((chat) =>
          chat.id === currentChatId ? updatedChat : chat
        )
      )
    } catch (error) {
      console.error('Failed to send AI message:', error)

      // Keep the failed request details for a safe retry
      setFailedRequest({
        chatId: currentChatId,
        message: cleanMessage,
        requestId,
      })

      alert(
        error.response?.data?.message ||
          'AI Assistant could not respond. Please try again.'
      )
    } finally {
      setSendingMessage(false)
    }
  }

  function handleSubmit(event) {
    event.preventDefault()
    sendMessage()
  }

  return (
    <div className="ai-page">

      {/* Mobile history button in its own separate row */}
      <div className="ai-mobile-history-row">
        <button
          type="button"
          className="ai-mobile-history-toggle"
          onClick={() => setHistoryOpen((prev) => !prev)}
          aria-label="Open chat history"
          aria-expanded={historyOpen}
        >
          <Menu size={19} />
          <span>History</span>
        </button>
      </div>

      {/* Chat history sidebar */}
      <aside
        className={`ai-history-panel ${historyOpen ? 'mobile-open' : ''}`}
      >
        <div className="ai-history-header">
          <div className="ai-brand">
            <div className="ai-brand-icon">
              <Bot size={22} />
            </div>

            <div>
              <h2>AI Assistant</h2>
              <span>Crypto Market Academy</span>
            </div>
          </div>

          {/* Close button inside mobile history drawer */}
          <button
            type="button"
            className="ai-mobile-history-close"
            onClick={() => setHistoryOpen(false)}
            aria-label="Close chat history"
          >
            <X size={20} />
          </button>

          

          <button
            className="ai-new-chat-button"
            onClick={createNewChat}
          >
            <Plus size={17} />
            New Chat
          </button>
        </div>

        <div className="ai-history-title">
          <span>CHAT HISTORY</span>
          <MessageSquare size={15} />
        </div>

        <div className="ai-chat-list">
          {chats.map((chat) => (
            <div
              key={chat.id}
              className={`ai-chat-item ${
                activeChatId === chat.id ? 'selected' : ''
              }`}
            >
              <button
                className="ai-chat-select"
                onClick={() => {
                  setActiveChatId(chat.id)
                  setHistoryOpen(false)
                }}
                title={chat.title}
              >
                <MessageSquare size={16} />
                <span>{chat.title}</span>
              </button>

              <button
                className="ai-delete-chat"
                onClick={() => deleteChat(chat.id)}
                title="Delete conversation"
                aria-label="Delete conversation"
              >
                <Trash2 size={15} />
              </button>
            </div>
          ))}
        </div>

        <div className="ai-history-footer">
          <div className="ai-status-dot" />
          <span>Crypto AI Assistant</span>
          <span className="ai-demo-label">GEMINI AI</span>
        </div>
      </aside>

      {/* Background overlay for mobile history drawer */}
      <button
        type="button"
        className={`ai-history-backdrop ${historyOpen ? 'open' : ''}`}
        onClick={() => setHistoryOpen(false)}
        aria-label="Close chat history"
        tabIndex={historyOpen ? 0 : -1}
      />

      <section className="ai-conversation">

        {/* Main conversation header */}
        <header className="ai-topbar">
          <div className="ai-topbar-title">
            <h1>Crypto AI Assistant</h1>
            <p>Your learning and market analysis companion</p>
          </div>

          <div className="ai-online-status">
            <span />
            AI Powered
          </div>
        </header>

        {/* AI Assistant mode selector */}
        <div className="ai-mode-selector">
          <button
            type="button"
            className={`ai-mode-button ${
              assistantMode === 'questioning' ? 'active' : ''
            }`}
            onClick={() => {
              setAssistantMode('questioning')
              setStrategyType(null)
            }}
          >
            <MessageSquare size={17} />
            Questioning Mode
          </button>

          <button
            type="button"
            className={`ai-mode-button ${
              assistantMode === 'strategy' ? 'active' : ''
            }`}
            onClick={() => {
              setAssistantMode('strategy')
              setStrategyType(null)
            }}
          >
            <TrendingUp size={17} />
            Strategy Mode
          </button>
        </div>

        {/* Main AI message area */}
        <div
          className={`ai-message-area ${
            assistantMode === 'questioning' && !loadingChats && !activeChat
              ? 'ai-empty-questioning'
              : ''
          } ${
            assistantMode === 'strategy' && !strategyType
              ? 'ai-empty-strategy'
              : ''
          }`}
        >

          {/* Questioning Mode content */}
          {assistantMode === 'questioning' && (
            <>
              {/* Show loading message while saved conversations are loading */}
              {loadingChats && (
                <div className="ai-empty-state">
                  Loading your conversations...
                </div>
              )}

              {/* Show welcome screen when no conversation exists */}
              {!loadingChats && !activeChat && (
                <div className="ai-empty-state ai-no-chat-state">
                  <div className="ai-empty-icon">
                    <Sparkles size={30} />
                  </div>

                  <h3>Start a New Conversation</h3>

                  <p>
                    Create a chat to start learning with your AI Assistant.
                  </p>

                  <button onClick={createNewChat}>
                    <Plus size={17} />
                    Start New Chat
                  </button>
                </div>
              )}

              {activeChat && (
                <>
                  {activeChat.messages.length === 0 && (
                    <>
                      <div className="ai-welcome-heading">
                        <div className="ai-welcome-icon">
                          <Sparkles size={25} />
                        </div>

                        <h2>How can I help you today?</h2>

                        <p>
                          Ask questions, understand trading concepts and explore
                          cryptocurrency market analysis.
                        </p>
                      </div>

                      <div className="ai-quick-prompts">
                        {quickPrompts.map((item) => {
                          const Icon = item.icon

                          return (
                            <button
                              key={item.title}
                              className="ai-prompt-card"
                              onClick={() => sendMessage(item.prompt)}
                            >
                              <div className="ai-prompt-icon">
                                <Icon size={20} />
                              </div>

                              <div>
                                <h3>{item.title}</h3>
                                <p>{item.description}</p>
                              </div>
                            </button>
                          )
                        })}
                      </div>
                    </>
                  )}

                  <div className="ai-messages">
                    {activeChat.messages.map((item, index) => (
                      <div
                        key={`${activeChat.id}-${index}`}
                        className={`ai-message-row ${item.role}`}
                      >
                        <div className="ai-message-avatar">
                          {item.role === 'assistant' ? (
                            <Bot size={18} />
                          ) : (
                            <UserRound size={18} />
                          )}
                        </div>

                        <div className="ai-message-content">
                          <span className="ai-message-author">
                            {item.role === 'assistant' ? 'AI Assistant' : 'You'}
                          </span>

                          <ReactMarkdown>{item.text}</ReactMarkdown>
                        </div>
                      </div>
                    ))}

                    {/* Show retry option when the AI response fails */}
                    {failedRequest?.chatId === activeChat.id &&
                      !sendingMessage && (
                        <div className="ai-retry-container">
                          <p>Your message could not be processed.</p>

                          <button
                            type="button"
                            className="ai-retry-button"
                            onClick={() =>
                              sendMessage(failedRequest.message)
                            }
                          >
                            Retry Message
                          </button>
                        </div>
                      )}

                    {/* Show loading indicator while AI is generating */}
                    {sendingMessage && (
                      <div className="ai-message-row assistant">
                        <div className="ai-message-content">
                          <p>AI Assistant is thinking...</p>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}
            </>
          )}

          {/* Strategy Mode content */}
          {assistantMode === 'strategy' && (
            <div className="ai-strategy-container">
              {!strategyType ? (
                <>
                  <div className="ai-welcome-heading">
                    <div className="ai-welcome-icon">
                      <TrendingUp size={25} />
                    </div>

                    <h2>AI Strategy Assistant</h2>

                    <p>
                      Generate trading strategies or test them using
                      historical cryptocurrency market data.
                    </p>
                  </div>

                  <div className="ai-strategy-options">
                    <button
                      type="button"
                      onClick={() => setStrategyType('generation')}
                    >
                      <Lightbulb size={24} />

                      <h3>Strategy Generation</h3>

                      <p>
                        Generate a trading strategy using your selected
                        coin, timeframe and indicators.
                      </p>
                    </button>

                    <button
                      type="button"
                      onClick={() => setStrategyType('testing')}
                    >
                      <Activity size={24} />

                      <h3>Strategy Testing</h3>

                      <p>
                        Test a trading strategy against historical market
                        candles and calculate its performance.
                      </p>
                    </button>
                  </div>
                </>
              ) : (
                <div className="ai-empty-state">
                  <h3>
                    {strategyType === 'generation'
                      ? 'Strategy Generation'
                      : 'Strategy Testing'}
                  </h3>

                  <div className="ai-strategy-form">
                    <button
                      type="button"
                      className="ai-strategy-back"
                      onClick={() => setStrategyType(null)}
                    >
                      ← Back to Strategy Options
                    </button>

                    <h2>
                      {strategyType === 'generation'
                        ? 'Generate Trading Strategy'
                        : 'Test Trading Strategy'}
                    </h2>

                    <p className="ai-strategy-description">
                      Configure your market, timeframe and indicators.
                    </p>

                    {/* Coin selection */}
                    <div className="ai-form-group">
                      <label>Cryptocurrency Pair</label>

                      <select
                        value={strategyConfig.symbol}
                        onChange={(e) =>
                          updateStrategyConfig('symbol', e.target.value)
                        }
                      >
                        <option value="BTCUSDT">BTC / USDT</option>
                        <option value="ETHUSDT">ETH / USDT</option>
                        <option value="BNBUSDT">BNB / USDT</option>
                        <option value="SOLUSDT">SOL / USDT</option>
                        <option value="XRPUSDT">XRP / USDT</option>
                        <option value="ADAUSDT">ADA / USDT</option>
                        <option value="DOGEUSDT">DOGE / USDT</option>
                        <option value="AVAXUSDT">AVAX / USDT</option>
                        <option value="LINKUSDT">LINK / USDT</option>
                        <option value="LTCUSDT">LTC / USDT</option>
                      </select>
                    </div>

                    {/* Market type */}
                    <div className="ai-form-group">
                      <label>Market Type</label>

                      <select
                        value={strategyConfig.marketType}
                        onChange={(e) =>
                          updateStrategyConfig('marketType', e.target.value)
                        }
                      >
                        <option value="spot">Spot Market</option>
                        <option value="futures">Futures Market</option>
                      </select>
                    </div>

                    {/* Timeframe */}
                    <div className="ai-form-group">
                      <label>Timeframe</label>

                      <select
                        value={strategyConfig.timeframe}
                        onChange={(e) =>
                          updateStrategyConfig('timeframe', e.target.value)
                        }
                      >
                        <option value="5m">5 Minutes</option>
                        <option value="15m">15 Minutes</option>
                        <option value="30m">30 Minutes</option>
                        <option value="1h">1 Hour</option>
                        <option value="4h">4 Hours</option>
                        <option value="1d">1 Day</option>
                      </select>
                    </div>

                    {/* Trading direction */}
                    <div className="ai-form-group">
                      <label>Trading Direction</label>

                      <select
                        value={strategyConfig.direction}
                        onChange={(e) =>
                          updateStrategyConfig('direction', e.target.value)
                        }
                      >
                        <option value="both">Long & Short</option>
                        <option value="long">Long Only</option>
                        <option value="short">Short Only</option>
                      </select>
                    </div>

                    {/* EMA settings */}
                    <div className="ai-indicator-section">
                      <label className="ai-indicator-toggle">
                        <input
                          type="checkbox"
                          checked={strategyConfig.useEMA}
                          onChange={(e) =>
                            updateStrategyConfig('useEMA', e.target.checked)
                          }
                        />
                        Enable EMA Indicator
                      </label>

                      {strategyConfig.useEMA && (
                        <div className="ai-form-grid">
                          <div className="ai-form-group">
                            <label>Fast EMA</label>

                            <input
                              type="number"
                              min="2"
                              max="200"
                              value={strategyConfig.fastEMA}
                              onChange={(e) =>
                                updateStrategyConfig(
                                  'fastEMA',
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>

                          <div className="ai-form-group">
                            <label>Slow EMA</label>

                            <input
                              type="number"
                              min="3"
                              max="200"
                              value={strategyConfig.slowEMA}
                              onChange={(e) =>
                                updateStrategyConfig(
                                  'slowEMA',
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* RSI settings */}
                    <div className="ai-indicator-section">
                      <label className="ai-indicator-toggle">
                        <input
                          type="checkbox"
                          checked={strategyConfig.useRSI}
                          onChange={(e) =>
                            updateStrategyConfig('useRSI', e.target.checked)
                          }
                        />
                        Enable RSI Indicator
                      </label>

                      {strategyConfig.useRSI && (
                        <div className="ai-form-grid">
                          <div className="ai-form-group">
                            <label>RSI Period</label>

                            <input
                              type="number"
                              min="2"
                              max="100"
                              value={strategyConfig.rsiPeriod}
                              onChange={(e) =>
                                updateStrategyConfig(
                                  'rsiPeriod',
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>

                          <div className="ai-form-group">
                            <label>Oversold Level</label>

                            <input
                              type="number"
                              min="1"
                              max="49"
                              value={strategyConfig.rsiOversold}
                              onChange={(e) =>
                                updateStrategyConfig(
                                  'rsiOversold',
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>

                          <div className="ai-form-group">
                            <label>Overbought Level</label>

                            <input
                              type="number"
                              min="51"
                              max="99"
                              value={strategyConfig.rsiOverbought}
                              onChange={(e) =>
                                updateStrategyConfig(
                                  'rsiOverbought',
                                  Number(e.target.value)
                                )
                              }
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Risk management settings */}
                    <div className="ai-form-grid">
                      <div className="ai-form-group">
                        <label>Stop Loss (%)</label>

                        <input
                          type="number"
                          min="0.1"
                          max="50"
                          step="0.1"
                          value={strategyConfig.stopLoss}
                          onChange={(e) =>
                            updateStrategyConfig(
                              'stopLoss',
                              Number(e.target.value)
                            )
                          }
                        />
                      </div>

                      <div className="ai-form-group">
                        <label>Take Profit (%)</label>

                        <input
                          type="number"
                          min="0.1"
                          max="100"
                          step="0.1"
                          value={strategyConfig.takeProfit}
                          onChange={(e) =>
                            updateStrategyConfig(
                              'takeProfit',
                              Number(e.target.value)
                            )
                          }
                        />
                      </div>
                    </div>

                    <p className="ai-strategy-note">
                      Historical testing uses available market candles. Results are
                      simulations and do not guarantee future performance.
                    </p>

                    <button
                      type="button"
                      className="ai-strategy-submit"
                      disabled={
                        isGeneratingStrategy ||
                        isRunningBacktest ||
                        (strategyConfig.useEMA &&
                          strategyConfig.fastEMA >= strategyConfig.slowEMA)
                      }
                      onClick={
                        strategyType === 'generation'
                          ? handleGenerateStrategy
                          : handleRunBacktest
                      }
                    >
                      {isGeneratingStrategy
                        ? 'Generating Strategy...'
                        : isRunningBacktest
                          ? 'Running Backtest...'
                          : strategyType === 'generation'
                            ? 'Generate Strategy'
                            : 'Run Backtest'}
                    </button>

                    {/* Display strategy generation errors */}
                    {strategyError && (
                      <div className="ai-strategy-note">
                        {strategyError}
                      </div>
                    )}

                    {/* Display historical backtesting errors */}
                    {backtestError && (
                      <div className="ai-strategy-note">
                        {backtestError}
                      </div>
                    )}

                    {/* Display the generated trading strategy */}
                    {generatedStrategy && (
                      <div className="ai-strategy-result ai-generated-result">
                        <div className="ai-generated-header">
                          <div>
                            <span className="ai-generated-label">
                              <Sparkles size={15} />
                              GEMINI AI GENERATED
                            </span>

                            <h3>Generated Trading Strategy</h3>

                            <p>
                              {strategyConfig.symbol} · {strategyConfig.timeframe} ·{' '}
                              {strategyConfig.marketType.toUpperCase()}
                            </p>
                          </div>
                        </div>

                        {/* Display the complete AI-generated strategy */}
                        <div className="ai-generated-content">
                          <ReactMarkdown>{generatedStrategy}</ReactMarkdown>
                        </div>

                        <p className="ai-generated-disclaimer">
                          Educational strategy only. Always verify market conditions and
                          manage your trading risk independently.
                        </p>
                      </div>
                    )}

                    {/* Display historical backtesting results */}
                    {backtestResult && (
                      <div className="ai-strategy-result">
                        <h3>Historical Backtesting Results</h3>

                        {/* Main backtesting performance summary */}
                        <div className="ai-backtest-summary">
                          <div className="ai-backtest-summary-grid">
                            <div className="ai-backtest-stat">
                              <span>Total Trades</span>
                              <strong>
                                {backtestResult.data.metrics.totalTrades}
                              </strong>
                            </div>

                            <div className="ai-backtest-stat">
                              <span>Win Rate</span>
                              <strong>
                                {backtestResult.data.metrics.winRate.toFixed(2)}%
                              </strong>
                            </div>

                            <div className="ai-backtest-stat">
                              <span>Net PnL</span>
                              <strong
                                className={
                                  backtestResult.data.metrics.netPnL >= 0
                                    ? 'positive-value'
                                    : 'negative-value'
                                }
                              >
                                ${backtestResult.data.metrics.netPnL.toFixed(2)}
                              </strong>
                            </div>

                            <div className="ai-backtest-stat">
                              <span>Profit Factor</span>
                              <strong>
                                {backtestResult.data.metrics.profitFactor.toFixed(2)}
                              </strong>
                            </div>
                          </div>

                          <div className="ai-backtest-capital">
                            <p>
                              <span>Starting Capital</span>
                              <strong>
                                ${backtestResult.data.metrics.startingCapital.toFixed(2)}
                              </strong>
                            </p>

                            <p>
                              <span>Ending Capital</span>
                              <strong>
                                ${backtestResult.data.metrics.endingCapital.toFixed(2)}
                              </strong>
                            </p>

                            <p>
                              <span>Maximum Drawdown</span>
                              <strong>
                                {backtestResult.data.metrics.maxDrawdown.toFixed(2)}%
                              </strong>
                            </p>

                            <p>
                              <span>Historical Candles</span>
                              <strong>{backtestResult.data.totalCandles}</strong>
                            </p>
                          </div>
                        </div>

                        {/* Long trading performance */}
                        <div className="ai-backtest-direction-card">
                          <h4>Long Performance</h4>

                          <div className="ai-backtest-direction-grid">
                            <div>
                              <span>Total Trades</span>
                              <strong>
                                {backtestResult.data.metrics.longPerformance.totalTrades}
                              </strong>
                            </div>

                            <div>
                              <span>Win Rate</span>
                              <strong>
                                {backtestResult.data.metrics.longPerformance.winRate.toFixed(2)}%
                              </strong>
                            </div>

                            <div>
                              <span>Net PnL</span>
                              <strong
                                className={
                                  backtestResult.data.metrics.longPerformance.netPnL >= 0
                                    ? 'positive-value'
                                    : 'negative-value'
                                }
                              >
                                ${backtestResult.data.metrics.longPerformance.netPnL.toFixed(2)}
                              </strong>
                            </div>
                          </div>
                        </div>

                        {/* Short trading performance */}
                        <div className="ai-backtest-direction-card">
                          <h4>Short Performance</h4>

                          <div className="ai-backtest-direction-grid">
                            <div>
                              <span>Total Trades</span>
                              <strong>
                                {backtestResult.data.metrics.shortPerformance.totalTrades}
                              </strong>
                            </div>

                            <div>
                              <span>Win Rate</span>
                              <strong>
                                {backtestResult.data.metrics.shortPerformance.winRate.toFixed(2)}%
                              </strong>
                            </div>

                            <div>
                              <span>Net PnL</span>
                              <strong
                                className={
                                  backtestResult.data.metrics.shortPerformance.netPnL >= 0
                                    ? 'positive-value'
                                    : 'negative-value'
                                }
                              >
                                ${backtestResult.data.metrics.shortPerformance.netPnL.toFixed(2)}
                              </strong>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    className="ai-strategy-back"
                    onClick={() => setStrategyType(null)}
                  >
                    Back to Strategy Options
                  </button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Chat input is only available in Questioning Mode */}
        {assistantMode === 'questioning' && (
          <div className="ai-input-section">
            <form className="ai-input-box" onSubmit={handleSubmit}>
              <textarea
                value={message}
                onChange={(event) => setMessage(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' && !event.shiftKey) {
                    event.preventDefault()
                    sendMessage()
                  }
                }}
                placeholder="Ask anything about cryptocurrency..."
                disabled={sendingMessage || loadingChats}
                rows={1}
              />

              <button
                type="submit"
                className="ai-send-button"
                disabled={!message.trim() || sendingMessage || !activeChat}
                aria-label="Send message"
              >
                {sendingMessage ? (
                  <span>...</span>
                ) : (
                  <Send size={19} />
                )}
              </button>
            </form>

            <p className="ai-disclaimer">
              AI responses are generated using Gemini and are intended for
              educational purposes only. They are not guaranteed trading signals
              or financial advice. Always verify market information independently.
            </p>
          </div>
        )}
      </section>
    </div>
  )
}

export default AIAssistant