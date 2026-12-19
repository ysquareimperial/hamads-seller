import { Modal, Text, View } from 'react-native';

import { Button } from '@/components/ui/Button';

import { styles } from './MapPickerModal.styles';

/** react-native-maps has no web build; the map picker is phone-only. */
export function MapPickerModal({ visible, onClose }) {
    return (<Modal visible={visible} transparent onRequestClose={onClose}>
      <View style={styles.sheet}>
        <Text style={styles.address}>Pinning your shop on the map works in the Hamads Seller phone app.</Text>
        <Button title="Close" onPress={onClose}/>
      </View>
    </Modal>);
}
