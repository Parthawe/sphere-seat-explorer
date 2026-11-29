import {writeFileSync} from 'node:fs';
import {circuitModels,modelPosition,closestTrack} from '../src/circuitSeating';
const entries=[];
for(const model of Object.values(circuitModels))for(const bank of model.banks){
 let minimum=Infinity,samples=0;const sections=[...new Set([1,Math.ceil(bank.sections/2),bank.sections])];
 for(const section of sections)for(let row=1;row<=bank.rows;row++)for(const seat of [...new Set([1,Math.ceil(bank.seats/2),bank.seats])]){const position=modelPosition(model,{bank:bank.id,section,row,seat}),nearest=closestTrack(model,[position[0],position[2]]),distance=Math.hypot(position[0]-nearest[0],position[2]-nearest[1]);if(!Number.isFinite(distance))throw Error(`Invalid position: ${model.id}/${bank.id}`);minimum=Math.min(minimum,distance);samples++;}
 const source=new URL(bank.source);if(source.protocol!=='https:')throw Error(`Unsafe source: ${model.id}/${bank.id}`);
 const footprintPresent=Boolean(bank.footprint&&model.features.some(feature=>feature.id===bank.footprint));
 if(bank.footprint&&!footprintPresent)throw Error(`Missing source footprint: ${model.id}/${bank.id}`);
 entries.push({season:model.season,race:model.id,bank:bank.id,name:bank.name,source:bank.source,envelope:footprintPresent?'explicit-source-footprint':'no-explicit-footprint-id',locationEvidence:bank.confidence,sampledPositions:samples,minimumSampledTrackCentreDistanceMetres:+minimum.toFixed(2),roadConflict:minimum<7,seatSurvey:false});
}
const output={checkedAt:new Date().toISOString(),method:'Three representative sections; all modeled rows; first, middle and last positions. Horizontal distance to source centerline; nominal rendered road half-width 7 m. This sampling does not certify all positions, event boundaries, vertical clearance, obstructions or sightlines.',models:Object.keys(circuitModels).length,banks:entries.length,conflicts:entries.filter(entry=>entry.roadConflict).length,entries};
writeFileSync('research/model-geometry-audit.json',JSON.stringify(output,null,2)+'\n');console.log(JSON.stringify({models:output.models,banks:output.banks,conflicts:output.conflicts,sampledPositions:entries.reduce((sum,entry)=>sum+entry.sampledPositions,0)}));if(output.conflicts)process.exitCode=1;
