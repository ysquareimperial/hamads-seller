import { LinearGradient } from 'expo-linear-gradient';
import { forwardRef, useEffect, useMemo } from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';

import { makeCardStyles } from './ShareCard.styles';

const LOGO = require('../../../assets/images/logo-white.png');

/** "Mama Amina's Kitchen" -> "MA" */
const initialsFor = (name) => String(name ?? '').split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase() || '?';

/**
 * The picture that gets shared: photo, name, price, who it's from, and the short link, on a colour taken from the photo.
 * `tint` is [top, bottom] (the same colour twice for a flat card). The ref is the outer View, which is what gets turned
 * into the image. 4:5, any width. onReady fires once the photo has loaded (or failed, or there is none).
 */
export const ShareCard = forwardRef(function ShareCard({ card, width, tint, onReady }, ref) {
    const k = width / 320;
    const styles = useMemo(() => makeCardStyles(k), [k]);

    useEffect(() => {
        if (!card.image)
            onReady?.(card.key);
    }, [card.key, card.image, onReady]);

    return (<View ref={ref} collapsable={false} style={[styles.card, { width }]}>
      <LinearGradient colors={tint} style={StyleSheet.absoluteFill}/>
      <View style={styles.top}>
        <Image source={LOGO} style={styles.logo} resizeMode="contain"/>
        <View style={styles.pill}>
          <Text style={styles.pillText}>{card.label.toUpperCase()}</Text>
        </View>
      </View>

      <View style={styles.photo}>
        {card.image ? (<Image source={{ uri: card.image }} style={styles.image} resizeMode="cover" onLoad={() => onReady?.(card.key)} onError={() => onReady?.(card.key)}/>) : (<Text style={styles.initials}>{initialsFor(card.title)}</Text>)}
      </View>

      <View style={styles.body}>
        <Text style={styles.title} numberOfLines={2}>{card.title}</Text>
        {card.price ? <Text style={styles.price}>{card.price}</Text> : null}
        {card.caption ? <Text style={styles.caption} numberOfLines={1}>{card.caption}</Text> : null}
        {card.detail ? <Text style={styles.detail} numberOfLines={2}>{card.detail}</Text> : null}
      </View>
      <Text style={styles.link} numberOfLines={1}>{card.url.replace(/^https?:\/\//, '')}</Text>
    </View>);
});
