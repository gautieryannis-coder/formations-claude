/* Portail des formations Créa Digital — une seule base de code pour toutes les formations.
   Ajouter une formation ou un bloc = modifier donnees/formations.json. Les adresses des médias : config.js.
   Adresses : #/  ·  #/<formation>  ·  #/<formation>/<n° du bloc>  ·  #/<formation>/fin
   La progression (blocs faits, dernier bloc ouvert, position dans chaque vidéo) reste dans ce navigateur. */
(function () {
  "use strict";
  const CFG = window.CREA_CONFIG || {};
  const LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  const BASE_MEDIAS = (LOCAL ? CFG.mediasLocal : CFG.medias) || "medias/";
  const MOINS_DE_MOUVEMENT = window.matchMedia("(prefers-reduced-motion: reduce)");

  // ---------- Petits outils ----------
  const $ = (s, r = document) => r.querySelector(s);
  function h(tag, attrs, ...enfants) {
    const n = document.createElement(tag);
    for (const [k, v] of Object.entries(attrs || {})) {
      if (v == null || v === false) continue;
      if (k === "class") n.className = v;
      else if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v;
      else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
      else n.setAttribute(k, v === true ? "" : v);
    }
    for (const e of enfants.flat(9)) if (e != null && e !== false) n.append(e.nodeType ? e : document.createTextNode(e));
    return n;
  }
  // Typographie française : espace fine insécable avant ? ! : ; et dans les guillemets, apostrophe courbe.
  const t = s => String(s || "")
    .replace(/([A-Za-zÀ-ÿ])'([A-Za-zÀ-ÿ])/g, "$1’$2")
    .replace(/ :/g, "\u00A0:").replace(/ ([?!;»])/g, "\u202F$1").replace(/« /g, "«\u202F");
  const echappe = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
  const avecTrous = s => echappe(t(s)).replace(/\[([^\]]{1,80})\]/g, '<span class="trou">[$1]</span>');
  const url = p => !p ? "" : /^https?:\/\//.test(p) ? p : BASE_MEDIAS + p;
  const duree = s => { s = Math.round(s || 0); const m = Math.floor(s / 60), r = s % 60; return m ? (r ? `${m} min ${String(r).padStart(2, "0")}` : `${m} min`) : `${r} s`; };
  const ICI = {
    fleche: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    retour: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M19 12H5M11 6l-6 6 6 6"/></svg>',
    accueil: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-7 8 7M6 9.5V20h12V9.5M10 20v-5.5h4V20"/></svg>',
    copier: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="8" width="12" height="12" rx="3"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2"/></svg>',
    coche: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
    jouer: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z"/></svg>',
    main: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 13V5.5a1.5 1.5 0 0 1 3 0V12M11 11.5v-7a1.5 1.5 0 0 1 3 0V12M14 11.5V6a1.5 1.5 0 0 1 3 0v7.5c0 4-2.5 7-6.5 7-3 0-4.5-1.6-6-4l-1.8-3a1.5 1.5 0 0 1 2.5-1.6L8 13.5"/></svg>',
    perdu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9.5"/><path d="M9.3 9.2a2.8 2.8 0 0 1 5.4 1c0 1.9-2.7 2.4-2.7 4"/><circle cx="12" cy="17.6" r=".6" fill="currentColor"/></svg>',
    bas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    revoir: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5"/></svg>'
  };
  const icone = nom => { const s = document.createElement("span"); s.style.display = "contents"; s.innerHTML = ICI[nom]; return s.firstChild; };

  // ---------- Progression (ce navigateur) ----------
  const CLE = "creadigital-portail";
  let P = {};
  try { P = JSON.parse(localStorage.getItem(CLE) || "{}") || {}; } catch (e) { P = {}; }
  const sauve = () => { try { localStorage.setItem(CLE, JSON.stringify(P)); } catch (e) {} };
  const prog = slug => (P[slug] = P[slug] || { faits: {}, pos: {} });
  const estFait = (slug, n) => !!prog(slug).faits[n];
  function marqueFait(slug, n) { const p = prog(slug); if (!p.faits[n]) { p.faits[n] = Date.now(); sauve(); } }
  function marqueVu(slug, n) { const p = prog(slug); p.derniere = n; P._derniere = slug; sauve(); }
  const nbFaits = f => f.blocs.filter((b, i) => estFait(f.slug, i + 1)).length;
  const prochain = f => { for (let i = 0; i < f.blocs.length; i++) if (!estFait(f.slug, i + 1)) return i + 1; return 0; };

  // ---------- Données ----------
  let F = [];            // les formations, dans l'ordre
  let GUIDES = {};       // les pas à pas (Claude, IONOS…), répétés dans chaque formation qui en a besoin
  const parSlug = {};
  const ouverte = f => f.etat === "ouvert" && f.blocs.length > 0;

  // ---------- Message bref ----------
  let minuterieToast;
  function toast(msg) {
    const el = $("#toast"); el.replaceChildren(icone("coche"), h("span", { text: msg }));
    el.classList.add("on"); clearTimeout(minuterieToast); minuterieToast = setTimeout(() => el.classList.remove("on"), 2600);
  }

  // ---------- Copier une phrase ----------
  async function copie(texte, bouton, libelle) {
    const fini = ok => {
      if (!ok) { toast("Sélectionne la phrase, puis copie-la."); return; }
      bouton.classList.add("ok"); bouton.replaceChildren(icone("coche"), h("span", { text: "Copié" }));
      toast("Copié. Colle-la dans Claude.");
      clearTimeout(bouton._m); bouton._m = setTimeout(() => { bouton.classList.remove("ok"); bouton.replaceChildren(icone("copier"), h("span", { text: libelle })); }, 2400);
    };
    try { await navigator.clipboard.writeText(texte); fini(true); return; } catch (e) {}
    const zone = h("textarea", { readonly: true, style: "position:fixed;top:0;left:0;opacity:0;" }); zone.value = texte;
    document.body.append(zone); zone.select();
    let ok = false; try { ok = document.execCommand("copy"); } catch (e) {}
    zone.remove(); fini(ok);
  }
  function boutonCopier(texte, libelle = "Copier la phrase") {
    const b = h("button", { type: "button", class: "copier" }, icone("copier"), h("span", { text: libelle }));
    b.addEventListener("click", () => copie(texte, b, libelle));
    return b;
  }

  // ---------- Navigation : chaque page a son adresse, retour = page et position d'avant ----------
  if ("scrollRestoration" in history) history.scrollRestoration = "manual";
  let hashAffiche = null, premierAffichage = true;
  function va(chemin) {
    sauvePosition();
    history.pushState({ y: 0 }, "", "#/" + chemin);
    affiche({ y: 0 });
  }
  function sauvePosition() { try { history.replaceState(Object.assign({}, history.state, { y: window.scrollY }), ""); } catch (e) {} }
  let minuterieDefil;
  window.addEventListener("scroll", () => { clearTimeout(minuterieDefil); minuterieDefil = setTimeout(sauvePosition, 150); }, { passive: true });
  window.addEventListener("popstate", e => affiche({ y: e.state && e.state.y }));
  window.addEventListener("hashchange", () => { if (location.hash !== hashAffiche) affiche({ y: 0 }); });
  document.addEventListener("click", e => {
    const a = e.target.closest("a[href^='#/']");
    if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target) return;
    e.preventDefault(); va(a.getAttribute("href").slice(2));
  });

  function lisAdresse() {
    const p = (location.hash || "").replace(/^#\/?/, "").split("/").filter(Boolean).map(decodeURIComponent);
    if (!p.length) return { vue: "accueil" };
    const f = parSlug[p[0]];
    if (!f) return { vue: "accueil" };
    if (p.length === 1 || !ouverte(f)) return { vue: "formation", f };
    if (p[1] === "fin") return { vue: "fin", f };
    const n = parseInt(p[1], 10);
    if (n >= 1 && n <= f.blocs.length && String(n) === p[1]) return { vue: "bloc", f, n, porte: (f.blocs[n - 1].portes || []).find(x => x.slug === p[2]) };
    return { vue: "formation", f };
  }

  function affiche({ y } = {}) {
    if (!F.length) return;
    arreteVideo();
    hashAffiche = location.hash;
    const r = lisAdresse();
    let page;
    if (r.vue === "bloc") page = r.f.blocs[r.n - 1].portes && !r.porte ? vuePortes(r.f, r.n) : vueBloc(r.f, r.n, r.porte);
    else if (r.vue === "fin") page = vueFin(r.f);
    else if (r.vue === "formation") page = vueFormation(r.f);
    else page = vueAccueil();
    const main = $("#contenu");
    main.replaceChildren(page);
    const restaure = typeof y === "number" ? y : 0;
    window.scrollTo(0, restaure);
    requestAnimationFrame(() => window.scrollTo(0, restaure));
    if (!premierAffichage) { const t1 = main.querySelector("h1"); if (t1) { t1.setAttribute("tabindex", "-1"); t1.focus({ preventScroll: true }); } }
    premierAffichage = false;
  }

  // ---------- Accueil ----------
  function vueAccueil() {
    document.title = "Formations Créa Digital · Avant, il fallait un développeur. Maintenant, tu parles.";
    const page = h("div", { class: "page" });
    const cible = cibleCommencer();
    const libelle = !cible ? "" : !prochain(cible.f) ? "Revoir le bloc 1" : nbFaits(cible.f) ? `Reprendre · bloc ${cible.n}` : "Commencer";
    page.append(h("section", { class: "heros", "aria-labelledby": "titre-accueil" },
      h("h1", { class: "titre", id: "titre-accueil" },
        h("span", { class: "avant" }, "Avant, il fallait un ", h("span", { class: "barre-mot" }, "développeur"), "."),
        h("span", { class: "maintenant" }, "Maintenant, ", h("span", { class: "marqueur" }, "tu parles"), ".")),
      h("div", { class: "heros-bas" },
        h("p", { text: t("Tu dis à Claude ce que tu veux, avec tes mots. Il fait tout le reste. Chaque formation tient en quatre blocs : une vidéo, une phrase à copier, et tu passes au suivant.") }),
        cible ? lienPrincipal(`#/${cible.f.slug}/${cible.n}`, libelle) : null),
      conversation()));
    const liste = h("ol", { class: "formations" });
    F.forEach((f, i) => liste.append(h("li", {}, carteFormation(f, i))));
    page.append(h("section", { "aria-labelledby": "titre-formations" },
      h("div", { class: "liste-titre" }, h("h2", { class: "titre", id: "titre-formations", text: "Les formations" }), h("span", { text: `${F.length} formations` })),
      liste));
    return page;
  }
  function cibleCommencer() {
    const der = parSlug[P._derniere];
    const f = der && ouverte(der) ? der : F.find(ouverte);
    if (!f) return null;
    return { f, n: prochain(f) || 1 };
  }
  function lienPrincipal(href, texte) {
    return h("a", { class: "btn principal", href }, h("span", { text: texte }), h("span", { class: "fleche" }, icone("fleche")));
  }
  function carteFormation(f, i) {
    const num = h("span", { class: "num", text: String(i + 1).padStart(2, "0") });
    if (!ouverte(f)) {
      return h("div", { class: "formation prepa" }, num, h("h3", { class: "titre", text: t(f.titre) }),
        h("div", { class: "etat" }, h("span", { class: "pastille-prepa", text: "En préparation" })));
    }
    const faits = nbFaits(f);
    return h("a", { class: "formation", href: "#/" + f.slug }, num,
      h("h3", { class: "titre", text: t(f.titre) }),
      f.phrase ? h("p", { text: t(f.phrase) }) : null,
      h("div", { class: "etat" }, h("span", { text: `${f.blocs.length} blocs` }), pointsProg(f), faits ? h("span", { text: `${faits} sur ${f.blocs.length} ${faits > 1 ? "faits" : "fait"}` }) : null),
      h("span", { class: "aller", "aria-hidden": "true" }, icone("fleche")));
  }
  function pointsProg(f, ici, liens) {
    const box = h("span", { class: "points-prog", role: liens ? null : "img", "aria-label": liens ? null : `${nbFaits(f)} ${nbFaits(f) > 1 ? "blocs faits" : "bloc fait"} sur ${f.blocs.length}` });
    f.blocs.forEach((b, i) => {
      const n = i + 1, cls = n === ici ? "ici" : estFait(f.slug, n) ? "fait" : "";
      if (liens) box.append(h("a", { href: `#/${f.slug}/${n}`, "aria-label": `Bloc ${n}${n === ici ? " (tu es ici)" : ""}${estFait(f.slug, n) ? ", fait" : ""}`, "aria-current": n === ici ? "page" : null }, h("i", { class: cls })));
      else box.append(h("i", { class: cls }));
    });
    return box;
  }
  // Une conversation qui s'écrit toute seule : l'idée de la formation, en mouvement.
  function conversation() {
    const dit = "Fais-moi un site pour mon atelier de céramique, à Nantes.";
    const rep = "Avec plaisir. Je te pose trois questions, puis je construis ton site.";
    const tape = h("span", { "aria-hidden": "true" });
    const curseur = h("span", { class: "curseur", "aria-hidden": "true" });
    const toi = h("div", { class: "bulle toi" }, h("span", { style: "display:grid" },
      h("span", { style: "grid-area:1/1;visibility:hidden", "aria-hidden": "true", text: t(dit) }),
      h("span", { style: "grid-area:1/1" }, tape, curseur)));
    const reponse = h("span", { text: "" });
    const points = h("span", { class: "points", "aria-hidden": "true" }, h("i"), h("i"), h("i"));
    const claude = h("div", { class: "bulle claude", style: "visibility:hidden" }, h("span", { class: "qui", text: "Claude" }),
      h("span", { style: "display:grid" }, h("span", { style: "grid-area:1/1;visibility:hidden", "aria-hidden": "true", text: t(rep) }),
        h("span", { style: "grid-area:1/1" }, points, reponse)));
    const box = h("div", { class: "conversation", role: "img", "aria-label": t(`Exemple : tu écris « ${dit} » Claude répond : « ${rep} »`) }, toi, claude);
    const ecrit = t(dit);
    if (MOINS_DE_MOUVEMENT.matches) {
      tape.textContent = ecrit; curseur.remove(); points.remove(); reponse.textContent = t(rep); claude.style.visibility = "";
      return box;
    }
    let i = 0;
    const etape = () => {
      if (!box.isConnected && i > 0) return;
      if (i <= ecrit.length) { tape.textContent = ecrit.slice(0, i++); setTimeout(etape, ecrit[i - 2] === "," ? 210 : 42 + Math.random() * 40); return; }
      setTimeout(() => {
        if (!box.isConnected) return;
        curseur.remove(); claude.style.visibility = ""; claude.style.animation = "entree .5s var(--ease) both";
        setTimeout(() => { if (!box.isConnected) return; points.remove(); reponse.textContent = t(rep); reponse.style.animation = "fondu .4s ease both"; }, 1300);
      }, 450);
    };
    setTimeout(etape, 1900);
    return box;
  }

  // ---------- Page d'une formation : ses blocs, c'est tout ----------
  function vueFormation(f) {
    document.title = `${t(f.titre)} · Créa Digital`;
    const page = h("div", { class: "page" });
    page.append(h("a", { class: "retour", href: "#/" }, icone("accueil"), h("span", { text: "Accueil" })));
    page.append(h("header", { class: "cours-tete" },
      h("span", { class: "etiquette", text: `Formation ${String(F.indexOf(f) + 1).padStart(2, "0")} · ${f.blocs.length} blocs` }),
      h("h1", { class: "titre", text: t(f.titre) }),
      f.phrase ? h("p", { text: t(f.phrase) }) : null));
    if (!ouverte(f)) {
      page.append(h("div", { class: "prepa-bloc" },
        h("p", { text: `Les ${f.blocs.length === 4 ? "quatre" : f.blocs.length} blocs de cette formation sont en préparation.` }),
        lienPrincipal("#/", "Voir les formations")));
      return page;
    }
    const liste = h("ol", { class: "blocs" });
    f.blocs.forEach((b, i) => {
      const n = i + 1, ok = ouverte(f) && b.titre;
      const meta = h("div", { class: "meta" });
      if (estFait(f.slug, n)) meta.append(h("span", { class: "coche" }, icone("coche")), h("span", { text: "Fait" }));
      else meta.append(h("span", { text: !ok ? "En préparation" : b.portes ? (b.portes.every(x => x.video) ? `${b.portes.length} vidéos, au choix` : "Vidéos en préparation") : b.video ? `Vidéo · ${duree(b.duree)}` : "Vidéo en préparation" }));
      const corps = [h("span", { class: "n", "aria-hidden": "true", text: String(n) }),
        h("h2", { class: "titre" }, h("span", { class: "vh", text: `Bloc ${n} : ` }), t(b.titre || "Titre à venir")),
        b.phrase ? h("p", { text: t(b.phrase) }) : null, meta];
      liste.append(h("li", {}, ok ? h("a", { class: "bloc-ligne", href: `#/${f.slug}/${n}` }, corps) : h("div", { class: "bloc-ligne vide" }, corps)));
    });
    page.append(liste);
    if (ouverte(f)) {
      const n = prochain(f), tout = n === 0, deja = nbFaits(f) > 0;
      page.append(h("div", { class: "cours-action" },
        lienPrincipal(`#/${f.slug}/${tout ? 1 : n}`, tout ? "Revoir le bloc 1" : deja ? `Reprendre · bloc ${n}` : "Commencer")));
    }
    return page;
  }

  // ---------- Page d'un bloc ----------
  // Un bloc peut avoir plusieurs portes (« portes » : le web, les magasins) : l'élève choisit d'abord, puis chaque porte a sa vidéo et sa mission.
  function vuePortes(f, n) {
    const b = f.blocs[n - 1], N = f.blocs.length, tab = b.tableau;
    marqueVu(f.slug, n);
    document.title = `Bloc ${n} · ${t(b.titre)} · ${t(f.titre)}`;
    const page = h("div", { class: "page bloc-page" });
    page.append(h("div", { class: "bloc-nav" },
      h("a", { class: "retour", href: "#/" + f.slug }, icone("retour"), h("span", { text: `Voir les ${N} blocs` })),
      h("div", { class: "ou" }, h("span", { class: "etiquette" }, "Bloc ", h("b", { text: String(n) }), ` sur ${N}`), etapes(f, n))));
    page.append(h("header", { class: "bloc-tete" }, h("h1", { class: "titre", text: t(b.titre) }), b.phrase ? h("p", { text: t(b.phrase) }) : null));
    page.append(h("div", { class: "portes" }, ...b.portes.map(x => h("a", { class: "porte", href: `#/${f.slug}/${n}/${x.slug}` },
      h("h2", { class: "titre", text: t(x.titre) }), h("p", { text: t(x.phrase) }),
      h("span", { class: "porte-pied" }, h("span", { text: x.video ? `Vidéo · ${duree(x.duree)}` : "Vidéo en préparation" }), h("span", { class: "fleche" }, icone("fleche")))))));
    if (tab) page.append(blocTableau(tab));
    page.append(barreSuite({ href: `#/${f.slug}/${n}/${b.portes[0].slug}`, haut: "Commencer", bas: t(b.portes[0].titre) }));
    return page;
  }
  // Deux choix côte à côte, en mots simples ; au téléphone, chaque ligne s'empile.
  function blocTableau(tab) {
    const [, a, z] = tab.colonnes;
    return h("section", { class: "choix", id: "choix", "aria-labelledby": "titre-choix" },
      h("h2", { class: "titre dis-titre", id: "titre-choix", text: t(tab.titre) }), h("p", { class: "dis-sous", text: t(tab.intro) }),
      h("ul", { class: "choix-conseils" }, ...tab.conseils.map(c => h("li", {}, icone("main"), h("span", { text: t(c) })))),
      h("div", { class: "choix-lignes" }, ...tab.lignes.map(l => h("div", { class: "choix-ligne" }, h("h3", { text: t(l[0]) }),
        h("div", {}, h("span", { class: "etiquette", text: t(a) }), h("p", { text: t(l[1]) })),
        h("div", {}, h("span", { class: "etiquette", text: t(z) }), h("p", { text: t(l[2]) }))))));

  }
  function vueBloc(f, n, porte) {
    const b = porte ? Object.assign({ cle: `${n}-${porte.slug}`, autres: f.blocs[n - 1].portes.filter(x => x !== porte) }, porte) : f.blocs[n - 1], N = f.blocs.length;
    marqueVu(f.slug, n);
    document.title = `Bloc ${n} · ${t(b.titre)} · ${t(f.titre)}`;
    const page = h("div", { class: "page bloc-page" });
    page.append(h("div", { class: "bloc-nav" },
      h("a", { class: "retour", href: "#/" + f.slug }, icone("retour"), h("span", { text: `Voir les ${N} blocs` })),
      h("div", { class: "ou" }, h("span", { class: "etiquette" }, "Bloc ", h("b", { text: String(n) }), ` sur ${N}`), etapes(f, n))));
    page.append(h("header", { class: "bloc-tete" },
      h("h1", { class: "titre", text: t(b.titre) }),
      b.phrase ? h("p", { text: t(b.phrase) }) : null));
    page.append(ecran(f, b, n));
    const finMission = b.mission ? blocMission(f, b, n, page) : null;
    // Un pas à pas facultatif (Higgsfield) se range sous le panier, fermé : il ne barre pas la route à ceux qui n'en veulent pas.
    const guides = b.guides || [], facultatifs = guides.filter(c => (GUIDES[c] || {}).facultatif), utiles = guides.filter(c => !facultatifs.includes(c));
    if (utiles.length) page.append(blocGuides(utiles));

    const phrases = (b.dis_moi || []).filter(Boolean).slice(0, 3);
    const cartes = (b.cartes || []).filter(c => c && c.phrase);
    const demande = b.demande && b.demande.texte ? b.demande : null;
    if (phrases.length || cartes.length || demande) {
      const dis = h("section", { class: "dis", id: "dis-moi", "aria-labelledby": "titre-dis" },
        h("h2", { class: "titre dis-titre", id: "titre-dis", text: t("Dis-moi ça :") }));
      if (b.panier && demande) { dis.querySelector("#titre-dis").textContent = t(b.panier.titre); dis.append(...blocPanier(f, n, b.panier, demande)); }
      else if (demande) dis.append(blocDemande(demande));
      if (cartes.length) {
        if (b.cartes_titre) dis.append(h("h3", { class: "titre cartes-titre", text: t(b.cartes_titre) }));
        dis.append(h("p", { class: "dis-sous", text: b.cartes_intro ? t(b.cartes_intro) : "Choisis la carte de ce qui change. Copie-la, remplace les mots en couleur par les tiens, puis envoie." }));
        const grille = h("div", { class: "cartes" });
        for (const c of cartes) grille.append(h("div", { class: "carte" },
          h("span", { class: "etiquette", text: t(c.titre || "") }), h("p", { html: avecTrous(c.phrase) }), boutonCopier(t(c.phrase), "Copier")));
        dis.append(grille);
      }
      phrases.forEach((p, i) => {
        dis.append(h("div", { class: "phrase", id: i ? null : "phrases" },
          h("p", { class: "phrase-texte", html: avecTrous(p) }),
          h("div", { class: "phrase-pied" }, boutonCopier(t(p)),
            /\[[^\]]+\]/.test(p) ? h("p", { class: "note-trous", text: "Remplace les mots en couleur par les tiens." }) : null)));
      });
      page.append(dis);
    }
    if (facultatifs.length) page.append(blocGuides(facultatifs));
    if (b.a_toi && !b.mission) page.append(h("p", { class: "a-toi" }, icone("main"), h("span", {}, h("b", { text: t("À toi : ") }), t(b.a_toi))));
    if (finMission) page.append(finMission);
    if (b.perdu) page.append(blocPerdu(b.perdu));

    if (b.autres) page.append(h("div", { class: "portes autres" }, ...b.autres.map(x => h("a", { class: "porte", href: `#/${f.slug}/${n}/${x.slug}` },
      h("span", { class: "etiquette", text: "L’autre choix" }), h("h2", { class: "titre", text: t(x.titre) }), h("span", { class: "porte-pied" }, h("span", { text: "Voir l’autre vidéo" }), h("span", { class: "fleche" }, icone("fleche")))))));
    const suivant = n < N
      ? { href: `#/${f.slug}/${n + 1}`, haut: "Bloc suivant", bas: `Bloc ${n + 1} · ${t(f.blocs[n].titre)}` }
      : { href: `#/${f.slug}/fin`, haut: "J’ai fini", bas: "La fin de la formation" };
    page.append(barreSuite(suivant, () => marqueFait(f.slug, n)));
    return page;
  }
  // La demande de départ : un long texte à copier en entier, affiché replié (« Afficher tout » / « Replier »)
  function blocDemande(d) {
    const corps = h("div", { class: "demande-corps", id: "demande-corps" },
      ...d.texte.split(/\n+/).filter(Boolean).map(l => h("p", { text: t(l) })));
    const bascule = h("button", { type: "button", class: "demande-bascule", "aria-expanded": "false", "aria-controls": "demande-corps" },
      h("span", { text: "Afficher tout" }), icone("bas"));
    const carte = h("div", { class: "phrase demande" },
      h("span", { class: "etiquette demande-titre", text: t(d.titre || "La demande de départ") }), corps,
      h("div", { class: "phrase-pied" }, boutonCopier(t(d.texte), "Copier la demande"), bascule));
    bascule.addEventListener("click", () => {
      const o = carte.classList.toggle("ouverte");
      bascule.setAttribute("aria-expanded", String(o));
      bascule.firstChild.textContent = o ? "Replier" : "Afficher tout";
    });
    return carte;
  }
  // La mission du bloc : l'élève regarde, il fait, il coche ; ensuite seulement il passe au bloc suivant.
  function blocMission(f, b, n, page) {
    const m = b.mission, N = f.blocs.length, pr = prog(f.slug);
    if (!pr.mission) pr.mission = {};
    const coches = pr.mission[b.cle || n] = pr.mission[b.cle || n] || [];
    const va = id => { const e = document.getElementById(id); if (e) e.scrollIntoView({ behavior: MOINS_DE_MOUVEMENT.matches ? "auto" : "smooth" }); };
    const liste = h("ol", { class: "mission-liste" });
    const reste = h("p", { class: "mission-reste", role: "status" });
    const fin = h("section", { class: "mission-fin", "aria-label": "Quand c'est fait" });
    const maj = () => {
      const r = m.etapes.length - m.etapes.filter((e, i) => coches.includes(i)).length;
      reste.textContent = !r ? "Tout est fait. Bravo !" : r === 1 ? "Il te reste 1 chose à faire." : `Il te reste ${r} choses à faire.`;
      fin.classList.toggle("prete", !r);
    };
    m.etapes.forEach((e, i) => {
      const b1 = h("button", { type: "button", class: "mission-case", role: "checkbox", "aria-checked": String(coches.includes(i)), "aria-label": t(e.fait) }, h("span", { class: "case" }, icone("coche")));
      b1.addEventListener("click", () => { const k = coches.indexOf(i); if (k < 0) coches.push(i); else coches.splice(k, 1); b1.setAttribute("aria-checked", String(k < 0)); sauve(); maj(); });
      const txt = h("div", { class: "mission-texte" }, h("b", { text: t(e.fait) }), e.aide ? h("p", { text: t(e.aide) }) : null,
        e.vers ? h("button", { type: "button", class: "mission-lien", onclick: () => va(e.vers) }, h("span", { text: "J’y vais" }), icone("bas")) : null);
      txt.firstChild.addEventListener("click", () => b1.click());
      liste.append(h("li", {}, b1, txt));
    });
    page.append(h("section", { class: "mission", id: "mission", "aria-labelledby": "titre-mission" },
      h("span", { class: "etiquette", text: t("À toi de jouer") }), h("h2", { class: "titre dis-titre", id: "titre-mission", text: t(m.titre) }), liste, reste));
    const suite = lienPrincipal(n < N ? `#/${f.slug}/${n + 1}` : `#/${f.slug}/fin`, n < N ? `Je passe au bloc ${n + 1}` : "J’ai fini");
    suite.addEventListener("click", () => marqueFait(f.slug, n));
    fin.append(h("p", { class: "titre", text: t(m.fini) }), suite);
    maj();
    return fin;
  }
  // Le panier : l'élève touche ce qu'il veut sur son site, le message à copier se remplit tout seul.
  function blocPanier(f, n, pa, d) {
    const pr = prog(f.slug); const choix = pr.panier = Object.assign({ couleur: "", items: [], autre: "" }, pr.panier);
    const compte = h("span", { class: "panier-compte", role: "status" });
    const apercu = h("ul", { class: "panier-liste" });
    const tous = pa.groupes.flatMap(g => g.items);
    const lignes = () => {
      const c = pa.couleurs.choix.find(x => x.nom === choix.couleur);
      const l = c ? [c.phrase] : [];
      for (const it of tous) if (choix.items.includes(it.nom)) l.push(it.phrase);
      if (choix.autre.trim()) l.push(choix.autre.trim());
      return l;
    };
    const message = () => {
      const l = lignes();
      if (!l.length) return t(d.texte);
      const i = d.texte.lastIndexOf("\n\nCommence par");
      return t(d.texte.slice(0, i) + "\n\n" + (pa.entete || "Mon panier, ce que je veux :") + "\n" + l.map(x => "- " + x).join("\n") + d.texte.slice(i));
    };
    const maj = () => {
      const l = lignes(); sauve();
      compte.textContent = !l.length ? "Ton panier est vide. Tu peux aussi copier sans rien choisir : je te proposerai." : l.length === 1 ? "1 chose dans ton panier" : `${l.length} choses dans ton panier`;
      apercu.replaceChildren(...l.map(x => h("li", {}, icone("coche"), h("span", { text: t(x) }))));
      apercu.hidden = !l.length;
    };
    const boite = h("div", { class: "panier" });
    const teintes = h("div", { class: "teintes" });
    for (const c of pa.couleurs.choix) {
      const b = h("button", { type: "button", class: "teinte", "aria-pressed": String(choix.couleur === c.nom) },
        h("span", { class: "nuances", "aria-hidden": "true" }, ...c.teintes.map(x => h("i", { style: `background:${x}` }))), h("span", { text: t(c.nom) }));
      b.addEventListener("click", () => {
        choix.couleur = choix.couleur === c.nom ? "" : c.nom;
        teintes.querySelectorAll(".teinte").forEach((e, i) => e.setAttribute("aria-pressed", String(pa.couleurs.choix[i].nom === choix.couleur))); maj();
      });
      teintes.append(b);
    }
    const poseCouleurs = () => boite.append(h("h3", { class: "panier-rayon", text: t(pa.couleurs.titre) }), teintes);
    if (!pa.groupes[0].metier) poseCouleurs();   // le métier d'abord, quand la formation en propose un
    for (const g of pa.groupes) {
      const rangee = h("div", { class: "articles" });
      for (const it of g.items) {
        const b = h("button", { type: "button", class: "article", "data-nom": it.nom, "aria-pressed": String(choix.items.includes(it.nom)) },
          h("span", { class: "case", "aria-hidden": "true" }, icone("coche")), h("span", { class: "nom" }, t(it.nom), it.outil ? h("span", { class: "outil", text: "outil en plus" }) : null));
        b.addEventListener("click", () => {
          const i = choix.items.indexOf(it.nom);
          if (g.metier) {   // un seul métier à la fois : ses morceaux conseillés se cochent, ceux de l'ancien métier s'en vont
            const vieux = g.items.filter(x => choix.items.includes(x.nom)).flatMap(x => [x.nom, ...x.coche]);
            choix.items = choix.items.filter(x => !vieux.includes(x));
            if (i < 0) for (const x of [it.nom, ...it.coche]) if (!choix.items.includes(x)) choix.items.push(x);
          } else if (i < 0) choix.items.push(it.nom); else choix.items.splice(i, 1);
          boite.querySelectorAll(".article").forEach(e => e.setAttribute("aria-pressed", String(choix.items.includes(e.dataset.nom)))); maj();
        });
        rangee.append(b);
      }
      boite.append(h("h3", { class: "panier-rayon", text: t(g.titre) }), rangee);
      if (g.metier) poseCouleurs();
    }
    const autre = h("input", { type: "text", id: "panier-autre", maxlength: "300", placeholder: "Écris-le avec tes mots", autocomplete: "off" });
    autre.value = choix.autre; autre.addEventListener("input", () => { choix.autre = autre.value; maj(); });
    boite.append(h("label", { class: "panier-rayon", for: "panier-autre", text: t("Autre chose ?") }), autre,
      h("p", { class: "panier-note" }, h("span", { class: "outil", text: "outil en plus" }), " " + t(pa.note)));
    const copier = h("button", { type: "button", class: "copier" }, icone("copier"), h("span", { text: "Copier mon message" }));
    copier.addEventListener("click", () => copie(message(), copier, "Copier mon message"));
    const carte = h("div", { class: "phrase panier-fin" }, compte, apercu, h("div", { class: "phrase-pied" }, copier));
    maj();
    return [h("p", { class: "dis-sous", text: t(pa.intro) }), boite,
      h("h2", { class: "titre cartes-titre", id: "message", text: t(pa.demande_titre) }), h("p", { class: "dis-sous", text: t(pa.demande_intro) }), carte];
  }
  // Les pas à pas, écrits en entier dans CHAQUE formation (elles se vendent séparément) : on touche un titre, les étapes s'ouvrent.
  function blocGuides(cles) {
    const sec = h("section", { class: "guides", id: "guides", "aria-labelledby": "titre-guides" }, h("h2", { class: "titre dis-titre", id: "titre-guides", text: t("Pas à pas :") }));
    cles.map(c => GUIDES[c]).filter(Boolean).forEach((g, i) => sec.append(h("details", { class: "guide", open: i === 0 && cles.length === 1 && !g.facultatif ? "" : null },
      h("summary", {}, h("span", { class: "guide-titre" }, h("b", { text: t(g.titre) }), h("small", { text: t(g.duree) })), icone("bas")),
      h("ol", {}, ...g.etapes.map(e => h("li", {}, h("span", { text: t(e) })))))));
    return sec;
  }
  function blocPerdu(phrase) {
    const boite = h("div", { class: "perdu-boite", id: "perdu-boite", hidden: true },
      h("p", { text: "Dis-moi simplement :" }), h("p", { class: "citation", html: "« " + avecTrous(phrase) + " »" }), boutonCopier(t(phrase)));
    const btn = h("button", { type: "button", class: "perdu-btn", "aria-expanded": "false", "aria-controls": "perdu-boite" }, icone("perdu"), h("span", { text: "Je suis perdu" }));
    btn.addEventListener("click", () => { const o = boite.hidden; boite.hidden = !o; btn.setAttribute("aria-expanded", String(o)); });
    return h("div", { class: "perdu" }, btn, boite);
  }
  // Les numéros des blocs : on touche un numéro, on y va.
  function etapes(f, ici) {
    const nav = h("nav", { class: "etapes", "aria-label": "Les blocs de la formation" });
    f.blocs.forEach((b, i) => {
      const n = i + 1, fait = estFait(f.slug, n);
      nav.append(h("a", { class: "etape" + (n === ici ? " ici" : fait ? " fait" : ""), href: `#/${f.slug}/${n}`, "aria-current": n === ici ? "page" : null,
        "aria-label": `Bloc ${n} : ${t(b.titre)}${fait ? ", fait" : ""}`, title: t(b.titre) }, h("span", { text: String(n) })));
    });
    return nav;
  }
  // En bas de chaque page : à gauche l'accueil, à droite la suite.
  function barreSuite(s, avant) {
    const suiv = h("a", { class: "suivant", href: s.href },
      h("span", { class: "haut", text: s.haut }), h("span", { class: "bas", text: s.bas }), h("span", { class: "fleche" }, icone("fleche")));
    if (avant) suiv.addEventListener("click", avant);
    return h("nav", { class: "suite", "aria-label": "Avancer" }, h("div", { class: "suite-in" },
      s.href !== "#/" ? h("a", { class: "chez", href: "#/" }, icone("accueil"), h("span", { text: "Accueil" })) : null, suiv));
  }

  // ---------- La vidéo ----------
  // Quitter un bloc DÉBRANCHE sa vidéo : sinon elle garde sa connexion, et après 5 ou 6 blocs la suivante ne démarre plus (vu le 17/12/2026).
  let videoActive = null;
  function arreteVideo() { if (videoActive) { const v = videoActive; videoActive = null; v.dataset.libere = "1"; try { v.pause(); v.removeAttribute("src"); v.load(); } catch (e) {} } document.body.classList.remove("en-lecture"); }
  function ecran(f, b, n) {
    const cle = b.cle || n;
    const box = h("div", { class: "ecran", id: "video" });
    if (!b.video) {
      box.append(h("div", { class: "ecran-prepa", role: "img", "aria-label": "Cette vidéo arrive bientôt" },
        h("span", { class: "fantome", "aria-hidden": "true", text: String(n) }),
        h("div", { class: "contenu", "aria-hidden": "true" }, h("span", { class: "etiquette", text: "Cette vidéo arrive bientôt" }))));
      return box;
    }
    const pos = prog(f.slug).pos[cle] || 0;
    const v = h("video", { preload: "none", playsinline: true, poster: url(b.affiche) || null, src: url(b.video) });
    if (b.soustitres) {
      const piste = h("track", { kind: "subtitles", srclang: "fr", label: "Français" });
      fetch(url(b.soustitres)).then(r => r.ok ? r.text() : Promise.reject()).then(txt => {
        piste.src = URL.createObjectURL(new Blob([/^WEBVTT/.test(txt) ? txt : "WEBVTT\n\n" + txt], { type: "text/vtt" }));
      }).catch(() => piste.remove());
      v.append(piste);
    }
    // Pendant la lecture, la barre du bas s'efface pour ne pas couvrir les commandes de la vidéo ; elle revient à la pause et à la fin.
    v.addEventListener("play", () => document.body.classList.add("en-lecture"));
    v.addEventListener("pause", () => document.body.classList.remove("en-lecture"));
    v.addEventListener("ended", () => document.body.classList.remove("en-lecture"));
    let dernier = 0;
    v.addEventListener("timeupdate", () => { if (Math.abs(v.currentTime - dernier) > 3) { dernier = v.currentTime; prog(f.slug).pos[cle] = Math.floor(dernier); sauve(); } });
    v.addEventListener("ended", () => {
      prog(f.slug).pos[cle] = 0; sauve();
      // En plein écran, on en sort : la suite se choisit sur la page.
      try { if (document.fullscreenElement) document.exitFullscreen(); else if (v.webkitDisplayingFullscreen) v.webkitExitFullscreen(); } catch (e) {}
      const voir = document.getElementById("mission") || document.getElementById("dis-moi");
      const panneau = h("div", { class: "fin-video" }, h("div", { class: "contenu" },
        h("p", { class: "titre", text: b.mission ? t("À toi de jouer !") : voir ? "Maintenant, à toi." : "La suite ?" }),
        h("div", { class: "actions" },
          voir ? h("button", { type: "button", class: "btn principal", onclick: () => { panneau.remove(); voir.scrollIntoView({ behavior: MOINS_DE_MOUVEMENT.matches ? "auto" : "smooth" }); } }, h("span", { text: t(b.mission ? "Voir ma mission" : "Dis-moi ça") }), icone("bas"))
            : null,
          h("a", { class: voir ? "btn" : "btn principal", href: n < f.blocs.length ? `#/${f.slug}/${n + 1}` : `#/${f.slug}/fin`, onclick: () => marqueFait(f.slug, n) }, h("span", { text: n < f.blocs.length ? "Bloc suivant" : "J’ai fini" }), icone("fleche")),
          h("button", { type: "button", class: "btn", onclick: () => { panneau.remove(); v.currentTime = 0; v.play(); } }, icone("revoir"), h("span", { text: "Revoir" })))));
      box.append(panneau);
    });
    const jouer = h("button", { type: "button", class: "ecran-jouer", style: b.affiche ? `--img:url("${url(b.affiche)}")` : null,
      "aria-label": `Lancer la vidéo du bloc ${n}${b.duree ? ", " + duree(b.duree) : ""}${pos > 5 ? ", reprise à " + duree(pos) : ""}` },
      h("span", { class: "rond" }, icone("jouer")),
      pos > 5 ? h("span", { class: "reprise", text: `Reprise à ${duree(pos)}` }) : b.duree ? h("span", { class: "reprise", text: duree(b.duree) }) : null);
    jouer.addEventListener("click", () => {
      jouer.remove(); v.controls = true; videoActive = v;
      if (pos > 5) v.addEventListener("loadedmetadata", () => { if (pos < v.duration - 5) v.currentTime = pos; }, { once: true });
      const p = v.play(); if (p && p.catch) p.catch(() => {});
      v.focus();
    });
    // Une vidéo en panne : la page ouverte est peut-être ancienne (vidéo remplacée depuis) → on recharge une fois tout seul ; sinon un bouton « Réessayer ».
    v.addEventListener("error", () => {
      if (v.dataset.libere || !v.getAttribute("src")) return;
      videoActive = null; document.body.classList.remove("en-lecture");
      box.replaceChildren(h("div", { class: "ecran-prepa" }, h("div", { class: "contenu" }, h("span", { class: "etiquette", text: "La vidéo ne se charge pas." }),
        h("button", { type: "button", class: "btn", onclick: () => box.replaceWith(ecran(f, b, n)) }, icone("revoir"), h("span", { text: "Réessayer" })))));
      fetch("config.js?x=" + Date.now(), { cache: "no-store" }).then(r => r.text()).then(x => {
        const m = /version:\s*"([^"]+)"/.exec(x); let deja = ""; try { deja = sessionStorage.getItem("crea-recharge") || ""; } catch (e) { return; }
        if (m && m[1] !== CFG.version && deja !== m[1]) { sessionStorage.setItem("crea-recharge", m[1]); location.reload(); }
      }).catch(() => {});
    });
    box.append(v, jouer);
    return box;
  }

  // ---------- Fin d'une formation ----------
  function vueFin(f) {
    document.title = `C’est fini · ${t(f.titre)}`;
    const N = f.blocs.length, faits = nbFaits(f), manque = prochain(f);
    const page = h("div", { class: "page" });
    page.append(h("a", { class: "retour", href: "#/" + f.slug }, icone("retour"), h("span", { text: `Voir les ${N} blocs` })));
    const reste = N - faits;
    page.append(h("section", { class: "fin" },
      manque ? null : h("span", { html: SCEAU }),
      h("h1", { class: "titre", text: !manque ? "Bravo. Tu l’as fait." : !faits ? `Commence par le bloc ${manque}.` : reste === 1 ? "Presque fini." : `Encore ${reste} blocs.` }),
      h("p", { text: !manque
        ? t(f.fin || "Tu as parlé, Claude a fait le reste.")
        : !faits ? `Tu n’as pas encore fait de bloc. Il y en a ${N}, un par un.`
        : reste === 1 ? `Il te reste un bloc : le bloc ${manque}.`
        : `Tu as fait ${faits} ${faits > 1 ? "blocs" : "bloc"} sur ${N}. Reprends au bloc ${manque}.` }),
      h("div", {}, pointsProg(f))));
    const autre = F.find(x => x !== f && ouverte(x));
    page.append(barreSuite(manque ? { href: `#/${f.slug}/${manque}`, haut: `Faire le bloc ${manque}`, bas: t(f.blocs[manque - 1].titre) }
             : autre ? { href: "#/" + autre.slug, haut: "Formation suivante", bas: t(autre.titre) }
                     : { href: "#/", haut: "Les formations", bas: "Retour à l’accueil" }));
    return page;
  }
  const SCEAU = '<svg class="sceau" viewBox="0 0 120 120" aria-hidden="true"><defs><path id="cercle" d="M60 60m-44 0a44 44 0 1 1 88 0a44 44 0 1 1-88 0"/></defs><circle cx="60" cy="60" r="57" fill="#101A2E"/><circle cx="60" cy="60" r="50" fill="none" stroke="#D6AB52" stroke-width="1.2" stroke-dasharray="2 4"/><text font-family="IBM Plex Mono, monospace" font-size="9.4" letter-spacing="2.6" fill="#D6AB52"><textPath href="#cercle">CRÉA DIGITAL · FORMATION FINIE ·</textPath></text><path d="M42 61l12 12 25-26" fill="none" stroke="#F5F2EC" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  // ---------- Démarrage ----------
  document.querySelector(".saut").addEventListener("click", e => { e.preventDefault(); const m = $("#contenu"); m.focus(); });
  fetch("donnees/formations.json?v=" + encodeURIComponent(CFG.version || "")).then(r => { if (!r.ok) throw new Error(r.status); return r.json(); }).then(d => {
    GUIDES = d.guides || {};
    F = (d.formations || []).filter(f => f && f.slug && f.titre).map(f => Object.assign({ blocs: [] }, f));
    F.forEach(f => { parSlug[f.slug] = f; });
    affiche({ y: history.state && typeof history.state.y === "number" ? history.state.y : 0 });
  }).catch(() => {
    $("#contenu").replaceChildren(h("div", { class: "page chargement" }, h("p", { text: "La page ne s’est pas chargée. Recharge-la dans un instant." })));
  });
})();
