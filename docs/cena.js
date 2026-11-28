// cena.js — a cena 3D do topo da página: os documentos voam para dentro da pasta, um por um.
// Tudo é montado com formas simples do three.js (caixas arredondadas, cilindros) e texturas
// desenhadas na hora num canvas. Não há modelo nem imagem externa.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const alvo = document.getElementById('cena3d');
const calmo = matchMedia('(prefers-reduced-motion: reduce)').matches;

function montar() {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  alvo.appendChild(renderer.domElement);

  const cena = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(28, 1, 0.1, 60);

  cena.add(new THREE.HemisphereLight(0xffffff, 0xf6e6cc, 1.5));
  cena.add(new THREE.AmbientLight(0xffffff, 0.55));
  const sol = new THREE.DirectionalLight(0xffffff, 1.7);
  sol.position.set(-4.5, 8, 7);
  sol.castShadow = true;
  sol.shadow.mapSize.set(1024, 1024);
  Object.assign(sol.shadow.camera, { left: -7, right: 7, top: 7, bottom: -7, near: 1, far: 30 });
  sol.shadow.radius = 9; sol.shadow.bias = -0.0006;
  cena.add(sol);
  const contra = new THREE.DirectionalLight(0xfff0d8, 0.55);
  contra.position.set(5, 2, -3);
  cena.add(contra);

  const chao = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), new THREE.ShadowMaterial({ opacity: 0.17 }));
  chao.rotation.x = -Math.PI / 2; chao.position.y = -1.75; chao.receiveShadow = true;
  cena.add(chao);

  const tudo = new THREE.Group();          // gira de leve atrás do ponteiro
  cena.add(tudo);

  const mat = (cor, aspereza = 0.58) => new THREE.MeshStandardMaterial({ color: cor, roughness: aspereza, metalness: 0 });
  function caixa(l, a, p, raio, cor) {
    const m = new THREE.Mesh(new RoundedBoxGeometry(l, a, p, 6, raio), mat(cor));
    m.castShadow = true; m.receiveShadow = true;
    return m;
  }
  function textura(l, a, desenhar) {       // um canvas vira a estampa da frente do objeto
    const c = document.createElement('canvas'); c.width = l; c.height = a;
    desenhar(c.getContext('2d'), l, a);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  function estampa(l, a, tex, z) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(l, a), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.z = z;
    return m;
  }
  const linhas = (g, l, y0, larguras, cor) => { g.fillStyle = cor; larguras.forEach((w, i) => { g.beginPath(); g.roundRect(l * 0.14, y0 + i * 30, l * w, 13, 6.5); g.fill(); }); };

  // ── a pasta ──
  const pasta = new THREE.Group();
  pasta.position.set(0, -1.55, 0); pasta.rotation.y = -0.22;
  const tras = caixa(3.5, 2.5, 0.22, 0.13, 0xdf9b12); tras.position.set(0, 1.25, -0.34);
  const aba = caixa(1.45, 0.55, 0.22, 0.12, 0xdf9b12); aba.position.set(-1.02, 2.62, -0.34);
  const fundo = caixa(3.5, 0.22, 0.9, 0.1, 0xd48a00); fundo.position.set(0, 0.06, 0);
  const dobra = new THREE.Group(); dobra.position.set(0, 0.08, 0.34);   // a frente abre girando na base
  const frente = caixa(3.5, 2.2, 0.22, 0.13, 0xffc53d); frente.position.set(0, 1.1, 0);
  dobra.add(frente);
  pasta.add(tras, aba, fundo, dobra);
  tudo.add(pasta);

  // ── os documentos ──
  function folha(tex, extra) {
    const g = new THREE.Group();
    g.add(caixa(1.3, 1.68, 0.1, 0.09, 0xfbf8f3));
    g.add(estampa(1.3, 1.68, tex, 0.052));
    if (extra) extra(g);
    return g;
  }
  const boleto = folha(textura(260, 336, (g, l, a) => {
    linhas(g, l, 46, [0.6, 0.42], '#c9c5bd');
    g.fillStyle = '#33353d';
    [0, 14, 22, 40, 50, 66, 76, 94, 108, 118, 134, 150, 160, 176].forEach((x, i) => g.fillRect(l * 0.14 + x, 190, i % 3 === 0 ? 9 : 4, 84));
  }));
  const comprovante = folha(textura(260, 336, (g, l) => { linhas(g, l, 46, [0.6, 0.45], '#c9c5bd'); linhas(g, l, 270, [0.5], '#c9c5bd'); }), g => {
    const selo = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.13, 40), mat(0x34c27a, 0.45));
    selo.rotation.x = Math.PI / 2; selo.position.set(0, -0.08, 0.11); selo.castShadow = true;
    const visto = estampa(0.5, 0.5, textura(128, 128, (c) => {
      c.strokeStyle = '#fff'; c.lineWidth = 17; c.lineCap = 'round'; c.lineJoin = 'round';
      c.beginPath(); c.moveTo(34, 66); c.lineTo(56, 88); c.lineTo(96, 42); c.stroke();
    }), 0.18);
    visto.position.y = -0.08;
    g.add(selo, visto); g.userData.selo = selo;
  });
  const nota = folha(textura(260, 336, (g, l) => linhas(g, l, 46, [0.62, 0.44, 0.54], '#c9c5bd')), g => {
    const anel = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.07, 14, 40), mat(0x4c97f5, 0.4));
    const miolo = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 28), mat(0x4c97f5, 0.4));
    miolo.rotation.x = Math.PI / 2;
    [anel, miolo].forEach(m => { m.position.set(0.24, -0.38, 0.1); m.castShadow = true; g.add(m); });
  });
  const foto = new THREE.Group();
  foto.add(caixa(1.7, 1.38, 0.1, 0.1, 0xfbf8f3));
  foto.add(estampa(1.46, 1.14, textura(292, 228, (g, l, a) => {
    const ceu = g.createLinearGradient(0, 0, 0, a); ceu.addColorStop(0, '#9ccbff'); ceu.addColorStop(1, '#4c97f5');
    g.beginPath(); g.roundRect(0, 0, l, a, 20); g.clip();
    g.fillStyle = ceu; g.fillRect(0, 0, l, a);
    g.fillStyle = '#ffe596'; g.beginPath(); g.arc(78, 74, 30, 0, 7); g.fill();
    g.fillStyle = '#34c27a'; g.beginPath(); g.moveTo(-10, a); g.lineTo(90, 128); g.lineTo(150, 176); g.lineTo(214, 108); g.lineTo(l + 10, 200); g.lineTo(l + 10, a); g.fill();
  }), 0.052));
  const claquete = new THREE.Group();
  const corpo = caixa(1.75, 1.1, 0.3, 0.1, 0x3c3f4a); corpo.position.y = -0.2;
  const play = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.12, 3), mat(0xf4604f, 0.45));
  play.rotation.set(Math.PI / 2, Math.PI / 2, 0); play.position.set(0.04, -0.2, 0.19); play.castShadow = true;
  const bate = new THREE.Group(); bate.position.set(-0.875, 0.42, 0);       // a barra de cima bate, presa na ponta esquerda
  const barra = caixa(1.75, 0.3, 0.3, 0.06, 0x22242b); barra.position.set(0.875, 0.16, 0);
  const listras = estampa(1.75, 0.3, textura(350, 60, (g, l, a) => {
    g.fillStyle = '#fff';
    for (let x = -20; x < l; x += 78) { g.beginPath(); g.moveTo(x + 30, 0); g.lineTo(x + 66, 0); g.lineTo(x + 36, a); g.lineTo(x, a); g.fill(); }
  }), 0.152);
  listras.position.set(0.875, 0.16, 0);
  bate.add(barra, listras); claquete.add(corpo, play, bate);

  const itens = [
    { obj: boleto, casa: [-2.75, 1.55, 0.7], giro: [0.1, 0.35, -0.2] },
    { obj: foto, casa: [2.6, 1.95, 0.3], giro: [0.05, -0.4, 0.16] },
    { obj: comprovante, casa: [-2.9, -0.75, 1.3], giro: [-0.05, 0.45, 0.14] },
    { obj: claquete, casa: [2.7, -0.6, 1.2], giro: [0.08, -0.45, -0.1] },
    { obj: nota, casa: [0.45, 3.35, -0.2], giro: [0.15, -0.1, 0.09] },
  ];
  itens.forEach(i => { i.casa = new THREE.Vector3(...i.casa); tudo.add(i.obj); });

  // ── o movimento ──
  const CICLO = 10, VOO = 1.15, VOLTA = 0.95, SAIDA = 6.7;
  const alto = new THREE.Vector3(0, 3.1, 0.1), dentro = new THREE.Vector3(0, -0.5, -0.02), p = new THREE.Vector3();
  const suave = x => x * x * (3 - 2 * x), limita = x => Math.min(1, Math.max(0, x));
  const mola = x => { const c = 1.9; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
  function curva(a, b, c, u) { const v = 1 - u; return p.set(0, 0, 0).addScaledVector(a, v * v).addScaledVector(b, 2 * v * u).addScaledVector(c, u * u); }

  function quadro(seg) {
    const t = calmo ? 0 : seg % CICLO;
    let entrando = 0;
    itens.forEach((it, k) => {
      const ini = 0.9 + k * 0.78, sai = SAIDA + k * 0.13, o = it.obj;
      const boia = Math.sin(seg * 1.15 + k * 1.7) * 0.11;
      let u = 0, escala = 1;
      o.visible = true;
      if (t >= ini && t < ini + VOO) { u = suave((t - ini) / VOO); escala = 1 - 0.34 * u; entrando = Math.max(entrando, Math.sin(Math.PI * limita((t - ini) / VOO + 0.15))); }
      else if (t >= ini + VOO && t < sai) { o.visible = false; u = 1; }
      else if (t >= sai && t < sai + VOLTA) { const v = (t - sai) / VOLTA; u = 1 - mola(v); escala = 0.66 + 0.34 * limita(mola(v)); }
      curva(it.casa, alto, dentro, limita(u));
      o.position.copy(p);
      o.position.y += boia * (1 - limita(u));     // solto, o objeto boia; a caminho da pasta, não
      const solto = 1 - limita(u);
      o.rotation.set(it.giro[0] * solto + Math.sin(seg * 0.9 + k) * 0.05 * solto, it.giro[1] * solto + (-0.22) * (1 - solto), it.giro[2] * solto + Math.cos(seg * 0.8 + k * 2) * 0.05 * solto);
      o.scale.setScalar(escala);
    });
    // a pasta abre para receber e dá um pulinho quando o último entra
    const fim = 0.9 + (itens.length - 1) * 0.78 + VOO;
    const aberta = calmo ? 0.5 : suave(limita((t - 0.4) / 0.6)) * (1 - suave(limita((t - fim) / 0.5)));
    dobra.rotation.x = 0.07 + 0.25 * aberta + 0.04 * entrando;
    const pulo = calmo ? 0 : Math.max(0, Math.sin(Math.PI * limita((t - fim) / 0.55)));
    pasta.position.y = -1.55 + 0.32 * pulo;
    pasta.scale.set(1 + 0.05 * pulo, 1 - 0.07 * pulo + 0.03 * Math.sin(seg * 1.3), 1);
    bate.rotation.z = calmo ? 0.25 : Math.max(0, Math.sin(seg * 2.2)) * 0.42 * (boleto.visible ? 1 : 0.6);
    comprovante.userData.selo.scale.setScalar(1 + 0.05 * Math.sin(seg * 3));
  }

  // ── tamanho, ponteiro e economia ──
  let olharX = 0, olharY = 0, alvoX = 0, alvoY = 0;
  function medir() {
    const l = alvo.clientWidth, a = alvo.clientHeight;
    if (!l || !a) return;
    renderer.setSize(l, a, false);
    cam.aspect = l / a;
    // em tela estreita a câmera recua para a cena inteira caber
    cam.position.set(0, 1.9, Math.max(14.6, 17.6 / cam.aspect));
    cam.lookAt(0, 1.05, 0);
    cam.updateProjectionMatrix();
  }
  new ResizeObserver(medir).observe(alvo);
  medir();
  addEventListener('pointermove', e => {
    const r = alvo.getBoundingClientRect();
    alvoX = limita((e.clientX - r.left) / r.width) - 0.5;
    alvoY = limita((e.clientY - r.top) / r.height) - 0.5;
  }, { passive: true });

  let naTela = true, anterior = 0, seg = 0;
  new IntersectionObserver(v => { naTela = v[0].isIntersecting; }).observe(alvo);
  function passo(agora) {
    requestAnimationFrame(passo);
    const dt = Math.min(0.05, (agora - anterior) / 1000 || 0); anterior = agora;
    if (!naTela || document.hidden) return;      // fora da tela não gasta bateria
    seg += dt;
    olharX += (alvoX - olharX) * 0.06; olharY += (alvoY - olharY) * 0.06;
    tudo.rotation.set(olharY * 0.22, olharX * 0.42, 0);
    quadro(seg);
    renderer.render(cena, cam);
  }
  quadro(0); renderer.render(cena, cam);
  alvo.classList.add('pronta');
  if (!calmo) requestAnimationFrame(passo);
  else addEventListener('pointermove', () => { olharX += (alvoX - olharX) * 0.2; olharY += (alvoY - olharY) * 0.2; tudo.rotation.set(olharY * 0.22, olharX * 0.42, 0); renderer.render(cena, cam); }, { passive: true });
}

try { montar(); } catch (erro) { console.warn('Cena 3D indisponível; fica o desenho no lugar.', erro); }
