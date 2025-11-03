import MCPClient from './utils/mcpClient.js';
import 'dotenv/config';

async function testMCPConnection() {
  console.log('\n🚀 Testing MCP Connection...\n');
  
  const mcp = new MCPClient();

  try {
    // Start MCP server
    await mcp.start();

    // Navigate to D365
    await mcp.navigate(process.env.D365_URL);
    console.log('✅ Navigation complete\n');

    // Wait for page load
    await new Promise(resolve => setTimeout(resolve, 5000));

    // Get page snapshot
    const snapshot = await mcp.getSnapshot();
    console.log('✅ Got page snapshot\n');
    console.log('📄 Snapshot preview:', JSON.stringify(snapshot).substring(0, 200) + '...\n');

    console.log('✅ MCP Test Successful!\n');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  } finally {
    await mcp.close();
  }
}

testMCPConnection();