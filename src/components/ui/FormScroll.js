import { KeyboardAwareScrollView } from 'react-native-keyboard-controller';

/**
 * Scroll view for any screen with inputs: when a field is focused it scrolls so the
 * field sits above the keyboard, and the content can still be scrolled while it is open.
 */
export function FormScroll({ children, bottomOffset = 32, ...props }) {
    return (<KeyboardAwareScrollView bottomOffset={bottomOffset} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} {...props}>
      {children}
    </KeyboardAwareScrollView>);
}
