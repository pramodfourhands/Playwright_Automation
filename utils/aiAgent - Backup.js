import Anthropic from '@anthropic-ai/sdk';
import 'dotenv/config';
import cacheManager from './cacheManager.js';

class AIAgent {
  constructor() {
    this.client = new Anthropic({
      apiKey: process.env.ANTHROPIC_API_KEY,
    });
  }

  async findLocator(snapshot, description) {
    console.log(`🤖 AI finding: "${description}"`);
    
    const prompt = `You are a web automation expert. Find the BEST simple CSS selector for this element.

Element description: "${description}"

Return ONLY a valid CSS selector. Use the simplest possible selector that would work. Examples:
- h1
- .login-button
- #username
- a[href="https://example.com"]

Return ONLY the selector string, nothing else. No explanation, no XPath, just the CSS selector.`;

    try {
      const message = await this.client.messages.create({
        model: 'claude-sonnet-4-5-20250929',
        max_tokens: 500,
        messages: [{
          role: 'user',
          content: prompt
        }]
      });

      const locator = message.content[0].text.trim();
      console.log(`   ✅ Found: ${locator}`);
      return locator;
    } catch (error) {
      console.error('❌ AI Error:', error.message);
      throw error;
    }
  }
}

export default new AIAgent();