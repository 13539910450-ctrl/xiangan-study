export const MODULES=['公基常识','数量关系','资料分析','言语理解','判断推理','言语与判断','综合练习','整卷模考'];
export const INTERVALS=[1,3,7,14,30];
export function dayKey(value=new Date()) {const d=new Date(value);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
export function validDay(s){if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s))return false;const d=new Date(`${s}T12:00:00`);return !isNaN(d)&&dayKey(d)===s;}
export function addDays(s,n){const d=new Date(`${s}T12:00:00`);d.setDate(d.getDate()+n);return dayKey(d);}
export function dayDiff(a,b){const utc=s=>Date.UTC(...s.split('-').map((v,i)=>Number(v)-(i===1?1:0)));return Math.round((utc(b)-utc(a))/86400000);}
export function uid(){return globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;}
export function freshState(){return {version:1,settings:{name:'',examDate:'',links:{g:'',c:'',f:'https://fenbi.com/'},backupAt:null},completed:{},moved:{},customTasks:[],sessions:[],results:[],mistakes:[],progress:{},checkins:[],timer:null};}
export function safeUrl(s){if(typeof s!=='string'||s.length>3000)return '';try{const u=new URL(s);return ['https:','http:'].includes(u.protocol)?u.href:'';}catch{return '';}}
export function timerMs(t,now=Date.now()){if(!t)return 0;return Math.max(0,(t.elapsedMs||0)+(t.running?Math.max(0,now-t.startAt):0));}
export function clockText(ms){const sec=Math.floor(Math.max(0,ms)/1000);return `${String(Math.floor(sec/60)).padStart(2,'0')}:${String(sec%60).padStart(2,'0')}`;}
export function tasksForDate(plan,state,date){const all=plan.days.flatMap(d=>d.tasks.map(t=>({...t,date:d.date,dayTitle:d.title}))).concat(state.customTasks);return all.filter(t=>(state.moved[t.id]||t.date)===date);}
export function allTasks(plan,state){return plan.days.flatMap(d=>d.tasks.map(t=>({...t,date:d.date,dayTitle:d.title}))).concat(state.customTasks);}
export function reviewMistake(m,success,today=dayKey()){const step=success?Math.min((m.step||0)+1,INTERVALS.length-1):0;return {...m,step,reviews:(m.reviews||0)+1,lastReviewed:today,due:addDays(today,INTERVALS[step]),lastCorrect:success};}
export function summarize(state,days=null){const allowed=days&&new Set(days);const sessions=state.sessions.filter(s=>!allowed||allowed.has(s.date));const results=state.results.filter(s=>!allowed||allowed.has(s.date));const byModule={};for(const m of MODULES)byModule[m]={minutes:0,total:0,correct:0};for(const s of sessions){byModule[s.module]??={minutes:0,total:0,correct:0};byModule[s.module].minutes+=s.minutes;}for(const r of results){byModule[r.module]??={minutes:0,total:0,correct:0};byModule[r.module].total+=r.total;byModule[r.module].correct+=r.correct;}return {minutes:sessions.reduce((a,b)=>a+b.minutes,0),total:results.reduce((a,b)=>a+b.total,0),correct:results.reduce((a,b)=>a+b.correct,0),sessions,results,byModule};}
function finite(v,min=0,max=1e9){return typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;}
function text(v,max=10000){return typeof v==='string'&&v.length<=max;}
function map(v){return v&&typeof v==='object'&&!Array.isArray(v)&&Object.getPrototypeOf(v)===Object.prototype;}
export function validateState(input){
 const s=input?.type==='xiang-an-backup'?input.data:input;
 if(!map(s)||s.version!==1)throw Error('这不是向岸 v1 的备份文件');
 if(!map(s.settings)||!text(s.settings.name,80)||!(s.settings.examDate===''||validDay(s.settings.examDate))||!map(s.settings.links))throw Error('设置格式不正确');
 for(const [k,v] of Object.entries(s.settings.links))if(!['g','c','f'].includes(k)||!text(v,3000)||(v&&!safeUrl(v)))throw Error('资料网址不正确');
 for(const k of ['completed','moved','progress'])if(!map(s[k])||Object.keys(s[k]).length>50000)throw Error('记录格式不正确');
 for(const [k,v] of Object.entries(s.completed))if(!text(k,200)||!text(v,50)||isNaN(Date.parse(v)))throw Error('完成记录不正确');
 for(const [k,v] of Object.entries(s.moved))if(!text(k,200)||!validDay(v))throw Error('调课日期不正确');
 for(const v of Object.values(s.progress))if(!finite(v,0,100))throw Error('课程进度超出范围');
 for(const k of ['customTasks','sessions','results','mistakes','checkins'])if(!Array.isArray(s[k])||s[k].length>50000)throw Error('数据过多或格式不正确');
 if(!s.checkins.every(validDay))throw Error('打卡日期不正确');
 for(const t of s.customTasks)if(!map(t)||!text(t.id,200)||!validDay(t.date)||!text(t.title,200)||!text(t.detail)||!finite(t.minutes,1,600)||!MODULES.includes(t.module))throw Error('自定义任务格式不正确');
 for(const r of s.sessions)if(!map(r)||!text(r.id,200)||!validDay(r.date)||!finite(r.minutes,0,1440)||!MODULES.includes(r.module)||!text(r.title,300))throw Error('计时记录格式不正确');
 for(const r of s.results)if(!map(r)||!text(r.id,200)||!validDay(r.date)||!MODULES.includes(r.module)||!finite(r.total,1,1000)||!Number.isInteger(r.total)||!Number.isInteger(r.correct)||!finite(r.correct,0,r.total)||!finite(r.blank,0,r.total-r.correct)||!text(r.title,300)||!text(r.note??''))throw Error('练习成绩格式不正确');
 for(const r of s.results)if(r.elapsed!=null&&!finite(r.elapsed,.1,300))throw Error('答题用时超出范围');
 for(const m of s.mistakes)if(!map(m)||!text(m.id,200)||!MODULES.includes(m.module)||!text(m.title,200)||!text(m.source,500)||!text(m.note)||!text(m.answer)||!validDay(m.due)||!validDay(m.created)||!finite(m.step,0,4)||!finite(m.reviews,0,100000)||!(m.image===''||(text(m.image,4000000)&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(m.image))))throw Error('错题格式不正确');
 const result=structuredClone(s);
 // Timers are device-specific. A restored backup starts without a running timer.
 result.timer=null;
 result.settings.backupAt=text(s.settings.backupAt,50)?s.settings.backupAt:null;
 return result;
}
