(() => {
  "use strict";

  const STORAGE_KEY_REAL = "gestor_discursos_db_v1";
  const STORAGE_KEY_DEMO = "gestor_discursos_db_demo_v1";
  const MODE_KEY = "gestor_discursos_mode_v1";

  const state = {
    view: "resum",
    mode: "demo",
    db: null,
    filters: {
      progTipus: "TOTS",
      progEstat: "TOTS",
      progCerca: "",
      rotacioCerca: "",
      discCerca: "",
      discFiltre: "TOTS",
      suplentData: todayISO()
    }
  };

  /* -------------------- INSTAL·LACIÓ PWA (ANDROID / CHROME / EDGE) -------------------- */
  let deferredInstallPrompt = null;

  function isStandalone() {
    return window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
  }

  function updateInstallUI() {
    const standalone = isStandalone();
    const canPrompt = Boolean(deferredInstallPrompt) && !standalone;
    const banner = document.getElementById("installBanner");
    const drawerBtn = document.getElementById("btnInstallDrawer");
    if (banner) banner.classList.toggle("hidden", !canPrompt);
    // El botó del menú lateral es mostra sempre que no estigui ja instal·lada com a app
    if (drawerBtn) drawerBtn.classList.toggle("hidden", standalone);
  }

  function openInstallHelpModal() {
    const ua = navigator.userAgent || "";
    const isIOS = /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
    const isAndroid = /Android/i.test(ua);
    let hint = "";
    if (isIOS) {
      hint = "<p>En <strong>iPhone / iPad (Safari)</strong>, prem el botó <strong>Compartir</strong> i tria <strong>Afegir a la pantalla d'inici</strong>.</p>";
    } else if (isAndroid) {
      hint = "<p>En <strong>Android (Chrome)</strong>, prem el menú de tres punts (<strong>⋮</strong>) i selecciona <strong>Instal·lar aplicació</strong> (no 'Afegir a la pantalla d'inici') perquè s'instal·li a la caixa d'aplicacions.</p>";
    } else {
      hint = "<p>En <strong>Windows, macOS o Linux</strong>, prem la icona d'instal·lació a la dreta de la barra d'adreces (Chrome/Edge) o al menú del navegador tria <strong>Instal·lar Gestor de Discursos</strong>.</p>";
    }
    openModal("Instal·lar Gestor de Discursos", `
      ${hint}
      <p class="muted">Un cop instal·lada, s'obrirà en finestra pròpia, tindrà icona a la caixa d'aplicacions / escriptori i funcionarà offline.</p>
      <div class="modal-footer">
        <button class="btn btn-primary" id="btnCloseInstallHelp">Entesos</button>
      </div>
    `, body => {
      body.querySelector("#btnCloseInstallHelp").onclick = closeModal;
    });
  }

  async function triggerInstall() {
    if (isStandalone()) {
      showToast("L'aplicació ja està instal·lada.");
      return;
    }
    if (!deferredInstallPrompt) {
      openInstallHelpModal();
      return;
    }
    deferredInstallPrompt.prompt();
    const { outcome } = await deferredInstallPrompt.userChoice;
    deferredInstallPrompt = null;
    updateInstallUI();
    if (outcome === "accepted") showToast("Aplicació instal·lada correctament!");
  }

  window.addEventListener("beforeinstallprompt", e => {
    e.preventDefault();
    deferredInstallPrompt = e;
    updateInstallUI();
  });

  window.addEventListener("appinstalled", () => {
    deferredInstallPrompt = null;
    updateInstallUI();
    showToast("Aplicació instal·lada!");
  });

  /* -------------------- MENÚ LATERAL / DRAWER MÒBIL -------------------- */
  function openDrawer() {
    document.getElementById("sidebar").classList.add("open");
    document.getElementById("sidebarBackdrop").classList.remove("hidden");
  }

  function closeDrawer() {
    document.getElementById("sidebar").classList.remove("open");
    document.getElementById("sidebarBackdrop").classList.add("hidden");
  }

  /* -------------------- UTILITATS -------------------- */
  function uid(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`;
  }

  function todayISO() {
    const d = new Date();
    return d.toISOString().slice(0, 10);
  }

  function formatDate(iso) {
    if (!iso) return "Mai fet";
    const [y, m, d] = iso.split("-");
    return `${d}/${m}/${y}`;
  }

  function daysSince(iso) {
    if (!iso) return 99999;
    const diff = Date.now() - new Date(iso + "T00:00:00").getTime();
    return Math.floor(diff / 86400000);
  }

  function esc(str) {
    return String(str ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.remove("hidden");
    clearTimeout(showToast._t);
    showToast._t = setTimeout(() => el.classList.add("hidden"), 2600);
  }

  function parseBool(v, fallback = false) {
    if (typeof v === "boolean") return v;
    const s = String(v ?? "").trim().toLowerCase();
    if (s === "true" || s === "1" || s === "si" || s === "sí") return true;
    if (s === "false" || s === "0" || s === "no") return false;
    return fallback;
  }

  /* -------------------- DADES I PERSISTÈNCIA -------------------- */
  function createSeedData() {
    return {
      meta: {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        device_id: "local-pwa"
      },
      sales: [
        { id: "sala_propia", nom: "Sala Central", es_propia: true, activa: true, contacte: "Coordinador local · 600 111 222", notes: "" },
        { id: "sala_nord", nom: "Sala Nord", es_propia: false, activa: true, contacte: "Marc · 600 222 333", notes: "" },
        { id: "sala_sud", nom: "Sala Sud", es_propia: false, activa: true, contacte: "Elena · 600 333 444", notes: "" },
        { id: "sala_oest", nom: "Sala Oest", es_propia: false, activa: true, contacte: "Pere · 600 444 555", notes: "" }
      ],
      discursos: [
        { id: "disc_001", numero: 1, titol: "Coneixeu bé el vostre entorn?", actiu: true },
        { id: "disc_002", numero: 2, titol: "Com mantenir la calma en moments difícils", actiu: true },
        { id: "disc_003", numero: 3, titol: "El valor de la confiança mútua", actiu: true },
        { id: "disc_004", numero: 4, titol: "Aprendre a escoltar de debò", actiu: true },
        { id: "disc_005", numero: 5, titol: "Família i temps de qualitat", actiu: true },
        { id: "disc_006", numero: 6, titol: "Gestionar els canvis inesperats", actiu: true },
        { id: "disc_007", numero: 7, titol: "Esperança davant les adversitats", actiu: true },
        { id: "disc_008", numero: 8, titol: "La importància de l'honestedat", actiu: true },
        { id: "disc_009", numero: 9, titol: "Perseverança en el dia a dia", actiu: true },
        { id: "disc_010", numero: 10, titol: "Construir comunitat", actiu: true }
      ],
      discursants: [
        { id: "pers_01", nom: "Jordi Pujol", telefon: "611 000 001", sala_id: "sala_propia", actiu: true, data_alta: "2024-02-10", data_baixa: null, discursos_ids: ["disc_001", "disc_005"], notes: "Disponible caps de setmana" },
        { id: "pers_02", nom: "Marta Soler", telefon: "611 000 002", sala_id: "sala_propia", actiu: true, data_alta: "2024-05-12", data_baixa: null, discursos_ids: ["disc_002", "disc_006"], notes: "" },
        { id: "pers_03", nom: "Oriol Serra", telefon: "611 000 003", sala_id: "sala_propia", actiu: true, data_alta: "2023-11-01", data_baixa: null, discursos_ids: ["disc_003", "disc_008"], notes: "" },
        { id: "pers_04", nom: "Arnau Vidal", telefon: "622 000 001", sala_id: "sala_nord", actiu: true, data_alta: "2024-01-15", data_baixa: null, discursos_ids: ["disc_001", "disc_004", "disc_009"], notes: "" },
        { id: "pers_05", nom: "Laura Camps", telefon: "622 000 002", sala_id: "sala_nord", actiu: true, data_alta: "2024-03-20", data_baixa: null, discursos_ids: ["disc_002", "disc_007"], notes: "" },
        { id: "pers_06", nom: "Pau Roca", telefon: "633 000 001", sala_id: "sala_sud", actiu: true, data_alta: "2023-09-10", data_baixa: null, discursos_ids: ["disc_003", "disc_005", "disc_010"], notes: "" },
        { id: "pers_07", nom: "Núria Mas", telefon: "644 000 001", sala_id: "sala_oest", actiu: true, data_alta: "2024-06-01", data_baixa: null, discursos_ids: ["disc_006", "disc_008", "disc_009"], notes: "" },
        { id: "pers_08", nom: "Carles Font", telefon: "644 000 002", sala_id: "sala_oest", actiu: false, data_alta: "2022-04-12", data_baixa: "2026-09-01", discursos_ids: ["disc_004"], notes: "Baixa temporal" }
      ],
      programacio: [
        { id: "prog_01", data: "2026-06-14", tipus: "ENTRANT", discursant_id: "pers_04", discurs_id: "disc_001", sala_id: "sala_nord", estat: "CONFIRMAT", notes: "" },
        { id: "prog_02", data: "2026-09-20", tipus: "ENTRANT", discursant_id: "pers_05", discurs_id: "disc_002", sala_id: "sala_nord", estat: "CONFIRMAT", notes: "" },
        { id: "prog_03", data: "2026-11-15", tipus: "ENTRANT", discursant_id: "pers_06", discurs_id: "disc_003", sala_id: "sala_sud", estat: "CONFIRMAT", notes: "" },
        { id: "prog_04", data: "2026-12-20", tipus: "ENTRANT", discursant_id: "pers_07", discurs_id: "disc_008", sala_id: "sala_oest", estat: "CONFIRMAT", notes: "" },
        { id: "prog_05", data: "2026-12-20", tipus: "SORTIDA_PROPIA", discursant_id: "pers_01", discurs_id: "disc_005", sala_id: "sala_sud", estat: "CONFIRMAT", notes: "Surt cap a Sala Sud" },
        { id: "prog_06", data: "2026-12-27", tipus: "ENTRANT", discursant_id: "pers_04", discurs_id: "disc_004", sala_id: "sala_nord", estat: "PENDENT", notes: "Pendent confirmar hora" }
      ]
    };
  }

  function createEmptyData() {
    return {
      meta: {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        device_id: "local-pwa"
      },
      sales: [],
      discursos: [],
      discursants: [],
      programacio: []
    };
  }

  function getActiveStorageKey() {
    return state.mode === "demo" ? STORAGE_KEY_DEMO : STORAGE_KEY_REAL;
  }

  function loadMode() {
    const saved = localStorage.getItem(MODE_KEY);
    if (saved === "real" || saved === "demo") {
      state.mode = saved;
    } else {
      // Si ja hi ha dades reals desades d'una versió anterior, mantenim mode real per seguretat
      state.mode = localStorage.getItem(STORAGE_KEY_REAL) ? "real" : "demo";
    }
  }

  function setMode(newMode) {
    if (newMode !== "demo" && newMode !== "real") return;
    state.mode = newMode;
    localStorage.setItem(MODE_KEY, newMode);
    loadDB();
    render();
    showToast(newMode === "demo" ? "Mode DEMO activat (dades de prova)" : "Mode REAL activat");
  }

  function loadDB() {
    const key = getActiveStorageKey();
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        state.db = JSON.parse(raw);
        return;
      }
    } catch (_) { /* ignore */ }
    state.db = state.mode === "demo" ? createSeedData() : createEmptyData();
    saveDB();
  }

  function saveDB() {
    state.db.meta.updated_at = new Date().toISOString();
    localStorage.setItem(getActiveStorageKey(), JSON.stringify(state.db));
  }

  /* -------------------- HELPERS DE DOMINI -------------------- */
  function getOwnHall() {
    return state.db.sales.find(s => s.es_propia) || state.db.sales[0] || null;
  }

  function getSala(id) {
    return state.db.sales.find(s => s.id === id);
  }

  function getDiscurs(id) {
    return state.db.discursos.find(d => d.id === id);
  }

  function getDiscursant(id) {
    return state.db.discursants.find(p => p.id === id);
  }

  function getLastDoneDate(discursId) {
    const matches = state.db.programacio
      .filter(p => p.tipus === "ENTRANT" && p.discurs_id === discursId && (p.estat === "CONFIRMAT" || p.estat === "SUBSTITUIT"))
      .map(p => p.data)
      .sort()
      .reverse();
    return matches[0] || null;
  }

  function getOwnAvailability(dateISO) {
    const own = getOwnHall();
    if (!own) return { disponibles: [], ocupats: [] };

    const propis = state.db.discursants.filter(p => p.sala_id === own.id && p.actiu);
    const disponibles = [];
    const ocupats = [];

    for (const p of propis) {
      const busy = state.db.programacio.find(
        ev => ev.data === dateISO &&
          ev.discursant_id === p.id &&
          (ev.estat === "CONFIRMAT" || ev.estat === "PENDENT")
      );
      if (busy) {
        const dest = getSala(busy.sala_id)?.nom || "Sala desconeguda";
        const motiu = busy.tipus === "SORTIDA_PROPIA" ? `Sortida a ${dest}` : "Fa discurs a casa";
        ocupats.push({ persona: p, motiu, event: busy });
      } else {
        disponibles.push(p);
      }
    }
    return { disponibles, ocupats };
  }

  function estatBadge(estat) {
    const map = {
      CONFIRMAT: "badge-green",
      PENDENT: "badge-orange",
      SUBSTITUIT: "badge-blue",
      BAIXA: "badge-red"
    };
    return `<span class="badge ${map[estat] || "badge-gray"}">${esc(estat)}</span>`;
  }

  /* -------------------- MODAL -------------------- */
  function openModal(title, html, onReady) {
    document.getElementById("modalTitle").textContent = title;
    document.getElementById("modalBody").innerHTML = html;
    document.getElementById("modalBackdrop").classList.remove("hidden");
    if (onReady) onReady(document.getElementById("modalBody"));
  }

  function closeModal() {
    document.getElementById("modalBackdrop").classList.add("hidden");
  }

  /* -------------------- NAVEGACIÓ -------------------- */
  function setView(view) {
    state.view = view;
    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === view);
    });
    closeDrawer();
    render();
  }

  function render() {
    const own = getOwnHall();
    const isDemo = state.mode === "demo";
    document.getElementById("ownHallBadge").textContent =
      (isDemo ? "[DEMO] " : "") + (own ? `Sala pròpia: ${own.nom}` : "Cap sala pròpia definida");
    const modeBadge = document.getElementById("modeBadge");
    if (modeBadge) {
      modeBadge.classList.toggle("hidden", !isDemo);
    }

    const titles = {
      resum: "Resum i Agenda",
      programacio: "Programació",
      rotacio: "Rotació de Discursos",
      discursants: "Discursants",
      catalegs: "Sales i Discursos",
      dades: "Dades i Sincronització"
    };
    document.getElementById("pageTitle").textContent = titles[state.view];

    const container = document.getElementById("viewContainer");
    const actions = document.getElementById("topbarActions");
    actions.innerHTML = "";

    if (state.view === "resum") renderResum(container, actions);
    else if (state.view === "programacio") renderProgramacio(container, actions);
    else if (state.view === "rotacio") renderRotacio(container, actions);
    else if (state.view === "discursants") renderDiscursants(container, actions);
    else if (state.view === "catalegs") renderCatalegs(container, actions);
    else if (state.view === "dades") renderDades(container, actions);
  }

  /* -------------------- VISTA 1: RESUM -------------------- */
  function renderResum(container, actions) {
    actions.innerHTML = `<button class="btn btn-primary" id="btnQuickAddProg">+ Nova</button>`;
    actions.querySelector("#btnQuickAddProg").onclick = () => openProgModal();

    const today = todayISO();
    const own = getOwnHall();
    const propisActius = state.db.discursants.filter(p => own && p.sala_id === own.id && p.actiu).length;
    const externsActius = state.db.discursants.filter(p => (!own || p.sala_id !== own.id) && p.actiu).length;
    const propers = state.db.programacio
      .filter(p => p.data >= today && p.estat !== "BAIXA")
      .sort((a, b) => a.data.localeCompare(b.data));

    const avail = getOwnAvailability(state.filters.suplentData);

    container.innerHTML = `
      <div class="grid-3">
        <div class="stat-card">
          <div class="stat-label">Propers actes programats</div>
          <div class="stat-value">${propers.length}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Discursants propis actius</div>
          <div class="stat-value">${propisActius}</div>
        </div>
        <div class="stat-card">
          <div class="stat-label">Discursants externs actius</div>
          <div class="stat-value">${externsActius}</div>
        </div>
      </div>

      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">Propers discursos</h3>
          ${propers.length === 0 ? `<div class="empty">Cap programació futura.</div>` : `
            <div class="table-wrap">
              <table>
                <thead><tr><th>Data</th><th>Tipus</th><th>Discursant / Discurs</th><th>Estat</th></tr></thead>
                <tbody>
                  ${propers.slice(0, 8).map(ev => {
                    const p = getDiscursant(ev.discursant_id);
                    const d = getDiscurs(ev.discurs_id);
                    const s = getSala(ev.sala_id);
                    return `<tr>
                      <td><strong>${formatDate(ev.data)}</strong></td>
                      <td><span class="badge ${ev.tipus === "ENTRANT" ? "badge-blue" : "badge-orange"}">${ev.tipus === "ENTRANT" ? "Entrant" : "Sortida"}</span></td>
                      <td>
                        <div><strong>${esc(p?.nom || "—")}</strong> <span class="muted">(${esc(s?.nom || "—")})</span></div>
                        <div class="muted">${d ? `#${d.numero} · ${esc(d.titol)}` : "—"}</div>
                      </td>
                      <td>${estatBadge(ev.estat)}</td>
                    </tr>`;
                  }).join("")}
                </tbody>
              </table>
            </div>
          `}
        </div>

        <div class="card">
          <h3 class="card-title">
            <span>Suplents propis disponibles</span>
            <input type="date" class="input" id="suplentDateInput" value="${esc(state.filters.suplentData)}" />
          </h3>
          <p class="muted" style="margin-top:0">Estat per al dia <strong>${formatDate(state.filters.suplentData)}</strong>:</p>
          <div>
            <div style="font-size:12px;font-weight:700;color:var(--green);margin-bottom:6px">Disponibles (${avail.disponibles.length})</div>
            ${avail.disponibles.length === 0 ? `<div class="muted">Cap discursant propi lliure en aquesta data.</div>` : `
              <div class="chip-list" style="margin-bottom:12px">
                ${avail.disponibles.map(p => `<span class="badge badge-green">${esc(p.nom)}</span>`).join("")}
              </div>
            `}
            <div style="font-size:12px;font-weight:700;color:var(--red);margin-bottom:6px">Ocupats (${avail.ocupats.length})</div>
            ${avail.ocupats.length === 0 ? `<div class="muted">Cap discursant propi ocupat.</div>` : `
              <div class="chip-list">
                ${avail.ocupats.map(o => `<span class="badge badge-red">${esc(o.persona.nom)} — ${esc(o.motiu)}</span>`).join("")}
              </div>
            `}
          </div>
        </div>
      </div>
    `;

    container.querySelector("#suplentDateInput").onchange = e => {
      state.filters.suplentData = e.target.value || todayISO();
      render();
    };
  }

  /* -------------------- VISTA 2: PROGRAMACIÓ -------------------- */
  function renderProgramacio(container, actions) {
    actions.innerHTML = `<button class="btn btn-primary" id="btnAddProg">+ Afegir</button>`;
    actions.querySelector("#btnAddProg").onclick = () => openProgModal();

    const f = state.filters;
    const rows = state.db.programacio
      .filter(ev => {
        if (f.progTipus !== "TOTS" && ev.tipus !== f.progTipus) return false;
        if (f.progEstat !== "TOTS" && ev.estat !== f.progEstat) return false;
        if (f.progCerca.trim()) {
          const q = f.progCerca.toLowerCase();
          const p = getDiscursant(ev.discursant_id)?.nom.toLowerCase() || "";
          const d = getDiscurs(ev.discurs_id);
          const dText = d ? `${d.numero} ${d.titol}`.toLowerCase() : "";
          const s = getSala(ev.sala_id)?.nom.toLowerCase() || "";
          if (!p.includes(q) && !dText.includes(q) && !s.includes(q) && !ev.data.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => b.data.localeCompare(a.data));

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <input id="progSearch" class="input search-input" placeholder="Cercar per nom, discurs, sala o data..." value="${esc(f.progCerca)}" />
          <select id="progTipus" class="select">
            <option value="TOTS" ${f.progTipus === "TOTS" ? "selected" : ""}>Tots els tipus</option>
            <option value="ENTRANT" ${f.progTipus === "ENTRANT" ? "selected" : ""}>Entrants</option>
            <option value="SORTIDA_PROPIA" ${f.progTipus === "SORTIDA_PROPIA" ? "selected" : ""}>Sortides pròpies</option>
          </select>
          <select id="progEstat" class="select">
            <option value="TOTS" ${f.progEstat === "TOTS" ? "selected" : ""}>Tots els estats</option>
            <option value="CONFIRMAT" ${f.progEstat === "CONFIRMAT" ? "selected" : ""}>Confirmat</option>
            <option value="PENDENT" ${f.progEstat === "PENDENT" ? "selected" : ""}>Pendent</option>
            <option value="SUBSTITUIT" ${f.progEstat === "SUBSTITUIT" ? "selected" : ""}>Substituït</option>
            <option value="BAIXA" ${f.progEstat === "BAIXA" ? "selected" : ""}>Baixa</option>
          </select>
        </div>

        ${rows.length === 0 ? `<div class="empty">No hi ha registres amb aquests filtres.</div>` : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Data</th><th>Tipus</th><th>Discursant</th><th>Sala (històrica)</th><th>Discurs</th><th>Estat</th><th>Accions</th></tr>
              </thead>
              <tbody>
                ${rows.map(ev => {
                  const p = getDiscursant(ev.discursant_id);
                  const s = getSala(ev.sala_id);
                  const d = getDiscurs(ev.discurs_id);
                  return `<tr>
                    <td><strong>${formatDate(ev.data)}</strong></td>
                    <td><span class="badge ${ev.tipus === "ENTRANT" ? "badge-blue" : "badge-orange"}">${ev.tipus === "ENTRANT" ? "Entrant" : "Sortida"}</span></td>
                    <td>${esc(p?.nom || "—")}</td>
                    <td>${esc(s?.nom || "—")}</td>
                    <td>${d ? `#${d.numero} · ${esc(d.titol)}` : "—"}</td>
                    <td>${estatBadge(ev.estat)}</td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" data-edit-prog="${ev.id}">Editar</button>
                      ${ev.estat !== "BAIXA" ? `<button class="btn btn-sm btn-danger" data-sub-prog="${ev.id}">Substituir</button>` : ""}
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    container.querySelector("#progSearch").oninput = e => {
      state.filters.progCerca = e.target.value;
      render();
      const el = document.getElementById("progSearch");
      el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
    container.querySelector("#progTipus").onchange = e => { state.filters.progTipus = e.target.value; render(); };
    container.querySelector("#progEstat").onchange = e => { state.filters.progEstat = e.target.value; render(); };
    container.querySelectorAll("[data-edit-prog]").forEach(b => b.onclick = () => openProgModal(b.dataset.editProg));
    container.querySelectorAll("[data-sub-prog]").forEach(b => b.onclick = () => openSubstituteModal(b.dataset.subProg));
  }

  function openProgModal(id = null) {
    const existing = id ? state.db.programacio.find(x => x.id === id) : null;
    const own = getOwnHall();
    const defaultDiscursId = existing?.discurs_id || state.db.discursos.find(d => d.actiu)?.id || state.db.discursos[0]?.id || "";
    const ev = existing || {
      data: todayISO(),
      tipus: "ENTRANT",
      discursant_id: "",
      discurs_id: defaultDiscursId,
      sala_id: state.db.sales.find(s => !s.es_propia)?.id || state.db.sales[0]?.id || "",
      estat: "CONFIRMAT",
      notes: ""
    };

    const html = `
      <form id="progForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Data</label>
            <input type="date" name="data" class="input" required value="${esc(ev.data)}" />
          </div>
          <div class="form-group">
            <label>Tipus</label>
            <select name="tipus" id="progModalTipus" class="select">
              <option value="ENTRANT" ${ev.tipus === "ENTRANT" ? "selected" : ""}>Entrant (ve a la nostra sala)</option>
              <option value="SORTIDA_PROPIA" ${ev.tipus === "SORTIDA_PROPIA" ? "selected" : ""}>Sortida pròpia (marxa fora)</option>
            </select>
          </div>
          <div class="form-group form-full">
            <label>1. Discurs</label>
            <select name="discurs_id" id="progModalDiscurs" class="select" required>
              ${[...state.db.discursos]
                .filter(d => d.actiu || d.id === ev.discurs_id)
                .sort((a, b) => a.numero - b.numero)
                .map(d => {
                  const last = getLastDoneDate(d.id);
                  const lastTxt = last ? ` · últim: ${formatDate(last)}` : " · Mai fet";
                  return `<option value="${d.id}" ${d.id === ev.discurs_id ? "selected" : ""}>#${d.numero} — ${esc(d.titol)}${lastTxt}</option>`;
                }).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>2. Discursant (filtrat pel discurs)</label>
            <select name="discursant_id" id="progModalDiscursant" class="select" required></select>
            <div class="muted" id="progModalSpeakerHint" style="font-size:11.5px;margin-top:2px"></div>
          </div>
          <div class="form-group">
            <label id="progModalSalaLabel">Sala</label>
            <select name="sala_id" id="progModalSala" class="select" required>
              ${state.db.sales.map(s => `<option value="${s.id}" ${s.id === ev.sala_id ? "selected" : ""}>${esc(s.nom)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Estat</label>
            <select name="estat" class="select">
              <option value="CONFIRMAT" ${ev.estat === "CONFIRMAT" ? "selected" : ""}>CONFIRMAT</option>
              <option value="PENDENT" ${ev.estat === "PENDENT" ? "selected" : ""}>PENDENT</option>
              <option value="SUBSTITUIT" ${ev.estat === "SUBSTITUIT" ? "selected" : ""}>SUBSTITUIT</option>
              <option value="BAIXA" ${ev.estat === "BAIXA" ? "selected" : ""}>BAIXA</option>
            </select>
          </div>
          <div class="form-group">
            <label>Notes</label>
            <input type="text" name="notes" class="input" value="${esc(ev.notes || "")}" />
          </div>
        </div>
        <div class="modal-footer">
          ${existing ? `<button type="button" class="btn btn-danger" id="btnDelProg" style="margin-right:auto">Eliminar</button>` : ""}
          <button type="button" class="btn" id="btnCancel">Cancel·lar</button>
          <button type="submit" class="btn btn-primary" id="btnSaveProg">Desar</button>
        </div>
      </form>
    `;

    openModal(existing ? "Editar programació" : "Nova programació", html, body => {
      const selTipus = body.querySelector("#progModalTipus");
      const selDiscurs = body.querySelector("#progModalDiscurs");
      const selDiscursant = body.querySelector("#progModalDiscursant");
      const selSala = body.querySelector("#progModalSala");
      const salaLabel = body.querySelector("#progModalSalaLabel");
      const hint = body.querySelector("#progModalSpeakerHint");
      const btnSave = body.querySelector("#btnSaveProg");

      function updateSpeakers(preferredId = null) {
        const tipus = selTipus.value;
        const discursId = selDiscurs.value;
        const currentSelected = preferredId ?? selDiscursant.value;

        salaLabel.textContent = tipus === "ENTRANT" ? "Sala d'origen" : "Sala de destí";

        const filtered = state.db.discursants.filter(p => {
          if (existing && p.id === existing.discursant_id && discursId === existing.discurs_id) return true;
          if (!p.actiu) return false;
          if (!p.discursos_ids.includes(discursId)) return false;
          if (own) {
            return tipus === "ENTRANT" ? p.sala_id !== own.id : p.sala_id === own.id;
          }
          return true;
        });

        if (filtered.length === 0) {
          selDiscursant.innerHTML = `<option value="">— Cap discursant disponible —</option>`;
          selDiscursant.disabled = true;
          btnSave.disabled = true;
          hint.textContent = tipus === "ENTRANT"
            ? "Cap discursant extern actiu té aquest discurs preparat."
            : "Cap discursant propi actiu té aquest discurs preparat.";
          if (tipus === "ENTRANT") {
            selSala.innerHTML = `<option value="">— Sense sala d'origen —</option>`;
            selSala.disabled = true;
          } else {
            syncSalaFromSpeaker();
          }
        } else {
          selDiscursant.disabled = false;
          btnSave.disabled = false;
          selDiscursant.innerHTML = filtered.map(p => {
            const s = getSala(p.sala_id)?.nom || "";
            const tag = p.actiu ? "" : " [BAIXA]";
            return `<option value="${p.id}" ${p.id === currentSelected ? "selected" : ""}>${esc(p.nom)} (${esc(s)})${tag}</option>`;
          }).join("");
          hint.textContent = `${filtered.length} discursant(s) disponible(s) per a aquest discurs.`;
          syncSalaFromSpeaker();
        }
      }

      function syncSalaFromSpeaker() {
        if (selTipus.value === "ENTRANT") {
          const speaker = getDiscursant(selDiscursant.value);
          if (speaker && speaker.sala_id) {
            const originSala = getSala(speaker.sala_id);
            selSala.innerHTML = `<option value="${esc(speaker.sala_id)}">${esc(originSala?.nom || speaker.sala_id)}</option>`;
            selSala.value = speaker.sala_id;
            selSala.disabled = true;
          } else {
            selSala.innerHTML = `<option value="">— Sense sala d'origen —</option>`;
            selSala.disabled = true;
          }
        } else {
          const currentSalaVal = selSala.value || ev.sala_id;
          const destSales = state.db.sales.filter(s => !own || s.id !== own.id || (existing && s.id === existing.sala_id));
          selSala.disabled = false;
          selSala.innerHTML = destSales.map(s => `<option value="${s.id}" ${s.id === currentSalaVal ? "selected" : ""}>${esc(s.nom)}</option>`).join("");
          if (!selSala.value && destSales[0]) {
            selSala.value = destSales[0].id;
          }
        }
      }

      selTipus.onchange = () => updateSpeakers();
      selDiscurs.onchange = () => updateSpeakers();
      selDiscursant.onchange = () => syncSalaFromSpeaker();

      updateSpeakers(ev.discursant_id);

      body.querySelector("#btnCancel").onclick = closeModal;
      const del = body.querySelector("#btnDelProg");
      if (del) {
        del.onclick = () => {
          if (confirm("Vols eliminar aquest registre de programació?")) {
            state.db.programacio = state.db.programacio.filter(x => x.id !== existing.id);
            saveDB(); closeModal(); render(); showToast("Registre eliminat");
          }
        };
      }
      body.querySelector("#progForm").onsubmit = e => {
        e.preventDefault();
        if (!selDiscursant.value) return;
        const fd = new FormData(e.target);
        const obj = {
          id: existing ? existing.id : uid("prog"),
          data: fd.get("data"),
          tipus: fd.get("tipus"),
          discursant_id: selDiscursant.value,
          sala_id: selTipus.value === "ENTRANT"
            ? (getDiscursant(selDiscursant.value)?.sala_id || selSala.value)
            : selSala.value,
          discurs_id: selDiscurs.value,
          estat: fd.get("estat"),
          notes: fd.get("notes").trim()
        };
        if (existing) {
          Object.assign(existing, obj);
        } else {
          state.db.programacio.push(obj);
        }
        saveDB(); closeModal(); render(); showToast("Programació desada");
      };
    });
  }

  function openSubstituteModal(progId) {
    const ev = state.db.programacio.find(x => x.id === progId);
    if (!ev) return;
    const avail = getOwnAvailability(ev.data);
    const own = getOwnHall();

    const html = `
      <p class="muted" style="margin-top:0">Data: <strong>${formatDate(ev.data)}</strong>. Selecciona un discursant propi disponible per substituir <strong>${esc(getDiscursant(ev.discursant_id)?.nom || "")}</strong>:</p>
      ${avail.disponibles.length === 0 ? `<div class="empty">No hi ha discursants propis disponibles en aquesta data.</div>` : `
        <div style="display:flex;flex-direction:column;gap:8px">
          ${avail.disponibles.map(p => `
            <div style="display:flex;justify-content:space-between;align-items:center;border:1px solid var(--border);border-radius:8px;padding:10px 12px">
              <div>
                <strong>${esc(p.nom)}</strong>
                <div class="muted">${p.discursos_ids.length} discurs(os) preparat(s)</div>
              </div>
              <button class="btn btn-sm btn-primary" data-pick-sub="${p.id}">Assignar suplent</button>
            </div>
          `).join("")}
        </div>
      `}
      <div class="modal-footer">
        <button class="btn btn-danger" id="btnOnlyBaixa" style="margin-right:auto">Només marcar BAIXA</button>
        <button class="btn" id="btnCancel">Tancar</button>
      </div>
    `;

    openModal("Substitució ràpida", html, body => {
      body.querySelector("#btnCancel").onclick = closeModal;
      body.querySelector("#btnOnlyBaixa").onclick = () => {
        ev.estat = "BAIXA";
        saveDB(); closeModal(); render(); showToast("Marcat com a BAIXA");
      };
      body.querySelectorAll("[data-pick-sub]").forEach(btn => {
        btn.onclick = () => {
          const sub = getDiscursant(btn.dataset.pickSub);
          ev.estat = "BAIXA";
          ev.notes = (ev.notes ? ev.notes + " · " : "") + `Substituït per ${sub.nom}`;
          state.db.programacio.push({
            id: uid("prog"),
            data: ev.data,
            tipus: ev.tipus,
            discursant_id: sub.id,
            discurs_id: sub.discursos_ids[0] || ev.discurs_id,
            sala_id: own ? own.id : ev.sala_id,
            estat: "SUBSTITUIT",
            notes: `Suplència de ${getDiscursant(ev.discursant_id)?.nom || ""}`
          });
          saveDB(); closeModal(); render(); showToast(`${sub.nom} assignat com a suplent`);
        };
      });
    });
  }

  /* -------------------- VISTA 3: ROTACIÓ -------------------- */
  function renderRotacio(container) {
    const own = getOwnHall();
    const q = state.filters.rotacioCerca.toLowerCase().trim();

    const items = state.db.discursos
      .filter(d => d.actiu)
      .map(d => {
        const lastDate = getLastDoneDate(d.id);
        const days = daysSince(lastDate);
        const speakers = state.db.discursants.filter(
          p => p.actiu && (!own || p.sala_id !== own.id) && p.discursos_ids.includes(d.id)
        );
        return { d, lastDate, days, speakers };
      })
      .filter(it => !q || `${it.d.numero} ${it.d.titol}`.toLowerCase().includes(q) || it.speakers.some(p => p.nom.toLowerCase().includes(q)))
      .sort((a, b) => b.days - a.days);

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <input id="rotSearch" class="input search-input" placeholder="Cercar discurs o discursant..." value="${esc(state.filters.rotacioCerca)}" />
        </div>
        <div class="table-wrap">
          <table>
            <thead>
              <tr><th>Discurs</th><th>Últim cop fet</th><th>Discursants externs disponibles</th></tr>
            </thead>
            <tbody>
              ${items.map(it => {
                const badgeCls = !it.lastDate || it.days > 180 ? "badge-orange" : "badge-green";
                const info = !it.lastDate ? "Mai fet" : `${formatDate(it.lastDate)} (${it.days} dies)`;
                return `<tr>
                  <td><strong>#${it.d.numero}</strong> · ${esc(it.d.titol)}</td>
                  <td><span class="badge ${badgeCls}">${info}</span></td>
                  <td>
                    ${it.speakers.length === 0
                      ? `<span class="muted">Cap extern actiu el té preparat</span>`
                      : `<div class="chip-list">${it.speakers.map(p => `<span class="chip">${esc(p.nom)} <span class="muted">(${esc(getSala(p.sala_id)?.nom || "")})</span></span>`).join("")}</div>`}
                  </td>
                </tr>`;
              }).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector("#rotSearch").oninput = e => {
      state.filters.rotacioCerca = e.target.value;
      render();
      const el = document.getElementById("rotSearch");
      el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
  }

  /* -------------------- VISTA 4: DISCURSANTS -------------------- */
  function renderDiscursants(container, actions) {
    actions.innerHTML = `<button class="btn btn-primary" id="btnAddPers">+ Nou</button>`;
    actions.querySelector("#btnAddPers").onclick = () => openDiscursantModal();

    const own = getOwnHall();
    const f = state.filters;
    const q = f.discCerca.toLowerCase().trim();

    const rows = state.db.discursants.filter(p => {
      if (f.discFiltre === "PROPIS" && (!own || p.sala_id !== own.id || !p.actiu)) return false;
      if (f.discFiltre === "EXTERNS" && ((own && p.sala_id === own.id) || !p.actiu)) return false;
      if (f.discFiltre === "BAIXA" && p.actiu) return false;
      if (q) {
        const s = getSala(p.sala_id)?.nom.toLowerCase() || "";
        if (!p.nom.toLowerCase().includes(q) && !s.includes(q)) return false;
      }
      return true;
    });

    container.innerHTML = `
      <div class="card">
        <div class="toolbar">
          <input id="discSearch" class="input search-input" placeholder="Cercar discursant o sala..." value="${esc(f.discCerca)}" />
          <select id="discFiltre" class="select">
            <option value="TOTS" ${f.discFiltre === "TOTS" ? "selected" : ""}>Tots</option>
            <option value="PROPIS" ${f.discFiltre === "PROPIS" ? "selected" : ""}>Propis (actius)</option>
            <option value="EXTERNS" ${f.discFiltre === "EXTERNS" ? "selected" : ""}>Externs (actius)</option>
            <option value="BAIXA" ${f.discFiltre === "BAIXA" ? "selected" : ""}>De baixa</option>
          </select>
        </div>

        ${rows.length === 0 ? `<div class="empty">Cap discursant coincideix amb el filtre.</div>` : `
          <div class="table-wrap">
            <table>
              <thead>
                <tr><th>Nom</th><th>Sala actual</th><th>Estat</th><th>Discursos</th><th>Accions</th></tr>
              </thead>
              <tbody>
                ${rows.map(p => {
                  const s = getSala(p.sala_id);
                  const isOwn = own && p.sala_id === own.id;
                  return `<tr>
                    <td>
                      <strong>${esc(p.nom)}</strong>
                      ${p.telefon ? `<div class="muted">${esc(p.telefon)}</div>` : ""}
                    </td>
                    <td><span class="badge ${isOwn ? "badge-blue" : "badge-gray"}">${esc(s?.nom || "—")}</span></td>
                    <td>${p.actiu ? `<span class="badge badge-green">Actiu</span>` : `<span class="badge badge-red">Baixa ${p.data_baixa ? formatDate(p.data_baixa) : ""}</span>`}</td>
                    <td>
                      <div class="chip-list">
                        ${p.discursos_ids.map(id => {
                          const d = getDiscurs(id);
                          return d ? `<span class="chip">#${d.numero}</span>` : "";
                        }).join("") || `<span class="muted">—</span>`}
                      </div>
                    </td>
                    <td class="actions-cell">
                      <button class="btn btn-sm" data-edit-pers="${p.id}">Editar</button>
                      <button class="btn btn-sm btn-blue" data-move-pers="${p.id}">Traslladar</button>
                    </td>
                  </tr>`;
                }).join("")}
              </tbody>
            </table>
          </div>
        `}
      </div>
    `;

    container.querySelector("#discSearch").oninput = e => {
      state.filters.discCerca = e.target.value;
      render();
      const el = document.getElementById("discSearch");
      el.focus(); el.setSelectionRange(el.value.length, el.value.length);
    };
    container.querySelector("#discFiltre").onchange = e => { state.filters.discFiltre = e.target.value; render(); };
    container.querySelectorAll("[data-edit-pers]").forEach(b => b.onclick = () => openDiscursantModal(b.dataset.editPers));
    container.querySelectorAll("[data-move-pers]").forEach(b => b.onclick = () => openTransferModal(b.dataset.movePers));
  }

  function openDiscursantModal(id = null) {
    const existing = id ? getDiscursant(id) : null;
    const p = existing || {
      nom: "", telefon: "", sala_id: state.db.sales[0]?.id || "",
      actiu: true, data_alta: todayISO(), data_baixa: null, discursos_ids: [], notes: ""
    };

    const html = `
      <form id="persForm">
        <div class="form-grid">
          <div class="form-group">
            <label>Nom i cognoms</label>
            <input type="text" name="nom" class="input" required value="${esc(p.nom)}" />
          </div>
          <div class="form-group">
            <label>Telèfon</label>
            <input type="text" name="telefon" class="input" value="${esc(p.telefon || "")}" />
          </div>
          <div class="form-group">
            <label>Sala actual</label>
            <select name="sala_id" class="select" required>
              ${state.db.sales.map(s => `<option value="${s.id}" ${s.id === p.sala_id ? "selected" : ""}>${esc(s.nom)}</option>`).join("")}
            </select>
          </div>
          <div class="form-group">
            <label>Estat</label>
            <select name="actiu" class="select">
              <option value="true" ${p.actiu ? "selected" : ""}>Actiu</option>
              <option value="false" ${!p.actiu ? "selected" : ""}>De baixa (conserva historial)</option>
            </select>
          </div>
          <div class="form-group form-full">
            <label>Discursos que té preparats</label>
            <div class="checkbox-list">
              ${state.db.discursos.map(d => `
                <label class="checkbox-item">
                  <input type="checkbox" name="discursos_ids" value="${d.id}" ${p.discursos_ids.includes(d.id) ? "checked" : ""} />
                  <span>#${d.numero} · ${esc(d.titol)}</span>
                </label>
              `).join("")}
            </div>
          </div>
          <div class="form-group form-full">
            <label>Notes</label>
            <input type="text" name="notes" class="input" value="${esc(p.notes || "")}" />
          </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btnCancel">Cancel·lar</button>
          <button type="submit" class="btn btn-primary">Desar</button>
        </div>
      </form>
    `;

    openModal(existing ? "Editar discursant" : "Nou discursant", html, body => {
      body.querySelector("#btnCancel").onclick = closeModal;
      body.querySelector("#persForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const actiu = fd.get("actiu") === "true";
        const obj = {
          id: existing ? existing.id : uid("pers"),
          nom: fd.get("nom").trim(),
          telefon: fd.get("telefon").trim(),
          sala_id: fd.get("sala_id"),
          actiu,
          data_alta: p.data_alta || todayISO(),
          data_baixa: actiu ? null : (p.data_baixa || todayISO()),
          discursos_ids: fd.getAll("discursos_ids"),
          notes: fd.get("notes").trim()
        };
        if (existing) Object.assign(existing, obj);
        else state.db.discursants.push(obj);
        saveDB(); closeModal(); render(); showToast("Discursant desat");
      };
    });
  }

  function openTransferModal(id) {
    const p = getDiscursant(id);
    if (!p) return;
    const html = `
      <p class="muted" style="margin-top:0">Traslladar <strong>${esc(p.nom)}</strong> des de <strong>${esc(getSala(p.sala_id)?.nom || "")}</strong>. Els discursos ja fets conservaran la sala històrica.</p>
      <form id="moveForm">
        <div class="form-group">
          <label>Nova sala fixa</label>
          <select name="sala_id" class="select" required>
            ${state.db.sales.filter(s => s.id !== p.sala_id).map(s => `<option value="${s.id}">${esc(s.nom)}</option>`).join("")}
          </select>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btnCancel">Cancel·lar</button>
          <button type="submit" class="btn btn-primary">Confirmar trasllat</button>
        </div>
      </form>
    `;
    openModal("Trasllat de sala", html, body => {
      body.querySelector("#btnCancel").onclick = closeModal;
      body.querySelector("#moveForm").onsubmit = e => {
        e.preventDefault();
        const newSalaId = new FormData(e.target).get("sala_id");
        p.sala_id = newSalaId;
        saveDB(); closeModal(); render(); showToast(`Traslladat a ${getSala(newSalaId)?.nom}`);
      };
    });
  }

  /* -------------------- VISTA 5: SALES I DISCURSOS -------------------- */
  function renderCatalegs(container) {
    container.innerHTML = `
      <div class="grid-2">
        <div class="card">
          <h3 class="card-title">
            <span>Sales</span>
            <button class="btn btn-sm btn-primary" id="btnAddSala">+ Afegir sala</button>
          </h3>
          <table>
            <thead><tr><th>Nom</th><th>Tipus</th><th>Contacte</th><th></th></tr></thead>
            <tbody>
              ${state.db.sales.map(s => `
                <tr>
                  <td><strong>${esc(s.nom)}</strong> ${s.activa ? "" : `<span class="badge badge-red">Baixa</span>`}</td>
                  <td>${s.es_propia ? `<span class="badge badge-blue">Pròpia</span>` : `<span class="badge badge-gray">Veïna</span>`}</td>
                  <td class="muted">${esc(s.contacte || "—")}</td>
                  <td><button class="btn btn-sm" data-edit-sala="${s.id}">Editar</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>

        <div class="card">
          <h3 class="card-title">
            <span>Catàleg de discursos</span>
            <button class="btn btn-sm btn-primary" id="btnAddDisc">+ Afegir discurs</button>
          </h3>
          <table>
            <thead><tr><th>Núm.</th><th>Títol</th><th>Estat</th><th></th></tr></thead>
            <tbody>
              ${[...state.db.discursos].sort((a, b) => a.numero - b.numero).map(d => `
                <tr>
                  <td><strong>#${d.numero}</strong></td>
                  <td>${esc(d.titol)}</td>
                  <td>${d.actiu ? `<span class="badge badge-green">Actiu</span>` : `<span class="badge badge-red">Baixa</span>`}</td>
                  <td><button class="btn btn-sm" data-edit-disc="${d.id}">Editar</button></td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.querySelector("#btnAddSala").onclick = () => openSalaModal();
    container.querySelector("#btnAddDisc").onclick = () => openDiscursModal();
    container.querySelectorAll("[data-edit-sala]").forEach(b => b.onclick = () => openSalaModal(b.dataset.editSala));
    container.querySelectorAll("[data-edit-disc]").forEach(b => b.onclick = () => openDiscursModal(b.dataset.editDisc));
  }

  function openSalaModal(id = null) {
    const existing = id ? getSala(id) : null;
    const s = existing || { nom: "", es_propia: false, activa: true, contacte: "", notes: "" };
    openModal(existing ? "Editar sala" : "Nova sala", `
      <form id="salaForm">
        <div class="form-group"><label>Nom</label><input name="nom" class="input" required value="${esc(s.nom)}" /></div>
        <div class="form-group"><label>Contacte</label><input name="contacte" class="input" value="${esc(s.contacte || "")}" /></div>
        <div class="form-group">
          <label class="checkbox-item"><input type="checkbox" name="es_propia" ${s.es_propia ? "checked" : ""} /> És la nostra sala pròpia</label>
        </div>
        <div class="form-group">
          <label class="checkbox-item"><input type="checkbox" name="activa" ${s.activa ? "checked" : ""} /> Activa</label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btnCancel">Cancel·lar</button>
          <button type="submit" class="btn btn-primary">Desar</button>
        </div>
      </form>
    `, body => {
      body.querySelector("#btnCancel").onclick = closeModal;
      body.querySelector("#salaForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const esPropia = fd.get("es_propia") === "on";
        if (esPropia) state.db.sales.forEach(x => x.es_propia = false);
        const obj = {
          id: existing ? existing.id : uid("sala"),
          nom: fd.get("nom").trim(),
          contacte: fd.get("contacte").trim(),
          es_propia: esPropia,
          activa: fd.get("activa") === "on",
          notes: s.notes || ""
        };
        if (existing) Object.assign(existing, obj);
        else state.db.sales.push(obj);
        saveDB(); closeModal(); render(); showToast("Sala desada");
      };
    });
  }

  function openDiscursModal(id = null) {
    const existing = id ? getDiscurs(id) : null;
    const d = existing || { numero: state.db.discursos.length + 1, titol: "", actiu: true };
    openModal(existing ? "Editar discurs" : "Nou discurs", `
      <form id="discForm">
        <div class="form-group"><label>Número</label><input type="number" name="numero" class="input" required value="${esc(d.numero)}" /></div>
        <div class="form-group"><label>Títol</label><input type="text" name="titol" class="input" required value="${esc(d.titol)}" /></div>
        <div class="form-group">
          <label class="checkbox-item"><input type="checkbox" name="actiu" ${d.actiu ? "checked" : ""} /> Actiu</label>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn" id="btnCancel">Cancel·lar</button>
          <button type="submit" class="btn btn-primary">Desar</button>
        </div>
      </form>
    `, body => {
      body.querySelector("#btnCancel").onclick = closeModal;
      body.querySelector("#discForm").onsubmit = e => {
        e.preventDefault();
        const fd = new FormData(e.target);
        const obj = {
          id: existing ? existing.id : uid("disc"),
          numero: Number(fd.get("numero")),
          titol: fd.get("titol").trim(),
          actiu: fd.get("actiu") === "on"
        };
        if (existing) Object.assign(existing, obj);
        else state.db.discursos.push(obj);
        saveDB(); closeModal(); render(); showToast("Discurs desat");
      };
    });
  }

  /* -------------------- SINCRONITZACIÓ GOOGLE DRIVE (JSON) + GOOGLE SHEETS -------------------- */
  const DRIVE_CFG_KEY = "gestor_discursos_gdrive_cfg_v1";
  const DRIVE_FILE_NAME = "discursos_db.json";
  const SHEET_DEFAULT_TITLE = "Gestor de Discursos BD";
  const SHEET_TABS = ["sales", "discursos", "discursants", "programacio", "meta"];
  // Scopes per poder compartir tant fitxers JSON de Drive com fulls de càlcul de Google Sheets entre comptes
  const DRIVE_SCOPE = "https://www.googleapis.com/auth/drive https://www.googleapis.com/auth/spreadsheets";

  let gdriveToken = null;
  let gdriveTokenClient = null;

  function loadDriveCfg() {
    try {
      const parsed = JSON.parse(localStorage.getItem(DRIVE_CFG_KEY)) || {};
      return {
        backend: parsed.backend === "sheets" ? "sheets" : "json",
        clientId: parsed.clientId || "",
        sharedFileId: parsed.sharedFileId || "",
        spreadsheetId: parsed.spreadsheetId || "",
        fileId: parsed.fileId || null,
        lastSyncRemoteTime: parsed.lastSyncRemoteTime || null,
        lastSyncLocalAt: parsed.lastSyncLocalAt || null
      };
    } catch (_) {
      return {
        backend: "json",
        clientId: "",
        sharedFileId: "",
        spreadsheetId: "",
        fileId: null,
        lastSyncRemoteTime: null,
        lastSyncLocalAt: null
      };
    }
  }

  function saveDriveCfg(cfg) {
    localStorage.setItem(DRIVE_CFG_KEY, JSON.stringify(cfg));
  }

  function extractDriveFileId(input) {
    const val = (input || "").trim();
    if (!val) return "";
    const matchPath = val.match(/\/d\/([a-zA-Z0-9_-]+)/);
    if (matchPath) return matchPath[1];
    const matchQuery = val.match(/[?&]id=([a-zA-Z0-9_-]+)/);
    if (matchQuery) return matchQuery[1];
    return val;
  }

  function setDriveStatus(msg, isError = false) {
    const el = document.getElementById("driveStatus");
    if (!el) return;
    el.textContent = msg;
    el.style.color = isError ? "var(--red)" : "var(--muted)";
  }

  function ensureGoogleAuth() {
    return new Promise((resolve, reject) => {
      const cfg = loadDriveCfg();
      if (!cfg.clientId.trim()) {
        reject(new Error("Introdueix primer el Client ID d'OAuth 2.0."));
        return;
      }
      if (gdriveToken) {
        resolve(gdriveToken);
        return;
      }
      if (!window.google || !google.accounts || !google.accounts.oauth2) {
        reject(new Error("No s'ha pogut carregar Google Identity Services (cal connexió a internet)."));
        return;
      }
      gdriveTokenClient = google.accounts.oauth2.initTokenClient({
        client_id: cfg.clientId.trim(),
        scope: DRIVE_SCOPE,
        callback: resp => {
          if (resp.error) reject(new Error(resp.error));
          else {
            gdriveToken = resp.access_token;
            resolve(gdriveToken);
          }
        }
      });
      gdriveTokenClient.requestAccessToken({ prompt: "consent" });
    });
  }

  async function driveGetMeta(token, fileId) {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?fields=id,name,modifiedTime,trashed`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (res.status === 404) {
      throw new Error("No s'ha trobat el fitxer compartit (comprova l'ID o els permisos de compartició).");
    }
    if (!res.ok) throw new Error(`Error accedint al fitxer (${res.status})`);
    const meta = await res.json();
    if (meta.trashed) throw new Error("El fitxer està a la paperera de Google Drive.");
    return meta;
  }

  /* --- Backend 1: JSON a Google Drive --- */
  async function driveFindJsonFile(token) {
    const cfg = loadDriveCfg();
    const explicitId = extractDriveFileId(cfg.sharedFileId);
    if (explicitId) return driveGetMeta(token, explicitId);

    const q = encodeURIComponent(`name = '${DRIVE_FILE_NAME}' and trashed = false`);
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files?q=${q}&fields=files(id,name,modifiedTime,shared)&orderBy=modifiedTime desc&spaces=drive`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) throw new Error(`Error cercant fitxer (${res.status})`);
    const data = await res.json();
    return data.files?.[0] || null;
  }

  async function driveDownloadJson(token, fileId) {
    const res = await fetch(
      `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) throw new Error(`Error descarregant JSON (${res.status})`);
    return res.json();
  }

  async function driveUploadJson(token, existingFileId) {
    const metadata = existingFileId
      ? { mimeType: "application/json" }
      : { name: DRIVE_FILE_NAME, mimeType: "application/json" };
    const bodyJson = JSON.stringify(state.db, null, 2);

    const form = new FormData();
    form.append("metadata", new Blob([JSON.stringify(metadata)], { type: "application/json" }));
    form.append("file", new Blob([bodyJson], { type: "application/json" }));

    const url = existingFileId
      ? `https://www.googleapis.com/upload/drive/v3/files/${encodeURIComponent(existingFileId)}?uploadType=multipart&fields=id,modifiedTime`
      : `https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart&fields=id,modifiedTime`;

    const res = await fetch(url, {
      method: existingFileId ? "PATCH" : "POST",
      headers: { Authorization: `Bearer ${token}` },
      body: form
    });
    if (!res.ok) throw new Error(`Error pujant JSON (${res.status})`);
    return res.json();
  }

  /* --- Backend 2: Google Sheets (Excel de Google) --- */
  function dbToSheetValues(db) {
    return {
      sales: [
        ["id", "nom", "es_propia", "activa", "contacte", "notes"],
        ...db.sales.map(s => [s.id, s.nom, s.es_propia ? "TRUE" : "FALSE", s.activa ? "TRUE" : "FALSE", s.contacte || "", s.notes || ""])
      ],
      discursos: [
        ["id", "numero", "titol", "actiu"],
        ...db.discursos.map(d => [d.id, d.numero, d.titol, d.actiu ? "TRUE" : "FALSE"])
      ],
      discursants: [
        ["id", "nom", "telefon", "sala_id", "actiu", "data_alta", "data_baixa", "discursos_ids", "notes"],
        ...db.discursants.map(p => [
          p.id, p.nom, p.telefon || "", p.sala_id,
          p.actiu ? "TRUE" : "FALSE", p.data_alta || "", p.data_baixa || "",
          (p.discursos_ids || []).join(","), p.notes || ""
        ])
      ],
      programacio: [
        ["id", "data", "tipus", "discursant_id", "discurs_id", "sala_id", "estat", "notes"],
        ...db.programacio.map(ev => [
          ev.id, ev.data, ev.tipus, ev.discursant_id, ev.discurs_id, ev.sala_id, ev.estat, ev.notes || ""
        ])
      ],
      meta: [
        ["key", "value"],
        ["schema_version", String(db.meta?.schema_version || 1)],
        ["updated_at", db.meta?.updated_at || new Date().toISOString()],
        ["device_id", db.meta?.device_id || "local-pwa"]
      ]
    };
  }

  function rowsToObjects(rows) {
    if (!rows || rows.length < 2) return [];
    const headers = rows[0].map(h => String(h).trim());
    return rows.slice(1)
      .filter(r => r.some(cell => String(cell ?? "").trim() !== ""))
      .map(r => {
        const obj = {};
        headers.forEach((h, i) => { obj[h] = r[i] ?? ""; });
        return obj;
      });
  }

  function sheetValuesToDb(valueRanges) {
    const byTab = {};
    for (const vr of valueRanges) {
      const name = String(vr.range || "").split("!")[0].replaceAll("'", "");
      byTab[name] = vr.values || [];
    }

    const salesRows = rowsToObjects(byTab.sales);
    const discRows = rowsToObjects(byTab.discursos);
    const persRows = rowsToObjects(byTab.discursants);
    const progRows = rowsToObjects(byTab.programacio);
    const metaRows = rowsToObjects(byTab.meta);

    const meta = { schema_version: 1, updated_at: new Date().toISOString(), device_id: "sheets-sync" };
    metaRows.forEach(m => {
      if (m.key === "schema_version") meta.schema_version = Number(m.value) || 1;
      if (m.key === "updated_at" && m.value) meta.updated_at = String(m.value);
      if (m.key === "device_id" && m.value) meta.device_id = String(m.value);
    });

    return {
      meta,
      sales: salesRows.map(r => ({
        id: String(r.id).trim(),
        nom: String(r.nom).trim(),
        es_propia: parseBool(r.es_propia, false),
        activa: parseBool(r.activa, true),
        contacte: String(r.contacte || ""),
        notes: String(r.notes || "")
      })).filter(s => s.id),
      discursos: discRows.map(r => ({
        id: String(r.id).trim(),
        numero: Number(r.numero) || 0,
        titol: String(r.titol).trim(),
        actiu: parseBool(r.actiu, true)
      })).filter(d => d.id),
      discursants: persRows.map(r => ({
        id: String(r.id).trim(),
        nom: String(r.nom).trim(),
        telefon: String(r.telefon || ""),
        sala_id: String(r.sala_id || "").trim(),
        actiu: parseBool(r.actiu, true),
        data_alta: r.data_alta ? String(r.data_alta) : null,
        data_baixa: r.data_baixa ? String(r.data_baixa) : null,
        discursos_ids: String(r.discursos_ids || "").split(",").map(x => x.trim()).filter(Boolean),
        notes: String(r.notes || "")
      })).filter(p => p.id),
      programacio: progRows.map(r => ({
        id: String(r.id).trim(),
        data: String(r.data || "").trim(),
        tipus: String(r.tipus || "ENTRANT").trim(),
        discursant_id: String(r.discursant_id || "").trim(),
        discurs_id: String(r.discurs_id || "").trim(),
        sala_id: String(r.sala_id || "").trim(),
        estat: String(r.estat || "CONFIRMAT").trim(),
        notes: String(r.notes || "")
      })).filter(ev => ev.id)
    };
  }

  async function sheetsCreateNew(token) {
    const res = await fetch("https://sheets.googleapis.com/v4/spreadsheets", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        properties: { title: SHEET_DEFAULT_TITLE },
        sheets: SHEET_TABS.map(title => ({ properties: { title } }))
      })
    });
    if (!res.ok) throw new Error(`Error creant Google Sheet (${res.status}). Assegura't d'haver activat Google Sheets API.`);
    return res.json();
  }

  async function sheetsEnsureTabs(token, spreadsheetId) {
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}?fields=sheets.properties.title`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) throw new Error(`Error llegint pestanyes del Google Sheet (${res.status}).`);
    const meta = await res.json();
    const existing = new Set((meta.sheets || []).map(s => s.properties.title));
    const missing = SHEET_TABS.filter(t => !existing.has(t));
    if (missing.length === 0) return;

    const addRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          requests: missing.map(title => ({ addSheet: { properties: { title } } }))
        })
      }
    );
    if (!addRes.ok) throw new Error(`Error creant pestanyes (${addRes.status}).`);
  }

  async function sheetsDownload(token, spreadsheetId) {
    await sheetsEnsureTabs(token, spreadsheetId);
    const ranges = SHEET_TABS.map(t => `ranges=${encodeURIComponent(`${t}!A1:Z5000`)}`).join("&");
    const res = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchGet?${ranges}`,
      { headers: { Authorization: `Bearer ${token}` } }
    );
    if (!res.ok) throw new Error(`Error descarregant dades del Google Sheet (${res.status}).`);
    const data = await res.json();
    return sheetValuesToDb(data.valueRanges || []);
  }

  async function sheetsUpload(token, spreadsheetId) {
    await sheetsEnsureTabs(token, spreadsheetId);
    const tables = dbToSheetValues(state.db);

    // Netegem les pestanyes abans d'escriure per evitar files antigues sobrants
    const clearRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchClear`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ ranges: SHEET_TABS.map(t => `${t}!A1:Z5000`) })
      }
    );
    if (!clearRes.ok) throw new Error(`Error netejant el Google Sheet (${clearRes.status}).`);

    const updateRes = await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${encodeURIComponent(spreadsheetId)}/values:batchUpdate`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          valueInputOption: "RAW",
          data: SHEET_TABS.map(t => ({
            range: `${t}!A1`,
            values: tables[t]
          }))
        })
      }
    );
    if (!updateRes.ok) throw new Error(`Error escrivint al Google Sheet (${updateRes.status}).`);
    return driveGetMeta(token, spreadsheetId);
  }

  /* --- Accions unificades de sincronització --- */
  async function handleDriveConnect() {
    try {
      setDriveStatus("Connectant amb Google...");
      const token = await ensureGoogleAuth();
      const cfg = loadDriveCfg();
      if (cfg.backend === "sheets") {
        const sheetId = extractDriveFileId(cfg.spreadsheetId);
        if (sheetId) {
          const meta = await driveGetMeta(token, sheetId);
          setDriveStatus(`Connectat a Google Sheets (${meta.name} · modificat: ${new Date(meta.modifiedTime).toLocaleString("ca-ES")}).`);
        } else {
          setDriveStatus("Connectat. Enganxa l'enllaç d'un Google Sheet o prem 'Crear Google Sheet nou'.");
        }
      } else {
        const file = await driveFindJsonFile(token);
        if (file) {
          cfg.fileId = file.id;
          saveDriveCfg(cfg);
          setDriveStatus(`Connectat a JSON (ID: ${file.id} · modificat: ${new Date(file.modifiedTime).toLocaleString("ca-ES")}).`);
        } else {
          setDriveStatus("Connectat. Encara no existeix discursos_db.json; prem 'Pujar canvis' per crear-lo.");
        }
      }
      showToast("Connectat a Google");
    } catch (err) {
      setDriveStatus(err.message, true);
    }
  }

  async function handleCreateNewSheet() {
    try {
      setDriveStatus("Creant full de càlcul nou a Google Drive...");
      const token = await ensureGoogleAuth();
      const created = await sheetsCreateNew(token);
      const sheetId = created.spreadsheetId;
      const cfg = loadDriveCfg();
      cfg.backend = "sheets";
      cfg.spreadsheetId = sheetId;
      saveDriveCfg(cfg);
      const meta = await sheetsUpload(token, sheetId);
      cfg.lastSyncRemoteTime = meta.modifiedTime;
      cfg.lastSyncLocalAt = new Date().toISOString();
      saveDriveCfg(cfg);
      render();
      setDriveStatus(`Google Sheet creat i omplert correctament (ID: ${sheetId}).`);
      showToast("Google Sheet creat!");
    } catch (err) {
      setDriveStatus(err.message, true);
    }
  }

  async function handleDrivePull() {
    if (state.mode === "demo") {
      if (!confirm("Estàs en Mode DEMO. Per descarregar la base de dades real del núvol, es canviarà automàticament a Mode REAL. Vols continuar?")) return;
      state.mode = "real";
      localStorage.setItem(MODE_KEY, "real");
      loadDB();
    }
    try {
      const cfg = loadDriveCfg();
      setDriveStatus(cfg.backend === "sheets" ? "Baixant dades de Google Sheets..." : "Baixant JSON de Google Drive...");
      const token = await ensureGoogleAuth();

      if (cfg.backend === "sheets") {
        const sheetId = extractDriveFileId(cfg.spreadsheetId);
        if (!sheetId) {
          setDriveStatus("Indica primer l'enllaç o ID del Google Sheet.", true);
          return;
        }
        const meta = await driveGetMeta(token, sheetId);
        const remoteDb = await sheetsDownload(token, sheetId);
        if (remoteDb.sales.length === 0 && remoteDb.discursos.length === 0 && remoteDb.discursants.length === 0) {
          setDriveStatus("El Google Sheet està buit. Prem 'Pujar canvis' per omplir-lo amb les dades locals.", true);
          return;
        }
        state.db = remoteDb;
        saveDB();
        cfg.lastSyncRemoteTime = meta.modifiedTime;
        cfg.lastSyncLocalAt = new Date().toISOString();
        saveDriveCfg(cfg);
        render();
        showToast("Dades baixades de Google Sheets");
      } else {
        const file = await driveFindJsonFile(token);
        if (!file) {
          setDriveStatus("No s'ha trobat cap fitxer discursos_db.json a Google Drive.", true);
          return;
        }
        const remoteDb = await driveDownloadJson(token, file.id);
        if (!remoteDb.sales || !remoteDb.discursants || !remoteDb.discursos || !remoteDb.programacio) {
          throw new Error("El fitxer JSON remot no té un format vàlid.");
        }
        state.db = remoteDb;
        saveDB();
        cfg.fileId = file.id;
        cfg.lastSyncRemoteTime = file.modifiedTime;
        cfg.lastSyncLocalAt = new Date().toISOString();
        saveDriveCfg(cfg);
        render();
        showToast("Dades baixades del JSON");
      }
    } catch (err) {
      setDriveStatus(err.message, true);
    }
  }

  async function handleDrivePush(forceOverwrite = false) {
    if (state.mode === "demo") {
      showToast("Canvia a Mode REAL abans de pujar canvis al núvol.");
      setDriveStatus("Estàs en Mode DEMO: no es pugen dades de prova al núvol.", true);
      return;
    }
    try {
      const cfg = loadDriveCfg();
      setDriveStatus("Comprovant versió remota...");
      const token = await ensureGoogleAuth();

      if (cfg.backend === "sheets") {
        const sheetId = extractDriveFileId(cfg.spreadsheetId);
        if (!sheetId) {
          setDriveStatus("Indica l'enllaç/ID del Google Sheet o prem 'Crear Google Sheet nou'.", true);
          return;
        }
        const remoteMeta = await driveGetMeta(token, sheetId);
        if (
          !forceOverwrite &&
          cfg.lastSyncRemoteTime &&
          new Date(remoteMeta.modifiedTime).getTime() > new Date(cfg.lastSyncRemoteTime).getTime()
        ) {
          openDriveConflictModal(remoteMeta, token, "sheets");
          setDriveStatus("Conflicte detectat: el Google Sheet és més recent.", true);
          return;
        }
        setDriveStatus("Pujant canvis a Google Sheets...");
        const updated = await sheetsUpload(token, sheetId);
        cfg.lastSyncRemoteTime = updated.modifiedTime;
        cfg.lastSyncLocalAt = new Date().toISOString();
        saveDriveCfg(cfg);
        setDriveStatus(`Pujat a Google Sheets (${new Date(updated.modifiedTime).toLocaleString("ca-ES")}).`);
        showToast("Canvis pujats a Google Sheets");
      } else {
        const remoteFile = await driveFindJsonFile(token);
        if (
          !forceOverwrite &&
          remoteFile &&
          cfg.lastSyncRemoteTime &&
          new Date(remoteFile.modifiedTime).getTime() > new Date(cfg.lastSyncRemoteTime).getTime()
        ) {
          openDriveConflictModal(remoteFile, token, "json");
          setDriveStatus("Conflicte detectat: la versió de Drive és més recent.", true);
          return;
        }
        setDriveStatus("Pujant JSON a Google Drive...");
        const updated = await driveUploadJson(token, remoteFile ? remoteFile.id : null);
        cfg.fileId = updated.id;
        cfg.lastSyncRemoteTime = updated.modifiedTime;
        cfg.lastSyncLocalAt = new Date().toISOString();
        saveDriveCfg(cfg);
        setDriveStatus(`Pujat correctament (ID: ${updated.id} · ${new Date(updated.modifiedTime).toLocaleString("ca-ES")}).`);
        showToast("JSON pujat a Google Drive");
      }
    } catch (err) {
      setDriveStatus(err.message, true);
    }
  }

  function openDriveConflictModal(remoteFile, token, backend) {
    const label = backend === "sheets" ? "El Google Sheet" : `El fitxer ${DRIVE_FILE_NAME}`;
    const html = `
      <p class="muted" style="margin-top:0">
        ${label} s'ha modificat el
        <strong>${new Date(remoteFile.modifiedTime).toLocaleString("ca-ES")}</strong>,
        després de la teva última sincronització.
      </p>
      <p>Quina versió vols conservar?</p>
      <div class="modal-footer">
        <button class="btn" id="btnConflictCancel">Cancel·lar</button>
        <button class="btn btn-blue" id="btnConflictPull">Descarregar versió remota</button>
        <button class="btn btn-danger" id="btnConflictOverwrite">Sobreescriure remot</button>
      </div>
    `;
    openModal("Conflicte de sincronització", html, body => {
      body.querySelector("#btnConflictCancel").onclick = closeModal;
      body.querySelector("#btnConflictPull").onclick = async () => {
        closeModal();
        try {
          const remoteDb = backend === "sheets"
            ? await sheetsDownload(token, remoteFile.id)
            : await driveDownloadJson(token, remoteFile.id);
          state.db = remoteDb;
          saveDB();
          const cfg = loadDriveCfg();
          cfg.lastSyncRemoteTime = remoteFile.modifiedTime;
          cfg.lastSyncLocalAt = new Date().toISOString();
          saveDriveCfg(cfg);
          render();
          showToast("S'ha carregat la versió remota");
        } catch (err) {
          setDriveStatus(err.message, true);
        }
      };
      body.querySelector("#btnConflictOverwrite").onclick = async () => {
        closeModal();
        await handleDrivePush(true);
      };
    });
  }

  /* -------------------- VISTA 6: DADES / SYNC -------------------- */
  function renderDades(container) {
    const cfg = loadDriveCfg();
    const lastSyncTxt = cfg.lastSyncLocalAt
      ? new Date(cfg.lastSyncLocalAt).toLocaleString("ca-ES")
      : "Encara no sincronitzat";
    const isSheets = cfg.backend === "sheets";

    const isDemo = state.mode === "demo";
    container.innerHTML = `
      <div class="card">
        <h3 class="card-title">Mode de dades (Demo / Real)</h3>
        <div class="mode-switch">
          <div class="mode-option ${isDemo ? "active" : ""}" id="optModeDemo">
            <strong>Mode Demo (proves)</strong>
            <span>Dades d'exemple separades. No afecta les dades reals.</span>
          </div>
          <div class="mode-option ${!isDemo ? "active" : ""}" id="optModeReal">
            <strong>Mode Real (producció)</strong>
            <span>Comença buit i net fins que afegeixis, importis o sincronitzis.</span>
          </div>
        </div>
        <div class="toolbar" style="margin-bottom:0">
          ${isDemo
            ? `<button class="btn btn-sm" id="btnResetDemo">Restablir dades de prova</button>`
            : `<button class="btn btn-sm btn-danger" id="btnClearReal">Buidar dades reals locals</button>`}
          <span class="muted">Actiu: <strong>${isDemo ? "DEMO" : "REAL"}</strong> · ${state.db.sales.length} sales, ${state.db.discursants.length} discursants, ${state.db.programacio.length} actes</span>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Sincronització al núvol (tria el format)</h3>
        <div class="mode-switch">
          <div class="mode-option ${!isSheets ? "active" : ""}" id="optBackendJson">
            <strong>Fitxer JSON (Google Drive)</strong>
            <span>Més ràpid, compacte i ideal com a còpia única</span>
          </div>
          <div class="mode-option ${isSheets ? "active" : ""}" id="optBackendSheets">
            <strong>Google Sheets (Excel de Google)</strong>
            <span>Editable com a full de càlcul en 5 pestanyes</span>
          </div>
        </div>

        <div class="form-group">
          <label>Client ID d'OAuth 2.0 (Google Cloud)</label>
          <input type="text" id="driveClientId" class="input" placeholder="Ex: 123456789-abc.apps.googleusercontent.com" value="${esc(cfg.clientId)}" />
        </div>

        ${isSheets ? `
          <div class="form-group">
            <label>Enllaç o ID del Google Sheet compartit</label>
            <input type="text" id="driveSpreadsheetId" class="input" placeholder="Enganxa l'enllaç de Google Sheets o crea'n un de nou" value="${esc(cfg.spreadsheetId || "")}" />
            <div class="muted" style="font-size:11.5px">Cal activar <strong>Google Drive API</strong> i <strong>Google Sheets API</strong> al teu projecte de Google Cloud.</div>
          </div>
        ` : `
          <div class="form-group">
            <label>Enllaç o ID del fitxer JSON compartit (opcional)</label>
            <input type="text" id="driveSharedFileId" class="input" placeholder="Enganxa l'enllaç de Google Drive o l'ID del fitxer" value="${esc(cfg.sharedFileId || "")}" />
          </div>
        `}

        <div class="toolbar" style="margin-top:10px">
          <button class="btn" id="btnSaveDriveCfg">Desar configuració</button>
          ${isSheets ? `<button class="btn" id="btnCreateSheet">Crear Google Sheet nou</button>` : ""}
          <button class="btn btn-blue" id="btnDriveConnect">Connectar Google</button>
          <button class="btn btn-primary" id="btnDrivePush">Pujar canvis</button>
          <button class="btn" id="btnDrivePull">Baixar canvis</button>
        </div>

        <div id="driveStatus" class="muted" style="margin-top:6px">
          Mode actiu: <strong>${isSheets ? "Google Sheets" : "JSON"}</strong> · Última sincronització: <strong>${lastSyncTxt}</strong>${gdriveToken ? " · Sessió activa" : ""}
        </div>
        ${isSheets && cfg.spreadsheetId ? `
          <div style="margin-top:8px">
            <a class="btn btn-sm" href="https://docs.google.com/spreadsheets/d/${encodeURIComponent(extractDriveFileId(cfg.spreadsheetId))}/edit" target="_blank" rel="noopener">Obrir Google Sheet</a>
          </div>
        ` : ""}
      </div>

      <div class="card">
        <h3 class="card-title">Còpia de seguretat local (JSON)</h3>
        <p class="muted" style="margin-top:0">Funciona sempre en local, tant si fas servir JSON com Google Sheets.</p>
        <div class="toolbar">
          <button class="btn btn-primary" id="btnExport">Exportar discursos_db.json</button>
          <label class="btn" style="cursor:pointer">
            Importar JSON
            <input type="file" id="inputImport" accept=".json,application/json" hidden />
          </label>
        </div>
        <div class="muted">
          Última actualització local: <strong>${new Date(state.db.meta.updated_at).toLocaleString("ca-ES")}</strong>
        </div>
      </div>

      <div class="card">
        <h3 class="card-title">Instal·lació a Android / Windows</h3>
        <p class="muted" style="margin-top:0">Afegeix l'app a la pantalla d'inici per obrir-la a pantalla completa i treballar offline.</p>
        <button class="btn btn-primary" id="btnInstallCard">Instal·lar aplicació</button>
      </div>
    `;

    container.querySelector("#optModeDemo").onclick = () => setMode("demo");
    container.querySelector("#optModeReal").onclick = () => setMode("real");
    const clearRealBtn = container.querySelector("#btnClearReal");
    if (clearRealBtn) {
      clearRealBtn.onclick = () => {
        if (!confirm("Això buidarà totes les dades reals locals d'aquest dispositiu (no esborrarà res de Google Drive/Sheets). Continuar?")) return;
        state.db = createEmptyData();
        saveDB();
        render();
        showToast("Dades reals locals buidades");
      };
    }

    container.querySelector("#optBackendJson").onclick = () => {
      const c = loadDriveCfg();
      c.backend = "json";
      c.lastSyncRemoteTime = null;
      saveDriveCfg(c);
      render();
    };
    container.querySelector("#optBackendSheets").onclick = () => {
      const c = loadDriveCfg();
      c.backend = "sheets";
      c.lastSyncRemoteTime = null;
      saveDriveCfg(c);
      render();
    };

    container.querySelector("#btnSaveDriveCfg").onclick = () => {
      const current = loadDriveCfg();
      const newClientId = container.querySelector("#driveClientId").value.trim();
      if (newClientId !== current.clientId) gdriveToken = null;
      current.clientId = newClientId;
      if (isSheets) {
        current.spreadsheetId = extractDriveFileId(container.querySelector("#driveSpreadsheetId").value);
      } else {
        current.sharedFileId = extractDriveFileId(container.querySelector("#driveSharedFileId").value);
      }
      saveDriveCfg(current);
      showToast("Configuració desada");
      setDriveStatus("Configuració desada. Prem 'Connectar Google'.");
    };

    const createSheetBtn = container.querySelector("#btnCreateSheet");
    if (createSheetBtn) createSheetBtn.onclick = handleCreateNewSheet;

    container.querySelector("#btnDriveConnect").onclick = handleDriveConnect;
    container.querySelector("#btnDrivePush").onclick = () => handleDrivePush(false);
    container.querySelector("#btnDrivePull").onclick = handleDrivePull;
    container.querySelector("#btnInstallCard").onclick = triggerInstall;

    container.querySelector("#btnExport").onclick = () => {
      const blob = new Blob([JSON.stringify(state.db, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = DRIVE_FILE_NAME;
      a.click();
      URL.revokeObjectURL(a.href);
      showToast("JSON exportat");
    };

    container.querySelector("#inputImport").onchange = e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const parsed = JSON.parse(reader.result);
          if (!parsed.sales || !parsed.discursants || !parsed.discursos || !parsed.programacio) {
            throw new Error("Format invàlid");
          }
          if (!confirm("Això substituirà totes les dades locals actuals. Vols continuar?")) return;
          state.db = parsed;
          saveDB();
          render();
          showToast("Dades importades correctament");
        } catch (err) {
          alert("Error en importar el fitxer JSON: " + err.message);
        }
      };
      reader.readAsText(file);
    };

    const resetDemoBtn = container.querySelector("#btnResetDemo");
    if (resetDemoBtn) {
      resetDemoBtn.onclick = () => {
        if (!confirm("Es restabliran les dades de prova al seu estat inicial. Continuar?")) return;
        state.db = createSeedData();
        saveDB();
        render();
        showToast("Dades de prova restablertes");
      };
    }
  }

  /* -------------------- ARRANCA -------------------- */
  document.getElementById("mainNav").addEventListener("click", e => {
    const btn = e.target.closest(".nav-btn");
    if (btn) setView(btn.dataset.view);
  });

  document.getElementById("menuToggle").onclick = openDrawer;
  document.getElementById("sidebarClose").onclick = closeDrawer;
  document.getElementById("sidebarBackdrop").onclick = closeDrawer;

  document.getElementById("btnInstallBanner").onclick = triggerInstall;
  document.getElementById("btnInstallDrawer").onclick = triggerInstall;
  document.getElementById("btnDismissInstall").onclick = () => {
    document.getElementById("installBanner").classList.add("hidden");
  };

  document.getElementById("modalClose").onclick = closeModal;
  document.getElementById("modalBackdrop").onclick = e => {
    if (e.target.id === "modalBackdrop") closeModal();
  };

  document.addEventListener("keydown", e => {
    if (e.key === "Escape") {
      closeModal();
      closeDrawer();
    }
    if (e.key === "/" && !["INPUT", "TEXTAREA", "SELECT"].includes(document.activeElement.tagName)) {
      const search = document.querySelector(".search-input");
      if (search) { e.preventDefault(); search.focus(); }
    }
  });

  loadMode();
  loadDB();
  updateInstallUI();
  render();
})();
