import { describe, expect, it } from 'vitest';
import { findPeek, withoutPeek } from './pokedexPeek';

const list = [{ id: 6, name: 'charizard' }, { id: 122, name: 'mr-mime' }, { id: 10034, name: 'charizard-mega-x' }];

describe('findPeek', () => {
    it('finds an entry by name or by dex id', () => {
        expect(findPeek(list, 'charizard').id).toBe(6);
        expect(findPeek(list, ' Mr-Mime ').id).toBe(122);
        expect(findPeek(list, '10034').name).toBe('charizard-mega-x');
    });

    it('is null for a name nobody has, an empty address or no list yet', () => {
        expect(findPeek(list, 'missingno')).toBeNull();
        expect(findPeek(list, '')).toBeNull();
        expect(findPeek(null, 'charizard')).toBeNull();
    });
});

describe('withoutPeek', () => {
    it('drops the card and keeps the filters', () => {
        expect(withoutPeek('/pokedex?types=fire&peek=charizard&q=char')).toBe('/pokedex?types=fire&q=char');
        expect(withoutPeek('/pokedex?peek=charizard')).toBe('/pokedex');
    });

    it('leaves any other path exactly as it was', () => {
        expect(withoutPeek('/moves?q=a%20b')).toBe('/moves?q=a%20b');
        expect(withoutPeek('/pokedex')).toBe('/pokedex');
    });
});
