import { useRouter } from 'expo-router'
import { ListRow } from '../components/list/ListGroup'
import {
  setMobileAppearancePreference,
  setMobileDarkTheme,
  setSessionMonospace,
  setSessionPill,
  useMobileAppearancePreference,
  useMobileDarkTheme,
  useSessionMonospace,
  useSessionPill,
  type MobileAppearancePreference
} from '../theme/mobile-appearance'
import type { MobileDarkTheme } from '../theme/mobile-theme'
import type { UsagePercentageDisplay } from '../../../src/shared/agent-usage/display/usage-percentage-display'
import {
  setUsagePercentageDisplay,
  useUsagePercentageDisplay
} from '../accounts/usage/usage-percentage-display-preference'
import type { Translate } from '../i18n/mobile-i18n'
import { useMobileTranslation } from '../i18n/use-mobile-translation'
import { DARK_THEMES, DARK_THEME_IDS } from '../theme/dark-themes'
import { SettingsScreen, SettingsSection } from './settings-screen-frame'
import { UiLanguageSettingsSection } from './ui-language-settings-section'
import { OrbThemeSettingsSection } from './orb-theme-settings-section'

export function appearanceOptions(
  t: Translate
): { value: MobileAppearancePreference; label: string }[] {
  return [
    { value: 'system', label: t('settings.appearance.theme.system', 'System') },
    { value: 'light', label: t('settings.appearance.theme.light', 'Light') },
    { value: 'dark', label: t('settings.appearance.theme.dark', 'Dark') }
  ]
}

function darkThemeOptions(t: Translate): { value: MobileDarkTheme; label: string }[] {
  return [
    { value: 'orca', label: t('settings.appearance.darkTheme.orca', 'Orca') },
    // Theme names are names, the same in every language.
    ...DARK_THEME_IDS.map((id) => ({ value: id, label: DARK_THEMES[id].label }))
  ]
}

function usageDisplayOptions(t: Translate): { value: UsagePercentageDisplay; label: string }[] {
  return [
    { value: 'used', label: t('settings.appearance.usage.used', 'Used') },
    { value: 'remaining', label: t('settings.appearance.usage.remaining', 'Remaining') }
  ]
}

export default function AppearanceSettingsScreen() {
  const t = useMobileTranslation()
  const router = useRouter()
  const preference = useMobileAppearancePreference()
  const darkTheme = useMobileDarkTheme()
  const monospace = useSessionMonospace()
  const pill = useSessionPill()
  const usageDisplay = useUsagePercentageDisplay()

  return (
    <SettingsScreen
      title={t('settings.appearance.title', 'Appearance')}
      onBack={() => router.back()}
    >
      <SettingsSection
        first
        radioGroup
        title={t('settings.appearance.theme.heading', 'Theme')}
        footer={t(
          'settings.appearance.theme.description',
          'System follows this device’s light or dark setting.'
        )}
      >
        {appearanceOptions(t).map(({ value, label }) => (
          <ListRow
            key={value}
            title={label}
            selected={preference === value}
            onPress={() => {
              void setMobileAppearancePreference(value).catch(() => {})
            }}
          />
        ))}
      </SettingsSection>

      <SettingsSection
        radioGroup
        title={t('settings.appearance.darkTheme.heading', 'Dark theme')}
        footer={t(
          'settings.appearance.darkTheme.description',
          'Colors in dark mode, sessions included. Switching back to Orca shows in a session once it reopens.'
        )}
      >
        {darkThemeOptions(t).map(({ value, label }) => (
          <ListRow
            key={value}
            title={label}
            selected={darkTheme === value}
            onPress={() => {
              void setMobileDarkTheme(value).catch(() => {})
            }}
          />
        ))}
      </SettingsSection>

      <SettingsSection
        radioGroup
        title={t('settings.appearance.usage.heading', 'Usage percentages')}
        footer={t(
          'settings.appearance.usage.description',
          'Usage bars on Home and Accounts show how much of each limit is used or left. Saved on this phone.'
        )}
      >
        {usageDisplayOptions(t).map(({ value, label }) => (
          <ListRow
            key={value}
            title={label}
            selected={usageDisplay === value}
            onPress={() => setUsagePercentageDisplay(value)}
          />
        ))}
      </SettingsSection>

      <SettingsSection
        radioGroup
        title={t('settings.appearance.sessionFont.heading', 'Session text')}
        footer={t(
          'settings.appearance.sessionFont.description',
          'Monospaced is how Moshi’s chat reads.'
        )}
      >
        <ListRow
          title={t('settings.appearance.sessionFont.standard', 'Standard')}
          selected={!monospace}
          onPress={() => {
            void setSessionMonospace(false).catch(() => {})
          }}
        />
        <ListRow
          title={t('settings.appearance.sessionFont.monospace', 'Monospaced')}
          selected={monospace}
          onPress={() => {
            void setSessionMonospace(true).catch(() => {})
          }}
        />
      </SettingsSection>

      <SettingsSection
        radioGroup
        title={t('settings.appearance.sessionHeader.heading', 'Session header')}
        footer={t(
          'settings.appearance.sessionHeader.description',
          'Floating sits over the chat as one see-through pill, like Moshi’s; the terminal keeps Orca’s own.'
        )}
      >
        <ListRow
          title={t('settings.appearance.sessionHeader.floating', 'Floating')}
          selected={pill}
          onPress={() => {
            void setSessionPill(true).catch(() => {})
          }}
        />
        <ListRow
          title={t('settings.appearance.sessionHeader.standard', 'Standard')}
          selected={!pill}
          onPress={() => {
            void setSessionPill(false).catch(() => {})
          }}
        />
      </SettingsSection>

      <OrbThemeSettingsSection />

      <UiLanguageSettingsSection />
    </SettingsScreen>
  )
}
