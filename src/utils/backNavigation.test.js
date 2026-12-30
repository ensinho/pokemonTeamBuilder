import { describe, expect, it } from 'vitest';
import { backLabelFor, isForumTopicPath } from './backNavigation';
import { NAV_HUBS } from '../constants/navHubs';

describe('backLabelFor', () => {
    it('names the page, a detail before its list', () => {
        expect(backLabelFor('/moves?type=fire', true)).toBe('Voltar aos movimentos');
        expect(backLabelFor('/moves/ember', true)).toBe('Voltar ao movimento');
        expect(backLabelFor('/feed?sort=new&topic=x', true)).toBe('Voltar ao tópico');
        expect(backLabelFor('/feed?sort=new', false)).toBe('Back to forum');
    });

    it('uses the fallback only for a visit that began here', () => {
        expect(backLabelFor('', true, 'Todos os golpes')).toBe('Todos os golpes');
        expect(backLabelFor('', true)).toBe('Voltar');
    });

    it('names every page a hub holds and every daily game', () => {
        const paths = [
            ...Object.values(NAV_HUBS).flat().map((page) => page.path),
            '/', '/games', '/quiz', '/pokepuzzle', '/challenge', '/tier-list', '/feed', '/friends', '/journeys',
            '/profile', '/gyms', '/types', '/guides', '/favorites', '/builder', '/pokedex', '/battles',
        ];
        for (const path of paths) {
            expect(backLabelFor(path, true), path).not.toBe('Voltar');
            expect(backLabelFor(path, false), path).not.toBe('Back');
        }
    });
});

describe('isForumTopicPath', () => {
    it('tells an open post from the list', () => {
        expect(isForumTopicPath('/feed?topic=a')).toBe(true);
        expect(isForumTopicPath('/feed?cat=team&topic=a')).toBe(true);
        expect(isForumTopicPath('/feed?cat=team')).toBe(false);
    });
});
