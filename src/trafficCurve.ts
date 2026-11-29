import type {Curve,Vector3} from 'three';
const wrap=(u:number)=>(u%1+1)%1;
/** A central chord sees both sides of a closed lap, including a polygonal seam. */
export function closedTrafficTangent(path:Curve<Vector3>,u:number,out:Vector3,before:Vector3,after:Vector3){
 path.getPointAt(wrap(u-.0015),before);path.getPointAt(wrap(u+.0015),after);out.copy(after).sub(before);
 return out.lengthSq()>1e-16?out.normalize():path.getTangentAt(wrap(u),out);
}
