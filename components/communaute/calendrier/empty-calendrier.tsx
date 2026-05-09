export function EmptyCalendrier({ paroisse }: { paroisse?: string }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 text-center space-y-4 bg-card rounded-xl border border-border/50">
      <div className="text-4xl">📅</div>
      <h3 className="text-lg font-medium text-foreground">
        Aucun événement à venir {paroisse ? `pour la paroisse ${paroisse}` : null}
      </h3>
      <p className="text-muted-foreground max-w-md">
        Revenez bientôt ! De nouveaux événements seront ajoutés prochainement.
      </p>
    </div>
  )
}
