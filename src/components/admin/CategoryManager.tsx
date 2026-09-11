'use client';

import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { toast } from 'sonner';

import { BilingualField } from '@/components/admin/BilingualField';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { ConfirmDialog, Sheet } from '@/components/ui/Sheet';
import { Switch } from '@/components/ui/Switch';
import { useRouter } from '@/i18n/navigation';
import { apiRequest } from '@/lib/admin-client';

import type { AdminCategory } from '@/types/catalog';

type Draft = {
  id?: string;
  nameEn: string;
  nameTa: string;
  sortOrder: number;
  isActive: boolean;
};

const BLANK: Draft = { nameEn: '', nameTa: '', sortOrder: 0, isActive: true };

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const t = useTranslations('admin');
  const te = useTranslations('errors');
  const tc = useTranslations('common');
  const router = useRouter();

  const [draft, setDraft] = useState<Draft | null>(null);
  const [deleting, setDeleting] = useState<AdminCategory | null>(null);
  const [saving, setSaving] = useState(false);

  async function save() {
    if (!draft) return;

    if (!draft.nameEn.trim() || !draft.nameTa.trim()) {
      toast.error(te('required'));
      return;
    }

    setSaving(true);

    const body = {
      name: { en: draft.nameEn.trim(), ta: draft.nameTa.trim() },
      sortOrder: draft.sortOrder,
      isActive: draft.isActive,
    };

    const result = draft.id
      ? await apiRequest(`/api/admin/categories/${draft.id}`, { method: 'PATCH', body })
      : await apiRequest('/api/admin/categories', { method: 'POST', body });

    setSaving(false);

    if (!result.ok) {
      toast.error(te('generic'));
      return;
    }

    toast.success(t('saved'));
    setDraft(null);
    router.refresh();
  }

  async function confirmDelete() {
    if (!deleting) return;

    const result = await apiRequest(`/api/admin/categories/${deleting.id}`, { method: 'DELETE' });

    if (!result.ok) {
      // The API refuses to orphan products and tells us how many are in the way.
      toast.error(
        result.error === 'categoryInUse'
          ? t('categoryInUse', { count: result.count ?? 0 })
          : te('generic')
      );
      return;
    }

    toast.success(t('saved'));
    router.refresh();
  }

  return (
    <>
      <div className="mb-4 flex justify-end">
        <Button onClick={() => setDraft({ ...BLANK, sortOrder: categories.length })}>
          <Plus aria-hidden="true" className="size-4" />
          {t('newCategory')}
        </Button>
      </div>

      {categories.length === 0 ? (
        <EmptyState body={t('noCategoriesBody')} title={t('noCategoriesTitle')} />
      ) : (
        <ul className="flex flex-col gap-2">
          {categories.map((category) => (
            <li
              className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-border bg-surface px-4 py-3"
              key={category.id}
            >
              <div className="min-w-0 flex-1">
                <p className="font-semibold">{category.name.en}</p>
                <p className="text-sm text-ink-muted" lang="ta">
                  {category.name.ta}
                </p>
              </div>

              <span className="text-sm text-ink-muted">
                {t('productsInCategory', { count: category.productCount ?? 0 })}
              </span>

              {!category.isActive ? (
                <span className="rounded bg-surface-sunken px-2 py-0.5 text-xs font-semibold text-ink-muted">
                  {t('active')}: {tc('no')}
                </span>
              ) : null}

              <div className="flex gap-1">
                <Button
                  aria-label={`${tc('edit')} ${category.name.en}`}
                  onClick={() =>
                    setDraft({
                      id: category.id,
                      nameEn: category.name.en,
                      nameTa: category.name.ta,
                      sortOrder: category.sortOrder,
                      isActive: category.isActive,
                    })
                  }
                  size="sm"
                  variant="outline"
                >
                  <Pencil aria-hidden="true" className="size-4" />
                </Button>
                <Button
                  aria-label={`${tc('delete')} ${category.name.en}`}
                  onClick={() => setDeleting(category)}
                  size="sm"
                  variant="danger"
                >
                  <Trash2 aria-hidden="true" className="size-4" />
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <Sheet
        closeLabel={tc('close')}
        footer={
          <div className="flex gap-2">
            <Button block disabled={saving} onClick={() => void save()}>
              {saving ? tc('saving') : tc('save')}
            </Button>
            <Button onClick={() => setDraft(null)} variant="outline">
              {tc('cancel')}
            </Button>
          </div>
        }
        onOpenChange={(open) => !open && setDraft(null)}
        open={draft !== null}
        title={draft?.id ? t('editCategory') : t('newCategory')}
      >
        {draft ? (
          <div className="flex flex-col gap-5">
            <BilingualField
              english={draft.nameEn}
              hint={t('bothLanguagesHint')}
              label={t('categoryName')}
              onEnglishChange={(value) => setDraft({ ...draft, nameEn: value })}
              onTamilChange={(value) => setDraft({ ...draft, nameTa: value })}
              required
              tamil={draft.nameTa}
            />

            <Field hint={t('sortOrderHint')} label={t('sortOrder')}>
              {(props) => (
                <Input
                  inputMode="numeric"
                  onChange={(event) =>
                    setDraft({ ...draft, sortOrder: Number(event.target.value) || 0 })
                  }
                  type="number"
                  value={draft.sortOrder}
                  {...props}
                />
              )}
            </Field>

            <Switch
              checked={draft.isActive}
              hint={t('activeHint')}
              label={t('active')}
              onCheckedChange={(checked) => setDraft({ ...draft, isActive: checked })}
            />
          </div>
        ) : null}
      </Sheet>

      <ConfirmDialog
        body={t('deleteCategoryBody')}
        cancelLabel={tc('cancel')}
        confirmLabel={tc('delete')}
        onConfirm={() => void confirmDelete()}
        onOpenChange={(open) => !open && setDeleting(null)}
        open={deleting !== null}
        title={t('deleteCategory')}
      />
    </>
  );
}
