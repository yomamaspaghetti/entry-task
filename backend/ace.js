/* Lets Node run bin/*.ts via ts-exec; build/ace.js skips this, so add code to bin/console.ts. */
import '@poppinss/ts-exec';

await import('./bin/console.js');
