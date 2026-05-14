export function UrgentContactForm() {
  return (
    <form
      action="/api/veille-obseques/contact"
      method="POST"
      className="space-y-4"
      aria-label="Formulaire de contact urgence"
    >
      <h2 className="text-lg font-semibold text-stone-900">Laissez vos coordonnées</h2>
      <p className="text-sm text-stone-600">
        Nous vous rappelons rapidement. Ce formulaire est réservé aux situations d&apos;urgence.
      </p>

      <div className="space-y-3">
        <div>
          <label htmlFor="vo-nom" className="block text-sm font-medium text-stone-700">
            Votre nom <span aria-hidden="true">*</span>
          </label>
          <input
            id="vo-nom"
            name="nom"
            type="text"
            required
            aria-required="true"
            minLength={2}
            maxLength={80}
            className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none"
            autoComplete="name"
          />
        </div>

        <div>
          <label htmlFor="vo-telephone" className="block text-sm font-medium text-stone-700">
            Numéro de téléphone <span aria-hidden="true">*</span>
          </label>
          <input
            id="vo-telephone"
            name="telephone"
            type="tel"
            inputMode="tel"
            required
            aria-required="true"
            placeholder="06 08 93 81 07"
            className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none"
            autoComplete="tel"
          />
        </div>

        <div>
          <label htmlFor="vo-message" className="block text-sm font-medium text-stone-700">
            Message (optionnel)
          </label>
          <textarea
            id="vo-message"
            name="message"
            rows={3}
            maxLength={500}
            aria-describedby="vo-message-help"
            className="mt-1 block w-full rounded-md border border-stone-300 px-3 py-2 text-sm text-stone-900 focus:border-stone-900 focus:ring-1 focus:ring-stone-900 focus:outline-none"
            placeholder="Décrivez brièvement votre situation..."
          />
          <p id="vo-message-help" className="mt-1 text-xs text-stone-500">
            500 caractères maximum
          </p>
        </div>

        {/* Honeypot */}
        <div className="hidden" aria-hidden="true">
          <input name="_website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
      </div>

      <button
        type="submit"
        className="w-full rounded-md bg-stone-900 px-4 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-stone-900 focus-visible:ring-offset-2"
      >
        Envoyer ma demande
      </button>
    </form>
  )
}
