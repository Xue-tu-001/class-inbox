'use strict';
const core=require('./core');
function md(text,now){
 const r=core.extract(text,now),check=core.audit(r.tasks,now);
 const clean=s=>s.replace(/[\\*_<>\x60#\[\]]/g,m=>'\\'+m).replace(/\r|\n/g,' ');
 const lines=['# 学习待办','',now+'（北京时间）',''];
 for(const t of r.tasks)lines.push('- [ ] '+t.priority+' '+clean(t.title)+'（'+clean(t.publisher)+'，发布于 '+t.published+'，截止 '+(t.due||'待确认')+'，来源第 '+t.lines.join('、')+' 行）');
 if(!r.tasks.length)lines.push('未提取出待办。');
 lines.push('','## 需要核对','');
 for(const i of check.issues)lines.push('- '+clean(i.reason));
 for(const i of r.review)lines.push('- 第 '+i.line+' 行，'+i.reason);
 if(!check.issues.length&&!r.review.length)lines.push('本次未发现缺项。');
 return lines.join('\n')+'\n';
}
module.exports=md;
if(require.main===module){
 try{
   const fs=require('node:fs'),[src,now,out]=process.argv.slice(2);
   if(!src||!now)throw Error('用法：node plan.js 输入文件 "YYYY-MM-DD HH:mm" [新建.md]');
   const s=md(fs.readFileSync(src,'utf8'),now);
   if(out){if(!/\.md$/i.test(out))throw Error('输出必须为 .md 文件');fs.writeFileSync(out,s,{flag:'wx'})}
   else process.stdout.write(s);
 }catch(e){console.error(e.message);process.exitCode=1}
}