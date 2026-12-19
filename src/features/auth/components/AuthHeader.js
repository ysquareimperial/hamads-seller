import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { Text, View } from 'react-native';

import { colors } from '@/theme';
import { useTheme } from '@/theme/ThemeProvider';

import { styles } from './AuthHeader.styles';

const LOGO = {
    light: require('../../../../assets/images/splash-icon.png'),
    dark: require('../../../../assets/images/splash-icon-dark.png'),
};

/**
 * Screen title for auth screens. `logo` shows the Hamads Seller logo (login and the
 * sign-up start only); sign-up steps show the small icon tile instead.
 */
export function AuthHeader({ title, subtitle, icon = 'storefront', logo = false }) {
    const { scheme } = useTheme();
    return (<View style={styles.container}>
      {logo ? (<Image source={LOGO[scheme] ?? LOGO.light} style={styles.brand} contentFit="contain" accessibilityLabel="Hamads Seller"/>) : (<View style={styles.icon}>
          <Ionicons name={icon} size={28} color={colors.textOnPrimary}/>
        </View>)}
      <Text accessibilityRole="header" style={styles.title}>
        {title}
      </Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
    </View>);
}
