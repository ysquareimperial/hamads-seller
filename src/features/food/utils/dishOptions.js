// Dish option groups (protein, size, extras) <-> editable form rows.

let seq = 0;
const key = () => `k${++seq}`;

export const MAX_GROUPS = 8;
export const MAX_CHOICES = 30;

/** Quick starts for common questions. */
export const GROUP_TEMPLATES = [
    { label: 'Protein', name: 'Protein', required: true, max: '1', choices: ['Beef', 'Chicken'] },
    { label: 'Size', name: 'Size', required: true, max: '1', choices: ['Regular', 'Large'] },
    { label: 'Extras', name: 'Extras', required: false, max: '3', choices: ['Extra cheese'] },
    { label: 'Drink', name: 'Drink', required: false, max: '1', choices: ['Coke', 'Water'] },
];

const priceText = (v) => {
    const n = Number(v);
    return Number.isFinite(n) && n > 0 ? String(n) : '';
};

export const blankChoice = (name = '') => ({ key: key(), id: null, name, price: '', available: true });

export const groupFromTemplate = (t) => ({
    key: key(),
    id: null,
    name: t?.name ?? '',
    required: t?.required ?? true,
    max: t?.max ?? '1',
    choices: (t?.choices?.length ? t.choices : ['']).map(blankChoice),
});

// Server rows are keyed by their id so the form can be derived during render without remounting inputs.
export const toForm = (groups = []) => groups.map((g) => ({
    key: g.id,
    id: g.id,
    name: g.name ?? '',
    required: g.required ?? (g.min_select ?? 0) > 0,
    max: String(g.max_select ?? 1),
    choices: (g.choices ?? []).map((c) => ({ key: c.id, id: c.id, name: c.name ?? '', price: priceText(c.price_delta), available: c.is_available !== false })),
}));

/** Returns { errors: { [groupKey]: message }, payload } — payload is null when something is wrong. */
export function toPayload(form) {
    const errors = {};
    const payload = form.map((g) => {
        const choices = g.choices.filter((c) => c.name.trim());
        const max = Number(g.max);
        if (!g.name.trim()) errors[g.key] = 'Give this question a name, e.g. Protein.';
        else if (!choices.length) errors[g.key] = 'Add at least one choice.';
        else if (!Number.isInteger(max) || max < 1 || max > 10) errors[g.key] = 'Max picks must be between 1 and 10.';
        else if (max > choices.length) errors[g.key] = `Max picks can’t be more than the ${choices.length} choice${choices.length === 1 ? '' : 's'}.`;
        else if (choices.some((c) => c.price && !(Number(c.price) >= 0))) errors[g.key] = 'Extra prices must be numbers (0 for no extra).';
        return {
            ...(g.id ? { id: g.id } : {}),
            name: g.name.trim(),
            min_select: g.required ? 1 : 0,
            max_select: Number.isInteger(max) ? max : 1,
            choices: choices.map((c) => ({
                ...(c.id ? { id: c.id } : {}),
                name: c.name.trim(),
                price_delta: c.price ? Number(c.price) : 0,
                is_available: c.available,
            })),
        };
    });
    return { errors, payload: Object.keys(errors).length ? null : payload };
}

/** "Protein, Extras" for menu rows. */
export const optionsSummary = (groups = []) => groups.map((g) => g.name).join(', ');
