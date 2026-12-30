import { describe, expect, it } from 'vitest';
import { forgetFailedViews, lazyView } from './lazyView';

// What React does with a lazy type: ask, wait, ask again.
const download = async (view) => {
    const { type } = view({});
    for (let i = 0; i < 2; i += 1) {
        try { return type._init(type._payload); }
        catch (thrown) {
            if (typeof thrown?.then !== 'function') throw thrown;
            await Promise.resolve(thrown).catch(() => {});
        }
    }
    return type._init(type._payload);
};

describe('lazyView', () => {
    it('keeps a failure until it is told to forget, then downloads again', async () => {
        let calls = 0;
        const Page = () => null;
        const view = lazyView(() => {
            calls += 1;
            return calls === 1 ? Promise.reject(new Error('no signal')) : Promise.resolve({ default: Page });
        });

        await expect(download(view)).rejects.toThrow('no signal');
        await expect(download(view)).rejects.toThrow('no signal');
        expect(calls).toBe(1);

        forgetFailedViews();
        expect(await download(view)).toBe(Page);
        expect(calls).toBe(2);
    });

    it('does not download a page that arrived a second time', async () => {
        let calls = 0;
        const view = lazyView(() => { calls += 1; return Promise.resolve({ default: () => null }); });
        await download(view);
        forgetFailedViews();
        await download(view);
        expect(calls).toBe(1);
    });
});
