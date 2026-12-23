import { Image } from "expo-image";
import { StyleSheet, Text, View } from "react-native";
import { BRAND_WORDMARK, radius, size, type } from "../../../shared/config/theme";
import { useTheme } from "../../../shared/lib/theme/use-theme";

const brandIcon = require("../../../../assets/brand-mark.png");

/**
 * The wordmark: the mascot app icon, then "Mitti Play" in its two colours, which
 * change with the theme as they do on the web.
 *
 * The badge's `rotate(-2deg)` is copied from the web. It keeps the icon feeling
 * playful in the header rather than like a pasted launcher asset.
 */
export function BrandMark() {
  const { name } = useTheme();
  const colors = BRAND_WORDMARK[name];

  return (
    <View style={styles.brand}>
      <Image
        source={brandIcon}
        style={styles.badge}
        contentFit="cover"
        accessible={false}
      />

      <View style={styles.wordmark} accessibilityLabel="Mitti Play">
        <Text style={[styles.letter, { color: colors.mitti }]}>Mitti</Text>
        <Text style={[styles.letter, { color: colors.play }]}>Play</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  badge: {
    width: size.brandMarkWidth,
    height: size.brandMarkWidth,
    borderRadius: radius.brandMark,
    transform: [{ translateY: -4 }, { rotate: "-2deg" }],
    shadowColor: "rgba(255, 49, 87, 0.24)",
    shadowOffset: { width: 0, height: 7 },
    shadowOpacity: 1,
    shadowRadius: 13,
    elevation: 4,
  },
  wordmark: { flexDirection: "row", alignItems: "baseline", gap: 6 },
  letter: type.brand,
});
