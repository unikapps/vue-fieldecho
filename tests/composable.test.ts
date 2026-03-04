import { describe, it, expect, beforeEach } from 'vitest'
import { useFieldErrors } from '../src/composable.js'
import { DEFAULT_THEME, createFieldErrors } from '../src/theme.js'

// ─── Helpers ──────────────────────────────────────────────────────────────────

function makeForm(fields: string[]): HTMLFormElement {
  const form = document.createElement('form')
  for (const name of fields) {
    const input = document.createElement('input')
    input.setAttribute('name', name)
    form.appendChild(input)
  }
  return form
}

type AnyDirective = { mounted: (el: HTMLElement) => void; updated: (el: HTMLElement) => void; unmounted: (el: HTMLElement) => void }

const mount = (el: HTMLElement, d: AnyDirective) => d.mounted(el)
const update = (el: HTMLElement, d: AnyDirective) => d.updated(el)
const unmount = (el: HTMLElement, d: AnyDirective) => d.unmounted(el)

// ─── setErrors ────────────────────────────────────────────────────────────────

describe('setErrors', () => {
  it('normalises plain string values', () => {
    const { errors, setErrors } = useFieldErrors()
    setErrors({ email: 'Invalid email' })
    expect(errors.email).toBe('Invalid email')
  })

  it('picks first item from string arrays (Laravel format)', () => {
    const { errors, setErrors } = useFieldErrors()
    setErrors({ email: ['Invalid email', 'Must be unique'] })
    expect(errors.email).toBe('Invalid email')
  })

  it('merges multiple fields at once', () => {
    const { errors, setErrors } = useFieldErrors()
    setErrors({ email: 'Bad email', password: ['Too short'] })
    expect(errors.email).toBe('Bad email')
    expect(errors.password).toBe('Too short')
  })

  it('overwrites an existing error for the same field', () => {
    const { errors, setErrors } = useFieldErrors()
    setErrors({ email: 'First' })
    setErrors({ email: 'Second' })
    expect(errors.email).toBe('Second')
  })
})

// ─── clearErrors ──────────────────────────────────────────────────────────────

describe('clearErrors', () => {
  it('clears a single field while leaving others intact', () => {
    const { errors, setErrors, clearErrors } = useFieldErrors()
    setErrors({ email: 'Bad', password: 'Short' })
    clearErrors('email')
    expect(errors.email).toBeUndefined()
    expect(errors.password).toBe('Short')
  })

  it('clears all fields when called without arguments', () => {
    const { errors, setErrors, clearErrors } = useFieldErrors()
    setErrors({ email: 'Bad', password: 'Short' })
    clearErrors()
    expect(Object.keys(errors)).toHaveLength(0)
  })
})

// ─── DOM injection ────────────────────────────────────────────────────────────

describe('vFieldErrors — DOM injection', () => {
  let form: HTMLFormElement

  beforeEach(() => { form = makeForm(['email', 'password']) })

  it('injects an error element after the input', () => {
    const { setErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Invalid email' })
    mount(form, vFieldErrors as AnyDirective)

    const errorEl = form.querySelector('[data-field-error="email"]')
    expect(errorEl).toBeTruthy()
    expect(errorEl!.textContent).toBe('Invalid email')
  })

  it('applies errorClass to the injected element', () => {
    const { setErrors, vFieldErrors } = useFieldErrors({ errorClass: 'my-error' })
    setErrors({ email: 'Oops' })
    mount(form, vFieldErrors as AnyDirective)

    expect(form.querySelector('[data-field-error="email"]')!.className).toBe('my-error')
  })

  it('applies errorInputClass to the invalid input', () => {
    const { setErrors, vFieldErrors } = useFieldErrors({ errorInputClass: 'is-invalid' })
    setErrors({ email: 'Oops' })
    mount(form, vFieldErrors as AnyDirective)

    expect(form.querySelector<HTMLElement>('[name="email"]')!.classList.contains('is-invalid')).toBe(true)
  })

  it('sets aria-invalid and aria-describedby on the input', () => {
    const { setErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Oops' })
    mount(form, vFieldErrors as AnyDirective)

    const input = form.querySelector<HTMLElement>('[name="email"]')!
    expect(input.getAttribute('aria-invalid')).toBe('true')
    expect(input.getAttribute('aria-describedby')).toBe('email-error')
  })

  it('hides the error element when error is cleared', () => {
    const { setErrors, clearErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Bad' })
    mount(form, vFieldErrors as AnyDirective)
    clearErrors('email')
    update(form, vFieldErrors as AnyDirective)

    expect(form.querySelector<HTMLElement>('[data-field-error="email"]')!.style.display).toBe('none')
  })

  it('removes errorInputClass when error is cleared', () => {
    const { setErrors, clearErrors, vFieldErrors } = useFieldErrors({ errorInputClass: 'is-invalid' })
    setErrors({ email: 'Bad' })
    mount(form, vFieldErrors as AnyDirective)
    clearErrors('email')
    update(form, vFieldErrors as AnyDirective)

    expect(form.querySelector<HTMLElement>('[name="email"]')!.classList.contains('is-invalid')).toBe(false)
  })

  it('removes ARIA attributes when error is cleared', () => {
    const { setErrors, clearErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Bad' })
    mount(form, vFieldErrors as AnyDirective)
    clearErrors('email')
    update(form, vFieldErrors as AnyDirective)

    const input = form.querySelector<HTMLElement>('[name="email"]')!
    expect(input.hasAttribute('aria-invalid')).toBe(false)
    expect(input.hasAttribute('aria-describedby')).toBe(false)
  })

  it('removes all error elements on unmount', () => {
    const { setErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Bad', password: 'Short' })
    mount(form, vFieldErrors as AnyDirective)
    unmount(form, vFieldErrors as AnyDirective)

    expect(form.querySelectorAll('[data-field-error]')).toHaveLength(0)
  })

  it('does not inject an error for a field with no error', () => {
    const { setErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Bad' })
    mount(form, vFieldErrors as AnyDirective)

    expect(form.querySelector('[data-field-error="password"]')).toBeNull()
  })

  it('inserts after data-field-wrapper when present', () => {
    const wrapper = document.createElement('div')
    wrapper.setAttribute('data-field-wrapper', '')
    const input = document.createElement('input')
    input.setAttribute('name', 'phone')
    wrapper.appendChild(input)
    form.appendChild(wrapper)

    const { setErrors, vFieldErrors } = useFieldErrors()
    setErrors({ phone: 'Invalid' })
    mount(form, vFieldErrors as AnyDirective)

    expect(wrapper.nextElementSibling?.getAttribute('data-field-error')).toBe('phone')
  })
})

// ─── clearOnInput ─────────────────────────────────────────────────────────────

describe('clearOnInput', () => {
  it('clears the error when user types (default: true)', () => {
    const form = makeForm(['email'])
    const { setErrors, vFieldErrors } = useFieldErrors()
    setErrors({ email: 'Bad' })
    mount(form, vFieldErrors as AnyDirective)

    form.querySelector<HTMLInputElement>('[name="email"]')!.dispatchEvent(new Event('input'))

    expect(form.querySelector<HTMLElement>('[data-field-error="email"]')!.style.display).toBe('none')
  })

  it('does NOT clear on input when clearOnInput is false', () => {
    const form = makeForm(['email'])
    const { setErrors, vFieldErrors } = useFieldErrors({ clearOnInput: false })
    setErrors({ email: 'Bad' })
    mount(form, vFieldErrors as AnyDirective)

    form.querySelector<HTMLInputElement>('[name="email"]')!.dispatchEvent(new Event('input'))

    const errorEl = form.querySelector<HTMLElement>('[data-field-error="email"]')!
    expect(errorEl.style.display).not.toBe('none')
    expect(errorEl.textContent).toBe('Bad')
  })
})

// ─── createFieldErrors factory ────────────────────────────────────────────────

describe('createFieldErrors', () => {
  it('returns a useFieldErrors function bound to the theme', () => {
    const useErrors = createFieldErrors({ errorClass: 'themed-error' })
    const form = makeForm(['email'])
    const { setErrors, vFieldErrors } = useErrors()
    setErrors({ email: 'Oops' })
    mount(form, vFieldErrors as AnyDirective)

    expect(form.querySelector('[data-field-error="email"]')!.className).toBe('themed-error')
  })

  it('allows per-call overrides that take precedence over the theme', () => {
    const useErrors = createFieldErrors({ errorClass: 'themed-error' })
    const form = makeForm(['email'])
    const { setErrors, vFieldErrors } = useErrors({ errorClass: 'override-error' })
    setErrors({ email: 'Oops' })
    mount(form, vFieldErrors as AnyDirective)

    expect(form.querySelector('[data-field-error="email"]')!.className).toBe('override-error')
  })
})

// ─── DEFAULT_THEME ────────────────────────────────────────────────────────────

describe('DEFAULT_THEME', () => {
  it('exports sensible Tailwind defaults', () => {
    expect(DEFAULT_THEME.errorClass).toContain('text-red')
    expect(DEFAULT_THEME.errorInputClass).toContain('border-red')
    expect(DEFAULT_THEME.clearOnInput).toBe(true)
  })
})
