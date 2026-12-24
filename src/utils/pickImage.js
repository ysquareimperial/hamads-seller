import * as ImagePicker from 'expo-image-picker';
import { Alert } from 'react-native';

const toAsset = (a) => ({ uri: a.uri, mimeType: a.mimeType, width: a.width, height: a.height });

/**
 * One photo from the camera or the library, then the phone's crop screen locked to a square
 * so the seller chooses what stays in the frame. The camera itself can't shoot square, so the
 * crop opens straight after the shot. Returns { uri, mimeType, width, height } or null.
 * Full quality here: photos are compressed once, before upload (utils/compressImage).
 */
export async function pickSquarePhoto(fromCamera) {
    if (fromCamera) {
        const permission = await ImagePicker.requestCameraPermissionsAsync();
        if (!permission.granted) {
            Alert.alert('Camera access needed', 'Allow camera access in Settings to take photos.');
            return null;
        }
    }
    const options = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 1 };
    const result = fromCamera ? await ImagePicker.launchCameraAsync(options) : await ImagePicker.launchImageLibraryAsync(options);
    return result.canceled ? null : toAsset(result.assets[0]);
}

/** Several photos at once. Phones don't offer cropping here: each is centre-cropped to a square before upload. */
export async function pickSeveralPhotos(limit) {
    const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: limit,
        orderedSelection: true,
        quality: 1,
    });
    return result.canceled ? [] : result.assets.slice(0, limit).map(toAsset);
}

/** "Take another?" between shots. Resolves true to keep going. */
export const askAnother = (count, max, what = 'Photo added') => new Promise((resolve) => {
    Alert.alert(what, `${count} of ${max}. Add another?`, [
        { text: 'Done', style: 'cancel', onPress: () => resolve(false) },
        { text: 'Add another', onPress: () => resolve(true) },
    ], { cancelable: true, onDismiss: () => resolve(false) });
});
