import { Bloom, EffectComposer, N8AO, ToneMapping } from '@react-three/postprocessing';
import { ToneMappingMode } from 'postprocessing';
import type { QualitySettings } from './quality';

/**
 * High adds ambient occlusion. High and Balanced add bloom, which only touches
 * what is brighter than white: flames, lit windows, the sun's edge.
 * Mobile draws straight to the screen with the renderer's own tone mapping.
 */
export function Effects({ q }: { q: QualitySettings }) {
  if (!q.bloom) return null;
  return q.ao ? (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <N8AO halfRes quality="performance" aoRadius={1.6} distanceFalloff={0.7} intensity={2.2} color="#0c1012" />
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.25} intensity={0.55} radius={0.72} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  ) : (
    <EffectComposer multisampling={0} enableNormalPass={false}>
      <Bloom mipmapBlur luminanceThreshold={1.05} luminanceSmoothing={0.25} intensity={0.5} radius={0.68} />
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
    </EffectComposer>
  );
}
