const ADMIN_HTML = String.raw`<!DOCTYPE html>
<html lang="fr">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Cleopatra Food - Administration</title>
<style>
*{box-sizing:border-box}
body{margin:0;background:#f5f3ef;color:#252525;font-family:Arial,sans-serif}
header{background:#29251f;color:white;padding:20px 24px;display:flex;justify-content:space-between;align-items:center;gap:12px}
header h1{margin:0;font-size:22px}
header small{color:#d9c9a9}
button{border:0;border-radius:8px;padding:11px 16px;background:#92713c;color:white;font-weight:bold;cursor:pointer}
button:hover{opacity:.88}
button.secondary{background:#e8e3da;color:#29251f}
button.danger{background:#a83c35}
main{max-width:1200px;margin:25px auto;padding:0 16px}
.panel{background:white;padding:22px;border-radius:12px;box-shadow:0 2px 12px #0000000b;margin-bottom:20px}
.hidden{display:none!important}
input,select{width:100%;padding:12px;border:1px solid #d8d3ca;border-radius:8px;font-size:15px;background:white}
label{display:block;font-weight:bold;margin:12px 0 6px}
.login{max-width:420px;margin:70px auto}
.login h2{margin-top:0}
.stats{display:grid;grid-template-columns:repeat(4,1fr);gap:14px;margin-bottom:20px}
.stat{background:white;padding:18px;border-radius:12px;box-shadow:0 2px 12px #00000009}
.stat span{display:block;color:#777;font-size:13px;margin-bottom:8px}
.stat strong{font-size:25px}
.toolbar{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
.table-wrap{overflow-x:auto}
table{width:100%;border-collapse:collapse;min-width:750px}
th,td{text-align:left;padding:13px 10px;border-bottom:1px solid #eee;font-size:14px}
th{color:#777;font-size:12px}
.status{display:inline-block;background:#eee8dc;color:#594522;padding:5px 9px;border-radius:20px;font-size:12px}
.pending{color:#a45b12;font-weight:bold}
.detail-grid{display:grid;grid-template-columns:repeat(2,1fr);gap:12px}
.info{background:#f8f7f4;padding:12px;border-radius:8px;overflow-wrap:anywhere}
.info small{display:block;color:#777;margin-bottom:5px}
.actions{display:flex;gap:10px;flex-wrap:wrap;margin-top:18px}
.message{margin-top:12px;font-size:14px}
.error{color:#b42318}
.success{color:#16804a}
.article-table{margin-top:15px}
@media(max-width:700px){
 .stats{grid-template-columns:repeat(2,1fr)}
 header{padding:16px}
 header h1{font-size:18px}
 .detail-grid{grid-template-columns:1fr}
 main{margin:16px auto}
 .panel{padding:16px}
}
</style>
</head>
<body>
<header>
  <div>
    <h1>Cleopatra Food</h1>
    <small>Administration des commandes</small>
  </div>
  <button id="logout" class="danger hidden">Déconnexion</button>
</header>

<main>
  <section id="loginPanel" class="panel login">
    <h2>Connexion administrateur</h2>
    <p>Accédez à la gestion des commandes du restaurant.</p>
    <form id="loginForm">
      <label for="password">Mot de passe</label>
      <input id="password" type="password" required autocomplete="current-password">
      <div class="actions">
        <button type="submit">Se connecter</button>
      </div>
    </form>
    <p id="loginMessage" class="message"></p>
  </section>

  <section id="dashboard" class="hidden">
    <div class="toolbar" style="margin-bottom:18px">
      <div>
        <h2 style="margin:0">Tableau de bord</h2>
        <small>Gestion des commandes en temps réel sur demande</small>
      </div>
      <div style="display:flex;gap:10px;flex-wrap:wrap">
  <button id="soundToggle" class="secondary">Activer le son</button>
  <div style="display:flex;gap:10px;flex-wrap:wrap">
    <button id="soundToggle" class="secondary">Activer le son</button>
    <button id="refresh">Actualiser</button>
</div>
</div>
    </div>

    <div class="stats">
      <div class="stat"><span>Total commandes</span><strong id="countAll">0</strong></div>
      <div class="stat"><span>Nouvelles</span><strong id="countNew">0</strong></div>
      <div class="stat"><span>En préparation</span><strong id="countPrep">0</strong></div>
      <div class="stat"><span>Livrées</span><strong id="countDelivered">0</strong></div>
    </div>

    <section class="panel">
      <div class="toolbar">
        <h3>Commandes reçues</h3>
        <span id="orderCount"></span>
      </div>
      <div class="table-wrap">
        <table>
          <thead>
            <tr>
              <th>N°</th>
              <th>Client</th>
              <th>Téléphone</th>
              <th>Produits</th>
              <th>Livraison</th>
              <th>Total</th>
              <th>Statut</th>
              <th>Détails</th>
            </tr>
          </thead>
          <tbody id="ordersBody"></tbody>
        </table>
      </div>
      <p id="listMessage" class="message"></p>
    </section>

    <section id="detailPanel" class="panel hidden">
      <div class="toolbar">
        <h3 id="detailTitle">Détails de la commande</h3>
        <button id="closeDetail" class="secondary">Fermer</button>
      </div>

      <div class="detail-grid" id="clientInfo"></div>

      <h3>Articles commandés</h3>
      <div class="table-wrap">
        <table class="article-table">
          <thead>
            <tr><th>Produit</th><th>Prix unitaire</th><th>Quantité</th><th>Total</th></tr>
          </thead>
          <tbody id="articlesBody"></tbody>
        </table>
      </div>

      <div class="detail-grid" style="margin-top:18px">
        <div class="info">
          <small>Sous-total des produits</small>
          <strong id="subtotal"></strong>
        </div>
        <div class="info">
          <small>Total final</small>
          <strong id="finalTotal"></strong>
        </div>
      </div>

      <h3>Gestion de la commande</h3>
      <div class="detail-grid">
        <div>
          <label for="deliveryFee">Frais de livraison (DA)</label>
          <input id="deliveryFee" type="number" min="0" max="100000" step="1">
          <label style="font-weight:normal;margin-top:10px">
            <input id="confirmDeliveryFee" type="checkbox" style="width:auto;margin-right:6px">
            Confirmer les frais de livraison (y compris 0 DA)
          </label>
        </div>
        <div>
          <label for="orderStatus">Statut</label>
          <select id="orderStatus">
            <option>Nouvelle</option>
            <option>En attente de confirmation</option>
            <option>Confirmée</option>
            <option>En préparation</option>
            <option>Prête</option>
            <option>En livraison</option>
            <option>Livrée</option>
            <option>Annulée</option>
          </select>
        </div>
      </div>
      <p id="deliveryWarning" class="message pending"></p>
      <div class="actions">
        <button id="saveOrder">Enregistrer les modifications</button>
      </div>
      <p id="saveMessage" class="message"></p>
    </section>
  </section>
</main>

<script>
// ==================================
// NOTIFICATION SONORE
// ==================================

let sonActive = false;
let audioContext = null;

function jouerSon() {
  if (!sonActive || !audioContext) return;

  const oscillator = audioContext.createOscillator();
  const gain = audioContext.createGain();

  oscillator.connect(gain);
  gain.connect(audioContext.destination);

  oscillator.type = "sine";
  oscillator.frequency.value = 880;

  gain.gain.setValueAtTime(0.25, audioContext.currentTime);
  gain.gain.exponentialRampToValueAtTime(
    0.001,
    audioContext.currentTime + 0.5
  );

  oscillator.start();
  oscillator.stop(audioContext.currentTime + 0.5);
}

document.getElementById("soundToggle").addEventListener("click", async () => {
  try {
    audioContext = audioContext || new (
      window.AudioContext || window.webkitAudioContext
    )();

    await audioContext.resume();

    sonActive = true;

    const bouton = document.getElementById("soundToggle");
    bouton.textContent = "Son activé ✓";
    bouton.style.background = "#198754";

    jouerSon();
  } catch (error) {
    alert("Impossible d'activer le son dans ce navigateur.");
  }
});
let adminToken = "";
let selectedOrderId = null;
let currentOrder = null;

let knownOrderIds = null;
let pollingTimer = null;
const apiBase = window.location.origin;

function money(value) {
  return Number(value || 0).toLocaleString("fr-FR") + " DA";
}

function safe(value) {
  return String(value ?? "").replace(/[&<>"']/g, c => ({
    "&":"&amp;", "<":"&lt;", ">":"&gt;",
    '"':"&quot;", "'":"&#39;"
  })[c]);
}

function message(id, text, type) {
  const element = document.getElementById(id);
  element.textContent = text;
  element.className = "message " + (type || "");
}
async function api(path, options = {}) {
  const headers = {
    ...(options.headers || {}),
    "Content-Type": "application/json"
  };

  if (adminToken) {
    headers.Authorization = "Bearer " + adminToken;
  }

  const response = await fetch(apiBase + path, {
    ...options,
    headers
  });

  const data = await response.json();

  if (response.status === 401) {
    logout();
    throw new Error("Session expirée. Veuillez vous reconnecter.");
  }

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "Une erreur est survenue.");
  }

  return data;
}

document.getElementById("loginForm").addEventListener("submit", async event => {
  event.preventDefault();

  const passwordInput = document.getElementById("password");
  message("loginMessage", "Connexion en cours...");

  try {
    const result = await api("/api/admin/login", {
      method: "POST",
      body: JSON.stringify({ password: passwordInput.value })
    });

    adminToken = result.token;
    passwordInput.value = "";

    document.getElementById("loginPanel").classList.add("hidden");
    document.getElementById("dashboard").classList.remove("hidden");
    document.getElementById("logout").classList.remove("hidden");

        knownOrderIds = null;
    await loadOrders();

    // Éviter plusieurs actualisations simultanées
    if (pollingTimer) {
      clearInterval(pollingTimer);
    }

    pollingTimer = setInterval(() => {
      if (adminToken) {
        loadOrders();
      }
    }, 15000);

  } catch (error) {
    message("loginMessage", error.message, "error");
  }
});
function logout() {
  adminToken = "";
  if (pollingTimer) {
  clearInterval(pollingTimer);
  pollingTimer = null;
}

knownOrderIds = null;
  selectedOrderId = null;
  currentOrder = null;

  document.getElementById("dashboard").classList.add("hidden");
  document.getElementById("detailPanel").classList.add("hidden");
  document.getElementById("logout").classList.add("hidden");
  document.getElementById("loginPanel").classList.remove("hidden");
  message("loginMessage", "Vous êtes déconnecté.");
}

document.getElementById("logout").addEventListener("click", logout);
document.getElementById("refresh").addEventListener("click", loadOrders);

async function loadOrders() {
  message("listMessage", "Chargement des commandes...");

  try {
    const result = await api("/api/admin/commandes");
    const orders = result.commandes || [];
// Détecter les nouvelles commandes
const currentIds = new Set(orders.map(o => Number(o.Id)));

if (knownOrderIds !== null) {
  const nouvelleCommande = orders.some(
    o => !knownOrderIds.has(Number(o.Id))
  );

  if (nouvelleCommande) {
    jouerSon();
  }
}

// Mémoriser les commandes déjà connues
knownOrderIds = currentIds;
    

    document.getElementById("countAll").textContent = orders.length;
    document.getElementById("countNew").textContent =
      orders.filter(o => o.Statut === "Nouvelle").length;
    document.getElementById("countPrep").textContent =
      orders.filter(o => o.Statut === "En préparation").length;
    document.getElementById("countDelivered").textContent =
      orders.filter(o => o.Statut === "Livrée").length;
    document.getElementById("orderCount").textContent =
      orders.length + " commande(s)";

    const body = document.getElementById("ordersBody");

    if (orders.length === 0) {
      body.innerHTML = '<tr><td colspan="8">Aucune commande enregistrée.</td></tr>';
    } else {
      body.innerHTML = orders.map(o =>
        '<tr>' +
          '<td>#' + safe(o.Id) + '</td>' +
          '<td>' + safe(o.ClientNom) + '</td>' +
          '<td>' + safe(o.ClientTelephone) + '</td>' +
          '<td>' + safe(o.NombreArticles) + ' article(s)</td>' +
          '<td>' + (o.LivraisonAConfirmer ? '<span class="pending">À confirmer</span>' : money(o.FraisLivraison)) + '</td>' +
          '<td>' + money(o.TotalCommande) + '</td>' +
          '<td><span class="status">' + safe(o.Statut) + '</span></td>' +
          '<td><button data-order="' + Number(o.Id) + '">Voir</button></td>' +
        '</tr>'
      ).join("");

      body.querySelectorAll("button[data-order]").forEach(button => {
        button.addEventListener("click", () => openOrder(button.dataset.order));
      });
    }

    message("listMessage", "Liste actualisée.", "success");
  } catch (error) {
    message("listMessage", error.message, "error");
  }
}
async function openOrder(id) {
  try {
    const result = await api("/api/admin/commandes/" + encodeURIComponent(id));
    const order = result.commande;
    selectedOrderId = order.Id;
    currentOrder = order;

    document.getElementById("detailTitle").textContent =
      "Commande #" + order.Id;

    const fields = [
      ["Client", order.ClientNom],
      ["Téléphone", order.ClientTelephone],
      ["Adresse", order.ClientAdresse],
      ["Quartier", order.ClientQuartier],
      ["Date", order.DateCommande],
      ["Notes", order.Notes || "Aucune"]
    ];

    document.getElementById("clientInfo").innerHTML = fields.map(f =>
      '<div class="info"><small>' + safe(f[0]) + '</small>' + safe(f[1]) + '</div>'
    ).join("");

    document.getElementById("articlesBody").innerHTML =
      (result.articles || []).map(a =>
        '<tr>' +
          '<td>' + safe(a.NomProduit) + '</td>' +
          '<td>' + money(a.PrixUnitaire) + '</td>' +
          '<td>' + safe(a.Quantite) + '</td>' +
          '<td>' + money(a.Total) + '</td>' +
        '</tr>'
      ).join("");

    document.getElementById("subtotal").textContent =
      money(order.TotalProduits);
    document.getElementById("deliveryFee").value =
      Number(order.FraisLivraison || 0);
    document.getElementById("confirmDeliveryFee").checked = false;
    document.getElementById("orderStatus").value = order.Statut;

    updateTotalPreview();

    document.getElementById("deliveryWarning").textContent =
      order.LivraisonAConfirmer
        ? "Les frais de livraison doivent encore être confirmés."
        : "Les frais de livraison sont renseignés.";

    document.getElementById("detailPanel").classList.remove("hidden");
    message("saveMessage", "");
    document.getElementById("detailPanel").scrollIntoView({behavior:"smooth"});
  } catch (error) {
    alert(error.message);
  }
}

function updateTotalPreview() {
  const fee = Number(document.getElementById("deliveryFee").value || 0);
  const subtotal = Number(currentOrder?.TotalProduits || 0);
  document.getElementById("finalTotal").textContent =
    money(subtotal + fee);
}

document.getElementById("deliveryFee").addEventListener("input", updateTotalPreview);

document.getElementById("saveOrder").addEventListener("click", async () => {
  if (!selectedOrderId || !currentOrder) return;

  const feeInput = document.getElementById("deliveryFee");
  const fee = Number(feeInput.value);
  const status = document.getElementById("orderStatus").value;
  const confirmFee = document.getElementById("confirmDeliveryFee").checked;
  const oldFee = Number(currentOrder.FraisLivraison || 0);
  const feeChanged = fee !== oldFee;
  const sendFee = confirmFee || feeChanged;

  if (sendFee && (!Number.isFinite(fee) || fee < 0 || fee > 100000)) {
    message("saveMessage", "Veuillez saisir des frais de livraison valides.", "error");
    return;
  }

  const payload = { statut: status };
  if (sendFee) payload.fraisLivraison = fee;

  try {
    const result = await api(
      "/api/admin/commandes/" + selectedOrderId,
      {
        method: "PATCH",
        body: JSON.stringify(payload)
      }
    );

    currentOrder = { ...currentOrder, ...result.commande };
    document.getElementById("confirmDeliveryFee").checked = false;

    message("saveMessage",
      "Commande mise à jour. Total final : " + money(currentOrder.TotalCommande),
      "success");

    document.getElementById("deliveryWarning").textContent =
      currentOrder.LivraisonAConfirmer
        ? "Les frais de livraison doivent encore être confirmés."
        : "Les frais de livraison sont confirmés.";

    await loadOrders();
  } catch (error) {
    message("saveMessage", error.message, "error");
  }
});

document.getElementById("closeDetail").addEventListener("click", () => {
  document.getElementById("detailPanel").classList.add("hidden");
  selectedOrderId = null;
  currentOrder = null;
});
</script>
</body>
</html>`;
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, PATCH, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Authorization"
    };

    const json = (data, status = 200) =>
      new Response(JSON.stringify(data), {
        status,
        headers: {
          ...corsHeaders,
          "Content-Type": "application/json; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    const url = new URL(request.url);
    const path = url.pathname;

    // Page web d'administration.
    if ((path === "/admin" || path === "/admin/") && request.method === "GET") {
      return new Response(ADMIN_HTML, {
        status: 200,
        headers: {
          ...corsHeaders,
          "Content-Type": "text/html; charset=utf-8",
          "Cache-Control": "no-store"
        }
      });
    }

    if (!env.DB) {
      return json({
        success: false,
        message: "Base de données D1 non connectée."
      }, 503);
    }

    // Générer un jeton administrateur signé.
    async function creerJeton(secret) {
      const expiration = Math.floor(Date.now() / 1000) + (8 * 60 * 60);
      const contenu = btoa(JSON.stringify({
        role: "admin",
        exp: expiration
      }))
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");

      const key = await crypto.subtle.importKey(
        "raw",
        new TextEncoder().encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
      );

      const signature = await crypto.subtle.sign(
        "HMAC",
        key,
        new TextEncoder().encode(contenu)
      );

      const signatureBase64 = btoa(
        String.fromCharCode(...new Uint8Array(signature))
      )
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");

      return contenu + "." + signatureBase64;
    }

    // Vérifier le jeton administrateur.
    async function verifierJeton(token, secret) {
      try {
        if (!token || !secret) return false;

        const parties = token.split(".");
        if (parties.length !== 2) return false;

        const [contenu, signature] = parties;

        const key = await crypto.subtle.importKey(
          "raw",
          new TextEncoder().encode(secret),
          { name: "HMAC", hash: "SHA-256" },
          false,
          ["verify"]
        );

        const signatureNormalisee = signature
          .replace(/-/g, "+")
          .replace(/_/g, "/");

        const signatureComplete = Uint8Array.from(
          atob(signatureNormalisee + "=".repeat((4 - signatureNormalisee.length % 4) % 4)),
          c => c.charCodeAt(0)
        );

        const valide = await crypto.subtle.verify(
          "HMAC",
          key,
          signatureComplete,
          new TextEncoder().encode(contenu)
        );

        if (!valide) return false;

        const contenuNormalise = contenu
          .replace(/-/g, "+")
          .replace(/_/g, "/");

        const donnees = JSON.parse(
          atob(contenuNormalise + "=".repeat((4 - contenuNormalise.length % 4) % 4))
        );

        return donnees.role === "admin" &&
          donnees.exp > Math.floor(Date.now() / 1000);
      } catch {
        return false;
      }
    }

    try {
      // 1. STATUT DU SERVEUR
      if (path === "/api/status" && request.method === "GET") {
        await env.DB.prepare("SELECT 1").first();

        return json({
          success: true,
          serveur: "Cleopatra Food",
          database: "Connectée",
          message: "Serveur opérationnel"
        });
      }

      // 2. CONNEXION ADMINISTRATEUR
      if (path === "/api/admin/login" && request.method === "POST") {
        if (!env.ADMIN_PASSWORD) {
          return json({
            success: false,
            message: "Mot de passe administrateur non configuré."
          }, 503);
        }

        let body;

        try {
          body = await request.json();
        } catch {
          return json({
            success: false,
            message: "Format JSON invalide."
          }, 400);
        }

        if (
          typeof body?.password !== "string" ||
          body.password !== env.ADMIN_PASSWORD
        ) {
          return json({
            success: false,
            message: "Mot de passe incorrect."
          }, 401);
        }

        const token = await creerJeton(env.ADMIN_PASSWORD);

        return json({
          success: true,
          token,
          expiresIn: 28800,
          message: "Connexion administrateur réussie."
        });
      }

      // 3. VÉRIFICATION DE L'ACCÈS ADMINISTRATEUR
      if (path.startsWith("/api/admin/")) {
        const authorization = request.headers.get("Authorization") || "";
        const token = authorization.startsWith("Bearer ")
          ? authorization.substring(7)
          : "";

        const autorise = await verifierJeton(
          token,
          env.ADMIN_PASSWORD
        );

        if (!autorise) {
          return json({
            success: false,
            message: "Accès refusé. Veuillez vous reconnecter."
          }, 401);
        }
      }
      // 4. LISTE DES COMMANDES ADMINISTRATEUR
      if (
        path === "/api/admin/commandes" &&
        request.method === "GET"
      ) {
        const result = await env.DB.prepare(`
          SELECT
            C.Id,
            C.DateCommande,
            C.TotalProduits,
            C.FraisLivraison,
            C.TotalCommande,
            C.LivraisonAConfirmer,
            C.Statut,
            C.Notes,
            CL.Nom AS ClientNom,
            CL.Telephone AS ClientTelephone,
            CL.Adresse AS ClientAdresse,
            CL.Quartier AS ClientQuartier,
            COUNT(D.Id) AS NombreArticles
          FROM Commandes C
          LEFT JOIN Clients CL ON CL.Id = C.ClientId
          LEFT JOIN DetailsCommande D ON D.CommandeId = C.Id
          GROUP BY C.Id
          ORDER BY C.Id DESC
          LIMIT 200
        `).all();

        return json({
          success: true,
          commandes: result.results
        });
      }

      // 5. DÉTAILS D'UNE COMMANDE
      const detailMatch = path.match(
        /^\/api\/admin\/commandes\/(\d+)$/
      );

      if (
        detailMatch &&
        request.method === "GET"
      ) {
        const commandeId = Number(detailMatch[1]);

        const commande = await env.DB.prepare(`
          SELECT
            C.Id,
            C.DateCommande,
            C.TotalProduits,
            C.FraisLivraison,
            C.TotalCommande,
            C.LivraisonAConfirmer,
            C.Statut,
            C.Notes,
            CL.Nom AS ClientNom,
            CL.Telephone AS ClientTelephone,
            CL.Adresse AS ClientAdresse,
            CL.Quartier AS ClientQuartier
          FROM Commandes C
          LEFT JOIN Clients CL ON CL.Id = C.ClientId
          WHERE C.Id = ?
        `).bind(commandeId).first();

        if (!commande) {
          return json({
            success: false,
            message: "Commande introuvable."
          }, 404);
        }

        const details = await env.DB.prepare(`
          SELECT
            Id,
            ProduitId,
            NomProduit,
            PrixUnitaire,
            Quantite,
            Total
          FROM DetailsCommande
          WHERE CommandeId = ?
          ORDER BY Id ASC
        `).bind(commandeId).all();

        return json({
          success: true,
          commande,
          articles: details.results
        });
      }

      // 6. MODIFIER LES FRAIS ET LE STATUT
      if (
        detailMatch &&
        request.method === "PATCH"
      ) {
        const commandeId = Number(detailMatch[1]);

        let body;

        try {
          body = await request.json();
        } catch {
          return json({
            success: false,
            message: "Format JSON invalide."
          }, 400);
        }

        const commandeExistante = await env.DB.prepare(
          "SELECT Id FROM Commandes WHERE Id = ?"
        ).bind(commandeId).first();

        if (!commandeExistante) {
          return json({
            success: false,
            message: "Commande introuvable."
          }, 404);
        }

        const champs = [];
        const valeurs = [];

        if (Object.prototype.hasOwnProperty.call(body, "fraisLivraison")) {
          const frais = Number(body.fraisLivraison);

          if (
            !Number.isFinite(frais) ||
            frais < 0 ||
            frais > 100000
          ) {
            return json({
              success: false,
              message: "Frais de livraison invalides."
            }, 400);
          }

          champs.push("FraisLivraison = ?");
          valeurs.push(frais);

          champs.push("TotalCommande = TotalProduits + ?");
          valeurs.push(frais);

          champs.push("LivraisonAConfirmer = 0");
        }

        if (Object.prototype.hasOwnProperty.call(body, "statut")) {
          const statutsAutorises = [
            "Nouvelle",
            "En attente de confirmation",
            "Confirmée",
            "En préparation",
            "Prête",
            "En livraison",
            "Livrée",
            "Annulée"
          ];

          if (!statutsAutorises.includes(body.statut)) {
            return json({
              success: false,
              message: "Statut de commande invalide."
            }, 400);
          }

          champs.push("Statut = ?");
          valeurs.push(body.statut);
        }

        if (champs.length === 0) {
          return json({
            success: false,
            message: "Aucune modification demandée."
          }, 400);
        }

        valeurs.push(commandeId);

        await env.DB.prepare(`
          UPDATE Commandes
          SET ${champs.join(", ")}
          WHERE Id = ?
        `).bind(...valeurs).run();

        const commandeModifiee = await env.DB.prepare(`
          SELECT
            Id,
            TotalProduits,
            FraisLivraison,
            TotalCommande,
            LivraisonAConfirmer,
            Statut
          FROM Commandes
          WHERE Id = ?
        `).bind(commandeId).first();

        return json({
          success: true,
          message: "Commande mise à jour.",
          commande: commandeModifiee
        });
      }

      // 7. LISTE DES CATÉGORIES
      if (path === "/api/categories" && request.method === "GET") {
        const result = await env.DB.prepare(`
          SELECT Id, NomAr, NomFr, ImageUrl, Ordre
          FROM Categories
          WHERE Actif = 1
          ORDER BY Ordre ASC, Id ASC
        `).all();

        return json({
          success: true,
          categories: result.results
        });
      }
      
      // 8. LISTE DES PRODUITS
      if (path === "/api/produits" && request.method === "GET") {
        const categorieId = url.searchParams.get("categorieId");

        let query = `
          SELECT
            P.Id,
            P.CategorieId,
            P.NomAr,
            P.NomFr,
            P.Description,
            P.Prix,
            P.PrixM,
            P.PrixL,
            P.PrixXL,
            P.ImageUrl,
            P.Disponible,
            C.NomAr AS CategorieNomAr
          FROM Produits P
          LEFT JOIN Categories C ON C.Id = P.CategorieId
          WHERE P.Disponible = 1
        `;

        let statement;

        if (categorieId !== null) {
          const id = Number(categorieId);

          if (!Number.isInteger(id) || id <= 0) {
            return json({
              success: false,
              message: "Identifiant de catégorie invalide."
            }, 400);
          }

          query += " AND P.CategorieId = ?";
          statement = env.DB.prepare(
            query + " ORDER BY P.Id DESC"
          ).bind(id);
        } else {
          statement = env.DB.prepare(
            query + " ORDER BY P.Id DESC"
          );
        }

        const result = await statement.all();

        return json({
          success: true,
          produits: result.results
        });
      }

      // 9. ENREGISTRER UNE COMMANDE CLIENT
      if (path === "/api/commandes" && request.method === "POST") {
        let body;

        try {
          body = await request.json();
        } catch {
          return json({
            success: false,
            message: "Format JSON invalide."
          }, 400);
        }

        const client = body?.client;
        const articles = body?.articles;
        const notes = String(body?.notes || "").trim().slice(0, 1000);

        if (
          !client ||
          !String(client.nom || "").trim() ||
          !String(client.telephone || "").trim() ||
          !String(client.adresse || "").trim() ||
          !String(client.quartier || "").trim()
        ) {
          return json({
            success: false,
            message: "Veuillez remplir les informations du client."
          }, 400);
        }

        if (
          !Array.isArray(articles) ||
          articles.length === 0 ||
          articles.length > 30
        ) {
          return json({
            success: false,
            message: "La commande doit contenir entre 1 et 30 articles."
          }, 400);
        }

        const lignes = [];
        let totalProduits = 0;

        const viandesAutorisees = [
          "دجاج",
          "لحم مفروم",
          "كبدة",
          "مرقاز"
        ];

        for (const article of articles) {
          const produitId = Number(article.produitId);
          const quantite = Number(article.quantite);
          const viande = String(article.viande || "").trim();

          if (
            !Number.isInteger(produitId) ||
            produitId <= 0 ||
            !Number.isInteger(quantite) ||
            quantite <= 0 ||
            quantite > 50
          ) {
            return json({
              success: false,
              message: "Un article contient un identifiant ou une quantité invalide."
            }, 400);
          }

          if (
            viande &&
            !viandesAutorisees.includes(viande)
          ) {
            return json({
              success: false,
              message: "Choix de viande invalide."
            }, 400);
          }

          const produit = await env.DB.prepare(`
            SELECT Id, NomAr, Prix, PrixM, PrixL, PrixXL
            FROM Produits
            WHERE Id = ? AND Disponible = 1
          `).bind(produitId).first();

          if (!produit) {
            return json({
              success: false,
              message: `Produit indisponible : ${produitId}`
            }, 400);
          }

          const taille = String(article.taille || "")
            .trim()
            .toUpperCase();

          if (taille && !["M", "L", "XL"].includes(taille)) {
            return json({
              success: false,
              message: "Taille invalide."
            }, 400);
          }

          let prix;

          if (taille === "M") {
            prix = Number(produit.PrixM);
          } else if (taille === "L") {
            prix = Number(produit.PrixL);
          } else if (taille === "XL") {
            prix = Number(produit.PrixXL);
          } else {
            prix = Number(produit.Prix);
          }

          if (!Number.isFinite(prix) || prix <= 0) {
            return json({
              success: false,
              message: "Prix indisponible pour la taille choisie."
            }, 400);
          }

          const total = prix * quantite;
          let nomProduit = produit.NomAr;

          if (taille) nomProduit += ` - ${taille}`;
          if (viande) nomProduit += ` - ${viande}`;

          lignes.push({
            produitId: produit.Id,
            nom: nomProduit,
            prix,
            quantite,
            total
          });

          totalProduits += total;
        }

        const quartier = String(client.quartier).trim();
        const fraisLivraison = 0;
        const totalCommande = totalProduits;

        const notesCommande = [
          notes,
          "Frais de livraison à confirmer par le restaurant."
        ].filter(Boolean).join("\n");

        const clientResult = await env.DB.prepare(`
          INSERT INTO Clients (Nom, Telephone, Adresse, Quartier)
          VALUES (?, ?, ?, ?)
        `).bind(
          String(client.nom).trim().slice(0, 150),
          String(client.telephone).trim().slice(0, 30),
          String(client.adresse).trim().slice(0, 500),
          quartier.slice(0, 150)
        ).run();

        const clientId = clientResult.meta.last_row_id;

        const commandeResult = await env.DB.prepare(`
          INSERT INTO Commandes
          (
            ClientId,
            TotalProduits,
            FraisLivraison,
            TotalCommande,
            Statut,
            Notes,
            LivraisonAConfirmer
          )
          VALUES (?, ?, ?, ?, 'Nouvelle', ?, ?)
        `).bind(
          clientId,
          totalProduits,
          fraisLivraison,
          totalCommande,
          notesCommande,
          1
        ).run();

        const commandeId = commandeResult.meta.last_row_id;

        const detailStatements = lignes.map(ligne =>
          env.DB.prepare(`
            INSERT INTO DetailsCommande
            (CommandeId, ProduitId, NomProduit, PrixUnitaire, Quantite, Total)
            VALUES (?, ?, ?, ?, ?, ?)
          `).bind(
            commandeId,
            ligne.produitId,
            ligne.nom,
            ligne.prix,
            ligne.quantite,
            ligne.total
          )
        );

        await env.DB.batch(detailStatements);

        return json({
          success: true,
          message: "Commande enregistrée. Frais de livraison à confirmer par le restaurant.",
          commandeId,
          totalProduits,
          fraisLivraison,
          totalCommande,
          livraisonAConfirmer: true,
          statut: "Nouvelle"
        }, 201);
      }

      // 10. ROUTE INTROUVABLE
      return json({
        success: false,
        message: "Route introuvable"
      }, 404);

    } catch (error) {
      console.error("Erreur Worker Cleopatra Food:", error);

      return json({
        success: false,
        message: "Erreur interne du serveur."
      }, 500);
    }
  }
};
