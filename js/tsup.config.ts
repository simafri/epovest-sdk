import { defineConfig } from 'tsup';

/**
 * Two things come out of `dist/`, and they are built apart because they are not
 * the same object: the library, which a program imports, and the `epovest`
 * command, which a shell runs and which therefore carries a shebang. Only the
 * first build cleans the directory, the second one adding to it.
 */
export default defineConfig([
  {
    entry: ['src/index.ts'],
    format: ['esm', 'cjs'],
    target: 'es2022',
    dts: true,
    clean: true,
    sourcemap: true,
    treeshake: true,
  },
  {
    entry: ['src/cli.ts'],
    format: ['esm'],
    target: 'es2022',
    dts: false,
    clean: false,
    sourcemap: true,
    treeshake: true,
    banner: { js: '#!/usr/bin/env node' },
  },
]);
