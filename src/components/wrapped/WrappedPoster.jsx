import React, { useEffect, useMemo, useRef, useState } from 'react';

import { Loader } from '../Loader';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuthStore } from '../../store/useAuthStore';
import { useToastStore } from '../../store/useToastStore';
import { track } from '../../services/analytics';
import { typeColors } from '../../constants/types';
import { localizePath } from '../../utils/localePath';
import { SITE_URL } from '../../utils/seoPages';
import { xIntentUrl } from '../../utils/receiptShare';
import { pokemonLabel, posterFigures, wrappedFileName, wrappedPostText } from '../../utils/wrapped';
import { renderWrappedShareBlob } from './drawWrappedShare';

const FORMATS = ['story', 'post'];

/**
 * The story's last slide: the year as one poster, the picture that is
 * shared (what you see is the PNG itself, drawn by drawWrappedShare.js), in
 * the two shapes people post — 9:16 for a story, 4:5 for the feed — and the
 * ways out: save, Instagram, X, the link. Both images are drawn as soon as
 * the poster opens, so a phone's share sheet gets the tap's own gesture
 * (drawReceiptShare.js has the reason).
 */
export function WrappedPoster({ wrapped, titleId, onReplay }) {
    const { t, language } = useTranslation();
    const showToast = useToastStore((s) => s.showToast);
    const isAnonymous = useAuthStore((s) => s.isAnonymous);
    const [format, setFormat] = useState('story');
    const [images, setImages] = useState({});
    const blobs = useRef({});
    const url = `${SITE_URL}${localizePath('/wrapped', language)}`;
    const archetypeName = t(`wrapped.archetypes.${wrapped.archetype.id}.name`);
    const postText = wrappedPostText(t, wrapped);

    const spec = useMemo(() => ({
        tone: typeColors[wrapped.archetype.tone],
        artId: wrapped.pokemon[0]?.id || wrapped.archetype.art,
        kicker: 'Wrapped',
        year: wrapped.year,
        trainer: wrapped.name ? t('wrapped.poster.trainer', { name: wrapped.name }) : t('wrapped.poster.trainerGuest'),
        title: archetypeName,
        topLabel: t('wrapped.poster.top'),
        top: wrapped.pokemon.length ? wrapped.pokemon.map((p) => pokemonLabel(p.name)) : [t('wrapped.poster.topEmpty')],
        figuresLabel: t('wrapped.poster.figures'),
        figures: posterFigures(wrapped).map((f) => ({ label: t(`wrapped.poster.figure.${f.key}`), value: f.value })),
        site: url.replace(/^https?:\/\//, ''),
        wordmarkUrl: `${import.meta.env.BASE_URL}logo-wordmark.svg`,
        // eslint-disable-next-line react-hooks/exhaustive-deps -- `t` follows `language`
    }), [wrapped, language, archetypeName, url]);

    useEffect(() => {
        let alive = true;
        const made = [];
        blobs.current = {};
        setImages({});
        for (const f of FORMATS) {
            renderWrappedShareBlob({ ...spec, format: f }).catch(() => null).then((blob) => {
                if (!alive || !blob) return;
                blobs.current[f] = blob;
                const src = URL.createObjectURL(blob);
                made.push(src);
                setImages((prev) => ({ ...prev, [f]: src }));
            });
        }
        return () => { alive = false; made.forEach((src) => URL.revokeObjectURL(src)); };
    }, [spec]);

    const coarse = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const file = () => (blobs.current[format] ? new File([blobs.current[format]], wrappedFileName(wrapped.year, format), { type: 'image/png' }) : null);
    const shareSheet = async (f, extra = {}) => {
        if (!coarse || !f || !navigator.canShare?.({ files: [f] })) return false;
        try {
            await navigator.share({ files: [f], ...extra });
            return true;
        } catch (err) {
            return err?.name === 'AbortError';
        }
    };
    const download = () => {
        const href = URL.createObjectURL(blobs.current[format]);
        const link = document.createElement('a');
        link.href = href;
        link.download = wrappedFileName(wrapped.year, format);
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(() => URL.revokeObjectURL(href), 2000);
    };
    const report = (channel) => track('wrapped_share', { channel, format, archetype: wrapped.archetype.id });

    const onSave = async () => {
        const f = file();
        if (!f) { showToast(t('wrapped.share.error'), 'error'); return; }
        if (await shareSheet(f)) { report('save'); return; }
        download();
        report('download');
        showToast(t('wrapped.share.saved'), 'success');
    };
    const onInstagram = async () => {
        const f = file();
        if (!f) { showToast(t('wrapped.share.error'), 'error'); return; }
        if (await shareSheet(f, { text: postText })) { report('instagram'); return; }
        // Instagram has no web composer: the picture is saved and the app's site opened.
        download();
        window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
        report('instagram_web');
        showToast(t('wrapped.share.savedForInstagram'), 'success');
    };
    const onX = async () => {
        if (await shareSheet(file(), { text: `${postText} ${url}` })) { report('x'); return; }
        let copied = Promise.resolve(false);
        if (blobs.current[format] && typeof window.ClipboardItem === 'function' && navigator.clipboard?.write) {
            copied = navigator.clipboard.write([new window.ClipboardItem({ 'image/png': blobs.current[format] })]).then(() => true, () => false);
        }
        window.open(xIntentUrl(postText, url), '_blank', 'noopener,noreferrer');
        report('x_web');
        if (await copied) showToast(t('wrapped.share.copiedForX'), 'success');
    };
    const onCopyLink = async () => {
        const ok = await navigator.clipboard?.writeText(`${postText} ${url}`).then(() => true, () => false);
        if (ok) { report('link'); showToast(t('wrapped.share.linkCopied'), 'success'); }
        else showToast(t('wrapped.share.error'), 'error');
    };

    const ready = Boolean(images[format]);
    return (
        <section className="wr wr--poster">
            <div className="wr-poster__frame" data-format={format}>
                {ready
                    ? <img key={format} className="wr-poster__image" src={images[format]} alt={t('wrapped.poster.alt', { year: wrapped.year, archetype: archetypeName })} draggable={false} />
                    : <Loader size="md" scene="capture" block label={t('wrapped.poster.drawing')} />}
            </div>
            <div className="wr-poster__side">
                <p className="wr__kicker wr-in" style={{ '--d': 0 }}>{t('wrapped.poster.kicker')}</p>
                <h2 id={titleId} className="wr__title wr-in" style={{ '--d': 60 }}>{t('wrapped.poster.title', { year: wrapped.year })}</h2>
                <p className="wr__lede wr-in" style={{ '--d': 140 }}>{t('wrapped.poster.lede')}</p>
                <div className="segmented segmented--quiet segmented--block wr-poster__formats wr-in" style={{ '--d': 200 }} role="group" aria-label={t('wrapped.share.format')}>
                    {FORMATS.map((f) => (
                        <button key={f} type="button" className="segmented__item" aria-pressed={format === f} onClick={() => setFormat(f)}>
                            {t(`wrapped.share.formats.${f}`)}
                        </button>
                    ))}
                </div>
                <div className="wr-poster__actions wr-in" style={{ '--d': 260 }}>
                    <button type="button" className="btn btn-primary btn-lg btn-block" onClick={onSave} disabled={!ready}>
                        {coarse ? t('wrapped.share.saveShare') : t('wrapped.share.download')}
                    </button>
                    <div className="wr-poster__row">
                        <button type="button" className="btn btn-secondary" onClick={onInstagram} disabled={!ready}>Instagram</button>
                        <button type="button" className="btn btn-secondary" onClick={onX} disabled={!ready}>X</button>
                        <button type="button" className="btn btn-secondary" onClick={onCopyLink}>{t('wrapped.share.link')}</button>
                    </div>
                    <button type="button" className="btn btn-ghost" onClick={onReplay}>{t('wrapped.share.replay')}</button>
                    {isAnonymous && <p className="wr__detail">{t('wrapped.poster.guestNote')}</p>}
                </div>
            </div>
        </section>
    );
}

export default WrappedPoster;
