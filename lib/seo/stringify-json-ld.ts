/**
 * Sérialise un payload JSON-LD de manière sûre (anti-XSS).
 *
 * Règles appliquées :
 * 1. JSON.stringify classique
 * 2. Remplace </script> par <\/script>  (évite la fermeture prématurée du tag script)
 * 3. Remplace <!-- par <\!--          (évite les commentaires HTML)
 * 4. Supprime les caractères LS / PS  (U+2028 / U+2029 qui cassent certains parsers)
 * 5. Minifie (pas d'espaces superflus)
 *
 * @see https://html.spec.whatwg.org/multipage/scripting.html#restrictions-for-contents-of-script-elements
 */
export function stringifyJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003C')
    .replace(/>/g, '\\u003E')
    .replace(/[\u2028\u2029]/g, '')
}
