'use client';

import { useId, useMemo, useRef, useState } from 'react';
import { Check, ChevronDown } from 'lucide-react';
import { INSTITUTIONS, searchInstitutions, type Institution } from '@/config/institutions';

interface Props {
  valueId: string | null;
  onSelect: (inst: Institution | null) => void;
  inputClassName?: string;
  listClassName?: string;
  optionClassName?: string;
  /** Id of the visible label element. */
  labelledBy?: string;
}

/** Accessible search-as-you-type picker (ARIA 1.2 combobox with a listbox popup). */
export function InstitutionCombobox({ valueId, onSelect, inputClassName = '', listClassName = '', optionClassName = '', labelledBy }: Props) {
  const listId = useId();
  const fallbackLabelId = useId();
  const labelId = labelledBy ?? fallbackLabelId;
  const selected = INSTITUTIONS.find((i) => i.id === valueId) ?? null;
  const [query, setQuery] = useState(selected ? selected.name : '');
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const results = useMemo(() => searchInstitutions(selected && query === selected.name ? '' : query), [query, selected]);

  function choose(inst: Institution) {
    onSelect(inst);
    setQuery(inst.name);
    setOpen(false);
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setOpen(true);
      setActive((a) => Math.min(results.length - 1, a + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((a) => Math.max(0, a - 1));
    } else if (e.key === 'Enter') {
      if (open && results[active]) {
        e.preventDefault();
        choose(results[active]);
      }
    } else if (e.key === 'Escape') {
      setOpen(false);
    }
  }

  return (
    <div className="relative">
      {!labelledBy && (
        <span id={labelId} className="sr-only">
          College or university
        </span>
      )}
      <div className="relative">
        <input
          ref={inputRef}
          id={`${listId}-input`}
          role="combobox"
          aria-labelledby={labelId}
          aria-autocomplete="list"
          aria-expanded={open}
          aria-controls={listId}
          aria-activedescendant={open && results[active] ? `${listId}-${results[active].id}` : undefined}
          value={query}
          placeholder="Start typing, e.g. SRM, IIT, Anna"
          autoComplete="off"
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
            if (selected) onSelect(null);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => window.setTimeout(() => setOpen(false), 120)}
          onKeyDown={onKeyDown}
          className={`${inputClassName} pr-10`}
        />
        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 opacity-60" aria-hidden="true" />
      </div>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-labelledby={labelId}
          className={`absolute z-30 mt-1.5 max-h-72 w-full overflow-auto rounded-xl p-1 shadow-xl ${listClassName}`}
        >
          {results.length === 0 ? (
            <li className="px-3 py-3 text-sm opacity-70" role="presentation">
              No match. Choose “My college isn’t listed” below.
            </li>
          ) : (
            results.map((inst, i) => (
              <li
                key={inst.id}
                id={`${listId}-${inst.id}`}
                role="option"
                aria-selected={inst.id === valueId}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(inst)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-start justify-between gap-3 rounded-lg px-3 py-2.5 text-sm ${optionClassName} ${i === active ? 'is-active' : ''}`}
                data-active={i === active}
              >
                <span>
                  <span className="block font-medium">{inst.name}</span>
                  <span className="block text-xs opacity-70">
                    {inst.city}, {inst.country}
                  </span>
                </span>
                {inst.id === valueId && <Check className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
