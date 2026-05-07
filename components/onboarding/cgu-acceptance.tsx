'use client'

interface CguAcceptanceProps {
  checked: boolean
  onChange: (checked: boolean) => void
  cguUrl?: string
  privacyUrl?: string
}

export function CguAcceptance({
  checked,
  onChange,
  cguUrl = '/mentions-legales',
  privacyUrl = '/confidentialite',
}: CguAcceptanceProps) {
  return (
    <div className="flex items-start gap-3">
      <input
        id="cgu-checkbox"
        type="checkbox"
        checked={checked}
        onChange={(e) => {
          onChange(e.target.checked)
        }}
        required
        aria-required="true"
        className="mt-0.5 h-5 w-5 shrink-0 cursor-pointer rounded border-[var(--color-border)] accent-[var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:outline-none"
      />
      <label
        htmlFor="cgu-checkbox"
        className="cursor-pointer text-sm leading-relaxed text-[var(--color-text-primary)]/80"
      >
        {"J'accepte les "}
        <a
          href={cguUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--color-primary)] underline-offset-2 hover:underline"
          onClick={(e) => {
            e.stopPropagation()
          }}
        >
          Conditions générales d&apos;utilisation
        </a>
        {' et la '}
        <a
          href={privacyUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="text-[var(--color-primary)] underline-offset-2 hover:underline"
          onClick={(e) => {
            e.stopPropagation()
          }}
        >
          politique de confidentialité
        </a>
        .
      </label>
    </div>
  )
}
