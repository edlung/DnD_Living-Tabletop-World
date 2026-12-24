/**
 * A die of volcanic glass: an exact solid met by a ray, its numbers glowing from inside. It lies in
 * the light of the table: a warm lamp from behind its left shoulder, a cold dusk from the other
 * side, a shadow on the wood that leaves the lamp and closes under the die.
 */
export const DIE_VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

export const DIE_FRAG = `#version 300 es
precision highp float;
uniform vec2 O;uniform float K,J,Y,W,G,t;uniform mat3 Q;uniform vec4 N[20];uniform vec3 X[20];uniform int n;uniform float num[20];uniform sampler2D D;uniform vec3 A,B,L,H;out vec4 o;
float h(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
float ns(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fb(vec3 p){return ns(p)*.5+ns(p*2.1+3.)*.3+ns(p*4.3+9.)*.2;}
void main(){
 vec2 p=(gl_FragCoord.xy-O)/K;
 // On the wood: the dark under the die, its long shadow away from the lamp, and the light it gives.
 float up=J*.9;vec2 q=p-vec2(.10,-.99-up*.3);
 float close=1.-smoothstep(.12,1.,length(q/vec2(1.12+up*.5,.40+up*.12)));
 vec2 far=mat2(.94,.34,-.34,.94)*(p-vec2(.95+up*1.1,-1.08-up*.35));
 float fall=1.-smoothstep(.1,1.,length(far/vec2(1.75,.46)));
 float dark=clamp(close*.95*(1.-up*.75)+fall*.62*(1.-up*.45),0.,.92);
 float ring=G>0.?1.7*exp(-pow(length(p),2.)*1.0)*smoothstep(1.85,1.2,length(p))*(.75+.25*sin(t*5.)):0.;
 vec4 bg=vec4(H*ring*G,dark*(1.-ring*G*.4));
 vec3 ro=vec3(p,5.),rd=normalize(vec3(p*-.05,-1.));mat3 qt=transpose(Q);vec3 a=qt*ro,d=qt*rd;
 float t0=-1e9,t1=1e9;int hit=-1;for(int i=0;i<n;i++){float dn=dot(d,N[i].xyz),s=(N[i].w-dot(a,N[i].xyz))/dn;if(dn<0.){if(s>t0){t0=s;hit=i;}}else t1=min(t1,s);}
 if(t0>t1||hit<0){o=bg*W;return;}
 vec3 x=a+d*t0;float s2=1e9;int j=hit;for(int i=0;i<n;i++){if(i==hit)continue;float s=N[i].w-dot(x,N[i].xyz);if(s<s2){s2=s;j=i;}}
 float e=smoothstep(.05,0.,s2);vec3 nn=normalize(N[hit].xyz+N[j].xyz*e*.8);
 vec3 upw=X[hit],ri=cross(upw,N[hit].xyz),lc=x-N[hit].xyz*N[hit].w;vec2 uv=vec2(dot(lc,ri),dot(lc,upw));
 float id=num[hit];vec2 cell=vec2(mod(id,6.),floor(id/6.));vec2 tu=uv/Y*.5+.5;float ink=0.;vec2 gr=vec2(0.);
 if(tu.x>0.&&tu.x<1.&&tu.y>0.&&tu.y<1.){vec2 z=vec2(6.,6.),c0=(cell+vec2(tu.x,1.-tu.y))/z;ink=texture(D,c0).r;vec2 px=vec2(1.6)/vec2(1536.);
  gr=vec2(texture(D,c0+vec2(px.x,0.)).r-texture(D,c0-vec2(px.x,0.)).r,texture(D,c0-vec2(0.,px.y)).r-texture(D,c0+vec2(0.,px.y)).r);}
 nn=normalize(nn-(ri*gr.x+upw*gr.y)*.5);
 vec3 w=Q*nn,v=-rd,lamp=normalize(vec3(-.50,.50,.70)),dusk=normalize(vec3(.75,.05,.5));
 float key=max(0.,dot(w,lamp)),soft=clamp(dot(w,lamp)*.5+.5,0.,1.),cloud=fb(x*2.6+float(hit)*.3)-.5;
 // Light goes a little way into the glass and comes out where it is thin.
 float thin=1.-smoothstep(0.,1.5,t1-t0);
 vec3 c=A*(L*(.20+1.25*key+.30*soft*soft)+vec3(.20,.23,.32)*(.55+.45*max(0.,dot(w,dusk)))+L*thin*.35)*(1.+cloud*.8);
 vec3 hv=normalize(lamp+v);float sp=max(dot(w,hv),0.);
 c+=L*(pow(sp,90.)*.95+pow(sp,14.)*.10);
 // The lamps stand in its sides as in a dark window.
 vec3 re=reflect(rd,w);float win=smoothstep(.93,.985,dot(re,normalize(vec3(-.72,.34,.55))))+.6*smoothstep(.95,.99,dot(re,normalize(vec3(.78,.30,.5))));
 c+=L*win*.22;
 float fr=pow(1.-clamp(dot(w,v),0.,1.),2.5);c+=mix(vec3(.40,.48,.66),L*.9,smoothstep(-.4,.7,-w.x))*fr*.42;
 c+=B*.10*smoothstep(.16,.0,s2)*(.6+soft);c=mix(c,mix(A,L,.55)*(.45+soft*.95),smoothstep(.034,.006,s2)*.72);
 // The wood under it is dark, and the lowest sides see only that.
 c*=mix(.52,1.,smoothstep(-1.,-.15,w.y+p.y*.35));
 c=mix(c,B*(.82+.45*soft)*(1.+G*.6),smoothstep(.35,.62,ink));
 float edge=smoothstep(0.,.03,t1-t0);
 o=mix(bg,vec4(clamp(c,0.,1.),1.),edge)*W;}`;
