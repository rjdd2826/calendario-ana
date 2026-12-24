import { describe, expect, it } from 'vitest';
import { limpiarMensaje } from './casita-mensajes';
import { isGiftAvailable } from './db';
import { regalo25 } from './regalo25';

describe('regalo del 25', () => {
  it('no aparece hasta el 25 y después queda abierto', () => {
    expect(isGiftAvailable(regalo25, '2026-12-24')).toBe(false);
    expect(isGiftAvailable(regalo25, '2026-12-25')).toBe(true);
    expect(isGiftAvailable(regalo25, '2027-02-14')).toBe(true);
  });
  it('la sala solo reenvía mensajes conocidos', () => {
    expect(limpiarMensaje('{"t":"ir","x":99,"z":"a"}')).toEqual({ t: 'ir', x: 4, z: 0 });
    expect(limpiarMensaje('{"t":"acto","k":"abrazo","x":1,"z":1,"extra":1}')).toEqual({ t: 'acto', k: 'abrazo', x: 1, z: 1 });
    expect(limpiarMensaje('{"t":"acto","k":"otro"}')).toBeNull();
    expect(limpiarMensaje('{"t":"decir","texto":"  "}')).toBeNull();
    expect(limpiarMensaje('no es json')).toBeNull();
    expect(limpiarMensaje('x'.repeat(2000))).toBeNull();
  });
});
