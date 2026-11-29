import { useColorScheme } from 'react-native';

import { DarkPalette, LightPalette, ThemePalette } from '@/constants/theme';
import { useSettingsStore } from '@/store/useSettingsStore';

export function useAppTheme(): ThemePalette {
  const systemScheme = useColorScheme();
  const themeMode = useSettingsStore((state) => state.settings.themeMode);

  if (themeMode === 'dark') {
    return DarkPalette;
  }
  if (themeMode === 'light') {
    return LightPalette;
  }
  return systemScheme === 'dark' ? DarkPalette : LightPalette;
}
