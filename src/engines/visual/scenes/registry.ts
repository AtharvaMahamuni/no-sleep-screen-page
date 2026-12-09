import type { IScene, SceneManager } from '../SceneManager';
import { RainRipplesScene } from './RainRipples';
import { OceanHarmonicsScene } from './OceanHarmonics';
import { Galaxy3DScene } from './Galaxy3D';
import { BreathingOrbScene } from './BreathingOrb';
import { ParticleUniverseScene } from './ParticleUniverse';
import { OrbitalAtomsScene } from './OrbitalAtoms';
import { SandHourglassScene } from './SandHourglass';
import { TidalBasinScene } from './TidalBasin';
import { SolarArcScene } from './SolarArc';
import { CandleEmberScene } from './CandleEmber';

const SCENE_FACTORIES: Record<string, () => IScene> = {
  'rain-ripples': () => new RainRipplesScene(),
  'ocean-harmonics': () => new OceanHarmonicsScene(),
  'galaxy': () => new Galaxy3DScene(),
  'orbit': () => new OrbitalAtomsScene(),
  'particles': () => new ParticleUniverseScene(),
  'breathing-orb': () => new BreathingOrbScene(),
  // Time-visualizing Wake Timer themes
  'sand-hourglass': () => new SandHourglassScene(),
  'tidal-basin': () => new TidalBasinScene(),
  'solar-arc': () => new SolarArcScene(),
  'candle-ember': () => new CandleEmberScene(),
  // Backwards-compatible aliases for topic routes
  'rain': () => new RainRipplesScene(),
  'ocean': () => new OceanHarmonicsScene(),
};

/** Registers all built-in ambient visual scenes on a SceneManager instance. */
export function registerAllScenes(manager: SceneManager): void {
  Object.entries(SCENE_FACTORIES).forEach(([id, factory]) => {
    manager.registerScene(id, factory);
  });
}

/** Instantiates a fresh scene by ID, falling back to RainRipplesScene when unknown. */
export function createSceneById(id: string): IScene {
  const factory = SCENE_FACTORIES[id] || SCENE_FACTORIES['rain-ripples'];
  return factory();
}
