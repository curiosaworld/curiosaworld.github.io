import * as THREE from 'three';
import { finalFrag } from './shaders-astres';
import { attentes } from './attente';
import { matiere, plein } from './matiere';
import type { Avant } from './volutes';

export type Niveau = 'haut' | 'moyen';
export interface Souris { x: number; y: number }
/** Ce que chaque planche fournit. Les coordonnées sont celles du dessin : 600 × 640, x vers la droite, y vers le haut, origine au centre. */
export interface Plan {
  scene: THREE.Scene;
  camera?: THREE.Camera;
  /** Diffusion des hautes lumières, vignettage et grain (fond opaque). Sans elle, la planche laisse voir le papier. */
  post?: boolean;
  charger: () => Promise<void>;
  /** n = 0 : état du schéma explorable, tout est visible. */
  etape: (n: number, direct: boolean) => void;
  image: (t: number, dt: number, souris: Souris) => void;
  /** Scène plein cadre (accueil) : prévenue de la taille du cadre, et limitée en nombre de pixels. */
  cadrer?: (l: number, h: number) => void;
  /** Nombre maximal de pixels calculés, pour une scène très peuplée (2,1 millions sinon). */
  pixels?: number;
  /** Flou de profondeur : distance de netteté et force ; demande une vraie caméra en perspective. */
  net?: () => { net: number; flou: number };
  /** Ombres portées. */
  ombres?: boolean;
}
export interface Outils { rendu: THREE.WebGLRenderer; bruit: THREE.Texture; niveau: Niveau; redessiner: () => void; nuit: () => boolean; /** Prise de vue des images fixes (?reel=haut) : tous les détails, même coûteux. */ atelier: boolean; /** Défilement de la page, en hauteurs d'écran (0 à 1). */ descente: () => number }
/** Ce que la page dit à la scène : sa taille, si on la voit, et les réglages du lecteur. */
export interface Cadre { l: number; h: number; dpr: number; visible: boolean; calme: boolean; nuit: boolean; atelier: boolean; descente: number }
export type Fabrique = (o: Outils) => Plan;

/** Coordonnées du dessin → coordonnées de la scène. */
export const pt = (x: number, y: number, z = 0) => new THREE.Vector3(x - 300, 320 - y, z);
/** Rapproche v de c, au même rythme quelle que soit la cadence d'affichage. */
export const vers = (v: number, c: number, dt: number, tau: number) => c + (v - c) * Math.exp(-dt / tau);

export const objectif = (champ = 14) => {
  const d = 320 / Math.tan((champ * Math.PI) / 360);
  const c = new THREE.PerspectiveCamera(champ, 600 / 640, d - 500, d + 700); c.position.z = d; return c;
};
export const chambreClaire = () => { const c = new THREE.OrthographicCamera(-300, 300, 320, -320, 1, 4000); c.position.z = 2000; return c; };

/* Un seul pixel invalide deviendrait un carré noir dans l'image finale (flou, profondeur) : toutes les matières éclairées l'écartent. */
THREE.ShaderChunk.opaque_fragment = `if (any(equal(floatBitsToUint(outgoingLight) & uvec3(0x7f800000u), uvec3(0x7f800000u)))) outgoingLight = vec3(0.0);\n${THREE.ShaderChunk.opaque_fragment}`;
export class Scene3D {
  private rendu: THREE.WebGLRenderer; private plan: Plan; private camera: THREE.Camera;
  private cible?: THREE.WebGLRenderTarget; private fin?: THREE.ShaderMaterial; private sceneFin = new THREE.Scene(); private camFin = new THREE.Camera();
  private part = 1; private raf = 0; private avant = 0; private t = 0; private ici: Cadre;
  private densite: number; private lents = 0; private vues = 0; private souris: Souris = { x: 0, y: 0 }; private vise: Souris = { x: 0, y: 0 };

  constructor(readonly canvas: HTMLCanvasElement, fabrique: Fabrique, niveau: Niveau, cadre: Cadre, perdue: () => void) {
    this.ici = { ...cadre };
    this.rendu = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.rendu.toneMapping = THREE.ACESFilmicToneMapping;
    this.rendu.debug.checkShaderErrors = false; // vérifié une seule fois, sans bloquer, à la fin de charger()
    this.part = niveau === 'haut' ? 1 : 0.55; this.densite = Math.min(cadre.dpr, niveau === 'haut' ? 2 : 1.5);
    const bruit = matiere(this.rendu, niveau === 'haut' ? 1024 : 512);
    this.plan = fabrique({ rendu: this.rendu, bruit, niveau, redessiner: () => this.demander(), nuit: () => this.ici.nuit, atelier: cadre.atelier, descente: () => this.ici.descente });
    this.camera = this.plan.camera ?? objectif();
    if (this.plan.post) {
      this.cible = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: niveau === 'haut' ? 4 : 2, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter });
      if (this.plan.net) { this.cible.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); }
      this.fin = new THREE.ShaderMaterial({ vertexShader: plein, defines: this.plan.net ? { PROFONDEUR: 1 } : {}, fragmentShader: finalFrag, depthTest: false, depthWrite: false,
        uniforms: { uImage: { value: this.cible.texture }, uTaille: { value: new THREE.Vector2() }, uTemps: { value: 0 }, uProf: { value: this.cible.depthTexture }, uNet: { value: new THREE.Vector4() } } });
      const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fin); q.frustumCulled = false; this.sceneFin.add(q);
    }
    if (this.plan.ombres) { this.rendu.shadowMap.enabled = true; this.rendu.shadowMap.type = THREE.PCFShadowMap; }
    this.tailler();
    this.canvas.addEventListener('webglcontextlost', () => { cancelAnimationFrame(this.raf); perdue(); });
  }
  cadrer(c: Partial<Cadre>) { const { l, h } = this.ici; Object.assign(this.ici, c); if (l !== this.ici.l || h !== this.ici.h) this.tailler(); this.demander(); }
  viser(x: number, y: number) { this.vise = { x, y }; }
  /** Les programmes graphiques se compilent en arrière-plan : la page ne se fige pas. */
  async charger() {
    await this.plan.charger();
    const caches: THREE.Object3D[] = []; this.plan.scene.traverse((o) => { if (!o.visible) { caches.push(o); o.visible = true; } });
    if (this.cible) this.rendu.setRenderTarget(this.cible);
    const p = this.rendu.compileAsync(this.plan.scene, this.camera), pa: Promise<unknown>[] = []; this.plan.scene.traverse((o) => { const a = o.userData.avant as Avant | undefined; if (a) { this.prepas.push([o, a]); this.rendu.setRenderTarget(a.cible); pa.push(this.rendu.compileAsync(a.scene, this.camera)); } }); this.rendu.setRenderTarget(null);
    caches.forEach((o) => (o.visible = false));
    await Promise.all([p, ...pa, ...attentes, this.fin && this.rendu.compileAsync(this.sceneFin, this.camFin)]);
    // Un programme refusé par la carte graphique donnerait un cadre noir : on garde alors l'image fixe.
    const gl = this.rendu.getContext();
    const refus = this.rendu.info.programs?.map((q) => (q as unknown as { program: WebGLProgram }).program).find((q) => !gl.getProgramParameter(q, gl.LINK_STATUS));
    if (refus) { const j = (gl.getAttachedShaders(refus) ?? []).map((s) => gl.getShaderInfoLog(s)).join(' ').slice(0, 400); this.rendu.dispose(); throw new Error('programme graphique refusé ' + j); }
    this.pret = true; this.demander();
  }
  private pret = false;
  etape(n: number) { this.plan.etape(n, this.ici.calme); this.demander(); }

  private tailler(l = this.ici.l, h = this.ici.h, d = this.densite) {
    if (!l || !h) return;
    if (this.plan.cadrer) { this.plan.cadrer(l, h); d = Math.min(d, Math.sqrt((this.plan.pixels ?? 2.1e6) / (l * h))); }
    this.rendu.setPixelRatio(1); this.rendu.setSize(Math.round(l * d), Math.round(h * d), false);
    this.cible?.setSize(Math.round(l * d), Math.round(h * d));
    (this.fin?.uniforms.uTaille.value as THREE.Vector2 | undefined)?.set(l * d, h * d);
  }
  private demander() { if (this.pret && !this.raf && this.ici.visible) this.raf = requestAnimationFrame(this.boucle); }
  private prepas: [THREE.Object3D, Avant][] = [];
  private dessiner() {
    if (this.prepas.length) { const t = this.rendu.getDrawingBufferSize(new THREE.Vector2()), vu = (o: THREE.Object3D | null): boolean => !!o && o.visible && (o === this.plan.scene || vu(o.parent)); this.camera.updateMatrixWorld(); for (const [o, a] of this.prepas) if (vu(o)) a.dessiner(this.rendu, this.camera, t.x, t.y, this.part); this.rendu.setRenderTarget(null); }
    if (!this.cible) { this.rendu.render(this.plan.scene, this.camera); return; }
    this.rendu.setRenderTarget(this.cible); this.rendu.render(this.plan.scene, this.camera);
    if (this.plan.net) { const c = this.camera as THREE.PerspectiveCamera, n = this.plan.net(); (this.fin!.uniforms.uNet.value as THREE.Vector4).set(c.near, c.far, n.net, n.flou); }
    this.rendu.setRenderTarget(null); this.fin!.uniforms.uTemps.value = this.ici.calme ? 0 : this.t % 10; this.rendu.render(this.sceneFin, this.camFin);
  }
  private boucle = (ms: number) => {
    this.raf = 0;
    const ecoule = this.avant ? (ms - this.avant) / 1000 : 0.016; this.avant = ms;
    const dt = Math.min(0.05, ecoule);
    if (this.ici.calme) { this.plan.image(this.t || 6, 0, { x: 0, y: 0 }); this.dessiner(); return; }
    this.t += dt;
    this.souris.x = vers(this.souris.x, this.vise.x, dt, 0.35); this.souris.y = vers(this.souris.y, this.vise.y, dt, 0.35);
    this.plan.image(this.t, dt, this.souris); this.dessiner();
    // Appareil à la peine : on réduit la finesse plutôt que la fluidité.
    if (++this.vues > 30 && ecoule < 0.4) { this.lents = ecoule > 0.026 ? this.lents + 1 : Math.max(0, this.lents - 1); if (this.lents > 24 && this.densite > 0.8) { this.densite = Math.max(0.8, this.densite * 0.8); this.lents = 0; this.vues = 0; this.tailler(); } }
    this.demander();
  };
  /** La première image est dessinée avant de se montrer. */
  premiere() { this.plan.image(this.t || (this.ici.calme ? 6 : 0), 0, this.souris); this.dessiner(); }
  /** Vue agrandie, calculée exprès pour la loupe. */
  loupe() { const d = this.densite; this.tailler(undefined, undefined, 2.4); const c = this.photo(); this.tailler(undefined, undefined, d); this.dessiner(); return c; }
  /** Copie figée de l'image, pour la loupe et pour les images de secours. */
  photo(l = this.canvas.width, h = this.canvas.height, n?: number, t?: number): Promise<ImageBitmap> {
    if (n !== undefined) { this.tailler(l, h, 1); this.plan.etape(n, true); this.t = t ?? 6; this.plan.image(this.t, 0, { x: 0, y: 0 }); }
    this.dessiner(); return createImageBitmap(this.canvas);
  }
  get mesures() { return { densite: this.densite, l: this.canvas.width, h: this.canvas.height, triangles: this.rendu.info.render.triangles }; }
}
