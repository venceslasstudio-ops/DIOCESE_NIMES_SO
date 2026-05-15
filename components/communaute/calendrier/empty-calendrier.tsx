export function EmptyCalendrier({ paroisse }: { paroisse?: string }) {
  return (
    <div className="bg-card border-border/50 flex flex-col items-center justify-center space-y-4 rounded-xl border py-16 text-center">
      <div className="text-4xl">📅</div>
      <h3 className="text-foreground text-lg font-medium">
        Aucun événement à venir {paroisse ? `pour la paroisse ${paroisse}` : null}
      </h3>
      <p className="text-muted-foreground max-w-md">
        Revenez bientôt ! De nouveaux événements seront ajoutés prochainement.
      </p>
    </div>
  )
}
