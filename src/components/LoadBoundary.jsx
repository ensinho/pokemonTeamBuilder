import React, { Component, Suspense } from 'react';
import { LoadError } from './LoadError';
import { toast } from '../store/useToastStore';
import { t } from '../utils/translate';
import { forgetFailedViews } from '../utils/lazyView';

/**
 * What stands between one broken screen and the whole app. Without it React
 * unmounts everything: opening a page whose file never arrived (no signal, a
 * deploy that replaced it) left a blank window with no menu and no way back
 * (docs/wounds.md, 2026-12-30).
 *
 * `resetKey` changes with the route, so leaving a broken page is enough to get
 * out of it. The first retry asks for the file once more (`lazyView`); if that
 * fails too, the page is loaded from scratch.
 */
export class LoadBoundary extends Component {
    state = { error: null, resetKey: this.props.resetKey };

    retries = 0;

    static getDerivedStateFromError(error) {
        return { error };
    }

    static getDerivedStateFromProps(props, state) {
        if (props.resetKey === state.resetKey) return null;
        return { error: null, resetKey: props.resetKey };
    }

    componentDidCatch(error) {
        console.error('[LoadBoundary]', error);
        this.props.onError?.(this.retry);
        // A page's LoadError listens for the signal itself; a layer draws
        // nothing, and its button would stay dead without this.
        if (this.props.fallback === null) window.addEventListener('online', this.retry, { once: true });
    }

    componentWillUnmount() {
        window.removeEventListener('online', this.retry);
    }

    componentDidUpdate(prevProps) {
        if (prevProps.resetKey === this.props.resetKey) return;
        this.retries = 0;
        forgetFailedViews();
    }

    retry = () => {
        this.retries += 1;
        forgetFailedViews();
        if (this.retries > 1 && navigator.onLine) window.location.reload();
        else this.setState({ error: null });
    };

    render() {
        if (!this.state.error) return this.props.children;
        return this.props.fallback === undefined ? <LoadError onRetry={this.retry} /> : this.props.fallback;
    }
}

const sayLayerFailed = (retry) => toast.error(t('loadError.layerTitle'), {
    key: 'layer-load',
    description: t(navigator.onLine ? 'loadError.body' : 'loadError.offlineBody'),
    actions: [{ label: t('loadError.retry'), onClick: retry }],
});

/** A dialog or floating layer in its own chunk: a failure is a toast, never the page. */
export function LazyLayer({ children }) {
    return (
        <LoadBoundary fallback={null} onError={sayLayerFailed}>
            <Suspense fallback={null}>{children}</Suspense>
        </LoadBoundary>
    );
}

/**
 * The shell itself failed. Plain markup on purpose: whatever broke may be the
 * very thing a richer screen would draw with.
 */
export function AppCrash() {
    return (
        <main className="empty-state app-crash" role="alert">
            <h1 className="empty-state__title">{t('loadError.appTitle')}</h1>
            <p className="empty-state__message">{t('loadError.appBody')}</p>
            <button type="button" className="empty-state__action btn btn-primary" onClick={() => window.location.reload()}>
                {t('loadError.reload')}
            </button>
        </main>
    );
}
