import fs from 'fs';
import path from 'path';

const file = path.resolve('src/index.ts');
let code = fs.readFileSync(file, 'utf8');

code = code.replace(/auction\.photo =/g, '(auction as any).photo =');
code = code.replace(/auction\.image =/g, '(auction as any).image =');
code = code.replace(/auction\.photos =/g, '(auction as any).photos =');

fs.writeFileSync(file, code);
console.log('Fixed auction types in src/index.ts');
