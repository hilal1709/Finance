"use client";

import { Select as BaseSelect } from "@base-ui/react/select";
import { Icon } from "./icon";
import { cn } from "@/lib/utils";

type SelectProps = {
  options: readonly (string | { value: string; label: string })[];
  value: string;
  onValueChange: (value: string) => void;
  id?: string;
  className?: string;
  disabled?: boolean;
  required?: boolean;
  "aria-label"?: string;
};

// A controlled, single-value shadcn/base-nova select shared by forms and filters.
export function Select({ options, value, onValueChange, id, className, disabled, required, ...label }: SelectProps) {
  const items = options.map((item) => typeof item === "string" ? { value: item, label: item } : item);
  return (
    <BaseSelect.Root<string>
      id={id}
      items={items}
      value={value}
      onValueChange={(next) => { if (next !== null) onValueChange(next); }}
      disabled={disabled}
      required={required}
    >
      <BaseSelect.Trigger {...label} data-slot="select-trigger" className={cn("select-trigger", className)}>
        <BaseSelect.Value className="select-value" />
        <Icon name="chevron-down" size={16} />
      </BaseSelect.Trigger>
      <BaseSelect.Portal>
        <BaseSelect.Positioner className="select-positioner" sideOffset={6} alignItemWithTrigger={false}>
          <BaseSelect.Popup className="select-popup" data-slot="select-content">
            <BaseSelect.List className="select-list">
              {items.map((item) => (
                <BaseSelect.Item key={item.value} value={item.value} className="select-option">
                  <BaseSelect.ItemText>{item.label}</BaseSelect.ItemText>
                  <BaseSelect.ItemIndicator className="select-indicator">{null}</BaseSelect.ItemIndicator>
                </BaseSelect.Item>
              ))}
            </BaseSelect.List>
          </BaseSelect.Popup>
        </BaseSelect.Positioner>
      </BaseSelect.Portal>
    </BaseSelect.Root>
  );
}
