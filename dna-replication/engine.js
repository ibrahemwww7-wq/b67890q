/* Rendering engine: sphere impostors for atoms, molecular surfaces for enzymes,
   screen-space ambient occlusion, orbit camera, and in-place labels. Units are ångström. */
'use strict';
const Engine = (() => {
  THREE.ColorManagement.enabled = false;
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion;
  const SHADE = `
  vec3 shade(vec3 alb, vec3 n, vec3 v, float ao, float glow){
    vec3 L = normalize(vec3(-.42,.78,.62));
    float w = clamp((dot(n,L)+.32)/1.32,0.,1.); w = w*w*(1.6-.6*w);
    float s = pow(max(dot(n,normalize(L+v)),0.),34.)*.22;
    float rim = pow(1.-max(dot(n,v),0.),3.2);
    vec3 amb = mix(vec3(.17,.25,.30), vec3(.50,.60,.62), n.y*.5+.5);
    vec3 c = alb*(amb*ao + vec3(1.02,.97,.90)*w*.86*mix(ao,1.,.45)) + s*ao + rim*vec3(.30,.50,.54)*.30*ao;
    return mix(c, alb*1.25+.12, glow);
  }`;
  const QROT = `vec3 qrot(vec4 q, vec3 p){ return p + 2.*cross(q.xyz, cross(q.xyz,p)+q.w*p); }`;
  const SPHERE_V = `
    vec3 dir = normalize(vC); vec3 rx = normalize(cross(dir, vec3(0.,1.,0.001))); vec3 ry = cross(rx,dir);
    vP = vC - dir*vR + (rx*corner.x + ry*corner.y)*vR*1.12;
    gl_Position = projectionMatrix*vec4(vP,1.);`;
  const SPHERE_F = `
    vec3 rd = normalize(vP); float b = dot(rd,vC); float disc = b*b - (dot(vC,vC)-vR*vR);
    float aa = fwidth(disc); if(vR<=.001 || disc < -aa) discard;
    vec3 hit = rd*(b - sqrt(max(disc,0.))); vec3 n = normalize(hit-vC);
    vec4 cp = projectionMatrix*vec4(hit,1.); gl_FragDepth = clamp(cp.z/cp.w*.5+.5,0.,1.);
    float cov = clamp(disc/aa+.5,0.,1.);`;
  const col = h => new THREE.Color(h);
  const CPK = { C:'#a9b4b6', N:'#4f7fe0', O:'#e0483c', P:'#f08a24', MG:'#5fd08a' };
  const VDW = { C:1.7, N:1.55, O:1.5, P:1.85, MG:1.3 };
  const BASECOL = { A:'#5fb56a', T:'#d9626b', U:'#c86bb4', G:'#e3b23c', C:'#4f90d6' };
  const ELEM = ['C','N','O','P'];

  function quatAttr(g, n){ const a = {}; for (const [k,s] of [['iPos',3],['iQuat',4],['iCol',3],['iMisc',4]]) { const b = new THREE.InstancedBufferAttribute(new Float32Array(n*s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k,b); a[k]=b; } return a; }

  /* ---------- nucleotides: one instanced template per base ---------- */
  class Nucleotides {
    constructor(max){
      this.group = new THREE.Group(); this.t = {};
      this.u = { uRB:{value:1}, uRA:{value:1}, uStick:{value:0}, uElem:{value:0} };
      for (const k of 'ACGTU') {
        const T = DNA_DATA.nt[k], names = [...T.n], X = [...T.x], bonds = [...T.b];
        if (!names.includes("O2'")) { names.push("O2'"); X.push(DNA_DATA.nt.O2); bonds.push([names.indexOf("C2'"), names.length-1]); }
        const info = n => { const el = n[0], bb = /'|^P$|^OP/.test(n) ? 1 : 0; return [VDW[el], bb, ELEM.indexOf(el), n==="O2'"?1:0]; };
        const pos=[], cor=[], inf=[], idx=[];
        names.forEach((n,i)=>{ const o=pos.length/3; for (const c of [[-1,-1],[1,-1],[1,1],[-1,1]]) { pos.push(...X[i]); cor.push(...c); inf.push(...info(n)); } idx.push(o,o+1,o+2,o,o+2,o+3); });
        const g = new THREE.InstancedBufferGeometry(); g.setIndex(idx);
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('corner', new THREE.Float32BufferAttribute(cor,2)); g.setAttribute('info', new THREE.Float32BufferAttribute(inf,4));
        const at = quatAttr(g, max);
        const uni = { ...this.u, uBase:{value:col(BASECOL[k])}, uCPK:{value:ELEM.map(e=>col(CPK[e]))} };
        const COLOR = `vec3 pick(vec4 inf, vec3 ic, vec4 misc){
            vec3 bb = ic; if(inf.z>2.5) bb = mix(ic, vec3(1.), .30); else if(inf.z>1.5) bb = ic*.86;
            vec3 ba = uBase*(inf.z>.5&&inf.z<1.5 ? .84 : 1.);
            vec3 a = mix(ba,bb,inf.y);
            vec3 cpk = inf.z<.5 ? mix(uCPK[0], inf.y>.5? ic : uBase, .55) : inf.z<1.5 ? uCPK[1] : inf.z<2.5 ? uCPK[2] : uCPK[3];
            return mix(a, cpk, uElem); }`;
        const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms:uni, alphaToCoverage:true,
          vertexShader:`attribute vec2 corner; attribute vec4 info; attribute vec3 iPos,iCol; attribute vec4 iQuat,iMisc; uniform float uRB,uRA,uElem; uniform vec3 uBase; uniform vec3 uCPK[4];
            varying vec3 vC,vP,vCol; varying float vR,vG; ${QROT} ${COLOR}
            void main(){ vC=(viewMatrix*vec4(iPos+qrot(iQuat,position*iMisc.x),1.)).xyz;
              vR=info.x*iMisc.x*mix(uRA,uRB,info.y); if(info.w>.5) vR*=iMisc.y; vCol=pick(info,iCol,iMisc); vG=iMisc.z; ${SPHERE_V} }`,
          fragmentShader:`uniform mat4 projectionMatrix; varying vec3 vC,vP,vCol; varying float vR,vG; ${SHADE}
            void main(){ ${SPHERE_F} gl_FragColor=vec4(shade(vCol,n,-rd,1.,vG),cov); }` }));
        m.frustumCulled=false; this.group.add(m);
        // sticks
        const sp=[], sn=[], si=[], sx=[], S=7;
        for (const [a,b] of bonds) {
          const A=new V3(...X[a]), B=new V3(...X[b]), M=A.clone().lerp(B,.5), d=B.clone().sub(A).normalize(), u=new V3(Math.abs(d.x)<.9?1:0,Math.abs(d.x)<.9?0:1,0).cross(d).normalize(), v=d.clone().cross(u);
          for (const [p,q,e] of [[A,M,a],[M,B,b]]) { const o=sp.length/3; const f=info(names[e]); if(names[a]==="O2'"||names[b]==="O2'") f[3]=1;
            for (const R of [p,q]) for (let s=0;s<S;s++){ const t=s/S*6.2832, n=u.clone().multiplyScalar(Math.cos(t)).addScaledVector(v,Math.sin(t)); sp.push(R.x,R.y,R.z); sn.push(n.x,n.y,n.z); si.push(...f); }
            for (let s=0;s<S;s++){ const s2=(s+1)%S; sx.push(o+s,o+s2,o+S+s, o+s2,o+S+s2,o+S+s); } }
        }
        const h=new THREE.InstancedBufferGeometry(); h.setIndex(sx); h.setAttribute('position',new THREE.Float32BufferAttribute(sp,3)); h.setAttribute('normal',new THREE.Float32BufferAttribute(sn,3)); h.setAttribute('info',new THREE.Float32BufferAttribute(si,4));
        for (const a in at) h.setAttribute(a, at[a]);
        const st=new THREE.Mesh(h,new THREE.ShaderMaterial({uniforms:uni,side:THREE.DoubleSide,
          vertexShader:`attribute vec4 info; attribute vec3 iPos,iCol; attribute vec4 iQuat,iMisc; uniform float uStick,uElem; uniform vec3 uBase; uniform vec3 uCPK[4]; varying vec3 vCol,vN,vV; varying float vG; ${QROT} ${COLOR}
            void main(){ float r=uStick*(info.w>.5?iMisc.y:1.); vec3 p=iPos+qrot(iQuat,(position+normal*r)*iMisc.x); vec4 mv=viewMatrix*vec4(p,1.); vV=-mv.xyz; vN=(viewMatrix*vec4(qrot(iQuat,normal),0.)).xyz; vCol=pick(info,iCol,iMisc); vG=iMisc.z; gl_Position=projectionMatrix*mv; }`,
          fragmentShader:`varying vec3 vCol,vN,vV; varying float vG; ${SHADE} void main(){ vec3 n=normalize(vN),v=normalize(vV); if(dot(n,v)<0.) n=-n; gl_FragColor=vec4(shade(vCol,n,v,1.,vG),1.); }`}));
        st.frustumCulled=false; this.group.add(st);
        this.t[k]={g,h,at,st,n:0,max};
      }
    }
    style(rb,ra,stick,elem){ this.u.uRB.value=rb; this.u.uRA.value=ra; this.u.uStick.value=stick; this.u.uElem.value=elem; }
    begin(){ for (const k in this.t) this.t[k].n=0; }
    add(k,p,q,c,scale=1,rna=0,glow=0){
      const t=this.t[k]; if (!t||t.n>=t.max||scale<=.01) return; const i=t.n++, a=t.at;
      a.iPos.array.set([p.x,p.y,p.z],i*3); a.iQuat.array.set([q.x,q.y,q.z,q.w],i*4); a.iCol.array.set([c.r,c.g,c.b],i*3); a.iMisc.array.set([scale,rna,glow,0],i*4);
    }
    end(){ for (const k in this.t){ const t=this.t[k]; t.g.instanceCount=t.n; t.h.instanceCount=t.n; t.st.visible=this.u.uStick.value>.01&&t.n>0; for (const a in t.at) t.at[a].needsUpdate=true; } }
  }

  /* ---------- free atoms and bonds (close-ups, tRNA, markers) ---------- */
  class Atoms {
    constructor(max,maxB){
      this.group=new THREE.Group(); this.max=max; this.maxB=maxB;
      const g=this.g=new THREE.InstancedBufferGeometry(); g.setIndex([0,1,2,0,2,3]); g.setAttribute('position',new THREE.Float32BufferAttribute(new Array(12).fill(0),3)); g.setAttribute('corner',new THREE.Float32BufferAttribute([-1,-1,1,-1,1,1,-1,1],2));
      this.p=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); this.c=new THREE.InstancedBufferAttribute(new Float32Array(max*4),4); g.setAttribute('iP',this.p); g.setAttribute('iC',this.c);
      const m=new THREE.Mesh(g,new THREE.ShaderMaterial({alphaToCoverage:true,
        vertexShader:`attribute vec2 corner; attribute vec4 iP,iC; varying vec3 vC,vP,vCol; varying float vR,vG; void main(){ vC=(viewMatrix*vec4(iP.xyz,1.)).xyz; vR=iP.w; vCol=iC.rgb; vG=iC.a; ${SPHERE_V} }`,
        fragmentShader:`uniform mat4 projectionMatrix; varying vec3 vC,vP,vCol; varying float vR,vG; ${SHADE} void main(){ ${SPHERE_F} gl_FragColor=vec4(shade(vCol,n,-rd,1.,vG),cov); }`}));
      m.frustumCulled=false; this.group.add(m);
      const h=this.h=new THREE.InstancedBufferGeometry(), S=9, sp=[], sx=[]; for (let e=0;e<2;e++) for (let s=0;s<S;s++) sp.push(Math.cos(s/S*6.2832),Math.sin(s/S*6.2832),e); for (let s=0;s<S;s++){const t=(s+1)%S; sx.push(s,t,S+s,t,S+t,S+s);}
      h.setIndex(sx); h.setAttribute('position',new THREE.Float32BufferAttribute(sp,3));
      this.a=new THREE.InstancedBufferAttribute(new Float32Array(maxB*4),4); this.b=new THREE.InstancedBufferAttribute(new Float32Array(maxB*4),4); this.k=new THREE.InstancedBufferAttribute(new Float32Array(maxB*3),3);
      h.setAttribute('iA',this.a); h.setAttribute('iB',this.b); h.setAttribute('iK',this.k);
      const n=new THREE.Mesh(h,new THREE.ShaderMaterial({side:THREE.DoubleSide,
        vertexShader:`attribute vec4 iA,iB; attribute vec3 iK; varying vec3 vN,vV,vCol; varying float vG; void main(){ vec3 d=normalize(iB.xyz-iA.xyz); vec3 u=normalize(cross(abs(d.x)<.9?vec3(1.,0.,0.):vec3(0.,1.,0.),d)); vec3 v=cross(d,u); vec3 n=u*position.x+v*position.y; vec4 mv=viewMatrix*vec4(mix(iA.xyz,iB.xyz,position.z)+n*iA.w,1.); vV=-mv.xyz; vN=(viewMatrix*vec4(n,0.)).xyz; vCol=iK; vG=iB.w; gl_Position=projectionMatrix*mv; }`,
        fragmentShader:`varying vec3 vCol,vN,vV; varying float vG; ${SHADE} void main(){ vec3 n=normalize(vN),v=normalize(vV); if(dot(n,v)<0.) n=-n; gl_FragColor=vec4(shade(vCol,n,v,1.,vG),1.); }`}));
      n.frustumCulled=false; this.group.add(n);
    }
    begin(){ this.n=0; this.m=0; }
    atom(p,r,c,glow=0){ if(this.n>=this.max||r<=.001) return; const i=this.n++*4; this.p.array.set([p.x,p.y,p.z,r],i); this.c.array.set([c.r,c.g,c.b,glow],i); }
    stick(a,b,r,c,glow=0){ if(this.m>=this.maxB||r<=.001) return; const i=this.m++; this.a.array.set([a.x,a.y,a.z,r],i*4); this.b.array.set([b.x,b.y,b.z,glow],i*4); this.k.array.set([c.r,c.g,c.b],i*3); }
    bond(a,b,r,ca,cb,glow=0){ const m=a.clone().lerp(b,.5); this.stick(a,m,r,ca,glow); this.stick(m,b,r,cb,glow); }
    dashes(a,b,r,c,n=6){ for(let i=1;i<n;i++) this.atom(a.clone().lerp(b,i/n),r,c,.6); }
    end(){ this.g.instanceCount=this.n; this.h.instanceCount=this.m; for (const x of [this.p,this.c,this.a,this.b,this.k]) x.needsUpdate=true; this.group.children[0].visible=this.n>0; this.group.children[1].visible=this.m>0; }
  }

  /* ---------- enzyme surfaces ---------- */
  const b64 = s => { const b=atob(s), u=new Uint8Array(b.length); for(let i=0;i<b.length;i++) u[i]=b.charCodeAt(i); return u.buffer; };
  const geoCache = {};
  function enzGeo(name){
    if (geoCache[name]) return geoCache[name];
    const d=DNA_ENZ[name], v=new Int16Array(b64(d.v)), o=new Int8Array(b64(d.n)), a=new Uint8Array(b64(d.a)), P=new Float32Array(d.nv*3), N=new Float32Array(d.nv*3), A=new Float32Array(d.nv), C=new Float32Array(d.nv);
    for (let i=0;i<d.nv;i++){ for(let k=0;k<3;k++) P[i*3+k]=v[i*3+k]*d.s+d.c[k];
      let x=o[i*2]/127,y=o[i*2+1]/127; const z=1-Math.abs(x)-Math.abs(y); if(z<0){ const t=x; x=(1-Math.abs(y))*(t>=0?1:-1); y=(1-Math.abs(t))*(y>=0?1:-1); }
      const l=Math.hypot(x,y,z)||1; N[i*3]=x/l;N[i*3+1]=y/l;N[i*3+2]=z/l; A[i]=a[i*2]/255; C[i]=a[i*2+1]; }
    const g=new THREE.BufferGeometry(); g.setIndex(new THREE.BufferAttribute(new Uint16Array(b64(d.f)),1)); g.setAttribute('position',new THREE.BufferAttribute(P,3)); g.setAttribute('normal',new THREE.BufferAttribute(N,3)); g.setAttribute('ao',new THREE.BufferAttribute(A,1)); g.setAttribute('chain',new THREE.BufferAttribute(C,1));
    g.computeBoundingSphere(); return geoCache[name]=g;
  }
  class Enzyme {
    constructor(name,colors){
      this.name=name; const g=enzGeo(name); this.group=new THREE.Group();
      const cs=[]; for(let i=0;i<6;i++) cs.push(col(colors[i%colors.length]));
      this.u={uCol:{value:cs},uOp:{value:1},uGlow:{value:0}};
      this.mat=new THREE.ShaderMaterial({uniforms:this.u,
        vertexShader:`attribute float ao,chain; uniform vec3 uCol[6]; varying vec3 vN,vV,vCol; varying float vA; void main(){ vec4 mv=modelViewMatrix*vec4(position,1.); vV=-mv.xyz; vN=normalMatrix*normal; vA=ao; vCol=uCol[int(chain+.5)]; gl_Position=projectionMatrix*mv; }`,
        fragmentShader:`uniform float uOp,uGlow; varying vec3 vN,vV,vCol; varying float vA; ${SHADE} void main(){ vec3 n=normalize(vN),v=normalize(vV); if(!gl_FrontFacing) n=-n; float f=pow(1.-max(dot(n,v),0.),1.6); vec3 c=shade(vCol,n,v,.25+.85*vA*vA,uGlow); float a=uOp>=.99?1.:clamp(uOp*(.55+1.5*f),0.,1.); gl_FragColor=vec4(c,a); }`});
      this.mesh=new THREE.Mesh(g,this.mat); this.mesh.userData.enzyme=this;
      this.pre=new THREE.Mesh(g,new THREE.MeshBasicMaterial({colorWrite:false})); this.pre.material.transparent=true;
      this.group.add(this.pre,this.mesh); this.group.visible=false; this.used=false;
    }
    set(p,q,op=1,scale=1,glow=0){ this.used=true; const o=this.group; o.position.copy(p); o.quaternion.copy(q); o.scale.setScalar(Math.max(scale,.001)); this.op=op; this.glow=glow; return this; }
    center(){ const g=this.group; return this.mesh.geometry.boundingSphere.center.clone().applyQuaternion(g.quaternion).add(g.position); }
  }

  /* ---------- renderer with ambient occlusion and depth cueing ---------- */
  const TRI=new THREE.BufferGeometry(); TRI.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3));
  const FSV=`varying vec2 uv0; void main(){ uv0=position.xy*.5+.5; gl_Position=vec4(position.xy,0.,1.); }`;
  const DEPTH=`uniform sampler2D tDepth; uniform vec2 uNF; uniform vec2 uTan; varying vec2 uv0;
    float zAt(vec2 u){ float d=texture2D(tDepth,u).x; return uNF.x*uNF.y/(uNF.y-d*(uNF.y-uNF.x)); }
    vec3 pAt(vec2 u){ float z=zAt(u); return vec3((u*2.-1.)*uTan*z,-z); }`;
  class Stage {
    constructor(host){
      this.host=host; const r=this.r=new THREE.WebGLRenderer({antialias:false,powerPreference:'high-performance'}); r.outputColorSpace=THREE.LinearSRGBColorSpace; r.autoClear=false; host.prepend(r.domElement);
      this.scene=new THREE.Scene(); this.cam=new THREE.PerspectiveCamera(30,1,1,5000);
      this.nts=new Nucleotides(900); this.atoms=new Atoms(4200,4200); this.scene.add(this.nts.group,this.atoms.group); this.enz=new Map();
      this.view={t:new V3(),yaw:0,pitch:.1,dist:300}; this.goal={t:new V3(),yaw:0,pitch:.1,dist:300}; this.touched=false; this.drift=0;
      this.labels=new Map(); this.svg=host.querySelector('svg.leads'); this.lab=host.querySelector('.labels'); this.showLabels=true;
      this.rt=new THREE.WebGLRenderTarget(4,4,{samples:4,depthTexture:new THREE.DepthTexture(4,4,THREE.UnsignedIntType)}); this.ao=new THREE.WebGLRenderTarget(4,4,{depthBuffer:false});
      const U=this.U={tDepth:{value:this.rt.depthTexture},tCol:{value:this.rt.texture},tAO:{value:this.ao.texture},uNF:{value:new THREE.Vector2()},uTan:{value:new THREE.Vector2()},uPx:{value:new THREE.Vector2()},uApx:{value:new THREE.Vector2()},uRad:{value:10},uFocus:{value:300},uBg0:{value:col('#1d5a5f')},uBg1:{value:col('#0a2529')}};
      this.fs=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
      const quad=f=>{const s=new THREE.Scene(),m=new THREE.Mesh(TRI,new THREE.ShaderMaterial({uniforms:U,vertexShader:FSV,fragmentShader:f,depthTest:false,depthWrite:false}));m.frustumCulled=false;s.add(m);return s;};
      this.qAO=quad(`${DEPTH} uniform vec2 uApx; uniform float uRad,uFocus;
        void main(){ float z=zAt(uv0); if(z>uNF.y*.98){ gl_FragColor=vec4(1.); return; } vec3 P=pAt(uv0);
          vec3 l=P-pAt(uv0-vec2(uApx.x,0.)), r=pAt(uv0+vec2(uApx.x,0.))-P, d=P-pAt(uv0-vec2(0.,uApx.y)), u=pAt(uv0+vec2(0.,uApx.y))-P;
          vec3 n=normalize(cross(abs(l.z)<abs(r.z)?l:r, abs(d.z)<abs(u.z)?d:u));
          float an=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))*6.2832; float o=0.;
          for(int i=0;i<14;i++){ float f=(float(i)+.5)/14.; float a=an+f*6.2832*5.; vec2 of=vec2(cos(a),sin(a))*f*uRad/(uTan*z)*.5; vec3 q=pAt(uv0+of)-P; float dd=dot(q,q); float k=max(0.,1.-dd/(uRad*uRad*1.6)); o+=max(0.,dot(q,n)-.02*uRad)/(sqrt(dd)+.05*uRad)*k; }
          gl_FragColor=vec4(vec3(clamp(1.-o/14.*2.6,0.,1.)),1.); }`);
      this.qOut=quad(`${DEPTH} uniform sampler2D tCol,tAO; uniform vec2 uPx,uApx; uniform float uRad,uFocus; uniform vec3 uBg0,uBg1;
        void main(){ float z=zAt(uv0); float a=0.,w=0.; for(int x=-2;x<2;x++) for(int y=-2;y<2;y++){ vec2 u=uv0+(vec2(x,y)+.5)*uApx; float k=1./(1.+abs(zAt(u)-z)/uRad*8.); a+=texture2D(tAO,u).r*k; w+=k; } a/=w;
          float e=0.; for(int i=0;i<4;i++){ vec2 o=i==0?vec2(1.,0.):i==1?vec2(-1.,0.):i==2?vec2(0.,1.):vec2(0.,-1.); e=max(e,(zAt(uv0+o*uPx*1.2)-z)); } e=clamp((e-.012*uFocus)/(.05*uFocus),0.,1.);
          vec2 c=uv0-vec2(.5,.56); vec3 bg=mix(uBg0,uBg1,smoothstep(0.,.75,length(c*vec2(1.,1.15))));
          vec4 raw=texture2D(tCol,uv0); vec3 k=raw.rgb; bool sky=z>uNF.y*.98;
          if(!sky){ k+=bg*1.15*(1.-raw.a); k*=mix(vec3(.30,.40,.46),vec3(1.),a); k*=1.-.38*e; }
          float fog=sky?0.:clamp((z-uFocus*1.12)/(uFocus*1.5),0.,.86); vec3 outc=mix(k,bg,fog); if(sky) outc=k+bg*(1.-raw.a);
          gl_FragColor=vec4(pow(max(outc,0.),vec3(.94)),1.); }`);
      this.input(); this.ray=new THREE.Raycaster();
      this.ro=new ResizeObserver(()=>this.resize()); this.ro.observe(host); this.resize();
    }
    resize(){ const w=this.host.clientWidth||2,h=this.host.clientHeight||2; this.w=w; this.h=h; const dpr=Math.min(devicePixelRatio||1, 2, Math.sqrt(3.4e6/(w*h)))*(this.q||1); this.r.setPixelRatio(dpr); this.r.setSize(w,h,false); const W=Math.round(w*dpr),H=Math.round(h*dpr); this.rt.setSize(W,H); this.ao.setSize(W>>1,H>>1); this.U.uPx.value.set(1/W,1/H); this.U.uApx.value.set(2/W,2/H); this.cam.aspect=w/h; this.svg.setAttribute('viewBox',`0 0 ${w} ${h}`); }
    fit(){ const a=this.cam.aspect; return Math.max(1, (a<1?(this.asp||1.55):1.55)/a); }
    tune(dt){ const n=this.tn=(this.tn||0)+1; this.ts=(this.ts||0)+dt; if(n<45) return; const avg=this.ts/n; this.tn=this.ts=0; if(avg>.042&&(this.q||1)>.55){ this.q=(this.q||1)*.8; this.resize(); } } // slower devices get fewer pixels
    look(c,instant){ this.goal.t.set(...c.t); this.goal.yaw=c.yaw??0; this.goal.pitch=c.pitch??.12; this.goal.dist=c.dist; this.touched=false; if(instant){ this.view.t.copy(this.goal.t); Object.assign(this.view,{yaw:this.goal.yaw,pitch:this.goal.pitch,dist:this.goal.dist}); } }
    input(){
      const el=this.r.domElement, P=new Map(); let moved=0, pd=0, pc=null; el.style.touchAction='none'; el.tabIndex=0; el.setAttribute('role','img'); this.el=el;
      const pan=(dx,dy)=>{ const g=this.goal,k=g.dist*this.fit()*.54/this.h, r=new V3(1,0,0).applyQuaternion(this.cam.quaternion),u=new V3(0,1,0).applyQuaternion(this.cam.quaternion); g.t.addScaledVector(r,-dx*k).addScaledVector(u,dy*k); };
      el.addEventListener('pointerdown',e=>{ this.onTouch&&this.onTouch(); el.setPointerCapture(e.pointerId); P.set(e.pointerId,[e.clientX,e.clientY]); moved=0; pd=0; });
      el.addEventListener('pointermove',e=>{ const p=P.get(e.pointerId); if(!p) return; const dx=e.clientX-p[0],dy=e.clientY-p[1]; moved+=Math.abs(dx)+Math.abs(dy); p[0]=e.clientX;p[1]=e.clientY;
        if(moved<4) return; this.touched=true; const g=this.goal;
        if(P.size===2){ const [a,b]=[...P.values()], d=Math.hypot(a[0]-b[0],a[1]-b[1]), c=[(a[0]+b[0])/2,(a[1]+b[1])/2]; if(pd){ g.dist=Math.min(4000,Math.max(8,g.dist*pd/d)); pan(c[0]-pc[0],c[1]-pc[1]); } pd=d; pc=c; }
        else if(e.shiftKey||e.buttons===2) pan(dx,dy); else { g.yaw-=dx*.0065; g.pitch=Math.max(-1.5,Math.min(1.5,g.pitch+dy*.0065)); } });
      const up=e=>{ if(P.delete(e.pointerId)&&moved<5&&e.type==='pointerup') this.pick(e); pd=0; }; el.addEventListener('pointerup',up); el.addEventListener('pointercancel',up);
      el.addEventListener('contextmenu',e=>e.preventDefault());
      el.addEventListener('wheel',e=>{ e.preventDefault(); this.touched=true; this.goal.dist=Math.min(4000,Math.max(8,this.goal.dist*Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.0022))); },{passive:false});
    }
    pick(e){ const b=this.r.domElement.getBoundingClientRect(); this.ray.setFromCamera(new THREE.Vector2((e.clientX-b.left)/b.width*2-1,1-(e.clientY-b.top)/b.height*2),this.cam); const ms=[]; for(const z of this.enz.values()) if(z.group.visible) ms.push(z.mesh); const h=this.ray.intersectObjects(ms,false)[0]; this.onPick&&this.onPick(h?h.object.userData.enzyme:null); }
    enzyme(key,name,colors){ let e=this.enz.get(key); if(!e){ e=new Enzyme(name,colors); this.enz.set(key,e); this.scene.add(e.group); } return e; }
    label(key,p,html,dx=0,dy=-40,cls=''){ let l=this.labels.get(key); if(!l){ const d=document.createElement('div'); d.className='tag'; this.lab.append(d); const ln=document.createElementNS('http://www.w3.org/2000/svg','line'), c=document.createElementNS('http://www.w3.org/2000/svg','circle'); c.setAttribute('r',2.5); this.svg.append(ln,c); l={d,ln,c,p:new V3(),x:null}; this.labels.set(key,l); }
      l.p.copy(p); l.dx=dx; l.dy=dy; l.used=true; if(l.html!==html+cls){ l.html=html+cls; l.d.innerHTML=html; window.bidi&&window.bidi(l.d); l.d.className='tag '+cls; l.w=l.d.offsetWidth; l.hh=l.d.offsetHeight; } }
    begin(){ this.nts.begin(); this.atoms.begin(); for(const e of this.enz.values()) e.used=false; for(const l of this.labels.values()) l.used=false; }
    render(dt,now){
      const v=this.view,g=this.goal,k=1-Math.exp(-dt*(this.touched?9:2.6)); v.t.lerp(g.t,k); v.yaw+=(g.yaw-v.yaw)*k; v.pitch+=(g.pitch-v.pitch)*k; v.dist*=Math.pow(g.dist/v.dist,k);
      const yaw=v.yaw+(this.touched?0:this.drift*Math.sin(now*.22)*.09), D=v.dist*this.fit(), c=this.cam, cp=Math.cos(v.pitch);
      c.position.set(v.t.x+D*cp*Math.sin(yaw), v.t.y+D*Math.sin(v.pitch), v.t.z+D*cp*Math.cos(yaw)); c.lookAt(v.t); c.near=D*.12; c.far=D*5; c.updateProjectionMatrix(); c.updateMatrixWorld();
      this.nts.end(); this.atoms.end();
      const es=[...this.enz.values()]; for(const e of es){ e.group.visible=e.used&&e.op>.02; if(!e.group.visible) continue; e.d=e.group.position.distanceTo(c.position); }
      es.filter(e=>e.group.visible).sort((a,b)=>b.d-a.d).forEach((e,i)=>{ const gh=e.op<.99; e.u.uOp.value=e.op; e.u.uGlow.value=e.glow; e.mat.transparent=gh; e.mat.depthWrite=!gh; e.pre.visible=gh; e.pre.renderOrder=10+i*2; e.mesh.renderOrder=11+i*2; });
      const U=this.U,r=this.r; U.uNF.value.set(c.near,c.far); const th=Math.tan(c.fov*Math.PI/360); U.uTan.value.set(th*c.aspect,th); U.uRad.value=D*.03; U.uFocus.value=D;
      r.setRenderTarget(this.rt); r.setClearColor(0,0); r.clear(); r.render(this.scene,c); r.setRenderTarget(this.ao); r.render(this.qAO,this.fs); r.setRenderTarget(null); r.render(this.qOut,this.fs);
      this.place();
    }
    place(){
      const L=[]; for(const [key,l] of this.labels){ let on=l.used&&this.showLabels; if(on){ const p=l.p.clone().project(this.cam); l.ax=(p.x*.5+.5)*this.w; l.ay=(.5-p.y*.5)*this.h; on=p.z<1&&l.ax>-10&&l.ax<this.w+10&&l.ay>-10&&l.ay<this.h+10; } l.d.style.display=on?'':'none'; l.ln.style.display=l.c.style.display=on?'':'none'; if(!on){ l.x=null; continue; }
        if(!l.w){ l.w=l.d.offsetWidth; l.hh=l.d.offsetHeight; } const s=Math.min(1,this.w/820); l.tx=Math.max(6+l.w/2,Math.min(this.w-6-l.w/2,l.ax+l.dx*s)); l.ty=Math.max((this.top||56)+l.hh/2,Math.min(this.h-(this.pad||60)-l.hh/2,l.ay+l.dy*s)); L.push(l); }
      const lo=(this.top||56), hi=this.h-(this.pad||60), dense=(this.w<560&&L.length>4)||this.h<420; if(dense!==this.dense){ this.dense=dense; this.host.classList.toggle('dense',dense); for(const l of this.labels.values()) l.w=0; }
      for(let it=0;it<14;it++){ for(const l of L) l.ty=Math.max(lo+l.hh/2,Math.min(hi-l.hh/2,l.ty)); for(let i=0;i<L.length;i++) for(let j=i+1;j<L.length;j++){ const a=L[i],b=L[j], ox=(a.w+b.w)/2+6-Math.abs(a.tx-b.tx), oy=(a.hh+b.hh)/2+4-Math.abs(a.ty-b.ty); if(ox>0&&oy>0){ const s=(a.ty<=b.ty?-1:1)*oy/2; a.ty+=s; b.ty-=s; } } }
      for(const l of L){ if(l.x==null){ l.x=l.tx; l.y=l.ty; } else { l.x+=(l.tx-l.x)*.22; l.y+=(l.ty-l.y)*.22; } l.d.style.transform=`translate(${(l.x-l.w/2).toFixed(1)}px,${(l.y-l.hh/2).toFixed(1)}px)`;
        const ex=Math.max(l.x-l.w/2,Math.min(l.x+l.w/2,l.ax)), ey=Math.max(l.y-l.hh/2,Math.min(l.y+l.hh/2,l.ay)); l.ln.setAttribute('x1',l.ax);l.ln.setAttribute('y1',l.ay);l.ln.setAttribute('x2',ex);l.ln.setAttribute('y2',ey); l.c.setAttribute('cx',l.ax);l.c.setAttribute('cy',l.ay); }
    }
  }
  return { Stage, V3, Q4, col, CPK, VDW, BASECOL };
})();
