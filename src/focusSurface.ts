import {Mesh,type Intersection,type Object3D} from 'three';

/** Render-only atmosphere and hidden geometry must never become camera destinations. */
export function isFocusSurface(hit:Intersection<Object3D>):boolean{
 const object=hit.object;
 if(!(object instanceof Mesh))return false;
 for(let ancestor:Object3D|null=object;ancestor;ancestor=ancestor.parent){
  if(!ancestor.visible||ancestor.userData.focusable===false)return false;
 }
 // A multi-material mesh may have a hidden face beside visible faces.
 const material=Array.isArray(object.material)?object.material[hit.face?.materialIndex??0]:object.material;
 return Boolean(material?.visible&&(!material.transparent||material.opacity>0));
}
