"use client";

import { useMemo, useRef, useState } from "react";
import { Check, Search, X } from "lucide-react";

export interface ContactPickerOption {
  value: string;
  label: string;
}

export default function ContactPicker({
  name,
  options,
  defaultValue = "",
  inputId,
  placeholder = "Search contacts by name, email or organization...",
  required = false,
}: {
  name: string;
  options: ContactPickerOption[];
  defaultValue?: string;
  inputId?: string;
  placeholder?: string;
  required?: boolean;
}) {
  const initial = options.find((option) => option.value === defaultValue) ?? null;
  const [selectedValue, setSelectedValue] = useState(initial?.value ?? "");
  const [query, setQuery] = useState(initial?.label ?? "");
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = `${inputId ?? name}-suggestions`;

  const matching = useMemo(() => {
    const raw = query.trim().toLowerCase();
    if (!raw || (initial && selectedValue === initial.value && query === initial.label)) {
      return options;
    }
    const tokens = raw.split(/\s+/).filter(Boolean);
    return options.filter((option) => {
      const haystack = option.label.toLowerCase();
      return tokens.every((token) => haystack.includes(token));
    });
  }, [initial, options, query, selectedValue]);

  const results = matching.slice(0, 30);

  const choose = (option: ContactPickerOption) => {
    setSelectedValue(option.value);
    setQuery(option.label);
    setOpen(false);
    setActiveIndex(-1);
  };

  const clear = () => {
    setSelectedValue("");
    setQuery("");
    setOpen(true);
    setActiveIndex(0);
    inputRef.current?.focus();
  };

  return (
    <div
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setOpen(false);
        }
      }}
    >
      <input type="hidden" name={name} value={selectedValue} />
      <div className="relative">
        <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" />
        <input
          ref={inputRef}
          id={inputId}
          type="text"
          role="combobox"
          aria-expanded={open}
          aria-autocomplete="list"
          aria-controls={listId}
          aria-activedescendant={
            open && activeIndex >= 0 && results[activeIndex]
              ? `${listId}-option-${activeIndex}`
              : undefined
          }
          aria-required={required}
          autoComplete="off"
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setSelectedValue("");
            setOpen(true);
            setActiveIndex(0);
          }}
          onFocus={() => {
            setOpen(true);
            setActiveIndex((index) => (index < 0 ? 0 : index));
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              setOpen(false);
              return;
            }
            if (event.key === "ArrowDown") {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) =>
                results.length === 0 ? -1 : (index + 1) % results.length,
              );
            } else if (event.key === "ArrowUp") {
              event.preventDefault();
              setOpen(true);
              setActiveIndex((index) =>
                results.length === 0
                  ? -1
                  : index <= 0
                    ? results.length - 1
                    : index - 1,
              );
            } else if (event.key === "Enter" && open) {
              const option = results[activeIndex];
              if (option) {
                event.preventDefault();
                choose(option);
              }
            }
          }}
          placeholder={placeholder}
          className="admin-input pl-9 pr-9"
        />
        {(query || selectedValue) && (
          <button
            type="button"
            aria-label="Clear contact search"
            onMouseDown={(event) => event.preventDefault()}
            onClick={clear}
            className="absolute right-2.5 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-full text-muted hover:bg-ice hover:text-navy"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {open && (
        <div
          id={listId}
          role="listbox"
          className="absolute z-30 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-line bg-white p-1.5 shadow-lg"
        >
          {results.length === 0 ? (
            <p className="px-3 py-3 text-xs text-muted">
              No contacts match &ldquo;{query.trim()}&rdquo;.
            </p>
          ) : (
            results.map((option, index) => {
              const selected = option.value === selectedValue;
              const active = index === activeIndex;
              return (
                <button
                  key={option.value}
                  id={`${listId}-option-${index}`}
                  type="button"
                  role="option"
                  aria-selected={selected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option)}
                  className={`flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                    selected
                      ? "bg-brand/10 text-brand-ink"
                      : active
                        ? "bg-ice text-navy"
                        : "text-navy"
                  }`}
                >
                  <span className="min-w-0 flex-1 break-words font-600">{option.label}</span>
                  {selected && <Check size={14} className="mt-0.5 shrink-0" />}
                </button>
              );
            })
          )}
          {matching.length > results.length && (
            <p className="px-3 pb-1 pt-2 text-[0.65rem] text-muted">
              Showing first {results.length} of {matching.length} matches — keep typing to narrow down.
            </p>
          )}
        </div>
      )}

      <p className="mt-1 text-xs text-muted">Type to search, then click a suggestion or use arrow keys and Enter.</p>
    </div>
  );
}
