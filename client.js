'use strict';
module.exports=class Client{
 constructor(transport){
   this.index=0;this.history=[];this.pending=new Map();
   if(transport){this.local=transport;return}
   this.child=require('node:child_process').spawn(process.execPath,[require('node:path').join(__dirname,'server.js')],{stdio:['pipe','pipe','inherit'],windowsHide:true});
   require('node:readline').createInterface({input:this.child.stdout}).on('line',line=>{
     const r=JSON.parse(line);this.pending.get(r.id)?.(r);
   });
 }
 async send(method,params={},notify=false){
   const id=++this.index,req={jsonrpc:'2.0',method,params};
   if(!notify)req.id=id;
   this.history.push({send:req});
   let r;
   if(this.local)r=this.local(JSON.parse(JSON.stringify(req)));
   else{
     this.child.stdin.write(JSON.stringify(req)+'\n');
     if(!notify)r=await new Promise((resolve,reject)=>{
       const clock=setTimeout(()=>{this.pending.delete(id);reject(Error('MCP timeout'))},5000);
       this.pending.set(id,reply=>{clearTimeout(clock);this.pending.delete(id);resolve(reply)});
     });
   }
   if(r)this.history.push({receive:r});
   return r;
 }
 async start(){
   const ans=await this.send('initialize',{protocolVersion:'2025-06-18',capabilities:{},clientInfo:{name:'class-inbox-client',version:'1.0.0'}});
   if(ans.result?.protocolVersion!=='2025-06-18')throw Error('协议协商失败');
   await this.send('notifications/initialized',{},true);
   return (await this.send('tools/list')).result.tools.map(t=>t.name);
 }
 async call(name,args){
   const r=await this.send('tools/call',{name,arguments:args});
   if(r.error)throw Error(r.error.message);
   if(r.result.isError)throw Error(r.result.content[0].text);
   return JSON.parse(r.result.content[0].text);
 }
 close(){this.child?.stdin.end()}
};