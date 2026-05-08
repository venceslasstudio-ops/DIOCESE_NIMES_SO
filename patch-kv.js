const fs = require('fs');
let code = fs.readFileSync('lib/rate-limit/kv.ts', 'utf8');
code = "import { getRequestContext } from '@cloudflare/next-on-pages'\n" + code.replace(
  /const \{ getRequestContext \} = require\('@cloudflare\/next-on-pages'\).*?\n\s+getRequestContext: .*?\n\s+\}/s,
  ''
);
fs.writeFileSync('lib/rate-limit/kv.ts', code);
