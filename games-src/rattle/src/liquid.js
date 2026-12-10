// Experimental liquid: GPU shallow water (virtual pipes), adapted from Flood your town's Sim.
// Extras for Rattle: the floor is flat, tilting adds a sideways pull, objects push the water
// around, and a tiny probe pass reads the depth under each object (for buoyancy) as 8-bit pixels.
import * as THREE from 'three';

const VS_Q = 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const NOBJ = 16, NPROBE = 40;

export class Liquid {
  constructor(renderer, scene, W, H, D) {
    const gl = renderer.getContext();
    if (!renderer.capabilities.isWebGL2) throw new Error('needs WebGL2');
    this.type = gl.getExtension('EXT_color_buffer_float') ? THREE.FloatType : (gl.getExtension('EXT_color_buffer_half_float') ? THREE.HalfFloatType : null);
    if (!this.type) throw new Error('no float render targets');
    this.r = renderer; this.scene = scene; this.amt = 0.5; this.kickV = new THREE.Vector2(); this.look = null;
    this.probeBuf = new Uint8Array(NPROBE * 4); this.depths = new Float32Array(NPROBE).fill(0.5);
    this.qcam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.qscene = new THREE.Scene(); this.qscene.add(this.quad);
    this.build(W, H, D);
  }
  build(W, H, D) {
    this.W = W; this.H = H; this.D = D;
    const l = Math.max(W, H) / 150; this.l = l;
    const Nx = this.Nx = Math.max(8, Math.round(W / l)), Ny = this.Ny = Math.max(8, Math.round(H / l));
    const opt = { type: this.type, format: THREE.RGBAFormat, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false };
    this.Wt = [new THREE.WebGLRenderTarget(Nx, Ny, opt), new THREE.WebGLRenderTarget(Nx, Ny, opt)];
    this.F = [new THREE.WebGLRenderTarget(Nx, Ny, opt), new THREE.WebGLRenderTarget(Nx, Ny, opt)];
    this.P = new THREE.WebGLRenderTarget(NPROBE, 1, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, depthBuffer: false });
    const px = { value: new THREE.Vector2(1 / Nx, 1 / Ny) }, size = { value: new THREE.Vector2(W, H) };
    this.objP = Array.from({ length: NOBJ }, () => new THREE.Vector4());
    this.objV = Array.from({ length: NOBJ }, () => new THREE.Vector2());
    this.flux = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, tF: { value: null }, px, dt: { value: 0.001 }, l: { value: l }, gz: { value: 100 }, gl: { value: new THREE.Vector2() }, damp: { value: 0.997 }, A: { value: l * l } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW,tF; uniform vec2 px,gl; uniform float dt,l,gz,damp,A; varying vec2 vUv;
        float Hh(vec2 uv){ return texture2D(tW,uv).r; }
        void main(){ float h=texture2D(tW,vUv).r; vec4 f=texture2D(tF,vUv);
          vec4 hn=vec4(Hh(vUv-vec2(px.x,0.)),Hh(vUv+vec2(px.x,0.)),Hh(vUv+vec2(0.,px.y)),Hh(vUv-vec2(0.,px.y)));
          vec4 lat=vec4(-gl.x,gl.x,gl.y,-gl.y)*l;
          f=max(vec4(0.),f*damp+dt*l*(gz*(h-hn)+lat));
          if(vUv.x<px.x) f.x=0.; if(vUv.x>1.-px.x) f.y=0.; if(vUv.y>1.-px.y) f.z=0.; if(vUv.y<px.y) f.w=0.;
          float s=f.x+f.y+f.z+f.w; float K=s>0.?min(1.,h*A/(s*dt)):0.; gl_FragColor=f*K; }`,
    });
    this.depth = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, tF: { value: null }, px, size, dt: { value: 0.001 }, A: { value: l * l }, D: { value: D }, objP: { value: this.objP }, objV: { value: this.objV }, nObj: { value: 0 } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW,tF; uniform vec2 px,size; uniform float dt,A,D; uniform vec4 objP[${NOBJ}]; uniform vec2 objV[${NOBJ}]; uniform int nObj; varying vec2 vUv;
        void main(){ vec4 w=texture2D(tW,vUv), f=texture2D(tF,vUv);
          float fl = vUv.x<px.x?0.:texture2D(tF,vUv-vec2(px.x,0.)).y;
          float fr = vUv.x>1.-px.x?0.:texture2D(tF,vUv+vec2(px.x,0.)).x;
          float fu = vUv.y>1.-px.y?0.:texture2D(tF,vUv+vec2(0.,px.y)).w;
          float fd = vUv.y<px.y?0.:texture2D(tF,vUv-vec2(0.,px.y)).z;
          float d = w.r + dt*((fl+fr+fu+fd)-(f.x+f.y+f.z+f.w))/A;
          vec2 P=(vUv-0.5)*size;
          for(int i=0;i<${NOBJ};i++){ if(i>=nObj) break; vec4 o=objP[i]; vec2 q=P-o.xy; float r=o.z; float g=exp(-0.5*dot(q,q)/(r*r));
            d += dt*0.9*o.w*dot(objV[i],q)/r*g; }
          d=clamp(d,0.,D);
          float sp=length(vec2(fl-f.x+f.y-fr, fd-f.w+f.z-fu))*0.5/(max(d,0.05)*sqrt(A));
          gl_FragColor=vec4(d,sp,0.,1.); }`,
    });
    this.fillMat = new THREE.ShaderMaterial({ uniforms: { v: { value: new THREE.Vector4() } }, vertexShader: VS_Q, fragmentShader: 'uniform vec4 v; void main(){ gl_FragColor=v; }' });
    this.probe = new THREE.ShaderMaterial({
      uniforms: { tW: { value: null }, pts: { value: Array.from({ length: NPROBE }, () => new THREE.Vector2()) } },
      vertexShader: VS_Q,
      fragmentShader: `uniform sampler2D tW; uniform vec2 pts[${NPROBE}]; varying vec2 vUv;
        void main(){ int i=int(gl_FragCoord.x); float d=clamp(texture2D(tW,pts[i]).r,0.,15.99)*16.; gl_FragColor=vec4(floor(d)/255.,fract(d),0.,1.); }`,
    });
    this.mkMesh();
    this.fill(this.amt);
  }
  mkMesh() {
    const g = new THREE.PlaneGeometry(this.W, this.H, this.Nx - 1, this.Ny - 1);
    const L = this.look || { sh: [0.42, 0.78, 0.95], dp: [0.05, 0.25, 0.5] };
    const mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false,
      uniforms: { tW: { value: this.Wt[0].texture }, px: { value: new THREE.Vector2(1 / this.Nx, 1 / this.Ny) }, l: { value: this.l }, sunDir: { value: new THREE.Vector3(-0.3, 0.4, 1).normalize() }, cS: { value: new THREE.Vector3(...L.sh) }, cD: { value: new THREE.Vector3(...L.dp) }, time: { value: 0 } },
      vertexShader: `uniform sampler2D tW; varying float vD; varying float vS; varying vec3 vP; varying vec2 vUv;
        void main(){ vUv=uv; vec4 w=texture2D(tW,uv); vD=w.r; vS=w.g; vec3 p=position; p.z = w.r>0.004? w.r : -0.05; vP=(modelMatrix*vec4(p,1.)).xyz; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`,
      fragmentShader: `uniform sampler2D tW; uniform vec2 px; uniform float l,time; uniform vec3 sunDir,cS,cD; varying float vD; varying float vS; varying vec3 vP; varying vec2 vUv;
        float Sf(vec2 uv,float h){ float d=texture2D(tW,uv).r; return d>0.004? d : h; }
        void main(){ if(vD<0.006) discard; float h=vP.z;
          float hl=Sf(vUv-vec2(px.x,0.),h), hr=Sf(vUv+vec2(px.x,0.),h), hu=Sf(vUv+vec2(0.,px.y),h), hd=Sf(vUv-vec2(0.,px.y),h);
          vec3 n=normalize(vec3(hl-hr, hd-hu, 2.*l));
          n=normalize(n+0.025*vec3(sin(vP.x*7.+time*2.1)+sin(vP.y*5.-time*1.7),cos(vP.y*6.+time*1.9)+cos(vP.x*4.-time*1.3),0.));
          vec3 V=normalize(cameraPosition-vP); float fres=0.03+0.97*pow(1.-max(dot(n,V),0.),5.);
          vec3 base=mix(cS,cD,1.-exp(-vD*1.6));
          float diff=max(dot(n,sunDir),0.); vec3 col=base*(0.55+0.55*diff);
          col=mix(col,vec3(0.75,0.85,0.95),fres*0.5);
          float spec=pow(max(dot(reflect(-sunDir,n),V),0.),120.)*1.4;
          float foam=smoothstep(5.,18.,vS)*0.35+(1.-smoothstep(0.006,0.04,vD))*0.25;
          col=mix(col,vec3(0.96),clamp(foam,0.,0.5))+spec;
          float a=0.12+0.6*(1.-exp(-vD*1.3)); a=clamp(max(a,fres*0.55)+foam*0.6+spec,0.12,0.82);
          gl_FragColor=vec4(col,a);
#include <colorspace_fragment>
        }`,
    });
    this.mesh = new THREE.Mesh(g, mat); this.mesh.renderOrder = 2; this.mesh.frustumCulled = false; this.scene.add(this.mesh);
  }
  setLook(L) { this.look = L; const u = this.mesh.material.uniforms; u.cS.value.set(...L.sh); u.cD.value.set(...L.dp); }
  pass(mat, target) { this.quad.material = mat; this.r.setRenderTarget(target); this.r.render(this.qscene, this.qcam); }
  fill(amt) {
    this.amt = amt;
    this.fillMat.uniforms.v.value.set(0, 0, 0, 0); for (const rt of this.F) this.pass(this.fillMat, rt);
    this.fillMat.uniforms.v.value.set(Math.min(amt, this.D), 0, 0, 1); for (const rt of this.Wt) this.pass(this.fillMat, rt);
    this.r.setRenderTarget(null);
  }
  resize(W, H, D) { const look = this.look; this.disposeGpu(); this.build(W, H, D); if (look) this.setLook(look); }
  kick(dx, dy, k) { this.kickV.x += dx * k * 8; this.kickV.y += dy * k * 8; }
  depthOf(i) { return i < NPROBE ? this.depths[i] : this.amt; }
  step(dt, g, objs) {
    const G = Math.hypot(g.x, g.y, g.z) || 1, gz = Math.max(-g.z, G * 0.15) * 0.5;
    const glx = g.x * 0.5 + this.kickV.x, gly = g.y * 0.5 + this.kickV.y;
    this.kickV.multiplyScalar(Math.exp(-dt * 12));
    const c = Math.sqrt(gz * Math.max(0.3, Math.min(this.D, this.amt * 3))) + Math.hypot(glx, gly) * 0.02;
    const h = 0.3 * this.l / c, n = Math.min(30, Math.max(3, Math.ceil(dt / h))), sdt = dt / n;
    const f = this.flux.uniforms, d = this.depth.uniforms;
    f.dt.value = d.dt.value = sdt; f.gz.value = gz; f.gl.value.set(glx, gly);
    let k = 0;
    for (const o of objs) { if (k >= NOBJ) break; if (o.sub <= 0) continue; const p = o.body.position, v = o.body.velocity; this.objP[k].set(p.x, p.y, o.t.r * 0.9, o.sub); this.objV[k].set(v.x, v.y); k++; }
    d.nObj.value = k;
    for (let i = 0; i < n; i++) {
      f.tW.value = this.Wt[0].texture; f.tF.value = this.F[0].texture; this.pass(this.flux, this.F[1]); this.F.reverse();
      d.tW.value = this.Wt[0].texture; d.tF.value = this.F[0].texture; this.pass(this.depth, this.Wt[1]); this.Wt.reverse();
    }
    // probe the depth under each object (8-bit pixels read back synchronously; 40 px is tiny)
    const pts = this.probe.uniforms.pts.value;
    objs.slice(0, NPROBE).forEach((o, i) => { const p = o.body.position; pts[i].set(p.x / this.W + 0.5, p.y / this.H + 0.5); });
    this.probe.uniforms.tW.value = this.Wt[0].texture; this.pass(this.probe, this.P);
    this.r.readRenderTargetPixels(this.P, 0, 0, NPROBE, 1, this.probeBuf);
    for (let i = 0; i < NPROBE; i++) this.depths[i] = (this.probeBuf[i * 4] + this.probeBuf[i * 4 + 1] / 255) / 16;
    this.r.setRenderTarget(null);
    const u = this.mesh.material.uniforms; u.tW.value = this.Wt[0].texture; u.time.value += dt;
  }
  disposeGpu() {
    for (const rt of [...this.Wt, ...this.F, this.P]) rt.dispose();
    for (const m of [this.flux, this.depth, this.fillMat, this.probe]) m.dispose();
    this.scene.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.dispose();
  }
  dispose() { this.disposeGpu(); this.quad.geometry.dispose(); }
}
