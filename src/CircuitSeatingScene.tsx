import {seatStudy,type SeatLook} from './seatStudy';
import {closedTrafficTangent} from './trafficCurve';
import StandGroundContact from './StandGroundContact';
import {standLightBalance,presentationTarget,presentationOutput,subjectFogDensity} from './scenePresentation';
import usePreviewKeyboardOrbit from './usePreviewKeyboardOrbit';
import {orbitZoomRequest,restoreOrbitBounds,type OrbitMotion,reportCameraMotion,advanceOrbit,applyOrbitRadius,bindOrbitWheel,advanceLens,cameraViewOffset,applyCameraProjection,type LensMotion} from './cameraMotion';
import {raceLighting,type RaceLighting} from './raceLighting';
import IllustrativePitBuilding from './IllustrativePitBuilding';
import TracksideFence from './TracksideFence';
import VenueSurfaceMaterial from './VenueSurfaceMaterial';
import {RectAreaLightUniformsLib} from 'three/examples/jsm/lights/RectAreaLightUniformsLib.js';
import VenueEnvironment from './VenueEnvironment';
import SeatContactShadows from './SeatContactShadows';
import {attachSeatedPointerControls} from './seatedPointerControls';
import VenueContext,{hasVenueContext} from './VenueContext';
import {detailedSeatPositions,distantSeatBands} from './seatDetail';
import useDoubleTapFocus from './useDoubleTapFocus';
import useSceneQuality from './useSceneQuality';
import BankSceneMarkers from './BankSceneMarkers';
import {advanceTraffic,createTrafficField,fieldColors,trafficLineOffset} from './raceTraffic';

import {stadiumSeatPanel,distantStadiumSeat,modelSeatAccent} from './stadiumSeat';
import {flightDuration,flightProgress,sampleFlight,settleCamera} from './cameraFlight';
import {SurfaceMaterial,ShaderGuard} from './SceneMaterials';
import {LightShaft} from './Atmosphere';
import {seatedLookTarget} from "./seatLook";
import {groundHeight,roadSample} from './circuitTerrain';
import SilverstoneWing from './SilverstoneWing';
import ShanghaiCanopy from './ShanghaiCanopy';
import HardRockStadium from './HardRockStadium';
import CircuitPark,{createGrassTexture} from "./CircuitPark";
import FormulaCar from "./FormulaCar";
import {Canvas,useFrame,useThree,useLoader} from '@react-three/fiber';
import {Component,Suspense,useCallback,useEffect,useLayoutEffect,useMemo,useRef,useState,type ReactNode,type RefObject} from 'react';
import * as T from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import {EffectComposer} from 'three/examples/jsm/postprocessing/EffectComposer.js';
import {RenderPass} from 'three/examples/jsm/postprocessing/RenderPass.js';
import {UnrealBloomPass} from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import {GTAOPass} from 'three/examples/jsm/postprocessing/GTAOPass.js';
import {bankGroundHeight,bankFrame,bankOverviewCamera,circuitOverviewCamera,circuitPreviewCamera,footprintPlacement,localModelPosition,modelPosition,type CircuitModel,type ModelBank,type ModelPosition} from './circuitSeating';
RectAreaLightUniformsLib.init();
export type ModelCameraControls={zoomIn:()=>void;zoomOut:()=>void;resetZoom:()=>void;lookAt:(direction:SeatLook)=>void};
type Mode='circuit'|'stand'|'seat';
type Props={interactivePreview?:boolean;lighting?:RaceLighting;viewInsets?:{top:number;bottom:number};markerLayer?:RefObject<HTMLDivElement|null>;markersReady?:boolean;autoRotate?:boolean;preview?:boolean;visible?:boolean;onZoomLimitsChange:(inward:boolean,outward:boolean)=>void;cameraControls:RefObject<ModelCameraControls|null>;model:CircuitModel;selection:ModelPosition;mode:Mode;playing:boolean;speed:number;pass:number;following:boolean;onManualLook:(preserveDirection?:boolean)=>void;roofs:boolean;reset:number;onSelect:(p:ModelPosition)=>void;onUnavailable:()=>void;onReady:()=>void};
function Instances({items,color,geometry,onClick,surface='coated',colors,metalness=.32,roughness=.46}:{colors?:string[];metalness?:number;roughness?:number;surface?:'concrete'|'coated'|'metal';items:{p:number[];s:number[];r?:number[]}[];color:string;geometry?:T.BufferGeometry;onClick?:(index:number)=>void}){
 const ref=useRef<T.InstancedMesh>(null),{invalidate}=useThree();
 // Switching the active bank replaces its mesh geometry. Restore instance transforms
 // on that replacement before rendering, even when the positions have not changed.
 useLayoutEffect(()=>{const o=new T.Object3D();items.forEach((v,i)=>{o.position.set(v.p[0],v.p[1],v.p[2]);o.scale.set(v.s[0],v.s[1],v.s[2]);o.rotation.set(...((v.r??[0,0,0]) as [number,number,number]));o.updateMatrix();ref.current?.setMatrixAt(i,o.matrix);});if(ref.current){ref.current.instanceMatrix.needsUpdate=true;ref.current.computeBoundingSphere();}invalidate();},[items,geometry,invalidate]);
 useLayoutEffect(()=>{if(!ref.current||!colors)return;const tint=new T.Color();colors.forEach((value,i)=>ref.current?.setColorAt(i,tint.set(value)));if(ref.current.instanceColor)ref.current.instanceColor.needsUpdate=true;invalidate();},[colors,geometry,items.length,invalidate]);
 return <instancedMesh ref={ref} args={[geometry,undefined,items.length]} castShadow receiveShadow onClick={e=>{if(onClick&&e.instanceId!==undefined&&e.delta<=6){e.stopPropagation();onClick(e.instanceId);}}}>{!geometry&&<boxGeometry/>}{surface==='concrete'?<VenueSurfaceMaterial surface="concrete" color={color} metalness={0} roughness={.95} strength={.4}/>:<SurfaceMaterial surface={surface} color={colors?'#ffffff':color} metalness={metalness} roughness={roughness} strength={.25}/>}</instancedMesh>;
}
function Bank({bank,model,selection,onSelect,roofs,detail,preview,lighting}:{lighting:RaceLighting;preview:boolean;detail:boolean;bank:ModelBank;model:CircuitModel;selection:ModelPosition;onSelect:Props['onSelect'];roofs:boolean}){
 const active=selection.bank===bank.id,frame=useMemo(()=>bankFrame(model,bank),[model,bank]);
 const closeDetail=active&&detail&&bank.kind!=='lawn';
 const shells=useMemo(()=>closeDetail?{pan:stadiumSeatPanel(),back:stadiumSeatPanel(true),distant:distantStadiumSeat()}:null,[closeDetail]);
 useEffect(()=>()=>{shells?.pan.dispose();shells?.back.dispose();shells?.distant.dispose();},[shells]);
 const positions=useMemo(()=>closeDetail?detailedSeatPositions(bank,selection,preview,true):[],[bank,closeDetail,selection,preview]);
 const farPositions=useMemo(()=>{if(!closeDetail||preview)return [];const nearby=new Set(positions.map(p=>`${p.section}/${p.row}/${p.seat}`));return detailedSeatPositions(bank,selection,false).filter(p=>!nearby.has(`${p.section}/${p.row}/${p.seat}`));},[bank,selection,positions,closeDetail,preview]);
 const farChairs=useMemo(()=>farPositions.map(p=>({p:localModelPosition(bank,p),s:[1,1,1]})),[farPositions,bank]);
 const chairs=useMemo(()=>positions.map(p=>{const v=localModelPosition(bank,p);return {p:[v[0],v[1]+.28,v[2]],s:[.48,.055,.48]};}),[positions,bank]);
 const backs=useMemo(()=>positions.map(p=>{const v=localModelPosition(bank,p);return {p:[v[0],v[1]+.55,v[2]-.24],s:[.48,.52,.055],r:[-.12,0,0]};}),[positions,bank]);
 const tiers=useMemo(()=>Array.from({length:bank.rows},(_,i)=>({p:[0,(.55+i*.43)/2,(bank.rows/2-i-1)*.88],s:[bank.width+2,.55+i*.43,.9]})),[bank]);
 const supports=useMemo(()=>Array.from({length:Math.ceil(bank.width/14)+1},(_,i)=>({p:[-bank.width/2+i*bank.width/Math.ceil(bank.width/14),bank.rows*.43/2,-bank.rows*.44],s:[.22,bank.rows*.43,.22]})),[bank]);
 const chairColor=model.id==='qatar'?'#783b4d':model.id==='miami'?'#356d73':'#294a60',backColor=model.id==='qatar'?'#8a4056':model.id==='miami'?'#447f86':'#345b73';
 const chairColors=useMemo(()=>closeDetail?positions.map(p=>modelSeatAccent(p,selection,chairColor)):undefined,[closeDetail,positions,selection,chairColor]);
 const backColors=useMemo(()=>closeDetail?positions.map(p=>modelSeatAccent(p,selection,backColor)):undefined,[closeDetail,positions,selection,backColor]);
 const aisleDetail=useMemo(()=>{if(!closeDetail)return [];const out:{p:number[];s:number[];r?:number[]}[]=[],pitch=bank.width/(bank.sections*bank.seats+(bank.sections-1)*3);for(let section=1;section<bank.sections;section++){const x=-bank.width/2+section*(bank.seats+3)*pitch-1.5*pitch;for(let row=0;row<bank.rows;row++)out.push({p:[x,.58+row*.43,(bank.rows/2-row-1)*.88+.38],s:[1.3,.025,.055]});for(const side of [-1,1])out.push({p:[x+side*.7,1.58+bank.rows*.215,0],s:[.045,.045,bank.rows*.98],r:[Math.atan2(.43,.88),0,0]});}return out;},[bank,closeDetail]);
 const hardware=useMemo(()=>closeDetail?positions.flatMap(p=>{const v=localModelPosition(bank,p);return [{p:[v[0],v[1]+.05,v[2]],s:[.065,.40,.065]},{p:[v[0],v[1]-.13,v[2]],s:[.30,.04,.25]}];}):[],[positions,bank,closeDetail]);
 const rearRail=useMemo(()=>{if(!closeDetail)return [];const z=-bank.rows*.44-.7,y=bank.rows*.43,count=Math.ceil(bank.width/2.5);return [...Array.from({length:count+1},(_,i)=>({p:[-bank.width/2+i*bank.width/count,y+.55,z],s:[.045,1.1,.045]})),...[.55,1.1].map(height=>({p:[0,y+height,z],s:[bank.width,.045,.045]}))];},[bank,closeDetail]);
 const seatBands=useMemo(()=>distantSeatBands(bank,closeDetail&&preview?positions:[]),[bank,closeDetail,preview,positions]);
 const roofRibs=useMemo(()=>{const count=Math.ceil(bank.width/8);return Array.from({length:count+1},(_,i)=>({p:[-bank.width/2+i*bank.width/count,bank.rows*.43+4.5,-1],s:[.15,.5,bank.rows*.88+7],r:[-.04,0,0]}));},[bank]);
 const pitch=bank.width/(bank.sections*bank.seats+(bank.sections-1)*3),picked=localModelPosition(bank,selection);
 return <group position={[bank.center[0],bankGroundHeight(model,bank),bank.center[1]]} rotation={[0,frame.yaw,0]} onClick={preview?event=>{if(event.delta>6)return;event.stopPropagation();onSelect({bank:bank.id,section:Math.ceil(bank.sections/2),row:Math.ceil(bank.rows/2),seat:Math.ceil(bank.seats/2)});}:undefined}>
  {active&&detail&&bank.kind!=='lawn'&&<StandGroundContact model={model} bank={bank}/>}
  {bank.kind==='lawn'?<mesh position={[0,1.7,0]} scale={[bank.width/2,3.2,22]}><sphereGeometry args={[1,32,12]}/><meshStandardMaterial color="#777348" roughness={1}/></mesh>:<>
   <Instances items={tiers} color="#dad8d1" surface="concrete"/>
   <Instances items={supports} color="#b5bbc4"/>
   {closeDetail&&<><SeatContactShadows positions={positions.map(p=>localModelPosition(bank,p))}/><Instances items={hardware} surface="metal" color="#adb6c1" metalness={.7} roughness={.35}/><Instances items={rearRail} surface="metal" color="#c6ced8" metalness={.7} roughness={.3}/><Instances items={aisleDetail} surface="metal" color="#cad2dc" metalness={.55} roughness={.4}/></>}
   {(!closeDetail||preview)&&<Instances items={seatBands} color={backColor} metalness={.025} roughness={.65} onClick={()=>onSelect({bank:bank.id,section:Math.ceil(bank.sections/2),row:Math.ceil(bank.rows/2),seat:Math.ceil(bank.seats/2)})}/>}
   {closeDetail&&<><Instances geometry={shells!.distant} items={farChairs} color={backColor} colors={farPositions.map(p=>modelSeatAccent(p,selection,backColor))} metalness={.025} roughness={.48} onClick={i=>onSelect(farPositions[i])}/><Instances geometry={shells!.pan} items={chairs} color={chairColor} colors={chairColors} metalness={.025} roughness={.36} onClick={i=>onSelect(positions[i])}/><Instances geometry={shells!.back} items={backs} color={backColor} colors={backColors} metalness={.025} roughness={.36} onClick={i=>onSelect(positions[i])}/></>}

   {Array.from({length:bank.sections-1},(_,i)=><group key={i} position={[-bank.width/2+(i+1)*(bank.seats+3)*pitch-1.5*pitch,0,0]}>
    <mesh position={[0,.58+bank.rows*.215,0]} rotation={[Math.atan2(.43,.88),0,0]}><boxGeometry args={[1.5,.15,bank.rows*.98]}/><meshStandardMaterial color="#b1b6c0"/></mesh>
   </group>)}
   {!closeDetail&&<mesh position={[0,bank.rows*.43+.45,-bank.rows*.44-.7]}><boxGeometry args={[bank.width+3,1.1,.12]}/><meshStandardMaterial color="#9fa6b3" wireframe/></mesh>}
   {bank.roof&&roofs&&!(model.id==='china'&&bank.id==='a')&&<>
    <mesh position={[0,bank.rows*.43+5,-1]} rotation={[-.04,0,0]} castShadow><boxGeometry args={[bank.width+9,.4,bank.rows*.88+8]}/><meshStandardMaterial color="#d8dadd" metalness={.45} roughness={.4}/></mesh>
    {closeDetail&&lighting.period!=='day'&&<><rectAreaLight position={[0,bank.rows*.43+4.4,-1]} rotation={[-Math.PI/2,0,0]} width={Math.min(bank.width,80)} height={bank.rows*.88} intensity={3} color="#fff0d9"/><mesh position={[0,bank.rows*.43+4.65,-1]} rotation={[-Math.PI/2,0,0]}><planeGeometry args={[bank.width*.94,.18]}/><meshBasicMaterial color={new T.Color(2.3,2.2,2)} toneMapped={false} side={T.DoubleSide}/></mesh></>}
    {closeDetail&&<Instances items={roofRibs} surface="metal" color="#9ca9b5" metalness={.6} roughness={.4}/>}
    {[-1,1].map(s=><mesh key={s} position={[s*(bank.width/2+2),(bank.rows*.43+5)/2,-bank.rows*.44]}><cylinderGeometry args={[.25,.35,bank.rows*.43+5,8]}/><meshStandardMaterial color="#b9c0ca" metalness={.6} roughness={.3}/></mesh>)}
   </>}
  </>}
  {active&&<group position={picked}>
   <mesh position={[0,.34,0]}><boxGeometry args={[bank.kind==='lawn'?1.2:.53,.18,bank.kind==='lawn'?1.2:.54]}/><meshBasicMaterial color="#ffcb69"/></mesh>
   <mesh position={[0,1.7,0]}><cylinderGeometry args={[.06,.06,2.3,8]}/><meshBasicMaterial color="#ffcc72" transparent opacity={.8}/></mesh>
  </group>}
 </group>;
}
function ribbon(track:number[][],width:number,height:number,heights?:number[],sample?:(x:number,z:number)=>number){
 const vertices:number[]=[],uv:number[]=[],indices:number[]=[],columns=sample?11:2;let distance=0;
 track.forEach((p,i)=>{const a=track[Math.max(0,i-1)],b=track[Math.min(track.length-1,i+1)],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz)||1;if(i)distance+=Math.hypot(p[0]-track[i-1][0],p[1]-track[i-1][1]);
  for(let col=0;col<columns;col++){const side=-1+2*col/(columns-1),x=p[0]-dz/l*width/2*side,z=p[1]+dx/l*width/2*side;vertices.push(x,height+(sample?sample(x,z):heights?.[i]??0),z);uv.push(col/(columns-1),distance/10);}
  if(i<track.length-1)for(let col=0;col<columns-1;col++){const j=i*columns+col;indices.push(j,j+1,j+columns,j+1,j+columns+1,j+columns);}
 });const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function Track({model}:{model:CircuitModel}){
 const maps=useLoader(T.TextureLoader,['/materials/asphalt-color.jpg','/materials/asphalt-normal.jpg','/materials/asphalt-roughness.jpg']);
 const textures=useMemo(()=>maps.map((source,i)=>{const t=source.clone();t.anisotropy=8;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(2,1);if(!i)t.colorSpace=T.SRGBColorSpace;return t;}),[maps]);
 useEffect(()=>()=>textures.forEach(t=>t.dispose()),[textures]);
 const terrainGrass=useMemo(()=>model.terrain?createGrassTexture(2,1):null,[model]);
 useEffect(()=>()=>terrainGrass?.dispose(),[terrainGrass]);
 const road=useMemo(()=>ribbon(model.track,14,.07,model.trackHeights),[model]),runoff=useMemo(()=>ribbon(model.track,model.terrain?52:30,model.terrain?-1:.025,model.trackHeights,model.terrain?(x,z)=>roadSample(model,x,z).height:undefined),[model]);
 const curve=useMemo(()=>new T.CatmullRomCurve3(model.track.slice(0,-1).map((p,i)=>new T.Vector3(p[0],model.trackHeights?.[i]??0,p[1])),true,'centripetal'),[model]);
 const curbs=useMemo(()=>{const out:{p:number[];s:number[];r:number[]}[][]=[[],[]];const samples=curve.getSpacedPoints(Math.round(model.length/4));samples.forEach((p,i)=>{const tangent=curve.getTangentAt(i/(samples.length-1)),yaw=Math.atan2(tangent.x,tangent.z);for(const side of [-1,1])out[i%2].push({p:[p.x-tangent.z*7.7*side,(model.terrain?roadSample(model,p.x,p.z).height:p.y)+.13,p.z+tangent.x*7.7*side],s:[1.1,.18,4.1],r:[0,yaw,0]});});return out;},[curve,model]);
 useEffect(()=>()=>{road.dispose();runoff.dispose();},[road,runoff]);
 return <><mesh geometry={runoff} receiveShadow><SurfaceMaterial surface={model.appearance==='day'?'grass':'concrete'} map={terrainGrass} color={terrainGrass?'#ffffff':model.appearance==='day'?'#697660':model.id==='qatar'?'#355b69':model.id==='united-arab-emirates'?'#347c8c':'#967456'} roughness={.95} strength={.35}/></mesh><mesh geometry={road} receiveShadow><SurfaceMaterial surface="asphalt" grainScale={.7} strength={.4} map={textures[0]} normalMap={textures[1]} roughnessMap={textures[2]} normalScale={new T.Vector2(.55,.55)} color="#777c83" roughness={.78}/></mesh><Instances items={curbs[0]} color="#dc2529"/><Instances items={curbs[1]} color="#e9e8e5"/></>;
}
function Context({model,selection,roofs,mode,lighting}:{lighting:RaceLighting;model:CircuitModel;selection:ModelPosition;roofs:boolean;mode:Mode}){
 const bank=model.banks.find(b=>b.id===selection.bank)!,frame=bankFrame(model,bank);
 const poles=useMemo(()=>{const c=new T.CatmullRomCurve3(model.track.slice(0,-1).map((p,i)=>new T.Vector3(p[0],model.trackHeights?.[i]??0,p[1])),true);return c.getSpacedPoints(Math.round(model.length/75)).map((p,i,a)=>{const d=c.getTangentAt(i/(a.length-1));return [p.x-d.z*20,p.z+d.x*20];});},[model]);
 const tower=model.features.find(f=>f.name==='Sakhir Tower'),towerCenter=tower?footprintPlacement(tower.points).center:undefined;
 const nearPoles=useMemo(()=>[...poles].sort((a,b)=>Math.hypot(a[0]-bank.center[0],a[1]-bank.center[1])-Math.hypot(b[0]-bank.center[0],b[1]-bank.center[1])).slice(0,3),[poles,bank]);
 const main=model.banks.find(b=>b.id===model.pitBank)??model.banks[0],mf=bankFrame(model,main),pit=[mf.target[0]+mf.forward[0]*28,mf.target[1]+mf.forward[1]*28];
 return <>
  {model.appearance!=='day'&&<mesh position={[0,-.025,0]} rotation={[-Math.PI/2,0,0]} receiveShadow><planeGeometry args={[20000,20000]}/><VenueSurfaceMaterial surface="concrete" color={lighting.period==='day'?'#a3a096':lighting.period==='dusk'?'#777771':mode==='circuit'?'#596775':model.id==='qatar'?'#15171d':model.id==='united-arab-emirates'?'#142126':'#191b23'} roughness={.98} grainScale={.45} strength={.45}/></mesh>}
  {model.appearance!=='day'&&poles.map((p,i)=><group key={i} position={[p[0],0,p[1]]}><mesh position={[0,12,0]}><cylinderGeometry args={[.17,.33,24,6]}/><meshStandardMaterial color="#7c8796" metalness={.6}/></mesh><mesh position={[0,24,0]} rotation={[-.2,0,0]}><boxGeometry args={[4,.45,1.1]}/><meshBasicMaterial color={lighting.period==='day'?'#bec6cc':new T.Color(2.2,2.4,3)} toneMapped={false}/></mesh></group>)}
  {model.appearance!=='day'&&lighting.period!=='day'&&nearPoles.map((p,i)=><pointLight key={i} position={[p[0],23,p[1]]} intensity={1800} distance={180} decay={2} color="#f2f3ff"/>)}
  {model.appearance!=='day'&&lighting.period!=='day'&&nearPoles.map((p,i)=><LightShaft key={i} origin={[p[0],24,p[1]]} target={[p[0]+frame.forward[0]*18,.2,p[1]+frame.forward[1]*18]} strength={.22}/>)}
  {model.id==='great-britain'?<SilverstoneWing model={model}/>:hasVenueContext(model.id)?<VenueContext model={model}/>:<group position={[pit[0],groundHeight(model,pit[0],pit[1]),pit[1]]} rotation={[0,mf.yaw,0]}>
   <IllustrativePitBuilding/>
  </group>}
  {model.id==='china'&&roofs&&<ShanghaiCanopy model={model}/>}
  {model.id==='miami'&&<HardRockStadium model={model}/>}
  {model.id==='bahrain'&&towerCenter&&<group position={[towerCenter[0],0,towerCenter[1]]}>
   {Array.from({length:8},(_,i)=><group key={i} position={[0,5+i*3.2,0]}><mesh castShadow><cylinderGeometry args={[14+i*.8,14+i*.8,2.6,48]}/><meshStandardMaterial color="#243346" metalness={.7} roughness={.22}/></mesh><mesh position={[0,1.5,0]} castShadow><cylinderGeometry args={[16+i*.8,16+i*.8,.4,48]}/><meshStandardMaterial color="#d9d8d3" roughness={.45}/></mesh></group>)}
  </group>}
  <mesh position={[bank.center[0]+frame.forward[0]*10,bankGroundHeight(model,bank)+.5,bank.center[1]+frame.forward[1]*10]} rotation={[0,frame.yaw,0]}><boxGeometry args={[bank.width+12,1,.5]}/><meshStandardMaterial color="#c3cad2"/></mesh>
 </>;
}
function DemoCars({model,playing,selection,speed,pass,lead}:{model:CircuitModel;playing:boolean;selection:ModelPosition;speed:number;pass:number;lead:RefObject<T.Vector3>}){
 const sample=useRef({p:new T.Vector3(),t:new T.Vector3(),next:new T.Vector3(),before:new T.Vector3(),after:new T.Vector3(),q:new T.Quaternion(),euler:new T.Euler()}),refs=useRef<(T.Group|null)[]>([]),wheels=useRef<(T.Group|null)[]>([]),field=useRef(createTrafficField()),snapHeading=useRef(true);const {invalidate,gl}=useThree();
 useEffect(()=>{gl.domElement.dataset.carCount=String(fieldColors.length);gl.domElement.dataset.carsPlaying=String(playing);gl.domElement.dataset.carDetail='formula';gl.domElement.dataset.trafficLines='bounded';gl.domElement.dataset.replaySpeed=String(speed);invalidate();},[playing,speed,gl,invalidate]);
 const curve=useMemo(()=>new T.CatmullRomCurve3(model.track.slice(0,-1).map((p,i)=>new T.Vector3(p[0],model.trackHeights?.[i]??0,p[1])),true,'centripetal'),[model]);
 // Moving within one bank changes the eye, not the ongoing traffic simulation.
 useEffect(()=>{const bank=model.banks.find(b=>b.id===selection.bank)!,anchor=bankFrame(model,bank).target,samples=curve.getSpacedPoints(1500);let best=Infinity,index=0;samples.forEach((p,i)=>{const d=Math.hypot(p.x-anchor[0],p.z-anchor[1]);if(d<best){best=d;index=i;}});field.current=createTrafficField((index/(samples.length-1)-1/105+1)%1);snapHeading.current=true;invalidate();},[model,selection.bank,pass,curve,invalidate]);
 useFrame((_,delta)=>{if(playing)advanceTraffic(field.current,delta,105/speed,8/model.length,u=>{const t=curve.getTangentAt(u),next=curve.getTangentAt((u+.003)%1);return .57+.43*Math.max(0,t.dot(next))**16;});refs.current.forEach((r,i)=>{if(!r)return;const u=field.current.positions[i],{p,t,next,before,after,q,euler}=sample.current;curve.getPointAt(u,p);closedTrafficTangent(curve,u,t,before,after);closedTrafficTangent(curve,u+.003,next,before,after);const lateral=trafficLineOffset(i,u,t.x*next.z-t.z*next.x);p.x-=t.z*lateral;p.z+=t.x*lateral;r.position.set(p.x,(model.terrain?roadSample(model,p.x,p.z).height:p.y)+.43,p.z);if(i===0){lead.current.copy(r.position);const progress=u.toFixed(6),line=lateral.toFixed(4);if(gl.domElement.dataset.carProgress!==progress)gl.domElement.dataset.carProgress=progress;if(gl.domElement.dataset.carLateral!==line)gl.domElement.dataset.carLateral=line;}euler.set(-Math.atan2(t.y,Math.hypot(t.x,t.z)),Math.atan2(t.x,t.z),0,'YXZ');q.setFromEuler(euler);if(snapHeading.current)r.quaternion.copy(q);else if(playing)r.quaternion.slerp(q,1-Math.exp(-Math.min(delta,.05)*18));if(i===0){const heading=r.quaternion.toArray().map(n=>n.toFixed(6)).join(',');if(gl.domElement.dataset.carHeading!==heading)gl.domElement.dataset.carHeading=heading;}if(playing)wheels.current[i]?.children.forEach(w=>w.rotation.x-=field.current.travel[i]*model.length/.36);});snapHeading.current=false;if(playing)invalidate();});
 return <>{fieldColors.map((c,i)=><group key={i} ref={r=>{refs.current[i]=r;}}><FormulaCar color={c} compact={i>=4} wheels={r=>{wheels.current[i]=r;}}/></group>)}</>;
}
function Rig({lighting,viewInsets,model,selection,mode,preview,interactivePreview,autoRotate,playing,visible,reset,cameraControls,onZoomLimitsChange,following,onManualLook,lead}:Props&{lead:RefObject<T.Vector3>}){
 const previewReset=useRef(reset),previewMode=useRef<string|null>(null),zoom=useRef<LensMotion|null>(null),orbitZoom=useRef<OrbitMotion|null>(null),zoomOffset=useRef(new T.Vector3());
 const seatContext=useRef<{initialized:boolean;mode:Mode;reset:number;width:number;height:number;direction:SeatLook}>({initialized:false,mode,reset,width:0,height:0,direction:'left'});
 const topInset=mode==='seat'?0:viewInsets?.top,bottomInset=mode==='seat'?0:viewInsets?.bottom;
 const orbit=useRef({time:0,eye:new T.Vector3(),target:new T.Vector3()});
 const {camera,gl,invalidate,size,scene}=useThree(),control=useRef<OrbitControls|null>(null),tr=useRef<{p:T.Vector3;t:T.Vector3;started:number;duration:number;fromFov:number;toFov:number;fromOffset:number;toOffset:number;toNear:number;toFar:number;from:T.Vector3;fromT:T.Vector3}|null>(null),target=useRef(new T.Vector3()),lookGoal=useRef<T.Vector3|null>(null);
 useDoubleTapFocus(!preview&&mode!=='seat',12,(eye,look)=>{
  lookGoal.current=null;restoreOrbitBounds(control.current,orbitZoom.current);orbitZoom.current=null;gl.domElement.dataset.zoomState='ready';const lens=camera as T.PerspectiveCamera;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){camera.position.copy(eye);target.current.copy(look);control.current?.target.copy(look);camera.lookAt(look);tr.current=null;}
  else tr.current={p:eye,t:look,from:camera.position.clone(),fromT:control.current?.target.clone()??target.current.clone(),started:performance.now(),duration:.65,fromFov:lens.fov,toFov:lens.fov,fromOffset:cameraViewOffset(lens),toOffset:cameraViewOffset(lens),toNear:lens.near,toFar:lens.far};
  gl.domElement.dataset.modelReady=matchMedia('(prefers-reduced-motion: reduce)').matches?'true':'moving';
  invalidate();
 });
 useEffect(()=>{const c=new OrbitControls(camera,gl.domElement);c.enablePan=false;c.enableDamping=!matchMedia('(prefers-reduced-motion: reduce)').matches;c.dampingFactor=.09;c.minDistance=12;c.maxDistance=3000;c.maxPolarAngle=Math.PI*.495;control.current=c;const change=()=>invalidate(),start=()=>{tr.current=null;restoreOrbitBounds(control.current,orbitZoom.current);orbitZoom.current=null;gl.domElement.dataset.zoomState='ready';gl.domElement.dataset.modelReady='true';};c.addEventListener('change',change);c.addEventListener('start',start);return()=>{c.dispose();control.current=null;};},[camera,gl,invalidate]);
 useEffect(()=>{
  const previous=seatContext.current;
  // A seat-to-seat comparison retains its lens; reset and viewport changes restore the default.
  const preserveLens=previous.initialized&&previous.mode==='seat'&&mode==='seat'&&previous.reset===reset&&previous.width===size.width&&previous.height===size.height;
  const preservedFov=zoom.current?.target??tr.current?.toFov??(camera as T.PerspectiveCamera).fov;
  if(previous.mode!==mode||previous.reset!==reset)previous.direction='left';
  Object.assign(previous,{initialized:true,mode,reset,width:size.width,height:size.height});
  lookGoal.current=null;zoom.current=null;restoreOrbitBounds(control.current,orbitZoom.current);orbitZoom.current=null;gl.domElement.dataset.zoomState='ready';
  const bank=model.banks.find(b=>b.id===selection.bank)!,p=modelPosition(model,selection);let position:T.Vector3,look:T.Vector3;
  if(mode==='seat'){position=new T.Vector3(p[0],p[1]+1.15,p[2]);look=new T.Vector3(...seatStudy(model,selection,seatContext.current.direction).target);if(preview){const direction=look.clone().sub(position);look.set(...seatedLookTarget(position,Math.atan2(direction.x,direction.z)+.18,Math.min(Math.atan2(direction.y,90),-.13)));}}
  else if(mode==='stand'){const top=topInset??Math.min(size.height*.5,size.width<760?250:220),bottom=bottomInset??110,fraction=Math.max(.2,1-(top+bottom)/size.height)*.95,view=bankOverviewCamera(model,bank,size.width/size.height,fraction);position=new T.Vector3(...view.eye);look=new T.Vector3(...view.target);}
  else {const top=preview?0:(topInset??Math.min(size.height*.35,size.width<760?250:220)),bottom=preview?0:(bottomInset??110),fraction=preview?.84:Math.max(.2,1-(top+bottom)/size.height)*.95,overview=preview?circuitPreviewCamera(model,size.width/size.height):circuitOverviewCamera(model,size.width/size.height,fraction);position=new T.Vector3(...overview.eye);look=new T.Vector3(...overview.target);}
  if(scene.fog instanceof T.Fog){const d=position.distanceTo(look);scene.fog.near=mode==='circuit'?d+1000:1000;scene.fog.far=mode==='circuit'?d+3000:4500;}
  const lens=camera as T.PerspectiveCamera,fromNear=lens.near,fromFar=lens.far,toNear=mode==='circuit'?10:mode==='stand'?.5:.15,toFar=mode==='circuit'?Math.max(6500,position.distanceTo(look)+4000):6500;
  const c=control.current;if(c){c.enabled=true;c.minDistance=mode==='seat'?.1:12;c.maxDistance=mode==='circuit'?Math.max(3000,position.distanceTo(look)*1.4):3000;c.enableZoom=mode!=='seat';}
  const fromFov=lens.fov,fromOffset=cameraViewOffset(lens),toFov=mode==='seat'?(preserveLens?preservedFov:size.width<size.height?(preview?78:90):70):45;
  const top=topInset??Math.min(size.height*(mode==='stand'?.5:.35),size.width<760?250:220),bottom=bottomInset??110,toOffset=mode!=='seat'&&!preview?(bottom-top)/(2*size.height):0;
  onZoomLimitsChange(toFov>35,toFov<105);
  orbit.current={time:0,eye:position.clone(),target:look.clone()};
  const previewKey=mode==='circuit'?mode:`${mode}:${selection.bank}`,previewSwitch=preview&&previewMode.current!==null&&previewMode.current!==previewKey,replay=Boolean(preview&&interactivePreview&&previewMode.current!==null&&previewReset.current!==reset);previewReset.current=reset;previewMode.current=previewKey;
  if((preview&&!previewSwitch&&!replay)||window.matchMedia('(prefers-reduced-motion: reduce)').matches){lens.near=toNear;lens.far=toFar;applyCameraProjection(lens,toFov,toOffset,size.width,size.height);camera.position.copy(position);target.current.copy(look);camera.lookAt(look);c?.target.copy(look);tr.current=null;gl.domElement.dataset.modelReady='true';}
  else{lens.near=Math.min(fromNear,toNear);lens.far=Math.max(fromFar,toFar);applyCameraProjection(lens,fromFov,fromOffset,size.width,size.height);tr.current={p:position,t:look,from:camera.position.clone(),fromT:target.current.clone(),started:performance.now(),duration:(previewSwitch||replay)?.9:flightDuration(camera.position.distanceTo(position)),fromFov,toFov,fromOffset,toOffset,toNear,toFar};gl.domElement.dataset.modelReady='moving';}
  invalidate();
 },[topInset,bottomInset,interactivePreview,model,selection.bank,selection.section,selection.row,selection.seat,mode,preview,reset,size.width,size.height,camera,gl,invalidate,scene,onZoomLimitsChange]);
 // An OS preference change must also finish a transition already in progress.
 useEffect(()=>{
  const preference=window.matchMedia('(prefers-reduced-motion: reduce)');
  const reduce=()=>{if(preference.matches&&orbitZoom.current){applyOrbitRadius(camera as T.PerspectiveCamera,target.current,orbitZoom.current.target,zoomOffset.current);restoreOrbitBounds(control.current,orbitZoom.current);orbitZoom.current=null;gl.domElement.dataset.zoomState='ready';invalidate();}if(preference.matches&&zoom.current){(camera as T.PerspectiveCamera).fov=zoom.current.target;(camera as T.PerspectiveCamera).updateProjectionMatrix();zoom.current=null;gl.domElement.dataset.seatFov=String((camera as T.PerspectiveCamera).fov);gl.domElement.dataset.zoomState='ready';invalidate();}if(control.current)control.current.enableDamping=!preference.matches;if(preference.matches&&lookGoal.current){target.current.copy(lookGoal.current);camera.lookAt(target.current);lookGoal.current=null;invalidate();}const t=tr.current;if(!preference.matches||!t)return;(camera as T.PerspectiveCamera).near=t.toNear;(camera as T.PerspectiveCamera).far=t.toFar;applyCameraProjection(camera as T.PerspectiveCamera,t.toFov,t.toOffset,size.width,size.height);gl.domElement.dataset.seatFov=String(t.toFov);camera.position.copy(t.p);target.current.copy(t.t);camera.lookAt(target.current);control.current?.target.copy(target.current);tr.current=null;gl.domElement.dataset.modelReady='true';invalidate();};
  preference.addEventListener('change',reduce);return()=>preference.removeEventListener('change',reduce);
 },[camera,gl,invalidate,size.width,size.height]);
 const requestZoom=useCallback((value:number)=>{const lens=camera as T.PerspectiveCamera,target=T.MathUtils.clamp(value,35,105);if(matchMedia('(prefers-reduced-motion: reduce)').matches){zoom.current=null;lens.fov=target;lens.updateProjectionMatrix();gl.domElement.dataset.seatFov=String(target);gl.domElement.dataset.zoomState='ready';}else{if(zoom.current)zoom.current.target=target;else zoom.current={target,at:performance.now()};gl.domElement.dataset.zoomState='moving';}onZoomLimitsChange(target>35,target<105);invalidate();},[camera,gl,invalidate,onZoomLimitsChange]);
 const requestOrbitZoom=useCallback((factor:number)=>{
  const c=control.current;if(!c)return;tr.current=null;gl.domElement.dataset.modelReady='true';
  const motion=orbitZoomRequest(c,camera.position.distanceTo(c.target),orbitZoom.current,factor,performance.now()),radius=motion.target;
  if(matchMedia('(prefers-reduced-motion: reduce)').matches){applyOrbitRadius(camera as T.PerspectiveCamera,c.target,radius,zoomOffset.current);restoreOrbitBounds(c,motion);restoreOrbitBounds(control.current,orbitZoom.current);orbitZoom.current=null;c.update();gl.domElement.dataset.zoomState='ready';}
  else{orbitZoom.current=motion;gl.domElement.dataset.zoomState='moving';}invalidate();
 },[camera,gl,invalidate]);
 useEffect(()=>{if(!interactivePreview)return;const element=gl.domElement,handler=(event:Event)=>requestOrbitZoom((event as CustomEvent<number>).detail>0?1.18:.85);element.addEventListener('previewzoom',handler);return()=>element.removeEventListener('previewzoom',handler);},[interactivePreview,gl,requestOrbitZoom]);
 useEffect(()=>{if(mode==='seat'||preview)return;return bindOrbitWheel(gl.domElement,requestOrbitZoom);},[mode,preview,gl,requestOrbitZoom]);
 const finishArrival=useCallback((preserveDirection=false)=>{if(!preserveDirection)seatContext.current.direction='left';onManualLook(preserveDirection);const flight=tr.current;if(flight){zoom.current=null;(camera as T.PerspectiveCamera).near=flight.toNear;(camera as T.PerspectiveCamera).far=flight.toFar;applyCameraProjection(camera as T.PerspectiveCamera,flight.toFov,flight.toOffset,size.width,size.height);settleCamera(camera as T.PerspectiveCamera,target.current,flight.p,flight.t,flight.toFov);control.current?.target.copy(flight.t);gl.domElement.dataset.seatFov=String(flight.toFov);onZoomLimitsChange(flight.toFov>35,flight.toFov<105);invalidate();}tr.current=null;if(!preserveDirection)lookGoal.current=null;gl.domElement.dataset.modelReady='true';},[onManualLook,camera,gl,invalidate,onZoomLimitsChange,size.width,size.height]);
 // Zoom updates the lens only, preserving the selected eye position and look direction.
 useEffect(()=>{
  if(mode!=='seat'){cameraControls.current=null;return;}
  const lens=camera as T.PerspectiveCamera,apply=(delta:number,absolute?:number)=>{finishArrival(true);requestZoom(absolute??(zoom.current?.target??lens.fov)+delta);};
  cameraControls.current={zoomIn:()=>apply(-10),zoomOut:()=>apply(10),resetZoom:()=>apply(0,size.width<size.height?(preview?78:90):70),lookAt:direction=>{finishArrival(true);seatContext.current.direction=direction;const desired=new T.Vector3(...seatStudy(model,selection,direction).target);if(matchMedia('(prefers-reduced-motion: reduce)').matches){target.current.copy(desired);camera.lookAt(target.current);}else lookGoal.current=desired;invalidate();}};
  return()=>{cameraControls.current=null;};
 },[mode,model,selection,camera,gl,invalidate,size.width,size.height,cameraControls,onZoomLimitsChange,finishArrival,requestZoom]);
 // In seated mode orbit around the eye position, never move the camera through the stands.
 useEffect(()=>{if(mode!=='seat'||preview)return;const c=control.current;if(c)c.enabled=false;
  return attachSeatedPointerControls(gl.domElement,camera as T.PerspectiveCamera,{
   onStart:()=>finishArrival(true),
   onLook:(yaw,pitch)=>{seatContext.current.direction='left';onManualLook();const desired=new T.Vector3(...seatedLookTarget(camera.position,yaw,pitch));if(matchMedia('(prefers-reduced-motion: reduce)').matches){target.current.copy(desired);camera.lookAt(target.current);}else lookGoal.current=desired;},
   requestZoom,readZoom:()=>zoom.current?.target??(camera as T.PerspectiveCamera).fov,invalidate,
  });
 },[mode,preview,selection.bank,selection.section,selection.row,selection.seat,reset,model,camera,gl,invalidate,onZoomLimitsChange,onManualLook,finishArrival,requestZoom]);

 usePreviewKeyboardOrbit(Boolean(interactivePreview),control,reset,()=>{tr.current=null;gl.domElement.dataset.modelReady='true';},`${mode}:${selection.bank}`);
 function report(){if(scene.fog instanceof T.FogExp2){scene.fog.density=subjectFogDensity(lighting?.period??(model.appearance==='day'?'day':'night'),mode,camera.position.distanceTo(target.current));const value=String(scene.fog.density);if(gl.domElement.dataset.subjectFogDensity!==value)gl.domElement.dataset.subjectFogDensity=value;}reportCameraMotion(camera as T.PerspectiveCamera,target.current,gl.domElement.dataset);}
 useFrame((_,delta)=>{const lens=camera as T.PerspectiveCamera;const t=tr.current;if(!t){if(zoom.current){if(!advanceLens(lens,zoom.current,performance.now())){zoom.current=null;gl.domElement.dataset.zoomState='ready';}invalidate();}if(preview&&autoRotate&&playing&&visible){const o=orbit.current;o.time+=Math.min(delta,.05);camera.position.copy(o.eye).sub(o.target).applyAxisAngle(T.Object3D.DEFAULT_UP,Math.sin(o.time*.22)*.12).add(o.target);gl.domElement.dataset.previewOrbit=String(o.time);invalidate();}if(orbitZoom.current){if(!advanceOrbit(lens,target.current,orbitZoom.current,performance.now(),zoomOffset.current)){restoreOrbitBounds(control.current,orbitZoom.current);orbitZoom.current=null;gl.domElement.dataset.zoomState='ready';}invalidate();}if(mode!=='seat')control.current?.update();const goal=lookGoal.current;if(goal&&mode==='seat'){target.current.lerp(goal,1-Math.exp(-Math.min(delta,.05)*18));if(target.current.distanceTo(goal)<.01){target.current.copy(goal);lookGoal.current=null;}camera.lookAt(target.current);invalidate();}else if(following&&mode==='seat'){target.current.lerp(lead.current,1-Math.exp(-Math.min(Math.max(delta,0),.05)*5));camera.lookAt(target.current);invalidate();}report();return;}const f=flightProgress(t.started,performance.now(),t.duration),e=sampleFlight(t.from,t.p,t.fromT,t.t,f,camera.position,target.current);applyCameraProjection(lens,T.MathUtils.lerp(t.fromFov,t.toFov,e),T.MathUtils.lerp(t.fromOffset,t.toOffset,e),size.width,size.height);camera.lookAt(target.current);control.current?.target.copy(target.current);if(f===1){lens.near=t.toNear;lens.far=t.toFar;lens.updateProjectionMatrix();tr.current=null;gl.domElement.dataset.modelReady='true';}report();invalidate();});
 return null;
}
function Lighting({model,selection,mode,shadowSize,lighting}:{model:CircuitModel;selection:ModelPosition;mode:Mode;shadowSize:number;lighting?:RaceLighting}){
 const period=lighting?.period??'night',balance=standLightBalance(period,mode==='circuit');
 const light=useRef<T.DirectionalLight>(null),{invalidate,gl}=useThree();
 const p=modelPosition(model,selection),bank=model.banks.find(b=>b.id===selection.bank)!;
 const target=useMemo(()=>new T.Object3D(),[]);
 const forward=bankFrame(model,bank).forward;
 const span=mode==='circuit'?250:mode==='seat'?22:Math.max(45,Math.min(150,bank.width*.65));
 useEffect(()=>{light.current?.shadow.camera.updateProjectionMatrix();gl.domElement.dataset.lightBalance=period;gl.domElement.dataset.shadowSpan=String(span);invalidate();},[span,period,gl,invalidate]);
 target.position.set(p[0],p[1],p[2]);target.updateMatrixWorld();
 return <><primitive object={target}/>
  <ambientLight intensity={balance.ambient}/>
  <directionalLight target={target} position={[p[0]+forward[0]*45+forward[1]*20,p[1]+28,p[2]+forward[1]*45-forward[0]*20]} intensity={balance.fill} color={period==='day'?'#dce8ff':'#f0eee6'}/>
  <hemisphereLight args={period==='day'?['#deedff','#4b5142',balance.hemisphere]:['#c9d9f5','#252225',balance.hemisphere]}/>
  <directionalLight ref={light} target={target} position={lighting&&lighting.period!=='night'?[p[0]+lighting.sun[0]*160,p[1]+Math.max(5,lighting.sun[1]*160),p[2]+lighting.sun[2]*160]:[p[0]-60,p[1]+130,p[2]+50]} intensity={balance.key} color={period==='day'?'#fff4de':period==='dusk'?'#ffd2a1':'#deeaff'} castShadow shadow-mapSize={[shadowSize,shadowSize]} shadow-camera-left={-span} shadow-camera-right={span} shadow-camera-top={span} shadow-camera-bottom={-span} shadow-camera-far={350} shadow-bias={-.00012} shadow-normalBias={.008}/>
 </>;
}
function Finish({bloom,occlusion,portable}:{bloom:boolean;occlusion:boolean;portable:boolean}){const {gl,scene,camera,size,viewport}=useThree();const {composer,fxaa}=useMemo(()=>{const target=presentationTarget(gl,portable),c=new EffectComposer(gl,target);c.addPass(new RenderPass(scene,camera));if(occlusion){const ao=new GTAOPass(scene,camera,size.width,size.height);ao.updateGtaoMaterial({radius:.7,thickness:.35,samples:8,distanceFallOff:1.4});ao.blendIntensity=.42;c.addPass(ao);}if(bloom)c.addPass(new UnrealBloomPass(new T.Vector2(size.width,size.height),.18,.35,1.3));const fxaa=presentationOutput(c,target.samples);return {composer:c,fxaa};},[gl,scene,camera,bloom,occlusion,portable]);useLayoutEffect(()=>{composer.setPixelRatio(viewport.dpr);composer.setSize(size.width,size.height);fxaa?.uniforms.resolution.value.set(1/composer.readBuffer.width,1/composer.readBuffer.height);gl.domElement.dataset.postWidth=String(composer.readBuffer.width);gl.domElement.dataset.postHeight=String(composer.readBuffer.height);},[composer,fxaa,size.width,size.height,viewport.dpr,gl]);useEffect(()=>()=>{composer.passes.forEach(pass=>pass.dispose());composer.dispose();},[composer]);useFrame((_,delta)=>composer.render(delta),1);return null;}
function Watch({onUnavailable,onReady}:{onUnavailable:Props['onUnavailable'];onReady:()=>void}){const {gl}=useThree();const done=useRef(false);useFrame(()=>{if(!done.current){done.current=true;gl.domElement.dataset.geometryReady='true';onReady();}});useEffect(()=>{const loss=(e:Event)=>{e.preventDefault();onUnavailable();};gl.domElement.addEventListener('webglcontextlost',loss);return()=>gl.domElement.removeEventListener('webglcontextlost',loss);},[gl,onUnavailable]);return null;}
class Boundary extends Component<{children:ReactNode;onUnavailable:()=>void},{failed:boolean}>{state={failed:false};static getDerivedStateFromError(){return {failed:true};}componentDidCatch(){this.props.onUnavailable();}render(){return this.state.failed?null:this.props.children;}}
export default function CircuitSeatingScene(input:Props){const lighting=input.lighting??raceLighting({season:input.model.season,slug:input.model.id},input.model.appearance==='day'?'day':undefined),model=input.model,props={...input,model,lighting};const lead=useRef(new T.Vector3()),quality=useSceneQuality();return <Boundary onUnavailable={props.onUnavailable}><Canvas frameloop={props.visible===false?'never':'demand'} shadows dpr={quality.dpr} camera={{position:[900,1500,1350],near:.15,far:6500,fov:45}} gl={{antialias:true,powerPreference:'high-performance'}}><ShaderGuard onUnavailable={props.onUnavailable}/><color attach="background" args={[lighting.period==='day'?'#bfd7e7':'#111b2c']}/><fogExp2 attach="fog" args={[lighting.period==='day'?'#bac7ce':lighting.period==='dusk'?'#a58c79':'#182130',props.mode==='circuit'?.00008:lighting.period==='day'?.00035:.0011]}/><Suspense fallback={null}><VenueEnvironment day={lighting.period!=='night'} light={lighting}/><Lighting {...props} shadowSize={quality.shadowSize}/><Context {...props}/>{props.model.appearance==='day'&&<CircuitPark model={props.model} motion={props.playing&&props.visible!==false}/>}<Track model={props.model}/><TracksideFence model={props.model}/>{props.model.banks.map(bank=><Bank lighting={lighting} key={bank.id} bank={bank} model={props.model} selection={props.selection} onSelect={props.onSelect} roofs={props.roofs} preview={Boolean(props.preview)} detail={props.mode!=='circuit'}/>)}<DemoCars model={props.model} playing={props.playing} selection={props.selection} speed={props.speed} pass={props.pass} lead={lead}/><Watch onUnavailable={props.onUnavailable} onReady={props.onReady}/></Suspense><Rig {...props} lead={lead}/>{props.markerLayer&&<BankSceneMarkers model={props.model} selection={props.selection} mode={props.mode} ready={Boolean(props.markersReady)} layer={props.markerLayer}/>}<Finish portable={quality.portable} bloom={!quality.portable&&!props.preview} occlusion={!quality.portable&&!props.preview&&props.mode!=='circuit'}/></Canvas></Boundary>;}
