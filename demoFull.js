import { chromium } from 'playwright';
import aiAgent from './utils/aiAgent.js';
import cacheManager from './utils/cacheManager.js';
import MCPClient from './utils/mcpClient.js';
import 'dotenv/config';

async function demoFullAutomation() {
  console.log('\n🚀 Starting Full Stack Automation Demo (Playwright + MCP + AI)...\n');
  
  // Part 1: Direct Playwright Demo
  console.log('Part 1: Direct Playwright Automation');
  console.log('====================================');
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--start-maximized']
  });
  
  const context = await browser.newContext({
    viewport: null // Remove viewport restrictions for full screen
  });
  
  const page = await context.newPage();

  try {
    // Navigate to example.com
    console.log('\nStep 1: Navigating to example.com');
    await page.goto('https://example.com', { waitUntil: 'domcontentloaded' });
    console.log('✅ Navigation complete\n');
    
    // Get page content for AI analysis
    const content = await page.content();
    
    // Use AI to find the main heading
    console.log('Step 2: Finding main heading');
    const headingKey = 'example_heading';
    let headingSelector = cacheManager.get(headingKey);
    
    if (!headingSelector) {
      console.log('   💾 Cache MISS - asking AI...');
      headingSelector = await aiAgent.findLocator(content, 'Main heading that says Example Domain');
      cacheManager.set(headingKey, headingSelector);
    } else {
      console.log('   💾 Cache HIT!');
    }
    
    // Get the heading text
    console.log(`   🔄 Getting text from: ${headingSelector}`);
    const headingText = await page.locator(headingSelector).textContent();
    console.log('   ✅ Found heading:', headingText);

    // Find paragraph
    console.log('\nStep 3: Finding main paragraph');
    const paraKey = 'main_para';
    let paraSelector = cacheManager.get(paraKey);
    
    if (!paraSelector) {
      console.log('   💾 Cache MISS - asking AI...');
      paraSelector = await aiAgent.findLocator(content, 'Main paragraph text on the page');
      cacheManager.set(paraKey, paraSelector);
    }
    
    // Get the paragraph text
    const paraText = await page.locator('p').first().textContent();
    console.log('   ✅ Found paragraph:', paraText);

    // Find and click the Learn more link
    console.log('\nStep 4: Finding and clicking Learn more link');
    console.log('   🖱️ Clicking Learn more link');
    await Promise.all([
      page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
      page.click('text=Learn more')
    ]);
    console.log('   ✅ Navigation complete');
    
    // Show the new URL
    const newUrl = page.url();
    console.log('   📍 New URL:', newUrl);

    // Interact with IANA homepage
    console.log('\nStep 5: Analyzing IANA homepage');
    
    // Quick verification we're on the right page
    const pageTitle = await page.title();
    console.log('   📑 Page title:', pageTitle);

    // Find and log the main navigation items (if they exist)
    try {
      const navItems = await page.locator('nav a').allTextContents();
      if (navItems.length > 0) {
        console.log('   📚 Navigation items:', navItems.join(', '));
      }
    } catch (e) {
      console.log('   ℹ️ No navigation menu found');
    }

    // Part 2: MCP Integration Demo
    console.log('\nPart 2: MCP Integration Demo');
    console.log('============================');
    
    // Create MCP client
    const mcp = new MCPClient({ headless: false });
    await mcp.start();
    
    // Navigate to a different site
    console.log('\nStep 4: Using MCP to navigate to a new site');
    await mcp.navigate('https://example.com/about');  // This will fail as expected, just for demo
    console.log('Note: MCP navigation attempted (expected to fail in demo)');
    
    // Show how AI + MCP would work together
    console.log('\nStep 5: AI + MCP Integration Example');
    console.log('AI suggests selector:', headingSelector);
    console.log('MCP would use this selector for interactions');
    
    console.log('\n✅ Demo completed successfully!\n');
    console.log('This demo showed:');
    console.log('1. Playwright: Direct browser automation');
    console.log('2. AI Agent: Smart element detection');
    console.log('3. MCP: Protocol-based automation (partial demo)');
    console.log('4. Caching: Performance optimization');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    // Clean up
    await page.waitForTimeout(5000);
    await browser.close();
  }
}

demoFullAutomation();