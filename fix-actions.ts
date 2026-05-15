import fs from 'fs'
const file = 'app/actions/soumettreIntention.ts'
let content = fs.readFileSync(file, 'utf8')
content = content.replace(
  'parsed.error.errors[0].message',
  'parsed.error.issues[0]?.message || "Erreur de validation"',
)
fs.writeFileSync(file, content)
