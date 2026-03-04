import { reactive } from 'vue'
import { DEFAULT_THEME } from './theme.js'
import type { FieldErrorTheme, FieldErrors, RawServerErrors, UseFieldErrorsReturn } from './types.js'

// WeakMap stores the input→listener pairs so we can tear them down cleanly
const listenerMap = new WeakMap<HTMLElement, Map<HTMLElement, () => void>>()

function getListenerStore(formEl: HTMLElement): Map<HTMLElement, () => void> {
  if (!listenerMap.has(formEl)) listenerMap.set(formEl, new Map())
  return listenerMap.get(formEl)!
}

function removeListeners(formEl: HTMLElement): void {
  const store = listenerMap.get(formEl)
  if (!store) return
  for (const [inputEl, listener] of store) {
    inputEl.removeEventListener('input', listener)
    inputEl.removeEventListener('change', listener)
  }
  store.clear()
}

/** Decides where to insert the error element relative to an input */
function getInsertionAnchor(inputEl: HTMLElement): HTMLElement {
  return (
    inputEl.closest<HTMLElement>('[data-field-wrapper]') ??
    inputEl.closest<HTMLElement>('label') ??
    inputEl
  )
}

function syncErrorElement(
  formEl: HTMLElement,
  field: string,
  message: string | undefined,
  errorClass: string,
  errorInputClass: string,
): void {
  const inputEl = formEl.querySelector<HTMLElement>(`[name="${field}"]`)
  if (!inputEl) return

  const errorId = `${field}-error`
  let errorEl = formEl.querySelector<HTMLElement>(`[data-field-error="${field}"]`)

  if (message) {
    if (!errorEl) {
      errorEl = document.createElement('p')
      errorEl.setAttribute('data-field-error', field)
      errorEl.setAttribute('id', errorId)
      errorEl.setAttribute('aria-live', 'polite')
      errorEl.className = errorClass
      getInsertionAnchor(inputEl).insertAdjacentElement('afterend', errorEl)
    }
    errorEl.textContent = message
    errorEl.style.display = ''
    errorInputClass.split(' ').filter(Boolean).forEach((cls) => inputEl.classList.add(cls))
    inputEl.setAttribute('aria-invalid', 'true')
    inputEl.setAttribute('aria-describedby', errorId)
  } else {
    if (errorEl) {
      errorEl.textContent = ''
      errorEl.style.display = 'none'
    }
    errorInputClass.split(' ').filter(Boolean).forEach((cls) => inputEl.classList.remove(cls))
    inputEl.removeAttribute('aria-invalid')
    inputEl.removeAttribute('aria-describedby')
  }
}

function syncAllErrors(
  formEl: HTMLElement,
  errors: FieldErrors,
  errorClass: string,
  errorInputClass: string,
): void {
  // Sync every field that currently has an error
  for (const [field, message] of Object.entries(errors)) {
    syncErrorElement(formEl, field, message, errorClass, errorInputClass)
  }
  // Clear stale error elements for fields no longer in error state
  formEl.querySelectorAll<HTMLElement>('[data-field-error]').forEach((el) => {
    const field = el.getAttribute('data-field-error')!
    if (!errors[field]) {
      syncErrorElement(formEl, field, undefined, errorClass, errorInputClass)
    }
  })
}

function attachClearListeners(
  formEl: HTMLElement,
  errors: FieldErrors,
  errorClass: string,
  errorInputClass: string,
): void {
  removeListeners(formEl)
  const store = getListenerStore(formEl)
  const inputs = formEl.querySelectorAll<HTMLElement>('input[name], textarea[name], select[name]')

  for (const inputEl of inputs) {
    const field = inputEl.getAttribute('name')
    if (!field) continue

    const isCheckbox = (inputEl as HTMLInputElement).type === 'checkbox'
    const event = isCheckbox ? 'change' : 'input'

    const listener = () => {
      delete errors[field]
      syncErrorElement(formEl, field, undefined, errorClass, errorInputClass)
    }

    inputEl.addEventListener(event, listener)
    store.set(inputEl, listener)
  }
}

function removeAllErrorElements(formEl: HTMLElement): void {
  formEl.querySelectorAll('[data-field-error]').forEach((el) => el.remove())
}

// ─── Public composable ─────────────────────────────────────────────────────

export function useFieldErrors(theme: FieldErrorTheme = {}): UseFieldErrorsReturn {
  const errorClass = theme.errorClass ?? DEFAULT_THEME.errorClass
  const errorInputClass = theme.errorInputClass ?? DEFAULT_THEME.errorInputClass
  const clearOnInput = theme.clearOnInput ?? DEFAULT_THEME.clearOnInput

  const errors = reactive<FieldErrors>({})

  function setErrors(raw: RawServerErrors): void {
    for (const [field, value] of Object.entries(raw)) {
      errors[field] = Array.isArray(value) ? value[0] : value
    }
  }

  function clearErrors(field?: string): void {
    if (field) {
      delete errors[field]
    } else {
      for (const key of Object.keys(errors)) {
        delete errors[key]
      }
    }
  }

  const vFieldErrors = {
    mounted(el: HTMLElement) {
      syncAllErrors(el, errors, errorClass, errorInputClass)
      if (clearOnInput) attachClearListeners(el, errors, errorClass, errorInputClass)
    },
    updated(el: HTMLElement) {
      syncAllErrors(el, errors, errorClass, errorInputClass)
      if (clearOnInput) attachClearListeners(el, errors, errorClass, errorInputClass)
    },
    unmounted(el: HTMLElement) {
      removeListeners(el)
      removeAllErrorElements(el)
    },
  }

  return { errors, setErrors, clearErrors, vFieldErrors }
}
