import { chromium } from 'playwright';
import 'dotenv/config';
import cacheManager from './utils/cacheManager.js';
import aiAgent from './utils/aiAgent.js';
import { loadAuthState } from './utils/authManager.js';

async function createSalesOrder() {
  const startTime = Date.now(); // Track performance
  console.log('\n🚀 Starting D365 Sales Order Automation...\n');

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

  // ========== HELPER FUNCTIONS ==========

  async function prewarmLocators() {
    const prewarm = [
      { key: 'd365_burger_menu', desc: 'hamburger menu or navigation toggle button' },
      { key: 'd365_modules_link', desc: 'Modules link or Modules area in navigation' },
      { key: 'd365_accounts_receivable', desc: 'Accounts Receivable entry under Modules' },
      { key: 'd365_all_sales_orders', desc: 'All Sales Orders link in modules' },
      { key: 'd365_new_button', desc: 'New button to create a new sales order' },
      { key: 'd365_side_form', desc: 'side form panel that opens for new sales order' },
      { key: 'd365_customer_dropdown', desc: 'customer account dropdown in sales order form' },
      { key: 'd365_ok_button', desc: 'OK or Save button on the sales order form' },
      { key: 'd365_search_input', desc: 'Search box in All Sales Orders list' }
    ];

    const content = await page.content();
    for (const item of prewarm) {
      try {
        const existing = cacheManager.get(item.key);
        if (!existing) {
          console.log(`   🤖 AI finding: ${item.key}`);
          const sel = await aiAgent.findLocator(content, item.desc);
          if (sel) cacheManager.set(item.key, sel);
        }
      } catch (e) {
        console.log(`   ⚠️  Pre-warm failed: ${item.key}`);
      }
    }
  }

  function candidatesFromString(s) {
    if (!s) return [];
    return s.split(/\r?\n|,/).map(x => x.trim()).filter(Boolean);
  }

  async function resolveSelector(page, selString, tryTimeout = 5000) {
    const candidates = candidatesFromString(selString);
    for (const c of candidates) {
      try {
        await page.waitForSelector(c, { timeout: tryTimeout });
        return c;
      } catch (e) {}
    }
    return null;
  }

  async function clickSelectorAcrossFrames(selString, timeout = 5000) {
    const candidates = candidatesFromString(selString);
    for (const c of candidates) {
      try {
        await page.waitForSelector(c, { timeout });
        await page.click(c);
        return true;
      } catch (e) {}
      for (const f of page.frames()) {
        try {
          await f.waitForSelector(c, { timeout });
          await f.click(c);
          return true;
        } catch (e) {}
      }
    }
    return false;
  }

  async function clickUsingAISuggestions(page, selString, tryTimeout = 5000, errorMessage = 'Could not click element') {
    const resolved = await resolveSelector(page, selString, tryTimeout);
    if (resolved) {
      try {
        await page.evaluate((s) => {
          const el = document.querySelector(s);
          if (el) {
            el.style.outline = '3px solid rgba(255,0,0,0.9)';
            el.style.transition = 'outline 0.2s ease-in-out';
          }
        }, resolved);
        await page.waitForTimeout(500);
      } catch (e) {}
      await page.click(resolved);
      console.log(`   ✅ Clicked: ${resolved}`);
      return;
    }

    try {
      const loc = page.locator(selString).first();
      await loc.click({ timeout: 5000 });
      console.log(`   ✅ Clicked via locator`);
      return;
    } catch (e) {}

    try {
      const candidates = await page.$$('button, [role="button"], a');
      for (const h of candidates) {
        const aria = (await h.getAttribute('aria-label')) || '';
        const title = (await h.getAttribute('title')) || '';
        const txt = ((await h.innerText()) || '').toLowerCase();
        const hay = `${aria} ${title} ${txt}`.toLowerCase();
        if (hay.includes('menu') || hay.includes('nav') || hay.includes('hamburger') || hay.includes('modules')) {
          await h.click();
          console.log('   ✅ Clicked heuristic element');
          return;
        }
      }
    } catch (e) {}

    throw new Error(errorMessage);
  }

  async function debugSnapshot(name, step = '') {
    try {
      const timestamp = Date.now();
      const filename = step ? `${step}_${name}_${timestamp}` : `${name}_${timestamp}`;
      await page.screenshot({ path: `logs/${filename}.png`, fullPage: true });
      console.log(`   📸 ${filename}.png`);
    } catch (e) {}
  }

  // ========== MAIN FLOW ==========

 try {
  const D365_URL = process.env.D365_URL;
  if (!D365_URL) throw new Error('D365_URL not set in .env');

  const startTime = Date.now();
  
  // ✅ Define hasCache FIRST
  const hasCache = cacheManager.get('d365_burger_menu') ? true : false;

  // STEP 1: Navigate
  console.log('═══ STEP 1: Navigate to D365 ═══');
  await page.goto(D365_URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForLoadState('networkidle', { timeout: 60000 }).catch(() => {});
  
  console.log('   ⏳ Waiting for hamburger to be ready...');
  await page.waitForSelector('button[aria-label*="menu"], .hamburger, button.navbar-toggler', { 
    timeout: 10000,
    state: 'visible'
  }).catch(() => page.waitForTimeout(2000));
  
  await debugSnapshot('loaded', 'step1');
  console.log(`   ✅ D365 loaded (${hasCache ? '💾 cached' : '🆕 first run'})\n`);

  // Background Caching (non-blocking)
  const backgroundCacheLocators = async () => {
    const prewarmItems = [
      { key: 'd365_modules_link', desc: 'Modules link or Modules area in navigation' },
      { key: 'd365_accounts_receivable', desc: 'Accounts Receivable entry under Modules' },
      { key: 'd365_all_sales_orders', desc: 'All Sales Orders link in modules' },
      { key: 'd365_new_button', desc: 'New button to create a new sales order' },
      { key: 'd365_side_form', desc: 'side form panel that opens for new sales order' },
      { key: 'd365_customer_dropdown', desc: 'customer account dropdown in sales order form' },
      { key: 'd365_ok_button', desc: 'OK or Save button on the sales order form' },
      { key: 'd365_search_input', desc: 'Search box in All Sales Orders list' }
    ];
    
    let cached = 0;
    const content = await page.content();
    
    for (const item of prewarmItems) {
      if (!cacheManager.get(item.key)) {
        try {
          const sel = await aiAgent.findLocator(content, item.desc);
          if (sel) {
            cacheManager.set(item.key, sel);
            cached++;
          }
        } catch (e) {}
      }
    }
    
    if (cached > 0) {
      console.log(`   💾 Background: Cached ${cached} locators\n`);
    }
  };

  backgroundCacheLocators().catch(() => {});

  // STEP 2: Hamburger Menu
  console.log('═══ STEP 2: Open Hamburger Menu ═══');
  const burgerKey = 'd365_burger_menu';
  let burgerSel = cacheManager.get(burgerKey);
  
  if (!burgerSel) {
    console.log('   🤖 AI finding hamburger...');
    burgerSel = await aiAgent.findLocator(await page.content(), 'hamburger menu or navigation toggle button');
    cacheManager.set(burgerKey, burgerSel);
  } else {
    console.log('   💾 Using cached selector');
  }

  console.log(`   Selector: ${burgerSel.substring(0, 50)}...`);

  try {
    if (await clickSelectorAcrossFrames(burgerSel, 5000)) {
      console.log('   ✅ Hamburger clicked');
    } else {
      await clickUsingAISuggestions(page, burgerSel, 5000, 'Hamburger failed');
    }
  } catch (e) {
    await debugSnapshot('hamburger-fail', 'step2');
    throw new Error('Cannot open hamburger menu');
  }

  await page.waitForTimeout(2000);
  await debugSnapshot('hamburger-opened', 'step2');

  const menuOpen = await page.locator('text=Modules').isVisible().catch(() => false) ||
                   await page.locator('text=Accounts Receivable').isVisible().catch(() => false);
  
  if (!menuOpen) {
    console.log('   ⚠️ Retrying hamburger...');
    await page.click(burgerSel.split(',')[0]).catch(() => {});
    await page.waitForTimeout(2000);
  }

  console.log('   ✅ Hamburger menu opened\n');

  // STEP 3: Navigate to AR
  console.log('═══ STEP 3: Navigate to Accounts Receivable ═══');

  let arVisible = await page.locator('text=Accounts Receivable').isVisible({ timeout: 2000 }).catch(() => false);
  console.log('   AR visible:', arVisible);

  if (!arVisible) {
    console.log('   Expanding Modules...');
    
    // Highlight Modules (BLUE)
    await page.evaluate(() => {
      const modulesElement = Array.from(document.querySelectorAll('*')).find(
        el => el.textContent?.trim() === 'Modules' && el.offsetParent !== null
      );
      if (modulesElement) {
        modulesElement.style.outline = '4px solid blue';
        modulesElement.style.outlineOffset = '2px';
        modulesElement.style.backgroundColor = 'rgba(0,0,255,0.2)';
        modulesElement.style.transition = 'all 0.3s ease';
      }
    });
    
    await page.waitForTimeout(800);
    await page.screenshot({ path: `logs/highlight_modules_${Date.now()}.png` });
    console.log('   📸 Modules highlighted (🔵 blue)');
    
    try {
      let modulesSel = cacheManager.get('d365_modules_link');
      
      if (modulesSel) {
        const resolved = await resolveSelector(page, modulesSel, 3000);
        if (resolved) {
          await page.click(resolved);
          console.log('   ✅ Modules clicked (cached)');
        } else {
          throw new Error('Cache failed');
        }
      } else {
        throw new Error('No cache');
      }
    } catch (e) {
      console.log('   🔧 Self-healing: text selector...');
      await page.click('text=Modules', { timeout: 5000 });
      console.log('   ✅ Modules clicked (self-healed)');
      cacheManager.set('d365_modules_link', 'text=Modules');
    }
    
    await page.waitForTimeout(hasCache ? 1500 : 2000);
    
    arVisible = await page.locator('text=Accounts Receivable').isVisible({ timeout: 2000 }).catch(() => false);
    
    if (!arVisible) {
      console.log('   🔧 Looking for expand button...');
      const expandButtons = await page.locator('button, [role="button"], svg').all();
      for (const btn of expandButtons) {
        const aria = await btn.getAttribute('aria-label').catch(() => '');
        const title = await btn.getAttribute('title').catch(() => '');
        if (aria.toLowerCase().includes('expand') || aria.toLowerCase().includes('modules') ||
            title.toLowerCase().includes('expand') || title.toLowerCase().includes('modules')) {
          await btn.click();
          await page.waitForTimeout(1500);
          arVisible = await page.locator('text=Accounts Receivable').isVisible({ timeout: 2000 }).catch(() => false);
          if (arVisible) {
            console.log('   ✅ Expand button clicked');
            break;
          }
        }
      }
    }

    if (!arVisible) {
      await debugSnapshot('ar-not-found', 'step3');
      throw new Error('Cannot find Accounts Receivable');
    }
  }

  await debugSnapshot('modules-expanded', 'step3');
  console.log('   ✅ AR now visible\n');

  // STEP 4: Click AR
  console.log('═══ STEP 4: Click Accounts Receivable ═══');

  await page.evaluate(() => {
    const arElement = Array.from(document.querySelectorAll('*')).find(
      el => el.textContent?.includes('Accounts Receivable') && el.offsetParent !== null
    );
    if (arElement) {
      arElement.style.outline = '4px solid green';
      arElement.style.outlineOffset = '2px';
      arElement.style.backgroundColor = 'rgba(0,255,0,0.2)';
      arElement.style.transition = 'all 0.3s ease';
    }
  });
  
  await page.waitForTimeout(800);
  await page.screenshot({ path: `logs/highlight_ar_${Date.now()}.png` });
  console.log('   📸 AR highlighted (🟢 green)');
  
  try {
    await page.click('text=Accounts Receivable', { timeout: 5000 });
    console.log('   ✅ AR clicked');
  } catch (e) {
    await debugSnapshot('ar-click-fail', 'step4');
    throw new Error(`AR click failed: ${e.message}`);
  }
  
  await page.waitForTimeout(hasCache ? 1500 : 2000);
  await debugSnapshot('ar-opened', 'step4');
  console.log('   ✅ AR submenu opened\n');

  // STEP 5: Click All Sales Orders
  console.log('═══ STEP 5: Click All Sales Orders ═══');

  const allSalesVisible = await page.locator('text=All sales orders').isVisible({ timeout: 3000 }).catch(() => false);
  console.log('   All Sales Orders visible:', allSalesVisible);

  if (!allSalesVisible) {
    await debugSnapshot('allsales-not-visible', 'step5');
    throw new Error('All Sales Orders not visible');
  }

  await page.evaluate(() => {
    const allSalesElement = Array.from(document.querySelectorAll('a, button, *')).find(
      el => (el.textContent?.includes('All sales orders') || el.textContent?.includes('All Sales Orders')) 
            && el.offsetParent !== null
    );
    if (allSalesElement) {
      allSalesElement.style.outline = '4px solid red';
      allSalesElement.style.outlineOffset = '2px';
      allSalesElement.style.backgroundColor = 'rgba(255,0,0,0.2)';
      allSalesElement.style.transition = 'all 0.3s ease';
    }
  });
  
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `logs/highlight_allsales_${Date.now()}.png` });
  console.log('   📸 All Sales Orders highlighted (🔴 red)');
  
  try {
    await page.click('text=All sales orders', { timeout: 5000 }).catch(async () => {
      await page.click('text=All Sales Orders', { timeout: 5000 });
    });
    console.log('   ✅ All Sales Orders clicked');
  } catch (e) {
    // Self-healing: try cached selector
    const allSalesSel = cacheManager.get('d365_all_sales_orders');
    if (allSalesSel) {
      console.log('   🔧 Self-healing: cached selector...');
      await clickUsingAISuggestions(page, allSalesSel, 10000, 'All Sales Orders failed');
      console.log('   ✅ All Sales Orders clicked (cached)');
    } else {
      await debugSnapshot('allsales-click-fail', 'step5');
      throw new Error(`All Sales Orders click failed: ${e.message}`);
    }
  }

  await page.waitForLoadState('domcontentloaded', { timeout: 30000 }).catch(() => {});
  await page.waitForTimeout(hasCache ? 3000 : 5000);
  await debugSnapshot('allsales-loaded', 'step5');

  const currentUrl = page.url();
  const pageTitle = await page.title();
  console.log('   📍 Page:', pageTitle);
  console.log('   🔗 URL:', currentUrl);

  if (currentUrl.includes('Sales') || pageTitle.includes('Sales')) {
    console.log('   ✅ All Sales Orders page loaded\n');
    
    const endTime = Date.now();
    const totalSeconds = ((endTime - startTime) / 1000).toFixed(1);
    
    console.log('═══════════════════════════════════════');
    console.log(`🎉 SUCCESS! Completed in ${totalSeconds}s`);
    console.log(`💾 Cache: ${hasCache ? 'ENABLED ⚡' : 'BUILT 🔨'}`);
    console.log('═══════════════════════════════════════');
    console.log('🎨 Highlights: 🔵 Modules | 🟢 AR | 🔴 All Sales');
    console.log('📸 Screenshots in logs/ folder');
    console.log('═══════════════════════════════════════\n');
  } else {
    console.log('   ⚠️ May not be on correct page\n');
  }

  console.log('Keeping browser open for 10 seconds...\n');
  await page.waitForTimeout(10000);

  console.log('💾 Saving fresh auth state...');
  await context.storageState({ path: 'cache/auth-state.json' });
  console.log('✅ Auth state saved for next run!\n');

} catch (error) {
  console.error('\n❌ ERROR:', error.message);
  console.error('Stack:', error.stack);
  await debugSnapshot('final-error', 'error');
  
  console.log('\n⏸️ Browser open for 60 seconds for debugging...\n');
  await page.waitForTimeout(60000);
  
} finally {
  await page.waitForTimeout(2000);
  await browser.close();
}
}

createSalesOrder();