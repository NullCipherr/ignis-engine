import { describe, expect, it } from 'vitest';

import type { SimParams } from '../../types/simulation';

describe('SimParams', () => {
  it('aceita configuração térmica mínima válida', () => {
    const params: SimParams = {
      resolution: 512,
      dt: 0.1,
      edgeBoundary: 0,
      edgeTempValue: 0,
      ambientCooling: 0.005,
      brushType: 'temperature',
      brushRadius: 16,
      brushTemperature: 1,
      brushK: 0.1,
      brushRhoC: 1,
      brushFixedTemp: 1,
      brushHeatSource: 0.1,
      movingSourceActive: false,
      movingSourceRadius: 12,
      movingSourcePower: 0.2,
      palette: 'inferno',
      showIsolines: false,
      showFlux: false,
      stepsPerFrame: 5,
      paused: false,
      clearTrigger: { type: 0, id: 0 },
    };

    expect(params.resolution).toBe(512);
  });
});
