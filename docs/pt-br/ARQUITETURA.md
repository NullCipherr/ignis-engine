# Arquitetura

## Visão geral

A `Ignis Engine` é uma biblioteca TypeScript para simulação térmica 2D em tempo real com WebGL2.

A separação principal segue o padrão das outras engines:

- `src/lib`: shaders e núcleo numérico de simulação/renderização.
- `src/hooks`: adaptador React para ciclo de vida e interação de ponteiro.
- `src/types`: contratos públicos de tipos.
- `src/index.ts`: ponto único de exportação pública.
- `demo/`: aplicação de referência para validação manual.

## Fluxo de execução

1. A aplicação cria um `canvas` e passa referência para `useWebGLHeat`.
2. O hook inicializa WebGL2, shaders e buffers de simulação.
3. A cada frame, executa passos de simulação térmica com ping-pong de textura.
4. Em seguida, renderiza o campo térmico com paleta e overlays visuais.
5. Interações de ponteiro atualizam temperatura/material/fontes em tempo real.

## Decisões técnicas

- Simulação e visualização compartilham contexto WebGL2 para reduzir overhead de cópia.
- Campos físicos (`T`, `k`, `rhoC`, fronteiras) são armazenados em `RGBA16F`.
- API pública expõe tipos explícitos para integração previsível.
