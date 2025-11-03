import MCPClient from './utils/mcpClient.js';
import aiAgent from './utils/aiAgent.js';
import cacheManager from './utils/cacheManager.js';
import 'dotenv/config';

async function demoMcpAiAutomation() {
  console.log('\n🚀 Starting MCP + AI Demo Automation...\n');
  
  const mcp = new MCPClient({ headless: false }); // Set to true for headless mode

  try {
    // Start MCP server
    await mcp.start();
    
    // Navigate to a demo website (using a simpler example website)
    await mcp.navigate('https://example.com');
    console.log('✅ Navigation complete\n');
    
    // Wait for page load
    await mcp.waitForTimeout(2000);
    
    // Get page snapshot for AI analysis
    const snapshot = await mcp.getSnapshot();
    
    // Use AI to find the main heading
    console.log('Step 1: Finding main heading');
    const headingKey = 'example_heading';
    let headingSelector = cacheManager.get(headingKey);
    
    if (!headingSelector) {
      console.log('   💾 Cache MISS - asking AI...');
      headingSelector = await aiAgent.findLocator(snapshot, 'Main heading that says Example Domain');
      cacheManager.set(headingKey, headingSelector);
    } else {
      console.log('   💾 Cache HIT!');
    }
    
    // Get the heading text
    console.log(`   🔄 Getting text from: ${headingSelector}`);
    const headingText = await mcp.getText(headingSelector);
    console.log('   ✅ Found heading:', headingText);
    
    // Find the paragraph
    console.log('\nStep 2: Finding main paragraph');
    const paraKey = 'example_para';
    let paraSelector = cacheManager.get(paraKey);
    
    if (!paraSelector) {
      console.log('   💾 Cache MISS - asking AI...');
      paraSelector = await aiAgent.findLocator(snapshot, 'Main paragraph text on the page');
      cacheManager.set(paraKey, paraSelector);
    }
    
    // Get the paragraph text
    const paraText = await mcp.getText(paraSelector);
    console.log('✅ Found paragraph:', paraText);
    
    // Wait to see the result
    await mcp.waitForTimeout(3000);
    
    console.log('\n✅ Demo completed successfully!\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    // Give time to see the browser
    await mcp.waitForTimeout(5000);
    await mcp.close();
  }
}

demoMcpAiAutomation();