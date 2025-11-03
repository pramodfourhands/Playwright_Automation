import { chromium } from 'playwright';
import aiAgent from './utils/aiAgent.js';
import cacheManager from './utils/cacheManager.js';
import 'dotenv/config';

async function demoPlaywrightAiAutomation() {
  console.log('\n🚀 Starting Playwright + AI Demo Automation...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--start-maximized'] // Launch maximized
  });
  
  const context = await browser.newContext({
    viewport: null // Remove viewport restrictions for full screen
  });
  
  const page = await context.newPage();

  try {
    // Navigate to example.com
    console.log('Step 1: Navigating to example.com');
    await page.goto('https://example.com');
    await page.waitForLoadState('networkidle');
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
    const heading = await page.locator(headingSelector);
    const headingText = await heading.textContent();
    console.log('   ✅ Found heading:', headingText);
    
    // Find and interact with the more info link
    console.log('\nStep 3: Finding more information link');
    const linkKey = 'more_info_link';
    let linkSelector = cacheManager.get(linkKey);
    
    if (!linkSelector) {
      console.log('   💾 Cache MISS - asking AI...');
      linkSelector = await aiAgent.findLocator(content, 'Link that says more information');
      cacheManager.set(linkKey, linkSelector);
    }
    
    // Hover over the link
    console.log('   🖱️ Hovering over link');
    await page.hover(linkSelector);
    
    // Short delay to see the hover effect
    await page.waitForTimeout(2000);
    
    console.log('\n✅ Demo completed successfully!\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    // Wait a bit to see the final state
    await page.waitForTimeout(5000);
    await browser.close();
  }
}

demoPlaywrightAiAutomation();