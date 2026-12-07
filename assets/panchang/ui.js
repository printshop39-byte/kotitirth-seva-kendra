/* ============================================================
   PanchangCard + FestivalNotice/Modal — जोडणी व दर्शन
   ------------------------------------------------------------
   • #panchangRoot मध्ये कार्ड तयार करते.
   • कोणतीही गणना अयशस्वी झाल्यास "आजचे पंचांग सध्या उपलब्ध नाही."
     दाखवते — बाकी साइट (विशेषतः जपमाळा) कधीही थांबत नाही.
   • चाचणीसाठी: ?panchang-date=YYYY-MM-DD  ने कोणताही दिवस पाहता येतो.
   ============================================================ */
(function () {
  "use strict";
  var KT = window.KT || {};
  var M = KT.PanchangMarathi, E = KT.PanchangEngine, FR = KT.FestivalRules,
      Moon = KT.Moon, LE = KT.LocalEvents, SU = KT.SiteUpdate, Muh = KT.PanchangMuhurat;

  function ready(fn) {
    if (document.readyState === "loading")
      document.addEventListener("DOMContentLoaded", fn);
    else fn();
  }

  function dev(x) { return M ? M.dev(x) : String(x); }

  // चाचणी-तारीख (उपलब्ध असल्यास) अन्यथा आजची
  function targetDate() {
    try {
      var q = new URLSearchParams(location.search).get("panchang-date");
      if (q && /^\d{4}-\d{2}-\d{2}$/.test(q)) {
        var p = q.split("-").map(Number);
        return new Date(Date.UTC(p[0], p[1] - 1, p[2], 12, 0, 0) - 330 * 60000);
      }
    } catch (e) {}
    return new Date();
  }

  function hhmm12(date) {
    if (!date || !M) return "—";
    var ip = M.istParts(date), h = ip.h % 12; if (h === 0) h = 12;
    return dev(h) + ":" + dev(String(ip.mi != null ? ip.mi : new Date(date.getTime() + 330 * 60000).getUTCMinutes()).padStart(2, "0"));
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function phaseLabel(P) {
    if (P.flags.amavasya) return "अमावस्या";
    if (P.flags.purnima) return "पौर्णिमा";
    return P.moon.waxing ? "शुक्ल पक्ष · वाढता चंद्र" : "कृष्ण पक्ष · घटता चंद्र";
  }

  function endText(end, ref) {
    var s = M.formatClock(end, ref);
    return s ? s + " पर्यंत" : null;
  }

  function drow(k, v, cls) {
    if (v == null || v === "") return "";
    return '<div class="pc-drow' + (cls ? " " + cls : "") + '"><span class="k">' + esc(k) + '</span><span class="v">' + v + "</span></div>";
  }

  // राहू काळ — केंद्राच्या छापील मासिक दिनदर्शिकेतील स्थिर, वारानुसार तक्ता
  // (सूर्योदय/सूर्यास्तावरून दर दिवशी वेगळी गणना करत नाही — कॅलेंडरमध्ये
  // वर्षभर हाच एकच तक्ता छापलेला आहे). स्रोत: श्री स्वामी समर्थ सेवा व
  // आध्यात्मिक विकास मार्ग (दिंडोरी प्रणीत) मासिक कॅलेंडर, सप्टें–डिसें २०२६.
  // माहिती टॅबवरील आठवडाभराचा तक्ता व आठवण-बटण यांनाही हाच डेटा (KT.RahuKaal) वापरतो.
  var RAHU_KAAL = [
    { label:"सायं. ४:३० ते ६:००",    startH:16, startM:30, endH:18, endM:0  }, // रविवार
    { label:"सकाळी ७:३० ते ९:००",    startH:7,  startM:30, endH:9,  endM:0  }, // सोमवार
    { label:"दुपारी ३:०० ते ४:३०",   startH:15, startM:0,  endH:16, endM:30 }, // मंगळवार
    { label:"दुपारी १२:०० ते १:३०",  startH:12, startM:0,  endH:13, endM:30 }, // बुधवार
    { label:"दुपारी १:३० ते ३:००",   startH:13, startM:30, endH:15, endM:0  }, // गुरुवार
    { label:"सकाळी १०:३० ते १२:००",  startH:10, startM:30, endH:12, endM:0  }, // शुक्रवार
    { label:"सकाळी ९:०० ते १०:३०",   startH:9,  startM:0,  endH:10, endM:30 }  // शनिवार
  ];
  KT.RahuKaal = RAHU_KAAL;
  window.KT = KT;

  function buildCard(root, P, fest, localEv) {
    var pakName = M.paksha[P.tithi.paksha];
    var tithiName = M.tithiName(P.tithi.num);

    // बॅनर (badges)
    var badges = [];
    fest.major.forEach(function (m) { badges.push('<span class="pc-badge major">' + esc(m.nameMr) + "</span>"); });
    localEv.forEach(function (e) { if (e.type !== "observance") badges.push('<span class="pc-badge major">' + esc(e.titleMr) + "</span>"); });
    fest.observances.forEach(function (o) {
      badges.push('<span class="pc-badge' + (o.civic ? " civic" : "") + '">' + esc(o.label) + "</span>");
    });
    var bannerHtml = badges.length ? '<div class="pc-banner">' + badges.join("") + "</div>" : "";

    // तिथी शेवट + पुढील
    var tEnd = endText(P.tithi.endTime, P.ref);
    var nextHtml = "";
    if (P.tithi.next) nextHtml = '<span class="pc-tithi-next">त्यानंतर ' + esc(M.tithiName(P.tithi.next.num)) + "</span>";

    // सविस्तर rows
    var details = "";
    details += drow("विक्रम संवत्", P.vikramSamvat != null ? dev(P.vikramSamvat) : "—");
    details += drow("शके", P.shake != null ? dev(P.shake) : "—");
    details += drow("वार", esc(M.weekday[P.weekdayIndex]));
    details += drow("आयन", esc(P.ayan || "—"));
    details += drow("ऋतू", esc(P.ritu || "—"));
    details += drow("पक्ष", esc(pakName));
    details += drow("मास", esc((P.masa.adhik ? "अधिक " : "") + (P.masa.name || "—")));
    details += drow("तिथी", esc(tithiName) + (tEnd ? ' <span style="font-weight:400;color:var(--shai-soft)">(' + tEnd + ")</span>" : ""));
    details += drow("नक्षत्र", esc(M.nakshatra[P.nakshatra.num - 1]) + (P.nakshatra.endTime ? ' <span style="font-weight:400;color:var(--shai-soft)">(' + endText(P.nakshatra.endTime, P.ref) + ")</span>" : ""));
    details += drow("योग", esc(M.yoga[P.yoga.num - 1]) + (P.yoga.endTime ? ' <span style="font-weight:400;color:var(--shai-soft)">(' + endText(P.yoga.endTime, P.ref) + ")</span>" : ""));
    details += drow("करण", esc(M.karanaName(P.karana.index)));
    details += drow("चंद्र राशी", esc(P.moonRashi || "—"));
    details += drow("सूर्य राशी", esc(P.sunRashi || "—"));
    details += drow("सूर्योदय", P.sunrise ? esc(M.formatClock(P.sunrise)) : "—");
    details += drow("सूर्यास्त", P.sunset ? esc(M.formatClock(P.sunset)) : "—");
    // चंद्रोदय दर २९.५ दिवसांतून एकदा एखाद्या तारखेला अजिबात होत नाही (रोज सुमारे ५०
    // मिनिटे उशिरा होत असल्याने मागच्या/पुढच्या तारखेला मोजला जातो) — हे सामान्य आहे,
    // चूक नाही. अशा वेळी पुढचा प्रत्यक्ष चंद्रोदय (आज रात्री उशिरा/पहाटे) दाखवतो.
    var moonriseHtml;
    if (P.moonrise) moonriseHtml = esc(M.formatClock(P.moonrise));
    else if (P.moonriseNext) moonriseHtml = esc(M.formatClock(P.moonriseNext)) + ' <span style="font-weight:400;color:var(--shai-soft)">(आज रात्री उशिरा — मध्यरात्रीनंतर)</span>';
    else moonriseHtml = "—";
    details += drow("चंद्रोदय", moonriseHtml);
    if (P.moonset) details += drow("चंद्रास्त", esc(M.formatClock(P.moonset)));
    details += drow("चंद्रकला", dev(Math.round(P.moon.illumFraction * 100)) + "% प्रकाशित");

    // ---- मुहूर्त व शुभ-अशुभ वेळा (वेगळा accordion) ----
    var muh = Muh ? Muh.compute(P) : null;
    var muhurat = "";
    muhurat += drow("राहू काळ", esc((RAHU_KAAL[P.weekdayIndex] || {}).label || "—"), "pc-warn");
    if (muh) {
      muhurat += drow("यमगंड", esc(muh.yamagandaLabel), "pc-warn");
      muhurat += drow("गुलिक काळ", esc(muh.gulikaLabel), "pc-warn");
      muhurat += drow("दिशा शूळ", muh.dishaShool ? esc(muh.dishaShool) : "आज नाही (सर्व दिशांना प्रवास सुरक्षित)",
        muh.dishaShool ? "pc-warn" : "pc-good");
      if (muh.abhijit) {
        muhurat += drow("अभिजीत मुहूर्त",
          esc(M.formatClock(muh.abhijit.start)) + " ते " + esc(M.formatClock(muh.abhijit.end)), "pc-good");
      }
      muhurat += drow("पंचक", muh.panchak ? "हो — आज पंचक आहे" : "नाही", muh.panchak ? "pc-warn" : "");
      if (muh.bhadra && muh.bhadra.active) {
        muhurat += drow("भद्रा",
          (muh.bhadra.start ? esc(M.formatClock(muh.bhadra.start)) + " ते " : "") +
          (muh.bhadra.end ? esc(M.formatClock(muh.bhadra.end)) : "—"), "pc-warn");
      } else {
        muhurat += drow("भद्रा", "आज नाही");
      }
      if (muh.hora) {
        muhurat += drow("सध्याची होरा", esc(muh.hora.planet) + " <span style=\"font-weight:400;color:var(--shai-soft)\">(" +
          esc(M.formatClock(muh.hora.start)) + " ते " + esc(M.formatClock(muh.hora.end)) + ")</span>");
      }
      if (muh.choghadiya) {
        muhurat += drow("सध्याचा चौघडिया", esc(muh.choghadiya.name) + " <span style=\"font-weight:400;color:var(--shai-soft)\">(" +
          esc(M.formatClock(muh.choghadiya.start)) + " ते " + esc(M.formatClock(muh.choghadiya.end)) + ")</span>",
          muh.choghadiya.type === "शुभ" ? "pc-good" : (muh.choghadiya.type === "अशुभ" ? "pc-warn" : ""));
      }
    }

    root.innerHTML =
      bannerHtml +
      '<div class="pc-date">' + esc(M.formatGregorian(P.gregorian)) + "</div>" +
      '<div class="pc-masa">' + esc((P.masa.name || "") + (P.masa.name ? " • " : "") + pakName) + "</div>" +
      '<div class="pc-moonwrap"><div class="pc-moon-holder"></div>' +
        '<div class="pc-phaselabel">' + esc(phaseLabel(P)) + "</div></div>" +
      '<div class="pc-tithi"><b class="pc-tithi-name">' + esc(tithiName) + "</b>" +
        (tEnd ? '<span class="pc-tithi-end">' + esc(tEnd) + "</span>" : "") +
        nextHtml + "</div>" +
      '<div class="pc-suntimes">' +
        (P.sunrise ? "<span>☀️ सूर्योदय " + hhmm12(P.sunrise) + "</span>" : "") +
        (P.sunset ? "<span>🌇 सूर्यास्त " + hhmm12(P.sunset) + "</span>" : "") + "</div>" +
      '<div class="pc-nak">नक्षत्र: <b>' + esc(M.nakshatra[P.nakshatra.num - 1]) + "</b></div>" +
      '<button type="button" class="pc-expand" aria-expanded="false" aria-controls="pc-details">' +
        'सविस्तर पंचांग <span class="pc-caret" aria-hidden="true">▾</span></button>' +
      '<div class="pc-details" id="pc-details" hidden>' + details +
        '<p class="pc-note">गणना कोल्हापूरच्या स्थानानुसार · भारतीय प्रमाणवेळ · सूर्योदयाधारित तिथी.</p>' +
      "</div>" +
      '<button type="button" class="pc-expand" aria-expanded="false" aria-controls="pc-muhurat" style="margin-top:8px">' +
        'मुहूर्त व शुभ-अशुभ वेळा <span class="pc-caret" aria-hidden="true">▾</span></button>' +
      '<div class="pc-details" id="pc-muhurat" hidden>' + muhurat +
        '<p class="pc-note">होरा/चौघडिया पान उघडले त्या क्षणाप्रमाणे — तास-दोन तास पान उघडे ठेवल्यास पुन्हा ताजे करा. ' +
        'सर्वार्थ सिद्धी/अमृत सिद्धी योग येथे मुद्दाम दाखवलेला नाही — वेगवेगळ्या पंचांगांत त्याचा तक्ता जुळत नाही.</p>' +
      "</div>";

    // चंद्र
    try {
      Moon.render(root.querySelector(".pc-moon-holder"),
        { illumFraction: P.moon.illumFraction, waxing: P.moon.waxing });
    } catch (e) { try { console.error("[panchang] moon render:", e); } catch (_) {} }

    // सविस्तर टॉगल (accessible) — दोन्ही accordion बटणांसाठी (पंचांग + मुहूर्त)
    var labels = {
      "pc-details": ["सविस्तर पंचांग ", "थोडक्यात पंचांग "],
      "pc-muhurat": ["मुहूर्त व शुभ-अशुभ वेळा ", "मुहूर्त लपवा "]
    };
    root.querySelectorAll(".pc-expand").forEach(function (btn) {
      var panel = root.querySelector("#" + btn.getAttribute("aria-controls"));
      if (!panel) return;
      btn.addEventListener("click", function () {
        var open = btn.getAttribute("aria-expanded") === "true";
        btn.setAttribute("aria-expanded", open ? "false" : "true");
        panel.hidden = open;
        var lab = labels[panel.id];
        if (lab && btn.firstChild) btn.childNodes[0].nodeValue = open ? lab[0] : lab[1];
      });
    });
  }

  // ---------------- सण मोडल (focus trap + Esc) ----------------
  var lastFocus = null;
  function dismissKey(iso, id) { return "panchang.fest." + iso + "." + id; }
  function isDismissed(iso, id) { try { return localStorage.getItem(dismissKey(iso, id)) === "1"; } catch (e) { return false; } }
  function setDismissed(iso, id) { try { localStorage.setItem(dismissKey(iso, id), "1"); } catch (e) {} }

  // होम-स्क्रीनवरून उघडलेले अ‍ॅप (installed PWA) आहे का — "उद्याची आठवण"
  // फक्त याच वापरकर्त्यांना दाखवायची आहे (सामान्य ब्राउझर भेटीत आजचा मोडल पुरेसा आहे).
  function isStandalonePWA() {
    try {
      return (window.matchMedia && window.matchMedia("(display-mode: standalone)").matches) ||
             window.navigator.standalone === true;
    } catch (e) { return false; }
  }

  function remindKey(todayIso, id) { return "panchang.remind." + todayIso + "." + id; }
  function isRemindDismissed(todayIso, id) { try { return localStorage.getItem(remindKey(todayIso, id)) === "1"; } catch (e) { return false; } }
  function setRemindDismissed(todayIso, id) { try { localStorage.setItem(remindKey(todayIso, id), "1"); } catch (e) {} }

  function sevaScroll() {
    // main च्या 🏠 आज पानावर वेळापत्रकाचा id "tlToday" आहे; आरती पानावर "tl".
    var el = document.getElementById("tlToday") || document.getElementById("tl") || document.getElementById("panchang");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function openModal(item, iso, opts) {
    opts = opts || {};
    lastFocus = document.activeElement;
    var overlay = document.createElement("div");
    overlay.className = "pc-overlay";
    overlay.innerHTML =
      '<div class="pc-modal" role="dialog" aria-modal="true" aria-labelledby="pc-modal-title" aria-describedby="pc-modal-desc">' +
      '<button type="button" class="pc-modal-x" aria-label="बंद करा">×</button>' +
      '<div class="pc-modal-eyebrow">' + esc(opts.eyebrow || "🙏 आज विशेष दिवस") + "</div>" +
      '<h3 id="pc-modal-title">' + esc(item.nameMr) + "</h3>" +
      '<p id="pc-modal-desc">' + esc(item.descMr || "") + "</p>" +
      '<div class="pc-modal-acts">' +
        (item.ctaText ? '<button type="button" class="pc-btn pc-btn-primary" data-cta="1">' + esc(item.ctaText) + "</button>" : "") +
        '<button type="button" class="pc-btn pc-btn-ghost" data-close="1">बंद करा</button>' +
      "</div></div>";
    document.body.appendChild(overlay);
    document.body.classList.add("pc-modal-open");

    var modal = overlay.querySelector(".pc-modal");
    function focusables() {
      return modal.querySelectorAll('button, [href], [tabindex]:not([tabindex="-1"])');
    }
    function close() {
      (opts.onDismiss || function () { setDismissed(iso, item.id); })();
      overlay.remove();
      document.body.classList.remove("pc-modal-open");
      document.removeEventListener("keydown", onKey, true);
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus(); } catch (e) {} }
    }
    function onKey(e) {
      if (e.key === "Escape") { e.preventDefault(); close(); return; }
      if (e.key === "Tab") {
        var f = focusables(); if (!f.length) return;
        var first = f[0], last = f[f.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener("keydown", onKey, true);
    overlay.addEventListener("click", function (e) { if (e.target === overlay) close(); });
    overlay.querySelector(".pc-modal-x").addEventListener("click", close);
    var closeBtn = overlay.querySelector('[data-close="1"]');
    if (closeBtn) closeBtn.addEventListener("click", close);
    var cta = overlay.querySelector('[data-cta="1"]');
    if (cta) cta.addEventListener("click", function () { close(); if (item.ctaTarget === "seva") sevaScroll(); });

    // focus trap: पहिल्या बटणावर फोकस
    var f = focusables(); if (f.length) f[0].focus();
  }

  function buildCandidates(fest, localEv, filterFn) {
    var candidates = [];
    fest.major.forEach(function (m) {
      candidates.push({ id: m.id, nameMr: m.nameMr, descMr: m.descMr,
        ctaText: "आजची सेवा पहा", ctaTarget: "seva", priority: 8 });
    });
    localEv.forEach(function (e) {
      if (e.showPopup) candidates.push({ id: "local-" + (e.date || "") + "-" + (e.titleMr || ""),
        nameMr: e.titleMr, descMr: e.descMr, ctaText: e.ctaText, ctaTarget: e.ctaTarget || "seva",
        priority: (typeof e.priority === "number" ? e.priority : 5) });
    });
    candidates = candidates.filter(filterFn);
    candidates.sort(function (a, b) { return b.priority - a.priority; });
    return candidates;
  }

  // सण-मोडल/आठवण फक्त welcome popup बंद झाल्यावरच दाखवायची — त्यावर कधीही चढवू नये.
  // welcome खूप वेळ उघडा राहिल्यास (वापरकर्ता बंद करत नसल्यास) वगळा (बॅज कार्डवर दिसतोच).
  // यामुळे दोन modal एकावर एक कधीच येत नाहीत.
  function showAfterWelcome(fn) {
    setTimeout(function () {
      var waited = 0, MAXMS = 30000, STEP = 400;
      (function waitAndShow() {
        if (document.querySelector(".pc-overlay")) return;       // आधीच एक मोडल उघडा
        if (document.querySelector(".welcome.open")) {           // welcome अजून उघडा आहे
          if (waited >= MAXMS) return;                           // इतका वेळ उघडा → वगळा (चढवू नका)
          waited += STEP; setTimeout(waitAndShow, STEP); return;
        }
        fn();                                                     // welcome बंद — आता सुरक्षित
      })();
    }, 550);
  }

  function maybeShowModal(fest, localEv, iso) {
    var candidates = buildCandidates(fest, localEv, function (c) { return !isDismissed(iso, c.id); });
    if (!candidates.length) return false;
    var pick = candidates[0];
    showAfterWelcome(function () { openModal(pick, iso); });
    return true;
  }

  // "उद्याची आठवण" — फक्त होम-स्क्रीनवरून उघडलेल्या (installed PWA) वापरकर्त्यांना,
  // आणि फक्त आज कोणताही मोठा सण/स्थानिक कार्यक्रम नसेल तरच (गोंधळ/स्पॅम टाळण्यासाठी).
  // return: उद्या दाखवण्यासारखे काही सापडले का (init() ला साइट-अपडेट सूचना
  // दाखवायची की नाही हे ठरवण्यासाठी उपयोगी).
  function maybeShowTomorrowReminder(fest2, localEv2, todayIso) {
    if (!isStandalonePWA()) return false;
    var candidates = buildCandidates(fest2, localEv2, function (c) { return !isRemindDismissed(todayIso, c.id); });
    if (!candidates.length) return false;
    var pick = candidates[0];
    var item = { id: pick.id, nameMr: "उद्या: " + pick.nameMr, descMr: pick.descMr, ctaText: null };
    showAfterWelcome(function () {
      openModal(item, todayIso, {
        eyebrow: "🔔 उद्याची आठवण",
        onDismiss: function () { setRemindDismissed(todayIso, pick.id); }
      });
    });
    return true;
  }

  // "साइटवर नवीन भर" — फक्त installed PWA वापरकर्त्यांना, आणि आज/उद्याची
  // कोणतीही सूचना दाखवली जाणार नसेल तरच. पहिल्यांदाच अ‍ॅप उघडणाऱ्याला
  // (आधीची कोणतीही आवृत्ती साठवलेली नसेल तर) दाखवत नाही — नुसते लक्षात ठेवते.
  function seenUpdateKey() { return "panchang.siteUpdate.seen"; }
  function maybeShowSiteUpdateNote() {
    if (!isStandalonePWA()) return;
    if (!SU || !SU.version) return;
    var seen;
    try { seen = localStorage.getItem(seenUpdateKey()); } catch (e) { return; }
    if (seen === null) { try { localStorage.setItem(seenUpdateKey(), SU.version); } catch (e) {} return; }
    if (seen === SU.version) return;
    var item = { id: "site-update", nameMr: SU.titleMr || "साइटवर नवीन भर", descMr: SU.descMr || "", ctaText: null };
    showAfterWelcome(function () {
      openModal(item, "", {
        eyebrow: "🆕 साइटवर नवीन भर",
        onDismiss: function () { try { localStorage.setItem(seenUpdateKey(), SU.version); } catch (e) {} }
      });
    });
  }

  function init() {
    var root = document.getElementById("panchangRoot");
    if (!root) return;
    if (!E || !window.Astronomy) {
      root.innerHTML = '<p class="pc-fallback">आजचे पंचांग सध्या उपलब्ध नाही.</p>';
      return;
    }
    try {
      var when = targetDate();
      var P = E.compute(when);
      if (!P || !P.ok) {
        root.innerHTML = '<p class="pc-fallback">आजचे पंचांग सध्या उपलब्ध नाही.</p>';
        return;
      }
      var ip = P.istParts;
      var iso = ip.y + "-" + String(ip.mo + 1).padStart(2, "0") + "-" + String(ip.d).padStart(2, "0");
      var fest = FR ? FR.evaluate(P) : { major: [], observances: [] };
      var localEv = (LE && LE.forDate) ? LE.forDate(ip.y, ip.mo + 1, ip.d) : [];
      // स्थानिक "major/event" बॅजमध्ये दिसावे म्हणून observances मध्ये नको
      buildCard(root, P, fest, localEv);
      var shownToday = maybeShowModal(fest, localEv, iso);
      var shownTomorrow = false;
      if (!shownToday) {
        try {
          var tomorrow = new Date(when.getTime() + 24 * 60 * 60 * 1000);
          var P2 = E.compute(tomorrow);
          if (P2 && P2.ok) {
            var ip2 = P2.istParts;
            var fest2 = FR ? FR.evaluate(P2) : { major: [], observances: [] };
            var localEv2 = (LE && LE.forDate) ? LE.forDate(ip2.y, ip2.mo + 1, ip2.d) : [];
            shownTomorrow = maybeShowTomorrowReminder(fest2, localEv2, iso);
          }
        } catch (e) { try { console.error("[panchang] tomorrow-reminder failed:", e); } catch (_) {} }
      }
      if (!shownToday && !shownTomorrow) maybeShowSiteUpdateNote();
    } catch (e) {
      try { console.error("[panchang] init failed:", e); } catch (_) {}
      root.innerHTML = '<p class="pc-fallback">आजचे पंचांग सध्या उपलब्ध नाही.</p>';
    }
  }

  ready(init);
})();
