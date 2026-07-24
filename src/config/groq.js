const Groq = require('groq-sdk');

/**
 * Initializes and exports the Groq SDK client.
 * GROQ API is the strictly enforcement ONLY external AI provider allowed in FIA.
 */
let groqClient = null;

function getGroqClient() {
  if (!groqClient) {
    const apiKey = process.env.GROQ_API_KEY;
    if (!apiKey || apiKey === 'gsk_your_groq_api_key_here') {
      console.warn('⚠️ GROQ_API_KEY environment variable is not configured or using default template.');
    }
    groqClient = new Groq({
      apiKey: apiKey || 'dummy-key'
    });
  }
  return groqClient;
}

module.exports = {
  getGroqClient
};
