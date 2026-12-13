// The CI test servers run in NODE_ENV=test. Only this build process should
// select React's production runtime, as in the proxy image.
process.env.NODE_ENV = 'production';
const { build } = await import('vite');
await build({ configFile: 'vite.historical.config.ts' });
