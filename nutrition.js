// Snap2Cook — lokalne szacowanie wartości odżywczych (bez API i bez klucza).
// Wartości w tabeli są przybliżone, na 100 g produktu. Wynik zawsze oznaczaj
// użytkownikowi jako szacunek, nie jako dokładną informację żywieniową.
(function (global) {
  "use strict";

  // kcal, białko (g), tłuszcz (g), węglowodany (g) na 100 g;
  // defaultGrams = przyjęta porcja, gdy przepis nie podaje ilości.
  var TABLE = [
    { names: ["pierś z kurczaka", "piers z kurczaka", "filet z kurczaka", "kurczak"], kcal: 165, protein: 31, fat: 3.6, carbs: 0, defaultGrams: 150 },
    { names: ["wołowina mielona", "wolowina mielona", "mielona wołowina", "wołowina"], kcal: 250, protein: 26, fat: 15, carbs: 0, defaultGrams: 150 },
    { names: ["wieprzowina", "schab", "karkówka"], kcal: 242, protein: 27, fat: 14, carbs: 0, defaultGrams: 150 },
    { names: ["szynka"], kcal: 145, protein: 21, fat: 6, carbs: 1, defaultGrams: 40 },
    { names: ["kiełbasa", "kielbasa"], kcal: 300, protein: 14, fat: 27, carbs: 2, defaultGrams: 80 },
    { names: ["parówki", "parowki"], kcal: 300, protein: 12, fat: 27, carbs: 2, defaultGrams: 100 },
    { names: ["boczek"], kcal: 541, protein: 37, fat: 42, carbs: 1.4, defaultGrams: 40 },
    { names: ["łosoś", "losos"], kcal: 208, protein: 20, fat: 13, carbs: 0, defaultGrams: 150 },
    { names: ["tuńczyk", "tunczyk"], kcal: 132, protein: 28, fat: 1, carbs: 0, defaultGrams: 120 },
    { names: ["jajko", "jajka", "jajo"], kcal: 143, protein: 12.6, fat: 9.5, carbs: 0.7, defaultGrams: 50 },
    { names: ["mleko"], kcal: 64, protein: 3.3, fat: 3.6, carbs: 4.8, defaultGrams: 200 },
    { names: ["ser żółty", "ser zolty", "gouda", "cheddar"], kcal: 350, protein: 25, fat: 27, carbs: 0.1, defaultGrams: 30 },
    { names: ["mozzarella"], kcal: 280, protein: 28, fat: 17, carbs: 3.1, defaultGrams: 60 },
    { names: ["feta"], kcal: 264, protein: 14, fat: 21, carbs: 4.1, defaultGrams: 40 },
    { names: ["twaróg", "twarog"], kcal: 133, protein: 18, fat: 4.5, carbs: 3.5, defaultGrams: 100 },
    { names: ["jogurt naturalny", "jogurt"], kcal: 61, protein: 3.5, fat: 3.3, carbs: 4.7, defaultGrams: 150 },
    { names: ["śmietana", "smietana"], kcal: 195, protein: 2.8, fat: 18, carbs: 3.6, defaultGrams: 50 },
    { names: ["masło", "maslo"], kcal: 717, protein: 0.9, fat: 81, carbs: 0.1, defaultGrams: 10 },
    { names: ["olej", "oliwa"], kcal: 884, protein: 0, fat: 100, carbs: 0, defaultGrams: 10 },
    { names: ["majonez"], kcal: 680, protein: 1, fat: 75, carbs: 0.6, defaultGrams: 20 },
    { names: ["ketchup"], kcal: 112, protein: 1.3, fat: 0.1, carbs: 26, defaultGrams: 20 },
    { names: ["ziemniaki", "ziemniak"], kcal: 77, protein: 2, fat: 0.1, carbs: 17, defaultGrams: 200 },
    { names: ["ryż gotowany", "ryz gotowany"], kcal: 130, protein: 2.7, fat: 0.3, carbs: 28, defaultGrams: 180 },
    { names: ["ryż", "ryz"], kcal: 360, protein: 6.6, fat: 0.6, carbs: 79, defaultGrams: 70 },
    { names: ["makaron gotowany"], kcal: 158, protein: 5.8, fat: 0.9, carbs: 31, defaultGrams: 180 },
    { names: ["makaron"], kcal: 371, protein: 13, fat: 1.5, carbs: 75, defaultGrams: 80 },
    { names: ["kasza gryczana gotowana"], kcal: 92, protein: 3.4, fat: 0.6, carbs: 20, defaultGrams: 180 },
    { names: ["kasza gryczana", "kasza"], kcal: 343, protein: 13, fat: 3.4, carbs: 72, defaultGrams: 70 },
    { names: ["chleb"], kcal: 265, protein: 9, fat: 3.2, carbs: 49, defaultGrams: 70 },
    { names: ["bułka", "bulka"], kcal: 280, protein: 9, fat: 3.5, carbs: 52, defaultGrams: 60 },
    { names: ["tortilla"], kcal: 310, protein: 8, fat: 8, carbs: 51, defaultGrams: 60 },
    { names: ["mąka", "maka"], kcal: 364, protein: 10, fat: 1, carbs: 76, defaultGrams: 50 },
    { names: ["płatki owsiane", "platki owsiane", "owsianka"], kcal: 389, protein: 16.9, fat: 6.9, carbs: 66, defaultGrams: 50 },
    { names: ["pomidor", "pomidory"], kcal: 18, protein: 0.9, fat: 0.2, carbs: 3.9, defaultGrams: 120 },
    { names: ["ogórek", "ogorek"], kcal: 15, protein: 0.7, fat: 0.1, carbs: 3.6, defaultGrams: 100 },
    { names: ["cebula"], kcal: 40, protein: 1.1, fat: 0.1, carbs: 9.3, defaultGrams: 80 },
    { names: ["czosnek"], kcal: 149, protein: 6.4, fat: 0.5, carbs: 33, defaultGrams: 5 },
    { names: ["marchew", "marchewka"], kcal: 41, protein: 0.9, fat: 0.2, carbs: 10, defaultGrams: 80 },
    { names: ["papryka"], kcal: 31, protein: 1, fat: 0.3, carbs: 6, defaultGrams: 100 },
    { names: ["brokuł", "brokul", "brokuły"], kcal: 34, protein: 2.8, fat: 0.4, carbs: 6.6, defaultGrams: 150 },
    { names: ["szpinak"], kcal: 23, protein: 2.9, fat: 0.4, carbs: 3.6, defaultGrams: 80 },
    { names: ["sałata", "salata"], kcal: 15, protein: 1.4, fat: 0.2, carbs: 2.9, defaultGrams: 50 },
    { names: ["jabłko", "jablko"], kcal: 52, protein: 0.3, fat: 0.2, carbs: 14, defaultGrams: 150 },
    { names: ["banan"], kcal: 89, protein: 1.1, fat: 0.3, carbs: 23, defaultGrams: 120 },
    { names: ["awokado"], kcal: 160, protein: 2, fat: 15, carbs: 9, defaultGrams: 100 },
    { names: ["fasola czerwona", "fasola"], kcal: 127, protein: 8.7, fat: 0.5, carbs: 23, defaultGrams: 150 },
    { names: ["ciecierzyca"], kcal: 164, protein: 9, fat: 2.6, carbs: 27, defaultGrams: 150 },
    { names: ["soczewica"], kcal: 116, protein: 9, fat: 0.4, carbs: 20, defaultGrams: 150 },
    { names: ["kukurydza"], kcal: 96, protein: 3.4, fat: 1.5, carbs: 21, defaultGrams: 100 },
    { names: ["groszek"], kcal: 81, protein: 5.4, fat: 0.4, carbs: 14, defaultGrams: 100 },
    { names: ["tofu"], kcal: 76, protein: 8, fat: 4.8, carbs: 1.9, defaultGrams: 120 },
    { names: ["cukier"], kcal: 387, protein: 0, fat: 0, carbs: 100, defaultGrams: 10 },
    { names: ["miód", "miod"], kcal: 304, protein: 0.3, fat: 0, carbs: 82, defaultGrams: 20 },
    { names: ["orzechy włoskie", "orzechy"], kcal: 654, protein: 15, fat: 65, carbs: 14, defaultGrams: 30 },
    { names: ["migdały", "migdaly"], kcal: 579, protein: 21, fat: 50, carbs: 22, defaultGrams: 30 }
  ];

  function normalize(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/ł/g, "l");
  }

  // Indeks aliasów posortowany od najdłuższego, żeby "ryż gotowany"
  // wygrywał z samym "ryż", a "pierś z kurczaka" z "kurczak".
  var ALIASES = [];
  TABLE.forEach(function (entry) {
    entry.names.forEach(function (name) {
      ALIASES.push({ alias: normalize(name), entry: entry });
    });
  });
  ALIASES.sort(function (a, b) { return b.alias.length - a.alias.length; });

  function findEntry(line) {
    var norm = normalize(line);
    for (var i = 0; i < ALIASES.length; i++) {
      if (norm.indexOf(ALIASES[i].alias) !== -1) return ALIASES[i].entry;
    }
    return null;
  }

  // Zamienia ilość z przepisu na gramy. Zwraca null, gdy ilości brak.
  function parseGrams(line, entry) {
    var norm = normalize(line).replace(",", ".");
    var m;
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*(kg|g|gram\w*|ml|l)\b/))) {
      var value = parseFloat(m[1]);
      if (m[2] === "kg" || m[2] === "l") return value * 1000;
      return value; // g oraz ml (przybliżenie 1 ml ≈ 1 g)
    }
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*(szt|sztuk\w*)/))) {
      return parseFloat(m[1]) * (entry ? entry.defaultGrams : 50);
    }
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*lyzk\w*/))) return parseFloat(m[1]) * 15;
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*lyzeczk\w*/))) return parseFloat(m[1]) * 5;
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*szklan\w*/))) return parseFloat(m[1]) * 240;
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*plastr\w*/))) return parseFloat(m[1]) * 20;
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*puszk\w*/))) return parseFloat(m[1]) * 240;
    if ((m = norm.match(/(\d+(?:\.\d+)?)\s*zabk\w*/))) return parseFloat(m[1]) * 5;
    // Sama liczba na początku linii, np. "2 jajka" albo "3 ziemniaki".
    if ((m = norm.match(/^\s*[-–*]?\s*(\d+(?:\.\d+)?)\s+\D/))) {
      return parseFloat(m[1]) * (entry ? entry.defaultGrams : 100);
    }
    return null;
  }

  function extractIngredients(recipeText) {
    var match = String(recipeText || "").match(/Składniki:\s*([\s\S]*?)(?:\n\s*Kroki:|$)/i);
    var block = match ? match[1] : "";
    return block
      .split(/\r?\n/)
      .map(function (l) { return l.replace(/^[-–*]\s*/, "").trim(); })
      .filter(Boolean);
  }

  function extractServings(recipeText) {
    var m = String(recipeText || "").match(/Porcje:\s*(\d+)/i);
    return m ? Math.max(1, parseInt(m[1], 10)) : null;
  }

  function estimateRecipe(recipeText) {
    var lines = extractIngredients(recipeText);
    var totals = { kcal: 0, protein: 0, fat: 0, carbs: 0 };
    var matched = 0;
    var unmatched = [];
    lines.forEach(function (line) {
      var entry = findEntry(line);
      if (!entry) { unmatched.push(line); return; }
      var grams = parseGrams(line, entry);
      if (grams === null) grams = entry.defaultGrams;
      var factor = grams / 100;
      totals.kcal += entry.kcal * factor;
      totals.protein += entry.protein * factor;
      totals.fat += entry.fat * factor;
      totals.carbs += entry.carbs * factor;
      matched++;
    });
    return {
      totals: totals,
      servings: extractServings(recipeText),
      matched: matched,
      totalLines: lines.length,
      unmatched: unmatched
    };
  }

  function fmt(value, decimals) {
    return value.toFixed(decimals).replace(".", ",");
  }

  function describe(estimate) {
    if (!estimate.matched) return null;
    var t = estimate.totals;
    var text =
      "Wartości odżywcze (szacunek): ok. " + Math.round(t.kcal) + " kcal" +
      " · białko " + fmt(t.protein, 0) + " g" +
      " · tłuszcz " + fmt(t.fat, 0) + " g" +
      " · węgle " + fmt(t.carbs, 0) + " g";
    if (estimate.servings && estimate.servings > 1) {
      text += " na całe danie; na porcję (" + estimate.servings + "): ok. " +
        Math.round(t.kcal / estimate.servings) + " kcal" +
        " · białko " + fmt(t.protein / estimate.servings, 0) + " g" +
        " · tłuszcz " + fmt(t.fat / estimate.servings, 0) + " g" +
        " · węgle " + fmt(t.carbs / estimate.servings, 0) + " g";
    }
    if (estimate.unmatched.length) {
      text += " (nie policzono: " + estimate.unmatched.join(", ") + ")";
    }
    return text;
  }

  // Zwraca element DOM z wartościami odżywczymi albo null.
  function renderNutrition(recipeText) {
    var text = describe(estimateRecipe(recipeText));
    if (!text || typeof document === "undefined") return null;
    var div = document.createElement("div");
    div.className = "nutrition-badge";
    div.textContent = "🥗 " + text;
    return div;
  }

  var api = {
    TABLE: TABLE,
    estimateRecipe: estimateRecipe,
    describe: describe,
    renderNutrition: renderNutrition,
    extractIngredients: extractIngredients
  };

  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.Snap2CookNutrition = api;
})(typeof window !== "undefined" ? window : globalThis);
