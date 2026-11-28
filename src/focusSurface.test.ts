import test from 'node:test';import assert from 'node:assert/strict';
import {BackSide,BoxGeometry,Group,Mesh,MeshBasicMaterial,PerspectiveCamera,PlaneGeometry,Raycaster,Scene,Vector2,Vector3} from 'three';
import {Sky} from 'three/examples/jsm/objects/Sky.js';
import {isFocusSurface,withinCameraClip} from './focusSurface';

test('atmospheric sky cannot become a focus destination through empty space',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(45,1,.1,6500),sky=new Sky();sky.scale.setScalar(30000);sky.userData.focusable=false;scene.add(sky);scene.updateMatrixWorld();camera.updateMatrixWorld();
 const ray=new Raycaster();ray.setFromCamera(new Vector2(0,.8),camera);
 assert(ray.intersectObjects(scene.children,true).length>0,'Sky geometry would have been hit without the filter');
 assert.equal(ray.intersectObjects(scene.children,true).find(isFocusSurface),undefined);
 sky.geometry.dispose();sky.material.dispose();
});
test('effects and hidden ancestors do not occlude a real focus surface',()=>{
 const scene=new Scene(),camera=new PerspectiveCamera(45,1,.1,100),geometry=new PlaneGeometry(8,8),material=new MeshBasicMaterial({side:BackSide}),surface=new Mesh(geometry,material);surface.position.z=-12;surface.rotation.y=Math.PI;scene.add(surface);
 const effects=new Group();effects.userData.focusable=false;const beam=new Mesh(geometry,material);beam.position.z=-2;beam.rotation.y=Math.PI;effects.add(beam);scene.add(effects);scene.updateMatrixWorld();camera.updateMatrixWorld();
 const ray=new Raycaster();ray.setFromCamera(new Vector2(),camera);assert.equal(ray.intersectObjects(scene.children,true).find(isFocusSurface)?.object,surface);
 effects.userData.focusable=true;effects.visible=false;assert.equal(ray.intersectObjects(scene.children,true).find(isFocusSurface)?.object,surface);
 effects.visible=true;ray.far=1;assert.equal(ray.intersectObjects(scene.children,true).find(isFocusSurface),undefined);
 geometry.dispose();material.dispose();
});
test('focus uses the intersected material, including hidden faces and transparent panels',()=>{
 const geometry=new BoxGeometry(),hidden=new MeshBasicMaterial({visible:false}),visible=new MeshBasicMaterial(),mesh=new Mesh(geometry,[hidden,visible]);
 const hit={object:mesh,distance:1,point:mesh.position,face:{a:0,b:1,c:2,normal:mesh.position,materialIndex:0}};
 assert.equal(isFocusSurface(hit),false);hit.face.materialIndex=1;assert.equal(isFocusSurface(hit),true);
 visible.transparent=true;visible.opacity=0;assert.equal(isFocusSurface(hit),false);
 visible.opacity=.4;assert.equal(isFocusSurface(hit),true);geometry.dispose();hidden.dispose();visible.dispose();
});

test('visible off-axis geometry is retained while camera-depth clipping rejects hidden ranges',()=>{
 const camera=new PerspectiveCamera(45,1,.1,100),geometry=new PlaneGeometry(1,1),material=new MeshBasicMaterial(),surface=new Mesh(geometry,material);
 surface.position.set(35,0,-95);surface.updateMatrixWorld();camera.updateMatrixWorld();
 const projected=surface.position.clone().project(camera);assert(Math.abs(projected.x)<1&&Math.abs(projected.z)<1);
 const ray=new Raycaster();ray.setFromCamera(new Vector2(projected.x,projected.y),camera);ray.far=camera.far;
 assert.equal(ray.intersectObject(surface).length,0,'Radial far distance incorrectly discards this visible surface');
 ray.far=Infinity;const hit=ray.intersectObject(surface).find(hit=>isFocusSurface(hit)&&withinCameraClip(hit.point,camera));assert.equal(hit?.object,surface);
 assert.equal(withinCameraClip(new Vector3(0,0,-101),camera),false);assert.equal(withinCameraClip(new Vector3(0,0,-.05),camera),false);
 camera.position.set(8,3,40);camera.rotation.y=.5;camera.updateMatrixWorld();
 assert.equal(withinCameraClip(new Vector3(35,0,-95).applyMatrix4(camera.matrixWorld),camera),true);
 assert.equal(withinCameraClip(new Vector3(0,0,-101).applyMatrix4(camera.matrixWorld),camera),false);
 geometry.dispose();material.dispose();
});
