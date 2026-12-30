import { useSyncExternalStore } from 'react';

const subscribe = (notify) => {
    window.addEventListener('online', notify);
    window.addEventListener('offline', notify);
    return () => {
        window.removeEventListener('online', notify);
        window.removeEventListener('offline', notify);
    };
};

/** Whether the device has a connection, live. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine, () => true);
