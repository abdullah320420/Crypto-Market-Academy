
require("dotenv").config();

const connectDB = require("./config/db");
const Lesson = require("./models/Lesson");

// Store educational articles for Lessons 2 to 7
const lessons = [
  {
    id: "6b131e45d434107d82eba712",
    content: `# Understanding Candlestick Charts

## 1. What Is a Candlestick Chart?

A candlestick chart is a popular way to display price movements in financial markets. Each candle represents price activity during a specific time period.

Traders use candlestick charts to understand market direction, momentum, and possible changes in price behavior.

## 2. Anatomy of a Candlestick

Every candlestick contains four important price values:

- **Open:** The price at which the candle period started.
- **Close:** The price at which the candle period ended.
- **High:** The highest price reached during that period.
- **Low:** The lowest price reached during that period.

The candle body represents the difference between opening and closing prices. The upper and lower shadows, also called wicks, show the highest and lowest prices.

## 3. Bullish and Bearish Candles

A bullish candle forms when the closing price is higher than the opening price. It is commonly displayed in green.

A bearish candle forms when the closing price is lower than the opening price. It is commonly displayed in red.

These colors help traders quickly understand whether buyers or sellers controlled a candle's period.

## 4. Common Candlestick Patterns

Some widely studied candlestick patterns include:

- **Doji:** Indicates that opening and closing prices are very close.
- **Hammer:** A candle with a small body and a long lower wick.
- **Shooting Star:** A candle with a small body and a long upper wick.
- **Bullish Engulfing:** A bullish candle body covers the previous bearish candle body.
- **Bearish Engulfing:** A bearish candle body covers the previous bullish candle body.

## 5. Understanding Timeframes

A timeframe determines how much time one candle represents.

For example:

- 5-minute chart: Each candle represents five minutes.
- 1-hour chart: Each candle represents one hour.
- 4-hour chart: Each candle represents four hours.
- Daily chart: Each candle represents one day.

## 6. Practical Learning Tips

1. Start by identifying bullish and bearish candles.
2. Observe candle bodies and wicks.
3. Compare candles across different timeframes.
4. Study patterns near support and resistance.
5. Practice identifying patterns on historical charts.

Remember: Candlestick patterns do not guarantee future price movements. Always consider the broader market context.`
  },
  {
    id: "6b131e45d434107d82eba713",
    content: `# Support and Resistance

## 1. What Are Support and Resistance?

Support and resistance are important concepts in technical analysis. They help traders identify price areas where buying or selling pressure may increase.

**Support** is an area where buying interest may prevent the price from falling further.

**Resistance** is an area where selling pressure may prevent the price from moving higher.

## 2. Understanding Support

Support develops when buyers become interested in purchasing an asset at a particular price area.

When price approaches support, buying activity may increase and slow down the decline.

Support is an area, not necessarily one exact price.

## 3. Understanding Resistance

Resistance develops when sellers become interested in selling an asset at a particular price area.

When price approaches resistance, selling pressure may increase and slow down upward movement.

## 4. Horizontal Support and Resistance

Horizontal levels are drawn around price areas where the market has previously reacted.

To identify them:

1. Open a price chart.
2. Look for areas where price repeatedly moved upward after falling.
3. Mark those areas as potential support.
4. Find areas where price repeatedly moved downward after rising.
5. Mark those areas as potential resistance.

## 5. Role Reversal

Sometimes support becomes resistance after the price breaks below it.

Similarly, resistance may become support after the price breaks above it.

This behavior is commonly called a support and resistance role reversal.

## 6. Breakouts and False Breakouts

A breakout occurs when price moves beyond an established support or resistance area.

However, not every breakout is genuine. Sometimes price briefly moves beyond a level and then returns inside the previous range. This is known as a false breakout.

Traders often observe candle closes, volume, and retests to evaluate a breakout.

## 7. Practical Exercise

1. Open a Bitcoin chart.
2. Select the 4-hour timeframe.
3. Identify previous market highs and lows.
4. Draw horizontal support and resistance areas.
5. Observe how price behaves when it revisits those areas.

Support and resistance are analysis tools, not guaranteed reversal points.`
  },
  {
    id: "6b131e45d434107d82eba714",
    content: `# Chart Patterns and Breakouts

## 1. Introduction to Chart Patterns

Chart patterns are formations created by price movements on a trading chart.

They help learners understand market structure, consolidation, and possible continuation or reversal scenarios.

Patterns should always be studied in the context of the overall market trend.

## 2. Triangle Patterns

Triangle patterns form when price movements become increasingly compressed.

Common types include:

- **Ascending Triangle:** Usually has a relatively horizontal upper boundary and rising lows.
- **Descending Triangle:** Usually has a relatively horizontal lower boundary and falling highs.
- **Symmetrical Triangle:** Forms when highs move lower and lows move higher.

A triangle may eventually break in either direction.

## 3. Head and Shoulders

The Head and Shoulders pattern generally consists of three peaks:

1. Left Shoulder.
2. Head, which is the highest peak.
3. Right Shoulder.

A neckline connects the important lows between these peaks.

A move below the neckline may indicate a possible bearish reversal scenario.

The Inverse Head and Shoulders is the opposite formation and may indicate a possible bullish reversal.

## 4. Double Top and Double Bottom

**Double Top:** Price reaches a similar high twice and struggles to move higher. A break below the intervening low may confirm the pattern.

**Double Bottom:** Price reaches a similar low twice and struggles to move lower. A break above the intervening high may confirm the pattern.

## 5. Understanding Breakouts

A breakout happens when price moves beyond an established chart pattern or consolidation boundary.

Traders commonly examine:

- Candle closing beyond the boundary.
- Trading volume.
- Market trend.
- Retest of the broken level.
- Possible false breakout behavior.

## 6. Breakout Retests

After breaking a resistance area, price may return to test that area from above.

Likewise, after breaking support, price may revisit it from below.

A retest can provide additional information about whether the breakout level is being respected.

## 7. Practical Exercise

1. Open a historical cryptocurrency chart.
2. Identify a triangle or double top formation.
3. Draw the pattern boundaries.
4. Observe the breakout.
5. Check whether price retested the broken area.

Chart patterns describe possible market scenarios. They do not guarantee a particular outcome.`
  },
  {
    id: "6b131e45d434107d82eba715",
    content: `# Introduction to ICT and SMC

## 1. What Are ICT and SMC?

ICT stands for Inner Circle Trader, while SMC stands for Smart Money Concepts.

These trading approaches focus on market structure, liquidity, price imbalances, and areas where significant buying or selling activity may occur.

They are popular concepts in modern price-action education.

## 2. Market Structure

Market structure describes how price forms highs and lows.

Common terms include:

- **Higher High (HH):** A high above the previous significant high.
- **Higher Low (HL):** A low above the previous significant low.
- **Lower High (LH):** A high below the previous significant high.
- **Lower Low (LL):** A low below the previous significant low.

Higher highs and higher lows commonly describe an uptrend. Lower highs and lower lows commonly describe a downtrend.

## 3. Break of Structure (BOS)

A Break of Structure occurs when price breaks an important previous swing high or swing low in the direction of the existing market structure.

It is commonly used to study potential trend continuation.

## 4. Change of Character (CHOCH)

A Change of Character describes a break against the previous market structure.

For example, if a market has been forming lower highs and lower lows, a break above an important lower high may suggest a possible bullish structural change.

## 5. Order Blocks

An Order Block is commonly described in SMC education as a price area associated with a strong subsequent move.

Bullish Order Blocks are generally studied around the last bearish candle before a strong upward move.

Bearish Order Blocks are generally studied around the last bullish candle before a strong downward move.

Not every candle meeting this description represents a meaningful Order Block.

## 6. Fair Value Gap (FVG)

A Fair Value Gap is a three-candle price formation that leaves an imbalance between the first and third candles.

A bullish FVG forms when the first candle's high is below the third candle's low.

A bearish FVG forms when the first candle's low is above the third candle's high.

Traders study these areas as possible price reaction zones.

## 7. Liquidity

Liquidity refers to the availability of orders in the market.

In ICT and SMC education, traders often study:

- Equal highs.
- Equal lows.
- Previous day highs and lows.
- Previous day lows.
- Major swing highs and lows.

Price may move toward areas where many stop orders are expected to exist, but such movements are not guaranteed.

## 8. Practical Learning Approach

1. Identify the higher-timeframe trend.
2. Mark important swing highs and lows.
3. Study BOS and CHOCH.
4. Identify potential liquidity areas.
5. Observe Order Blocks and Fair Value Gaps.
6. Practice on historical charts before using any real funds.

ICT and SMC are educational frameworks, not guaranteed trading systems.`
  },
  {
    id: "6b131e45d434107d82eba716",
    content: `# Risk and Money Management

## 1. What Is Risk Management?

Risk management is the process of controlling potential losses while participating in financial markets.

A trading strategy may identify opportunities, but without proper risk management, a small number of losing trades can significantly damage an account.

## 2. Understanding Account Risk

Account risk is the amount of money a trader is willing to lose on one trade.

For example:

If a demo account contains 1,000 USDT and the trader chooses to risk 1% per trade:

1,000 × 1% = 10 USDT.

The planned maximum loss for that trade would be 10 USDT, assuming the stop-loss executes as expected.

## 3. Stop-Loss

A stop-loss is an order or predefined exit level used to limit potential losses.

It helps traders define when their trade idea is no longer valid.

A stop-loss does not guarantee an exact exit price because of slippage, liquidity conditions, or market gaps.

## 4. Take-Profit

A take-profit is a predefined level where a trader plans to close a profitable position.

It helps establish an exit plan before entering a trade.

## 5. Risk-to-Reward Ratio

The risk-to-reward ratio compares potential loss with potential profit.

For example:

- Potential risk: 10 USDT.
- Potential reward: 20 USDT.
- Risk-to-reward ratio: 1:2.

A 1:2 ratio means the planned reward is twice the planned risk.

A favorable ratio alone does not guarantee profitability. Win rate and execution costs also matter.

## 6. Position Sizing

Position sizing determines how much of an asset a trader should trade based on their planned risk.

A simplified formula is:

Position Size = Amount at Risk ÷ Distance to Stop-Loss.

For example, if the planned risk is 10 USDT and the stop-loss distance is 2 USDT per unit:

Position Size = 10 ÷ 2 = 5 units.

Actual calculations may also need to account for fees and contract specifications.

## 7. Common Risk Management Mistakes

- Trading without a stop-loss plan.
- Risking too much on one trade.
- Increasing position size after losses.
- Overusing leverage.
- Taking trades because of emotions.
- Ignoring trading fees.
- Opening too many correlated positions.

## 8. Practical Exercise

1. Use a demo trading account.
2. Set a virtual account balance.
3. Choose a fixed risk percentage.
4. Calculate position size before each trade.
5. Record planned risk and reward.
6. Review your trading history.

Protecting trading capital is more important than chasing quick profits.`
  },
  {
    id: "6b131e45d434107d82eba717",
    content: `# Trading Strategy Development

## 1. What Is a Trading Strategy?

A trading strategy is a structured set of rules that explains when to enter a trade, how to manage it, and when to exit.

A strategy helps traders make consistent decisions instead of reacting emotionally to every price movement.

## 2. Choose a Trading Style

Different trading styles use different time horizons.

- **Scalping:** Very short-term trades.
- **Day Trading:** Positions opened and closed within the same day.
- **Swing Trading:** Positions held for several days or weeks.
- **Position Trading:** Longer-term trades based on broader market movements.

Choose a style that matches your available time and learning goals.

## 3. Define Market Conditions

Before developing entry rules, decide which market conditions your strategy will focus on.

Examples include:

- Trending markets.
- Sideways or ranging markets.
- Breakout conditions.
- Reversal opportunities.

A strategy designed for a trending market may perform differently during consolidation.

## 4. Create Entry Rules

Entry rules define the conditions required before opening a trade.

A basic example:

1. Identify the overall market direction.
2. Mark important support and resistance areas.
3. Wait for price to reach a relevant area.
4. Look for confirmation using price action.
5. Calculate position size and planned risk.
6. Enter only when all predefined conditions are met.

## 5. Define Exit Rules

Every strategy should include clear exit conditions.

These may include:

- Stop-loss level.
- Take-profit level.
- Risk-to-reward requirement.
- Structural invalidation.
- Maximum holding time.

Exit rules should be decided before entering a position.

## 6. Backtesting

Backtesting means applying strategy rules to historical market data to understand how the strategy would have performed in the past.

During backtesting, record:

- Total trades.
- Winning trades.
- Losing trades.
- Win rate.
- Average reward and risk.
- Maximum drawdown.
- Trading fees.

Historical performance does not guarantee future results.

## 7. Demo Trading

After backtesting, practice the strategy using virtual funds.

Demo trading helps learners understand order execution, position sizing, and emotional decision-making without risking real capital.

## 8. Maintain a Trading Journal

Record important details for every practice trade:

- Entry price.
- Exit price.
- Stop-loss.
- Take-profit.
- Position size.
- Trade reason.
- Result.
- Mistakes and lessons learned.

## 9. Improve Your Strategy

Review performance regularly and identify weaknesses.

Avoid changing multiple rules after every losing trade. Collect enough practice data before deciding whether an adjustment is useful.

A good trading strategy should be understandable, testable, and supported by clear risk management rules.`
  }
];

// Update all six lessons in one operation
const updateLessons = async () => {
  try {
    await connectDB();

    let updatedCount = 0;

    for (const lessonData of lessons) {
      const updatedLesson = await Lesson.findByIdAndUpdate(
        lessonData.id,
        { content: lessonData.content },
        { new: true, runValidators: true }
      );

      if (updatedLesson) {
        updatedCount++;
        console.log(`Updated: ${updatedLesson.title}`);
      } else {
        console.log(`Lesson not found: ${lessonData.id}`);
      }
    }

    console.log(`\nBatch update complete: ${updatedCount} of ${lessons.length} lessons updated.`);
  } catch (error) {
    console.error("Batch update error:", error.message);
  } finally {
    process.exit();
  }
};

updateLessons();
