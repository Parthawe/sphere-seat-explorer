import {useEffect,useId,useRef} from 'react';
import {positionKey,type CircuitModel,type ModelPosition} from './circuitSeating';
import {useListRemovalFocus} from './useListRemovalFocus';
import UiIcon from './UiIcon';
import './modelViews.css';
export default function ModelViewsDialog({open,model,selection,saved,stored,feedback,onClose,onSave,onSelect,onRemove}:{open:boolean;model:CircuitModel;selection:ModelPosition;saved:ModelPosition[];stored:boolean;feedback:string;onClose:()=>void;onSave:()=>void;onSelect:(position:ModelPosition)=>void;onRemove:(key:string)=>void}){
 const dialog=useRef<HTMLDialogElement>(null),list=useRef<HTMLDivElement>(null),save=useRef<HTMLButtonElement>(null),title=useId(),description=useId();
 const prepareRemoval=useListRemovalFocus(saved.map(positionKey),list,()=>save.current),current=positionKey(selection),isSaved=saved.some(position=>positionKey(position)===current);
 useEffect(()=>{if(open){if(!dialog.current?.open)dialog.current?.showModal();}else dialog.current?.close();},[open]);
 return <dialog ref={dialog} className="model-views-dialog" aria-labelledby={title} aria-describedby={description} onCancel={onClose} onClose={onClose}>
  <header><h2 id={title}>Saved views <span>{saved.length}/3</span></h2><button aria-label="Close saved views" onClick={onClose}><UiIcon name="close"/></button></header>
  <p id={description}>Compare modeled positions. Confirm the stand, admission days and final seat allocation with the organizer.</p>
  <button ref={save} className="model-save-current" disabled={!isSaved&&saved.length===3} aria-pressed={isSaved} onClick={()=>{if(isSaved)prepareRemoval(current);onSave();}}><UiIcon name={isSaved?'check':'plus'}/>{isSaved?'Remove current view':'Save current view'}</button>
  <div ref={list} className="model-views-list">{saved.map((position,index)=>{const bank=model.banks.find(bank=>bank.id===position.bank)!;return <div key={positionKey(position)} data-comparison-id={positionKey(position)}>
   <button aria-pressed={positionKey(position)===current} aria-label={`Open saved view ${index+1}: ${bank.name}, model row ${position.row}, position ${position.seat}`} onClick={()=>{onSelect(position);onClose();}}><span>{bank.name}</span><small>Section {position.section} · {bank.kind==='lawn'?'Depth':'Row'} {position.row} · Position {position.seat}</small><UiIcon name="arrow"/></button>
   <button data-remove-comparison aria-label={`Remove saved view ${index+1}`} onClick={()=>{prepareRemoval(positionKey(position));onRemove(positionKey(position));}}><UiIcon name="close"/></button>
   <a href={bank.source} target="_blank" rel="noreferrer">Official stand information<UiIcon name="arrow"/></a>
  </div>;})}</div>
  {!saved.length&&<p className="model-views-empty">Save this view, try another stand or row, then return here to compare.</p>}
  {saved.length===3&&!isSaved&&<p>Three views saved. Remove one to save this position.</p>}
  <p className="model-views-feedback" role="status">{feedback}</p>
  <footer>{stored?'Saved on this device.':'Storage unavailable. Kept for this visit.'}</footer>
 </dialog>;
}
