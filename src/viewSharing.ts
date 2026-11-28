export type ShareOutcome='shared'|'copied'|'manual'|'cancelled';
type ShareApi={share?:(data:ShareData)=>Promise<void>;clipboard?:{writeText:(value:string)=>Promise<void>}};
/** A cancelled native sheet must never silently copy or open another sharing flow. */
export async function shareViewLink(url:string,title:string,api:ShareApi):Promise<ShareOutcome>{
 if(api.share){try{await api.share({url,title});return 'shared';}catch(error){if(error&&typeof error==='object'&&'name' in error&&error.name==='AbortError')return 'cancelled';}}
 try{if(!api.clipboard) return 'manual';await api.clipboard.writeText(url);return 'copied';}catch{return 'manual';}
}
