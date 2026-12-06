// Snap2Cook — lokalne szacowanie wartości odżywczych (bez API i bez klucza).
// Wartości w tabeli są przybliżone, na 100 g produktu. Wynik zawsze oznaczaj
// użytkownikowi jako szacunek, nie jako dokładną informację żywieniową.
(function (global) {
  "use strict";

  // kcal, białko (g), tłuszcz (g), węglowodany (g) na 100 g;
  // defaultGrams = przyjęta porcja, gdy przepis nie podaje ilości.
  var TABLE = [
    { names: ["pierś z kurczaka", "piers z kurczaka", "filet z kurczaka", "kurczak", "kurczaka"], kcal: 165, protein: 31, fat: 3.6, carbs: 0, defaultGrams: 150 },
    { names: ["wołowina mielona", "wolowina mielona", "mielona wołowina", "wołowina", "wołowiny"], kcal: 250, protein: 26, fat: 15, carbs: 0, defaultGrams: 150 },
    { names: ["wieprzowina", "schab", "karkówka", "wieprzowiny", "schabu", "karkówki"], kcal: 242, protein: 27, fat: 14, carbs: 0, defaultGrams: 150 },
    { names: ["szynka", "szynki"], kcal: 145, protein: 21, fat: 6, carbs: 1, defaultGrams: 40 },
    { names: ["kiełbasa", "kielbasa", "kiełbasy"], kcal: 300, protein: 14, fat: 27, carbs: 2, defaultGrams: 80 },
    { names: ["parówki", "parowki", "parówek"], kcal: 300, protein: 12, fat: 27, carbs: 2, defaultGrams: 100 },
    { names: ["boczek", "boczku"], kcal: 541, protein: 37, fat: 42, carbs: 1.4, defaultGrams: 40 },
    { names: ["łosoś", "losos", "łososia"], kcal: 208, protein: 20, fat: 13, carbs: 0, defaultGrams: 150 },
    { names: ["tuńczyk", "tunczyk", "tuńczyka"], kcal: 132, protein: 28, fat: 1, carbs: 0, defaultGrams: 120 },
    { names: ["jajko", "jajka", "jajo", "jajek"], kcal: 143, protein: 12.6, fat: 9.5, carbs: 0.7, defaultGrams: 50 },
    { names: ["mleko", "mleka"], kcal: 64, protein: 3.3, fat: 3.6, carbs: 4.8, defaultGrams: 200 },
    { names: ["ser żółty", "ser zolty", "gouda", "cheddar", "ser", "sera"], kcal: 350, protein: 25, fat: 27, carbs: 0.1, defaultGrams: 30 },
    { names: ["mozzarella", "mozzarelli"], kcal: 280, protein: 28, fat: 17, carbs: 3.1, defaultGrams: 60 },
    { names: ["feta", "fety"], kcal: 264, protein: 14, fat: 21, carbs: 4.1, defaultGrams: 40 },
    { names: ["twaróg", "twarog", "twarogu"], kcal: 133, protein: 18, fat: 4.5, carbs: 3.5, defaultGrams: 100 },
    { names: ["jogurt naturalny", "jogurt", "jogurtu"], kcal: 61, protein: 3.5, fat: 3.3, carbs: 4.7, defaultGrams: 150 },
    { names: ["śmietana", "smietana", "śmietany"], kcal: 195, protein: 2.8, fat: 18, carbs: 3.6, defaultGrams: 50 },
    { names: ["masło", "maslo", "masła"], kcal: 717, protein: 0.9, fat: 81, carbs: 0.1, defaultGrams: 10 },
    { names: ["olej", "oliwa", "oleju", "oliwy"], kcal: 884, protein: 0, fat: 100, carbs: 0, defaultGrams: 10 },
    { names: ["majonez", "majonezu"], kcal: 680, protein: 1, fat: 75, carbs: 0.6, defaultGrams: 20 },
    { names: ["ketchup", "ketchupu"], kcal: 112, protein: 1.3, fat: 0.1, carbs: 26, defaultGrams: 20 },
    { names: ["ziemniaki", "ziemniak", "ziemniaków"], kcal: 77, protein: 2, fat: 0.1, carbs: 17, defaultGrams: 200 },
    { names: ["ryż gotowany", "ryz gotowany"], kcal: 130, protein: 2.7, fat: 0.3, carbs: 28, defaultGrams: 180 },
    { names: ["ryż", "ryz", "ryżu"], kcal: 360, protein: 6.6, fat: 0.6, carbs: 79, defaultGrams: 70 },
    { names: ["makaron gotowany"], kcal: 158, protein: 5.8, fat: 0.9, carbs: 31, defaultGrams: 180 },
    { names: ["makaron", "makaronu"], kcal: 371, protein: 13, fat: 1.5, carbs: 75, defaultGrams: 80 },
    { names: ["kasza gryczana gotowana"], kcal: 92, protein: 3.4, fat: 0.6, carbs: 20, defaultGrams: 180 },
    { names: ["kasza gryczana", "kasza", "kaszy"], kcal: 343, protein: 13, fat: 3.4, carbs: 72, defaultGrams: 70 },
    { names: ["chleb", "chleba"], kcal: 265, protein: 9, fat: 3.2, carbs: 49, defaultGrams: 70 },
    { names: ["bułka", "bulka", "bułki"], kcal: 280, protein: 9, fat: 3.5, carbs: 52, defaultGrams: 60 },
    { names: ["tortilla", "tortilli"], kcal: 310, protein: 8, fat: 8, carbs: 51, defaultGrams: 60 },
    { names: ["mąka", "maka", "mąki"], kcal: 364, protein: 10, fat: 1, carbs: 76, defaultGrams: 50 },
    { names: ["płatki owsiane", "platki owsiane", "owsianka", "płatków owsianych"], kcal: 389, protein: 16.9, fat: 6.9, carbs: 66, defaultGrams: 50 },
    { names: ["pomidor", "pomidory", "pomidorów"], kcal: 18, protein: 0.9, fat: 0.2, carbs: 3.9, defaultGrams: 120 },
    { names: ["ogórek", "ogorek", "ogórków"], kcal: 15, protein: 0.7, fat: 0.1, carbs: 3.6, defaultGrams: 100 },
    { names: ["cebula", "cebuli"], kcal: 40, protein: 1.1, fat: 0.1, carbs: 9.3, defaultGrams: 80 },
    { names: ["czosnek", "czosnku"], kcal: 149, protein: 6.4, fat: 0.5, carbs: 33, defaultGrams: 5 },
    { names: ["marchew", "marchewka", "marchwi"], kcal: 41, protein: 0.9, fat: 0.2, carbs: 10, defaultGrams: 80 },
    { names: ["papryka", "papryki"], kcal: 31, protein: 1, fat: 0.3, carbs: 6, defaultGrams: 100 },
    { names: ["brokuł", "brokul", "brokuły", "brokułów"], kcal: 34, protein: 2.8, fat: 0.4, carbs: 6.6, defaultGrams: 150 },
    { names: ["szpinak", "szpinaku"], kcal: 23, protein: 2.9, fat: 0.4, carbs: 3.6, defaultGrams: 80 },
    { names: ["sałata", "salata", "sałaty"], kcal: 15, protein: 1.4, fat: 0.2, carbs: 2.9, defaultGrams: 50 },
    { names: ["jabłko", "jablko", "jabłek"], kcal: 52, protein: 0.3, fat: 0.2, carbs: 14, defaultGrams: 150 },
    { names: ["banan", "bananów"], kcal: 89, protein: 1.1, fat: 0.3, carbs: 23, defaultGrams: 120 },
    { names: ["awokado"], kcal: 160, protein: 2, fat: 15, carbs: 9, defaultGrams: 100 },
    { names: ["fasola czerwona", "fasola", "fasoli"], kcal: 127, protein: 8.7, fat: 0.5, carbs: 23, defaultGrams: 150 },
    { names: ["ciecierzyca", "ciecierzycy"], kcal: 164, protein: 9, fat: 2.6, carbs: 27, defaultGrams: 150 },
    { names: ["soczewica", "soczewicy"], kcal: 116, protein: 9, fat: 0.4, carbs: 20, defaultGrams: 150 },
    { names: ["kukurydza", "kukurydzy"], kcal: 96, protein: 3.4, fat: 1.5, carbs: 21, defaultGrams: 100 },
    { names: ["groszek", "groszku"], kcal: 81, protein: 5.4, fat: 0.4, carbs: 14, defaultGrams: 100 },
    { names: ["tofu"], kcal: 76, protein: 8, fat: 4.8, carbs: 1.9, defaultGrams: 120 },
    { names: ["cukier", "cukru"], kcal: 387, protein: 0, fat: 0, carbs: 100, defaultGrams: 10 },
    { names: ["miód", "miod", "miodu"], kcal: 304, protein: 0.3, fat: 0, carbs: 82, defaultGrams: 20 },
    { names: ["orzechy włoskie", "orzechy", "orzechów"], kcal: 654, protein: 15, fat: 65, carbs: 14, defaultGrams: 30 },
    { names: ["migdały", "migdaly", "migdałów"], kcal: 579, protein: 21, fat: 50, carbs: 22, defaultGrams: 30 }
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
    var norm = " " + normalize(line).replace(/[^a-z0-9]+/g, " ") + " ";
    for (var i = 0; i < ALIASES.length; i++) {
      if (norm.indexOf(" " + ALIASES[i].alias + " ") !== -1) return ALIASES[i].entry;
    }
    return null;
  }

  // Zamienia ilość z przepisu na gramy. Zwraca null, gdy ilości brak.
  function parseGrams(line, entry) {
    var norm = normalize(line)
      .replace(/(\d),(\d)/g, "$1.$2")
      .replace(/\bpol\b/g, "0.5")
      .replace(/\bcwierc\b/g, "0.25")
      .replace(/(\d+)\s+(\d+)\/(\d+)/g, function (_, whole, num, den) {
        return String(parseInt(whole, 10) + parseInt(num, 10) / parseInt(den, 10));
      })
      .replace(/(\d+)\/(\d+)/g, function (_, num, den) {
        return String(parseInt(num, 10) / parseInt(den, 10));
      })
      .replace(/(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)/g, function (_, a, b) {
        return String((parseFloat(a) + parseFloat(b)) / 2);
      });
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
    var text = String(recipeText || "").replace(/\*\*/g, "");
    var match = text.match(/(?:^|\n)\s*(?:#{1,3}\s*)?Składniki\s*:?\s*\n?([\s\S]*?)(?=\n\s*(?:#{1,3}\s*)?Kroki\s*:?|$)/i);
    var block = match ? match[1] : "";
    return block
      .split(/\r?\n/)
      .map(function (l) { return l.replace(/^\s*(?:[-–*•]|\d+[.)])\s*/, "").trim(); })
      .filter(Boolean);
  }

  function extractServings(recipeText) {
    var m = String(recipeText || "").replace(/\*\*/g, "").match(/Porcje\s*:\s*(\d+)/i);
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
