import {useEffect,useId,useRef} from 'react';
import UiIcon from './UiIcon';
import './shareLink.css';
export default function ShareLinkDialog({url,onClose}:{url:string|null;onClose:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),input=useRef<HTMLInputElement>(null),title=useId(),description=useId();
 useEffect(()=>{if(url){if(!dialog.current?.open)dialog.current?.showModal();input.current?.focus();input.current?.select();if(input.current)input.current.scrollLeft=0;}else dialog.current?.close();},[url]);
 return <dialog ref={dialog} className="share-link-dialog" aria-labelledby={title} aria-describedby={description} onCancel={onClose} onClose={onClose}>
  <header><h2 id={title}>Copy view link</h2><button aria-label="Close share link" onClick={onClose}><UiIcon name="close"/></button></header>
  <p id={description}>Automatic sharing is unavailable. Copy this public model link.</p>
  <label>View link<input ref={input} type="url" readOnly value={url??''} onFocus={event=>{event.currentTarget.select();event.currentTarget.scrollLeft=0;}}/></label>
  <p className="share-link-hint">Use your browser’s Copy command. No ticket text is included.</p>
  <button onClick={onClose}>Done</button>
 </dialog>;
}
