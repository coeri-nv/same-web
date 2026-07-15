'use client'

import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

import { BookOpen, Calendar, RotateCcw, Search } from 'lucide-react'
import { useMemo } from 'react'

import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip'
import { cursos } from '@/lib/mocks/courses'
import { cn } from '@/lib/utils'

interface CustomFilter {
  icon?: LucideIcon
  label?: string
  onChange: (value: string) => void
  options: FilterOption[]
  placeholder: string
  value: string
}

interface FilterBarProps {
  className?: string
  courseFilter?: {
    onChange: (value: string) => void
    /** Options for the course dropdown. Falls back to mock data if not provided. */
    options?: FilterOption[]
    value: string
  }
  customFilters?: CustomFilter[]
  /**
   * Additional filter components to render after the default ones
   */
  extraFilters?: ReactNode
  /**
   * Whether any filter is active (shows clear button)
   */
  hasActiveFilters?: boolean
  nameFilter?: {
    onChange: (value: string) => void
    value: string
  }
  /**
   * Callback to clear all filters
   */
  onClear?: () => void
  /**
   * Options for the period filter dropdown.
   * If not provided and periodFilter is used, a default empty list is shown.
   */
  periodFilter?: {
    onChange: (value: string) => void
    options: FilterOption[]
    value: string
  }
}

interface FilterOption {
  label: string
  value: string
}

export function FilterBar({
  className,
  courseFilter,
  customFilters,
  extraFilters,
  hasActiveFilters,
  nameFilter,
  onClear,
  periodFilter,
}: FilterBarProps) {
  const courseOptions = useMemo(() => {
    // Use provided options from parent (e.g., from API data), or fall back to mock data
    if (courseFilter?.options) return courseFilter.options
    return cursos.map((c) => ({ label: c.nome, value: c.nome }))
  }, [courseFilter?.options])

  // Compute visible filter count for grid layout
  const filterCount =
    (nameFilter ? 1 : 0) +
    (courseFilter ? 1 : 0) +
    (periodFilter ? 1 : 0) +
    (customFilters?.length ?? 0) +
    (extraFilters ? 1 : 0) +
    (onClear && hasActiveFilters ? 1 : 0)

  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-3 sm:grid-cols-2',
        filterCount >= 3 && 'xl:grid-cols-4',
        nameFilter &&
          !courseFilter &&
          !periodFilter &&
          (customFilters?.length ?? 0) === 0 &&
          !extraFilters &&
          'xl:max-w-sm',
        className,
      )}
    >
      {/* Nome filter */}
      {nameFilter && (
        <div className="flex min-w-0 flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Search className="text-foreground/60 size-3.5 shrink-0" />
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-foreground/70 text-xs font-semibold tracking-wider uppercase">
                    Nome
                  </span>
                </TooltipTrigger>
                <TooltipContent className="text-xs" side="top">
                  Buscar pelo nome do estudante
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Input
            className="h-9 text-sm"
            onChange={(e) => nameFilter.onChange(e.target.value)}
            placeholder="Buscar por nome..."
            value={nameFilter.value}
          />
        </div>
      )}

      {/* Course filter */}
      {courseFilter && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <BookOpen className="text-foreground/60 size-3.5 shrink-0" />
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-foreground/70 text-xs font-semibold tracking-wider uppercase">
                    Curso
                  </span>
                </TooltipTrigger>
                <TooltipContent className="text-xs" side="top">
                  Filtrar por curso
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Select onValueChange={courseFilter.onChange} value={courseFilter.value}>
            <SelectTrigger className="h-10 w-full max-w-full min-w-0">
              <SelectValue className="truncate" placeholder="Curso" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem className="truncate" value="all">
                Todos os cursos
              </SelectItem>
              {courseOptions.map((opt) => (
                <SelectItem className="truncate" key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Period filter */}
      {periodFilter && (
        <div className="flex flex-col gap-1.5">
          <div className="flex items-center gap-1.5 px-1">
            <Calendar className="text-foreground/60 size-3.5 shrink-0" />
            <TooltipProvider delayDuration={300}>
              <Tooltip>
                <TooltipTrigger asChild>
                  <span className="text-foreground/70 text-xs font-semibold tracking-wider uppercase">
                    Período de entrada
                  </span>
                </TooltipTrigger>
                <TooltipContent className="text-xs" side="top">
                  Filtrar pelo período de ingresso do estudante
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
          <Select onValueChange={periodFilter.onChange} value={periodFilter.value}>
            <SelectTrigger className="h-10 w-full max-w-full min-w-0">
              <SelectValue className="truncate" placeholder="Período de entrada" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os períodos</SelectItem>
              {periodFilter.options.map((opt) => (
                <SelectItem className="truncate" key={opt.value} value={opt.value}>
                  {opt.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}

      {/* Custom filters */}
      {customFilters?.map((filter, idx) => {
        const FilterIcon = filter.icon
        return (
          <div className="flex flex-col gap-1.5" key={idx}>
            {filter.label && (
              <div className="flex items-center gap-1.5 px-1">
                {FilterIcon && <FilterIcon className="text-foreground/60 size-3.5 shrink-0" />}
                <TooltipProvider delayDuration={300}>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span className="text-foreground/70 text-xs font-semibold tracking-wider uppercase">
                        {filter.label}
                      </span>
                    </TooltipTrigger>
                    <TooltipContent className="text-xs" side="top">
                      Filtrar por {filter.label.toLowerCase()}
                    </TooltipContent>
                  </Tooltip>
                </TooltipProvider>
              </div>
            )}
            <Select onValueChange={filter.onChange} value={filter.value}>
              <SelectTrigger className="h-10 w-full max-w-full min-w-0">
                <SelectValue className="truncate" placeholder={filter.placeholder} />
              </SelectTrigger>
              <SelectContent>
                {filter.options.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )
      })}

      {/* Extra filters slot */}
      {extraFilters}

      {/* Clear filters button */}
      {onClear && hasActiveFilters && (
        <div className="flex flex-col justify-end gap-1.5 self-stretch">
          {/* Spacer to align with label row height of other filters */}
          <div className="invisible h-4.5" />
          <TooltipProvider delayDuration={300}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  className="h-10 gap-1.5 text-xs"
                  onClick={onClear}
                  size="sm"
                  variant="outline"
                >
                  <RotateCcw className="size-3.5" />
                  Limpar filtros
                </Button>
              </TooltipTrigger>
              <TooltipContent className="text-xs" side="top">
                Remove todos os filtros aplicados
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}
    </div>
  )
}
