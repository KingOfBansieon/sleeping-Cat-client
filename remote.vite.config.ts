import path from 'path';
import { defineConfig, normalizePath } from 'vite';
import { ViteEjsPlugin } from 'vite-plugin-ejs';

import { version } from './package.json';
import { createReactPlugin } from './vite.react-plugin';

export default defineConfig(({ mode }) => {
    const isProduction = mode === 'production';

    return {
        build: {
            cssMinify: 'esbuild',
            emptyOutDir: true,
            minify: 'esbuild',
            outDir: path.resolve(__dirname, './out/remote'),
            rollupOptions: {
                input: {
                    favicon: normalizePath(path.resolve(__dirname, './assets/icons/favicon.ico')),
                    index: normalizePath(path.resolve(__dirname, './src/remote/index.html')),
                    manifest: normalizePath(path.resolve(__dirname, './src/remote/manifest.json')),
                    remote: normalizePath(path.resolve(__dirname, './src/remote/index.tsx')),
                    'sw-register': normalizePath(
                        path.resolve(__dirname, './src/remote/sw-register.ts'),
                    ),
                    worker: normalizePath(
                        path.resolve(__dirname, './src/remote/service-worker.ts'),
                    ),
                },
                output: {
                    assetFileNames: '[name].[ext]',
                    chunkFileNames: '[name].js',
                    entryFileNames: '[name].js',
                    // Production must not ship the original sources to every LAN client.
                    sourcemapExcludeSources: true,
                },
            },
            sourcemap: !isProduction,
        },
        css: {
            modules: {
                generateScopedName: 'fs-[name]-[local]',
                localsConvention: 'camelCase',
            },
        },
        define: {
            __APP_VERSION__: JSON.stringify(version),
            __REMOTE_PROD__: JSON.stringify(String(isProduction)),
        },
        plugins: [
            createReactPlugin(),
            ViteEjsPlugin({
                prod: isProduction,
                root: normalizePath(path.resolve(__dirname, './src/remote')),
                version,
            }),
        ],
        resolve: {
            alias: {
                '/@/i18n': path.resolve(__dirname, './src/i18n'),
                '/@/remote': path.resolve(__dirname, './src/remote'),
                '/@/renderer': path.resolve(__dirname, './src/renderer'),
                '/@/shared': path.resolve(__dirname, './src/shared'),
            },
        },
        root: path.resolve(__dirname, './src/remote'),
    };
});
