import { chromium } from 'playwright';
import aiAgent from './utils/aiAgent.js';
import cacheManager from './utils/cacheManager.js';
import { loadAuthState } from './utils/authManager.js';
import 'dotenv/config';

async function testAIAutomation() {
  console.log('\n🚀 Starting AI-Powered D365 Automation...\n');
  
  const browser = await chromium.launch({ 
    headless: false,
    args: ['--start-maximized']
  });
  
  const context = await browser.newContext({
    viewport: null
  });
  
  const page = await context.newPage();

  await loadAuthState(context);

  try {
    // Step 1: Navigate
    console.log('Step 1: Navigate to D365');
    await page.goto(process.env.D365_URL);
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(8000); // D365 takes time!
    console.log('   ✅ Loaded\n');

    // Step 2: Click burger menu
    console.log('Step 2: Click burger menu (☰)');
    const burgerKey = 'burger_menu';
    let burgerLocator = cacheManager.get(burgerKey);

    if (!burgerLocator) {
      console.log('   💾 Cache MISS - asking AI...');
      burgerLocator = await aiAgent.findLocator(page, 'burger menu or hamburger menu icon button');
      cacheManager.set(burgerKey, burgerLocator);
    } else {
      console.log('   💾 Cache HIT!');
    }

    console.log(`   🔄 Clicking: ${burgerLocator}`);
    await eval(burgerLocator).click();
    await page.waitForTimeout(2000);
    console.log('   ✅ Burger menu opened\n');

    // Step 3: Click Modules
    console.log('Step 3: Click Modules');
    const modulesKey = 'modules_link';
    let modulesLocator = cacheManager.get(modulesKey);

    if (!modulesLocator) {
      console.log('   💾 Cache MISS - asking AI...');
      modulesLocator = await aiAgent.findLocator(page, 'Modules link or button in navigation');
      cacheManager.set(modulesKey, modulesLocator);
    } else {
      console.log('   💾 Cache HIT!');
    }

    console.log(`   🔄 Clicking: ${modulesLocator}`);
    await eval(modulesLocator).click();
    await page.waitForTimeout(2000);
    console.log('   ✅ Modules opened\n');

    await page.screenshot({ path: 'logs/after-modules.png' });
    
    console.log('✅ Test completed successfully!');
    console.log('📸 Check logs/after-modules.png to see the result\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    await page.screenshot({ path: 'logs/error.png' });
    console.log('📸 Error screenshot saved to logs/error.png');
  } finally {
    await page.waitForTimeout(3000);
    await browser.close();
  }
}

testAIAutomation();