/*
 * OS DESENHOS DO PLANETA, na linguagem da placa de vídeo (GLSL). Quem usa é planet.ts.
 *  - COLOR e RELIEF rodam uma vez por planeta e pintam o mapa da superfície: cores e relevo,
 *    feitos só de ruído matemático (crateras, faixas, nuvens). Nenhuma imagem é baixada.
 *  - SCENE roda a cada quadro: enrola o mapa numa esfera, gira e aplica a luz do Sol.
 * TIPO: 1 Mercúrio, 2 Vênus, 3 Marte, 4 Júpiter, 5 Saturno. Cada programa só leva a própria receita.
 */
export const VERTEX = `
attribute vec2 p;
varying vec2 v;
void main(){ v = p * 0.5 + 0.5; gl_Position = vec4(p, 0.0, 1.0); }`;

const NOISE = `
precision highp float; varying vec2 v;
float h31(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.x + p.y) * p.z); }
vec3 h33(vec3 p){ p = fract(p * vec3(0.1031, 0.1030, 0.0973)); p += dot(p, p.yxz + 33.33); return fract((p.xxy + p.yxx) * p.zyx); }
float n3(vec3 p){ p += 91.7; vec3 i = floor(p), f = fract(p); f = f*f*f*(f*(f*6.0-15.0)+10.0);
return mix(mix(mix(h31(i), h31(i+vec3(1,0,0)), f.x), mix(h31(i+vec3(0,1,0)), h31(i+vec3(1,1,0)), f.x), f.y),
mix(mix(h31(i+vec3(0,0,1)), h31(i+vec3(1,0,1)), f.x), mix(h31(i+vec3(0,1,1)), h31(i+vec3(1,1,1)), f.x), f.y), f.z); }
float fbm(vec3 p){ float s = 0.0, a = 0.5; for(int i=0;i<7;i++){ s += a * n3(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }
float crista(vec3 p){ float s = 0.0, a = 0.5; for(int i=0;i<6;i++){ s += a * (1.0 - abs(2.0 * n3(p) - 1.0)); p = p * 2.1 + 3.7; a *= 0.5; } return s; }
float crateras(vec3 p, float chance){ p += 40.0; vec3 i = floor(p), f = fract(p); float s = 0.0;
for(int x=-1;x<=1;x++) for(int y=-1;y<=1;y++) for(int z=-1;z<=1;z++){ vec3 g = vec3(float(x),float(y),float(z)); vec3 r = h33(i+g);
if(h31(i+g+17.0) > chance) continue; float raio = 0.18 + 0.32 * r.x * r.y; float d = length(g + 0.2 + 0.6 * r - f) / raio;
s += (smoothstep(0.55, 1.0, d) - 1.0) * step(d, 1.0) * 0.9 + 0.45 * exp(-pow((d - 1.0) * 5.0, 2.0)); } return s; }
float altura(vec3 d){

#if TIPO == 1
return fbm(d*3.0)*0.9 + crateras(d*2.6,0.55)*0.34 + crateras(d*6.0,0.6)*0.2 + crateras(d*14.0,0.6)*0.1 + crateras(d*30.0,0.5)*0.05;
#elif TIPO == 2
return fbm(d*2.0 + fbm(d*3.0))*0.25;
#elif TIPO == 3
return fbm(d*2.2)*1.1 + crista(d*3.4 + fbm(d*2.0))*0.5 + crateras(d*5.0,0.4)*0.14 + crateras(d*13.0,0.45)*0.07 + fbm(d*26.0)*0.12;
#else
return 0.0;
#endif
}
vec3 direcao(vec2 uv){ float lon = uv.x * 6.2831853, lat = (uv.y - 0.5) * 3.14159265; return vec3(cos(lat)*cos(lon), sin(lat), cos(lat)*sin(lon)); }
`;

export const COLOR = `${NOISE}
vec3 faixas(vec3 d, float forca){
vec3 e = d * vec3(2.6, 11.0, 2.6); float t1 = fbm(e + fbm(d*vec3(5.0,16.0,5.0))*1.6), t2 = fbm(d*vec3(9.0,34.0,9.0) + t1*2.2);
float y = d.y + (t1 - 0.5) * 0.085 * forca + (t2 - 0.5) * 0.035 * forca;
float b = 0.5 + 0.5 * sin(y * 17.0 + 0.6) * 0.62 + (n3(vec3(y * 13.0, 3.0, 1.0)) - 0.5) * 0.75;
return vec3(clamp(b, 0.0, 1.0), t1, t2); }
void main(){ vec3 d = direcao(v), c; float lat = abs(d.y);
#if TIPO == 1
{ float h = altura(d), m = fbm(d*2.0+9.0); c = mix(vec3(0.27,0.25,0.24), vec3(0.72,0.67,0.61), smoothstep(0.15,0.85,h)); c = mix(c, vec3(0.50,0.43,0.37), smoothstep(0.45,0.7,m)*0.5); c *= 0.8 + 0.4*fbm(d*18.0); }
#elif TIPO == 2
{ vec3 q = d*vec3(1.4,3.4,1.4); float a = fbm(q + vec3(0.0, lat*1.5, 0.0)), b = fbm(q*1.5 + a*3.0), e = fbm(q*3.0 + b*3.4);
c = mix(vec3(0.62,0.36,0.16), vec3(0.97,0.86,0.63), smoothstep(0.25,0.72,b*0.6+e*0.45)); c = mix(c, vec3(0.80,0.52,0.25), smoothstep(0.5,0.8,a)*0.45); }
#elif TIPO == 3
{ float h = altura(d), m = fbm(d*1.7+4.0+fbm(d*4.0)*0.6); c = mix(vec3(0.44,0.23,0.16), vec3(0.83,0.58,0.42), smoothstep(0.35,1.2,h)); c = mix(c, vec3(0.21,0.14,0.12), smoothstep(0.46,0.60,m)*0.78); c *= 0.82 + 0.36*fbm(d*22.0);
float gelo = smoothstep(0.90, 0.945, lat + (fbm(d*9.0)-0.5)*0.09 + (d.y < 0.0 ? 0.015 : 0.0)); c = mix(c, vec3(0.95,0.93,0.92), gelo); }
#elif TIPO == 4
{ vec3 f = faixas(d, 1.0); c = mix(vec3(0.55,0.31,0.18), vec3(0.95,0.88,0.77), smoothstep(0.18,0.78,f.x)); c = mix(c, vec3(0.80,0.56,0.38), smoothstep(0.45,0.7,f.y)*0.35); c *= 0.86 + 0.28*f.z;
c = mix(c, vec3(0.46,0.40,0.38)*(0.7+0.6*f.y), smoothstep(0.62,0.95,lat)*0.75);
float lon = atan(d.z, d.x); vec2 q = vec2((lon - 1.1)*0.93, d.y + 0.37) / vec2(0.23, 0.105); float r = length(q + (f.yz-0.5)*0.35);
float giro = fbm(vec3(q*1.4, 2.0) + r*1.5); c = mix(c, vec3(0.94,0.86,0.76), smoothstep(1.5,1.05,r)*0.65); c = mix(c, mix(vec3(0.68,0.26,0.14), vec3(0.85,0.47,0.30), giro), smoothstep(1.05,0.78,r)); }
#else
{ vec3 f = faixas(d, 0.3); c = mix(vec3(0.72,0.57,0.36), vec3(0.96,0.88,0.69), smoothstep(0.1,0.85,f.x)); c = mix(c, vec3(0.62,0.58,0.46), smoothstep(0.75,1.0,lat)*0.6); c *= 0.94 + 0.12*f.z; }
#endif
gl_FragColor = vec4(c, 1.0); }`;

// O quanto a superfície sobe para o lado (r) e para cima (g)
export const RELIEF = `${NOISE}
void main(){ vec3 d = direcao(v);
float e = 0.0032;
vec3 l = normalize(vec3(-d.z, 0.0001, d.x)), c = cross(l, d);
float h = altura(d);
vec2 g = vec2(altura(normalize(d + l*e)) - h, altura(normalize(d + c*e)) - h) / e;
gl_FragColor = vec4(clamp(g * 0.045 + 0.5, 0.0, 1.0), 0.0, 1.0);
}`;

export const SCENE = `
precision highp float; varying vec2 v; uniform vec2 uTela, uCentro; uniform float uRaio, uTempo, uTipo, uVis; uniform sampler2D uCor, uRelevo;
float h11(float x){ return fract(sin(x * 127.1) * 43758.5453); } float n1(float x){ float i = floor(x), f = fract(x); return mix(h11(i), h11(i+1.0), f*f*(3.0-2.0*f)); }
float anel(float r){ float a = smoothstep(1.24,1.30,r) * smoothstep(2.28,2.22,r); a *= mix(0.35, 1.0, smoothstep(1.48,1.56,r)); a *= 1.0 - 0.93 * smoothstep(1.93,1.96,r) * smoothstep(2.05,2.02,r); return a * (0.55 + 0.45 * n1(r*70.0)) * (0.8 + 0.2 * n1(r*260.0)); }
void main(){
vec2 p = (v * uTela - uCentro) / uRaio; float r = length(p), px = 1.6 / uRaio; bool temAnel = uTipo > 4.5;
if(r > (temAnel ? 2.4 : 1.9)){ gl_FragColor = vec4(0.0); return; }
vec3 L = normalize(vec3(-0.62, 0.50, 0.52));
vec3 N = temAnel ? normalize(vec3(0.30, 0.86, 0.36)) : normalize(vec3(0.24, 0.96, 0.10));
vec3 X = normalize(cross(N, vec3(0.0,0.0,1.0))), Z = cross(X, N);
vec3 luzAr = uTipo < 1.5 ? vec3(0.55,0.60,0.75) : uTipo < 2.5 ? vec3(1.0,0.80,0.50) : uTipo < 3.5 ? vec3(0.95,0.60,0.45) : vec3(0.95,0.82,0.70);
vec3 cor = vec3(0.0); float alfa = 0.0; float z = -9.0;
if(r < 1.0){ z = sqrt(1.0 - r*r); vec3 n = vec3(p, z); vec3 d = vec3(dot(n,X), dot(n,N), dot(n,Z));
vec2 uv = vec2(fract(atan(d.z, d.x)/6.2831853 + uTempo), asin(clamp(d.y,-1.0,1.0))/3.14159265 + 0.5);
vec3 base = texture2D(uCor, uv).rgb; vec2 g = (texture2D(uRelevo, uv).rg - 0.502) / 0.045;
vec3 lado = normalize(cross(N, n) + 1e-4), cima = cross(n, lado); float f = uTipo < 1.5 ? 0.20 : 0.13; vec3 nb = normalize(n - (lado * -g.x + cima * g.y) * f * smoothstep(0.0,0.35,z));
float geral = dot(n, L), luz = smoothstep(-0.06, 0.16, geral) * max(0.0, mix(geral, dot(nb, L), uTipo > 3.5 ? 0.0 : 1.0));
cor = base * base * (luz * (uTipo < 1.5 ? 2.1 : uTipo < 2.5 ? 1.15 : uTipo < 3.5 ? 1.6 : 1.2) + 0.006); cor *= mix(0.55, 1.0, pow(z, 0.45));
cor += luzAr * pow(1.0 - z, 3.0) * smoothstep(-0.1, 0.6, geral) * (uTipo < 1.5 ? 0.10 : 0.28);
if(temAnel){ float t = -dot(n, N) / dot(L, N); if(t > 0.0) cor *= 1.0 - 0.75 * anel(length(n + L*t)); }
alfa = smoothstep(1.0, 1.0 - px, r); cor = (sqrt(cor) + vec3(0.15,0.09,0.25) * (1.0 - smoothstep(-0.15, 0.55, geral))) * alfa; }
float fora = max(r - 1.0, 0.0), lado2 = smoothstep(-0.35, 1.0, dot(normalize(p + 1e-4), normalize(L.xy)));
float halo = (exp(-fora*30.0)*0.42 + exp(-fora*6.0)*0.13) * lado2 * smoothstep(temAnel ? 2.3 : 1.85, 1.2, r) * (1.0 - alfa); cor += luzAr * halo; alfa = max(alfa, halo * 0.6);
if(temAnel){ float za = -(N.x*p.x + N.y*p.y)/N.z; vec3 P = vec3(p, za); float ra = length(P), a = anel(ra); if(za > z || r > 1.0){ vec3 ca = mix(vec3(0.66,0.54,0.40), vec3(0.95,0.87,0.72), n1(ra*24.0)); float t = dot(P, L); if(t < 0.0) ca *= mix(0.06, 1.0, smoothstep(0.96, 1.04, length(P - L*t))); a *= 0.92; cor = mix(cor, ca, a); alfa = mix(alfa, 1.0, a); } }
gl_FragColor = vec4(cor, alfa) * uVis; }`;
