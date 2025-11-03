import fs from 'fs';
import path from 'path';

const AUTH_FILE = path.join(process.cwd(), 'cache', 'auth-state.json');

// Load authentication state
export async function loadAuthState(context) {
  if (fs.existsSync(AUTH_FILE)) {
    const state = JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8'));
    await context.addCookies(state.cookies);
    console.log('✅ Auth state loaded! Skipping MFA...\n');
    return true;
  }
  console.log('⚠️  No auth state found. You may need to login.\n');
  return false;
}

// Save authentication state
export async function saveAuthState(context) {
  const state = await context.storageState();
  fs.writeFileSync(AUTH_FILE, JSON.stringify(state, null, 2));
  console.log('✅ Auth state saved! You won\'t need MFA for 7 days.');
}

// Check if auth exists
export function hasAuthState() {
  return fs.existsSync(AUTH_FILE);
}