'use client';

import * as RadixSelect from '@radix-ui/react-select';
import { Check, ChevronDown } from 'lucide-react';

import { cn } from '@/lib/utils';

export type SelectOption = { value: string; label: string };

type SelectProps = {
  value: string;
  onValueChange: (value: string) => void;
  options: SelectOption[];
  placeholder?: string;
  id?: string;
  className?: string;
  'aria-describedby'?: string;
  'aria-invalid'?: boolean;
  disabled?: boolean;
};

export function Select({
  value,
  onValueChange,
  options,
  placeholder,
  id,
  className,
  disabled,
  ...aria
}: SelectProps) {
  return (
    <RadixSelect.Root disabled={disabled} onValueChange={onValueChange} value={value}>
      <RadixSelect.Trigger
        className={cn(
          'flex h-11 w-full items-center justify-between gap-2 rounded-md border border-border-strong bg-surface px-3 text-left text-ink',
          'focus-visible:outline-3 focus-visible:outline-offset-1 focus-visible:outline-focus-ring',
          'disabled:cursor-not-allowed disabled:bg-surface-sunken disabled:opacity-60',
          'aria-[invalid=true]:border-maroon aria-[invalid=true]:bg-maroon-subtle',
          className
        )}
        id={id}
        {...aria}
      >
        <RadixSelect.Value placeholder={placeholder} />
        <RadixSelect.Icon>
          <ChevronDown aria-hidden="true" className="size-4 text-ink-muted" />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>

      <RadixSelect.Portal>
        <RadixSelect.Content
          className="z-50 overflow-hidden rounded-md border border-border-strong bg-surface shadow-float"
          position="popper"
          sideOffset={4}
        >
          <RadixSelect.Viewport className="max-h-72 p-1">
            {options.map((option) => (
              <RadixSelect.Item
                className="flex cursor-pointer items-center justify-between gap-3 rounded-sm px-3 py-2 text-sm outline-none data-[highlighted]:bg-gold-subtle data-[state=checked]:font-semibold"
                key={option.value}
                value={option.value}
              >
                <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
                <RadixSelect.ItemIndicator>
                  <Check aria-hidden="true" className="size-4 text-green" />
                </RadixSelect.ItemIndicator>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
