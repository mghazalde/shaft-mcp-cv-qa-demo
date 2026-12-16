import base from './playwright.config';
import {defineConfig} from '@playwright/test';
export default defineConfig({...base,workers:2, timeout:14000, use:{...base.use,baseURL:'http://127.0.0.1:4180',launchOptions:{executablePath: process.env.CHROME_PATH || '/usr/bin/google-chrome'},trace:'off',screenshot:'off'},webServer:{command:'python3 -m http.server 4180 --bind 127.0.0.1 --directory ../site',url:'http://127.0.0.1:4180',reuseExistingServer:false}});
