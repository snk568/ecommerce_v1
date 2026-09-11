'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { ShoppingBag, Send } from 'lucide-react';
import { useLocale, useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'sonner';
import { z } from 'zod';

import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input, Textarea } from '@/components/ui/Input';
import { ConfirmDialog, Sheet } from '@/components/ui/Sheet';
import { useRouter } from '@/i18n/navigation';
import { formatINR } from '@/lib/money';
import { useCart, useCartTotals } from '@/store/cart';

import { CartLineRow } from './CartLineRow';

const formSchema = z.object({
  name: z.string().trim().min(2, 'required').max(120),
  phone: z
    .string()
    .trim()
    .refine(
      (value) => /^(?:\+?91|0)?[6-9]\d{9}$/.test(value.replace(/[\s\-()]/g, '')),
      'invalidPhone'
    ),
  email: z.string().trim().max(160).optional(),
  address: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(1000).optional(),
  website: z.string().max(0).optional(),
});

type FormValues = z.infer<typeof formSchema>;

const KNOWN_ERRORS = new Set([
  'required',
  'invalidEmail',
  'invalidPhone',
  'emptyCart',
  'tooManyItems',
  'rateLimited',
  'spam',
  'notFound',
]);

/**
 * The whole enquiry lives in one drawer: what you picked, what it comes to, and
 * the three details needed to call you back. Splitting it across a cart page
 * and a checkout page would add a navigation to a flow that is four fields long.
 */
export function CartDrawer({
  open,
  onOpenChange,
  minOrderValue,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  minOrderValue: number;
}) {
  const t = useTranslations('cart');
  const te = useTranslations('enquiry');
  const terr = useTranslations('errors');
  const locale = useLocale();
  const router = useRouter();

  const lines = useCart((state) => state.lines);
  const clear = useCart((state) => state.clear);
  const { subtotal, savings, unitCount, lineCount } = useCartTotals();

  const [submitting, setSubmitting] = useState(false);
  const [confirmClear, setConfirmClear] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: { name: '', phone: '', email: '', address: '', notes: '', website: '' },
  });

  const belowMinimum = minOrderValue > 0 && subtotal < minOrderValue;

  async function onSubmit(values: FormValues) {
    setSubmitting(true);

    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
          customer: {
            name: values.name,
            phone: values.phone,
            email: values.email || undefined,
            address: values.address || undefined,
            notes: values.notes || undefined,
          },
          locale,
          website: values.website,
        }),
      });

      const body = (await response.json()) as {
        orderNumber?: string;
        token?: string;
        error?: string;
      };

      if (!response.ok || !body.orderNumber) {
        toast.error(terr(body.error && KNOWN_ERRORS.has(body.error) ? body.error : 'generic'));
        return;
      }

      // Saved server-side already; keeping the list would let a refresh send
      // the same enquiry twice.
      clear();
      onOpenChange(false);
      router.push(`/order/${body.orderNumber}?t=${body.token ?? ''}`);
    } catch {
      toast.error(terr('networkError'));
    } finally {
      setSubmitting(false);
    }
  }

  function messageFor(key?: string) {
    return key ? terr(KNOWN_ERRORS.has(key) ? key : 'generic') : undefined;
  }

  return (
    <>
      <Sheet
        closeLabel={t('close')}
        icon={<ShoppingBag aria-hidden="true" className="size-5" />}
        onOpenChange={onOpenChange}
        open={open}
        title={t('titleWithCount', { count: lineCount })}
      >
        {lines.length === 0 ? (
          <div className="flex flex-col items-center gap-3 py-16 text-center">
            <ShoppingBag aria-hidden="true" className="size-10 text-ink-subtle" />
            <h3 className="font-display text-xl font-bold">{t('emptyTitle')}</h3>
            <p className="max-w-xs text-sm text-ink-muted">{t('emptyBody')}</p>
            <Button className="mt-2" onClick={() => onOpenChange(false)} variant="outline">
              {t('browseCrackers')}
            </Button>
          </div>
        ) : (
          <div className="flex flex-col gap-5">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-bold">{t('selectedItems')}</h3>
              <button
                className="text-sm font-semibold text-maroon hover:underline"
                onClick={() => setConfirmClear(true)}
                type="button"
              >
                {t('clear')}
              </button>
            </div>

            <ul className="flex flex-col gap-3">
              {lines.map((line) => (
                <CartLineRow key={line.productId} line={line} />
              ))}
            </ul>

            <div className="rounded-2xl bg-surface-warm p-4">
              <dl className="flex flex-col gap-2 text-sm">
                <div className="flex justify-between">
                  <dt className="text-ink-muted">{te('items')}</dt>
                  <dd className="font-semibold tabular-nums">{unitCount}</dd>
                </div>
                {savings > 0 ? (
                  <div className="flex justify-between text-green">
                    <dt className="font-semibold">{t('savingsLabel')}</dt>
                    <dd className="font-semibold tabular-nums">{formatINR(savings)}</dd>
                  </div>
                ) : null}
              </dl>

              <div className="mt-3 flex items-baseline justify-between border-t border-border pt-3">
                <span className="font-bold">{t('estimatedTotal')}</span>
                <span className="font-sans text-2xl font-extrabold tracking-tight text-maroon tabular-nums">
                  {formatINR(subtotal)}
                </span>
              </div>

              <p className="mt-2 text-xs leading-relaxed text-ink-muted">{t('priceDisclaimer')}</p>
            </div>

            {belowMinimum ? (
              <p className="rounded-2xl bg-gold-subtle p-4 text-sm">
                {t('minOrderNotice', {
                  amount: formatINR(minOrderValue),
                  remaining: formatINR(minOrderValue - subtotal),
                })}
              </p>
            ) : (
              <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit(onSubmit)}>
                <h3 className="text-sm font-bold">{te('yourDetails')}</h3>

                {/* Bots fill this in; people never see it. */}
                <div aria-hidden="true" className="absolute -left-[9999px]">
                  <label htmlFor="website">Website</label>
                  <input autoComplete="off" id="website" tabIndex={-1} {...register('website')} />
                </div>

                <Field error={messageFor(errors.name?.message)} label={te('name')} required>
                  {(props) => (
                    <Input
                      autoComplete="name"
                      placeholder={te('namePlaceholder')}
                      {...props}
                      {...register('name')}
                    />
                  )}
                </Field>

                <Field
                  error={messageFor(errors.phone?.message)}
                  hint={te('phoneHint')}
                  label={te('phone')}
                  required
                >
                  {(props) => (
                    <Input
                      autoComplete="tel"
                      inputMode="tel"
                      placeholder="9842456789"
                      type="tel"
                      {...props}
                      {...register('phone')}
                    />
                  )}
                </Field>

                <Field label={te('addressOptional')}>
                  {(props) => (
                    <Textarea
                      autoComplete="street-address"
                      placeholder={te('addressPlaceholder')}
                      rows={2}
                      {...props}
                      {...register('address')}
                    />
                  )}
                </Field>

                <Field label={te('notesOptional')}>
                  {(props) => (
                    <Textarea
                      placeholder={te('notesPlaceholder')}
                      rows={2}
                      {...props}
                      {...register('notes')}
                    />
                  )}
                </Field>

                <Button block disabled={submitting} size="lg" type="submit" variant="saffron">
                  <Send aria-hidden="true" className="size-4" />
                  {submitting ? te('submitting') : te('submit')}
                </Button>
              </form>
            )}
          </div>
        )}
      </Sheet>

      <ConfirmDialog
        body={t('clearConfirmBody')}
        cancelLabel={t('cancel')}
        confirmLabel={t('clearConfirm')}
        onConfirm={clear}
        onOpenChange={setConfirmClear}
        open={confirmClear}
        title={t('clearConfirmTitle')}
      />
    </>
  );
}
