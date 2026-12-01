import { describe, expect, it } from 'vitest';
import { pbkdf2Sync, randomBytes } from 'node:crypto';
import { createCookie, readSession, verifyPassword } from './auth';

describe('acceso privado',()=>{
  it('verifica claves derivadas y rechaza claves erróneas',async()=>{
    const salt=randomBytes(16),digest=pbkdf2Sync('clave segura',salt,80000,32,'sha256');
    const stored=`v1$80000$${salt.toString('base64url')}$${digest.toString('base64url')}`;
    expect(await verifyPassword('clave segura',stored)).toBe(true);
    expect(await verifyPassword('otra clave',stored)).toBe(false);
  });
  it('firma la sesión y detecta manipulación',async()=>{
    const cookie=await createCookie('guest','una-clave-larga-y-secreta',false);
    expect((await readSession(new Request('https://ejemplo.test',{headers:{Cookie:cookie}}),'una-clave-larga-y-secreta'))?.role).toBe('guest');
    expect(await readSession(new Request('https://ejemplo.test',{headers:{Cookie:cookie.replace(/ana_session=./,'ana_session=x')}}),'una-clave-larga-y-secreta')).toBeNull();
  });
});
