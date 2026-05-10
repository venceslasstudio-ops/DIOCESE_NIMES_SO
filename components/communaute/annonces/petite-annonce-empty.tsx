export function PetiteAnnonceEmpty() {
  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <div className="text-5xl" aria-hidden="true">
        📭
      </div>
      <p className="text-muted-foreground max-w-sm text-base">
        Aucune annonce pour l&apos;instant. Soyez le premier à en publier !
      </p>
    </div>
  )
}
