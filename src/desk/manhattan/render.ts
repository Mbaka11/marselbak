import * as T from "three";
import { buildCity } from "./city";
import { buildShops } from "./shops";
import { pavement } from "./pavement";
import { props } from "./props";
import { atmosphere } from "./weather";
import { traffic } from "./traffic";

// Keep all GPU resources scoped to a single trip through the window.
function release(root:T.Scene) {
  const materials = new Set<T.Material>();
  const textures = new Set<T.Texture>();
  const geometries = new Set<T.BufferGeometry>();
  root.traverse(obj => {
    if (obj instanceof T.InstancedMesh) obj.dispose();
    if (obj instanceof T.Mesh || obj instanceof T.Line || obj instanceof T.Sprite) {
      geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
      for(const mat of mats) materials.add(mat);
    }
  });
  for (const mat of materials) {
    for(const value of Object.values(mat)) if(value instanceof T.Texture) textures.add(value);
    if(mat instanceof T.ShaderMaterial) {
      for(const {value} of Object.values(mat.uniforms))
        if(value instanceof T.Texture && !value.isRenderTargetTexture) textures.add(value);
    }
    mat.dispose();
  }
  textures.forEach(t=>t.dispose());
  geometries.forEach(g=>g.dispose());
  root.clear();
}

export function streetRenderer(canvas:HTMLCanvasElement) {
  const renderer = new T.WebGLRenderer({canvas, antialias:devicePixelRatio<=1, alpha:false, powerPreference:"high-performance"});
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(63,1,.065,250);
  camera.rotation.order="YXZ";
  const mirror = new T.PerspectiveCamera();
  const target = new T.WebGLRenderTarget(2,2);
  const {ground,uniforms} = pavement(target.texture);
  scene.add(ground);
  const fog = new T.FogExp2(0x443e61,.013);
  uniforms.fog.value.copy(fog.color);
  uniforms.density.value=fog.density;
  scene.fog=fog;
  const key=new T.DirectionalLight(0xffdecc,.9);
  key.position.set(15,28,-11);
  scene.add(key,new T.HemisphereLight(0xffeeed,0x8c789d,1.5));
  const weather=atmosphere(scene);
  const drive=traffic(scene);
  buildShops(scene);
  props(scene);
  buildCity(scene);
  scene.updateMatrixWorld();
  // Avoid recomputing fixed transforms twice for every reflection.
  scene.traverse(obj=>{
    if(obj instanceof T.Mesh && obj.parent===scene) obj.matrixAutoUpdate=false;
  });

  let pixelScale=1, changed=true;
  let w=0,h=0;
  function resize() {
    w=Math.max(1,canvas.clientWidth);
    h=Math.max(1,canvas.clientHeight);
    const ratio=Math.min(devicePixelRatio,1.75,Math.sqrt(1843200/(w*h)))*pixelScale;
    renderer.setSize(Math.round(w*ratio),Math.round(h*ratio),false);
    target.setSize(Math.max(2,Math.round(canvas.width*.46)), Math.max(2,Math.round(canvas.height*.46)));
    uniforms.size.value.set(canvas.width,canvas.height);
    camera.aspect=w/h;
    camera.fov=T.MathUtils.clamp(76-camera.aspect*9,56,73);
    camera.updateProjectionMatrix();
    changed=true;
  }
  resize();
  let elapsed=0,frames=0;
  function adapt(dt:number) {
    elapsed+=dt;frames++;
    if (elapsed<1.6) return;
    const fps=frames/elapsed;
    const scale=fps<32?Math.max(.59,pixelScale-.15):fps>54?Math.min(1,pixelScale+.07):pixelScale;
    if(scale!==pixelScale) {pixelScale=scale;resize()}
    elapsed=0;frames=0;
  }
  let lastReflection = -100;
  const lastPosition=new T.Vector3();
  const lastRotation=new T.Quaternion();
  function paint(time:number,still:boolean) {
    weather.update(time,still);
    drive(time);
    uniforms.time.value=time;
    // Half-rate reflections when stationary. Moving the camera always updates
    // them in the same frame so a puddle never lags behind its storefront.
    if(changed || time-lastReflection>.065 || !camera.position.equals(lastPosition) || !camera.quaternion.equals(lastRotation)) {
      lastPosition.copy(camera.position);
      lastRotation.copy(camera.quaternion);
      lastReflection=time;changed=false;
      mirror.copy(camera);
      mirror.position.y=-.28-camera.position.y;
      mirror.rotation.x=-camera.rotation.x;
      ground.visible=false;
      weather.rain.visible=false;
      renderer.setRenderTarget(target);
      renderer.render(scene,mirror);
      renderer.setRenderTarget(null);
      ground.visible=true;
      weather.rain.visible=!still;
    }
    renderer.render(scene,camera);
  }

  function dispose(){
    release(scene);
    target.dispose();
    renderer.dispose();
    if (canvas.isConnected && !renderer.getContext().isContextLost()) renderer.forceContextLoss();
  }
  return {camera,resize,paint,dispose,adapt};
}
