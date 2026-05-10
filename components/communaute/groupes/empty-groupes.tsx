interface Props {
  paroisse?: string
}

export function EmptyGroupes({ paroisse }: Props) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="bg-muted mb-4 flex h-24 w-24 items-center justify-center rounded-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-muted-foreground"
          aria-hidden="true"
        >
          <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
          <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
          <path d="M16 3.13a4 4 0 0 1 0 7.75" />
        </svg>
      </div>
      <h3 className="text-foreground mb-2 text-lg font-semibold">Aucun groupe pour le moment</h3>
      <p className="text-muted-foreground max-w-sm text-sm">
        {paroisse
          ? `Aucun groupe pour cette paroisse pour le moment.`
          : `Aucun groupe n'est encore enregistré dans l'annuaire.`}
      </p>
    </div>
  )
}
