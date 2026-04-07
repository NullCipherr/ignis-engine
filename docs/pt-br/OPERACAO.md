# Operação

## Pré-requisitos

- Node.js 20+
- npm 9+
- navegador com suporte a WebGL2

## Comandos

```bash
npm install
npm run lint
npm run test
npm run build
```

## Demo local

```bash
npm run demo
```

## Pipeline de qualidade

`npm run quality:gate` executa:

1. `lint`
2. `test`
3. `build`

## Publicação

Antes de publicar, `prepublishOnly` garante limpeza e validação completa.
