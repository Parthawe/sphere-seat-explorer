import {useEffect,useId,useRef} from 'react';
import {getStand,key,selectionLabel,type Selection} from './model';
import {useListRemovalFocus} from './useListRemovalFocus';
import UiIcon from './UiIcon';
import './modelViews.css';
export const VEGAS_CIRCUIT_GUIDE='https://www.f1lasvegasgp.com/track-layout/';
export default function VegasSavedViews({open,selection,saved,stored,onClose,onToggle,onSelect,onRemove,onCompare}:{open:boolean;selection:Selection;saved:Selection[];stored:boolean;onClose:()=>void;onToggle:()=>void;onSelect:(position:Selection)=>void;onRemove:(id:string)=>void;onCompare:()=>void}){
 const dialog=useRef<HTMLDialogElement>(null),list=useRef<HTMLDivElement>(null),save=useRef<HTMLButtonElement>(null),title=useId(),description=useId(),isSaved=saved.some(position=>key(position)===key(selection));
 const prepareRemoval=useListRemovalFocus(saved.map(key),list,()=>save.current);
 useEffect(()=>{if(open){if(!dialog.current?.open)dialog.current?.showModal();}else dialog.current?.close();},[open]);
 return <dialog ref={dialog} className="model-views-dialog vegas-saved-dialog" aria-labelledby={title} aria-describedby={description} onCancel={onClose} onClose={onClose}>
  <header><h2 id={title}>Saved views <span>{saved.length}/3</span></h2><button aria-label="Close saved views" onClick={onClose}><UiIcon name="close"/></button></header>
  <p id={description}>Illustrative positions in the 2026 reference layout. Confirm the event year, area and seat allocation with the organizer.</p>
  <button ref={save} className="model-save-current" disabled={!isSaved&&saved.length===3} aria-pressed={isSaved} onClick={()=>{if(isSaved)prepareRemoval(key(selection));onToggle();}}><UiIcon name={isSaved?'check':'plus'}/>{isSaved?'Remove current view':'Save current view'}</button>
  <div ref={list} className="model-views-list">{saved.map((position,index)=><div key={key(position)} data-comparison-id={key(position)}>
   <button aria-pressed={key(position)===key(selection)} aria-label={`Open saved view ${index+1}: ${getStand(position.stand).name}, model row ${position.row}, ${selectionLabel(position).toLowerCase()}`} onClick={()=>{onSelect(position);onClose();}}><span>{getStand(position.stand).name}</span><small>Model {position.stand} · Row {position.row} · {selectionLabel(position)}</small></button>
   <button data-remove-comparison aria-label={`Remove saved view ${index+1}`} onClick={()=>{prepareRemoval(key(position));onRemove(key(position));}}><UiIcon name="close"/></button>
  </div>)}</div>
  {!saved.length&&<p>Save this view, try another position, then return here to compare.</p>}
  {saved.length===3&&!isSaved&&<p>Three views saved. Remove one to save this position.</p>}
  {!!saved.length&&<button className="model-save-current vegas-side-by-side" onClick={onCompare}><UiIcon name="compare"/>Compare side by side</button>}
  <a className="vegas-official-guide" href={VEGAS_CIRCUIT_GUIDE} target="_blank" rel="noreferrer">Official circuit guide</a>
  <footer>{stored?'Saved on this device for this season.':'Storage unavailable. Kept for this visit.'}</footer>
 </dialog>;
}
