import {defineConfig} from 'orval';

export default defineConfig({
  zentask: {
    input: '../backend/openapi.yaml',
    output: {
      target: 'src/api/generated/zentask.ts',
      mode: 'split',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: {path: 'src/api/client.ts', name: 'request'},
        fetch: {includeHttpResponseReturnType: false},
      },
    },
  },
});
