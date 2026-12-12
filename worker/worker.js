// Snap2Cook production proxy — Cloudflare Worker
// Keeps the OpenAI key server-side (env.OPENAI_API_KEY secret).
// Endpoints: GET /health, POST /analyze {images, manualIngredients, language}
// Returns {text} on success, {error} otherwise — the shape the frontend expects.
// No secret is ever logged or returned.

const ALLOWED_ORIGINS = new Set([
  "https://mateuszfurmanski-droid.github.io",
]);

const MAX_IMAGES = 15; // matches frontend MAX_PHOTOS
const MAX_IMAGE_CHARS = 3_000_000; // ~2.2 MB binary as base64; frontend caps files at 2 MB unresized
const MAX_TOTAL_IMAGE_CHARS = 16_000_000;
const MAX_MANUAL_ITEMS = 50; // matches frontend MAX_MANUAL_INGREDIENTS
const MAX_MANUAL_ITEM_CHARS = 120;
const MAX_BODY_BYTES = 18_000_000;

// Best-effort per-IP rate limit. In-memory only: resets when the isolate
// recycles and is not shared between isolates, so this is a cost safeguard,
// not a hard guarantee. For a hard limit add a Cloudflare rate-limiting rule
// or Turnstile in front of /analyze (dashboard, no code change needed).
const RATE_LIMIT = { maxRequests: 20, windowMs: 60 * 60 * 1000 }; // 20 analyses / hour / IP
const rateBuckets = new Map();

const HEADINGS = {
  en: { products: "Products", recipes: "Recipes", description: "Description", servings: "Servings", ingredients: "Ingredients", steps: "Steps" },
  pl: { products: "Produkty", recipes: "Przepisy", description: "Opis", servings: "Porcje", ingredients: "Składniki", steps: "Kroki" },
  de: { products: "Produkte", recipes: "Rezepte", description: "Beschreibung", servings: "Portionen", ingredients: "Zutaten", steps: "Schritte" },
  es: { products: "Productos", recipes: "Recetas", description: "Descripción", servings: "Porciones", ingredients: "Ingredientes", steps: "Pasos" },
  fr: { products: "Produits", recipes: "Recettes", description: "Description", servings: "Portions", ingredients: "Ingrédients", steps: "Étapes" },
};

// Same prompt wording as the frontend's direct mode, so the parsed format is identical.
const PROMPTS = {
  en: {
    system: "You extract ingredients from photos and generate simple recipes in English.",
    introPhotos: "You are a cooking assistant. Use the kitchen photos and the manual ingredient list together.",
    introNoPhotos: "You are a cooking assistant. Use the manual ingredient list. There are no photos.",
    manual: "Manual ingredients:", none: "(none)",
    task1Photos: "1) In \"{products}:\", list the food found in the photos and manual list. Include every manual ingredient, keep quantities, and do not duplicate items.",
    task1NoPhotos: "1) In \"{products}:\", list the food found in the manual list. Keep quantities and do not duplicate items.",
    task2: "2) In \"{recipes}:\", suggest exactly 3 simple dishes using those foods.",
    assume: "Assume salt, pepper, oil, water, flour and basic spices are available.",
    reply: "Reply in English, exactly in this format:", item: "item", dishName: "DISH NAME",
    descriptionExample: "short description", ingredientExample1: "ingredient 1 (200 g)",
    ingredientExample2: "ingredient 2 (2 pieces)", step1: "step 1", step2: "step 2",
    onlyFormat: "Add nothing outside this format.",
  },
  pl: {
    system: "Wyodrębniasz składniki ze zdjęć i tworzysz proste przepisy po polsku.",
    introPhotos: "Jesteś asystentem kulinarnym. Użyj razem zdjęć kuchni i ręcznej listy składników.",
    introNoPhotos: "Jesteś asystentem kulinarnym. Użyj ręcznej listy składników. Nie ma zdjęć.",
    manual: "Ręczne składniki:", none: "(brak)",
    task1Photos: "1) W sekcji „{products}:” wypisz jedzenie znalezione na zdjęciach i na ręcznej liście. Uwzględnij każdy ręczny składnik, zachowaj ilości i nie dubluj pozycji.",
    task1NoPhotos: "1) W sekcji „{products}:” wypisz jedzenie z ręcznej listy. Zachowaj ilości i nie dubluj pozycji.",
    task2: "2) W sekcji „{recipes}:” zaproponuj dokładnie 3 proste dania z tych produktów.",
    assume: "Załóż, że dostępne są sól, pieprz, olej, woda, mąka i podstawowe przyprawy.",
    reply: "Odpowiedz po polsku, dokładnie w tym formacie:", item: "pozycja", dishName: "NAZWA DANIA",
    descriptionExample: "krótki opis", ingredientExample1: "składnik 1 (200 g)",
    ingredientExample2: "składnik 2 (2 szt.)", step1: "krok 1", step2: "krok 2",
    onlyFormat: "Nie dodawaj nic poza tym formatem.",
  },
  de: {
    system: "Du erkennst Zutaten auf Fotos und erstellst einfache Rezepte auf Deutsch.",
    introPhotos: "Du bist ein Kochassistent. Nutze die Küchenfotos und die manuelle Zutatenliste zusammen.",
    introNoPhotos: "Du bist ein Kochassistent. Nutze die manuelle Zutatenliste. Es gibt keine Fotos.",
    manual: "Manuelle Zutaten:", none: "(keine)",
    task1Photos: "1) Liste unter „{products}:“ die Lebensmittel aus den Fotos und der manuellen Liste auf. Nimm jede manuelle Zutat auf, behalte Mengen bei und vermeide Duplikate.",
    task1NoPhotos: "1) Liste unter „{products}:“ die Lebensmittel aus der manuellen Liste auf. Behalte Mengen bei und vermeide Duplikate.",
    task2: "2) Schlage unter „{recipes}:“ genau 3 einfache Gerichte mit diesen Lebensmitteln vor.",
    assume: "Gehe davon aus, dass Salz, Pfeffer, Öl, Wasser, Mehl und grundlegende Gewürze vorhanden sind.",
    reply: "Antworte auf Deutsch, genau in diesem Format:", item: "Position", dishName: "GERICHTNAME",
    descriptionExample: "kurze Beschreibung", ingredientExample1: "Zutat 1 (200 g)",
    ingredientExample2: "Zutat 2 (2 Stück)", step1: "Schritt 1", step2: "Schritt 2",
    onlyFormat: "Füge nichts außerhalb dieses Formats hinzu.",
  },
  es: {
    system: "Extraes ingredientes de fotos y generas recetas sencillas en español.",
    introPhotos: "Eres un asistente de cocina. Usa juntas las fotos de la cocina y la lista manual de ingredientes.",
    introNoPhotos: "Eres un asistente de cocina. Usa la lista manual de ingredientes. No hay fotos.",
    manual: "Ingredientes manuales:", none: "(ninguno)",
    task1Photos: "1) En «{products}:», enumera los alimentos de las fotos y de la lista manual. Incluye cada ingrediente manual, conserva las cantidades y no dupliques elementos.",
    task1NoPhotos: "1) En «{products}:», enumera los alimentos de la lista manual. Conserva las cantidades y no dupliques elementos.",
    task2: "2) En «{recipes}:», sugiere exactamente 3 platos sencillos con esos alimentos.",
    assume: "Supón que hay sal, pimienta, aceite, agua, harina y especias básicas.",
    reply: "Responde en español, exactamente con este formato:", item: "elemento", dishName: "NOMBRE DEL PLATO",
    descriptionExample: "descripción breve", ingredientExample1: "ingrediente 1 (200 g)",
    ingredientExample2: "ingrediente 2 (2 piezas)", step1: "paso 1", step2: "paso 2",
    onlyFormat: "No añadas nada fuera de este formato.",
  },
  fr: {
    system: "Tu extrais les ingrédients des photos et génères des recettes simples en français.",
    introPhotos: "Tu es un assistant culinaire. Utilise ensemble les photos de la cuisine et la liste manuelle d’ingrédients.",
    introNoPhotos: "Tu es un assistant culinaire. Utilise la liste manuelle d’ingrédients. Il n’y a pas de photos.",
    manual: "Ingrédients manuels :", none: "(aucun)",
    task1Photos: "1) Dans «{products}:», liste les aliments des photos et de la liste manuelle. Inclus chaque ingrédient manuel, conserve les quantités et évite les doublons.",
    task1NoPhotos: "1) Dans «{products}:», liste les aliments de la liste manuelle. Conserve les quantités et évite les doublons.",
    task2: "2) Dans «{recipes}:», propose exactement 3 plats simples avec ces aliments.",
    assume: "Suppose que sel, poivre, huile, eau, farine et épices de base sont disponibles.",
    reply: "Réponds en français, exactement dans ce format :", item: "élément", dishName: "NOM DU PLAT",
    descriptionExample: "courte description", ingredientExample1: "ingrédient 1 (200 g)",
    ingredientExample2: "ingrédient 2 (2 pièces)", step1: "étape 1", step2: "étape 2",
    onlyFormat: "N’ajoute rien en dehors de ce format.",
  },
};

function isAllowedOrigin(origin) {
  if (!origin) return false;
  if (ALLOWED_ORIGINS.has(origin)) return true;
  try {
    const url = new URL(origin);
    // Local development / Capacitor WebView (https://localhost)
    return url.hostname === "localhost" || url.hostname === "127.0.0.1";
  } catch {
    return false;
  }
}

function corsHeaders(origin) {
  return {
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    "Access-Control-Max-Age": "86400",
    Vary: "Origin",
  };
}

function jsonResponse(body, status, origin) {
  const headers = { "Content-Type": "application/json", "Cache-Control": "no-store" };
  if (origin && isAllowedOrigin(origin)) Object.assign(headers, corsHeaders(origin));
  return new Response(JSON.stringify(body), { status, headers });
}

function rateLimited(ip) {
  const now = Date.now();
  const cutoff = now - RATE_LIMIT.windowMs;
  let hits = (rateBuckets.get(ip) || []).filter((t) => t > cutoff);
  if (hits.length >= RATE_LIMIT.maxRequests) {
    rateBuckets.set(ip, hits);
    return true;
  }
  hits.push(now);
  rateBuckets.set(ip, hits);
  if (rateBuckets.size > 10000) rateBuckets.clear(); // crude memory guard
  return false;
}

const DATA_URL_RE = /^data:image\/(jpeg|jpg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/;

function validate(payload) {
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    return { error: "Invalid request body." };
  }
  const language = typeof payload.language === "string" ? payload.language.slice(0, 2).toLowerCase() : "en";
  if (!HEADINGS[language]) return { error: "Unsupported language." };

  const images = payload.images === undefined ? [] : payload.images;
  if (!Array.isArray(images)) return { error: "images must be an array." };
  if (images.length > MAX_IMAGES) return { error: `Too many images (max ${MAX_IMAGES}).` };
  let totalChars = 0;
  for (const img of images) {
    if (typeof img !== "string" || !DATA_URL_RE.test(img)) {
      return { error: "Each image must be a base64 data URL (jpeg, png, webp or gif)." };
    }
    if (img.length > MAX_IMAGE_CHARS) return { error: "An image is too large." };
    totalChars += img.length;
    if (totalChars > MAX_TOTAL_IMAGE_CHARS) return { error: "Images are too large in total." };
  }

  const manualRaw = payload.manualIngredients === undefined ? [] : payload.manualIngredients;
  if (!Array.isArray(manualRaw)) return { error: "manualIngredients must be an array." };
  if (manualRaw.length > MAX_MANUAL_ITEMS) return { error: `Too many ingredients (max ${MAX_MANUAL_ITEMS}).` };
  const manualIngredients = [];
  for (const item of manualRaw) {
    if (typeof item !== "string") return { error: "Each ingredient must be text." };
    const clean = item.replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, MAX_MANUAL_ITEM_CHARS);
    if (clean) manualIngredients.push(clean);
  }

  if (images.length === 0 && manualIngredients.length === 0) {
    return { error: "Add a photo or an ingredient." };
  }
  return { images, manualIngredients, language };
}

function buildPrompt(manualIngredients, hasPhotos, language) {
  const headings = HEADINGS[language];
  const prompt = PROMPTS[language];
  const manualText = manualIngredients.length
    ? manualIngredients.map((item) => "- " + item).join("\n")
    : prompt.none;
  const task1 = (hasPhotos ? prompt.task1Photos : prompt.task1NoPhotos).replace("{products}", headings.products);
  const task2 = prompt.task2.replace("{recipes}", headings.recipes);
  return `${hasPhotos ? prompt.introPhotos : prompt.introNoPhotos}\n\n${prompt.manual}\n${manualText}\n\n${task1}\n${task2}\n${prompt.assume}\n\n${prompt.reply}\n\n${headings.products}:\n- ${prompt.item} 1\n- ${prompt.item} 2\n- ${prompt.item} 3\n\n${headings.recipes}:\n1. ${prompt.dishName}\n${headings.description}: ${prompt.descriptionExample}.\n${headings.servings}: 2\n${headings.ingredients}:\n- ${prompt.ingredientExample1}\n- ${prompt.ingredientExample2}\n${headings.steps}:\n- ${prompt.step1}\n- ${prompt.step2}\n\n2. ${prompt.dishName}\n${headings.description}: ...\n${headings.servings}: ...\n${headings.ingredients}:\n- ... (g)\n${headings.steps}:\n- ...\n\n3. ${prompt.dishName}\n${headings.description}: ...\n${headings.servings}: ...\n${headings.ingredients}:\n- ... (g)\n${headings.steps}:\n- ...\n\n${prompt.onlyFormat}\n`;
}

async function handleAnalyze(request, env, origin) {
  const contentLength = Number(request.headers.get("content-length") || 0);
  if (contentLength > MAX_BODY_BYTES) return jsonResponse({ error: "Request too large." }, 413, origin);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return jsonResponse({ error: "Invalid JSON." }, 400, origin);
  }

  const checked = validate(payload);
  if (checked.error) return jsonResponse({ error: checked.error }, 400, origin);
  const { images, manualIngredients, language } = checked;

  if (!env.OPENAI_API_KEY) {
    return jsonResponse({ error: "Server is not configured yet. Please try again later." }, 503, origin);
  }

  const ip = request.headers.get("cf-connecting-ip") || "unknown";
  if (rateLimited(ip)) {
    return jsonResponse({ error: "Too many analyses. Please wait and try again." }, 429, origin);
  }

  const body = {
    model: env.OPENAI_MODEL || "gpt-4o-mini",
    temperature: 0.5,
    max_tokens: 1500,
    messages: [
      { role: "system", content: PROMPTS[language].system },
      {
        role: "user",
        content: [
          { type: "text", text: buildPrompt(manualIngredients, images.length > 0, language) },
          ...images.map((url) => ({ type: "image_url", image_url: { url } })),
        ],
      },
    ],
  };

  let res;
  try {
    res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: "Bearer " + env.OPENAI_API_KEY,
      },
      body: JSON.stringify(body),
    });
  } catch {
    return jsonResponse({ error: "AI service unreachable. Try again." }, 502, origin);
  }

  if (!res.ok) {
    // Do not forward upstream detail (may echo request data); map to safe messages.
    if (res.status === 429) return jsonResponse({ error: "AI limit reached. Try again later." }, 429, origin);
    if (res.status === 400) return jsonResponse({ error: "AI rejected the request." }, 400, origin);
    return jsonResponse({ error: "AI service error. Try again." }, 502, origin);
  }

  let data;
  try {
    data = await res.json();
  } catch {
    return jsonResponse({ error: "AI service error. Try again." }, 502, origin);
  }
  const text = data?.choices?.[0]?.message?.content;
  if (typeof text !== "string" || !text.trim()) {
    return jsonResponse({ error: "Empty AI response. Try again." }, 502, origin);
  }
  return jsonResponse({ text }, 200, origin);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("origin");

    if (request.method === "OPTIONS") {
      if (!isAllowedOrigin(origin)) return new Response(null, { status: 403 });
      return new Response(null, { status: 204, headers: corsHeaders(origin) });
    }

    if (url.pathname === "/health") {
      if (request.method !== "GET") return jsonResponse({ error: "Method not allowed." }, 405, origin);
      return jsonResponse(
        { ok: true, service: "snap2cook-proxy", configured: Boolean(env.OPENAI_API_KEY) },
        200,
        origin
      );
    }

    if (url.pathname === "/analyze") {
      if (request.method !== "POST") return jsonResponse({ error: "Method not allowed." }, 405, origin);
      // Browser calls must come from the app origin. Requests without an
      // Origin header (curl, health checks) still face validation + rate limit.
      if (origin && !isAllowedOrigin(origin)) {
        return jsonResponse({ error: "Origin not allowed." }, 403, null);
      }
      return handleAnalyze(request, env, origin);
    }

    return jsonResponse({ error: "Not found." }, 404, origin);
  },
};
