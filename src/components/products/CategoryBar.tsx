'use client'

import { MarketplaceCategory } from '@/types'
import { cn } from '@/lib/utils'
import { CategoryBarSkeleton } from '@/components/skeletons/PageSkeletons'

interface CategoryBarProps {
  categories: MarketplaceCategory[]
  selectedCategoryId?: string
  onSelectCategory: (categoryId: string | undefined) => void
  isLoading?: boolean
}

const pillBase =
  'flex-shrink-0 whitespace-nowrap border-b-2 px-1 pb-2.5 pt-1 text-sm transition-colors'

const pillActive =
  'border-gray-900 font-medium text-gray-900 dark:border-white dark:text-white'

const pillIdle =
  'border-transparent text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white'

/**
 * Horizontally scrollable category tabs. Stickiness is handled by the page's
 * toolbar so the search and categories stay pinned together.
 */
export function CategoryBar({
  categories,
  selectedCategoryId,
  onSelectCategory,
  isLoading,
}: CategoryBarProps) {
  if (isLoading) return <CategoryBarSkeleton />

  if (categories.length === 0) return null

  return (
    <div
      className="-mx-4 flex items-center gap-6 overflow-x-auto px-4 sm:mx-0 sm:px-0"
      style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
    >
      <button
        onClick={() => onSelectCategory(undefined)}
        className={cn(pillBase, !selectedCategoryId ? pillActive : pillIdle)}
        aria-pressed={!selectedCategoryId}
      >
        All
      </button>

      {categories.map((category) => {
        const active = selectedCategoryId === category.id
        return (
          <button
            key={category.id}
            onClick={() => onSelectCategory(category.id)}
            className={cn(pillBase, active ? pillActive : pillIdle)}
            aria-pressed={active}
          >
            {category.name}
          </button>
        )
      })}
    </div>
  )
}
