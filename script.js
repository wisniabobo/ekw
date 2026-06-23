/* =========================================================================
   EKW — logika kalkulatora i walidatorów.
   Wszystko liczone lokalnie. Zero zależności, zero sieci.
   ========================================================================= */
(function () {
  "use strict";

  /* ===================================================================
     1. KSIĘGA WIECZYSTA (KW)
     Tabela znaków:  0–9 → 0–9, X → 10, A → 11 … Z → 33 (bez Q i V).
     Wagi (cyklicznie): 1 · 3 · 7.  Cyfra kontrolna = suma iloczynów mod 10.
     =================================================================== */
  var KW_LETTERS = "ABCDEFGHIJKLMNOPRSTUWYZ"; // kolejność wg tabeli (Q i V pominięte)
  var KW_WEIGHTS = [1, 3, 7];

  function kwCharValue(ch) {
    if (ch >= "0" && ch <= "9") return ch.charCodeAt(0) - 48; // 0–9
    if (ch === "X") return 10;
    var idx = KW_LETTERS.indexOf(ch); // A=0 → 11, B=1 → 12, …
    return idx === -1 ? null : idx + 11;
  }

  // Zwraca {digit, sum, rows[]} dla 12 znaków znaczących (kod sądu + numer).
  function kwCompute(sig12) {
    var sum = 0;
    var rows = [];
    for (var i = 0; i < sig12.length; i++) {
      var ch = sig12[i];
      var val = kwCharValue(ch);
      if (val === null) return null; // niedozwolony znak
      var w = KW_WEIGHTS[i % 3];
      var prod = val * w;
      sum += prod;
      rows.push({ ch: ch, val: val, w: w, prod: prod });
    }
    return { digit: sum % 10, sum: sum, rows: rows };
  }

  /* ===================================================================
     2. WALIDATORY POZOSTAŁYCH NUMERÓW
     =================================================================== */
  function digits(s) { return s.replace(/\D/g, ""); }
  function weightedSum(arr, weights) {
    var s = 0;
    for (var i = 0; i < weights.length; i++) s += arr[i] * weights[i];
    return s;
  }
  function toDigitArray(s) { return s.split("").map(function (c) { return c.charCodeAt(0) - 48; }); }

  // PESEL — 11 cyfr, wagi 1 3 7 9 1 3 7 9 1 3, kontrola = (10 - sum%10) % 10.
  function validatePESEL(raw) {
    var s = digits(raw);
    if (!/^\d{11}$/.test(s)) return { valid: false, reason: "PESEL musi mieć 11 cyfr." };
    var d = toDigitArray(s);
    var w = [1, 3, 7, 9, 1, 3, 7, 9, 1, 3];
    var control = (10 - (weightedSum(d, w) % 10)) % 10;
    if (control !== d[10]) return { valid: false, reason: "Niepoprawna cyfra kontrolna." };
    return { valid: true, meta: decodePesel(s) };
  }
  function decodePesel(s) {
    var yy = parseInt(s.substr(0, 2), 10);
    var mm = parseInt(s.substr(2, 2), 10);
    var dd = parseInt(s.substr(4, 2), 10);
    var century;
    if (mm >= 1 && mm <= 12) century = 1900;
    else if (mm >= 21 && mm <= 32) { century = 2000; mm -= 20; }
    else if (mm >= 41 && mm <= 52) { century = 2100; mm -= 40; }
    else if (mm >= 61 && mm <= 72) { century = 2200; mm -= 60; }
    else if (mm >= 81 && mm <= 92) { century = 1800; mm -= 80; }
    else return [["Uwaga", "nietypowy kod miesiąca"]];
    var year = century + yy;
    var dateOk = isRealDate(year, mm, dd);
    var sex = parseInt(s[9], 10) % 2 === 0 ? "kobieta" : "mężczyzna";
    var pad = function (n) { return (n < 10 ? "0" : "") + n; };
    return [
      ["Data urodzenia", dateOk ? year + "-" + pad(mm) + "-" + pad(dd) : "(data nie istnieje w kalendarzu)"],
      ["Płeć", sex]
    ];
  }
  function isRealDate(y, m, d) {
    if (m < 1 || m > 12 || d < 1) return false;
    var dim = [31, (y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)) ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];
    return d <= dim[m - 1];
  }

  // NIP — 10 cyfr, wagi 6 5 7 2 3 4 5 6 7, kontrola = sum % 11 (≠ 10).
  function validateNIP(raw) {
    var s = digits(raw);
    if (!/^\d{10}$/.test(s)) return { valid: false, reason: "NIP musi mieć 10 cyfr." };
    var d = toDigitArray(s);
    var w = [6, 5, 7, 2, 3, 4, 5, 6, 7];
    var control = weightedSum(d, w) % 11;
    if (control === 10) return { valid: false, reason: "Niepoprawny NIP (cyfra kontrolna = 10)." };
    if (control !== d[9]) return { valid: false, reason: "Niepoprawna cyfra kontrolna." };
    return { valid: true, meta: [["Format", s.replace(/(\d{3})(\d{3})(\d{2})(\d{2})/, "$1-$2-$3-$4")]] };
  }

  // REGON — 9 lub 14 cyfr.
  function validateREGON(raw) {
    var s = digits(raw);
    if (/^\d{9}$/.test(s)) return regonCheck(s, [8, 9, 2, 3, 4, 5, 6, 7], "9-cyfrowy");
    if (/^\d{14}$/.test(s)) return regonCheck(s, [2, 4, 8, 5, 0, 9, 7, 3, 6, 1, 2, 4, 8], "14-cyfrowy");
    return { valid: false, reason: "REGON musi mieć 9 lub 14 cyfr." };
  }
  function regonCheck(s, w, label) {
    var d = toDigitArray(s);
    var control = weightedSum(d, w) % 11 % 10; // 10 → 0
    if (control !== d[w.length]) return { valid: false, reason: "Niepoprawna cyfra kontrolna." };
    return { valid: true, meta: [["Typ", "REGON " + label]] };
  }

  // ISBN — 10 lub 13 znaków.
  function validateISBN(raw) {
    var s = raw.replace(/[\s-]/g, "").toUpperCase();
    if (/^\d{9}[\dX]$/.test(s)) {
      var sum = 0;
      for (var i = 0; i < 10; i++) {
        var v = s[i] === "X" ? 10 : s.charCodeAt(i) - 48;
        sum += v * (10 - i);
      }
      if (sum % 11 !== 0) return { valid: false, reason: "Niepoprawna suma kontrolna ISBN-10." };
      return { valid: true, meta: [["Typ", "ISBN-10"]] };
    }
    if (/^\d{13}$/.test(s)) {
      if (!ean13ok(s)) return { valid: false, reason: "Niepoprawna suma kontrolna ISBN-13." };
      return { valid: true, meta: [["Typ", "ISBN-13"]] };
    }
    return { valid: false, reason: "ISBN musi mieć 10 lub 13 znaków." };
  }

  // ISMN — 13 cyfr, prefiks 979-0, suma jak EAN-13.
  function validateISMN(raw) {
    var s = digits(raw);
    if (!/^\d{13}$/.test(s)) return { valid: false, reason: "ISMN musi mieć 13 cyfr." };
    if (s.substr(0, 4) !== "9790") return { valid: false, reason: "ISMN musi zaczynać się od 979-0." };
    if (!ean13ok(s)) return { valid: false, reason: "Niepoprawna suma kontrolna." };
    return { valid: true, meta: [["Typ", "ISMN (979-0)"]] };
  }

  // ISSN — 8 znaków, wagi 8…2, kontrola = (11 - sum%11) % 11 (10 → X).
  function validateISSN(raw) {
    var s = raw.replace(/[\s-]/g, "").toUpperCase();
    if (!/^\d{7}[\dX]$/.test(s)) return { valid: false, reason: "ISSN musi mieć 8 znaków (ostatni: cyfra lub X)." };
    var sum = 0;
    for (var i = 0; i < 7; i++) sum += (s.charCodeAt(i) - 48) * (8 - i);
    var control = (11 - (sum % 11)) % 11;
    var expected = control === 10 ? "X" : String(control);
    if (expected !== s[7]) return { valid: false, reason: "Niepoprawna cyfra kontrolna." };
    return { valid: true, meta: [["Format", s.substr(0, 4) + "-" + s.substr(4)]] };
  }

  // EAN-13 / EAN-8.
  function ean13ok(s) {
    var sum = 0;
    for (var i = 0; i < 12; i++) sum += (s.charCodeAt(i) - 48) * (i % 2 === 0 ? 1 : 3);
    return (10 - (sum % 10)) % 10 === (s.charCodeAt(12) - 48);
  }
  function validateEAN13(raw) {
    var s = digits(raw);
    if (!/^\d{13}$/.test(s)) return { valid: false, reason: "EAN-13 musi mieć 13 cyfr." };
    if (!ean13ok(s)) return { valid: false, reason: "Niepoprawna cyfra kontrolna." };
    return { valid: true, meta: [["Typ", "EAN-13"]] };
  }
  function validateEAN8(raw) {
    var s = digits(raw);
    if (!/^\d{8}$/.test(s)) return { valid: false, reason: "EAN-8 musi mieć 8 cyfr." };
    var sum = 0;
    for (var i = 0; i < 7; i++) sum += (s.charCodeAt(i) - 48) * (i % 2 === 0 ? 3 : 1);
    if ((10 - (sum % 10)) % 10 !== (s.charCodeAt(7) - 48)) return { valid: false, reason: "Niepoprawna cyfra kontrolna." };
    return { valid: true, meta: [["Typ", "EAN-8"]] };
  }

  // IBAN / NRB — mod 97 == 1.
  function mod97(numStr) {
    var rem = 0;
    for (var i = 0; i < numStr.length; i++) rem = (rem * 10 + (numStr.charCodeAt(i) - 48)) % 97;
    return rem;
  }
  function lettersToDigits(str) {
    var out = "";
    for (var i = 0; i < str.length; i++) {
      var c = str[i];
      out += (c >= "0" && c <= "9") ? c : String(c.charCodeAt(0) - 55); // A=10 … Z=35
    }
    return out;
  }
  function validateIBAN(raw) {
    var s = raw.replace(/\s/g, "").toUpperCase();
    var rearranged, country;
    if (/^[A-Z]{2}\d{2}[0-9A-Z]+$/.test(s)) {
      if (s.length < 15 || s.length > 34) return { valid: false, reason: "Nieprawidłowa długość IBAN." };
      rearranged = s.slice(4) + s.slice(0, 4);
      country = s.slice(0, 2);
    } else if (/^\d{26}$/.test(s)) {
      // polski NRB: dołączamy kod PL na koniec
      rearranged = s.slice(2) + "PL" + s.slice(0, 2);
      country = "PL (NRB)";
    } else {
      return { valid: false, reason: "Podaj IBAN (kraj + cyfry) lub 26-cyfrowy NRB." };
    }
    if (mod97(lettersToDigits(rearranged)) !== 1) return { valid: false, reason: "Niepoprawna suma kontrolna (mod 97)." };
    var grouped = s.replace(/(.{4})/g, "$1 ").trim();
    return { valid: true, meta: [["Kraj", country], ["Sformatowany", grouped]] };
  }

  /* ===================================================================
     3. AUTO-WYKRYWANIE TYPU
     =================================================================== */
  var VALIDATORS = {
    pesel: validatePESEL, nip: validateNIP, regon: validateREGON,
    isbn: validateISBN, ismn: validateISMN, issn: validateISSN,
    ean13: validateEAN13, ean8: validateEAN8, iban: validateIBAN
  };
  var TYPE_LABEL = {
    pesel: "PESEL", nip: "NIP", regon: "REGON", isbn: "ISBN", ismn: "ISMN",
    issn: "ISSN", ean13: "EAN-13", ean8: "EAN-8", iban: "IBAN / NRB"
  };
  var EXAMPLES = {
    auto: "44051401359", pesel: "44051401359", nip: "5260250274", regon: "123456785",
    isbn: "9788324631766", ismn: "9790350003011", issn: "0317-8471",
    ean13: "5901234123457", ean8: "96385074", iban: "PL61109010140000071219812874"
  };

  function autoDetect(raw) {
    var s = raw.replace(/[\s-]/g, "").toUpperCase();
    var order; // od najbardziej charakterystycznych do ogólnych
    if (/^[A-Z]{2}\d{2}/.test(s)) order = ["iban"];
    else if (/^\d{26}$/.test(s)) order = ["iban"];
    else if (/^\d{11}$/.test(s)) order = ["pesel"];
    else if (/^\d{10}$/.test(s)) order = ["nip", "isbn"];
    else if (/^\d{14}$/.test(s)) order = ["regon"];
    else if (/^\d{9}$/.test(s)) order = ["regon"];
    else if (/^\d{8}$/.test(s) || /^\d{7}X$/.test(s)) order = ["ean8", "issn"];
    else if (/^\d{13}$/.test(s)) order = s.substr(0, 4) === "9790" ? ["ismn", "isbn", "ean13"] : ["isbn", "ean13"];
    else if (/^\d{9}X$/.test(s)) order = ["isbn"];
    else order = [];

    for (var i = 0; i < order.length; i++) {
      var res = VALIDATORS[order[i]](raw);
      if (res.valid) { res.detected = order[i]; return res; }
    }
    // nic nie pasuje — zwróć najlepszy komunikat o niepoprawności
    if (order.length) {
      var first = VALIDATORS[order[0]](raw);
      first.detected = order[0];
      return first;
    }
    return { valid: false, reason: "Nie rozpoznano formatu numeru." };
  }

  /* ===================================================================
     4. UI — KALKULATOR KW
     =================================================================== */
  var $ = function (id) { return document.getElementById(id); };

  var kwInput = $("kwInput");
  var kwResult = $("kwResult");
  var kwBadge = $("kwBadge");
  var kwStatus = $("kwStatus");
  var kwDigitWrap = $("kwDigitWrap");
  var kwDigit = $("kwDigit");
  var kwFormatted = $("kwFormatted");
  var kwFull = $("kwFull");
  var kwBreakdown = $("kwBreakdown");
  var kwCopy = $("kwCopy");
  var lastFull = "";

  function setResult(card, badge, statusEl, state, badgeText, statusText) {
    card.setAttribute("data-state", state);
    badge.textContent = badgeText;
    statusEl.textContent = statusText;
  }

  function renderKw() {
    // znormalizuj: usuń wszystko poza dozwolonymi znakami, do wielkich liter
    var clean = kwInput.value.toUpperCase().replace(/[^0-9A-Z]/g, "");
    if (clean.length > 13) clean = clean.slice(0, 13);

    kwDigitWrap.hidden = true;
    kwFormatted.hidden = true;
    kwBreakdown.hidden = true;
    kwCopy.disabled = true;
    lastFull = "";

    if (clean.length === 0) {
      setResult(kwResult, kwBadge, kwStatus, "idle", "—", "Czekam na numer…");
      return;
    }
    if (clean.length < 12) {
      setResult(kwResult, kwBadge, kwStatus, "calc", "…", "Wpisz jeszcze " + (12 - clean.length) + " zn. (masz " + clean.length + "/12)");
      return;
    }

    var sig = clean.slice(0, 12);
    var comp = kwCompute(sig);
    if (!comp) {
      setResult(kwResult, kwBadge, kwStatus, "err", "✕", "Numer zawiera niedozwolony znak (dozwolone: 0–9, A–Z bez Q i V).");
      return;
    }

    var courtAndNum = sig.slice(0, 4) + "/" + sig.slice(4, 12);
    renderBreakdown(comp);
    kwBreakdown.hidden = false;

    if (clean.length === 12) {
      // tryb: obliczanie cyfry kontrolnej
      setResult(kwResult, kwBadge, kwStatus, "calc", comp.digit, "Obliczono cyfrę kontrolną");
      kwDigit.textContent = comp.digit;
      kwDigitWrap.hidden = false;
      lastFull = courtAndNum + "/" + comp.digit;
      kwFull.textContent = lastFull;
      kwFormatted.hidden = false;
      kwCopy.disabled = false;
    } else {
      // 13 znaków → weryfikacja podanej cyfry
      var given = clean[12];
      var ok = String(comp.digit) === given;
      lastFull = courtAndNum + "/" + given;
      kwFull.textContent = lastFull;
      kwFormatted.hidden = false;
      kwDigit.textContent = comp.digit;
      kwDigitWrap.hidden = false;
      kwCopy.disabled = false;
      if (ok) setResult(kwResult, kwBadge, kwStatus, "ok", "✓", "Numer poprawny — cyfra kontrolna zgadza się");
      else setResult(kwResult, kwBadge, kwStatus, "err", "✕", "Numer niepoprawny — powinno być " + comp.digit + ", a jest " + given);
    }
  }

  function renderBreakdown(comp) {
    var tbody = kwBreakdown.querySelector("tbody");
    tbody.innerHTML = "";
    comp.rows.forEach(function (r) {
      var tr = document.createElement("tr");
      tr.innerHTML = "<td>" + r.ch + "</td><td>" + r.val + "</td><td>×" + r.w + "</td><td>" + r.prod + "</td>";
      tbody.appendChild(tr);
    });
    $("kwSum").textContent = comp.sum;
    $("kwMod").textContent = comp.digit;
  }

  kwInput.addEventListener("input", renderKw);
  $("kwClear").addEventListener("click", function () { kwInput.value = ""; kwInput.focus(); renderKw(); });
  $("kwExample").addEventListener("click", function () { kwInput.value = "WL1A/00272852"; renderKw(); kwInput.focus(); });
  kwCopy.addEventListener("click", function () {
    if (!lastFull) return;
    navigator.clipboard && navigator.clipboard.writeText(lastFull).then(function () {
      var old = kwCopy.textContent; kwCopy.textContent = "Skopiowano ✓";
      setTimeout(function () { kwCopy.textContent = old; }, 1400);
    });
  });

  /* ===================================================================
     5. UI — WALIDATOR
     =================================================================== */
  var valInput = $("valInput");
  var valResult = $("valResult");
  var valBadge = $("valBadge");
  var valStatus = $("valStatus");
  var valMeta = $("valMeta");
  var valHint = $("valHint");
  var chips = $("typeChips");
  var currentType = "auto";

  function renderVal() {
    var raw = valInput.value.trim();
    valMeta.hidden = true;
    valMeta.innerHTML = "";

    if (raw === "") {
      setResult(valResult, valBadge, valStatus, "idle", "—", "Czekam na numer…");
      return;
    }

    var res = currentType === "auto" ? autoDetect(raw) : VALIDATORS[currentType](raw);
    var typeName = res.detected ? TYPE_LABEL[res.detected] : (currentType === "auto" ? "?" : TYPE_LABEL[currentType]);

    if (res.valid) {
      setResult(valResult, valBadge, valStatus, "ok", "✓", "Poprawny numer " + typeName);
      var meta = (res.meta || []).slice();
      if (currentType === "auto" && res.detected) meta.unshift(["Wykryty typ", TYPE_LABEL[res.detected]]);
      if (meta.length) {
        meta.forEach(function (m) {
          var row = document.createElement("div");
          row.className = "meta-row";
          row.innerHTML = '<span class="meta-key">' + m[0] + '</span><span class="meta-val">' + m[1] + "</span>";
          valMeta.appendChild(row);
        });
        valMeta.hidden = false;
      }
    } else {
      setResult(valResult, valBadge, valStatus, "err", "✕", (currentType === "auto" ? "Niepoprawny" : "Niepoprawny " + typeName));
      var row2 = document.createElement("div");
      row2.className = "meta-row";
      row2.innerHTML = '<span class="meta-key">Powód</span><span class="meta-val">' + (res.reason || "—") + "</span>";
      valMeta.appendChild(row2);
      valMeta.hidden = false;
    }
  }

  chips.addEventListener("click", function (e) {
    var btn = e.target.closest(".chip");
    if (!btn) return;
    currentType = btn.getAttribute("data-type");
    Array.prototype.forEach.call(chips.querySelectorAll(".chip"), function (c) {
      var active = c === btn;
      c.classList.toggle("is-active", active);
      c.setAttribute("aria-selected", active ? "true" : "false");
    });
    valHint.textContent = currentType === "auto"
      ? "Auto-wykrywanie: typ zostanie rozpoznany na podstawie długości i formatu."
      : "Sprawdzam jako: " + TYPE_LABEL[currentType] + ".";
    renderVal();
  });

  valInput.addEventListener("input", renderVal);
  $("valClear").addEventListener("click", function () { valInput.value = ""; valInput.focus(); renderVal(); });
  $("valExample").addEventListener("click", function () {
    valInput.value = EXAMPLES[currentType] || EXAMPLES.auto;
    renderVal(); valInput.focus();
  });

  /* ===================================================================
     6. MOTYW (ciemny / jasny) + drobiazgi
     =================================================================== */
  var THEME_KEY = "ekw-theme";
  var root = document.documentElement;
  var saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (e) {}
  if (saved) root.setAttribute("data-theme", saved);

  $("themeToggle").addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem(THEME_KEY, next); } catch (e) {}
  });

  var yearEl = $("year");
  if (yearEl) yearEl.textContent = new Date().getFullYear();

  // stan początkowy
  renderKw();
  renderVal();
})();
