import fs from 'fs';
import path from 'path';

class CacheManager {
  constructor() {
    this.cacheDir = './cache';
    this.locatorCachePath = path.join(this.cacheDir, 'locators.json');
    this.initCache();
  }

  initCache() {
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
    if (!fs.existsSync(this.locatorCachePath)) {
      fs.writeFileSync(this.locatorCachePath, JSON.stringify({}, null, 2));
    }
  }

  get(key) {
    try {
      const cache = JSON.parse(fs.readFileSync(this.locatorCachePath, 'utf8'));
      return cache[key] || null;
    } catch (error) {
      console.error('Cache read error:', error.message);
      return null;
    }
  }

  set(key, value) {
    try {
      const cache = JSON.parse(fs.readFileSync(this.locatorCachePath, 'utf8'));
      cache[key] = value;
      fs.writeFileSync(this.locatorCachePath, JSON.stringify(cache, null, 2));
      console.log(`💾 Cached: ${key}`);
    } catch (error) {
      console.error('Cache write error:', error.message);
    }
  }

  clear() {
    fs.writeFileSync(this.locatorCachePath, JSON.stringify({}, null, 2));
    console.log('🗑️  Cache cleared');
  }
}

export default new CacheManager();