# PROJECT_SPEC — Gestor de Discursos i Rotació (PWA)

## 1. Objectiu
Aplicació web progressiva (PWA), **portable a Windows** i **instal·lable a Android**, *local-first* (instantània i offline) amb sincronització de dades mitjançant un únic fitxer JSON compartible a **Google Drive**.

## 2. Regles de negoci crítiques
1. **Baixes sense perdre historial:** Soft-delete (`actiu: false` i `data_baixa`).
2. **Trasllat fix de sala:** Canvia el `sala_id` actual del discursant conservant la sala històrica a `programacio`.
3. **Filtrat en programar:** Primer es tria el discurs i després només es mostren els discursants actius que el tenen preparat.
4. **Suplents d'urgència:** Discursants propis actius sense cap registre `CONFIRMAT` o `PENDENT` en aquella data.
5. **Google Drive multi-compte:** Scope `drive` i suport per `sharedFileId` / enllaç compartit amb control de conflictes per `modifiedTime`.
