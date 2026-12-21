import { AppHeader } from '@/components/domain';
import { Divider } from '@/components/gluestack/divider';
import { VStack } from '@/components/gluestack/vstack';
import { Card, KeyValue, Screen, SectionHeader, SegmentedControl, Text } from '@/components/ui';
import { useUpdatePreferences } from '@/features/notifications/hooks';
import { useLanguageStore, useT, type LanguagePref } from '@/i18n';
import { env } from '@/lib/env';

export default function Settings() {
  const { t, pref } = useT();
  const setPref = useLanguageStore((s) => s.setPref);
  const updatePrefs = useUpdatePreferences();

  const changeLanguage = (v: LanguagePref) => {
    setPref(v);
    if (v !== 'system') updatePrefs.mutate({ language: v });
  };

  return (
    <Screen
      header={<AppHeader title={t('settings.title')} />}
      contentClassName="gap-5"
      testID="settings-screen"
    >
      <VStack space="sm">
        <SectionHeader title={t('settings.language')} />
        <SegmentedControl<LanguagePref>
          value={pref}
          onChange={changeLanguage}
          segments={[
            { value: 'system', label: 'Auto' },
            { value: 'en', label: t('settings.english') },
            { value: 'fil', label: t('settings.filipino') },
          ]}
          testID="language-switch"
        />
      </VStack>

      <VStack space="sm">
        <SectionHeader title={t('settings.privacyTitle')} />
        <Card variant="flat">
          <Text variant="footnote" tone="secondary">
            {t('settings.privacyBody')}
          </Text>
        </Card>
      </VStack>

      <VStack space="sm">
        <SectionHeader title={t('settings.about')} />
        <Card className="gap-3">
          <KeyValue
            label={t('common.appName')}
            value={t('settings.version', { version: env.appVersion })}
          />
          <Divider />
          <KeyValue
            label={t('settings.backend')}
            value={env.apiUrl || t('settings.backendUnset')}
          />
        </Card>
      </VStack>
    </Screen>
  );
}
