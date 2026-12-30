import { createElement, lazy } from 'react';

const failed = new Set();

/**
 * `React.lazy` that can be tried again. React keeps a failed download for
 * good: once a chunk was lost to a dropped connection, every later render of
 * that view threw the same error, however long ago the signal came back.
 *
 * The failure is forgotten only when asked (`forgetFailedViews`, called by
 * `LoadBoundary`), never on its own: React renders once more before giving an
 * error to a boundary, so a view that reset itself would download forever.
 */
export function lazyView(load) {
    let View = null;
    const forget = () => { View = null; };
    return function LazyView(props) {
        if (!View) {
            View = lazy(() => load().catch((error) => {
                failed.add(forget);
                throw error;
            }));
        }
        return createElement(View, props);
    };
}

/** The next render of a view whose file did not arrive asks for it again. */
export function forgetFailedViews() {
    failed.forEach((forget) => forget());
    failed.clear();
}
