import { getVisitorId, isMetricsOptedOut, setMetricsOptOut, trackMetric } from '../utils/metrics.js';
import { orderData } from './routes.js';

export const remember = {
  get(key){ try { return localStorage.getItem('fv-reading-'+key); } catch { return null; } },
  set(key,value){ try { localStorage.setItem('fv-reading-'+key,String(value)); } catch {} }
};

function visitor() {
  try { return isMetricsOptedOut() ? '' : getVisitorId(); } catch { return ''; }
}
export function startAnalytics(){
  try {
    if (new URLSearchParams(location.search).get('test_device')==='1') setMetricsOptOut(true);
  } catch {}
  function metric(type,artifactId){
    if (!visitor()) return;
    trackMetric(type,artifactId ? {artifactId} : {});
    const event = {ben_start:'open',ben_end:'end_seen',ben_continue:'archive_click'}[type];
    if (event) {
      const url='/api/ben-reader-metrics';
      if (!navigator.sendBeacon?.(url,event)) fetch(url,{method:'POST',body:event,keepalive:true}).catch(()=>{});
    }
  }
  return metric;
}
export async function request(url,data){
  const response=await fetch('/api/'+url, {
    cache:'no-store',
    ...(data ? {method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(data)} : {}),
  });
  const result=await response.json();
  if (!response.ok || !result?.ok) throw Error('Request failed');
  return result;
}
export async function startCheckout(id,amount,source) {
  const result=await request('create-checkout-session',orderData(id,amount,visitor(),source));
  if (!result.clientSecret) throw Error('Missing checkout details');
  return result.clientSecret;
}
