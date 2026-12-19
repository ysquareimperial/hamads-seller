import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { useRef, useState } from 'react';
import { ActivityIndicator, Keyboard, Modal, Platform, Pressable, Text, TextInput, View } from 'react-native';
import MapView, { PROVIDER_GOOGLE } from 'react-native-maps';
import Constants from 'expo-constants';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/Button';
import { colors } from '@/theme';

import { LeafletMap } from './LeafletMap';
import { clampToKano, inKanoBox, KANO_CITY, KANO_NE, KANO_SW, placeAddress, placeIsKano, placeLga, round6 } from './kano';
import { styles } from './MapPickerModal.styles';

const ZOOMED = { latitudeDelta: 0.01, longitudeDelta: 0.01 };
// iOS: Apple Maps. Android: Google Maps when the build has GOOGLE_MAPS_ANDROID_API_KEY
// (without it Google's map crashes); otherwise OpenStreetMap in a WebView, which needs no key.
const ANDROID_GOOGLE = Platform.OS === 'android' && !!Constants.expoConfig?.extra?.androidMapsEnabled;
const MapImpl = Platform.OS === 'android' && !ANDROID_GOOGLE ? LeafletMap : MapView;
const CITY = { latitudeDelta: 0.12, longitudeDelta: 0.12 };

/**
 * Full-screen map to pin a shop: search a place or drag the map under the centre pin, then confirm.
 * Limited to Kano State: the camera can't leave it, and a pin the geocoder places
 * in another state can't be confirmed. onConfirm({ latitude, longitude, address, lga }).
 */
export function MapPickerModal({ visible, value, onClose, onConfirm }) {
    // A Modal is its own native window: the app's safe-area values don't apply inside it,
    // so it gets its own provider (otherwise the top bar sits under the status bar).
    return (<Modal visible={visible} animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <SafeAreaProvider>
        <MapPicker value={value} onClose={onClose} onConfirm={onConfirm}/>
      </SafeAreaProvider>
    </Modal>);
}

function MapPicker({ value, onClose, onConfirm }) {
    const mapRef = useRef(null);
    const lookupId = useRef(0);
    const start = value?.latitude != null && value?.longitude != null ? { latitude: value.latitude, longitude: value.longitude } : null;
    const [center, setCenter] = useState(start ?? KANO_CITY);
    const [place, setPlace] = useState(null);
    const [looking, setLooking] = useState(false);
    const [outside, setOutside] = useState(false);
    const [message, setMessage] = useState(null);
    const [locating, setLocating] = useState(false);
    const [query, setQuery] = useState('');
    const [results, setResults] = useState(null);
    const [searching, setSearching] = useState(false);

    /** Geocodes the text inside Kano and lists up to 5 matches by their address. */
    const search = async () => {
        const text = query.trim();
        if (text.length < 3) return;
        Keyboard.dismiss();
        setSearching(true);
        setMessage(null);
        try {
            const hits = await Location.geocodeAsync(/kano/i.test(text) ? `${text}, Nigeria` : `${text}, Kano, Nigeria`);
            const inside = hits.filter(inKanoBox).slice(0, 5);
            const labelled = await Promise.all(inside.map(async (h) => {
                let p = null;
                try {
                    [p] = await Location.reverseGeocodeAsync(h);
                }
                catch {
                    // keep coordinates only
                }
                return { latitude: h.latitude, longitude: h.longitude, label: placeAddress(p) || `${round6(h.latitude)}, ${round6(h.longitude)}`, kano: placeIsKano(p) };
            }));
            setResults(labelled.filter((r) => r.kano));
        }
        catch {
            setResults([]);
        }
        finally {
            setSearching(false);
        }
    };

    const pick = (r) => {
        setResults(null);
        moveTo({ latitude: r.latitude, longitude: r.longitude });
    };

    const insets = useSafeAreaInsets();

    /** Fly there; onRegionChangeComplete then looks the spot up. */
    const moveTo = (point) => mapRef.current?.animateToRegion({ ...point, ...ZOOMED }, 500);

    const lastPoint = useRef(null);

    const lookup = async (point) => {
        lastPoint.current = point;
        const id = ++lookupId.current;
        setLooking(true);
        try {
            const [p] = await Location.reverseGeocodeAsync(point);
            if (id !== lookupId.current) return;
            setPlace(p ?? null);
            setOutside(!placeIsKano(p));
        }
        catch {
            if (id === lookupId.current) {
                setPlace(null);
                setOutside(false);
            }
        }
        finally {
            if (id === lookupId.current) setLooking(false);
        }
    };

    const onMapReady = () => {
        if (ANDROID_GOOGLE) mapRef.current?.setMapBoundaries(KANO_NE, KANO_SW);
        void lookup(center);
    };

    const onRegionChangeComplete = (region) => {
        const point = { latitude: region.latitude, longitude: region.longitude };
        if (!inKanoBox(point)) {
            const back = clampToKano(point);
            mapRef.current?.animateToRegion({ ...back, latitudeDelta: region.latitudeDelta, longitudeDelta: region.longitudeDelta }, 300);
            setMessage('Shops must be in Kano State.');
            return;
        }
        // The map also reports a "move" when its size changes (e.g. the address grows a line);
        // ignore those, or the lookup -> resize -> lookup loop makes the map flicker.
        const last = lastPoint.current;
        if (last && Math.abs(last.latitude - point.latitude) < 0.00002 && Math.abs(last.longitude - point.longitude) < 0.00002) return;
        setMessage(null);
        setCenter(point);
        void lookup(point);
    };

    const goToMe = async () => {
        setLocating(true);
        setMessage(null);
        try {
            const permission = await Location.requestForegroundPermissionsAsync();
            if (!permission.granted) {
                setMessage('Location permission was denied. Move the map to your shop instead.');
                return;
            }
            const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
            const me = { latitude: coords.latitude, longitude: coords.longitude };
            if (!inKanoBox(me)) {
                setMessage('You’re outside Kano State. Move the map to your shop.');
                return;
            }
            moveTo(me);
        }
        catch {
            setMessage('Couldn’t get your location. Check that location is turned on.');
        }
        finally {
            setLocating(false);
        }
    };

    const confirm = () => {
        onConfirm({ latitude: round6(center.latitude), longitude: round6(center.longitude), address: placeAddress(place), lga: placeLga(place) });
    };

    const address = placeAddress(place);

    return (<View style={styles.root}>
        <MapImpl ref={mapRef} style={styles.map} provider={ANDROID_GOOGLE ? PROVIDER_GOOGLE : undefined} initialRegion={{ ...(start ?? KANO_CITY), ...(start ? ZOOMED : CITY) }} minZoomLevel={8} onMapReady={onMapReady} onRegionChangeComplete={onRegionChangeComplete} showsUserLocation showsMyLocationButton={false} toolbarEnabled={false} rotateEnabled={false} pitchEnabled={false}/>

        <View pointerEvents="none" style={styles.pinWrap}>
          <Ionicons name="location" size={44} color={outside ? colors.danger : colors.primary} style={styles.pin}/>
        </View>

        {/* Modal content isn't inset on iOS: pad by the notch/status bar ourselves. */}
        <View style={[styles.top, { paddingTop: insets.top + 8 }]} pointerEvents="box-none">
          <Pressable accessibilityRole="button" accessibilityLabel="Close map" onPress={onClose} style={styles.roundButton}>
            <Ionicons name="close" size={22} color={colors.text}/>
          </Pressable>
          <View style={styles.searchCol}>
            <View style={styles.searchBox}>
              <Ionicons name="search" size={18} color={colors.textMuted}/>
              <TextInput style={styles.searchInput} placeholder="Search street, area or landmark" placeholderTextColor={colors.textMuted} value={query} onChangeText={(t) => {
                setQuery(t);
                if (!t) setResults(null);
            }} onSubmitEditing={search} returnKeyType="search" autoCorrect={false} accessibilityLabel="Search for a place in Kano"/>
              {searching ? <ActivityIndicator size="small" color={colors.primary}/> : query ? (<Pressable accessibilityRole="button" accessibilityLabel="Search" hitSlop={8} onPress={search}>
                  <Ionicons name="arrow-forward-circle" size={24} color={colors.primary}/>
                </Pressable>) : null}
            </View>
            {results ? (<View style={styles.results}>
                {results.length ? results.map((r) => (<Pressable key={`${r.latitude},${r.longitude}`} accessibilityRole="button" onPress={() => pick(r)} style={styles.result}>
                    <Ionicons name="location-outline" size={18} color={colors.primary}/>
                    <Text style={styles.resultText} numberOfLines={2}>{r.label}</Text>
                  </Pressable>)) : (<Text style={styles.noResults}>No place found in Kano. Try a street, area or landmark, or move the map.</Text>)}
              </View>) : (<Text style={styles.subtitle}>Search, or move the map so the pin sits on your shop.</Text>)}
          </View>
        </View>

        <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, 16) }]}>
          <Pressable accessibilityRole="button" onPress={goToMe} disabled={locating} style={styles.meButton}>
            {locating ? <ActivityIndicator size="small" color={colors.primary}/> : <Ionicons name="locate" size={18} color={colors.primary}/>}
            <Text style={styles.meText}>Use my current location</Text>
          </Pressable>
          <View style={styles.addressRow}>
            <Ionicons name="storefront-outline" size={20} color={colors.textMuted}/>
            <View style={styles.addressText}>
              <Text style={styles.address} numberOfLines={2}>{address || (looking ? 'Finding address…' : 'Address not found. You can type it on the form.')}</Text>
              <Text style={styles.coords}>{looking ? 'Finding address…' : `${round6(center.latitude)}, ${round6(center.longitude)}`}</Text>
            </View>
          </View>
          {outside || message ? <Text style={styles.error}>{outside ? 'This spot is outside Kano State. Move the pin into Kano.' : message}</Text> : null}
          <Button title="Confirm location" onPress={confirm} disabled={outside || looking}/>
        </View>
      </View>);
}
