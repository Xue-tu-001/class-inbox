'use strict';
const core=require('./skills/notice-planner/scripts/core');
const now={type:'string',description:'北京时间 YYYY-MM-DD HH:mm'};
const schema=properties=>({type:'object',properties,required:Object.keys(properties),additionalProperties:false});
const tools=[
 {name:'extract_notices',description:'从带时间和发布者的班级消息中提取待办。只读。',inputSchema:schema({text:{type:'string',minLength:1,maxLength:40000},now})},
 {name:'audit_tasks',description:'检查截止时间和优先级。只读。',inputSchema:schema({tasks:{type:'array',items:{type:'object'},maxItems:500},now})}
];
const fault=(id,code,message)=>({jsonrpc:'2.0',id,error:{code,message}});
const ok=(id,result)=>({jsonrpc:'2.0',id,result});
function makeServer(){
 let phase=0;
 return function respond(req){
  if(!req||req.jsonrpc!=='2.0'||typeof req.method!=='string')return fault(null,-32600,'Invalid Request');
  const {method,id,params={}}=req;
  if(id===undefined){if(method==='notifications/initialized'&&phase===1)phase=2;return}
  if(method==='ping')return ok(id,{});
  if(method==='initialize'){
    if(!params?.protocolVersion||!params.clientInfo||!params.capabilities)return fault(id,-32602,'Invalid initialization');
    phase=1;
    return ok(id,{protocolVersion:'2025-06-18',capabilities:{tools:{listChanged:false}},serverInfo:{name:'class-inbox',version:'1.0.0'}});
  }
  if(phase!==2)return fault(id,-32002,'Server not initialized');
  if(method==='tools/list')return ok(id,{tools});
  if(method!=='tools/call')return fault(id,-32601,'Method not found');
  const tool=tools.find(t=>t.name===params?.name);
  if(!tool)return fault(id,-32602,'Unknown tool');
  const a=params.arguments;
  if(!a||typeof a!=='object'||Object.keys(a).length!==2||!tool.inputSchema.required.every(k=>Object.hasOwn(a,k)))return fault(id,-32602,'Invalid arguments');
  try{
    const value=tool.name==='extract_notices'?core.extract(a.text,a.now):core.audit(a.tasks,a.now);
    return ok(id,{content:[{type:'text',text:JSON.stringify(value)}],isError:false});
  }catch(e){return ok(id,{content:[{type:'text',text:e.message}],isError:true})}
 };
}
module.exports=makeServer;
if(require.main===module){
 const respond=makeServer();
 require('node:readline').createInterface({input:process.stdin,crlfDelay:Infinity}).on('line',s=>{
   let result;
   try{result=respond(JSON.parse(s))}catch(e){result=fault(null,-32700,'Parse error')}
   if(result)process.stdout.write(JSON.stringify(result)+'\n');
 });
}