// A moon halo over hills at night. The rings are not drawn: light is traced through hexagonal ice crystals and lands where it lands.
// gcc -O3 -march=native -ffast-math -fopenmp halo.c -lm -o halo ; ./halo W H hfov pitch moonaz millions out.ppm seed
#include <stdio.h>
#include <stdlib.h>
#include <math.h>
#include <string.h>
#include <stdint.h>
#include <omp.h>
typedef struct{float x,y,z;}V; static inline V v(float x,float y,float z){V a={x,y,z};return a;}
static inline V add(V a,V b){return v(a.x+b.x,a.y+b.y,a.z+b.z);} static inline V mul(V a,float s){return v(a.x*s,a.y*s,a.z*s);} static inline float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;} static inline V cross(V a,V b){return v(a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x);} static inline V norm(V a){return mul(a,1/sqrtf(dot(a,a)));}
typedef struct{uint64_t s;}R; static inline uint32_t rn(R*r){r->s=r->s*6364136223846793005ULL+1442695040888963407ULL;uint64_t x=r->s;return (uint32_t)(((x>>22)^x)>>(22+(x>>61)));} static inline float rf(R*r){return rn(r)*2.3283064e-10f;} static float gs(R*r){return sqrtf(-2*logf(rf(r)+1e-9f))*cosf(6.2831853f*rf(r));}
int W,H; float F,cp,sp; const float D=M_PI/180;
// world: x right, y forward, z up. camera looks along y, pitched up
int ST=0; // upright pictures use a stereographic lens, which keeps circles round
static inline int proj(V d,float*px,float*py,float*c){float f=d.y*cp+d.z*sp,u=-d.y*sp+d.z*cp;if(ST){float k=2/(1+f);if(f<-.4f)return 0;*px=W*.5f+F*k*d.x;*py=H*.5f-F*k*u;*c=(1+f)*.5f;}else{if(f<.08f)return 0;*px=W*.5f+F*d.x/f;*py=H*.5f-F*u/f;*c=f;}return *px>=0&&*py>=0&&*px<W-1&&*py<H-1;}
static inline V pix(float x,float y){float a=(x-W*.5f)/F,b=(H*.5f-y)/F;if(ST){float q=(a*a+b*b)/4,f=(1-q)/(1+q),k=1/(1+q);a*=k;b*=k;return v(a,f*cp-b*sp,f*sp+b*cp);}return norm(v(a,cp-b*sp,sp+b*cp));}
static float hs(int x,int y,int s){uint32_t h=x*374761393u+y*668265263u+s*2147483647u;h=(h^(h>>13))*1274126177u;return ((h^(h>>16))&0xffffff)/16777215.f;}
static float vn(float x,float y,int s){int i=floorf(x),j=floorf(y);float a=x-i,b=y-j;a=a*a*a*(a*(a*6-15)+10);b=b*b*b*(b*(b*6-15)+10);float p=hs(i,j,s),q=hs(i+1,j,s),r=hs(i,j+1,s),t=hs(i+1,j+1,s);return p+(q-p)*a+(r-p)*b+(p-q-r+t)*a*b;}
static float fb(float x,float y,int o,int s){float t=0,a=.5f;for(int i=0;i<o;i++){t+=a*vn(x,y,s+i);float u=x*1.6f-y*1.2f;y=x*1.2f+y*1.6f;x=u;a*=.5f;}return t;}
#define N 4096
float *T; float CELL=9.f; // metres
static float ter(float x,float y){ // ridges, with slopes that calm the detail on them the way erosion does
  float wx=x+520*(fb(x/2600,y/2600,3,70)-.5f),wy=y+520*(fb(x/2600+9,y/2600,3,71)-.5f),t=0,a=1,px=wx/3100,py=wy/3100,w=1,tot=0;
  for(int i=0;i<11;i++){float n=1-fabsf(2*vn(px,py,i+11)-1);n=n*n*(1.35f-.35f*n);t+=a*n*w;tot+=a;w=fminf(1,fmaxf(.12f,n*1.5f));a*=.40f;float u=px*1.64f-py*1.14f;py=px*1.14f+py*1.64f;px=u;}
  return t/tot*1.5f;}
static inline float hgt(float x,float y){float a=x/CELL+N/2,b=y/CELL+40;if(a<1||b<1||a>N-2||b>N-2)return -400;int i=a,j=b;a-=i;b-=j;float*p=T+j*N+i;return (p[0]*(1-a)+p[1]*a)*(1-b)+(p[N]*(1-a)+p[N+1]*a)*b;}
int main(int c,char**a){W=atoi(a[1]);H=atoi(a[2]);float hf=atof(a[3])*D,pitch=atof(a[4])*D,maz=atof(a[5])*D;long M=atol(a[6])*1000000L;int seed=c>8?atoi(a[8]):1;ST=H>W;F=ST?W*.25f/tanf(hf/4):W*.5f/tanf(hf/2);cp=cosf(pitch);sp=sinf(pitch);
  float mel=25*D;V moon=v(sinf(maz)*cosf(mel),cosf(maz)*cosf(mel),sinf(mel));
  // ---- crystals
  float*A=calloc((size_t)W*H*3,4);int nt=omp_get_max_threads();float**P=malloc(nt*sizeof*P);for(int t=0;t<nt;t++)P[t]=calloc((size_t)W*H*3,4);
  V mu=norm(cross(v(0,0,1),moon)),mw=cross(moon,mu);
  #pragma omp parallel
  {R r={88172645463325252ULL*(omp_get_thread_num()+3)+seed};for(int i=0;i<9;i++)rn(&r);float*Q=P[omp_get_thread_num()];
  #pragma omp for schedule(static)
  for(long k=0;k<M;k++){
    float kind=rf(&r),hh;V ax; // axis of the prism
    if(kind<.60f){float z=2*rf(&r)-1,p=6.2831853f*rf(&r),q=sqrtf(1-z*z);ax=v(q*cosf(p),q*sinf(p),z);hh=.7f+rf(&r);} // tumbling
    else if(kind<.83f){float t=1.6f*D*gs(&r),p=6.2831853f*rf(&r);ax=v(sinf(t)*cosf(p),sinf(t)*sinf(p),cosf(t));hh=.18f+.2f*rf(&r);} // flat plates, falling level
    else {float t=.9f*D*gs(&r),p=6.2831853f*rf(&r);ax=v(cosf(t)*cosf(p),cosf(t)*sinf(p),sinf(t));hh=2.2f+rf(&r);} // pencils, lying down
    V e=fabsf(ax.z)<.9f?norm(cross(ax,v(0,0,1))):norm(cross(ax,v(1,0,0))),f=cross(ax,e);float s0=1.0471976f*rf(&r);V n[8];float d[8];
    for(int i=0;i<6;i++){float g=s0+i*1.0471976f;n[i]=add(mul(e,cosf(g)),mul(f,sinf(g)));d[i]=.8660254f;}n[6]=ax;n[7]=mul(ax,-1);d[6]=d[7]=hh;
    float lr=.266f*D*sqrtf(rf(&r)),lp=6.2831853f*rf(&r);V dir=norm(mul(add(moon,add(mul(mu,lr*cosf(lp)),mul(mw,lr*sinf(lp)))),-1));
    float br=sqrtf(1+hh*hh);V b1=norm(cross(dir,fabsf(dir.z)<.9f?v(0,0,1):v(1,0,0))),b2=cross(dir,b1);float rr=br*sqrtf(rf(&r)),rp=6.2831853f*rf(&r);V o=add(add(mul(b1,rr*cosf(rp)),mul(b2,rr*sinf(rp))),mul(dir,-br*2));
    float t0=-1e9,t1=1e9;int fi=-1;for(int i=0;i<8;i++){float dn=dot(dir,n[i]),q=d[i]-dot(o,n[i]);if(fabsf(dn)<1e-7f){if(q<0){t0=1e9;break;}continue;}float t=q/dn;if(dn<0){if(t>t0){t0=t;fi=i;}}else if(t<t1)t1=t;}
    if(t0>=t1||fi<0)continue;o=add(o,mul(dir,t0));float wl=rf(&r),ior=1.3065f+.0125f*wl*(.72f+.28f*wl); // red bends least
    int in=0;V nn=n[fi],out=dir;int ok=0;
    for(int b=0;b<9;b++){float ci=-dot(out,nn),eta=in?ior:1/ior;/*nn faces the ray*/float k2=1-eta*eta*(1-ci*ci),R0=1;float ct=0;if(k2>0){ct=sqrtf(k2);float n1=in?ior:1,n2=in?1:ior,rs=(n1*ci-n2*ct)/(n1*ci+n2*ct),rp2=(n1*ct-n2*ci)/(n1*ct+n2*ci);R0=.5f*(rs*rs+rp2*rp2);}
      if(rf(&r)<R0){out=add(out,mul(nn,2*ci));if(!in){ok=1;break;}}
      else{out=add(mul(out,eta),mul(nn,eta*ci-ct));if(in){ok=1;break;}in=1;}
      t1=1e9;fi=-1;for(int i=0;i<8;i++){float dn=dot(out,n[i]);if(dn>1e-6f){float t=(d[i]-dot(o,n[i]))/dn;if(t<t1){t1=t;fi=i;}}}
      if(fi<0)break;o=add(o,mul(out,t1<0?0:t1));nn=mul(n[fi],-1);}
    if(!ok||dot(out,dir)>.9998f)continue;float x,y,cs;V look=mul(norm(out),-1);if(look.z<-.02f||!proj(look,&x,&y,&cs))continue;
    float g=ST?1/(cs*cs):1/(cs*cs*cs);x+=rf(&r)-.5f;y+=rf(&r)-.5f;int ix=x,iy=y;if(ix<0||iy<0||ix>=W||iy>=H)continue;float*q=Q+((size_t)iy*W+ix)*3;
    q[0]+=g*fmaxf(0,1.5f-4.f*wl*wl*1.2f);q[1]+=g*fmaxf(0,1.5f-5.6f*(wl-.48f)*(wl-.48f)*4);q[2]+=g*fmaxf(0,1.65f-4.6f*(1-wl)*(1-wl));}
  }
  for(int t=0;t<nt;t++){for(size_t i=0;i<(size_t)W*H*3;i++)A[i]+=P[t][i];free(P[t]);}
  float sum[3]={0};for(size_t i=0;i<(size_t)W*H*3;i++)sum[i%3]+=0;double S[3]={0};for(size_t i=0;i<(size_t)W*H*3;i++)S[i%3]+=A[i];
  float per=3.2e6f*(F/1400.f)*(F/1400.f)/M;for(size_t i=0;i<(size_t)W*H*3;i++)A[i]*=per*(S[1]/S[i%3]); 
  for(int pass=0;pass<2;pass++){float*B=malloc((size_t)W*H*12);int rad=pass?1:2; // calm the grain
    #pragma omp parallel for
    for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int k=0;k<3;k++){float s=0,w=0;for(int j=-rad;j<=rad;j++)for(int i=-rad;i<=rad;i++){int X=x+i,Y=y+j;if(X<0||Y<0||X>=W||Y>=H)continue;float g=exp(-(i*i+j*j)/(1.1f*rad*rad));s+=g*A[((size_t)Y*W+X)*3+k];w+=g;}B[((size_t)y*W+x)*3+k]=s/w;}
    free(A);A=B;}
  // ---- land
  T=malloc((size_t)N*N*4);
  #pragma omp parallel for schedule(dynamic,16)
  for(int j=0;j<N;j++)for(int i=0;i<N;i++){float x=(i-N/2)*CELL,y=(j-40)*CELL,far=fminf(1,fmaxf(0,(y-300)/6000));float h=ter(x+40100+seed*977,y+18200);T[j*N+i]=(h-.42f)*(560+520*far)-330+fminf(0,(y-1500)*.12f);}
  float cz=210;V cam=v(0,0,cz);
  uint8_t*O=malloc((size_t)W*H*3);
  #pragma omp parallel for schedule(dynamic,8)
  for(int y=0;y<H;y++)for(int x=0;x<W;x++){float C[3]={0,0,0};
    {V d=pix(x+.5f,y+.5f);float el=asinf(d.z),cg=dot(d,moon),th=acosf(fminf(1,cg))/D;size_t I=((size_t)y*W+x)*3;
      // sky
      float ez=fmaxf(0,el),hz=expf(-ez*4.2f),low=expf(-ez*13);float ph=.75f*(1+cg*cg);
      float s[3]={.0016f+.0040f*hz+.0034f*low,.0034f+.0110f*hz+.0085f*low,.0100f+.0260f*hz+.0110f*low};for(int k=0;k<3;k++)s[k]*=.62f+.38f*ph;
      // thin high cloud, seen at a slant
      float sx=0,sy=0,veil=0;if(d.z>.02f){float q=1/(d.z+.10f);sx=d.x*q;sy=d.y*q;float wa=fb(sx*1.3f+4,sy*1.3f,4,31);veil=fb(sx*2.1f+wa*1.7f,sy*.75f+wa*1.2f,8,40);veil=fminf(1,fmaxf(0,(veil-.26f)*2.3f));}
      float ex=fminf(1,el/(9*D));if(ex<0)ex=0;float ha=(.62f+.62f*veil)*ex;for(int k=0;k<3;k++)s[k]+=.125f*A[I+k]/(1+.10f*A[I+k])*ha*(k==0?.98f:k==1?.97f:1.16f);
      float au=.040f/(1+th*th*.10f)+.55f/(1+th*th*1.6f)+.0055f*expf(-th/14);s[0]+=au*1.05f;s[1]+=au*1.0f;s[2]+=au*.93f;float ve=veil*(.0016f+.030f/(1+th*.42f));s[0]+=ve*.9f;s[1]+=ve;s[2]+=ve*1.12f;
      if(th<.62f){float e=fminf(1,(.62f-th)*F*D/1.4f);for(int k=0;k<3;k++)s[k]+=e*(k==2?2.2f:2.6f);}
      for(int k=0;k<3;k++)C[k]=s[k];
      // stars
      if(d.z>.03f&&th>2){float gx=x/ (W/300.f),gy=y/(W/300.f);int ix=gx,iy=gy;for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){float q=hs(ix+i,iy+j,900+seed);if(q>.055f)continue;float ux=(ix+i+hs(ix+i,iy+j,901))*(W/300.f),uy=(iy+j+hs(ix+i,iy+j,902))*(W/300.f),b=powf(hs(ix+i,iy+j,903),12)*.8f+.016f,rr=((x-ux)*(x-ux)+(y-uy)*(y-uy))/(W/2880.f*W/2880.f);b*=expf(-rr/1.5f)*(1-.75f*veil)*fminf(1,el/(14*D))*fminf(1,th/20);float t=hs(ix+i,iy+j,904);C[0]+=b*(.8f+.3f*t);C[1]+=b*.92f;C[2]+=b*(1.15f-.25f*t);}}
      // land and the mist lying in it
      float fogH=-165,fs=46,den=.0016f;
      if(d.z<.42f){float t=30,tp=30;int hit=0;while(t<34000){float px=d.x*t,py=d.y*t,pz=cz+d.z*t,h=hgt(px,py);if(pz<h){hit=1;break;}if(pz>1500)break;tp=t;t+=fmaxf(3.f+t*.0011f,(pz-h)*.33f);}
        if(hit){for(int i=0;i<9;i++){float m=(t+tp)/2;if(cz+d.z*m<hgt(d.x*m,d.y*m))t=m;else tp=m;}
          float px=d.x*t,py=d.y*t,e=CELL*.8f+t*.0009f;V n=norm(v(hgt(px-e,py)-hgt(px+e,py),hgt(px,py-e)-hgt(px,py+e),2*e));float wood=fb(px/7,py/7,3,55);float l=fmaxf(0,dot(n,moon)),rim=powf(1-fmaxf(0,-dot(n,d)),4);
          float amb=.35f+.65f*n.z,g=(.0019f*amb+.017f*l*l+.007f*rim)*(.45f+1.1f*wood);C[0]=g*.62f;C[1]=g*.86f;C[2]=g*1.18f;
        } else t=30000;
        // fog: thick below, thin air above
        float z0=cz,z1=cz+d.z*fminf(t,30000),dz=z1-z0,ti=fminf(t,30000),od;if(fabsf(dz)<1)od=expf(-(z0-fogH)/fs)*ti;else od=ti*fs*(expf(-(fminf(z0,z1)-fogH)/fs)-expf(-(fmaxf(z0,z1)-fogH)/fs))/fabsf(dz);
        float bx=d.x*(d.z<0?(cz-fogH-30)/-d.z:ti),by=d.y*(d.z<0?(cz-fogH-30)/-d.z:ti);float bw=fb(bx/700,by/700,4,83),roll=fb(bx/420+bw*1.4f+3,by/300+bw,6,81);float bank=.35f+1.3f*roll;od=od*den*bank;float air=ti*.000060f*(z1>1200?.35f:1);
        float hg=(1-.42f)/powf(1+.42f-1.30f*cg,1.5f);float mz=expf(-fmaxf(0,z1-fogH)/160);
        float fr=1-expf(-fminf(od,30)),ar=1-expf(-air);float fc=(.0075f+.0150f*hg)*(.42f+1.15f*roll);float f3[3]={fc*.50f,fc*.84f,fc*1.36f};float ac[3]={.0042f+.0060f*hg,.0105f+.0082f*hg,.0225f+.0100f*hg};
        if(hit){for(int k=0;k<3;k++)C[k]=C[k]*(1-ar)+ac[k]*ar;} for(int k=0;k<3;k++)C[k]=C[k]*(1-fr)+f3[k]*fr;(void)mz;
      }}
    // film
    float gr=(hs(x,y,5)+hs(x,y,6)-1)*.007f;float dx=(x-W*.5f)/W,dy=(y-H*.5f)/H,vg=1-.34f*(dx*dx+dy*dy);
    for(int k=0;k<3;k++){float q=C[k]*2.55f*vg;q=(q*(2.51f*q+.03f))/(q*(2.43f*q+.59f)+.14f);q=powf(fmaxf(0,q),1/2.2f)+gr;O[((size_t)y*W+x)*3+k]=(uint8_t)(255*fminf(1,fmaxf(0,q))+.5f);}
  }
  FILE*f=fopen(a[7],"wb");fprintf(f,"P6\n%d %d\n255\n",W,H);fwrite(O,1,(size_t)W*H*3,f);fclose(f);return 0;}
