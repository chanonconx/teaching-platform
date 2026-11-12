import { defineConfig } from '#q-app/wrappers';

export default defineConfig(() => {
  return {
    boot: ['axios', 'socket'],
    css: ['app.scss'],
    extras: ['roboto-font', 'material-icons', 'material-icons-outlined'],

    build: {
      target: { browser: ['es2022', 'firefox115', 'chrome115', 'safari14'], node: 'node20' },
      typescript: { strict: true, vueShim: true },
      vueRouterMode: 'history',
      vitePlugins: [
        [
          'vite-plugin-checker',
          { vueTsc: true, eslint: { lintCommand: 'eslint -c ./eslint.config.js "./src*/**/*.{ts,js,mjs,cjs,vue}"', useFlatConfig: true } },
          { server: false },
        ],
      ],
    },

    devServer: {
      port: 8081,
      open: false,
      proxy: {
        '/api': { target: 'http://localhost:3000', changeOrigin: true },
        // Socket.IO ใช้ path /socket.io เสมอ (namespace /ws อยู่ใน payload)
        '/socket.io': { target: 'http://localhost:3000', ws: true, changeOrigin: true },
      },
    },

    framework: {
      config: {
        notify: { position: 'top-right', timeout: 2500 },
        loadingBar: { color: 'primary', size: '3px' },
      },
      cssAddon: true,
      lang: 'th',
      plugins: ['Notify', 'Dialog', 'Loading', 'LoadingBar', 'LocalStorage'],
    },

    animations: [],
  };
});
