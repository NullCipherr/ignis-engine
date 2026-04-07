export type BrushType = 'temperature' | 'material' | 'fixed_temp' | 'heat_source' | 'eraser';

export type ColorPalette = 'inferno' | 'magma' | 'viridis';

export interface ClearTrigger {
  type: number;
  id: number;
}

export interface SimParams {
  resolution: number;
  dt: number;
  edgeBoundary: 0 | 1;
  edgeTempValue: number;
  ambientCooling: number;
  brushType: BrushType;
  brushRadius: number;
  brushTemperature: number;
  brushK: number;
  brushRhoC: number;
  brushFixedTemp: number;
  brushHeatSource: number;
  movingSourceActive: boolean;
  movingSourceRadius: number;
  movingSourcePower: number;
  palette: ColorPalette;
  showIsolines: boolean;
  showFlux: boolean;
  stepsPerFrame: number;
  paused: boolean;
  clearTrigger: ClearTrigger;
}
