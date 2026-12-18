import {defineConfig} from '@playwright/test';
export default defineConfig({
 testDir:'.',testMatch:'tipdaily-phase5.browser.spec.mjs',timeout:240000,workers:1,
 use:{browserName:'chromium',headless:true,serviceWorkers:'block',launchOptions:{args:['--enable-unsafe-swiftshader']}},
 reporter:'list',
 webServer:{command:'python3 -m http.server 4173 --bind 127.0.0.1',cwd:new URL('../',import.meta.url).pathname,url:'http://127.0.0.1:4173/',timeout:30000,reuseExistingServer:false,stdout:'ignore',stderr:'ignore'}
});
