/** Raw error shape from a server response (Laravel-style or generic) */
export type RawServerErrors = Record<string, string | string[]>

/** Normalised flat error map used internally and exposed to the template */
export type FieldErrors = Record<string, string>

/** Configures how injected error elements and invalid inputs are styled */
export interface FieldErrorTheme {
  /**
   * Classes applied to the injected `<p>` error element.
   * @default 'mt-1 text-sm text-red-600 dark:text-red-400'
   */
  errorClass?: string

  /**
   * Classes added to the `<input>` / `<select>` / `<textarea>` when it has an error.
   * @default 'border-red-500 dark:border-red-400'
   */
  errorInputClass?: string

  /**
   * When `true`, a field's error is automatically cleared as soon as the user
   * starts typing / changing the input.
   * @default true
   */
  clearOnInput?: boolean
}

export interface UseFieldErrorsReturn {
  /** Reactive flat error map — keyed by field name */
  errors: FieldErrors

  /**
   * Parses a server response error payload and injects the errors.
   * Accepts Laravel-style `{ field: string[] }` or plain `{ field: string }`.
   */
  setErrors: (raw: RawServerErrors) => void

  /** Clears errors for a specific field, or all fields when called without arguments */
  clearErrors: (field?: string) => void

  /** Vue 3 directive — apply to `<form>` with `v-field-errors` */
  vFieldErrors: object
}
