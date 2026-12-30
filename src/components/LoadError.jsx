import React, { useEffect, useRef } from 'react';
import { EmptyState } from './EmptyState';
import { useTranslation } from '../hooks/useTranslation';
import { useOnline } from '../hooks/useOnline';

/**
 * Something did not arrive. Not the same as "there is nothing here": it says
 * whether the connection is the reason, keeps a way to try again, and tries by
 * itself when the signal returns. `title` names what is missing.
 */
export function LoadError({ onRetry, title, compact = false }) {
    const { t } = useTranslation();
    const online = useOnline();
    const wasOffline = useRef(!online);

    useEffect(() => {
        if (!online) { wasOffline.current = true; return; }
        if (!wasOffline.current) return;
        wasOffline.current = false;
        onRetry?.();
    }, [online, onRetry]);

    return (
        <div role="alert">
            <EmptyState
                mascot="error"
                compact={compact}
                title={online ? (title || t('loadError.title')) : t('loadError.offlineTitle')}
                message={t(online ? 'loadError.body' : 'loadError.offlineBody')}
                action={onRetry ? { label: t('loadError.retry'), onClick: onRetry } : undefined}
            />
        </div>
    );
}
