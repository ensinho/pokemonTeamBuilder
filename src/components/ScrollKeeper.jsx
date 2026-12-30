import { useTrailKeeper } from '../hooks/useNavTrail';

/** Renders nothing: a component so its effects run before the routes' (useTrailKeeper). */
export function ScrollKeeper() {
    useTrailKeeper();
    return null;
}
