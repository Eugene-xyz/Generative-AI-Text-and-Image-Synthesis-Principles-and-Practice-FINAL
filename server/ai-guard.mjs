import {isIP} from 'node:net';

function count(value,fallback,min=0,max=100000){
 const number=Number(value??fallback);
 if(!Number.isInteger(number)||number<min||number>max)throw new Error('Invalid AI limit configuration.');
 return number;
}
export function clientAddress(req,trustedHops=0){
 const direct=req.socket.remoteAddress||'local';
 if(!trustedHops)return direct;
 const chain=String(req.headers['x-forwarded-for']||'').split(',').map(ip=>ip.trim());
 const candidate=chain[chain.length-trustedHops];
 return candidate&&isIP(candidate)?candidate:direct;
}
export function createAiGuard(options={}){
 const env=options.env??process.env,now=options.now??Date.now;
 const enabled=String(options.aiEnabled??env.AI_ENABLED??'true').toLowerCase()!=='false';
 const perClient=count(options.rateLimit??env.CHAT_RATE_LIMIT,20,1);
 const perMinute=count(options.globalLimit??env.AI_GLOBAL_RATE_LIMIT,0);
 const perDay=count(options.dailyLimit??env.AI_DAILY_REQUEST_LIMIT,0);
 const concurrent=count(options.maxConcurrent??env.AI_MAX_CONCURRENT,3,1,100);
 const trustedHops=count(options.trustedHops??env.TRUST_PROXY_HOPS,0,0,5);
 const clients=new Map();let active=0,minute={start:now(),count:0},day={id:'',count:0};
 const rejection=(code,error,retryAfter=60,status=429)=>({code,error,retryAfter,status});
 return {
  enabled,
  checkClient(req){
   const time=now(),ip=clientAddress(req,trustedHops);let bucket=clients.get(ip);
   if(!bucket||time-bucket.start>=60000){bucket={start:time,count:0};clients.set(ip,bucket);}
   if(clients.size>5000)for(const [key,value]of clients)if(time-value.start>=60000)clients.delete(key);
   if(++bucket.count>perClient)return rejection('CLIENT_LIMIT','提問較頻繁，請稍等一分鐘再試。',Math.max(1,Math.ceil((60000-time+bucket.start)/1000)));
  },
  reserve(){
   if(!enabled)return rejection('AI_PAUSED','網站管理者暫時關閉了 AI，仍可使用球場、戰術動畫與教材。',60,503);
   const time=now(),date=new Date(time).toISOString().slice(0,10);
   if(day.id!==date)day={id:date,count:0};
   if(time-minute.start>=60000)minute={start:time,count:0};
   if(perDay&&day.count>=perDay)return rejection('DAILY_LIMIT','本站本次運行的今日 AI 請求額度已用完，請稍後再試或使用教材。',Math.max(1,Math.ceil((Date.parse(date+'T00:00:00Z')+86400000-time)/1000)));
   if(perMinute&&minute.count>=perMinute)return rejection('SITE_LIMIT','目前網站提問較多，請稍等一分鐘再試。');
   if(active>=concurrent)return rejection('AI_BUSY','目前有其他人正在使用 AI，請稍等幾秒再送出；你的問題會保留。',10,503);
   active++;minute.count++;day.count++;let released=false;
   return {release(){if(!released){released=true;active--;}}};
  }
 };
}
