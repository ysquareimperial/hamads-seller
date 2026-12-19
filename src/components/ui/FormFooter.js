import { View } from 'react-native';
import { KeyboardStickyView } from 'react-native-keyboard-controller';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

/** Bottom action bar for form screens. Rides on top of the keyboard so Save stays reachable. */
export function FormFooter({ style, children }) {
    const insets = useSafeAreaInsets();
    return (<KeyboardStickyView offset={{ closed: 0, opened: insets.bottom }}>
      <View style={style}>{children}</View>
    </KeyboardStickyView>);
}

/** Pass to FormScroll as bottomOffset on screens with a FormFooter, so the focused field clears the bar too. */
export const FOOTER_OFFSET = 112;
