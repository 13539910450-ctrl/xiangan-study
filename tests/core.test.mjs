import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {dayKey,validDay,addDays,dayDiff,freshState,safeUrl,timerMs,tasksForDate,reviewMistake,summarize,validateState} from '../core.mjs';
const plan=JSON.parse(fs.readFileSync(new URL('../plan.json',import.meta.url),'utf8'));
test('dated plan preserves workload, closure and rest days',()=>{
 assert.equal(plan.days.length,93);assert.equal(plan.days.filter(d=>!d.rest).length,66);
 assert.equal(plan.days.flatMap(d=>d.tasks).length,198);
 assert.equal(new Set(plan.days.flatMap(d=>d.tasks.map(t=>t.id))).size,198);
 assert.equal(plan.days.at(-1).date,'2027-03-09');
 for(const day of plan.days){assert.equal(day.tasks.reduce((s,t)=>s+t.minutes,0),day.minutes);if([2,6].includes(day.weekday))assert.equal(day.rest,true);}
 assert.equal(plan.examDate,null);assert.equal(JSON.stringify(plan).includes('pwd='),false);
});
test('calendar arithmetic survives month/year transitions',()=>{assert.equal(addDays('2026-12-31',1),'2027-01-01');assert.equal(addDays('2027-02-28',1),'2027-03-01');assert.equal(dayDiff('2026-12-07','2027-03-09'),92);assert.equal(validDay('2027-02-30'),false);assert.equal(validDay('2028-02-29'),true);});
test('rescheduling removes from original date without losing completion',()=>{const state=freshState(),task=plan.days[0].tasks[0];state.moved[task.id]='2026-12-09';state.completed[task.id]=new Date().toISOString();assert.equal(tasksForDate(plan,state,'2026-12-07').some(t=>t.id===task.id),false);assert.equal(tasksForDate(plan,state,'2026-12-09').find(t=>t.id===task.id).id,task.id);assert.ok(state.completed[task.id]);});
test('timer uses elapsed timestamps and pauses without double counting',()=>{assert.equal(timerMs({elapsedMs:3000,running:true,startAt:1000},6000),8000);assert.equal(timerMs({elapsedMs:3000,running:false,startAt:1000},6000),3000);assert.equal(timerMs({elapsedMs:3000,running:true,startAt:7000},6000),3000);});
test('review intervals expand after success and reset after failure',()=>{const m={step:0,reviews:0};const first=reviewMistake(m,true,'2026-12-07');assert.equal(first.due,'2026-12-10');assert.equal(first.reviews,1);const second=reviewMistake(first,true,'2026-12-10');assert.equal(second.due,'2026-12-17');const fail=reviewMistake(second,false,'2026-12-17');assert.equal(fail.step,0);assert.equal(fail.due,'2026-12-18');});
test('statistics aggregate weighted question counts and real time',()=>{const s=freshState();s.sessions=[{date:'2026-12-07',module:'数量关系',minutes:30},{date:'2026-12-08',module:'数量关系',minutes:20}];s.results=[{date:'2026-12-07',module:'数量关系',total:10,correct:5},{date:'2026-12-07',module:'数量关系',total:5,correct:5}];const a=summarize(s,['2026-12-07']);assert.equal(a.minutes,30);assert.equal(a.total,15);assert.equal(a.correct,10);assert.equal(a.byModule['数量关系'].correct,10);});
test('backup roundtrip preserves all records and stops device-specific timers',()=>{const s=freshState();s.timer={running:true};s.completed['a']=new Date().toISOString();s.settings.links.g='https://pan.baidu.com/example';s.progress.a=51;const result=validateState(JSON.parse(JSON.stringify({type:'xiang-an-backup',data:s})));assert.equal(result.timer,null);assert.equal(result.progress.a,51);assert.equal(result.completed.a,s.completed.a);});
test('backup rejects invalid arrays, script URLs, invalid counts and image injection',()=>{const s=freshState();assert.throws(()=>validateState({...s,sessions:null}));assert.throws(()=>validateState({...s,settings:{...s.settings,links:{g:'javascript:alert(1)'}}}));assert.throws(()=>validateState({...s,results:[{id:'a',date:'2026-12-07',module:'数量关系',title:'x',total:3,correct:4,blank:0}]}));assert.equal(safeUrl('javascript:alert(1)'),'');assert.equal(safeUrl('data:text/html,test'),'');assert.equal(safeUrl('https://example.com/'),'https://example.com/');});
