import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Alert, Pressable, Text, View } from 'react-native';

import { colors } from '@/theme';
import { pickSquarePhoto } from '@/utils/pickImage';

import { styles } from './SinglePhotoPicker.styles';

/** value: { uri, mimeType?, kind: 'existing' | 'new' } | null */
/** Square photo: the crop screen opens after picking or shooting. */
export function SinglePhotoPicker({ value, onChange, label = 'PHOTO', hint, disabled = false }) {
    const pick = async (fromCamera) => {
        const asset = await pickSquarePhoto(fromCamera);
        if (asset) onChange({ ...asset, kind: 'new' });
    };

    const open = () => {
        const actions = [
            { text: 'Take photo', onPress: () => void pick(true) },
            { text: 'Choose from library', onPress: () => void pick(false) },
        ];
        // Android shows at most 3 buttons: with a photo, Remove replaces Cancel (tap outside to cancel).
        if (value) actions.push({ text: 'Remove photo', style: 'destructive', onPress: () => onChange(null) });
        else actions.push({ text: 'Cancel', style: 'cancel' });
        Alert.alert('Photo', undefined, actions, { cancelable: true });
    };

    return (<View style={styles.wrapper}>
      <Text style={styles.label}>{label}</Text>
      <Pressable accessibilityRole="button" accessibilityLabel={value ? 'Change photo' : 'Add photo'} disabled={disabled} onPress={open} style={[styles.box, !value && styles.empty]}>
        {value ? (<Image source={{ uri: value.uri }} style={styles.image} contentFit="cover"/>) : (<>
            <Ionicons name="camera-outline" size={28} color={colors.primary}/>
            <Text style={styles.addText}>Add a photo</Text>
          </>)}
      </Pressable>
      {hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>);
}
