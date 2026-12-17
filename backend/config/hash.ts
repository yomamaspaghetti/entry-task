import app from '@adonisjs/core/services/app';
import {defineConfig, drivers} from '@adonisjs/core/hash';

const hashConfig = defineConfig({
  default: 'scrypt',

  list: {
    scrypt: drivers.scrypt({
      // Node needs a power of two; tests go lower to run faster, needing no brute-force resistance.
      cost: app.inTest ? 1024 : 16384,
      blockSize: 8,
      parallelization: 1,

      // 32 MiB; hashing throws past about 128 * cost * blockSize bytes, so raise it with either.
      maxMemory: 33554432,
    }),
  },
});

export default hashConfig;
