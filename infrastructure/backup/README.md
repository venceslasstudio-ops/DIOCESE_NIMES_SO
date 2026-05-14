# Backup Infrastructure

## GPG Keypair

### Génération (à exécuter une seule fois)

```bash
gpg --full-generate-key
# Type: RSA and RSA
# Key size: 4096 bits
# Expiration: 2 years
# Name: Paroisse Nîmes Sud-Ouest Backup
# Email: backup@nimes-sud.fr
```

### Export public key (à commiter)

```bash
gpg --armor --export backup@nimes-sud.fr > infrastructure/backup/gpg-public.asc
git add infrastructure/backup/gpg-public.asc
git commit -m "infra: ajout clé publique GPG backup"
```

### Sceller private key (1Password)

```bash
# Exporter la clé privée (JAMAIS commiter)
gpg --armor --export-secret-keys backup@nimes-sud.fr > /tmp/backup-private.key

# Créer une entrée 1Password "Document" → uploader /tmp/backup-private.key
# Créer une entrée 1Password "Password" → passphrase de la clé
# Partager avec 1 autre admin minimum

# Détruire le fichier local
shred -u /tmp/backup-private.key
```

## Vérification

```bash
gpg --list-keys backup@nimes-sud.fr
gpg --list-packets infrastructure/backup/gpg-public.asc
```

## Rotation annuelle

Voir `docs/runbooks/secret-rotation.md`.
