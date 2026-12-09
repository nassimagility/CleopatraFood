
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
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
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (!env.DB) {
      return json({
        success: false,
        message: "Base de données D1 non connectée."
      }, 503);
    }

    const url = new URL(request.url);
    const path = url.pathname;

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

      // 2. LISTE DES CATÉGORIES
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

      // 3. LISTE DES PRODUITS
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
          statement = env.DB.prepare(query + " ORDER BY P.Id DESC").bind(id);
        } else {
          statement = env.DB.prepare(query + " ORDER BY P.Id DESC");
        }

        const result = await statement.all();

        return json({
          success: true,
          produits: result.results
        });
      }

      // 4. ENREGISTRER UNE COMMANDE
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

        const client = body.client;
        const articles = body.articles;
        const notes = String(body.notes || "").trim().slice(0, 1000);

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

       
        // Vérifier les articles et calculer les prix depuis D1.
        // Chaque ligne reste indépendante pour préserver le choix de viande.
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

          const taille = String(article.taille || "").trim().toUpperCase();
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
} else if (!taille) {
    prix = Number(produit.Prix);
} else {
    return json({
        success: false,
        message: "Taille invalide."
    }, 400);
}

if (!Number.isFinite(prix) || prix <= 0) {
    return json({
        success: false,
        message: "Prix indisponible pour la taille choisie."
    }, 400);
}

const total = prix * quantite;

let nomProduit = produit.NomAr;

if (taille) {
    nomProduit += ` - ${taille}`;
}

if (viande) {
    nomProduit += ` - ${viande}`;
}

          lignes.push({
            produitId: produit.Id,
            nom: nomProduit,
            prix,
            quantite,
            total
          });

          totalProduits += total;
        }


        // Vérifier la zone de livraison et son tarif.
        const quartier = String(client.quartier).trim();

        const zone = await env.DB.prepare(`
          SELECT Id, Nom, FraisLivraison
          FROM ZonesLivraison
          WHERE Actif = 1 AND LOWER(TRIM(Nom)) = LOWER(TRIM(?))
          LIMIT 1
        `).bind(quartier).first();

        if (!zone) {
          return json({
            success: false,
            message: "Zone de livraison non configurée. Contactez le restaurant."
          }, 400);
        }

        const fraisLivraison = Number(zone.FraisLivraison);
        const totalCommande = totalProduits + fraisLivraison;

        // Enregistrer le client.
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

        // Enregistrer la commande.
        const commandeResult = await env.DB.prepare(`
          INSERT INTO Commandes
          (ClientId, TotalProduits, FraisLivraison, TotalCommande, Statut, Notes)
          VALUES (?, ?, ?, ?, 'Nouvelle', ?)
        `).bind(
          clientId,
          totalProduits,
          fraisLivraison,
          totalCommande,
          notes
        ).run();

        const commandeId = commandeResult.meta.last_row_id;

        // Enregistrer les détails de la commande.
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
          message: "Commande enregistrée avec succès.",
          commandeId,
          totalProduits,
          fraisLivraison,
          totalCommande,
          statut: "Nouvelle"
        }, 201);
      }

      // 5. ROUTE INTROUVABLE
      return json({
        success: false,
        message: "Route introuvable"
      }, 404);

    } catch (error) {
      return json({
        success: false,
        message: "Erreur interne du serveur."
      }, 500);
    }
  }
};
