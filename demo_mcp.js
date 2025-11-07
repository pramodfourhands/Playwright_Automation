import { chromium } from 'playwright';
import 'dotenv/config';

async function demoPlaywright() {
  console.log('\n🚀 Direct Playwright Demo (Simple)\n');

  const browser = await chromium.launch({ 
    headless: false,
    args: ['--start-maximized']
  });
  
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();

  const url = process.env.D365_URL || 'https://www.microsoft.com';
  
  console.log('🌐 Navigating to:', url);
  await page.goto(url);
  
  await page.waitForTimeout(5000);
  
  const title = await page.title();
  console.log('📄 Page Title:', title);
  
  await page.screenshot({ path: 'logs/demo_screenshot.png' });
  console.log('📸 Screenshot saved!\n');
  
  console.log('Browser stays open for 30 seconds...\n');
  await page.waitForTimeout(30000);
  
  await browser.close();
}

demoPlaywright();