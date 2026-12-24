import { StyleSheet } from 'react-native';

// Share cards leave the app as pictures, so they ignore light/dark mode. Their colour comes from the picture
// (see imageColor.js); text is always white on it.
/** Card height / card width. */
export const CARD_RATIO = 1.4;

/** k = card width / 320, so the card looks the same at any size and in the saved picture. */
export const makeCardStyles = (k) => StyleSheet.create({
    card: { padding: 20 * k, overflow: 'hidden' },
    top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 12 * k },
    logo: { width: 84 * k, height: 22 * k },
    pill: { backgroundColor: 'rgba(255,255,255,0.2)', borderRadius: 999, paddingHorizontal: 10 * k, paddingVertical: 4 * k },
    pillText: { color: '#FFFFFF', fontSize: 11 * k, fontWeight: '700', letterSpacing: 0.6 },
    photo: { width: '100%', aspectRatio: 1, borderRadius: 18 * k, backgroundColor: 'rgba(255,255,255,0.14)', overflow: 'hidden', alignItems: 'center', justifyContent: 'center' },
    image: { width: '100%', height: '100%' },
    backdrop: { ...StyleSheet.absoluteFillObject, opacity: 0.9 },
    initials: { color: '#FFFFFF', fontSize: 48 * k, fontWeight: '800' },
    body: { marginTop: 14 * k, gap: 3 * k },
    title: { color: '#FFFFFF', fontSize: 21 * k, fontWeight: '800' },
    price: { color: '#FFFFFF', fontSize: 19 * k, fontWeight: '800' },
    caption: { color: 'rgba(255,255,255,0.75)', fontSize: 13 * k, fontWeight: '600' },
    detail: { color: 'rgba(255,255,255,0.7)', fontSize: 12 * k },
    link: { marginTop: 12 * k, color: 'rgba(255,255,255,0.65)', fontSize: 11 * k, fontWeight: '600' },
});
