// Kulisse hinter Hauptmenü und Ladebildschirm : ein Bild der Welt, in der es weitergeht (bilder/wald.webp, stadt.webp, naht.webp oder aeterna.webp, gemalt von werkzeuge/kulisse.mjs)
// mit Tiefenkarte. Ein kleiner Shader verschiebt nahe und ferne Ebenen gegeneinander (Maus und ruhiges Schwanken), dazu ziehen
// Nebelbänke zwischen den Stämmen, Kerzen und das Grün in der Maske atmen, Sporen steigen auf.
// Ohne WebGL oder mit „Bewegung reduzieren“ steht das Bild still. Lädt kein drei.js.
// je Welt: Bild, Tiefe und wohin die Fahrt beim Aufbruch geht (die Maske des Requiems, Anteil von links und unten)
const WELTEN = {
  wald: { bild: new URL('../bilder/wald.webp?v=r0.7', import.meta.url).href, tiefe: new URL('../bilder/wald_tiefe.webp?v=r0.7', import.meta.url).href, ziel: [0.68, 0.66] },
  stadt: { bild: new URL('../bilder/stadt.webp?v=r0.7', import.meta.url).href, tiefe: new URL('../bilder/stadt_tiefe.webp?v=r0.7', import.meta.url).href, ziel: [0.6, 0.62] },
  naht: { bild: new URL('../bilder/naht.webp?v=r0.7', import.meta.url).href, tiefe: new URL('../bilder/naht_tiefe.webp?v=r0.7', import.meta.url).href, ziel: [0.64, 0.62] },
  aeterna: { bild: new URL('../bilder/aeterna.webp?v=r0.7', import.meta.url).href, tiefe: new URL('../bilder/aeterna_tiefe.webp?v=r0.7', import.meta.url).href, ziel: [0.57, 0.61] },
};

const VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const FS = `precision highp float;
varying vec2 v;uniform sampler2D bild,tiefe;uniform vec2 mass,schub,ziel;uniform float zeit,zoom,da,dunkel;
float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
float fbm(vec2 p){return n(p)*.55+n(p*2.1+7.)*.3+n(p*4.3+3.)*.15;}
void main(){
  // Bild deckend einpassen (16:9), auf schmalen Schirmen rückt der Ausschnitt zum Riesen
  float a=mass.x/mass.y,b=16./9.;vec2 g=a>b?vec2(1.,b/a):vec2(a/b,1.);
  vec2 m=vec2(mix(.62,.5,clamp(g.x,0.,1.)*step(.999,g.x)),.5);
  vec2 q=(v-.5)*g/1.07;
  vec2 u=m+q;float t=0.;
  // Von nah nach fern suchen, welche Ebene hier zu sehen ist: nahe Teile verschieben sich mehr, beim Aufbruch wachsen sie schneller.
  // Trifft der Strahl einen viel näheren Gegenstand, war dort verdeckter Hintergrund: dann den Hintergrund daneben nehmen, sonst steht die
  // Figur doppelt da
  vec2 w0=m+q-ziel,uv=u;
  for(int i=0;i<16;i++){float e=1.-float(i)/15.;u=w0/(1.+zoom*(.8+e*.55))+ziel-schub*(e-.42);t=texture2D(tiefe,vec2(u.x,1.-u.y)).r;
    if(t>=e){if(t>e+.14&&i>0){u=uv;t=e;}else u=w0/(1.+zoom*(.8+t*.55))+ziel-schub*(t-.42);break;}uv=u;}
  vec3 c=texture2D(bild,vec2(u.x,1.-u.y)).rgb;
  float hell=max(c.r,max(c.g,c.b)),warm=smoothstep(.12,.4,c.r-c.b)*smoothstep(.6,.95,hell);
  // Schwache Stellen glimmen, Kerzen atmen
  float gruen=smoothstep(.12,.4,c.g-max(c.r*.92,c.b))*smoothstep(.55,.9,hell);c+=c*gruen*.3*sin(zeit*1.6);
  c+=c*warm*(.09*sin(zeit*1.3+u.x*30.)+.05*sin(zeit*7.1+u.x*90.));
  // Nebelbänke: vor dem Fernen, hinter dem Nahen, nur unten
  vec2 w=u*vec2(16./9.,1.);
  for(int i=0;i<3;i++){float f=float(i),e=.1+f*.19;float s=fbm(vec2(w.x*(1.7+f*.6)-zeit*(.012+f*.011)+f*9.,w.y*(5.+f)+f*4.));
    float d=smoothstep(.46,.62,s)*smoothstep(.40-f*.07,.12-f*.02,u.y)*step(t,e);c=mix(c,vec3(.60,.55,.45)*(1.-f*.14),d*.34);}
  // aufsteigende Lichter (Sporen)
  for(int i=0;i<22;i++){float f=float(i),r=h(vec2(f,2.7)),y=fract(r+zeit*(.008+.012*h(vec2(f,5.1)))),x=h(vec2(f,9.3))+.012*sin(zeit*.4+f);float e=.05+.6*h(vec2(f,1.9));
    float l=length((u-vec2(x,y))*vec2(16./9.,1.)),gr=.0009+.0022*e;c+=mix(vec3(1.,.95,.82),vec3(1.,.80,.52),step(.7,h(vec2(f,4.4))))*(smoothstep(gr,gr*.45,l)+.16*smoothstep(gr*5.,0.,l))*step(t,e+.02)*sin(y*3.1416);}
  vec2 r=(v-.5)*vec2(1.05,1.);c*=1.-.55*smoothstep(.35,.95,length(r)*1.35);
  c=mix(vec3(.078,.067,.047),c*(1.-dunkel),da);
  gl_FragColor=vec4(c,1.);
}`;

export function kulisseStarten(canvas, { ruhig = false, welt = 'wald' } = {}) {
  const { bild: BILD, tiefe: TIEFE, ziel } = WELTEN[welt] || WELTEN.wald;
  const notbild = () => { canvas.style.background = `#140C0B url("${BILD}") 66% 50% / cover no-repeat`; };
  let lauf = true, raf = 0, aufT = -1, daT = -1, t0 = performance.now(), mx = 0, my = 0, sx = 0, sy = 0, fertig = false;
  const gl = canvas.getContext('webgl', { antialias: false, alpha: false, depth: false, powerPreference: 'low-power' });
  if (!gl) { notbild(); return { aufbruch() {}, stop() {} }; }
  const sh = (art, q) => { const s = gl.createShader(art); gl.shaderSource(s, q); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
  const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); gl.useProgram(p);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'p'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'p'), 2, gl.FLOAT, false, 0, 0);
  const U = Object.fromEntries(['bild', 'tiefe', 'mass', 'schub', 'ziel', 'zeit', 'zoom', 'da', 'dunkel'].map(k => [k, gl.getUniformLocation(p, k)]));
  const textur = (i, url) => new Promise((ja, nein) => { const b = new Image(); b.onload = () => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture()); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, b);
    for (const [k, w] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, w); ja(); }; b.onerror = () => nein(new Error('Bild fehlt: ' + url)); b.src = url; });
  const groesse = () => { const d = Math.min(1.5, devicePixelRatio || 1), w = Math.round(innerWidth * d), h = Math.round(innerHeight * d); if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; gl.viewport(0, 0, w, h); } };
  const maus = e => { mx = e.clientX / innerWidth * 2 - 1; my = e.clientY / innerHeight * 2 - 1; };
  const weich = x => { const k = Math.max(0, Math.min(1, x)); return k * k * (3 - 2 * k); };
  const bild = jetzt => {
    const t = ruhig ? 0 : (jetzt - t0) / 1000; if (daT < 0) daT = jetzt;
    sx += (mx - sx) * 0.04; sy += (my - sy) * 0.04; groesse();
    // Aufbruch: zwei Sekunden auf die Maske zu, danach ruhig weiter treiben, während geladen wird
    const a = aufT < 0 ? 0 : (jetzt - aufT) / 1000, zoom = aufT < 0 ? 0 : 0.13 * weich(a / 2.2) + 0.006 * Math.min(a, 30);
    gl.uniform1i(U.bild, 0); gl.uniform1i(U.tiefe, 1); gl.uniform2f(U.mass, canvas.width, canvas.height); gl.uniform2f(U.ziel, ...ziel); gl.uniform1f(U.zeit, t + 3); gl.uniform1f(U.zoom, ruhig ? 0 : zoom);
    gl.uniform2f(U.schub, ruhig ? 0 : 0.011 * sx + 0.010 * Math.sin(t * 0.21), ruhig ? 0 : -0.006 * sy + 0.004 * Math.sin(t * 0.17 + 1));
    gl.uniform1f(U.da, ruhig ? 1 : weich((jetzt - daT) / 900)); gl.uniform1f(U.dunkel, aufT < 0 ? 0 : 0.22 * weich(a / 1.2)); gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  const schleife = jetzt => { if (!lauf) return; bild(jetzt); if (!ruhig) raf = requestAnimationFrame(schleife); };
  const neu = () => { if (ruhig && fertig) bild(performance.now()); };
  addEventListener('pointermove', maus, { passive: true }); addEventListener('resize', neu);
  Promise.all([textur(0, BILD), textur(1, TIEFE)]).then(() => { fertig = true; if (lauf) raf = requestAnimationFrame(schleife); }).catch(e => { console.warn('Kulisse:', e); lauf = false; });
  return {
    aufbruch() { aufT = performance.now(); neu(); },
    // Spiel ist da: anhalten und den Grafikspeicher freigeben
    stop() { lauf = false; cancelAnimationFrame(raf); removeEventListener('pointermove', maus); removeEventListener('resize', neu); gl.getExtension('WEBGL_lose_context')?.loseContext(); },
  };
}
