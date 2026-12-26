// Deneme alanı. Üst kısım (Arazi) saf veridir: fizik ve testler kullanır. Alt kısım görüntüdür.
import * as THREE from 'three';
import { Arazi, X0, Z0, EN, BOY, RAMPALAR, PAD } from './arazi.js';
import * as doku from './doku.js';
import { Yapi, birlestir, kutu, cubuk, torna, izgara, kure, yaziTuvali, loft } from './govde/yapi.js';
import { ortakMalzeme } from './motor3d.js';
import { TELEFON } from './kalite.js';

const rast = (s) => () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
export const GUNES = new THREE.Vector3(.52, .60, .42).normalize();

export class Dunya {
  constructor(renderer, kalite) {
    this.arazi = new Arazi(); this.sahne = new THREE.Scene(); this.kok = new THREE.Group(); this.sahne.add(this.kok);
    this.aniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const s = this.sahne;
    s.fog = new THREE.Fog('#bcd0de', 160, 900);
    this.gok(renderer);
    this.hemi = new THREE.HemisphereLight('#cfe2f5', '#7d7050', 1.15); s.add(this.hemi);
    const g = this.gunes = new THREE.DirectionalLight('#fff0d8', 3.0); g.castShadow = true;
    const c = g.shadow.camera; c.left = c.bottom = -16; c.right = c.top = 16; c.near = 1; c.far = 110;
    g.shadow.bias = -.0006; g.shadow.normalBias = .035; s.add(g, g.target);
    this.zemin(); this.yollar(); this.rampalar(); this.agaclar(); this.esyalar(kalite); this.otlar();
  }

  gok(renderer) {
    const k = new THREE.Scene();
    const m = new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, uniforms: { gunes: { value: GUNES } },
      vertexShader: 'varying vec3 y; void main(){ y = position; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader: `varying vec3 y; uniform vec3 gunes;
        float h(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float n(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y); }
        float fbm(vec2 p){ float a=.5,s=0.; for(int i=0;i<6;i++){ s+=a*n(p); p=p*2.03+17.; a*=.5; } return s; }
        void main(){ vec3 d=normalize(y); float e=max(d.y,0.);
          vec3 c=mix(vec3(.55,.68,.80),vec3(.10,.27,.60),pow(e,.55));
          c=mix(vec3(.78,.80,.78),c,smoothstep(0.,.22,e+.02));
          float g=max(dot(d,gunes),0.); c+=vec3(1.,.75,.45)*(pow(g,8.)*.16+pow(g,90.)*.35);
          if(d.y>.015){ vec2 p=d.xz/(d.y+.12)*1.3; float b=smoothstep(.50,.80,fbm(p+3.)); float ic=fbm(p*1.0+3.+gunes.xz*.12);
            vec3 bc=mix(vec3(1.05,1.02,.98),vec3(.60,.66,.74),smoothstep(.45,.85,ic)); c=mix(c,bc,b*smoothstep(.015,.2,d.y)*.9); }
          c+=vec3(1.,.93,.8)*smoothstep(.9994,.9998,g)*14.;
          if(d.y<0.) c=mix(vec3(.60,.63,.58),vec3(.22,.21,.14),smoothstep(0.,-.18,d.y));
          gl_FragColor=vec4(c,1.); }`,
    });
    const kup = new THREE.Mesh(new THREE.SphereGeometry(50, 48, 32), m); k.add(kup);
    const rt = new THREE.WebGLCubeRenderTarget(768, { type: THREE.HalfFloatType, generateMipmaps: false });
    new THREE.CubeCamera(.1, 100, rt).update(renderer, k);
    const p = new THREE.PMREMGenerator(renderer);
    this.sahne.background = rt.texture; this.sahne.environment = p.fromScene(k, 0, .1, 100).texture; this.sahne.environmentIntensity = .75;
    p.dispose(); kup.geometry.dispose(); m.dispose();
  }

  zemin() {
    const A = this.arazi, uni = { cim: { value: doku.cim(this.aniso) }, top: { value: doku.toprak(this.aniso) }, harman: { value: A.harmanDokusu(THREE) } };
    const mat = new THREE.MeshLambertMaterial({ color: '#fff' });
    mat.onBeforeCompile = (s) => {
      Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=position;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vD; uniform sampler2D cim,top,harman;')
        .replace('#include <map_fragment>', `
          vec4 hm=texture2D(harman,(vD.xz-vec2(${X0}.,${Z0}.))/vec2(${EN}.,${BOY}.));
          vec2 uv=vD.xz*.28; vec3 c1=texture2D(cim,uv).rgb, c2=texture2D(cim,uv*.137+.31).rgb;
          vec3 t1=texture2D(top,vD.xz*.33).rgb, t2=texture2D(top,vD.xz*.041+.17).rgb;
          vec3 cm=c1*(.55+c2.g*1.5); cm=mix(cm,cm*vec3(1.28,1.10,.70),smoothstep(.25,.6,c2.r*1.6)*.55);
          vec3 tp=t1*(.5+t2.r*1.05); tp*=mix(1.,.74,hm.g);
          float k=smoothstep(.30,.70,hm.r+(t1.g-.42)*.75);
          diffuseColor.rgb*=mix(cm,tp,k);`);
    };
    // Parça parça ızgara: pist çevresi sık, uzak seyrek; dikişler eteklerle kapanır
    const B = 80, parca = [];
    for (let x = X0 - 160; x < X0 + EN + 160; x += B) for (let z = Z0 - 160; z < Z0 + BOY + 160; z += B) {
      if (!A.pistVar(x, z, B)) { parca.push([x, z, B, x < X0 || z < Z0 || x >= X0 + EN || z >= Z0 + BOY ? 8 : 26]); continue; }
      for (const i of [0, 40]) for (const j of [0, 40]) parca.push([x + i, z + j, 40, A.pistVar(x + i, z + j, 40) ? (TELEFON ? 36 : 50) : 13]);
    }
    for (const [x, z, P, n] of parca) {
      const d = P / n;
      const pos = [], nor = [], ix = [], S = n + 3;
      for (let j = -1; j <= n + 1; j++) for (let i = -1; i <= n + 1; i++) {
        const px = x + Math.min(n, Math.max(0, i)) * d, pz = z + Math.min(n, Math.max(0, j)) * d, et = i < 0 || j < 0 || i > n || j > n;
        const e = Math.min(d, 1), h = A.zeminYuk(px, pz);
        pos.push(px, h - (et ? 1.2 : 0), pz);
        const a = A.zeminYuk(px - e, pz) - A.zeminYuk(px + e, pz), b = A.zeminYuk(px, pz - e) - A.zeminYuk(px, pz + e), l = Math.hypot(a, 2 * e, b); nor.push(a / l, 2 * e / l, b / l);
      }
      for (let j = 0; j < S - 1; j++) for (let i = 0; i < S - 1; i++) { const a = j * S + i; ix.push(a, a + S, a + 1, a + 1, a + S, a + S + 1); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(ix);
      const k = new THREE.Mesh(g, mat); k.receiveShadow = true; k.matrixAutoUpdate = false; this.kok.add(k);
    }
    // Uzak dağlar
    const r = rast(9), tep = Array.from({ length: 9 }, () => [r() * 6.28, 1 + Math.floor(r() * 9), r()]);
    const dg = izgara(120, 6, (u, v) => { const a = u * Math.PI * 2; let h = 55; for (const [f, k, w] of tep) h += Math.sin(a * k + f) * 17 * w; h += Math.sin(a * 37) * 5 + Math.sin(a * 61 + 1) * 4; const R = 560 + v * 260; return [Math.cos(a) * R, -10 + h * Math.sin(v * Math.PI * .5) ** 1.3 * 1.5 + Math.sin(a * 53 + v * 9) * 4 * v, Math.sin(a) * R]; });
    const dm = new THREE.Mesh(dg, new THREE.MeshLambertMaterial({ color: '#5f7560', side: THREE.DoubleSide })); this.kok.add(dm);
  }

  yollar() {
    const A = this.arazi, asf = new THREE.MeshStandardMaterial({ map: doku.yol(this.aniso), roughness: .88, metalness: 0, envMapIntensity: .5 });
    const y = A.yol, n = y.length, pos = [], uv = [], ix = [], W = 4.6;
    for (let i = 0; i <= n; i++) {
      const p = y[i % n]; for (let j = 0; j <= 6; j++) { const l = (j / 6 * 2 - 1) * W, x = p.x + p.lx * l, z = p.z + p.lz * l; pos.push(x, A.zeminYuk(x, z) + .045, z); uv.push(j / 6, i * y.adim / 9.2); }
      if (i < n) for (let j = 0; j < 6; j++) { const a = i * 7 + j; ix.push(a, a + 7, a + 1, a + 1, a + 7, a + 8); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
    // yön düzelt: yukarı baksın
    if (g.attributes.normal.getY(20) < 0) { for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.setIndex(ix); g.computeVertexNormals(); }
    const k = new THREE.Mesh(g, asf); k.receiveShadow = true; this.kok.add(k);
    // Asfalt alan
    const pg = new THREE.PlaneGeometry(PAD.w, PAD.d, 20, 12); pg.rotateX(-Math.PI / 2); pg.translate(PAD.x, 0, PAD.z);
    const pp = pg.attributes.position; for (let i = 0; i < pp.count; i++) pp.setY(i, A.zeminYuk(pp.getX(i), pp.getZ(i)) + .038); pg.computeVertexNormals();
    const pt = doku.asfaltAlan(this.aniso); const pk = new THREE.Mesh(pg, new THREE.MeshStandardMaterial({ map: pt, roughness: .9, envMapIntensity: .5 })); pk.receiveShadow = true; this.kok.add(pk);
  }

  rampalar() {
    const y = new Yapi(), A = this.arazi, tahta = ['#a87b4c', .75, 0], celik = ['#3c4249', .5, .7], kirmizi = ['#c3161c', .5, 0];
    for (const r of RAMPALAR) {
      const N = 14, h0 = A.zeminYuk(r.x, r.z), prof = (t) => A.rampaProfil(r, t);
      const nokta = (a, l, h) => [r.x + Math.sin(r.yon) * a + Math.cos(r.yon) * l, h0 + h, r.z + Math.cos(r.yon) * a - Math.sin(r.yon) * l];
      const kal = (i) => (i % 2 ? tahta : ['#9a6f43', .78, 0]);
      for (let i = 0; i < N; i++) y.ekle('a', izgara(1, 1, (u, v) => { const t = (i + u * .97) / N; return nokta(t * r.boy - r.boy / 2, (v * 2 - 1) * r.en / 2, prof(t) + .012); }), kal(i));
      for (const s of [-1, 1]) {
        y.ekle('a', izgara(N, 1, (u, v) => nokta(u * r.boy - r.boy / 2, s * r.en / 2, prof(u) * (1 - v) - .3 * v)), r.inis ? celik : kirmizi);
        for (let i = 1; i <= 4; i++) y.ekle('a', cubuk(nokta(i / 4 * r.boy - r.boy / 2, s * (r.en / 2 + .02), 0), nokta(i / 4 * r.boy - r.boy / 2, s * (r.en / 2 + .02), prof(i / 4)), .035, .035, 6), celik);
      }
      const dik = r.inis ? 0 : 1; y.ekle('a', izgara(1, 1, (u, v) => nokta(dik * r.boy - r.boy / 2, (u * 2 - 1) * r.en / 2, prof(dik) * (1 - v) - .3 * v)), celik);
    }
    const k = new THREE.Mesh(birlestir(y.dugum.a), ortakMalzeme()); k.castShadow = k.receiveShadow = true; this.kok.add(k);
  }

  agaclar() {
    const A = this.arazi, r = rast(4), yer = [];
    for (let i = 0; i < 6000 && yer.length < 330; i++) {
      const x = X0 - 60 + r() * (EN + 120), z = Z0 - 60 + r() * (BOY + 120);
      const kenar = Math.max(Math.abs(x) / 290, Math.abs(z) / 210);
      if (A.yolUzak(x, z) < 11 || A.pistUzak(x, z) < 10 || A.padUzak(x, z) < 12 || (kenar < .8 && r() > .18)) continue;
      if (yer.some(p => (p.x - x) ** 2 + (p.z - z) ** 2 < 22)) continue;
      yer.push({ x, z, s: .75 + r() * .75, d: r() * 6.28, t: r() < .55 ? 0 : 1, c: r() });
    }
    const yap = doku.yaprak();
    const mk = (tur) => {
      const y = new Yapi();
      const govde = loft([{ p: [0, -.3, 0], w: .20, h: .20, a: 90 }, { p: [.03, 1.2, 0], w: .13, h: .13, a: 90 }, { p: [0, tur ? 2.6 : 5.2, .04], w: .05, h: .05, a: 90 }], { n: 7, ara: 2 });
      y.ekle('g', govde, ['#5b4735', .95, 0]);
      // Yaprak: kesişen kartlar
      const pos = [], nor = [], uv = [], ix = [], q = rast(tur + 2), kart = (cx, cy, cz, w, h, ay, ax) => {
        const b = pos.length / 3, e = new THREE.Euler(ax, ay, 0, 'YXZ'), v = new THREE.Vector3();
        for (const [a, c] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { v.set(a * w, c * h, 0).applyEuler(e); pos.push(cx + v.x, cy + v.y, cz + v.z); const nx = cx + v.x, ny = (cy + v.y - (tur ? 2.6 : 2)) * .8 + .8, nz = cz + v.z, l = Math.hypot(nx, ny, nz) || 1; nor.push(nx / l, ny / l, nz / l); uv.push((tur ? .5 : 0) + (a + 1) / 4, (c + 1) / 2); }
        ix.push(b, b + 1, b + 2, b, b + 2, b + 3);
      };
      if (tur) for (let i = 0; i < 16; i++) { const a = q() * 6.28, R = .35 + q() * .95, h = 2.2 + q() * 1.9; kart(Math.cos(a) * R, h, Math.sin(a) * R, .95, .85, q() * 3.14, (q() - .5) * .9); }
      else for (let i = 0; i < 7; i++) { const t = i / 6, w = 1.55 * (1 - t) + .28; for (let k = 0; k < 3; k++) kart(0, 1.15 + t * 4.2, 0, w, .62 + (1 - t) * .3, k * 1.047 + i * .5, 0); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
      return [birlestir(y.dugum.g), g];
    };
    const ym = new THREE.MeshLambertMaterial({ map: yap, alphaTest: .45, side: THREE.DoubleSide }), gm = new THREE.MeshLambertMaterial({ vertexColors: true });
    // Kartlar iki yüzlü: arka yüzde normal ters dönmesin ki ağaç benekli görünmesin
    ym.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); };
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), c = new THREE.Color();
    this.agacKume = [];
    for (const tur of [0, 1]) {
      const [g1, g2] = mk(tur);
      // Bölgelere ayır ki ekran dışı kümeler çizilmesin
      const kume = {}; for (const p of yer.filter(p => p.t === tur)) (kume[(p.x > 0) + '' + (p.z > 0) + (Math.abs(p.x) > 200)] ||= []).push(p);
      for (const l of Object.values(kume)) for (const [g, m] of [[g1, gm], [g2, ym]]) {
        const k = new THREE.InstancedMesh(g, m, l.length);
        l.forEach((p, i) => { k.setMatrixAt(i, M.compose(new THREE.Vector3(p.x, A.zeminYuk(p.x, p.z) - .05, p.z), Q.setFromAxisAngle(Y, p.d), new THREE.Vector3(p.s, p.s * (.9 + p.c * .25), p.s))); if (m === ym) k.setColorAt(i, c.setHSL(.24 + p.c * .06, .28, .60 + p.c * .22)); });
        k.computeBoundingSphere(); k.castShadow = true; this.kok.add(k); this.agacKume.push(k);
      }
    }
    for (const p of yer) A.engelEkle({ x: p.x, z: p.z, r: .24 * p.s, h: 4 });
  }

  esyalar() {
    const A = this.arazi, y = new Yapi(), lastik = ['#1b1b1d', .95, 0];
    // Lastik yığınları (viraj dışları)
    const g = torna([[-.09, .17], [-.09, .30], [0, .33], [.09, .30], [.09, .17]], [0, 0, 0], 12).rotateZ(Math.PI / 2);
    const yig = A.lastikYerleri(), im = new THREE.InstancedMesh(birlestir((() => { const q = new Yapi(); for (let i = 0; i < 4; i++) q.ekle('a', g.clone().translate((i % 2 - .5) * .03, .10 + i * .185, 0), i === 2 ? ['#e8e8e4', .8, 0] : lastik); return q.dugum.a; })()), ortakMalzeme(), yig.length), M = new THREE.Matrix4();
    yig.forEach((p, i) => { im.setMatrixAt(i, M.makeTranslation(p[0], A.zeminYuk(p[0], p[1]), p[1])); A.engelEkle({ x: p[0], z: p[1], r: .34, h: .75 }); }); im.castShadow = im.receiveShadow = true; im.computeBoundingSphere(); this.kok.add(im);
    // Pist kenarı kazıkları ve şerit
    const ks = A.kazikYerleri(), ki = new THREE.InstancedMesh(birlestir((() => { const q = new Yapi(); q.ekle('a', cubuk([0, -.1, 0], [0, .62, 0], .022, .022, 6), ['#e9e9e4', .8, 0]); q.ekle('a', cubuk([0, .48, 0], [0, .63, 0], .026, .026, 6), ['#c3161c', .8, 0]); return q.dugum.a; })()), ortakMalzeme(), ks.length);
    ks.forEach((p, i) => ki.setMatrixAt(i, M.makeTranslation(p[0], A.zeminYuk(p[0], p[1]), p[1]))); ki.computeBoundingSphere(); ki.castShadow = true; this.kok.add(ki);
    // Kapı: başlangıç tabelası
    for (const [k, yazi, alt] of [[A.kapiYol, 'ÇİÇEK MOTO', 'ASFALT PARKUR'], [A.kapiPist, 'ÇİÇEK MOTO', 'MOTOKROS']]) {
      const h = A.zeminYuk(k.x, k.z), W = k.w, p = (l, yy, f = 0) => [k.x + k.lx * l + k.lz * -f, h + yy, k.z + k.lz * l + k.lx * f];
      for (const s of [-1, 1]) { y.ekle('a', cubuk(p(s * W, -.3), p(s * W, 5.3), .11, .11, 8), ['#d7dade', .4, .7]); y.ekle('a', cubuk(p(s * W, 0, 1.2), p(s * W, 4.2), .05, .05, 6), ['#d7dade', .4, .7]); A.engelEkle({ x: p(s * W, 0)[0], z: p(s * W, 0)[2], r: .15, h: 5 }); }
      const t = new THREE.CanvasTexture(yaziTuvali(1024, 176, (c, w, hh) => { const q = c.createLinearGradient(0, 0, w, 0); q.addColorStop(0, '#b01247'); q.addColorStop(1, '#e8501f'); c.fillStyle = q; c.fillRect(0, 0, w, hh); cicek(c, 95, 88, 52, '#fff', '#ffc629'); cicek(c, w - 95, 88, 52, '#fff', '#ffc629'); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 96px Arial, sans-serif'; c.fillText(yazi, w / 2, 70, 720); c.font = '700 36px Arial, sans-serif'; c.fillText(alt, w / 2, 145); }));
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = this.aniso;
      for (const f of [0, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(W * 2, W * 2 * .172), new THREE.MeshLambertMaterial({ map: t })); b.position.set(k.x + k.lz * -.02 * (f ? 1 : -1), h + 4.55, k.z + k.lx * .02 * (f ? 1 : -1)); b.rotation.y = Math.atan2(k.fx, k.fz) + (f ? 0 : Math.PI); b.castShadow = f === 0; this.kok.add(b); }
    }
    // Çit
    for (const c of A.cit) y.ekle('a', cubuk([c[0], A.zeminYuk(c[0], c[1]) - .2, c[1]], [c[0], A.zeminYuk(c[0], c[1]) + 1.05, c[1]], .055, .05, 6), ['#7a5f45', .95, 0]);
    for (let i = 0; i < A.cit.length; i++) { const a = A.cit[i], b = A.cit[(i + 1) % A.cit.length]; for (const q of [.45, .88]) y.ekle('a', cubuk([a[0], A.zeminYuk(...a) + q, a[1]], [b[0], A.zeminYuk(...b) + q, b[1]], .035, .035, 5), ['#8a6d50', .95, 0]); }
    // Tamir çadırı
    const cx = PAD.x + PAD.w / 2 - 6, cz = PAD.z + PAD.d / 2 - 4, ch = A.zeminYuk(cx, cz);
    for (const a of [-2.6, 2.6]) for (const b of [-2, 2]) { y.ekle('a', cubuk([cx + a, ch, cz + b], [cx + a, ch + 2.5, cz + b], .04, .04, 6), 'celik'); A.engelEkle({ x: cx + a, z: cz + b, r: .1, h: 2.5 }); }
    y.ekle('a', izgara(6, 6, (u, v) => { const a = u * 2 - 1, b = v * 2 - 1, d = Math.max(Math.abs(a), Math.abs(b)); return [cx + a * 3, ch + 3.35 - d * .9, cz + b * 2.4]; }), ['#b01247', .8, 0]);
    y.ekle('a', kutu([1.6, .85, .6], [cx + 1.2, ch + .425, cz + 1.3], [0, 0, 0], .05), ['#c3161c', .4, .2]); A.engelEkle({ x: cx + 1.2, z: cz + 1.3, r: .8, h: .85 });
    for (let i = 0; i < 3; i++) y.ekle('a', kutu([1.5, .012, .02], [cx + 1.2, ch + .25 + i * .22, cz + .995]), 'celik');
    y.ekle('a', cubuk([cx - 1.6, ch, cz + 1.3], [cx - 1.6, ch + .88, cz + 1.3], .29, .29, 18), ['#1d5fa8', .5, .3]); A.engelEkle({ x: cx - 1.6, z: cz + 1.3, r: .32, h: .9 });
    const k = new THREE.Mesh(birlestir(y.dugum.a), ortakMalzeme()); k.castShadow = k.receiveShadow = true; this.kok.add(k);
    // Koniler: devrilebilir
    const kg = new Yapi(); kg.ekle('a', cubuk([0, .02, 0], [0, .50, 0], .13, .025, 14), ['#ff5a14', .6, 0]); kg.ekle('a', cubuk([0, .22, 0], [0, .33, 0], .0905, .068, 14), ['#f4f4f4', .5, 0]); kg.ekle('a', kutu([.34, .03, .34], [0, .015, 0]), ['#ff5a14', .6, 0]);
    this.koniler = A.koniYerleri().map(p => ({ x0: p[0], z0: p[1], x: p[0], z: p[1], y: 0, vx: 0, vy: 0, vz: 0, ax: 0, av: 0, d: 0, canli: false }));
    this.koniMesh = new THREE.InstancedMesh(birlestir(kg.dugum.a), ortakMalzeme(), this.koniler.length); this.koniMesh.castShadow = true; this.koniMesh.frustumCulled = false; this.kok.add(this.koniMesh);
    this.koniKur();
  }
  koniKur() { for (const k of this.koniler) Object.assign(k, { x: k.x0, z: k.z0, y: this.arazi.yukseklik(k.x0, k.z0), ax: 0, av: 0, canli: false }); this.koniCiz(true); }
  koniCiz(hepsi) {
    const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Vector3(), P = new THREE.Vector3(), B = new THREE.Vector3(1, 1, 1);
    this.koniler.forEach((k, i) => { if (!hepsi && !k.canli) return; this.koniMesh.setMatrixAt(i, M.compose(P.set(k.x, k.y + Math.abs(Math.sin(k.ax)) * .1, k.z), Q.setFromAxisAngle(E.set(Math.cos(k.d), 0, -Math.sin(k.d)), k.ax), B)); });
    this.koniMesh.instanceMatrix.needsUpdate = true;
  }
  koniAdim(f, dt) {
    let degisti = 0; let vurdu = 0;
    for (const k of this.koniler) {
      if (!k.canli) { const v = Math.hypot(f.vx, f.vz); if (v > .6 && f.y - k.y < 1.4) for (const t of f.temas) if ((t[0] - k.x) ** 2 + (t[2] - k.z) ** 2 < .075) { k.canli = true; vurdu = v; k.d = Math.atan2(f.vx, f.vz) + (Math.random() - .5); k.vx = Math.sin(k.d) * v * .8; k.vz = Math.cos(k.d) * v * .8; k.vy = Math.min(4, 1 + v * .16); k.av = 4 + v * .7; break; } }
      if (k.canli) {
        degisti = 1; k.vy -= 9.81 * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.ax += k.av * dt;
        const h = this.arazi.yukseklik(k.x, k.z); if (k.y < h) { k.y = h; k.vy = Math.abs(k.vy) * .3; const s = Math.max(0, 1 - dt * 5); k.vx *= s; k.vz *= s; k.av *= s; if (Math.hypot(k.vx, k.vz) < .2 && k.vy < .6) { k.vy = 0; const c = Math.round((k.ax - 1.8) / Math.PI) * Math.PI + 1.8; k.ax += (c - k.ax) * dt * 8; } }
      }
    }
    if (degisti) this.koniCiz(false);
    return vurdu;
  }

  otlar() { // Oyuncunun çevresinde dolaşan ot ve çiçek örtüsü (tek çizim çağrısı)
    const A = this.arazi, pos = [], uv = [], nor = [], ix = [];
    for (let k = 0; k < 2; k++) { const a = k * Math.PI / 2, c = Math.cos(a) * .32, s = Math.sin(a) * .32, b = k * 4; pos.push(-c, 0, -s, c, 0, s, c, .42, s, -c, .42, -s); uv.push(0, 0, 1, 0, 1, 1, 0, 1); for (let i = 0; i < 4; i++) nor.push(0, 1, 0); ix.push(b, b + 1, b + 2, b, b + 2, b + 3); }
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix);
    const N = this.otMax = 5200; this.otYer = new Float32Array(N * 4); this.otTur = new Float32Array(N * 2);
    this.otA = new THREE.InstancedBufferAttribute(this.otYer, 4).setUsage(THREE.DynamicDrawUsage); this.otB = new THREE.InstancedBufferAttribute(this.otTur, 2).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('yer', this.otA); g.setAttribute('tur', this.otB); g.instanceCount = 0;
    const m = new THREE.MeshLambertMaterial({ map: doku.ot(), alphaTest: .4, side: THREE.DoubleSide }); this.otZaman = { value: 0 }; this.otMerkez = { value: new THREE.Vector3() }; this.otUzak = { value: 40 };
    m.onBeforeCompile = (s) => {
      s.uniforms.zaman = this.otZaman; s.uniforms.merkez = this.otMerkez; s.uniforms.uzak = this.otUzak;
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 yer; attribute vec2 tur; uniform float zaman,uzak; uniform vec3 merkez;')
        .replace('#include <uv_vertex>', '#include <uv_vertex>\nvMapUv=vec2((uv.x+floor(tur.x))/4.,uv.y);')
        .replace('#include <begin_vertex>', `float a=yer.w, bz=clamp((uzak-distance(yer.xz,merkez.xz))/6.,0.,1.); vec3 q=position*tur.y*bz; q.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*q.xz;
          q.xz+=vec2(sin(zaman*1.7+yer.x*.4),cos(zaman*1.3+yer.z*.5))*.055*uv.y; vec3 transformed=q+yer.xyz;`);
      s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);');
    };
    this.ot = new THREE.Mesh(g, m); this.ot.frustumCulled = false; this.ot.receiveShadow = true; this.kok.add(this.ot); this.otHucre = new Map(); this.otSon = [1e9, 1e9]; void A;
  }
  otGuncelle(x, z, yaricap) {
    if (!yaricap) { this.ot.visible = false; return; }
    this.ot.visible = true; this.otMerkez.value.set(x, 0, z); this.otUzak.value = yaricap;
    if (Math.hypot(x - this.otSon[0], z - this.otSon[1]) < 3 && this.otSon[2] === yaricap) return; this.otSon = [x, z, yaricap];
    const H = 4, A = this.arazi; let n = 0; const R = yaricap + 4;
    for (let i = Math.floor((x - R) / H); i <= (x + R) / H; i++) for (let j = Math.floor((z - R) / H); j <= (z + R) / H; j++) {
      const dx = (i + .5) * H - x, dz = (j + .5) * H - z; if (dx * dx + dz * dz > R * R) continue;
      const an = i * 4096 + j; let h = this.otHucre.get(an);
      if (!h) {
        const r = rast(an * 7919), l = [], cic = Math.sin(i * .37) + Math.cos(j * .29 + i * .1) > .7;
        for (let k = 0; k < 13; k++) { const px = (i + r()) * H, pz = (j + r()) * H; const q = r(), t = cic && q > .45 ? 1 + Math.floor(r() * 3) : 0; if (A.harman(px, pz) > .28 || A.yolUzak(px, pz) < 5.6 || A.padUzak(px, pz) < .6) continue; l.push(px, A.zeminYuk(px, pz) - .03, pz, r() * 6.28, t + .01, .65 + r() * .7); }
        if (this.otHucre.size > 3000) this.otHucre.clear(); this.otHucre.set(an, h = l);
      }
      for (let k = 0; k < h.length && n < this.otMax; k += 6, n++) { this.otYer.set([h[k], h[k + 1], h[k + 2], h[k + 3]], n * 4); this.otTur[n * 2] = h[k + 4]; this.otTur[n * 2 + 1] = h[k + 5]; }
    }
    this.ot.geometry.instanceCount = n; this.otA.needsUpdate = this.otB.needsUpdate = true;
  }

  golge(boyut) { const g = this.gunes; g.castShadow = boyut > 0; if (boyut && g.shadow.mapSize.x !== boyut) { g.shadow.mapSize.set(boyut, boyut); if (g.shadow.map) { g.shadow.map.dispose(); g.shadow.map = null; } } }
  izle(x, y, z) { // Gölge kutusu oyuncuyla gezer; titremesin diye doku adımına oturtulur
    const g = this.gunes, b = 32 / (g.shadow.mapSize.x || 1024) * 4; x = Math.round(x / b) * b; z = Math.round(z / b) * b; y = Math.round(y / b) * b;
    g.target.position.set(x, y, z); g.position.set(x, y, z).addScaledVector(GUNES, 55);
  }
}
export function cicek(c, x, y, r, yaprak, orta) { c.save(); c.translate(x, y); c.fillStyle = yaprak; for (let i = 0; i < 6; i++) { c.rotate(Math.PI / 3); c.beginPath(); c.ellipse(0, -r * .58, r * .27, r * .42, 0, 0, 7); c.fill(); } c.fillStyle = orta; c.beginPath(); c.arc(0, 0, r * .28, 0, 7); c.fill(); c.restore(); }
void kure;
