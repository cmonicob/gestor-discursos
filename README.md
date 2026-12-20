# Gestor de Discursos (PWA)

Aplicació web progressiva (PWA) gratuïta i *local-first* per gestionar la rotació de discursos, discursants, trasllats i suplents. Funciona offline tant a **Windows/Linux/macOS** com a **Android/iOS**, i permet sincronitzar les dades mitjançant un fitxer **JSON a Google Drive** o un **Google Sheet (Excel de Google)**.

## Característiques principals
- **Sense servidor propi:** totes les dades es desen al dispositiu (`localStorage`) i opcionalment al teu propi Google Drive / Google Sheets.
- **Mode Demo i Mode Real separats:** pots provar l'app amb dades d'exemple sense afectar les dades reals.
- **Doble sincronització:** tria entre un fitxer `discursos_db.json` o un full de càlcul de Google Sheets de 5 pestanyes (`sales`, `discursos`, `discursants`, `programacio`, `meta`).
- **Instal·lable com a app:** suport complet PWA amb icones PNG reals (`192x192` i `512x512`).

---

## 1. Configurar Google Cloud (OAuth 2.0) — *cada usuari o equip crea el seu projecte*
Com que és una aplicació pública sense backend, cadascú ha de crear el seu propi projecte gratuït a Google Cloud Console per connectar-se al seu Google Drive / Google Sheets (només es fa un cop):

### Pas 1: Crear el projecte i activar les APIs
1. Entra a [Google Cloud Console](https://console.cloud.google.com/) amb el teu compte de Google.
2. Crea un projecte nou (ex: `Gestor Discursos`).
3. Ves a **APIs i serveis → Biblioteca**, cerca i activa:
   - **Google Drive API**
   - **Google Sheets API** *(si vols fer servir el mode Excel de Google)*

### Pas 2: Configurar la pantalla de consentiment d'OAuth
1. Ves a **Google Auth Platform / Pantalla de consentiment d'OAuth**.
2. Tria tipus **Extern**.
3. Posa un nom d'app (ex: `Gestor Discursos`) i el teu correu com a contacte.
4. A **Públic / Estat de publicació**, tens dues opcions:
   - **Prova (Testing):** afegeix manualment a **Test users** els correus de les persones que s'han de connectar (fins a 100 usuaris, sense avís d'app no verificada).
   - **En producció:** qualsevol persona amb compte de Google podrà connectar-se sense afegir el seu correu a la consola. El primer cop veuran l'avís *«Google no ha verificat aquesta aplicació»* i hauran de prémer **Configuració avançada → Ves a Gestor Discursos (no segur)**.

### Pas 3: Crear el Client ID d'OAuth 2.0
1. Ves a **Credencials → Crear credencials → ID de client d'OAuth**.
2. Tipus d'aplicació: **Aplicació web**.
3. A **Orígens autoritzats de JavaScript**, afegeix l'URL base d'aquesta aplicació desplegada **sense** el nom del repositori ni barra final:
   ```
   https://EL-TEU-USUARI.github.io
   ```
4. Prem **Crear** i copia el **Client ID** generat (`xxxx.apps.googleusercontent.com`).

---

## 2. Connectar l'app amb Google Drive o Google Sheets
1. Obre l'app i ves a **Dades / Sync**.
2. Canvia a **Mode Real (producció)**.
3. Tria el format (**Fitxer JSON** o **Google Sheets**).
4. Enganxa el teu **Client ID** i prem **Desar configuració**.
5. Prem **Connectar Google** i accepta els permisos.
6. Prem **Pujar canvis** (en JSON) o **Crear Google Sheet nou** (en Sheets).
7. Si altres persones han de compartir la mateixa base de dades:
   - Obre el fitxer o Google Sheet creat al teu Google Drive.
   - Comparteix-lo amb els seus correus amb permís d'**Editor**.
   - Passa'ls l'enllaç del fitxer compartit i el **Client ID** perquè el posin a **Dades / Sync** i premin **Baixar canvis**.
