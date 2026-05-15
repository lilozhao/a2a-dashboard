'use client'

import { createContext, useContext } from 'react'
import { EN } from '@/lib/locales/en'
import { ZH } from '@/lib/locales/zh'

export type Locale = 'en' | 'zh'

// Recursive type for nested translation dictionaries
type DictNode = { readonly [key: string]: string | DictNode }
type DeepReadonly<T> = { readonly [K in keyof T]: T[K] extends Record<string, unknown> ? DeepReadonly<T[K]> : string }

const DICTS: Record<Locale, DictNode> = { en: EN as unknown as DictNode, zh: ZH as unknown as DictNode }

/** Simple template interpolation: t('hello {name}', { name: 'World' }) */
export function interpolate(text: string, vars?: Record<string, string | number>): string {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, key) => String(vars[key] ?? `{${key}}`))
}

/** Deep access: get(obj, 'a.b.c') -> obj.a.b.c */
function get(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce((acc: unknown, key) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[key]
    return undefined
  }, obj)
}

interface I18nContextValue {
  locale: Locale
  setLocale: (locale: Locale) => void
  t: (key: string, vars?: Record<string, string | number>) => string
}

export const I18nContext = createContext<I18nContextValue>({
  locale: 'en',
  setLocale: () => {},
  t: (key: string) => key,
})

export function useI18n() {
  return useContext(I18nContext)
}

/** Build a t() function for the given locale */
export function createT(locale: Locale) {
  const dict = DICTS[locale] ?? EN
  return (key: string, vars?: Record<string, string | number>): string => {
    const raw = get(dict as unknown as Record<string, unknown>, key)
    if (typeof raw !== 'string') {
      // Fallback to English
      const fallback = get(EN as unknown as Record<string, unknown>, key)
      if (typeof fallback === 'string') return interpolate(fallback, vars)
      return key
    }
    return interpolate(raw, vars)
  }
}

export { EN, ZH }
