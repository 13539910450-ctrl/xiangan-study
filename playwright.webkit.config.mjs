import config from './playwright.config.mjs';
export default {...config,use:{...config.use,browserName:'webkit',launchOptions:{}},testMatch:'**/workbench.spec.mjs'};
