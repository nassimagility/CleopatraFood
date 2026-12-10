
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

    if (!env.DB) {
      return json({
        success: false,
        message: "Base de données D1 non connectée."
      }, 503);
    }

    const url = new URL(request.url);
    const path = url.pathname;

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

        // Les frais seront confirmés par le restaurant.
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
      console.error("Erreur Worker:", error);

      return json({
        success: false,
        message: "Erreur interne du serveur."
      }, 500);
    }
  }
};
