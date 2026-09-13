'use client';

import { AlertTriangle, Download, Save } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useMemo, useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';
import { computeCosting } from '@/lib/costing';
import { pickLocalized } from '@/lib/localized';
import { formatINR, fromPaise, toPaise } from '@/lib/money';
import { cn } from '@/lib/utils';

import type { CostingRow } from '@/lib/costing';
import type { CostingSheet } from '@/types/catalog';

/** Rupee figures are held as typed text so a half-entered number is not fought over. */
type Draft = {
  units: string;
  purchaseCost: string;
  transportCost: string;
  profitPercent: string;
};

const ROUNDING_STEPS = [0, 1, 5, 10] as const;

function number(value: string): number {
  const parsed = Number(value.trim());
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function rupeeText(paise: number): string {
  return paise === 0 ? '' : String(fromPaise(paise));
}

export function PriceGuide({ sheet }: { sheet: CostingSheet }) {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const locale = useLocale();
  const router = useRouter();

  const [shared, setShared] = useState(() => ({
    periodLabel: sheet.periodLabel,
    shopLicence: rupeeText(sheet.shopLicence),
    employeeSalary: rupeeText(sheet.employeeSalary),
    rent: rupeeText(sheet.rent),
    miscellaneous: rupeeText(sheet.miscellaneous),
    defaultProfitPercent: String(sheet.defaultProfitPercent),
    wastagePercent: sheet.wastagePercent === 0 ? '' : String(sheet.wastagePercent),
    rounding: String(sheet.rounding),
  }));

  const [drafts, setDrafts] = useState<Record<string, Draft>>(() =>
    Object.fromEntries(
      sheet.products.map((product) => [
        product.id,
        {
          units: product.units === 0 ? '' : String(product.units),
          purchaseCost: rupeeText(product.purchaseCost),
          transportCost: rupeeText(product.transportCost),
          profitPercent: product.profitPercent === null ? '' : String(product.profitPercent),
        },
      ])
    )
  );

  const [saving, setSaving] = useState(false);
  const [dirty, setDirty] = useState(false);

  function updateShared<K extends keyof typeof shared>(key: K, value: string) {
    setShared((current) => ({ ...current, [key]: value }));
    setDirty(true);
  }

  function updateDraft(id: string, key: keyof Draft, value: string) {
    setDrafts((current) => ({
      ...current,
      [id]: { ...(current[id] as Draft), [key]: value },
    }));
    setDirty(true);
  }

  /**
   * Recomputed on every keystroke rather than on save. Changing the rent moves
   * every landing cost on the page at once, and the point of the sheet is to
   * see that happen while deciding, not afterwards.
   */
  const { rows, summary } = useMemo(
    () =>
      computeCosting(
        sheet.products.map((product) => {
          const draft = drafts[product.id];
          return {
            id: product.id,
            purchaseCost: toPaise(number(draft?.purchaseCost ?? '')),
            transportCost: toPaise(number(draft?.transportCost ?? '')),
            units: Math.trunc(number(draft?.units ?? '')),
            profitPercent:
              draft && draft.profitPercent.trim() !== '' ? number(draft.profitPercent) : null,
            sellingPrice: product.sellingPrice,
          };
        }),
        {
          overheads: {
            shopLicence: toPaise(number(shared.shopLicence)),
            employeeSalary: toPaise(number(shared.employeeSalary)),
            rent: toPaise(number(shared.rent)),
            miscellaneous: toPaise(number(shared.miscellaneous)),
          },
          wastagePercent: number(shared.wastagePercent),
          defaultProfitPercent: number(shared.defaultProfitPercent),
          rounding: number(shared.rounding),
        }
      ),
    [drafts, shared, sheet.products]
  );

  const byId = useMemo(() => new Map(rows.map((row) => [row.id, row])), [rows]);

  async function save(): Promise<boolean> {
    setSaving(true);

    const result = await apiRequest('/api/admin/costing', {
      method: 'PUT',
      body: {
        periodLabel: shared.periodLabel.trim(),
        shopLicence: number(shared.shopLicence),
        employeeSalary: number(shared.employeeSalary),
        rent: number(shared.rent),
        miscellaneous: number(shared.miscellaneous),
        defaultProfitPercent: number(shared.defaultProfitPercent),
        wastagePercent: number(shared.wastagePercent),
        rounding: number(shared.rounding),
        products: sheet.products.map((product) => {
          const draft = drafts[product.id];
          return {
            productId: product.id,
            purchaseCost: number(draft?.purchaseCost ?? ''),
            transportCost: number(draft?.transportCost ?? ''),
            units: Math.trunc(number(draft?.units ?? '')),
            profitPercent:
              draft && draft.profitPercent.trim() !== '' ? number(draft.profitPercent) : null,
          };
        }),
      },
    });

    setSaving(false);

    if (!result.ok) {
      toast.error(te(result.error));
      return false;
    }

    setDirty(false);
    toast.success(t('saved'));
    router.refresh();
    return true;
  }

  /**
   * Exports what is stored, so anything unsaved is written down first.
   *
   * A clicked link rather than a router push: the response is a file with a
   * `Content-Disposition`, and asking the client router to navigate to it would
   * try to render a spreadsheet as a page.
   */
  async function exportSheet() {
    if (dirty && !(await save())) return;

    const link = document.createElement('a');
    link.href = '/api/admin/costing/export';
    link.rel = 'noopener';
    document.body.append(link);
    link.click();
    link.remove();
  }

  if (sheet.products.length === 0) {
    return <EmptyState body={t('costingEmptyBody')} title={t('costingEmptyTitle')} />;
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="border-border bg-surface rounded-lg border p-5">
        <h2 className="mb-1 text-lg">{t('costingOverheads')}</h2>
        <p className="text-ink-muted mb-4 text-sm">{t('costingOverheadsHint')}</p>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Field hint={t('costingPeriodHint')} label={t('costingPeriod')}>
            {(props) => (
              <Input
                {...props}
                onChange={(event) => updateShared('periodLabel', event.target.value)}
                value={shared.periodLabel}
              />
            )}
          </Field>

          {(
            [
              ['shopLicence', 'costingLicence'],
              ['employeeSalary', 'costingSalary'],
              ['rent', 'costingRent'],
              ['miscellaneous', 'costingMisc'],
            ] as const
          ).map(([key, label]) => (
            <Field key={key} label={t(label)}>
              {(props) => (
                <Input
                  {...props}
                  inputMode="decimal"
                  onChange={(event) => updateShared(key, event.target.value)}
                  placeholder="0"
                  value={shared[key]}
                />
              )}
            </Field>
          ))}

          <Field hint={t('costingDefaultProfitHint')} label={t('costingDefaultProfit')}>
            {(props) => (
              <Input
                {...props}
                inputMode="decimal"
                onChange={(event) => updateShared('defaultProfitPercent', event.target.value)}
                value={shared.defaultProfitPercent}
              />
            )}
          </Field>

          <Field hint={t('costingWastageHint')} label={t('costingWastage')}>
            {(props) => (
              <Input
                {...props}
                inputMode="decimal"
                onChange={(event) => updateShared('wastagePercent', event.target.value)}
                placeholder="0"
                value={shared.wastagePercent}
              />
            )}
          </Field>

          <Field hint={t('costingRoundingHint')} label={t('costingRounding')}>
            {(props) => (
              <Select
                {...props}
                onValueChange={(value) => updateShared('rounding', value)}
                options={ROUNDING_STEPS.map((step) => ({
                  value: String(step),
                  label: step === 0 ? t('costingRoundingNone') : `₹${step}`,
                }))}
                value={shared.rounding}
              />
            )}
          </Field>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label={t('costingStockValue')} value={formatINR(summary.totalDirectCost)} />
        <Stat label={t('costingOverheadTotal')} value={formatINR(summary.totalOverheads)} />
        <Stat
          hint={t('costingOverheadRateHint')}
          label={t('costingOverheadRate')}
          value={`${summary.overheadRatePercent.toFixed(1)}%`}
        />
        <Stat label={t('costingProjectedProfit')} value={formatINR(summary.projectedProfit)} />
      </section>

      {summary.belowCostCount > 0 ? (
        <p className="border-maroon bg-maroon-subtle text-maroon flex items-start gap-2 rounded-lg border px-4 py-3 text-sm font-medium">
          <AlertTriangle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
          {t('costingBelowCostWarning', { count: summary.belowCostCount })}
        </p>
      ) : null}

      <div className="border-border overflow-x-auto rounded-lg border">
        <table className="w-full min-w-[70rem] border-collapse text-sm">
          <thead>
            <tr className="bg-surface-sunken text-left">
              <Th className="min-w-56">{t('costingColProduct')}</Th>
              <Th>{t('costingColUnits')}</Th>
              <Th>{t('costingColPurchase')}</Th>
              <Th>{t('costingColTransport')}</Th>
              <Th>{t('costingColOverheadShare')}</Th>
              <Th>{t('costingColLanding')}</Th>
              <Th>{t('costingColProfit')}</Th>
              <Th>{t('costingColSuggested')}</Th>
              <Th>{t('costingColCurrent')}</Th>
            </tr>
          </thead>
          <tbody>
            {sheet.products.map((product) => {
              const row = byId.get(product.id);
              const draft = drafts[product.id];
              if (!row || !draft) return null;

              return (
                <tr
                  className={cn(
                    'border-border border-t align-top',
                    row.belowCost && 'bg-maroon-subtle'
                  )}
                  key={product.id}
                >
                  <Td>
                    <span className="text-ink font-semibold">
                      {pickLocalized(product.name, locale)}
                    </span>
                    <span className="text-ink-muted mt-0.5 block text-xs">
                      {pickLocalized(product.categoryName, locale)}
                      {product.content ? ` · ${pickLocalized(product.content, locale)}` : ''}
                    </span>
                    {!row.costed ? (
                      <span className="text-ink-subtle mt-1 block text-xs font-medium">
                        {t('costingStatusNotCosted')}
                      </span>
                    ) : null}
                  </Td>

                  <Td>
                    <CellInput
                      label={t('costingColUnits')}
                      onChange={(value) => updateDraft(product.id, 'units', value)}
                      value={draft.units}
                    />
                  </Td>
                  <Td>
                    <CellInput
                      label={t('costingColPurchase')}
                      onChange={(value) => updateDraft(product.id, 'purchaseCost', value)}
                      value={draft.purchaseCost}
                    />
                  </Td>
                  <Td>
                    <CellInput
                      label={t('costingColTransport')}
                      onChange={(value) => updateDraft(product.id, 'transportCost', value)}
                      value={draft.transportCost}
                    />
                  </Td>

                  <Td className="text-ink-muted tabular-nums">
                    {row.costed ? formatINR(row.overheadShare) : '—'}
                  </Td>

                  <Td className="font-semibold tabular-nums">
                    {row.costed ? formatINR(row.landingPerUnit) : '—'}
                  </Td>

                  <Td>
                    <CellInput
                      label={t('costingColProfit')}
                      onChange={(value) => updateDraft(product.id, 'profitPercent', value)}
                      placeholder={shared.defaultProfitPercent}
                      value={draft.profitPercent}
                    />
                  </Td>

                  <Td className="tabular-nums">
                    {row.costed ? (
                      <>
                        <span className="text-green font-sans text-base font-bold tabular-nums">
                          {formatINR(row.suggestedPrice)}
                        </span>
                        <span className="text-ink-muted mt-0.5 block text-xs">
                          {t('costingMarginOf', { percent: row.marginPercent.toFixed(1) })}
                        </span>
                      </>
                    ) : (
                      '—'
                    )}
                  </Td>

                  <Td className="tabular-nums">
                    <span>{formatINR(row.currentPrice)}</span>
                    <Variance label={t('costingStatusBelowCost')} row={row} />
                  </Td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="border-border bg-surface/95 sticky bottom-0 flex flex-wrap items-center gap-3 border-t py-3 backdrop-blur">
        <Button disabled={saving} onClick={() => void save()}>
          <Save aria-hidden="true" className="size-4" />
          {saving ? t('costingSaving') : t('costingSave')}
        </Button>

        <Button disabled={saving} onClick={() => void exportSheet()} variant="outline">
          <Download aria-hidden="true" className="size-4" />
          {t('costingExport')}
        </Button>

        {dirty ? <span className="text-ink-muted text-sm">{t('costingUnsaved')}</span> : null}
      </div>
    </div>
  );
}

function Stat({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="border-border-strong bg-surface rounded-lg border p-4">
      <p className="text-ink-muted text-sm">{label}</p>
      {/* A rupee total is a good deal longer than the dashboard's item counts,
          so it is set a step smaller — same face, weight and figures. */}
      <p className="mt-1 font-sans text-2xl font-extrabold tracking-tight tabular-nums">{value}</p>
      {hint ? <p className="text-ink-subtle mt-0.5 text-xs">{hint}</p> : null}
    </div>
  );
}

function Th({ children, className }: { children: string; className?: string }) {
  return (
    <th
      className={cn(
        'text-ink-muted px-3 py-2.5 text-xs font-semibold tracking-wide uppercase',
        className
      )}
      scope="col"
    >
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return <td className={cn('px-3 py-2.5', className)}>{children}</td>;
}

function CellInput({
  value,
  onChange,
  label,
  placeholder = '0',
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
  placeholder?: string;
}) {
  return (
    <Input
      aria-label={label}
      className="h-10 w-24 px-2 text-right tabular-nums"
      inputMode="decimal"
      onChange={(event) => onChange(event.target.value)}
      placeholder={placeholder}
      value={value}
    />
  );
}

function Variance({ row, label }: { row: CostingRow; label: string }) {
  if (!row.costed) return null;

  if (row.belowCost) {
    return <span className="text-maroon mt-0.5 block text-xs font-bold">{label}</span>;
  }

  return (
    <span className="text-ink-muted mt-0.5 block text-xs">
      {row.variance >= 0 ? '+' : ''}
      {formatINR(row.variance)}
    </span>
  );
}
