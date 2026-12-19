import { useEffect, useState } from 'react';

import { productService } from '../services/productService';
import { DEFAULT_PRESETS, parsePresets } from '../utils/optionPresets';

let cached = null;
let pending = null;

/** Size/Color preset lists from the server (fetched once per app run); built-in lists fill any gap. */
export function useOptionPresets() {
    const [presets, setPresets] = useState(cached ?? DEFAULT_PRESETS);
    useEffect(() => {
        if (cached) return undefined;
        let active = true;
        pending ??= productService.optionPresets().then((d) => ({ ...DEFAULT_PRESETS, ...parsePresets(d) })).catch(() => DEFAULT_PRESETS);
        pending.then((p) => {
            cached = p;
            if (active) setPresets(p);
        });
        return () => {
            active = false;
        };
    }, []);
    return presets;
}
