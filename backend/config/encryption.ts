import env from '@/start/env';
import {defineConfig, drivers} from '@adonisjs/core/encryption';

const encryptionConfig = defineConfig({
  default: 'gcm',

  list: {
    gcm: drivers.aes256gcm({
      // The first key encrypts; every key is tried to decrypt.
      keys: [env.get('APP_KEY')],
      id: 'gcm',
    }),
  },
});

export default encryptionConfig;
