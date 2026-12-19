import { Ionicons } from '@expo/vector-icons';
import { useEffect, useState } from 'react';
import { Animated, Easing } from 'react-native';

/** An icon that keeps growing and shrinking to draw the eye (e.g. a customer note). */
export function PulseIcon({ name, size = 18, color, scale = 1.35, duration = 600 }) {
    const [value] = useState(() => new Animated.Value(1));
    useEffect(() => {
        const ease = Easing.inOut(Easing.quad);
        const loop = Animated.loop(Animated.sequence([
            Animated.timing(value, { toValue: scale, duration, easing: ease, useNativeDriver: true }),
            Animated.timing(value, { toValue: 1, duration, easing: ease, useNativeDriver: true }),
        ]));
        loop.start();
        return () => loop.stop();
    }, [value, scale, duration]);
    return (<Animated.View style={{ transform: [{ scale: value }] }}>
      <Ionicons name={name} size={size} color={color}/>
    </Animated.View>);
}
