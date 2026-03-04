import type { FieldErrorTheme } from './types.js'
import { useFieldErrors } from './composable.js'

export const DEFAULT_THEME: Required<FieldErrorTheme> = {
  errorClass: 'mt-1 text-sm text-red-600 dark:text-red-400',
  errorInputClass: 'border-red-500 dark:border-red-400',
  clearOnInput: true,
}

/**
 * Creates a pre-configured `useFieldErrors` bound to a custom theme.
 * Call this once in your app entry point so every form picks up your design
 * system classes without repeating them on every `useFieldErrors()` call.
 *
 * Per-call overrides still work — they take precedence over the theme.
 *
 * @example
 * // composables/useFieldErrors.ts
 * export const useFieldErrors = createFieldErrors({
 *   errorClass: 'text-xs text-danger mt-1',
 *   errorInputClass: 'ring-2 ring-danger',
 * })
 *
 * // LoginPage.vue
 * const { setErrors, vFieldErrors } = useFieldErrors()
 * // or override per-instance:
 * const { setErrors, vFieldErrors } = useFieldErrors({ clearOnInput: false })
 */
export function createFieldErrors(theme: FieldErrorTheme = {}) {
  return (overrides: FieldErrorTheme = {}) => useFieldErrors({ ...theme, ...overrides })
}
