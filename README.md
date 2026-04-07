<div align="center">
  <h1>Ignis Engine</h1>
  <p><i>Engine de simulação térmica 2D com renderização WebGL2 em tempo real</i></p>

  <p>
    <img src="https://img.shields.io/badge/TypeScript-5-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/WebGL-2-990000?style=flat-square" alt="WebGL2" />
    <img src="https://img.shields.io/badge/License-Apache--2.0-2E7D32?style=flat-square" alt="License" />
  </p>
</div>

---

## Visão Geral

A **Ignis Engine** concentra a lógica de simulação térmica e renderização em uma biblioteca TypeScript, separando claramente:

- núcleo de simulação/renderização;
- contratos de tipos públicos;
- adaptador React para integração;
- demo local para validação visual.

---

## Documentação

- [Índice da documentação](docs/README.md)
- [Arquitetura](docs/pt-br/ARQUITETURA.md)
- [API Pública](docs/pt-br/API_PUBLICA.md)
- [Operação](docs/pt-br/OPERACAO.md)

---

## Instalação

```bash
npm install
```

---

## Scripts

- `npm run lint`: validação de tipos do projeto.
- `npm run test`: execução de testes com Vitest.
- `npm run build`: build da biblioteca TypeScript em `dist/`.
- `npm run quality:gate`: `lint + test + build` em sequência.
- `npm run demo`: inicia a demo local da engine.
- `npm run clean`: remove o diretório `dist/`.

---

## Exemplo de Uso

```tsx
import { useRef } from 'react';
import { useWebGLHeat, type SimParams } from '@nullcipherr/ignis-engine';

export function HeatCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const params: SimParams = {
    resolution: 512,
    dt: 0.1,
    edgeBoundary: 0,
    edgeTempValue: 0,
    ambientCooling: 0.005,
    brushType: 'temperature',
    brushRadius: 20,
    brushTemperature: 1,
    brushK: 0.1,
    brushRhoC: 1,
    brushFixedTemp: 1,
    brushHeatSource: 0.1,
    movingSourceActive: false,
    movingSourceRadius: 15,
    movingSourcePower: 0.5,
    palette: 'inferno',
    showIsolines: false,
    showFlux: false,
    stepsPerFrame: 5,
    paused: false,
    clearTrigger: { type: 0, id: 0 },
  };

  useWebGLHeat(canvasRef, params);
  return <canvas ref={canvasRef} className="h-full w-full" />;
}
```

---

## Estrutura

```text
.
├── demo/
├── docs/
│   ├── README.md
│   └── pt-br/
├── src/
│   ├── hooks/
│   ├── lib/
│   ├── types/
│   └── index.ts
├── CHANGELOG.md
├── CODE_OF_CONDUCT.md
├── CONTRIBUTING.md
├── LICENSE
├── SECURITY.md
├── package.json
├── tsconfig.build.json
└── tsconfig.json
```

---

## Licença

Licenciado sob **Apache-2.0**. Consulte [LICENSE](LICENSE).

---

## Governança

- [Contribuição](CONTRIBUTING.md)
- [Código de Conduta](CODE_OF_CONDUCT.md)
- [Política de Segurança](SECURITY.md)
- [Changelog](CHANGELOG.md)
