# API Pública

## Exports principais

```ts
export { useWebGLHeat } from './hooks/useWebGLHeat';
export { renderFsSource, simFsSource, vsSource } from './lib/webgl-heat';
export type { BrushType, ColorPalette, ClearTrigger, SimParams } from './types/simulation';
```

## Tipos

- `BrushType`: modo de interação térmica (`temperature`, `material`, `fixed_temp`, `heat_source`, `eraser`).
- `ColorPalette`: paleta de visualização (`inferno`, `magma`, `viridis`).
- `SimParams`: configuração completa de simulação, renderização e interação.

## Contrato do hook

`useWebGLHeat(canvasRef, params)`:

- inicia a engine no `canvas` referenciado;
- acompanha mudanças de `params` em tempo real;
- registra eventos de ponteiro;
- limpa recursos de GPU no unmount.
