function delay(ms,signal){
 return new Promise((resolve,reject)=>{
  const abort=()=>{clearTimeout(timer);reject(signal.reason);};
  const timer=setTimeout(()=>{signal?.removeEventListener('abort',abort);resolve();},ms);
  if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 });
}
// Only the free, side-effect-free status GET is retried. AI POSTs are never replayed.
export async function checkApiStatus(base,{signal,onProgress=()=>{},fetchImpl=fetch,maxWaitMs=base?90000:5000,requestTimeoutMs=10000,retryDelayMs=2500}={}){
 const deadline=Date.now()+maxWaitMs;let attempt=0;
 while(Date.now()<deadline){
  signal?.throwIfAborted();attempt++;
  onProgress(attempt===1?'正在連接 AI 服務…':'AI 後端可能正在啟動，請稍候；免費服務首次連線約需一分鐘。');
  try{
   const timeout=AbortSignal.timeout(Math.max(1,Math.min(requestTimeoutMs,deadline-Date.now())));
   const response=await fetchImpl(base+'/api/status',{cache:'no-store',signal:signal?AbortSignal.any([signal,timeout]):timeout});
   if(!response.ok){
    const error=new Error('後端目前無法連線。');
    error.permanent=![408,429,502,503,504].includes(response.status);throw error;
   }
   const data=await response.json();
   if(typeof data?.configured!=='boolean')throw new Error('後端仍未準備完成。');
   return data;
  }catch(error){
   signal?.throwIfAborted();
   if(!base||error.permanent||Date.now()>=deadline)throw error;
   await delay(Math.min(retryDelayMs,Math.max(0,deadline-Date.now())),signal);
  }
 }
 throw new Error('連線等候逾時。請稍後按「重新檢查連線」。');
}
