import { randomBytes, pbkdf2Sync } from 'node:crypto';
import { writeFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
const target=join(process.cwd(),'.dev.vars');
if(existsSync(target)){console.error('.dev.vars ya existe. No se reemplazó.');process.exit(1)}
const b64=bytes=>Buffer.from(bytes).toString('base64url');
const hash=password=>{const salt=randomBytes(24),iterations=180000;return `v1$${iterations}$${b64(salt)}$${b64(pbkdf2Sync(password,salt,iterations,32,'sha256'))}`};
const guest=process.env.GUEST_PASSWORD||b64(randomBytes(9));
const admin=process.env.ADMIN_PASSWORD||b64(randomBytes(18));
if(guest===admin||guest.length<8||admin.length<12){console.error('Usa claves distintas: invitada mínimo 8 caracteres, administrador mínimo 12.');process.exit(1)}
writeFileSync(target,`GUEST_PASSWORD_HASH="${hash(guest)}"\nADMIN_PASSWORD_HASH="${hash(admin)}"\nSESSION_SECRET="${b64(randomBytes(48))}"\n`,{mode:0o600,flag:'wx'});
console.log('Claves locales creadas en .dev.vars. Guárdalas en un lugar privado.');
console.log(`Clave de Ana: ${guest}`);
console.log(`Clave del administrador: ${admin}`);
