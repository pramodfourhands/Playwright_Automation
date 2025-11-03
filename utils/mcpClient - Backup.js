import { spawn } from 'child_process';

class MCPClient {
  constructor(options = {}) {
    this.process = null;
    this.messageId = 0;
    this.pendingRequests = new Map();
    this.headless = options.headless ?? false;
  }

  async start() {
    console.log('🔌 Starting MCP server...');
    
    // Windows-compatible spawn with headless option
    this.process = spawn('npx', ['@playwright/mcp', '--browser', 'chromium', this.headless ? '--headless' : ''], {
      stdio: ['pipe', 'pipe', 'inherit'],
      shell: true  // IMPORTANT: Windows needs this
    });

    // Handle responses
    let buffer = '';
    this.process.stdout.on('data', (data) => {
      buffer += data.toString();
      const lines = buffer.split('\n');
      buffer = lines.pop();

      for (const line of lines) {
        if (line.trim()) {
          try {
            const response = JSON.parse(line);
            this.handleResponse(response);
          } catch (e) {
            console.log('📥 Server output:', line);
          }
        }
      }
    });

    await this.waitForReady();
    console.log('✅ MCP server ready!\n');
  }

  async waitForReady() {
    return new Promise((resolve) => setTimeout(resolve, 3000));
  }

  async sendRequest(method, params = {}) {
    return new Promise((resolve, reject) => {
      const id = ++this.messageId;
      const request = {
        jsonrpc: '2.0',
        id,
        method,
        params
      };

      this.pendingRequests.set(id, { resolve, reject });
      this.process.stdin.write(JSON.stringify(request) + '\n');
    });
  }

  handleResponse(response) {
    if (response.id && this.pendingRequests.has(response.id)) {
      const { resolve, reject } = this.pendingRequests.get(response.id);
      this.pendingRequests.delete(response.id);

      if (response.error) {
        reject(new Error(response.error.message || 'MCP Error'));
      } else {
        resolve(response.result);
      }
    }
  }

  async navigate(url) {
    console.log(`🌐 Navigating to: ${url}`);
    return await this.sendRequest('goto', { url });
  }

  async click(selector) {
    console.log(`🖱️  Clicking: ${selector}`);
    return await this.sendRequest('click', { selector });
  }

  async type(selector, text) {
    console.log(`⌨️  Typing into: ${selector}`);
    return await this.sendRequest('fill', { selector, text });
  }

  async getSnapshot() {
    console.log(`📸 Getting page snapshot...`);
    return await this.sendRequest('content', {});
  }

  async close() {
    if (this.process) {
      this.process.kill();
      console.log('🔌 MCP server stopped');
    }
  }

  async waitForSelector(selector, options = {}) {
    console.log(`⏳ Waiting for selector: ${selector}`);
    return await this.sendRequest('waitForSelector', { selector, ...options });
  }

  async fill(selector, value) {
    console.log(`⌨️ Filling ${selector} with text`);
    return await this.sendRequest('fill', { selector, value });
  }

  async click(selector) {
    console.log(`🖱️ Clicking: ${selector}`);
    return await this.sendRequest('click', { selector });
  }

  async getText(selector) {
    return await this.sendRequest('textContent', { selector });
  }

  async getByRole(role, options = {}) {
    const selector = `[role="${role}"]${options.name ? `:has-text("${options.name}")` : ''}`;
    return selector;
  }

  async getByLabel(label) {
    const selector = `label:has-text("${label}")`;
    return selector;
  }

  async getByText(text) {
    const selector = `:text("${text}")`;
    return selector;
  }

  async waitForTimeout(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

export default MCPClient;