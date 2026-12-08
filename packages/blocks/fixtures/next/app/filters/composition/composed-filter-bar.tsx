'use client';
import { useState } from 'react';
import {
  FilterBarActions,
  FilterBarCategories,
  FilterBarRoot,
  FilterBarSearch,
  FilterBarToolbar,
  type FilterBarValue,
} from '../../../components/blocks/filter-bar/filter-bar';
import { filterBarCategories, filterBarMessages } from '../../../filter-bar-content';

export function ComposedFilterBar({ initialMobile }: { initialMobile: boolean }) {
  const [value, setValue] = useState<FilterBarValue>({
    categoryId: null,
    selections: {},
    mode: 'browse',
    query: '',
  });
  return (
    <FilterBarRoot
      label={filterBarMessages.label}
      categories={filterBarCategories}
      value={value}
      onValueChange={setValue}
      initialMobile={initialMobile}
    >
      <FilterBarToolbar>
        <FilterBarCategories labels={filterBarMessages} />
        <FilterBarActions>
          <FilterBarSearch
            label={filterBarMessages.search}
            closeLabel={filterBarMessages.closeSearch}
          />
        </FilterBarActions>
      </FilterBarToolbar>
    </FilterBarRoot>
  );
}
