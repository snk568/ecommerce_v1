'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { BilingualField } from '@/components/admin/BilingualField';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Switch } from '@/components/ui/Switch';
import { useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';
import { fromPaise } from '@/lib/money';

import type { ShopSettings } from '@/types/catalog';

type Props = {
  settings: ShopSettings;
  adminEmails: string[];
};

export function SettingsForm({ settings, adminEmails }: Props) {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const tc = useTranslations('common');
  const router = useRouter();

  const [state, setState] = useState(() => ({
    shopNameEn: settings.shopName.en,
    shopNameTa: settings.shopName.ta,
    taglineEn: settings.tagline?.en ?? '',
    taglineTa: settings.tagline?.ta ?? '',
    whatsappNumber: settings.whatsappNumber,
    phone: settings.phone ?? '',
    adminEmails: adminEmails.join(', '),
    addressEn: settings.address?.en ?? '',
    addressTa: settings.address?.ta ?? '',
    cityEn: settings.city?.en ?? '',
    cityTa: settings.city?.ta ?? '',
    minOrderValue: settings.minOrderValue ? String(fromPaise(settings.minOrderValue)) : '0',
    announcementEn: settings.announcement?.en ?? '',
    announcementTa: settings.announcement?.ta ?? '',
    announcementActive: settings.announcementActive,
    hoursEn: settings.businessHours?.en ?? '',
    hoursTa: settings.businessHours?.ta ?? '',
    instagramUrl: settings.instagramUrl ?? '',
    facebookUrl: settings.facebookUrl ?? '',
    mapUrl: settings.mapUrl ?? '',
  }));

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function update<K extends keyof typeof state>(key: K, value: (typeof state)[K]) {
    setState((current) => ({ ...current, [key]: value }));
  }

  /** Only sends a bilingual pair when both halves are filled. */
  function pair(en: string, ta: string) {
    return en.trim() && ta.trim() ? { en: en.trim(), ta: ta.trim() } : undefined;
  }

  async function save() {
    setError(null);
    setSaving(true);

    const result = await apiRequest('/api/admin/settings', {
      method: 'PUT',
      body: {
        shopName: { en: state.shopNameEn.trim(), ta: state.shopNameTa.trim() },
        tagline: pair(state.taglineEn, state.taglineTa),
        whatsappNumber: state.whatsappNumber,
        phone: state.phone.trim() || undefined,
        adminEmails: state.adminEmails
          .split(',')
          .map((email) => email.trim())
          .filter(Boolean),
        address: pair(state.addressEn, state.addressTa),
        city: pair(state.cityEn, state.cityTa),
        minOrderValue: Number(state.minOrderValue) || 0,
        announcement: pair(state.announcementEn, state.announcementTa),
        announcementActive: state.announcementActive,
        businessHours: pair(state.hoursEn, state.hoursTa),
        instagramUrl: state.instagramUrl.trim(),
        facebookUrl: state.facebookUrl.trim(),
        mapUrl: state.mapUrl.trim(),
      },
    });

    setSaving(false);

    if (!result.ok) {
      setError(result.error === 'invalidWhatsapp' ? te('invalidWhatsapp') : t('saveFailed'));
      return;
    }

    toast.success(t('saved'));
    router.refresh();
  }

  return (
    <form
      className="flex max-w-3xl flex-col gap-6"
      onSubmit={(event) => {
        event.preventDefault();
        void save();
      }}
    >
      {error ? (
        <p
          className="rounded-md border border-maroon-border bg-maroon-subtle px-3 py-2 text-sm font-medium text-maroon"
          role="alert"
        >
          {error}
        </p>
      ) : null}

      <BilingualField
        english={state.shopNameEn}
        label={t('shopName')}
        onEnglishChange={(value) => update('shopNameEn', value)}
        onTamilChange={(value) => update('shopNameTa', value)}
        required
        tamil={state.shopNameTa}
      />

      <BilingualField
        english={state.taglineEn}
        label={t('tagline')}
        onEnglishChange={(value) => update('taglineEn', value)}
        onTamilChange={(value) => update('taglineTa', value)}
        tamil={state.taglineTa}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field hint={t('whatsappHint')} label={t('whatsappNumber')} required>
          {(props) => (
            <Input
              inputMode="numeric"
              onChange={(event) => update('whatsappNumber', event.target.value)}
              placeholder="919876543210"
              value={state.whatsappNumber}
              {...props}
            />
          )}
        </Field>

        <Field label={t('phone')}>
          {(props) => (
            <Input
              inputMode="tel"
              onChange={(event) => update('phone', event.target.value)}
              type="tel"
              value={state.phone}
              {...props}
            />
          )}
        </Field>
      </div>

      <Field hint={t('adminEmailsHint')} label={t('adminEmails')}>
        {(props) => (
          <Input
            onChange={(event) => update('adminEmails', event.target.value)}
            placeholder="owner@example.com, shop@example.com"
            value={state.adminEmails}
            {...props}
          />
        )}
      </Field>

      <BilingualField
        english={state.addressEn}
        label={t('address')}
        multiline
        onEnglishChange={(value) => update('addressEn', value)}
        onTamilChange={(value) => update('addressTa', value)}
        tamil={state.addressTa}
      />

      <BilingualField
        english={state.hoursEn}
        label={t('businessHours')}
        onEnglishChange={(value) => update('hoursEn', value)}
        onTamilChange={(value) => update('hoursTa', value)}
        tamil={state.hoursTa}
      />

      <Field hint={t('minOrderHint')} label={t('minOrderValue')}>
        {(props) => (
          <Input
            className="max-w-40"
            inputMode="decimal"
            min="0"
            onChange={(event) => update('minOrderValue', event.target.value)}
            type="number"
            value={state.minOrderValue}
            {...props}
          />
        )}
      </Field>

      <fieldset className="flex flex-col gap-4 rounded-lg border border-border-strong bg-surface-subtle p-4">
        <legend className="px-1 text-sm font-bold">{t('announcement')}</legend>

        <BilingualField
          english={state.announcementEn}
          hint={t('announcementHint')}
          label={t('announcement')}
          onEnglishChange={(value) => update('announcementEn', value)}
          onTamilChange={(value) => update('announcementTa', value)}
          tamil={state.announcementTa}
        />

        <Switch
          checked={state.announcementActive}
          label={t('announcementActive')}
          onCheckedChange={(checked) => update('announcementActive', checked)}
        />
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-3">
        {(
          [
            ['instagramUrl', t('instagramUrl')],
            ['facebookUrl', t('facebookUrl')],
            ['mapUrl', t('mapUrl')],
          ] as const
        ).map(([key, label]) => (
          <Field key={key} label={label}>
            {(props) => (
              <Input
                onChange={(event) => update(key, event.target.value)}
                type="url"
                value={state[key]}
                {...props}
              />
            )}
          </Field>
        ))}
      </div>

      <div className="sticky bottom-0 border-t border-border bg-paper py-4">
        <Button disabled={saving} size="lg" type="submit">
          {saving ? tc('saving') : tc('save')}
        </Button>
      </div>
    </form>
  );
}
