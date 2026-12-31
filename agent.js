'use strict';
const Client=require('./client');
async function run(text,now,client=new Client()){
 const events=[];
 try{
  const available=await client.start();
  events.push({step:'感知',now,lines:text.split(/\r?\n/).filter(x=>x.trim()).length,available});
  const queue=['extract_notices','audit_tasks'],drafts=new Set();
  let result,issues=[];
  for(let round=1;queue.length&&round<=5;round++){
   const operation=queue.shift();
   events.push({round,step:'规划',operation,remaining:[...queue]});
   if(operation==='extract_notices'){
     result=await client.call(operation,{text,now});
     events.push({round,step:'执行',actions:result.log});
     events.push({round,step:'反思',tasks:result.tasks.length,unresolved:result.review.length});
     if(result.review.length)queue.push('review_source');
   }else if(operation==='audit_tasks'){
     const report=await client.call(operation,{tasks:result.tasks,now});
     issues=report.issues;events.push({round,step:'执行',report});
     if(issues.some(x=>!result.tasks[x.index].due))queue.push('ask_due');
     events.push({round,step:'反思',decision:issues.length?'保留原值并提示核对':'通过校验'});
   }else{
     const notices=operation==='ask_due'?issues.filter(i=>!result.tasks[i.index].due).map(i=>i.reason):
       result.review.map(r=>'复查第'+r.line+'行，'+r.reason);
     for(const msg of notices)drafts.add(msg);
     events.push({round,step:'执行',drafts:notices});
     events.push({round,step:'反思',decision:'仅生成草稿，未向外部发送'});
   }
  }
  if(queue.length)throw Error('超过规划轮次上限');
  events.push({step:'结束',tasks:result.tasks.length,pending:issues.length+result.review.length});
  return {now,tasks:result.tasks,review:result.review,issues,drafts:[...drafts],events,protocol:client.history};
 }finally{client.close()}
}
module.exports=run;
if(require.main===module){
 const [file=require('node:path').join(__dirname,'examples/demo.txt'),now='2026-12-31 10:00']=process.argv.slice(2);
 run(require('node:fs').readFileSync(file,'utf8'),now).then(r=>console.log(JSON.stringify(r,null,2))).catch(e=>{console.error(e.message);process.exitCode=1});
}