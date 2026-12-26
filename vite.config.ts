import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {VitePWA} from 'vite-plugin-pwa';
export default defineConfig({plugins:[react(),VitePWA({registerType:'autoUpdate',manifest:{name:'OpenJobs Verified Index',short_name:'OpenJobs',start_url:'/',display:'standalone',theme_color:'#183a33',background_color:'#f6f7f5',icons:[{src:'/pwa-192x192.png',sizes:'192x192',type:'image/png'},{src:'/pwa-512x512.png',sizes:'512x512',type:'image/png'}]},workbox:{cleanupOutdatedCaches:true,clientsClaim:true,skipWaiting:true,globPatterns:['**/*.{js,css,html,ico,svg,png,ttf}'],navigateFallbackDenylist:[/^\/api\//,/^\/v1\//,/^\/mcp\//],runtimeCaching:[{urlPattern:({url})=>/^\/(api|v1|mcp)\//.test(url.pathname),handler:'NetworkOnly'}]}})],build:{chunkSizeWarningLimit:700}});
