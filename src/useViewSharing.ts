import {useRef,useState} from 'react';
import {shareViewLink} from './viewSharing';
export default function useViewSharing(notify:(message:string)=>void){
 const [manualUrl,setManualUrl]=useState<string|null>(null),[pending,setPending]=useState(false),busy=useRef(false);
 async function share(url:string,title:string){
  if(busy.current)return;busy.current=true;setPending(true);setManualUrl(null);
  try{const outcome=await shareViewLink(url,title,{share:navigator.share?.bind(navigator),clipboard:navigator.clipboard});
   if(outcome==='shared')notify('View shared.');if(outcome==='copied')notify('View link copied.');if(outcome==='manual')setManualUrl(url);
  }finally{busy.current=false;setPending(false);}
 }
 return {share,pending,manualUrl,closeManual:()=>setManualUrl(null)};
}
