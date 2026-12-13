export default {outputFileTracingExcludes:{'/*':['./data/**/*','./backups/**/*','./.git/**/*','./.env*']},output:'standalone',poweredByHeader:false,devIndicators:false,experimental:{cpus:2},async headers(){return [{source:'/:path*',headers:[{key:'X-Frame-Options',value:'DENY'},{key:'Referrer-Policy',value:'same-origin'},{key:'X-Content-Type-Options',value:'nosniff'}]}]}}

