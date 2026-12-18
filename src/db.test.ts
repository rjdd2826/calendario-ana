import { describe, expect, it } from 'vitest';
import { bogotaDate, giftDay, isGiftAvailable, validateGift } from './db';
import { initialGifts } from './seed';

describe('calendario privado',()=>{
  it('contiene exactamente 24 regalos válidos y separados por día',()=>{
    expect(initialGifts.map(g=>g.day)).toEqual(Array.from({length:24},(_,i)=>i+1));
    for(const gift of initialGifts)expect(validateGift(gift,gift.day)).toBe(true);
    expect(initialGifts[16].blocks.map(block=>block.type)).toEqual(['pelicula']);
    expect(initialGifts[16].blocks[0].data.fotos).toHaveLength(4);
    expect(initialGifts.slice(17).map(g=>g.blocks[0].data.kind)).toEqual(['maleta','reencuentro','diario','besitos','mapa','radio','nochebuena']);
  });
  it('abre al comenzar el día en Bogotá, no antes',()=>{
    expect(bogotaDate(new Date('2026-12-01T04:59:59Z'))).toBe('2026-11-30');
    expect(bogotaDate(new Date('2026-12-01T05:00:00Z'))).toBe('2026-12-01');
    expect(isGiftAvailable(initialGifts[0],'2026-11-30')).toBe(false);
    expect(isGiftAvailable(initialGifts[0],'2026-12-01')).toBe(true);
    expect(isGiftAvailable(initialGifts[23],'2026-12-23')).toBe(false);
    expect(isGiftAvailable(initialGifts[23],'2026-12-24')).toBe(true);
    expect(isGiftAvailable(initialGifts[0],'2027-01-01')).toBe(true);
  });
  it('rechaza días y enlaces inválidos',()=>{
    expect(giftDay('25')).toBeNull();expect(giftDay('0')).toBeNull();expect(giftDay('3.5')).toBeNull();
    const gift=structuredClone(initialGifts[0]);gift.blocks.push({id:'x',type:'link',data:{url:'javascript:alert(1)'}});
    expect(validateGift(gift,1)).toBe(false);
  });
});
