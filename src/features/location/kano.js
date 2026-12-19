// Kano State limits for the shop-location map. The box is a little wider than the state;
// the reverse-geocoded region ("Kano") is the final check.
export const KANO_BOUNDS = { south: 10.33, north: 12.68, west: 7.55, east: 9.45 };
export const KANO_CITY = { latitude: 12.0022, longitude: 8.592 };
export const KANO_NE = { latitude: KANO_BOUNDS.north, longitude: KANO_BOUNDS.east };
export const KANO_SW = { latitude: KANO_BOUNDS.south, longitude: KANO_BOUNDS.west };

export const inKanoBox = ({ latitude, longitude }) => latitude >= KANO_BOUNDS.south && latitude <= KANO_BOUNDS.north && longitude >= KANO_BOUNDS.west && longitude <= KANO_BOUNDS.east;

export const clampToKano = ({ latitude, longitude }) => ({
    latitude: Math.min(KANO_BOUNDS.north, Math.max(KANO_BOUNDS.south, latitude)),
    longitude: Math.min(KANO_BOUNDS.east, Math.max(KANO_BOUNDS.west, longitude)),
});

/** false only when the geocoder names a different state; unknown counts as Kano. */
export const placeIsKano = (place) => {
    const region = place?.region ?? place?.subregion ?? '';
    return !region || /kano/i.test(region);
};

/**
 * Full address for the pin. Android usually returns formattedAddress (the whole Google line);
 * otherwise every part the geocoder found is joined: place, street, area, LGA, city, state.
 */
export const placeAddress = (place) => {
    if (!place) return '';
    if (place.formattedAddress) return place.formattedAddress.replace(/^[23456789CFGHJMPQRVWX]{4,8}\+[23456789CFGHJMPQRVWX]*,?\s*/i, '').replace(/,?\s*Nigeria$/i, '').trim();
    const street = [place.streetNumber, place.street].filter(Boolean).join(' ');
    const areas = [place.district, place.subregion, place.city, place.region].filter(Boolean).map((x) => x.toLowerCase());
    // name is often just the area again ("Kano"); keep it only when it is a real place name
    const name = place.name && !areas.includes(place.name.toLowerCase()) && place.name !== place.streetNumber && !street.toLowerCase().includes(place.name.toLowerCase()) ? place.name : null;
    const parts = [name, street, place.district, place.subregion, place.city, place.region];
    const seen = new Set();
    return parts
        .filter(Boolean)
        .map((x) => String(x).trim())
        .filter((x) => {
            const key = x.toLowerCase();
            if (seen.has(key)) return false;
            seen.add(key);
            return true;
        })
        .join(', ');
};

export const placeLga = (place) => place?.subregion ?? place?.district ?? place?.city ?? '';

export const round6 = (n) => Number(n.toFixed(6));
