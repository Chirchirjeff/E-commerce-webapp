'use client'

import { useEffect, useState } from 'react'
import { Search, X } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SearchBarProps {
  onSearch: (query: string) => void
  isLoading?: boolean
  /** Accessible name for the search input (not shown visually). */
  label?: string
  /** Active query from the parent — keeps the input in sync when a filter chip is cleared. */
  value?: string
}

export function SearchBar({
  onSearch,
  isLoading,
  label = 'Search products',
  value,
}: SearchBarProps) {
  const [query, setQuery] = useState(value ?? '')

  useEffect(() => {
    if (value !== undefined) setQuery(value)
  }, [value])

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSearch(query.trim())
  }

  const handleClear = () => {
    setQuery('')
    onSearch('')
  }

  return (
    <form onSubmit={handleSubmit} role="search" className="relative w-full">
      <Search
        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-500 dark:text-slate-400"
        aria-hidden="true"
      />
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        aria-label={label}
        placeholder="Search this shop"
        className={cn(
          'h-11 w-full rounded-none border pl-10 pr-28 text-sm outline-none transition-colors',
          'border-gray-300 bg-white text-gray-900 placeholder:text-gray-500',
          'focus:border-gray-900',
          'dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
          'dark:focus:border-slate-300',
          '[&::-webkit-search-cancel-button]:hidden'
        )}
      />
      <div className="absolute right-0 top-0 flex h-full items-center">
        {query && (
          <button
            type="button"
            onClick={handleClear}
            className="p-2 text-gray-500 hover:text-gray-900 dark:text-slate-400 dark:hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-4 w-4" />
          </button>
        )}
        <button
          type="submit"
          disabled={isLoading}
          className="inline-flex h-full items-center justify-center bg-gray-900 px-5 text-sm font-medium text-white hover:bg-black disabled:opacity-70 dark:bg-white dark:text-slate-900 dark:hover:bg-slate-200"
        >
          {isLoading ? (
            <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white dark:border-slate-900/40 dark:border-t-slate-900" aria-hidden="true" />
          ) : (
            'Search'
          )}
        </button>
      </div>
    </form>
  )
}
