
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
          "Content-Type": "application/json; charset=utf-8"
        }
      });

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    if (url.pathname === "/api/status" && request.method === "GET") {
      if (!env.DB) {
        return json({
          success: false,
          serveur: "Cleopatra Food",
          database: "Non connectée",
          message: "La liaison D1 DB n'est pas encore configurée."
        }, 503);
      }

      try {
        await env.DB.prepare("SELECT 1").first();

        return json({
          success: true,
          serveur: "Cleopatra Food",
          database: "Connectée",
          message: "Serveur opérationnel"
        });
      } catch (error) {
        return json({
          success: false,
          serveur: "Cleopatra Food",
          database: "Erreur",
          message: error.message
        }, 500);
      }
    }

    return json({
      success: false,
      message: "Route introuvable"
    }, 404);
  }
};

