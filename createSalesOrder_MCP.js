import MCPClient from './utils/mcpClient.js';
import aiAgent from './utils/aiAgent.js';
import cacheManager from './utils/cacheManager.js';
import 'dotenv/config';

async function createSalesOrderMCP() {
  const startTime = Date.now();
  console.log('\n🚀 Starting D365 Automation (MCP Version)...\n');

  const mcp = new MCPClient({ headless: false });
  
  try {
    // Start MCP server
    await mcp.start();

    const D365_URL = process.env.D365_URL;
    if (!D365_URL) throw new Error('D365_URL not set');

    const hasCache = cacheManager.get('d365_burger_menu') ? true : false;

    // STEP 1: Navigate
    console.log('═══ STEP 1: Navigate to D365 ═══');
    await mcp.navigate(D365_URL);
    
    // Smart wait for hamburger to be ready
    console.log('   ⏳ Waiting for page to be interactive...');
    await mcp.waitForTimeout(2000);
    
    // Try to wait for hamburger
    try {
      await mcp.waitForSelector('button[aria-label*="menu"], .hamburger', { timeout: 5000 });
      console.log('   ✅ Hamburger ready');
    } catch (e) {
      await mcp.waitForTimeout(2000);
    }
    
    console.log('   ✅ D365 loaded\n');

    // STEP 2: Hamburger
    console.log('═══ STEP 2: Open Hamburger Menu ═══');
    
    let burgerSel = cacheManager.get('d365_burger_menu');
    if (!burgerSel) {
      const snapshot = await mcp.getSnapshot();
      burgerSel = await aiAgent.findLocator(snapshot, 'hamburger menu or navigation toggle button');
      cacheManager.set('d365_burger_menu', burgerSel);
    }

    console.log(`   ${hasCache ? '💾' : '🤖'} Selector: ${burgerSel}`);

    try {
      // Parse multiple candidates from burgerSel
      const candidates = burgerSel.split(/\r?\n|,/).map(x => x.trim()).filter(Boolean);
      let clicked = false;
      
      for (const sel of candidates) {
        try {
          await mcp.click(sel);
          console.log(`   ✅ Hamburger clicked (${sel})`);
          clicked = true;
          break;
        } catch (e) {
          // Try next candidate
        }
      }
      
      if (!clicked) throw new Error('Could not click hamburger');
      
    } catch (e) {
      throw new Error('Cannot open hamburger menu: ' + e.message);
    }

    await mcp.waitForTimeout(2000);
    console.log('   ✅ Hamburger menu opened\n');

    // STEP 3: Navigate to AR
    console.log('═══ STEP 3: Navigate to Accounts Receivable ═══');

    // Try clicking Modules first
    try {
      console.log('   Clicking Modules...');
      await mcp.click('text=Modules');
      await mcp.waitForTimeout(2000);
      console.log('   ✅ Modules clicked');
    } catch (e) {
      console.log('   Modules might already be expanded');
    }

    // STEP 4: Click AR
    console.log('═══ STEP 4: Click Accounts Receivable ═══');
    try {
      await mcp.click('text=Accounts Receivable');
      console.log('   ✅ AR clicked');
      await mcp.waitForTimeout(2000);
    } catch (e) {
      throw new Error('Cannot click Accounts Receivable: ' + e.message);
    }

    // STEP 5: Click All Sales Orders
    console.log('═══ STEP 5: Click All Sales Orders ═══');
    try {
      await mcp.click('text=All sales orders');
      console.log('   ✅ All Sales Orders clicked');
      await mcp.waitForTimeout(3000);
    } catch (e) {
      // Try alternative
      await mcp.click('text=All Sales Orders');
      await mcp.waitForTimeout(3000);
    }

    const endTime = Date.now();
    const totalSeconds = ((endTime - startTime) / 1000).toFixed(1);

    console.log('\n═══════════════════════════════════════');
    console.log(`🎉 MCP VERSION SUCCESS! (${totalSeconds}s)`);
    console.log(`💾 Cache: ${hasCache ? 'ENABLED ⚡' : 'BUILT 🔨'}`);
    console.log('🔌 Using MCP Protocol');
    console.log('═══════════════════════════════════════\n');

    await mcp.waitForTimeout(10000);

  } catch (error) {
    console.error('\n❌ MCP ERROR:', error.message);
    await mcp.waitForTimeout(60000);
  } finally {
    await mcp.close();
  }
}

createSalesOrderMCP();