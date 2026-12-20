
const axios = require("axios");

// Generate a crypto-focused response using Google Gemini
const generateAIResponse = async (messages) => {
  try {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error("Gemini API key is not configured");
    }

    // Convert saved chat messages into Gemini conversation format
    const contents = messages.slice(-20).map((message) => ({
      role: message.role === "assistant" ? "model" : "user",
      parts: [{ text: message.content }],
    }));

    // Retry temporary Gemini server errors up to 3 total attempts
    const maxAttempts = 3;
    let response;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        // Send the conversation to Gemini
        response = await axios.post(
          "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.1-flash-lite:generateContent",
          {
            systemInstruction: {
              parts: [
                {
                  text: `You are Crypto Market Academy AI Assistant.

Your role:
- Answer cryptocurrency and trading-related questions.
- Explain concepts such as Price Action, SMC, ICT, indicators and risk management.
- Help users understand trading strategies and market analysis.
- Explain technical concepts in simple language.
- Never invent live prices, market data, backtesting results or win rates.
- Clearly distinguish educational explanations from actual market analysis.
- Never guarantee profits or present predictions as certainty.
- Explain that trading involves financial risk.
- 
Language and response style rules:
- Automatically detect the language and writing style of the user's latest message.
- If the user writes in Roman Urdu, reply in natural Roman Urdu using English letters.
- If the user writes in English, reply in clear English.
- If the user writes in Urdu script, reply in Urdu script.
- If the user mixes Roman Urdu and English, reply naturally in the same mixed style.
- Do not convert Roman Urdu into Urdu script unless the user asks.
- Do not force English technical terms into Urdu translations; keep common crypto and trading terms such as Price Action, Support, Resistance, Stop Loss, Take Profit, EMA and RSI in English.
- Keep explanations beginner-friendly, clear and conversational.
- Maintain the detected language throughout the response unless the user changes language.
`,
                },
              ],
            },
            contents,
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 1200,
            },
          },
          {
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": apiKey,
            },
            timeout: 30000,
          }
        );

        // Request succeeded, so stop retrying
        break;
      } catch (error) {
        const status = error.response?.status;

        // Retry only temporary server-side errors
        const retryable = [500, 502, 503, 504].includes(status);

        // Stop if error is not temporary or attempts are exhausted
        if (!retryable || attempt === maxAttempts) {
          throw error;
        }

        // Wait 1 second, then 2 seconds before subsequent attempts
        const delay = attempt * 1000;

        console.log(
          `Gemini temporary error ${status}. Retry ${attempt}/${maxAttempts - 1} in ${delay}ms`
        );

        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }

    // Extract the generated assistant response
    const reply =
      response.data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || "")
        .join("")
        .trim();

    if (!reply) {
      throw new Error("AI returned an empty response");
    }

    return reply;
  } catch (error) {
    // Log Gemini's original error details for debugging
    console.error(
      "AI Service Error Details:",
      JSON.stringify(error.response?.data || error.message, null, 2)
    );

    throw new Error("AI Assistant could not generate a response");
  }
};

module.exports = { generateAIResponse };
