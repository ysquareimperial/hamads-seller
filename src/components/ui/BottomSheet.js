import { Modal, Pressable, ScrollView, Text, View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { styles } from './BottomSheet.styles';

/** Modal sheet anchored to the bottom. Rises above the keyboard and scrolls when tall. Tapping the backdrop closes it.
 * Pass scroll={false} when the content is its own list (FlatList). */
export function BottomSheet({ visible, title, onClose, children, scroll = true }) {
    const insets = useSafeAreaInsets();
    return (<Modal visible={visible} transparent animationType="slide" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <KeyboardAvoidingView style={styles.flex} behavior="padding">
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Close"/>
        <View style={styles.sheet}>
          <View style={styles.handle}/>
          {title ? <Text style={styles.title}>{title}</Text> : null}
          {scroll ? (<ScrollView style={styles.body} contentContainerStyle={[styles.bodyContent, { paddingBottom: Math.max(insets.bottom, 16) }]} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
              {children}
            </ScrollView>) : (<View style={[styles.fixedBody, { paddingBottom: Math.max(insets.bottom, 16) }]}>{children}</View>)}
        </View>
      </KeyboardAvoidingView>
    </Modal>);
}
