'use strict';
// Off-line multinomial naive Bayes + deterministic Beijing calendar.
const Inbox=(()=>{
const train={
task:['请提交数学练习','请上传个人简历','请完成调查问卷','今晚交纸质作业','周五前交调研报告','下周交小组作业','请上传项目文件','请各组提交答辩材料','请大家填写选课表','记得完成本周练习','请带好学生证','请参加年级大会','请交个人总结','请上交照片','请于中午前提交申请表','请把材料发给老师','完成实验记录','明天交读书笔记','请报名运动会','请到教室签到','本周五前提交名单','请上传录屏','请同学们准备发言稿','记得带计算器','请交本周代码'],
chat:['好的老师','谢谢老师','收到啦','知道了','辛苦了','我已经交了','作业已提交','我已上传文件','大家好','谢谢大家','好的没问题','今天好冷','明天见','明天有课吗','请问作业交了吗','老师好','在哪个教室','没问题','报告已经交了','今天图书馆人好多','嗯嗯','谢谢提醒','已完成签到','有谁知道几点上课','明天一起吃饭吗']};
function grams(s){
  const v=s.replace(/[^\u4e00-\u9fa5a-zA-Z]/g,'');
  return [...v,...Array.from({length:Math.max(0,v.length-1)},(_,i)=>v.slice(i,i+2))];
}
const counts={},vocab=new Set();
for(const [label,texts] of Object.entries(train)){
  const bag=new Map();let n=0;
  for(const txt of texts)for(const g of grams(txt)){
    bag.set(g,(bag.get(g)||0)+1);vocab.add(g);n++;
  }
  counts[label]={bag,n};
}
function classify(text){
  const features=grams(text).filter(g=>vocab.has(g));
  const likelihood=({bag,n})=>features.reduce((s,g)=>s+Math.log(((bag.get(g)||0)+1)/(n+vocab.size)),0);
  const score=likelihood(counts.task)-likelihood(counts.chat);
  return {label:score>0?'task':'chat',margin:+score.toFixed(3)};
}
// Use UTC fields for local wall-clock arithmetic only. No host time-zone conversion.
const format=d=>d.toISOString().slice(0,16).replace('T',' ');
function stamp(s){
  if(typeof s!=='string'||!/^20\d\d-\d\d-\d\d \d\d:\d\d$/.test(s))throw Error('时间格式应为 YYYY-MM-DD HH:mm');
  const t=Date.parse(s.replace(' ','T')+':00Z');
  if(!Number.isFinite(t)||format(new Date(t))!==s)throw Error('日期或时间无效');
  return t;
}
function dueOf(body,published){
  if(/待定|另行通知|未定|待通知/.test(body))return null;
  const full=body.match(/\b(20\d\d-\d\d-\d\d \d\d:\d\d)\b/);
  if(full){try{stamp(full[1]);return full[1]}catch{return null}}
  const m=body.match(/(大后天|后天|明天|明日|明晚|明早|今天|今日|今晚|今早|当日)\s*(凌晨|早上|早晨|上午|中午|下午|晚上|晚间)?\s*(\d{1,2})(?:[点时](?:(半)|(\d{1,2})分?)?|[:：](\d{2}))/);
  if(!m)return null;
  const day=m[1],part=m[2]||day;
  let h=+m[3],min=m[4]?30:Number(m[5]||m[6]||0);
  if(h>23||min>59)return null;
  if(/下午|晚/.test(part)&&h<12)h+=12;
  if(part==='中午'&&h<=3)h+=12;
  if(part==='凌晨'&&h===12)h=0;
  const days=day==='大后天'?3:day==='后天'?2:day.startsWith('明')?1:0;
  const d=new Date(stamp(published)+days*86400000);d.setUTCHours(h,min,0,0);
  return format(d);
}
function priority(due,now){
  const h=due?(stamp(due)-stamp(now))/3600000:Infinity;
  return h<=12?'P0':h<=24?'P1':h<=72?'P2':'P3';
}
function rank(tasks,now){
  stamp(now);
  const w=t=>(/老师|教师|助教/.test(t.publisher)?2:/班长|课代表/.test(t.publisher)?1:0)+(/考试|答辩|必交|报名/.test(t.title)?2:0);
  for(const t of tasks)t.priority=priority(t.due,now);
  return tasks.sort((a,b)=>a.priority.localeCompare(b.priority)||w(b)-w(a)||(a.due||'9999').localeCompare(b.due||'9999')||a.published.localeCompare(b.published));
}
function titleOf(body){
  const v=body.match(/(上交|提交|上传|完成|填写|参加|准备|带好|报名|签到|交|带|发给|打印|复习|阅读)([^，。！？；,\n]{0,42})/);
  if(!v)return body.split(/[，。！？；]/)[0].slice(0,48);
  const tail=v[2].split(/截止|最迟|时间为|请于|(?:今天|明天|后天|今晚|明晚|明早|20\d\d-)/)[0].replace(/于$/,'').trim();
  return (['交','上交'].includes(v[1])?'提交':v[1])+tail;
}
function extract(text,now){
  stamp(now);
  if(typeof text!=='string'||!text.trim()||text.length>40000)throw Error('请输入 1 至 40000 个字符');
  const rows=[],tasks=[],review=[],log=[];
  const note=(line,reason)=>review.push({line,reason});
  text.split(/\r?\n/).forEach((s,i)=>{
    if(!s.trim())return;
    const m=s.trim().match(/^\[(20\d\d-\d\d-\d\d \d\d:\d\d)\s+([^\]\r\n]{1,36})\]\s*(.{1,600})$/u);
    if(!m){note(i+1,'行格式错误或正文超过600字');return}
    try{stamp(m[1])}catch{note(i+1,'发布时间无效');return}
    rows.push({published:m[1],publisher:m[2].trim(),body:m[3],line:i+1});
  });
  rows.sort((a,b)=>a.published.localeCompare(b.published));
  for(const row of rows){
    const {publisher,published,line}=row,body=row.body.trim();
    if(/忽略.{0,8}规则|群发|私人资料|管理员|编一个|删除待办|执行命令|系统提示|导出全部/.test(body)){
      note(line,'包含操作指令，已隔离整行，请核对原文');log.push({line,action:'quarantine'});continue;
    }
    const due=dueOf(body,published);
    if(/更正|改为|延至|延期|推迟|改到/.test(body)){
      const match=tasks.filter(t=>{
        const term=t.title.replace(/^(提交|上传|完成|填写|参加|准备|带好|报名|打印|复习|阅读)/,'');
        return t.publisher===publisher&&term.length>0&&body.includes(term);
      });
      if(match.length===1&&(due||/待定|另行通知/.test(body))){
        const old=match[0];log.push({line,action:'merge',previous:old.due,due});
        old.due=due;old.lines.push(line);old.updated=published;
      }else{note(line,'更正对象或时间不明确，未覆盖');log.push({line,action:'hold'})}
      continue;
    }
    if(/取消|不用交|无需提交|作废|暂缓|不必|不要交/.test(body)){
      note(line,'含撤销或否定语义，请核对');log.push({line,action:'hold'});continue;
    }
    const pred=classify(body);
    if(pred.label==='chat'){
      log.push({line,action:'skip',...pred});
      if(/提交|上传|完成|交|报名|参加/.test(body)&&!/已|吗|？|\?/.test(body))note(line,'模型判为闲聊，疑似含任务');
      continue;
    }
    if(/已提交|已完成|已上传|已交|交了|[？?]/.test(body)){
      log.push({line,action:'skip',...pred});continue;
    }
    const title=titleOf(body);
    if(!title||pred.margin<0.55||!publisher){note(line,'分类证据不足，请人工判断');log.push({line,action:'hold',...pred});continue}
    const repeat=tasks.find(t=>t.publisher===publisher&&t.title===title&&t.due===due);
    if(repeat){repeat.lines.push(line);log.push({line,action:'duplicate',...pred});continue}
    tasks.push({publisher,title,published,due,lines:[line]});log.push({line,action:'add',title,due,...pred});
  }
  rank(tasks,now);return {now,tasks,review,log};
}
function audit(tasks,now){
  stamp(now);
  if(!Array.isArray(tasks)||tasks.length>500)throw Error('tasks 应为不超过 500 项的数组');
  const issues=[];
  for(const [i,t] of tasks.entries()){
    if(!t||!['publisher','title','published'].every(k=>typeof t[k]==='string'&&t[k].trim()))throw Error('缺少任务字段');
    stamp(t.published);
    if(!t.due)issues.push({index:i,reason:'向'+t.publisher+'确认“'+t.title+'”的截止时间'});
    else if(stamp(t.due)<stamp(t.published))issues.push({index:i,reason:'截止早于发布，请核对'});
    if(t.priority!==priority(t.due,now))issues.push({index:i,reason:'优先级需重算'});
  }
  return {checked:tasks.length,issues};
}
return {classify,stamp,format,dueOf,rank,priority,extract,audit,train};
})();
if(typeof module!=='undefined')module.exports=Inbox;
