import RaceLightNotice from './RaceLightNotice';
import {raceLighting} from './raceLighting';
import useSceneLoadTimeout from './useSceneLoadTimeout';
import {loadCircuitLayout} from './loadCircuitLayout';
import {lazy,Suspense,useCallback,useEffect,useMemo,useRef,useState,type ElementType} from 'react';
import type {Race} from './races';
import {racePreview,racePreviewLink} from './racePreview';
import {racePreviewBankLink} from './previewStand';
import {circuitLayoutId,type CircuitLayout} from './circuitLayouts';
import {findCircuitModel,normalizeModelPosition} from './circuitSeating';
import type {ModelCameraControls} from './CircuitSeatingScene';
import HeroSceneBoundary from './HeroSceneBoundary';
import UiIcon from './UiIcon';
const noAction=()=>{};
export default function Race3DPreview({race,onOpen,animated=false,framing='circuit',cameraChoice=false,onCameraChange,onStandOpen,onAreaChange,interactive=false}:{race:Race;onOpen?:(camera:'circuit'|'seat')=>void;animated?:boolean;framing?:'circuit'|'seat';cameraChoice?:boolean;interactive?:boolean;onStandOpen?:(bank:string)=>void;onAreaChange?:(bank:string|null)=>void;onCameraChange?:(camera:'circuit'|'seat')=>void}){
 const [bankId,setBankId]=useState<string|null>(null);
 const [manual,setManual]=useState(false),[tour,setTour]=useState(0),[touchLocked,setTouchLocked]=useState(false);
 const [camera,setCamera]=useState(racePreview(race).kind==='outline'?'circuit':framing);
 const spec=racePreview(race),stage=useRef<HTMLDivElement>(null),cameraControls=useRef<ModelCameraControls|null>(null);
 const [visible,setVisible]=useState(false),[requested,setRequested]=useState(false),[ready,setReady]=useState(false),[failed,setFailed]=useState(false),[retry,setRetry]=useState(0),[posterFailed,setPosterFailed]=useState(false),[layout,setLayout]=useState<CircuitLayout|null>(null);
 const [reduced,setReduced]=useState(()=>matchMedia('(prefers-reduced-motion: reduce)').matches),[motion,setMotion]=useState(()=>!matchMedia('(prefers-reduced-motion: reduce)').matches);
 const saver=Boolean((navigator as Navigator&{connection?:{saveData?:boolean}}).connection?.saveData);
 const Scenes=useMemo(()=>({Model:lazy(()=>import('./CircuitSeatingScene')),Vegas:lazy(()=>import('./HeroScene')),Outline:lazy(()=>import('./CircuitIllustrativeScene'))}),[retry]);
 const model=spec.kind==='model'?findCircuitModel(race.season,race.slug):undefined,selection=useMemo(()=>model?normalizeModelPosition(model,{bank:bankId??undefined}):null,[model,bankId]);
 const onReady=useCallback(()=>setReady(true),[]),unavailable=useCallback(()=>{setReady(false);setFailed(true);},[]);
 useSceneLoadTimeout(ready,failed,retry,unavailable,requested&&visible);
 useEffect(()=>{let inView=false;const update=()=>setVisible(inView&&!document.hidden),observer=new IntersectionObserver(([entry])=>{inView=entry.isIntersecting;update();},{rootMargin:'80px'});if(stage.current)observer.observe(stage.current);document.addEventListener('visibilitychange',update);return()=>{observer.disconnect();document.removeEventListener('visibilitychange',update);};},[]);
 useEffect(()=>{const q=matchMedia('(prefers-reduced-motion: reduce)'),change=()=>{setReduced(q.matches);if(q.matches)setMotion(false);};q.addEventListener('change',change);return()=>q.removeEventListener('change',change);},[]);
 useEffect(()=>{if(visible&&!saver)setRequested(true);},[visible,saver]);
 useEffect(()=>{if(!requested||spec.kind!=='outline')return;const controller=new AbortController();loadCircuitLayout(race,controller.signal).then(setLayout).catch(()=>{if(!controller.signal.aborted)unavailable();});return()=>controller.abort();},[race.season,race.slug,requested,retry,spec.kind,unavailable]);
 function load(){
  // The load/retry button disappears while preparing; keep keyboard focus in this preview.
  if(interactive)stage.current?.focus({preventScroll:true});else stage.current?.closest<HTMLAnchorElement>('.race-3d-preview-link')?.focus({preventScroll:true});
  setFailed(false);setReady(false);setRetry(n=>n+1);setRequested(true);
 }
 const canChoose=cameraChoice&&spec.kind!=='outline',standHref=interactive&&bankId?racePreviewBankLink(race,bankId):null,href=standHref??racePreviewLink(race,camera),action=spec.kind!=='outline'&&camera==='seat'?'Explore seats':'Explore circuit';
 const playing=motion&&visible&&!reduced,orbiting=animated&&!manual&&!bankId&&(camera==='circuit'||spec.kind==='outline');
 const Shell:ElementType=interactive?'div':'a';
 const open=(event:React.MouseEvent)=>{if(!(standHref?onStandOpen:onOpen)||event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();if(standHref&&bankId)onStandOpen?.(bankId);else onOpen?.(camera);};
 function replay(){setBankId(null);onAreaChange?.(null);setManual(false);setTouchLocked(false);setTour(v=>v+1);if(!reduced)setMotion(true);}
 function chooseBank(id:string|null){if(id!==null&&!model?.banks.some(area=>area.id===id))return;setBankId(id);onAreaChange?.(id);setManual(true);setTouchLocked(false);}
 function zoom(direction:number){setManual(true);stage.current?.querySelector('canvas')?.dispatchEvent(new CustomEvent('previewzoom',{detail:direction}));}

 return <div className={"race-3d-preview"+(canChoose?" race-3d-preview-selectable":"")+(interactive?" race-3d-playable":"")} data-preview-bank={bankId??''} data-preview-manual={manual} data-touch-locked={touchLocked} data-preview-camera={camera} data-preview-key={spec.key} data-preview-ready={ready&&!failed} data-preview-visible={visible}>
  <Shell className="race-3d-preview-link" {...(!interactive?{href,'aria-label':`Explore ${race.name} ${race.season} in 3D`,onClick:open}:{})}>
   <div ref={stage} className="race-3d-preview-stage" tabIndex={interactive?0:undefined} role={interactive?'region':undefined} aria-label={interactive?`${race.name} interactive 3D circuit. Drag or use arrow keys to orbit. Plus and minus zoom. Home replays the tour.`:undefined} onWheelCapture={event=>{if(interactive)event.stopPropagation();}} onPointerDownCapture={event=>{if(interactive&&ready&&event.target instanceof HTMLCanvasElement)setManual(true);}} onKeyDown={event=>{if(!interactive||!ready||failed||event.target!==event.currentTarget||event.altKey||event.ctrlKey||event.metaKey)return;if(event.key.startsWith('Arrow')){event.preventDefault();setManual(true);stage.current?.querySelector('canvas')?.dispatchEvent(new CustomEvent('previewrotate',{detail:event.key}));}if(event.key==='+'||event.key==='='){event.preventDefault();zoom(-1);}if(event.key==='-'){event.preventDefault();zoom(1);}if(event.key==='Home'){event.preventDefault();replay();}if(event.key==='Escape')setTouchLocked(false);}}>
    <img className="race-3d-poster" src={posterFailed?`/circuit-plans/${circuitLayoutId(race.season,race.slug)}.svg`:spec.poster} width="960" height="540" fetchPriority="high" alt={posterFailed?`${race.name} source circuit outline fallback`:spec.kind==='outline'?`${race.name} circuit outline study`:`Illustrative ${race.name} venue study`} onError={()=>setPosterFailed(true)}/>
    {requested&&!failed&&<div className="race-3d-renderer" data-ready={ready} aria-hidden={interactive?undefined:true}><HeroSceneBoundary key={retry} onUnavailable={unavailable}><Suspense fallback={null}>
     {spec.kind==='model'&&model&&selection&&<Scenes.Model interactivePreview={interactive} autoRotate={orbiting} preview model={model} selection={selection} viewInsets={interactive?{top:112,bottom:60}:undefined} mode={interactive&&bankId?'stand':camera==='seat'?'seat':'circuit'} playing={playing} visible={visible} speed={1} pass={0} following={false} onManualLook={noAction} roofs reset={tour} cameraControls={cameraControls} onZoomLimitsChange={noAction} onSelect={position=>{if(interactive)chooseBank(position.bank);}} onReady={onReady} onUnavailable={unavailable}/>}
     {spec.kind==='vegas'&&<Scenes.Vegas interactive={interactive} reset={tour} lighting={raceLighting(race)} autoRotate={orbiting} view={camera==='seat'?'seat':'circuit'} motion={playing} reduced={reduced} active={visible} interactionRef={stage} onReady={onReady} onUnavailable={unavailable}/>}
     {spec.kind==='outline'&&layout&&<Scenes.Outline lighting={raceLighting(race)} autoRotate={orbiting} preview layout={layout} playing={playing} visible={visible} reset={tour} zoom={0} onReady={onReady} onUnavailable={unavailable}/>}
    </Suspense></HeroSceneBoundary></div>}
   </div>
   <div className="race-3d-preview-footer"><span><RaceLightNotice race={race}/>{camera==='seat'&&model&&selection&&<span className="preview-bank-name">{model.banks.find(b=>b.id===selection.bank)?.name}</span>}{spec.note}</span>{interactive?<a className="playable-explore" href={href} onClick={open}><UiIcon name={spec.kind==='outline'?'circuit':'seat'}/>{standHref?'Open view':spec.kind==='outline'?'Explore circuit':'Explore stands'}<UiIcon name="arrow"/></a>:<strong><UiIcon name={spec.kind!=='outline'&&camera==='seat'?'seat':'circuit'}/>{action}<UiIcon name="arrow"/></strong>}</div>
  </Shell>
  {interactive&&<><div className="playable-title"><span>{race.name}</span>{model?<div className="playable-area-choice"><select aria-label="Preview viewing area" title={`${model.banks.length} modeled viewing areas`} value={bankId??''} disabled={!ready||failed} onChange={event=>chooseBank(event.target.value||null)}><option value="">Circuit overview</option><optgroup label={`${model.banks.length} modeled viewing areas`}>{model.banks.map(area=><option key={area.id} value={area.id}>{area.name}</option>)}</optgroup></select></div>:<small>{manual?'Your camera':'Circuit tour'}</small>}</div><div className="playable-camera-tools" role="group" aria-label="Preview camera controls"><button aria-label="Zoom in on preview" disabled={!ready||failed} onClick={()=>zoom(-1)}>+</button><button aria-label="Zoom out on preview" disabled={!ready||failed} onClick={()=>zoom(1)}>−</button><button aria-label="Replay circuit tour" title="Replay circuit tour" disabled={!ready||failed} onClick={replay}><UiIcon name="reset"/></button></div><div className="playable-hint"><span>{touchLocked?'Drag to orbit · Pinch to zoom':'Drag to orbit · Scroll to browse'}</span><button disabled={!ready||failed} aria-pressed={touchLocked} onClick={()=>{setTouchLocked(v=>!v);setManual(true);stage.current?.focus({preventScroll:true});}}>{touchLocked?'Done':'Touch controls'}</button></div></>}
  {canChoose&&<div className="preview-camera-switch" role="group" aria-label="3D preview camera"><button aria-pressed={camera==='circuit'} onClick={()=>{setCamera('circuit');onCameraChange?.('circuit');}}><UiIcon name="circuit"/>Overview</button><button aria-pressed={camera==='seat'} onClick={()=>{setCamera('seat');onCameraChange?.('seat');}}><UiIcon name="seat"/>Seat</button></div>}
  <a className="race-3d-preview-credit" href="/circuit-previews/CREDITS.md" target="_blank" rel="noreferrer" aria-label="3D preview credits" title="3D preview credits"><UiIcon name="info"/></a>
  <div className="race-3d-preview-tools">
   {failed||(!requested&&saver)?<button onClick={load}>{failed?'Retry preview':'Load 3D'}<UiIcon name="cube"/></button>:ready&&!reduced?<button aria-label={animated?(motion?'Pause 3D preview':'Play 3D preview'):(motion?'Pause preview cars':'Play preview cars')} aria-pressed={motion} onClick={()=>setMotion(v=>!v)}><UiIcon name={motion?'pause':'play'}/>{motion?'Pause':animated?'Play 3D':'Simulated cars'}</button>:null}
  </div>
  {interactive&&model&&bankId&&<span className="sr-only" role="status">Previewing {model.banks.find(area=>area.id===bankId)?.name}. Illustrative stand study.</span>}
  <span className="race-3d-preview-status" role="status">{failed?'3D preview unavailable. Open the explorer to retry.':requested&&!ready?'Preparing 3D preview…':''}</span>
 </div>;
}
