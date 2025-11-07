# D365 Sales Order Automation with AI

Playwright-based automation for Microsoft Dynamics 365 with AI-powered selector finding and self-healing capabilities.

## Features

- 🤖 **AI-Powered Selectors**: Uses Claude AI to find UI elements
- 🔧 **Self-Healing**: Automatically adapts when UI changes
- 💾 **Smart Caching**: Caches selectors for 50% faster runs
- 🔐 **Auth Management**: Saves MFA state for 7+ days
- 🎨 **Visual Feedback**: Colored highlights and screenshots
- ⚡ **Performance**: 15s with cache, 25s first run

## Setup

1. Clone the repository:
```bash
   git clone https://github.com/pramodfourhands/Playwright_POC.git
   cd Playwright_POC
```

2. Install dependencies:
```bash
   npm install
```

3. Create `.env` file:
```env
   D365_URL=your_d365_url
   ANTHROPIC_API_KEY=your_api_key
   CLEAR_LOCATOR_CACHE=false
```

4. Run the automation:
```bash
   node createSalesOrder.js
```

## Project Structure
```
.
├── createSalesOrder.js      # Main automation script
├── utils/
│   ├── aiAgent.js          # Claude AI integration
│   ├── cacheManager.js     # Selector caching
│   ├── authManager.js      # Auth state management
│   └── mcpClient.js        # MCP protocol client
├── cache/                  # Cached selectors and auth
├── logs/                   # Screenshots
└── package.json
```

## Environment Variables

- `D365_URL`: Your D365 environment URL
- `ANTHROPIC_API_KEY`: Claude AI API key
- `CLEAR_LOCATOR_CACHE`: Set to `true` to clear cache

## Performance

| Run Type | Duration |
|----------|----------|
| First run (no cache) | ~25s |
| Cached run | ~15s |
| With manual login | ~90s |

## Technologies

- Playwright
- Claude AI (Anthropic)
- Node.js
- MCP Protocol (optional)

## Author

Four Hands Team