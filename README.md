# vue-fieldecho

> Bridge server-side errors (Laravel / any REST API) to your Vue 3 form fields — automatically, via a directive.

Works alongside [VeeValidate](https://vee-validate.logaretm.com/), [FormKit](https://formkit.com/), or plain HTML forms. `vue-fieldecho` does **one thing**: take errors from a failed API response and inject them next to the right inputs. No validation rules, no form state management — just the server ↔ UI bridge.

```
npm install vue-fieldecho
```

---

## Quick start

```vue
<script setup lang="ts">
import axios from 'axios'
import { useFieldErrors } from 'vue-fieldecho'

const { setErrors, vFieldErrors } = useFieldErrors()

async function submit() {
  try {
    await axios.post('/api/login', { email, password })
  } catch (err) {
    if (err.response?.status === 422)
      setErrors(err.response.data.errors)   // { email: ['…'], password: ['…'] }
  }
}
</script>

<template>
  <form v-field-errors @submit.prevent="submit">
    <input name="email"    v-model="email" />
    <!-- ↑ error paragraph auto-injected here -->

    <input name="password" v-model="password" />
    <!-- ↑ error paragraph auto-injected here -->
  </form>
</template>
```

Errors are cleared automatically as soon as the user starts typing in the field.

---

## How it works

1. Your form submits → the API returns a `422` with `{ errors: { field: string[] } }`
2. You call `setErrors(response.data.errors)`
3. The `v-field-errors` directive finds every `[name]` input inside the form and injects a `<p>` after it with the error message
4. ARIA attributes (`aria-invalid`, `aria-describedby`) are added automatically
5. When the user edits the field, the error disappears

---

## API

### `useFieldErrors(theme?)`

```ts
const { errors, setErrors, clearErrors, vFieldErrors } = useFieldErrors(theme?)
```

| Return | Type | Description |
|--------|------|-------------|
| `errors` | `Record<string, string>` | Reactive flat error map |
| `setErrors` | `(raw: RawServerErrors) => void` | Parse and store server errors |
| `clearErrors` | `(field?: string) => void` | Clear one field or all |
| `vFieldErrors` | Vue directive | Apply to `<form>` with `v-field-errors` |

### `setErrors(raw)`

Accepts both Laravel's array format and plain strings:

```ts
// Laravel: { field: string[] }
setErrors({ email: ['The email has already been taken.'] })

// Generic: { field: string }
setErrors({ email: 'The email has already been taken.' })

// Mixed
setErrors({ email: ['…'], name: 'Required' })
```

### `clearErrors(field?)`

```ts
clearErrors('email')   // clear one field
clearErrors()          // clear all
```

---

## Styling

### Per-instance options

```ts
const { vFieldErrors } = useFieldErrors({
  errorClass:      'mt-1 text-sm text-red-600 dark:text-red-400',  // default
  errorInputClass: 'border-red-500 dark:border-red-400',           // default
  clearOnInput:    true,                                            // default
})
```

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `errorClass` | `string` | Tailwind red | Classes on the injected `<p>` error element |
| `errorInputClass` | `string` | Tailwind red border | Classes added to the `<input>` when invalid |
| `clearOnInput` | `boolean` | `true` | Auto-clear the field error when the user types |

### App-wide theme with `createFieldErrors`

Set your design system classes once — no need to repeat them on every form:

```ts
// composables/useFieldErrors.ts
import { createFieldErrors } from 'vue-fieldecho'

export const useFieldErrors = createFieldErrors({
  errorClass:      'text-xs text-danger mt-1',
  errorInputClass: 'ring-2 ring-danger ring-offset-1',
  clearOnInput:    true,
})
```

```vue
<script setup>
// Import your pre-configured version everywhere
import { useFieldErrors } from '@/composables/useFieldErrors'

const { setErrors, vFieldErrors } = useFieldErrors()
// Per-call overrides still work:
const { setErrors, vFieldErrors } = useFieldErrors({ clearOnInput: false })
</script>
```

### Extending the default theme

```ts
import { DEFAULT_THEME, createFieldErrors } from 'vue-fieldecho'

export const useFieldErrors = createFieldErrors({
  ...DEFAULT_THEME,
  errorClass: DEFAULT_THEME.errorClass + ' font-medium',
})
```

---

## Complex input wrappers

If your input is wrapped alongside other elements (e.g. a password field with a visibility toggle), add `data-field-wrapper` to the wrapper. The error will be inserted **after the wrapper** instead of after the raw input:

```html
<div data-field-wrapper>
  <input name="password" type="password" />
  <button type="button">Show</button>
</div>
<!-- ↑ error injected here -->
```

---

## DOM output

For an input `name="email"` with error `"Invalid email address"`:

```html
<input
  name="email"
  aria-invalid="true"
  aria-describedby="email-error"
  class="… border-red-500"
/>
<p
  data-field-error="email"
  id="email-error"
  aria-live="polite"
  class="mt-1 text-sm text-red-600 dark:text-red-400"
>
  Invalid email address
</p>
```

---

## TypeScript

```ts
import type {
  RawServerErrors,   // Record<string, string | string[]>
  FieldErrors,       // Record<string, string>
  FieldErrorTheme,   // { errorClass?, errorInputClass?, clearOnInput? }
  UseFieldErrorsReturn,
} from 'vue-fieldecho'
```

---

## With VeeValidate

`vue-fieldecho` is designed to complement VeeValidate. VeeValidate handles client-side validation; `vue-fieldecho` handles server-side errors:

```vue
<script setup>
import { useForm } from 'vee-validate'
import { useFieldErrors } from 'vue-fieldecho'
import * as yup from 'yup'

const { handleSubmit, defineField } = useForm({
  validationSchema: yup.object({ email: yup.string().email().required() }),
})

const [email, emailAttrs] = defineField('email')

const { setErrors, vFieldErrors } = useFieldErrors()

const onSubmit = handleSubmit(async (values) => {
  try {
    await axios.post('/api/register', values)
  } catch (err) {
    if (err.response?.status === 422)
      setErrors(err.response.data.errors)
  }
})
</script>

<template>
  <form v-field-errors @submit="onSubmit">
    <input name="email" v-model="email" v-bind="emailAttrs" />
  </form>
</template>
```

---

## Browser support

Any evergreen browser. No dependencies beyond Vue 3.

## License

MIT
