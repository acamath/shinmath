// HTML 안의 $...$ 를 KaTeX로 바꿈
const fs = require('fs'); const katex = require('/tmp/kx/node_modules/katex');
const [inp, out] = process.argv.slice(2);
let h = fs.readFileSync(inp, 'utf8');
h = h.replace(/\$\$([\s\S]+?)\$\$/g, (_, m) => katex.renderToString(m, { displayMode: true, throwOnError: false }));
h = h.replace(/\$([^$]+?)\$/g, (_, m) => katex.renderToString(m, { throwOnError: false }));
fs.writeFileSync(out, h);
