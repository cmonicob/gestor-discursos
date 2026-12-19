# Gestor de Discursos (PWA)

Aplicació web progressiva (PWA) per gestionar rotació de discursos, discursants, trasllats i suplents, amb sincronització opcional d'un fitxer JSON compartit a Google Drive.

## Fitxers que van a GitHub Pages
- `index.html`
- `styles.css`
- `app.js`
- `manifest.json`
- `sw.js`

## Passos ràpids
1. Puja aquests fitxers a l'arrel d'un repositori públic de GitHub.
2. Activa **Settings → Pages → Deploy from a branch (`main` / `/root`)**.
3. Configura un **OAuth 2.0 Client ID** a Google Cloud Console amb l'URL de GitHub Pages als *Orígens autoritzats de JavaScript* i afegeix els correus autoritzats a *Test users*.
4. Obre l'app, ves a **Dades / Sync**, configura el Client ID i l'enllaç/ID del fitxer `discursos_db.json` compartit.
