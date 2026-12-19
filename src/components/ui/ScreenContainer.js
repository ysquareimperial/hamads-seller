import { View } from 'react-native';
import { KeyboardAvoidingView } from 'react-native-keyboard-controller';
import { SafeAreaView } from 'react-native-safe-area-context';

import { FormScroll } from './FormScroll';
import { styles } from './ScreenContainer.styles';

export function ScreenContainer({ children, scroll = true, edges }) {
    return (<SafeAreaView style={styles.safe} edges={edges}>
      {scroll ? (<FormScroll contentContainerStyle={styles.content}>
          {children}
        </FormScroll>) : (<KeyboardAvoidingView style={styles.flex} behavior="padding">
          <View style={[styles.flex, styles.content]}>{children}</View>
        </KeyboardAvoidingView>)}
    </SafeAreaView>);
}
