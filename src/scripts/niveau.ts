import type { Niveau } from '../reel/moteur';
import { feuilleVierge } from '../reel/toile';

/** Finesse adaptée à l'appareil ; null : on garde l'image fixe. Appelé dans le fil de la scène quand il existe. */
export function niveau(force: string | null, large: boolean): Niveau | null {
  if (force === '0') return null;
  const gl = feuilleVierge(1, 1).getContext('webgl2');
  if (!gl) return null;
  const info = gl.getExtension('WEBGL_debug_renderer_info'), carte = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (force === 'haut' || force === 'moyen') return force;
  if (/SwiftShader|llvmpipe|Basic Render/i.test(carte)) return null;
  return /NVIDIA|GeForce|Radeon RX|Apple M/i.test(carte) && large ? 'haut' : 'moyen';
}
