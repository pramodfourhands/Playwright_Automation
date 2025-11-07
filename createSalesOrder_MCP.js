import { chromium } from 'playwright';
import { loadAuthState } from './utils/authManager.js';
import cacheManager from './utils/cacheManager.js';
import aiAgent from './utils/aiAgent.js';
import 'dotenv/config';

async function createSalesOrderMCP() {
  const startTime = Date.now();
  console.log('\n🤖 ═══════════════════════════════════════════════════════');
  console.log('   AI-POWERED SELF-HEALING AUTOMATION');
  console.log('   ═══════════════════════════════════════════════════════\n');

  const browser = await chromium.launch({ 
    headless: false,
    args: ['--start-maximized'],
    slowMo: 300
  });
  
  const context = await browser.newContext({ viewport: null });
  const page = await context.newPage();
  await loadAuthState(context);

  if (process.env.CLEAR_LOCATOR_CACHE === 'true') {
    console.log('⚠️  Clearing cached locators\n');
    cacheManager.clear();
  }

  // ========== CONFIGURATION ==========
  const GOAL = "Navigate to All Sales Orders page";
  const STEPS = [
    { name: 'Open Navigation Menu', description: 'hamburger menu or navigation button' },
    { name: 'Click Modules', description: 'Modules link in navigation' },
    { name: 'Click Accounts Receivable', description: 'Accounts Receivable menu item' },
    { name: 'Click All Sales Orders', description: 'All sales orders or All Sales Orders link' }
  ];

  // ========== SMART AI CLICK FUNCTION ==========
  
  async function aiSmartClick(stepName, description, options = {}) {
    console.log(`\n🎯 ═══ STEP: ${stepName} ═══`);
    console.log(`   📝 Looking for: ${description}`);
    
    const cacheKey = `ai_${stepName.replace(/\s/g, '_').toLowerCase()}`;
    const maxRetries = options.maxRetries || 3;
    
    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      console.log(`\n   🔄 Attempt ${attempt}/${maxRetries}`);
      
      // Strategy 1: Try cached selector
      const cached = cacheManager.get(cacheKey);
      if (cached && attempt === 1) {
        console.log(`   💾 Using cached selector: ${cached}`);
        try {
          await page.click(cached, { timeout: 3000 });
          console.log(`   ✅ SUCCESS with cache!`);
          await highlightSuccess(cached);
          return true;
        } catch (e) {
          console.log(`   ⚠️  Cache failed: ${e.message}`);
        }
      }
      
      // Strategy 2: Try semantic selectors (Playwright best practice)
      console.log('   🔍 Trying semantic selectors...');
      const semanticSelectors = [
        `getByRole('button', { name: /${description.split(' ')[0]}/i })`,
        `getByText('${description}')`,
        `getByLabel('${description}')`,
        `getByRole('link', { name: /${description}/i })`
      ];
      
      for (const selector of semanticSelectors) {
        try {
          // Convert getBy* to actual locator
          let locator;
          if (selector.includes('getByRole')) {
            const roleMatch = selector.match(/getByRole\('(\w+)',\s*\{.*name:\s*\/(.+?)\/i/);
            if (roleMatch) {
              locator = page.getByRole(roleMatch[1], { name: new RegExp(roleMatch[2], 'i') });
            }
          } else if (selector.includes('getByText')) {
            const textMatch = selector.match(/getByText\('(.+?)'\)/);
            if (textMatch) {
              locator = page.getByText(textMatch[1]);
            }
          }
          
          if (locator) {
            await locator.click({ timeout: 2000 });
            console.log(`   ✅ SUCCESS with semantic locator!`);
            return true;
          }
        } catch (e) {
          // Continue to next selector
        }
      }
      
      // Strategy 3: Try common D365 selectors
      console.log('   🔍 Trying common D365 patterns...');
      const commonSelectors = [
        `button[aria-label*="${description.split(' ')[0]}"]`,
        `[data-dyn-controlname*="${description.replace(/\s/g, '')}"]`,
        `text=${description}`,
        `text="${description}"`,
        `a:has-text("${description}")`,
        `button:has-text("${description}")`
      ];
      
      for (const selector of commonSelectors) {
        try {
          await page.click(selector, { timeout: 2000 });
          console.log(`   ✅ SUCCESS with pattern: ${selector}`);
          cacheManager.set(cacheKey, selector);
          await highlightSuccess(selector);
          return true;
        } catch (e) {
          // Continue
        }
      }
      
      // Strategy 4: ASK AI to find it
      if (attempt === maxRetries - 1) {
        console.log('   🤖 ASKING AI FOR HELP...');
        console.log(`   🧠 Claude analyzing page for: "${description}"`);
        
        try {
          const pageContent = await page.content();
          const aiSelector = await aiAgent.findLocator(pageContent, description);
          
          if (aiSelector) {
            console.log(`   💡 AI found: ${aiSelector}`);
            
            // Try each AI suggestion
            const suggestions = aiSelector.split(/[,\n]/);
            for (const suggestion of suggestions) {
              const cleanSelector = suggestion.trim();
              if (!cleanSelector) continue;
              
              try {
                await page.click(cleanSelector, { timeout: 3000 });
                console.log(`   ✅ SUCCESS with AI suggestion!`);
                cacheManager.set(cacheKey, cleanSelector);
                await highlightSuccess(cleanSelector);
                return true;
              } catch (e) {
                console.log(`   ⚠️  AI suggestion failed: ${cleanSelector}`);
              }
            }
          }
        } catch (e) {
          console.log(`   ⚠️  AI analysis failed: ${e.message}`);
        }
      }
      
      // Strategy 5: Fuzzy text search (last resort)
      if (attempt === maxRetries) {
        console.log('   🔍 Last resort: fuzzy text search...');
        try {
          const elements = await page.$$('button, a, [role="button"], [role="link"]');
          
          for (const el of elements) {
            const text = await el.innerText().catch(() => '');
            const aria = await el.getAttribute('aria-label').catch(() => '');
            const title = await el.getAttribute('title').catch(() => '');
            
            const combined = `${text} ${aria} ${title}`.toLowerCase();
            const searchTerms = description.toLowerCase().split(' ');
            
            // If element contains any key word from description
            if (searchTerms.some(term => combined.includes(term))) {
              console.log(`   💡 Found fuzzy match: "${text || aria || title}"`);
              try {
                await el.click();
                console.log(`   ✅ SUCCESS with fuzzy match!`);
                return true;
              } catch (e) {
                // Try next element
              }
            }
          }
        } catch (e) {
          console.log(`   ⚠️  Fuzzy search failed`);
        }
      }
      
      // Wait before retry
      if (attempt < maxRetries) {
        console.log('   ⏳ Waiting before retry...');
        await page.waitForTimeout(2000);
      }
    }
    
    // All strategies failed
    console.log(`   ❌ FAILED after ${maxRetries} attempts`);
    await page.screenshot({ path: `logs/failed_${Date.now()}.png` });
    console.log('   📸 Screenshot saved for debugging');
    return false;
  }

  async function highlightSuccess(selector) {
    try {
      await page.evaluate((sel) => {
        try {
          const el = document.querySelector(sel);
          if (el) {
            el.style.outline = '4px solid #00ff00';
            el.style.backgroundColor = 'rgba(0,255,0,0.2)';
            el.style.transition = 'all 0.3s ease';
          }
        } catch (e) {}
      }, selector);
      await page.waitForTimeout(1000);
    } catch (e) {}
  }

  async function verifyNavigation(expectedText, timeout = 3000) {
    console.log(`\n   🔍 Verifying: Looking for "${expectedText}"`);
    try {
      const visible = await page.locator(`text=${expectedText}`).isVisible({ timeout });
      if (visible) {
        console.log(`   ✅ Verified: "${expectedText}" is visible`);
        return true;
      }
    } catch (e) {}
    
    console.log(`   ⚠️  Could not verify "${expectedText}"`);
    return false;
  }

  // ========== MAIN AUTOMATION FLOW ==========
  
  try {
    const D365_URL = process.env.D365_URL;
    if (!D365_URL) throw new Error('D365_URL not set in .env');

    console.log('🚀 ═══ STARTING AI-POWERED NAVIGATION ═══');
    console.log(`   🎯 Goal: ${GOAL}`);
    console.log(`   🌐 Target: ${D365_URL}`);
    console.log(`   🧠 Strategies: Cache → Semantic → Patterns → AI → Fuzzy\n`);
    
    // Navigate
    console.log('📍 Navigating to D365...');
    await page.goto(D365_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
    console.log('✅ Page loaded\n');
    
    await page.waitForTimeout(3000); // Let page settle
    
    // Execute each step
    for (let i = 0; i < STEPS.length; i++) {
      const step = STEPS[i];
      const stepNum = i + 1;
      
      console.log(`\n${'═'.repeat(60)}`);
      console.log(`   STEP ${stepNum}/${STEPS.length}: ${step.name}`);
      console.log('═'.repeat(60));
      
      const success = await aiSmartClick(step.name, step.description, { maxRetries: 3 });
      
      if (!success) {
        throw new Error(`Failed at step: ${step.name}`);
      }
      
      // Wait for page to respond
      await page.waitForTimeout(2000);
      
      // Verify next element is visible (except for last step)
      if (i < STEPS.length - 1) {
        const nextStep = STEPS[i + 1];
        await verifyNavigation(nextStep.description.split(' ')[0]);
      }
    }
    
    // Final verification
    console.log(`\n${'═'.repeat(60)}`);
    console.log('   🏁 FINAL VERIFICATION');
    console.log('═'.repeat(60));
    
    await page.waitForTimeout(3000);
    const url = page.url();
    const title = await page.title();
    
    console.log(`\n   📍 Current URL: ${url}`);
    console.log(`   📄 Page Title: ${title}`);
    
    const success = url.includes('SalesTable') || title.toLowerCase().includes('sales');
    
    if (success) {
      const endTime = Date.now();
      const totalSeconds = ((endTime - startTime) / 1000).toFixed(1);
      
      console.log(`\n${'═'.repeat(60)}`);
      console.log('   🎉 SUCCESS! GOAL ACHIEVED!');
      console.log(`   ⏱️  Total Time: ${totalSeconds}s`);
      console.log(`   🤖 AI-Powered: Self-healing enabled`);
      console.log(`   💾 Cache: ${cacheManager.get('ai_open_navigation_menu') ? 'Built' : 'New'}`);
      console.log('═'.repeat(60));
      
      await page.screenshot({ path: `logs/success_${Date.now()}.png`, fullPage: true });
      console.log('\n📸 Success screenshot saved\n');
      
    } else {
      console.log('\n⚠️  May not be on correct page');
    }
    
    console.log('Keeping browser open for 10 seconds...\n');
    await page.waitForTimeout(10000);
    
    console.log('💾 Saving auth state...');
    await context.storageState({ path: 'cache/auth-state.json' });
    console.log('✅ Auth saved!\n');

  } catch (error) {
    console.error('\n❌ ═══ ERROR ═══');
    console.error('   Message:', error.message);
    console.error('   Stack:', error.stack);
    await page.screenshot({ path: `logs/error_${Date.now()}.png` });
    console.log('   📸 Error screenshot saved');
    
    console.log('\n⏸️  Browser open for 60 seconds for debugging...\n');
    await page.waitForTimeout(60000);
    
  } finally {
    await page.waitForTimeout(2000);
    await browser.close();
  }
}

createSalesOrderMCP();