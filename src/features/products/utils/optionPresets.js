// GET /catalog/option-presets has no schema in the spec, so this accepts the likely shapes:
//   { size: [...], color: [...] }  |  { sizes, colors }  |  [{ name: 'Size', values: [...] }]
// Values may be strings or { name|label|value, hex|hex_code|code }. A kind may also be grouped,
// e.g. { clothing: [...], shoes: [...] }, which becomes labelled sections.

const KINDS = [
    { kind: 'size', name: 'Size', test: /^sizes?$/i },
    { kind: 'color', name: 'Color', test: /^colou?rs?$/i },
];

const kindOf = (name) => KINDS.find((k) => k.test.test(String(name ?? '').trim()));

const toValue = (v) => {
    if (v === null || v === undefined) return null;
    if (typeof v !== 'object') return { label: String(v), hex: null };
    const label = v.name ?? v.label ?? v.value ?? v.title;
    if (!label) return null;
    const hex = v.hex ?? v.hex_code ?? v.color ?? v.code ?? null;
    return { label: String(label), hex: typeof hex === 'string' && /^#?[0-9a-f]{3,8}$/i.test(hex) ? (hex.startsWith('#') ? hex : `#${hex}`) : null };
};

/** -> [{ title|null, values: [{ label, hex }] }] */
const toSections = (raw) => {
    if (Array.isArray(raw)) return [{ title: null, values: raw.map(toValue).filter(Boolean) }];
    if (raw && typeof raw === 'object') {
        // GET /catalog/option-presets: size = { option_name, groups: [{ name, values }] }, color = { option_name, values: [{ name, hex }] }
        if (Array.isArray(raw.groups)) return raw.groups.map((g) => ({ title: g.name ?? null, values: (g.values ?? []).map(toValue).filter(Boolean) }));
        if (Array.isArray(raw.values)) return toSections(raw.values);
        return Object.entries(raw)
            .filter(([, list]) => Array.isArray(list))
            .map(([title, list]) => ({ title: title.replace(/_/g, ' '), values: list.map(toValue).filter(Boolean) }));
    }
    return [];
};

// Same lists as GET /catalog/option-presets; used until it loads or if it fails.
const value = (label, hex = null) => ({ label, hex });
export const DEFAULT_PRESETS = {
    size: {
        name: 'Size',
        sections: [
            { title: 'Clothing', values: ['XS', 'S', 'M', 'L', 'XL', 'XXL', 'XXXL', 'XXXXL', 'Free size'].map((l) => value(l)) },
            { title: 'Shoes (EU)', values: Array.from({ length: 20 }, (_, i) => value(String(30 + i))) },
            { title: 'Kids', values: ['0-3 months', '3-6 months', '6-12 months', '1-2 years', '2-3 years', '3-4 years', '4-5 years', '5-6 years', '6-7 years', '7-8 years', '9-10 years', '11-12 years', '13-14 years'].map((l) => value(l)) },
        ],
    },
    color: {
        name: 'Color',
        sections: [{
            title: null,
            values: [
                value('Black', '#000000'), value('White', '#FFFFFF'), value('Grey', '#808080'), value('Red', '#E53935'),
                value('Blue', '#1E88E5'), value('Navy', '#1A237E'), value('Green', '#43A047'), value('Yellow', '#FDD835'),
                value('Orange', '#FB8C00'), value('Pink', '#EC407A'), value('Purple', '#8E24AA'), value('Brown', '#6D4C41'),
                value('Beige', '#D7C4A3'), value('Gold', '#D4AF37'), value('Silver', '#C0C0C0'),
            ],
        }],
    },
};

/** -> { size?: { name, sections }, color?: { name, sections } } */
export function parsePresets(data) {
    const out = {};
    const add = (name, raw) => {
        const k = kindOf(name);
        if (!k || out[k.kind]) return;
        const sections = toSections(raw).filter((s) => s.values.length);
        if (sections.length) out[k.kind] = { name: raw?.option_name ?? k.name, sections };
    };
    const root = data?.presets ?? data?.options ?? data?.data ?? data?.items ?? data;
    if (Array.isArray(root)) root.forEach((p) => add(p?.name ?? p?.key ?? p?.option, p?.values ?? p?.options ?? p?.items));
    else if (root && typeof root === 'object') Object.entries(root).forEach(([name, raw]) => add(name, raw));
    return out;
}

/** The preset that matches an option name ("Size", "Colour"…), or null. */
export const presetFor = (presets, optionName) => {
    const k = kindOf(optionName);
    return k ? presets?.[k.kind] ?? null : null;
};
