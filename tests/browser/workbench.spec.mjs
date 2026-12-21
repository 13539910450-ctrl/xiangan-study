import {test,expect} from '@playwright/test';
import fs from 'node:fs/promises';
import {spawn} from 'node:child_process';
const FIXED=new Date('2026-12-21T12:00:00+08:00');
test.beforeEach(async({page})=>{await page.clock.install({time:FIXED});await page.goto('/');await expect(page.getByRole('heading',{name:'慢慢向前。'})).toBeVisible();});
async function settings(page){await page.getByRole('button',{name:'设置与备份'}).click();}
async function close(page){await page.getByRole('button',{name:'关闭',exact:true}).click();}
test('mobile shell has no horizontal overflow, tasks and rest days are real',async({page})=>{
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
 await expect(page.locator('.task-card')).toHaveCount(3);
 await expect(page.locator('.task-card').first()).toContainText('公基《经济》P7');
 await page.getByRole('button',{name:'12月23日周三'}).click();
 await expect(page.getByRole('heading',{name:'今天留给生活。'})).toBeVisible();
 await page.getByRole('button',{name:'计划',exact:true}).click();
 await expect(page.getByRole('heading',{name:'有安排，也有留白。'})).toBeVisible();
 await page.getByRole('button',{name:'下一周'}).click();
 await expect(page.locator('.week-picker')).toContainText('第 4 周');
 await page.screenshot({path:'test-results/mobile-plan.png',fullPage:true});
});
test('task completion survives reload; timer survives pause and saves once',async({page})=>{
 await page.getByRole('button',{name:'标记完成：学习与首做',exact:true}).click();
 await expect(page.getByRole('button',{name:'撤销完成：学习与首做'})).toBeVisible();
 await page.reload();await expect(page.getByRole('button',{name:'撤销完成：学习与首做'})).toBeVisible();
 await page.locator('.task-card').nth(1).getByRole('button',{name:'开始专注'}).click();
 await page.getByRole('button',{name:'开始计时',exact:true}).click();
 await page.clock.fastForward('02:00');
 await expect(page.locator('.timer-clock')).toHaveText('02:00');
 await page.reload();await page.getByRole('button',{name:/正在专注/}).click();
 await expect(page.locator('.timer-clock')).toHaveText('02:00');
 await page.getByRole('button',{name:'暂停计时',exact:true}).click();
 await page.clock.fastForward('01:00');await expect(page.locator('.timer-clock')).toHaveText('02:00');
 await page.getByRole('button',{name:'结束并保存'}).click();
 await page.getByLabel('实际专注分钟').fill('25');
 await page.getByLabel('同时标记这项任务已完成').check();
 await page.getByRole('button',{name:'保存到复盘'}).click();
 await expect(page.locator('#running-bar')).toBeHidden();
 await page.getByRole('button',{name:'复盘',exact:true}).click();
 await expect(page.locator('.module-stats')).toContainText('25 分钟');
});
test('practice validation and weighted statistics keep first and repeat separate',async({page})=>{
 await page.locator('.task-card').first().getByRole('button',{name:'记练习结果'}).click();
 await page.getByLabel('练习名称 / 题号').fill('公基判断首做');
 await page.getByLabel('总题数').fill('10');await page.getByLabel('正确题数').fill('9');await page.getByLabel('其中留白').fill('2');
 await page.getByRole('button',{name:'保存练习结果'}).click();
 await expect(page.getByRole('status')).toContainText('正确题数加留白不能超过总题数');
 await page.getByLabel('其中留白').fill('1');await page.getByRole('button',{name:'保存练习结果'}).click();
 await page.getByRole('button',{name:'复盘',exact:true}).click();
 await expect(page.locator('.stat-grid')).toContainText('90%');
 await expect(page.locator('.result-row')).toContainText('公基判断首做');
 await page.reload();await page.getByRole('button',{name:'复盘',exact:true}).click();
 await expect(page.locator('.stat-grid')).toContainText('90%');
});
test('private setup imports real screenshot progress without embedding it publicly',async({page})=>{
 await page.locator('#import-file').setInputFiles('../outputs/向岸-私人资料入口.json');
 await expect(page.getByRole('status')).toContainText('已导入');
 await page.getByRole('button',{name:'资料',exact:true}).click();
 await page.getByRole('searchbox',{name:'搜索资料'}).fill('试题实战–数资1');
 await page.clock.fastForward(300);
 await expect(page.locator('.resource-card')).toHaveCount(2);
 await expect(page.locator('.course-progress')).toContainText('51%');
 await page.locator('.course-progress').click();await page.getByLabel('已观看百分比').fill('65');await page.getByRole('button',{name:'保存进度'}).click();
 await expect(page.locator('.course-progress')).toContainText('65%');
 const json=await (await page.request.get('/plan.json')).text();expect(json).not.toContain('pwd=');expect(json).not.toContain('截图进度51%');
});
test('mistake image, hidden answer, spaced review and backup roundtrip',async({page})=>{
 await page.getByRole('button',{name:'错题',exact:true}).click();await page.getByRole('button',{name:'记错题'}).click();
 await page.getByLabel('题目 / 知识点').fill('工程效率分配');await page.getByLabel('题目出处').fill('2026卷59题');
 await page.getByLabel('当时为什么错 / 慢').fill('没有设总工作量');await page.getByLabel('正确思路 / 核对依据').fill('第一步：设总工作量为两队效率的公倍数');
 await page.getByLabel('下次复习').fill('2026-12-21');
 await page.locator('#mistake-photo').setInputFiles('icons/icon-192.png');await expect(page.locator('#photo-preview img')).toBeVisible();
 await page.getByRole('button',{name:'保存错题',exact:true}).click();
 await page.getByRole('button',{name:'开始错题复习'}).click();
 await expect(page.getByText('第一步：设总工作量为两队效率的公倍数')).toBeHidden();
 await page.getByText('查看之前的错因和正确思路').click();
 await expect(page.getByText('第一步：设总工作量为两队效率的公倍数')).toBeVisible();
 await page.getByRole('button',{name:'独立做对了'}).click();await expect(page.locator('.review-banner')).toContainText('0 道错题');
 await settings(page);const download=page.waitForEvent('download');await page.getByRole('button',{name:'导出备份',exact:true}).click();const file=await download;
 const path=await file.path();const payload=JSON.parse(await fs.readFile(path,'utf8'));expect(payload.data.mistakes).toHaveLength(1);expect(payload.data.mistakes[0].due).toBe('2026-12-24');
 await close(page);await page.locator('#import-file').setInputFiles(path);await page.getByRole('button',{name:'替换并恢复'}).click();
 await page.getByRole('button',{name:'全部',exact:true}).click();await expect(page.locator('.mistake-card')).toContainText('工程效率分配');
});
test('installed shell reloads offline and edits persist',async({page,context})=>{
 const server=spawn(process.execPath,['server.mjs'],{env:{...process.env,PORT:'4184'},stdio:'pipe'});
 try{
  await new Promise((resolve,reject)=>{server.stdout.once('data',resolve);server.once('error',reject);});
  await page.goto('http://127.0.0.1:4184/');await expect(page.getByRole('heading',{name:'慢慢向前。'})).toBeVisible();
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await page.reload();await expect.poll(()=>page.evaluate(()=>!!navigator.serviceWorker.controller)).toBe(true);
  const stopped=new Promise(resolve=>server.once('exit',resolve));server.kill();await stopped;
  await context.setOffline(true);await page.reload();
  await expect(page.getByRole('heading',{name:'慢慢向前。'})).toBeVisible();
  expect(await page.evaluate(async()=>{try{await fetch('/not-cached-for-offline-check');return false;}catch{return true;}})).toBe(true);
  await page.getByRole('button',{name:'今日打卡',exact:true}).click();await expect(page.getByRole('button',{name:'已打卡',exact:true})).toBeVisible();await page.reload();
  await expect(page.getByRole('button',{name:'已打卡',exact:true})).toBeVisible();
 }finally{server.kill();await context.setOffline(false);}
});
test('custom task and manual session work without external service',async({page})=>{
 await page.getByRole('button',{name:'添加学习任务'}).click();await page.getByLabel('任务名称').fill('工程题补练');await page.getByLabel('具体做什么').fill('2026卷59题，先列式再核解析');await page.getByRole('button',{name:'加入学习计划'}).click();
 await expect(page.locator('.task-card')).toHaveCount(4);
 await page.getByRole('button',{name:'复盘',exact:true}).click();await page.getByRole('button',{name:'补记时长'}).click();
 await page.getByLabel('学习内容').fill('工程专题');await page.getByLabel('分钟',{exact:true}).fill('40');await page.getByRole('button',{name:'保存时长'}).click();
 await expect(page.locator('.module-stats')).toContainText('40 分钟');
});
