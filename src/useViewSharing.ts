import {useEffect,useRef,useState} from 'react';
import {shareViewLink,type ShareOutcome} from './viewSharing';
export default function useViewSharing(notify:(message:string)=>void){
 const [manualUrl,setManualUrl]=useState<string|null>(null),[pending,setPending]=useState(false),busy=useRef(false),restore=useRef<HTMLElement|null>(null);
 // Restore focus after the pending trigger is enabled, without overriding a new focus choice.
 useEffect(()=>{
  if(pending)return;
  const target=restore.current;restore.current=null;
  if(!target?.isConnected||!target.getClientRects().length||target.closest('[inert]'))return;
  const active=document.activeElement;
  if(active===document.body||active===target.closest('dialog,[role="dialog"]'))target.focus({preventScroll:true});
 },[pending]);
 async function share(url:string,title:string){
  if(busy.current)return;const opener=document.activeElement instanceof HTMLElement?document.activeElement:null;let outcome:ShareOutcome|undefined;restore.current=null;busy.current=true;setPending(true);setManualUrl(null);
  try{outcome=await shareViewLink(url,title,{share:navigator.share?.bind(navigator),clipboard:navigator.clipboard});
   if(outcome==='shared')notify('View shared.');if(outcome==='copied')notify('View link copied.');if(outcome==='manual')setManualUrl(url);
  }finally{if(outcome&&outcome!=='manual')restore.current=opener;busy.current=false;setPending(false);}
 }
 return {share,pending,manualUrl,closeManual:()=>setManualUrl(null)};
}
