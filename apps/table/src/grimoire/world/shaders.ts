/**
 * The light of the table (ADR 0125). Every piece is a flat picture set into space. Its relief is
 * read from its own paint, so a lamp has a side to shine on; lamps, the painting in the middle and
 * the flash of a blow are lights of their own; what a lamp does not reach is told by the shade
 * (`shade.ts`). What is far from the eye's focus grows soft.
 */
export const PIECE_VERT = `#version 300 es
in vec2 a;uniform mat4 M;uniform vec3 C,U,V;uniform vec4 X;out vec2 u;out vec3 w;out vec2 g;
void main(){vec3 p=C+U*(a.x-.5)+V*a.y;w=p;g=a;u=vec2(X.x+X.z*a.x,X.y+X.w*(1.-a.y));gl_Position=M*vec4(p,1.);}`;

/** What a piece is to the light: `k` of the shader. */
export const KIND = {
  stands: 0,
  wood: 1,
  laid: 2,
  painting: 3,
  mirror: 4,
  ring: 5,
  halo: 6,
  altar: 7,
} as const;
export type Kind = keyof typeof KIND;

export const PIECE_FRAG = `#version 300 es
precision highp float;in vec2 u,g;in vec3 w;out vec4 o;
uniform sampler2D P,H;
uniform vec2 S,B,Y;            // the picture's size; a point of the glass; a board's squares
uniform vec3 E,A,W,N,U,V,K;    // the eye; the dusk; the lamps' colour; the piece's own axes; a light's colour
uniform vec4 L[5],X,Q,B0;      // the lamps; the part of the picture; the square aimed at; a flash
uniform vec3 P0,P1,B1;         // the painting that shines: where, its colour; the flash's colour
uniform float F,D,O,t,G,Z,R,J,q0,EX;
uniform vec3 LP[6];            // where the piece's own flames are, and how large
uniform float SH;uniform int FL;
uniform vec4 SL,FT[3];         // a board on the wood; the altarpiece's three feet: where, and which way they look
uniform int k,T;
uniform vec3 GO;               // beyond a whole picture's edge: 1 it goes on, 2 nothing; how soft and dim a ground is
float lum(vec3 c){return dot(c,vec3(.3,.55,.15));}
/* What is out of focus is gathered from a round of points, as a lens does it: one step of the mip
   chain alone falls into squares. A standing picture fades towards its own edge with it. */
vec4 seen(vec2 at,float z){
 if(z<.8)return textureLod(P,at,z);
 float r=exp2(z)*.62;vec4 c=vec4(0.);
 for(int i=0;i<T;i++){float n=(float(i)+.5)/float(T),a=float(i)*2.399963;c+=textureLod(P,at+vec2(cos(a),sin(a))*sqrt(n)*r/S,max(0.,z-1.5));}
 c/=float(T);
 if(N.y<.5&&z>1.5&&GO.x+GO.y<=0.){vec2 f=min(vec2(.22),r/S/abs(X.zw)*1.3),e=smoothstep(vec2(0.),f,g)*smoothstep(vec2(0.),f,1.-g);c*=(Q.w>.5?1.:e.x)*e.y;}
 return c;}
/* The slope of the paint: what is lighter stands higher, and a figure is round towards its edge. */
vec2 slope(vec2 at,float z){vec2 e=exp2(z)/S;
 return vec2(lum(textureLod(P,at-vec2(e.x,0.),z).rgb)-lum(textureLod(P,at+vec2(e.x,0.),z).rgb),
             lum(textureLod(P,at+vec2(0.,e.y),z).rgb)-lum(textureLod(P,at-vec2(0.,e.y),z).rgb));}
vec2 bulge(vec2 at,float z){vec2 e=exp2(z)*.8/S;
 return vec2(textureLod(P,at-vec2(e.x,0.),z).a-textureLod(P,at+vec2(e.x,0.),z).a,
             textureLod(P,at+vec2(0.,e.y),z).a-textureLod(P,at-vec2(0.,e.y),z).a);}
void main(){
 if(k==6){vec2 q=(u-.5)*2.;float r=dot(q,q);o=vec4(K*max(0.,exp(-r*5.5)-.004),0.)*O;return;}
 if(k==5){vec2 q=(u-.5)*2.;float r=length(q),a=atan(q.y,q.x);
  float line=exp(-pow((r-.70)*19.,2.)),soft=exp(-pow((r-.70)*5.,2.))*.42,well=smoothstep(.72,.2,r)*.10;
  float go=.72+.28*sin(a*3.-t*1.1)*sin(a*2.+t*.7);
  o=vec4(K*(line*go*1.5+soft+well)*smoothstep(1.,.86,r),line*.35)*O;return;}
 float d=distance(w,E),b=max(0.,log2(length(dFdx(u*S)))-.35),z=b+D*clamp(abs(d-F)/F-.05,0.,1.)*7.;
 vec2 at=u,past=max(vec2(0.),max(-u,u-1.));
 // What is cut out of its ground has nothing beyond its picture's edge.
 float off=max(past.x,past.y);
 if(GO.x>1.5&&off>0.){o=vec4(0.);return;}
 z+=GO.y;
 float own=0.;
 for(int i=0;i<FL;i++)own=max(own,1.-smoothstep(LP[i].z*1.1,LP[i].z*2.4+.02,length((g-LP[i].xy)*vec2(SH,1.))));
 // A flame is never still: its paint is drawn a little aside by the draught.
 if(own>0.&&q0>0.){vec3 f=textureLod(P,u+vec2(0.,6.)/S,2.).rgb;float hot=smoothstep(.55,.85,lum(f))*smoothstep(.14,.42,f.r-f.b);
  at+=vec2(sin(t*8.3+u.y*70.+u.x*31.)+.6*sin(t*13.1+u.y*47.),.8*sin(t*10.7+u.x*53.))*hot*own*2.6/S;}
 vec4 c=seen(at,z+(k==4?1.6+g.y*4.:0.));
 // A whole picture narrower than its opening melts into its own ground, which goes on to the carving.
 if(GO.x>.5&&GO.x<1.5){vec2 q=min(u,1.-u);float e=1.-smoothstep(0.,.07,min(q.x,q.y));
  if(e>0.)c=mix(c,seen(clamp(u,0.,1.)+sign(.5-u)*past*.22,z+6.),e);}
 if(c.a<.004&&k!=1){o=vec4(0.);return;}
 bool low=N.y>.5;
 // Far out of focus a fold is no line any more.
 vec3 n=k==7?normalize(mix(N,vec3(0.,0.,1.),smoothstep(1.,4.,z))):N;
 if(q0>0.&&R>0.&&k!=4){vec2 s=slope(at,max(0.,z)+.6)*R;
  if(k==0)s+=bulge(at,max(z,log2(S.y/42.)))*1.05;
  n=normalize(n+normalize(U)*s.x+normalize(V)*s.y);}
 vec4 sh=k==4?vec4(0.):textureLod(H,gl_FragCoord.xy*B,0.);
 if(k==0)sh=vec4(0.);
 // What is painted from above has its own colours: a lamp may warm them, not turn them yellow.
 vec3 l=A,sp=vec3(0.),e=(E-w)/d,lamp=k==2?mix(W,vec3(dot(W,vec3(.34))),.45):W;
 for(int i=0;i<5;i++){if(L[i].w<=0.)continue;vec3 v=L[i].xyz-w;float r=length(v);v/=r;
  float f=L[i].w/(1.+r*r*.12)*(i==0?1.-sh.r:i==1?1.-sh.g:i==2?1.-sh.b:1.),dn=dot(n,v);
  l+=lamp*f*(low?max(0.,dn)*1.15:.26+.80*max(0.,dn));
  if(q0>0.)sp+=lamp*f*pow(max(0.,dot(n,normalize(v+e))),k==1?70.:26.);}
 if(k!=3&&k!=7){vec3 v=P0-w;float r=length(v);v/=r;
  l+=P1*max(0.,-v.z)*(low?max(0.,dot(n,v))*2.6:max(0.,dot(n,v)+.42)*3.4)/(1.+r*r*.06);}
 // The eye has a small light of its own for whoever stands there: a face is never lost.
 if(k==0)l+=mix(W,vec3(1.),.4)*.36*max(0.,dot(n,e));
 if(B0.w>0.){vec3 v=B0.xyz-w;float r=length(v);v/=r;l+=B1*B0.w*(.25+.75*max(0.,dot(n,v)))/(1.+r*r*.5);}
 if(k==1){float near=9.;
  for(int i=0;i<3;i++)near=min(near,dot(w.xz-FT[i].xy,FT[i].zw));
  sh.a=max(sh.a,.95*exp(-max(0.,near)*1.7));
  if(SL.z>0.){vec2 h=abs(w.xz-SL.xy)-SL.zw;float off=length(max(h,0.));sh.a=max(sh.a,pow(1.-smoothstep(0.,1.15,off),1.7));}}
 // Where nothing sees far, no light comes; and a figure stands in its own shade.
 l*=(1.-.74*sh.a)*(1.-.42*sh.b)*(1.-.20*max(sh.r,sh.g));
 if(k==0)l*=mix(.5,1.,smoothstep(0.,.11,g.y));
 l*=EX;sp*=EX;
 // Close to a lamp the light grows no more than an eye can bear.
 float most=max(l.r,max(l.g,l.b));if(most>1.)l*=(1.+(most-1.)*(k==2?.22:.45))/most;
 if(k==3)l=min(l,vec3(1.05));
 vec3 x=c.rgb*mix(l,vec3(1.),G);
 // Old oak is brown, not red, however near the candle stands.
 if(k==1)x=mix(x,vec3(dot(x,vec3(.36,.5,.14)))*vec3(1.08,.96,.84),.42*(1.-G));
 x+=sp*c.a*(k==1?.16+lum(c.rgb)*.9:k==2?lum(c.rgb)*.05:k==3?.0:lum(c.rgb)*.26);
 if(k==3){// The painting lies deep in its frame: the carving keeps the light from its edge.
  vec2 m=vec2(min(g.x,1.-g.x)*length(U),(1.-g.y)*length(V));
  x*=mix(.30,1.,smoothstep(0.,.62,m.y))*mix(.42,1.,smoothstep(0.,.40,m.x))*mix(.6,1.,smoothstep(0.,.3,g.y*length(V)));}
 if(k==3)x*=(1.-GO.z)*(1.-.4*smoothstep(0.,.32,off));
 // Fire in a painting and the flames of the lamps are brighter than paint.
 if(k==3)x+=c.rgb*smoothstep(.66,.98,lum(c.rgb))*smoothstep(.16,.46,c.r-c.b)*.6*(1.+J*2.);
 if(own>0.)x+=c.rgb*own*smoothstep(.55,.92,lum(c.rgb))*1.25*(1.+J);
 if(k==2){vec2 q=min(g,1.-g);x*=mix(.66,1.,smoothstep(0.,.022,min(q.x,q.y)));}
 if(Z>0.){vec2 h=u*Y,q=abs(fract(h-.5)-.5),f=fwidth(h);float m=1.-smoothstep(0.,1.6,min(q.x/f.x,q.y/f.y));x=mix(x,x*.32,m*.7*Z);
  if(Q.z>0.&&floor(h)==Q.xy)x=mix(x,x*vec3(1.7,.55,.4)+vec3(.12,.0,.0),.75);}
 // Whoever is struck flares up for a moment.
 if(k==0&&K.x+K.y+K.z>0.)x+=K*c.a*(.12+lum(c.rgb)*.85);
 // Without the lens of the glass (\`after.ts\`) bright places burn out here.
 if(q0<=0.)x=x/(1.+max(0.,max(x.r,max(x.g,x.b))-.72)*.55);
 float a=c.a*O;
 if(k==2){vec2 q=min(g,1.-g)/fwidth(g);a*=clamp(min(q.x,q.y)+.5,0.,1.);}
 // Old varnish gives back what stands on it, dimmer the higher it is.
 if(k==4)a*=pow(max(0.,1.-g.y),1.7);
 o=vec4(x*a,a*(k==4?.55:1.));}`;

export const VEIL_VERT = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a*2.-1.,0.,1.);}`;

/** The lamps' light at a point of the air, for what hangs there. */
export const LIT = `vec3 lit(vec3 p){vec3 l=A;for(int j=0;j<5;j++){if(L[j].w<=0.)continue;float e=distance(p,L[j].xyz);l+=W*L[j].w/(1.+e*e*.16);}
 vec3 v=P0-p;l+=P1*2.2*max(0.,-v.z/length(v))/(1.+dot(v,v)*.05);if(B0.w>0.){float e=distance(p,B0.xyz);l+=B1*B0.w/(1.+e*e*.5);}return l;}`;
