
import { useEffect, useRef, useState } from 'react'
import {
  createChart,
  CandlestickSeries,
  LineSeries,
  ColorType,
} from 'lightweight-charts'

const EMA_COLORS = {
  9: '#FF5BB5',
  20: '#00D4FF',
  30: '#A78BFA',
  50: '#FBBF24',
  100: '#34D399',
  200: '#F97316',
}

const RSI_PERIOD = 14
const MAX_CANDLES = 500
const INDICATOR_UPDATE_INTERVAL = 1000
const REST_FALLBACK_INTERVAL = 10000
const SOCKET_MESSAGE_TIMEOUT = 12000

// Normalize timestamps into Unix seconds.
function normalizeTime(value) {
  const time = Number(value)

  if (!Number.isFinite(time)) return null

  return Math.floor(time > 1000000000000 ? time / 1000 : time)
}

function calculateEMA(data, period) {
  if (!data.length || data.length < period) return []

  const multiplier = 2 / (period + 1)
  const result = []

  let previousEMA =
    data.slice(0, period).reduce((sum, candle) => sum + candle.close, 0) /
    period

  result.push({
    time: data[period - 1].time,
    value: previousEMA,
  })

  for (let i = period; i < data.length; i += 1) {
    previousEMA =
      (data[i].close - previousEMA) * multiplier + previousEMA

    result.push({
      time: data[i].time,
      value: previousEMA,
    })
  }

  return result
}

function calculateRSI(data, period = RSI_PERIOD) {
  if (data.length <= period) return []

  const changes = []

  for (let i = 1; i < data.length; i += 1) {
    changes.push(data[i].close - data[i - 1].close)
  }

  let averageGain = 0
  let averageLoss = 0

  for (let i = 0; i < period; i += 1) {
    const change = changes[i]

    if (change > 0) {
      averageGain += change
    } else {
      averageLoss += Math.abs(change)
    }
  }

  averageGain /= period
  averageLoss /= period

  const result = []

  const calculateValue = () => {
    if (averageLoss === 0) return 100

    const relativeStrength = averageGain / averageLoss
    return 100 - 100 / (1 + relativeStrength)
  }

  result.push({
    time: data[period].time,
    value: calculateValue(),
  })

  for (let i = period; i < changes.length; i += 1) {
    const change = changes[i]

    const gain = change > 0 ? change : 0
    const loss = change < 0 ? Math.abs(change) : 0

    averageGain =
      (averageGain * (period - 1) + gain) / period

    averageLoss =
      (averageLoss * (period - 1) + loss) / period

    result.push({
      time: data[i + 1].time,
      value: calculateValue(),
    })
  }

  return result
}

function convertCandles(candles) {
  if (!Array.isArray(candles)) return []

  return candles
    .map((candle) => {
      if (Array.isArray(candle)) {
        return {
          time: normalizeTime(candle[0]),
          open: Number(candle[1]),
          high: Number(candle[2]),
          low: Number(candle[3]),
          close: Number(candle[4]),
        }
      }

      return {
        time: normalizeTime(candle.time),
        open: Number(candle.open),
        high: Number(candle.high),
        low: Number(candle.low),
        close: Number(candle.close),
      }
    })
    .filter(
      (candle) =>
        candle.time !== null &&
        Number.isFinite(candle.open) &&
        Number.isFinite(candle.high) &&
        Number.isFinite(candle.low) &&
        Number.isFinite(candle.close)
    )
    .sort((a, b) => a.time - b.time)
    .filter(
      (candle, index, array) =>
        index === 0 || candle.time !== array[index - 1].time
    )
}

function MarketCandlestickChart({
  candles = [],
  symbol = 'BTC/USDT',
  timeframe = '15m',
  marketType = 'Spot',
  activeIndicators = [],
  selectedEmaPeriods = [],
  drawingTool = null,
  setDrawingTool = () => {},
  clearLinesTrigger = 0,
  height = 270,
}) {
  const chartContainerRef = useRef(null)
  const rsiContainerRef = useRef(null)

  const chartRef = useRef(null)
  const candleSeriesRef = useRef(null)

  const rsiChartRef = useRef(null)
  const rsiSeriesRef = useRef(null)

  const emaSeriesRef = useRef({})
  const chartDataRef = useRef([])

  const activeIndicatorsRef = useRef(activeIndicators)
  const selectedEmaPeriodsRef = useRef(selectedEmaPeriods)

  const lastIndicatorUpdateRef = useRef(0)

  const drawingLinesRef = useRef([])
  const verticalMarkersRef = useRef([])

  const [chartReady, setChartReady] = useState(false)
  const [historicalDataReady, setHistoricalDataReady] = useState(false)
  const [verticalMarkerPositions, setVerticalMarkerPositions] = useState([])

  useEffect(() => {
    activeIndicatorsRef.current = activeIndicators
    selectedEmaPeriodsRef.current = selectedEmaPeriods
  }, [activeIndicators, selectedEmaPeriods])

  // Create main chart.
  useEffect(() => {
    if (!chartContainerRef.current) return

    const container = chartContainerRef.current

    const chart = createChart(container, {
      width: container.clientWidth || 600,
      height,
      layout: {
        background: {
          type: ColorType.Solid,
          color: '#101426',
        },
        textColor: '#AAB2C8',
        fontFamily: 'Inter, sans-serif',
      },
      grid: {
        vertLines: {
          color: 'rgba(170, 178, 200, 0.08)',
        },
        horzLines: {
          color: 'rgba(170, 178, 200, 0.08)',
        },
      },
      crosshair: {
        mode: 1,
        vertLine: {
          color: '#FF5BB5',
          width: 1,
          style: 2,
        },
        horzLine: {
          color: '#FF5BB5',
          width: 1,
          style: 2,
        },
      },
      rightPriceScale: {
        borderColor: '#30364D',
      },
      timeScale: {
        borderColor: '#30364D',
        timeVisible: true,
        secondsVisible: false,
        rightOffset: 5,
      },
      handleScroll: {
        mouseWheel: true,
        pressedMouseMove: true,
      },
      handleScale: {
        mouseWheel: true,
        pinch: true,
        axisPressedMouseMove: true,
      },
    })

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00C087',
      downColor: '#F6465D',
      borderUpColor: '#00C087',
      borderDownColor: '#F6465D',
      wickUpColor: '#00C087',
      wickDownColor: '#F6465D',
    })

    chartRef.current = chart
    candleSeriesRef.current = candleSeries

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries.length) return

      const { width } = entries[0].contentRect

      if (width > 0) {
        chart.applyOptions({ width, height })
      }
    })

    resizeObserver.observe(container)

    setChartReady(true)

    return () => {
      resizeObserver.disconnect()
      chart.remove()

      chartRef.current = null
      candleSeriesRef.current = null
      emaSeriesRef.current = {}
      chartDataRef.current = []

      setChartReady(false)
      setHistoricalDataReady(false)
    }
  }, [height])

  // Load historical candles.
  useEffect(() => {
    if (!chartReady || !candleSeriesRef.current) return

    const formattedCandles = convertCandles(candles)

    if (!formattedCandles.length) return

    const limitedCandles = formattedCandles.slice(-MAX_CANDLES)

    chartDataRef.current = limitedCandles

    candleSeriesRef.current.setData(limitedCandles)

    chartRef.current?.timeScale().fitContent()

    updateIndicators(true)

    setHistoricalDataReady(true)
  }, [candles, chartReady])

  // Create RSI chart.
  useEffect(() => {
    const isRsiActive = activeIndicators.includes('RSI')

    if (!isRsiActive) {
      if (rsiChartRef.current) {
        rsiChartRef.current.remove()
        rsiChartRef.current = null
        rsiSeriesRef.current = null
      }

      return
    }

    if (!rsiContainerRef.current || rsiChartRef.current) return

    const container = rsiContainerRef.current

    const chart = createChart(container, {
      width: container.clientWidth || 600,
      height: 125,
      layout: {
        background: {
          type: ColorType.Solid,
          color: '#101426',
        },
        textColor: '#AAB2C8',
        fontFamily: 'Inter, sans-serif',
      },
      grid: {
        vertLines: {
          color: 'rgba(170, 178, 200, 0.08)',
        },
        horzLines: {
          color: 'rgba(170, 178, 200, 0.08)',
        },
      },
      rightPriceScale: {
        borderColor: '#30364D',
      },
      timeScale: {
        visible: false,
        borderColor: '#30364D',
      },
      handleScroll: false,
      handleScale: false,
    })

    const rsiSeries = chart.addSeries(LineSeries, {
      color: '#A78BFA',
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: true,
      priceFormat: {
        type: 'price',
        precision: 2,
        minMove: 0.01,
      },
    })

    rsiSeries.createPriceLine({
      price: 70,
      color: 'rgba(246, 70, 93, 0.7)',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: '70',
    })

    rsiSeries.createPriceLine({
      price: 30,
      color: 'rgba(0, 192, 135, 0.7)',
      lineWidth: 1,
      lineStyle: 2,
      axisLabelVisible: true,
      title: '30',
    })

    const syncRange = (range) => {
      if (range) {
        chart.timeScale().setVisibleLogicalRange(range)
      }
    }

    chartRef.current?.timeScale().subscribeVisibleLogicalRangeChange(syncRange)

    rsiChartRef.current = chart
    rsiSeriesRef.current = rsiSeries

    const resizeObserver = new ResizeObserver((entries) => {
      if (!entries.length) return

      const { width } = entries[0].contentRect

      if (width > 0) {
        chart.applyOptions({ width })
      }
    })

    resizeObserver.observe(container)

    return () => {
      resizeObserver.disconnect()

      chartRef.current?.timeScale().unsubscribeVisibleLogicalRangeChange(syncRange)

      chart.remove()

      if (rsiChartRef.current === chart) {
        rsiChartRef.current = null
        rsiSeriesRef.current = null
      }
    }
  }, [activeIndicators])

  // Update EMA and RSI.
  function updateIndicators(force = false) {
    const now = Date.now()

    if (
      !force &&
      now - lastIndicatorUpdateRef.current < INDICATOR_UPDATE_INTERVAL
    ) {
      return
    }

    lastIndicatorUpdateRef.current = now

    const data = chartDataRef.current

    if (!data.length || !chartRef.current) return

    const indicators = activeIndicatorsRef.current
    const selectedPeriods = selectedEmaPeriodsRef.current

    const visiblePeriods = indicators.includes('EMA')
      ? selectedPeriods
      : []

    Object.keys(emaSeriesRef.current).forEach((period) => {
      if (!visiblePeriods.includes(Number(period))) {
        chartRef.current.removeSeries(emaSeriesRef.current[period])
        delete emaSeriesRef.current[period]
      }
    })

    visiblePeriods.forEach((period) => {
      if (!emaSeriesRef.current[period]) {
        emaSeriesRef.current[period] = chartRef.current.addSeries(
          LineSeries,
          {
            color: EMA_COLORS[period] || '#FF5BB5',
            lineWidth: 2,
            priceLineVisible: false,
            lastValueVisible: true,
            title: `EMA ${period}`,
          }
        )
      }

      emaSeriesRef.current[period].setData(
        calculateEMA(data, Number(period))
      )
    })

    if (indicators.includes('RSI') && rsiSeriesRef.current) {
      rsiSeriesRef.current.setData(
        calculateRSI(data, RSI_PERIOD)
      )
    }
  }

  useEffect(() => {
    if (!chartReady) return

    updateIndicators(true)
  }, [activeIndicators, selectedEmaPeriods, chartReady, candles])

  // Apply a new candle to chart and local data.
  function applyLiveCandle(liveCandle, source = 'Live') {
    if (!candleSeriesRef.current) return
    if (!Number.isFinite(liveCandle.time)) return

    const values = [
      liveCandle.open,
      liveCandle.high,
      liveCandle.low,
      liveCandle.close,
    ]

    if (!values.every(Number.isFinite)) return

    const currentData = chartDataRef.current
    const lastCandle = currentData[currentData.length - 1]

    // Ignore candles older than the latest chart candle.
    if (lastCandle && liveCandle.time < lastCandle.time) {
      return
    }

    try {
      candleSeriesRef.current.update(liveCandle)

      if (lastCandle && liveCandle.time === lastCandle.time) {
        currentData[currentData.length - 1] = liveCandle
      } else {
        currentData.push(liveCandle)
      }

      if (currentData.length > MAX_CANDLES) {
        currentData.shift()
      }

      chartDataRef.current = currentData

      updateIndicators(false)
    } catch (error) {
      console.error(`${source} candle update failed:`, error)
    }
  }

  // Live WebSocket + automatic REST fallback.
  useEffect(() => {
    if (!chartReady || !historicalDataReady) return
    if (!candleSeriesRef.current || !chartDataRef.current.length) return

    let socket = null
    let reconnectTimer = null
    let fallbackTimer = null
    let isActive = true
    let reconnectAttempts = 0
    let lastSocketMessageAt = Date.now()

    const cleanSymbol = symbol.replace('/', '').toLowerCase()
    const interval = timeframe.toLowerCase()
    const upperSymbol = cleanSymbol.toUpperCase()

    const isFutures = marketType === 'Futures'

    const streamUrl = isFutures
      ? `wss://fstream.binance.com/ws/${cleanSymbol}@kline_${interval}`
      : `wss://stream.binance.com:9443/ws/${cleanSymbol}@kline_${interval}`

    const restUrl = isFutures
      ? `https://fapi.binance.com/fapi/v1/klines?symbol=${upperSymbol}&interval=${interval}&limit=2`
      : `https://api.binance.com/api/v3/klines?symbol=${upperSymbol}&interval=${interval}&limit=2`

    const scheduleReconnect = () => {
      if (!isActive || reconnectTimer) return

      reconnectAttempts += 1

      const delay = Math.min(
        1000 * Math.pow(2, reconnectAttempts - 1),
        15000
      )

      console.warn(
        `${marketType} chart reconnecting in ${delay / 1000}s`
      )

      reconnectTimer = setTimeout(() => {
        reconnectTimer = null
        connectSocket()
      }, delay)
    }

    const connectSocket = () => {
      if (!isActive) return

      try {
        console.log(
          `Connecting ${marketType} Kline WebSocket: ${upperSymbol} ${interval}`
        )

        const newSocket = new WebSocket(streamUrl)
        socket = newSocket

        newSocket.onopen = () => {
          if (!isActive || socket !== newSocket) return

          reconnectAttempts = 0
          lastSocketMessageAt = Date.now()

          console.log(
            `${marketType} Kline WebSocket connected: ${upperSymbol} ${interval}`
          )
        }

        newSocket.onmessage = (event) => {
          if (!isActive || socket !== newSocket) return

          lastSocketMessageAt = Date.now()

          try {
            const message = JSON.parse(event.data)

            // Supports both direct and combined Binance stream formats.
            const kline = message.k || message.data?.k

            if (!kline) return

            const liveCandle = {
              time: normalizeTime(kline.t),
              open: Number(kline.o),
              high: Number(kline.h),
              low: Number(kline.l),
              close: Number(kline.c),
            }

            if (liveCandle.time === null) return

            applyLiveCandle(liveCandle, `${marketType} WebSocket`)
          } catch (error) {
            console.error(
              `${marketType} WebSocket message error:`,
              error
            )
          }
        }

        newSocket.onerror = () => {
          if (!isActive || socket !== newSocket) return

          console.warn(`${marketType} Kline WebSocket error`)
        }

        newSocket.onclose = (event) => {
          if (!isActive || socket !== newSocket) return

          console.warn(
            `${marketType} Kline WebSocket closed. Code: ${event.code}`
          )

          scheduleReconnect()
        }
      } catch (error) {
        console.error(
          `${marketType} WebSocket connection error:`,
          error
        )

        scheduleReconnect()
      }
    }

    // REST fallback: only fetch when WebSocket messages become stale.
    const fetchLatestCandles = async () => {
      if (!isActive) return

      try {
        const response = await fetch(restUrl)

        if (!response.ok) {
          throw new Error(`Binance REST error: ${response.status}`)
        }

        const data = await response.json()

        if (!isActive || !Array.isArray(data) || !data.length) return

        const latest = data[data.length - 1]

        const liveCandle = {
          time: normalizeTime(latest[0]),
          open: Number(latest[1]),
          high: Number(latest[2]),
          low: Number(latest[3]),
          close: Number(latest[4]),
        }

        if (liveCandle.time === null) return

        applyLiveCandle(liveCandle, `${marketType} REST fallback`)

        console.log(
          `${marketType} REST fallback updated latest candle: ${upperSymbol}`
        )
      } catch (error) {
        if (isActive) {
          console.warn(
            `${marketType} REST fallback failed:`,
            error.message
          )
        }
      }
    }

    connectSocket()

    fallbackTimer = setInterval(() => {
      if (!isActive) return

      const messageAge = Date.now() - lastSocketMessageAt

      if (messageAge >= SOCKET_MESSAGE_TIMEOUT) {
        console.warn(
          `${marketType} WebSocket inactive. Using REST fallback.`
        )

        fetchLatestCandles()
      }
    }, REST_FALLBACK_INTERVAL)

    return () => {
      isActive = false

      if (reconnectTimer) {
        clearTimeout(reconnectTimer)
        reconnectTimer = null
      }

      if (fallbackTimer) {
        clearInterval(fallbackTimer)
        fallbackTimer = null
      }

      if (socket) {
        const oldSocket = socket

        oldSocket.onmessage = null
        oldSocket.onerror = null
        oldSocket.onclose = null

        if (oldSocket.readyState === WebSocket.OPEN) {
          oldSocket.close(1000, 'Chart effect cleanup')
        } else if (oldSocket.readyState === WebSocket.CONNECTING) {
          oldSocket.onopen = () => {
            oldSocket.close(1000, 'Chart effect cleanup')
          }
        }
      }
    }
  }, [
    symbol,
    timeframe,
    marketType,
    chartReady,
    historicalDataReady,
  ])

  // Drawing tools.
  useEffect(() => {
    const chart = chartRef.current
    const candleSeries = candleSeriesRef.current

    if (!chart || !candleSeries || !drawingTool) return

    const handleChartClick = (param) => {
      if (!param.point || !param.time) return

      if (drawingTool === 'horizontal') {
        const price = candleSeries.coordinateToPrice(param.point.y)

        if (!Number.isFinite(price)) return

        const line = candleSeries.createPriceLine({
          price,
          color: '#FF5BB5',
          lineWidth: 2,
          lineStyle: 2,
          axisLabelVisible: true,
          title: 'Horizontal Line',
        })

        drawingLinesRef.current.push(line)
        setDrawingTool(null)
      }

      if (drawingTool === 'vertical') {
        verticalMarkersRef.current.push(param.time)
        updateVerticalMarkers()
        setDrawingTool(null)
      }
    }

    chart.subscribeClick(handleChartClick)

    return () => {
      chart.unsubscribeClick(handleChartClick)
    }
  }, [drawingTool, chartReady])

  // Position vertical markers.
  function updateVerticalMarkers() {
    const chart = chartRef.current

    if (!chart) return

    const positions = verticalMarkersRef.current
      .map((time, index) => ({
        id: index,
        left: chart.timeScale().timeToCoordinate(time),
      }))
      .filter((marker) => marker.left !== null)

    setVerticalMarkerPositions(positions)
  }

  useEffect(() => {
    const chart = chartRef.current

    if (!chart) return

    const handleRangeChange = () => {
      updateVerticalMarkers()
    }

    chart.timeScale().subscribeVisibleLogicalRangeChange(handleRangeChange)

    return () => {
      chart.timeScale().unsubscribeVisibleLogicalRangeChange(handleRangeChange)
    }
  }, [chartReady])

  useEffect(() => {
    updateVerticalMarkers()
  }, [candles, chartReady])

  // Clear drawing lines.
  useEffect(() => {
    if (!clearLinesTrigger || !candleSeriesRef.current) return

    drawingLinesRef.current.forEach((line) => {
      try {
        candleSeriesRef.current.removePriceLine(line)
      } catch (error) {
        console.error('Unable to remove drawing line:', error)
      }
    })

    drawingLinesRef.current = []
    verticalMarkersRef.current = []
    setVerticalMarkerPositions([])
  }, [clearLinesTrigger])

  return (
    <div
      className="market-live-chart-wrapper"
      style={{
        width: '100%',
        position: 'relative',
      }}
    >
      <div
        ref={chartContainerRef}
        style={{
          width: '100%',
          height: `${height}px`,
          position: 'relative',
        }}
      />

      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: `${height}px`,
          overflow: 'hidden',
          pointerEvents: 'none',
        }}
      >
        {verticalMarkerPositions.map((marker) => (
          <div
            key={marker.id}
            style={{
              position: 'absolute',
              left: `${marker.left}px`,
              top: 0,
              height: '100%',
              borderLeft: '1px dashed #FF5BB5',
              opacity: 0.85,
            }}
          />
        ))}
      </div>

      {activeIndicators.includes('RSI') && (
        <div
          style={{
            width: '100%',
            marginTop: '8px',
          }}
        >
          <div
            style={{
              color: '#AAB2C8',
              fontSize: '12px',
              fontWeight: 600,
              padding: '4px 8px',
            }}
          >
            RSI (14)
          </div>

          <div
            ref={rsiContainerRef}
            style={{
              width: '100%',
              height: '125px',
            }}
          />
        </div>
      )}
    </div>
  )
}

export default MarketCandlestickChart
