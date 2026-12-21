import {defineConfig,devices} from '@playwright/test';
import fs from 'node:fs';
import path from 'node:path';
const cache=process.env.LOCALAPPDATA&&path.join(process.env.LOCALAPPDATA,'ms-playwright');
const installed=cache&&fs.existsSync(cache)&&fs.readdirSync(cache).filter(n=>/^chromium-\d+$/.test(n)).sort().reverse().map(n=>path.join(cache,n,'chrome-win64','chrome.exe')).find(f=>fs.existsSync(f));
export default defineConfig({testDir:'./tests/browser',timeout:30000,workers:1,use:{baseURL:process.env.XIANGAN_TEST_URL||'http://127.0.0.1:4173',...devices['iPhone 13'],browserName:'chromium',launchOptions:{...(process.env.XIANGAN_BROWSER||installed?{executablePath:process.env.XIANGAN_BROWSER||installed}:{})},trace:'retain-on-failure'},reporter:'list'});
