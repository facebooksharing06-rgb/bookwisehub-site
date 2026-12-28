/* BookWise Hub v1 - 16 Self-Publishing, KDP, Spine & Print Calculators */
(function () {
  function $(id) { return document.getElementById(id); }
  function num(id, def) {
    var el = $(id);
    if (!el) return def || 0;
    var v = parseFloat(el.value);
    return isNaN(v) ? (def || 0) : v;
  }
  function val(id, def) {
    var el = $(id);
    return el ? el.value : (def || "");
  }
  function set(id, txt) {
    var el = $(id);
    if (el) el.textContent = txt;
  }
  function money(v) {
    var sign = v < 0 ? "-" : "";
    return sign + "$" + Math.abs(v).toFixed(2);
  }
  function track(tool) {
    if (typeof window.gtag === "function") {
      window.gtag("event", "calculator_used", { tool_name: tool });
    }
  }

  // Category filter pills on index/tools/guides
  document.querySelectorAll(".filter-bar").forEach(function (bar) {
    bar.addEventListener("click", function (e) {
      var btn = e.target.closest(".pill");
      if (!btn) return;
      bar.querySelectorAll(".pill").forEach(function (p) { p.classList.remove("active"); });
      btn.classList.add("active");
      var cat = btn.getAttribute("data-filter");
      document.querySelectorAll("[data-cat]").forEach(function (card) {
        card.style.display = (cat === "all" || card.getAttribute("data-cat") === cat) ? "" : "none";
      });
    });
  });

  // Shared KDP paperback print cost formula (Amazon.com 2026/2027 verified rates)
  function kdpPaperbackPrint(pages, ink, trim) {
    var p = Math.max(24, Math.round(pages));
    var large = (trim === "large");
    if (ink === "bw") {
      if (p <= 110) return large ? 2.84 : 2.30;
      return 1.00 + p * (large ? 0.017 : 0.012);
    }
    if (ink === "groundwood") {
      if (p <= 112) return large ? 2.75 : 2.23;
      return 1.00 + p * (large ? 0.0162 : 0.0114);
    }
    if (ink === "std_color") {
      var cp = Math.max(72, p);
      return 1.00 + cp * (large ? 0.0402 : 0.0255);
    }
    // prem_color
    if (p <= 40) return large ? 4.20 : 3.60;
    return 1.00 + p * (large ? 0.08 : 0.065);
  }

  function kdpHardcoverPrint(pages, ink, trim) {
    var p = Math.max(75, Math.round(pages));
    var large = (trim === "large");
    if (ink === "bw") {
      if (p <= 108) return large ? 7.49 : 6.80;
      return 5.65 + p * (large ? 0.017 : 0.012);
    }
    return 5.65 + p * (large ? 0.08 : 0.065);
  }

  var calculators = {
    "kdp-paperback-royalty": function () {
      var price = num("pb_price", 12.99);
      var pages = num("pb_pages", 220);
      var ink = val("pb_ink", "bw");
      var trim = val("pb_trim", "regular");
      var dist = val("pb_dist", "amazon");
      var printCost = kdpPaperbackPrint(pages, ink, trim);
      var rate = dist === "expanded" ? 0.40 : (price >= 9.99 ? 0.60 : 0.50);
      var royalty = (price * rate) - printCost;
      var minPrice = printCost / (dist === "expanded" ? 0.40 : (printCost / 0.50 < 9.99 ? 0.50 : 0.60));
      var per100 = royalty * 100;
      set("res_main", money(royalty) + " / copy");
      set("res_rate", Math.round(rate * 100) + "% royalty tier");
      set("res_print", money(printCost));
      set("res_min", money(minPrice));
      set("res_100", money(per100));
      var note = price < 9.99 && dist === "amazon"
        ? "Under $9.99 earns the 50% KDP paperback tier. Raising list price to $9.99 unlocks 60%."
        : "Your list price qualifies for the " + Math.round(rate * 100) + "% KDP royalty tier minus print cost.";
      set("res_note", note);
    },

    "kdp-ebook-royalty": function () {
      var price = num("eb_price", 4.99);
      var mb = num("eb_mb", 1.5);
      var sales = num("eb_sales", 120);
      var eligible70 = (price >= 2.99 && price <= 12.99);
      var delivery = eligible70 ? (mb * 0.15) : 0;
      var royalty70 = eligible70 ? (price - delivery) * 0.70 : 0;
      var royalty35 = price * 0.35;
      var best = eligible70 && royalty70 > royalty35 ? royalty70 : royalty35;
      var bestLabel = (eligible70 && royalty70 > royalty35) ? "70% Tier (Recommended)" : "35% Tier";
      set("res_main", money(best) + " / sale");
      set("res_tier", bestLabel);
      set("res_deliv", money(delivery));
      set("res_35", money(royalty35));
      set("res_monthly", money(best * sales));
      set("res_note", eligible70
        ? "Prices from $2.99 to $12.99 qualify for 70% royalty on Amazon.com (updated July 2026 ceiling) minus $0.15/MB."
        : "Prices below $2.99 or above $12.99 default to the 35% royalty tier with $0 delivery fee.");
    },

    "kdp-hardcover-royalty": function () {
      var price = num("hc_price", 21.99);
      var pages = num("hc_pages", 240);
      var ink = val("hc_ink", "bw");
      var trim = val("hc_trim", "regular");
      var printCost = kdpHardcoverPrint(pages, ink, trim);
      var rate = price >= 9.99 ? 0.60 : 0.50;
      var royalty = (price * rate) - printCost;
      var minPrice = printCost / (printCost / 0.50 < 9.99 ? 0.50 : 0.60);
      set("res_main", money(royalty) + " / copy");
      set("res_print", money(printCost));
      set("res_rate", Math.round(rate * 100) + "%");
      set("res_min", money(minPrice));
      set("res_margin", (price > 0 ? (royalty / price * 100).toFixed(1) : "0.0") + "%");
      set("res_note", "KDP hardcovers start at 75 pages with a $5.65 base fee above 108 pages. Price $19.99+ for healthy net margin.");
    },

    "kdp-kenp-ku-payout": function () {
      var kenp = num("ku_kenp", 320);
      var reads = num("ku_reads", 150);
      var rate = num("ku_rate", 0.0042);
      var perFull = kenp * rate;
      var totalPages = kenp * reads;
      var monthly = totalPages * rate;
      var eqEbookPrice = (perFull / 0.70);
      set("res_main", money(monthly) + " / mo");
      set("res_full", money(perFull));
      set("res_pages", Math.round(totalPages).toLocaleString() + " pages");
      set("res_eq", money(eqEbookPrice) + " ebook eq.");
      set("res_annual", money(monthly * 12));
      set("res_note", "At $" + rate.toFixed(4) + "/KENP page, one full read pays " + money(perFull) + " (similar to a " + money(eqEbookPrice) + " ebook at 70%).");
    },

    "book-spine-width": function () {
      var pages = Math.max(24, num("sp_pages", 240));
      var trimW = num("sp_w", 6.0);
      var trimH = num("sp_h", 9.0);
      var paper = val("sp_paper", "cream");
      var mult = paper === "white" ? 0.002252 : (paper === "cream" ? 0.0025 : 0.002347);
      var spineIn = pages * mult;
      var spineMm = spineIn * 25.4;
      var fullW = (trimW * 2) + spineIn + 0.25;
      var fullH = trimH + 0.25;
      var pxW = Math.round(fullW * 300);
      var pxH = Math.round(fullH * 300);
      set("res_main", spineIn.toFixed(3) + '" (' + spineMm.toFixed(1) + ' mm)');
      set("res_full", fullW.toFixed(3) + '" x ' + fullH.toFixed(3) + '"');
      set("res_px", pxW + " x " + pxH + " px @ 300 DPI");
      set("res_text", pages >= 79 ? "Yes (spine text allowed)" : "No (under 79 pages: keep spine blank)");
      set("res_note", "Includes 0.125" bleed on all outer edges. Keep spine text at least 0.0625" inside spine folds.");
    },

    "kdp-print-cost": function () {
      var pages = num("pc_pages", 200);
      var ink = val("pc_ink", "bw");
      var trim = val("pc_trim", "regular");
      var copies = num("pc_copies", 50);
      var unit = kdpPaperbackPrint(pages, ink, trim);
      var minList = unit / (unit / 0.50 < 9.99 ? 0.50 : 0.60);
      var recList = Math.max(9.99, Math.ceil((unit + 4.0) / 0.60) - 0.01);
      set("res_main", money(unit) + " / book");
      set("res_batch", money(unit * copies) + " (" + copies + " copies)");
      set("res_min", money(minList));
      set("res_rec", money(recList));
      set("res_per_page", "$" + (unit / Math.max(1, pages)).toFixed(4) + " / page");
      set("res_note", "Staying at 6 x 9 in or smaller saves $0.005/page vs large trims on black-and-white books.");
    },

    "ingramspark-vs-kdp": function () {
      var price = num("ig_price", 15.99);
      var pages = num("ig_pages", 240);
      var igDiscount = num("ig_disc", 40) / 100;
      var kdpPrint = kdpPaperbackPrint(pages, "bw", "regular");
      var igPrint = 1.45 + pages * 0.014;
      var kdpDirect = (price * (price >= 9.99 ? 0.60 : 0.50)) - kdpPrint;
      var kdpExp = (price * 0.40) - kdpPrint;
      var igNet = (price * (1 - igDiscount)) - igPrint;
      var winner = kdpDirect >= igNet ? "Amazon KDP Direct wins by " + money(kdpDirect - igNet) + "/copy" : "IngramSpark wins by " + money(igNet - kdpDirect) + "/copy";
      set("res_main", money(kdpDirect) + " vs " + money(igNet));
      set("res_kdp", money(kdpDirect) + " (print " + money(kdpPrint) + ")");
      set("res_ig", money(igNet) + " (est. print " + money(igPrint) + ")");
      set("res_exp", money(kdpExp));
      set("res_winner", winner);
      set("res_note", "Most indie authors use KDP for Amazon sales (60% tier) and IngramSpark for bookstores/libraries at a 40% to 55% wholesale discount.");
    },

    "lulu-print-profit": function () {
      var price = num("lu_price", 18.00);
      var pages = num("lu_pages", 200);
      var channel = val("lu_chan", "direct");
      var printCost = 2.60 + pages * 0.013;
      var grossAfterPrint = price - printCost;
      var luluShare = channel === "direct" ? grossAfterPrint * 0.20 : price * 0.50;
      var payout = channel === "direct" ? grossAfterPrint * 0.80 : (price * 0.50) - printCost;
      set("res_main", money(payout) + " / copy");
      set("res_print", money(printCost));
      set("res_fee", money(luluShare));
      set("res_margin", (price > 0 ? (payout / price * 100).toFixed(1) : "0.0") + "%");
      set("res_100", money(payout * 100));
      set("res_note", channel === "direct"
        ? "Lulu Direct pays 80% of net revenue (list price minus print cost) with zero retail middleman cut."
        : "Global Distribution applies a ~50% retail discount before subtracting print cost.");
    },

    "word-count-to-pages": function () {
      var words = num("wc_words", 65000);
      var trim = val("wc_trim", "6x9");
      var font = val("wc_font", "11");
      var wpp = trim === "5x8" ? 260 : (trim === "5.5x8.5" ? 300 : (trim === "6x9" ? 350 : 450));
      if (font === "10") wpp = Math.round(wpp * 1.15);
      if (font === "12") wpp = Math.round(wpp * 0.85);
      var bodyPages = Math.ceil(words / wpp);
      var totalPages = bodyPages + 12;
      if (totalPages % 2 !== 0) totalPages += 1;
      var estPrint = kdpPaperbackPrint(totalPages, "bw", trim === "8.5x11" ? "large" : "regular");
      set("res_main", totalPages + " pages");
      set("res_wpp", wpp + " words / page");
      set("res_body", bodyPages + " body + 12 front/back");
      set("res_print", money(estPrint) + " est. KDP print");
      set("res_spine", (totalPages * 0.0025).toFixed(2) + '" cream spine');
      set("res_note", "Includes 12 standard front/back matter pages (title, copyright, TOC, about author).");
    },

    "book-reading-time": function () {
      var words = num("rt_words", 70000);
      var wpm = Math.max(100, num("rt_wpm", 240));
      var readHours = words / (wpm * 60);
      var audioHours = words / 9300;
      var daysAt30m = (readHours * 60) / 30;
      set("res_main", readHours.toFixed(1) + " hours read");
      set("res_audio", audioHours.toFixed(1) + " finished audio hrs");
      set("res_days", Math.ceil(daysAt30m) + " days (30 min/day)");
      set("res_acx_tier", audioHours >= 5 ? "$14.95 - $19.95 Audible tier" : "$6.95 - $14.95 Audible tier");
      set("res_note", "Audiobook narration averages ~9,300 words per finished hour (PFH) on ACX and Findaway Voices.");
    },

    "audiobook-production-roi": function () {
      var hours = num("au_hours", 8);
      var pfh = num("au_pfh", 200);
      var royalty = num("au_roy", 4.50);
      var monthlySales = num("au_sales", 35);
      var prodCost = hours * pfh;
      var breakevenUnits = royalty > 0 ? Math.ceil(prodCost / royalty) : 0;
      var paybackMonths = monthlySales > 0 ? (breakevenUnits / monthlySales) : 0;
      var year1Profit = (monthlySales * 12 * royalty) - prodCost;
      set("res_main", breakevenUnits + " copies to break even");
      set("res_cost", money(prodCost));
      set("res_months", paybackMonths.toFixed(1) + " months");
      set("res_yr1", money(year1Profit));
      set("res_note", "ACX Exclusive pays 40% royalty; Non-Exclusive pays 25%. Verify your narrator PFH includes editing and mastering.");
    },

    "children-book-color-margin": function () {
      var price = num("cb_price", 12.99);
      var pages = num("cb_pages", 32);
      var ink = val("cb_ink", "prem_color");
      var trim = val("cb_trim", "large");
      var illusCost = num("cb_illus", 600);
      var printCost = kdpPaperbackPrint(pages, ink, trim);
      var rate = price >= 9.99 ? 0.60 : 0.50;
      var net = (price * rate) - printCost;
      var breakeven = net > 0 ? Math.ceil(illusCost / net) : 0;
      set("res_main", money(net) + " / copy");
      set("res_print", money(printCost));
      set("res_rate", Math.round(rate * 100) + "%");
      set("res_be", breakeven > 0 ? breakeven + " copies to cover art" : "Raise list price");
      set("res_note", "Premium color under 40 pages is a flat $3.60 (regular) or $4.20 (large 8.5 x 8.5 in) on Amazon.com.");
    },

    "amazon-ads-acos-books": function () {
      var price = num("ad_price", 4.99);
      var royalty = num("ad_roy", 3.40);
      var cpc = num("ad_cpc", 0.35);
      var conv = num("ad_conv", 12) / 100;
      var readThrough = num("ad_rt", 1.0);
      var effRoyalty = royalty * readThrough;
      var beAcos = price > 0 ? (effRoyalty / price) * 100 : 0;
      var maxCpc = effRoyalty * conv;
      var estCpa = conv > 0 ? (cpc / conv) : 0;
      var profitPerOrder = effRoyalty - estCpa;
      set("res_main", beAcos.toFixed(1) + "% Break-Even ACoS");
      set("res_maxcpc", money(maxCpc) + " max CPC");
      set("res_cpa", money(estCpa) + " cost / sale");
      set("res_profit", money(profitPerOrder) + " net / ad sale");
      set("res_note", "Series read-through (" + readThrough.toFixed(1) + "x) lets you bid higher on Book 1 while staying profitable across the series.");
    },

    "book-launch-budget-roi": function () {
      var edit = num("lb_edit", 650);
      var cover = num("lb_cover", 250);
      var format = num("lb_format", 150);
      var ads = num("lb_ads", 300);
      var royalty = num("lb_roy", 3.80);
      var total = edit + cover + format + ads;
      var copies = royalty > 0 ? Math.ceil(total / royalty) : 0;
      var perDay6m = copies / 180;
      set("res_main", copies + " copies to break even");
      set("res_total", money(total));
      set("res_daily", perDay6m.toFixed(1) + " copies / day (6 mo)");
      set("res_1000", money((1000 * royalty) - total) + " net at 1,000 sales");
      set("res_note", "Keep fixed launch costs lean on Book 1 so your break-even target stays under 400 to 500 copies.");
    },

    "author-copies-bulk-profit": function () {
      var copies = num("ac_copies", 100);
      var printUnit = num("ac_print", 3.40);
      var shipTotal = num("ac_ship", 45);
      var sellPrice = num("ac_sell", 15.00);
      var feePct = num("ac_fee", 2.9) / 100;
      var landedUnit = printUnit + (shipTotal / Math.max(1, copies));
      var cardFee = sellPrice * feePct;
      var netUnit = sellPrice - landedUnit - cardFee;
      var totalProfit = netUnit * copies;
      set("res_main", money(totalProfit) + " total profit");
      set("res_landed", money(landedUnit) + " / copy landed");
      set("res_net", money(netUnit) + " / copy net");
      set("res_roi", (landedUnit > 0 ? (netUnit / landedUnit * 100).toFixed(0) : "0") + "% ROI");
      set("res_note", "Hand-selling author copies at events or workshops often nets 2x to 3x more per copy than online retail.");
    },

    "monthly-author-income": function () {
      var goal = num("mi_goal", 2000);
      var books = Math.max(1, num("mi_books", 5));
      var avgRoy = Math.max(0.1, num("mi_roy", 3.50));
      var totalSales = Math.ceil(goal / avgRoy);
      var dailyTotal = totalSales / 30;
      var dailyPerBook = dailyTotal / books;
      set("res_main", totalSales.toLocaleString() + " sales / month");
      set("res_daily", dailyTotal.toFixed(1) + " sales / day total");
      set("res_perbook", dailyPerBook.toFixed(1) + " sales / day per book");
      set("res_annual", money(goal * 12) + " / year");
      set("res_note", "Building a 5-book backlist cuts your required daily sales per title from " + dailyTotal.toFixed(1) + " down to " + dailyPerBook.toFixed(1) + ".");
    }
  };

  var activeTool = document.body.getAttribute("data-tool");
  if (activeTool && calculators[activeTool]) {
    var fn = calculators[activeTool];
    fn();
    var fired = false;
    document.querySelectorAll(".calc-panel input, .calc-panel select").forEach(function (el) {
      el.addEventListener("input", function () {
        fn();
        if (!fired) { track(activeTool); fired = true; }
      });
      el.addEventListener("change", function () {
        fn();
        if (!fired) { track(activeTool); fired = true; }
      });
    });
    var resetBtn = $("btn_reset");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        document.querySelectorAll(".calc-panel input, .calc-panel select").forEach(function (el) {
          if (el.defaultValue !== undefined && el.tagName === "INPUT") el.value = el.defaultValue;
          if (el.tagName === "SELECT") {
            Array.from(el.options).forEach(function (o) { if (o.defaultSelected) el.value = o.value; });
          }
        });
        fn();
      });
    }
  }
})();
