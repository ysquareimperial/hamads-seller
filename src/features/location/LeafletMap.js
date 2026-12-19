import { useImperativeHandle, useRef, useState } from 'react';
import { WebView } from 'react-native-webview';

import { KANO_BOUNDS } from './kano';

// Delta (degrees) <-> Leaflet zoom, so callers can keep react-native-maps' region API.
const zoomFor = (delta) => Math.max(8, Math.min(18, Math.round(Math.log2(360 / Math.max(delta, 0.0005)))));

const html = (lat, lng, zoom) => `<!DOCTYPE html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{height:100%;margin:0;background:#e5e3df}.leaflet-control-attribution{font-size:9px}</style>
</head><body><div id="map"></div><script>
var bounds = L.latLngBounds([${KANO_BOUNDS.south}, ${KANO_BOUNDS.west}], [${KANO_BOUNDS.north}, ${KANO_BOUNDS.east}]);
var map = L.map('map', { zoomControl: false, maxBounds: bounds, maxBoundsViscosity: 1, minZoom: 8 }).setView([${lat}, ${lng}], ${zoom});
L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19, attribution: '&copy; OpenStreetMap contributors' }).addTo(map);
function send(t){ var c = map.getCenter(), b = map.getBounds();
  window.ReactNativeWebView.postMessage(JSON.stringify({ type: t, latitude: c.lat, longitude: c.lng,
    latitudeDelta: b.getNorth() - b.getSouth(), longitudeDelta: b.getEast() - b.getWest() })); }
map.on('moveend', function(){ send('moved'); });
window.flyTo = function(lat, lng, zoom){ map.flyTo([lat, lng], zoom, { duration: 0.5 }); };
send('ready');
</script></body></html>`;

/**
 * Map for Android builds without a Google Maps key: Leaflet + OpenStreetMap tiles in a WebView.
 * Same surface the picker uses from react-native-maps: initialRegion, onMapReady,
 * onRegionChangeComplete(region), ref.animateToRegion(region), ref.setMapBoundaries (no-op: bounds are built in).
 */
export function LeafletMap({ ref, style, initialRegion, onMapReady, onRegionChangeComplete }) {
    const web = useRef(null);
    const ready = useRef(false);
    // Built once: later region changes go through animateToRegion, not a reload.
    const [source] = useState(() => ({ html: html(initialRegion.latitude, initialRegion.longitude, zoomFor(initialRegion.latitudeDelta)), baseUrl: 'https://hamads.shop' }));

    useImperativeHandle(ref, () => ({
        animateToRegion: (r) => web.current?.injectJavaScript(`window.flyTo(${Number(r.latitude)}, ${Number(r.longitude)}, ${zoomFor(r.latitudeDelta ?? 0.01)}); true;`),
        setMapBoundaries: () => { },
    }), []);

    const onMessage = (e) => {
        let m;
        try {
            m = JSON.parse(e.nativeEvent.data);
        }
        catch {
            return;
        }
        if (m.type === 'ready' && !ready.current) {
            ready.current = true;
            onMapReady?.();
        }
        else if (m.type === 'moved') onRegionChangeComplete?.(m);
    };

    return (<WebView ref={web} style={style} source={source} originWhitelist={['*']} onMessage={onMessage} javaScriptEnabled domStorageEnabled setSupportMultipleWindows={false} overScrollMode="never" bounces={false}/>);
}
