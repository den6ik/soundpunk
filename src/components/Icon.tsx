import { Ionicons as VectorIcons } from '@expo/vector-icons';
import React, { useEffect, useState, type ComponentProps } from 'react';
import { View } from 'react-native';

type IconProps = ComponentProps<typeof VectorIcons>;

/**
 * SSR-safe icon wrapper.
 *
 * On the server the glyph face can never be "loaded", while the browser may
 * already see it during hydration, so a bare Ionicons renders different trees
 * on each side and React aborts hydration. Render an identically sized box
 * until mount: both trees match, then the glyph pops in.
 */
function IconBase({ size = 24, style, ...rest }: IconProps) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) {
    return (
      <View
        pointerEvents="none"
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[{ width: size, height: size }, style]}
      />
    );
  }

  return <VectorIcons size={size} style={style} {...rest} />;
}

export const Ionicons = Object.assign(IconBase, { glyphMap: VectorIcons.glyphMap });
