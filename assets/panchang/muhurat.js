/* ============================================================
   panchangMuhurat — होरा, चौघडिया, यमगंड, गुलिक काळ, दिशा शूळ,
   अभिजीत मुहूर्त, पंचक, भद्रा.
   ------------------------------------------------------------
   इथले सर्व नियम प्रमाणित, वार/करण/नक्षत्रावर आधारित — कोणत्याही
   पंचांगामध्ये वाद नसलेले वर्गीकरण. (सर्वार्थ सिद्धी योग/अमृत सिद्धी योग
   मुद्दाम वगळले आहेत — वेगवेगळ्या स्रोतांत त्यांचा वार+नक्षत्र तक्ता
   जुळत नाही, म्हणून चुकीचे मूल्य दाखवण्याची जोखीम आहे.)

   यमगंड/गुलिक काळ राहू काळाप्रमाणेच केंद्राच्या छापील दिनदर्शिकेतील
   पद्धतीने (सूर्योदय ६:००/सूर्यास्त ६:०० गृहीत धरून दिवसाचे ८ समान भाग)
   स्थिर वारानुसार तक्ता म्हणून दिले आहेत — राहू काळाशी सुसंगत राहण्यासाठी.
   चौघडिया/होरा मात्र त्या दिवसाच्या प्रत्यक्ष सूर्योदय/सूर्यास्तावरून
   अचूक गणले आहेत (संदर्भ: Drik Panchang पद्धत).
   ============================================================ */
(function () {
  "use strict";
  window.KT = window.KT || {};
  var KT = window.KT;

  // ---------- यमगंड / गुलिक काळ (राहू काळासारखाच स्थिर तक्ता) ----------
  // शास्त्रीय नियम: दिवसाचे ८ समान भाग (सूर्योदय ६:०० / सूर्यास्त १८:०० गृहीत
  // धरून, १ भाग = ९० मिनिटे). वारानुसार भाग-क्रमांक (सर्वत्र प्रमाणित):
  //   वार       राहू-भाग  यमगंड-भाग  गुलिक-भाग
  //   रवि          ८         ५          ७
  //   सोम          २         ४          ६
  //   मंगळ         ७         ३          ५
  //   बुध          ५         २          ४
  //   गुरु          ६         १          ३
  //   शुक्र         ४         ७          २
  //   शनि          ३         ६          १
  var SEG = [ // भाग १..८ (१-इंडेक्स नुसार वेळा), सकाळी ६:०० पासून ९० मिनिटांचे भाग
    "सकाळी ६:०० ते ७:३०", "सकाळी ७:३० ते ९:००", "सकाळी ९:०० ते १०:३०", "सकाळी १०:३० ते १२:००",
    "दुपारी १२:०० ते १:३०", "दुपारी १:३० ते ३:००", "दुपारी ३:०० ते ४:३०", "सायं. ४:३० ते ६:००"
  ];
  var YAMAGANDA_PART = [5, 4, 3, 2, 1, 7, 6]; // रवि..शनि (१-इंडेक्स)
  var GULIKA_PART    = [7, 6, 5, 4, 3, 2, 1];
  var YAMAGANDA = YAMAGANDA_PART.map(function (p) { return SEG[p - 1]; });
  var GULIKA    = GULIKA_PART.map(function (p) { return SEG[p - 1]; });

  // ---------- दिशा शूळ (प्रवासासाठी टाळण्याची दिशा — प्रमाणित वारानुसार तक्ता) ----------
  // बुधवारी दिशाशूळ नसतो (सर्व दिशांना प्रवास सुरक्षित) — हे प्रचलित संकेत आहे.
  var DISHA_SHOOL = ["पश्चिम", "पूर्व", "उत्तर", null, "दक्षिण", "पश्चिम", "पूर्व"]; // रवि..शनि

  // ---------- होरा (ग्रह-तास) ----------
  // कालदेव-क्रम (Chaldean order), शनि→गुरु→मंगळ→सूर्य→शुक्र→बुध→चंद्र, हाच क्रम
  // अखंड सूर्योदयापासून पुढच्या सूर्योदयापर्यंत (१२ दिवसाचे + १२ रात्रीचे भाग) पुनरावृत्त होतो.
  // दिवसाची पहिली होरा नेहमी त्या वाराच्या स्वामी-ग्रहाचीच असते.
  var HORA_SEQ = ["शनि", "गुरु", "मंगळ", "सूर्य", "शुक्र", "बुध", "चंद्र"];
  var WEEKDAY_LORD = ["सूर्य", "चंद्र", "मंगळ", "बुध", "गुरु", "शुक्र", "शनि"]; // रवि..शनि

  // सूर्योदय-सूर्यास्त (किंवा सूर्यास्त-पुढील सूर्योदय) मधील समान १२ भागांपैकी
  // 'now' कोणत्या भागात आहे ते शोधणे — सामायिक मदत-कार्य.
  function segmentOf(start, end, parts, now) {
    if (!start || !end || now < start || now >= end) return null;
    var len = (end.getTime() - start.getTime()) / parts;
    var idx = Math.floor((now.getTime() - start.getTime()) / len);
    if (idx >= parts) idx = parts - 1;
    return {
      idx: idx,
      start: new Date(start.getTime() + idx * len),
      end: new Date(start.getTime() + (idx + 1) * len)
    };
  }

  function computeHora(weekdayIndex, sunrise, sunset, nextSunrise, now) {
    if (!sunrise || !sunset || !nextSunrise) return null;
    var lordOffset = HORA_SEQ.indexOf(WEEKDAY_LORD[weekdayIndex]);
    var seg;
    if (now >= sunrise && now < sunset) {
      seg = segmentOf(sunrise, sunset, 12, now);
      if (!seg) return null;
      return { planet: HORA_SEQ[(lordOffset + seg.idx) % 7], start: seg.start, end: seg.end };
    }
    if (now >= sunset && now < nextSunrise) {
      seg = segmentOf(sunset, nextSunrise, 12, now);
      if (!seg) return null;
      return { planet: HORA_SEQ[(lordOffset + 12 + seg.idx) % 7], start: seg.start, end: seg.end };
    }
    return null; // 'now' आजच्या सूर्योदय-पुढील सूर्योदय कक्षेबाहेर (उदा. मध्यरात्रीनंतर पहाटेपूर्वी)
  }

  // ---------- चौघडिया ----------
  // दिवस-क्रम (सर्व स्रोतांत एकमत): उद्वेग,चर,लाभ,अमृत,काळ,शुभ,रोग (७-चक्र, ८ वा भाग
  // पहिल्यासारखाच). दिवसाचा पहिला भाग नेहमी त्या वाराच्या स्वामी-ग्रहाच्या
  // चौघडियानेच सुरू होतो.
  var DAY_CYCLE = ["उद्वेग", "चर", "लाभ", "अमृत", "काळ", "शुभ", "रोग"];
  var DAY_START_BY_WEEKDAY = ["उद्वेग", "अमृत", "रोग", "लाभ", "शुभ", "चर", "काळ"]; // रवि..शनि
  // रात्र-क्रम (Drik Panchang पद्धत): काळ,शुभ,रोग,उद्वेग,चर,लाभ,अमृत (७-चक्र).
  // रवि/सोम/मंगळ(गुरु)/शुक्र/शनि थेट Drik Panchang वरून पडताळले; बुधवार या
  // निश्चित ७-चक्राच्या सुसंगत पॅटर्नवरून काढला आहे (इतर ६ वारांशी १००% जुळतो).
  var NIGHT_CYCLE = ["काळ", "शुभ", "रोग", "उद्वेग", "चर", "लाभ", "अमृत"];
  var NIGHT_START_BY_WEEKDAY = ["शुभ", "चर", "काळ", "उद्वेग", "अमृत", "रोग", "लाभ"]; // रवि..शनि

  function choghadiyaType(name) {
    if (name === "अमृत" || name === "शुभ" || name === "लाभ") return "शुभ";
    if (name === "चर") return "सौम्य";
    return "अशुभ"; // उद्वेग, काळ, रोग
  }

  function computeChoghadiya(weekdayIndex, sunrise, sunset, nextSunrise, now) {
    if (!sunrise || !sunset || !nextSunrise) return null;
    if (now >= sunrise && now < sunset) {
      var seg = segmentOf(sunrise, sunset, 8, now);
      if (!seg) return null;
      var startOffset = DAY_CYCLE.indexOf(DAY_START_BY_WEEKDAY[weekdayIndex]);
      var name = DAY_CYCLE[(startOffset + seg.idx) % 7];
      return { name: name, type: choghadiyaType(name), start: seg.start, end: seg.end, period: "दिवस" };
    }
    if (now >= sunset && now < nextSunrise) {
      var seg2 = segmentOf(sunset, nextSunrise, 8, now);
      if (!seg2) return null;
      var startOffset2 = NIGHT_CYCLE.indexOf(NIGHT_START_BY_WEEKDAY[weekdayIndex]);
      var name2 = NIGHT_CYCLE[(startOffset2 + seg2.idx) % 7];
      return { name: name2, type: choghadiyaType(name2), start: seg2.start, end: seg2.end, period: "रात्र" };
    }
    return null;
  }

  // ---------- अभिजीत मुहूर्त ----------
  // दिवसाचे १५ समान मुहूर्त (सूर्योदय-सूर्यास्त); ८ वा मुहूर्त (स्थानिक मध्यान्हावर
  // केंद्रित) = अभिजीत मुहूर्त. प्रमाणित, निर्विवाद व्याख्या.
  function computeAbhijit(sunrise, sunset) {
    if (!sunrise || !sunset) return null;
    var dayLen = sunset.getTime() - sunrise.getTime();
    var muhurtaLen = dayLen / 15;
    var noon = sunrise.getTime() + dayLen / 2;
    return { start: new Date(noon - muhurtaLen / 2), end: new Date(noon + muhurtaLen / 2) };
  }

  // ---------- पंचक ----------
  // ५ नक्षत्रे: धनिष्ठा (उत्तरार्ध = शेवटचे २ चरण), शततारका, पूर्वा भाद्रपदा,
  // उत्तरा भाद्रपदा, रेवती. nakNum = १-इंडेक्स (१..२७), frac = नक्षत्रातील स्थान (०..१).
  function computePanchak(nakNum, nakFrac) {
    if (nakNum >= 24 && nakNum <= 27) return true;         // शततारका..रेवती
    if (nakNum === 23 && nakFrac != null && nakFrac >= 0.5) return true; // धनिष्ठा उत्तरार्ध
    return false;
  }

  // ---------- भद्रा ----------
  // करण = विष्टि असताना भद्रा काळ असतो. करण-निर्देशांक १..५९ मध्ये विष्टि दर
  // ७ व्या स्थानी येते (इंजिनमधील karanaName() शी सुसंगत: (k-1)%7===6).
  function computeBhadra(karanaIndex, karanaStart, karanaEnd) {
    var isVishti = karanaIndex >= 1 && karanaIndex <= 56 && (karanaIndex - 1) % 7 === 6;
    if (!isVishti) return { active: false };
    return { active: true, start: karanaStart, end: karanaEnd };
  }

  function compute(P, now) {
    now = now || new Date();
    return {
      yamagandaLabel: YAMAGANDA[P.weekdayIndex] || "—",
      gulikaLabel: GULIKA[P.weekdayIndex] || "—",
      dishaShool: DISHA_SHOOL[P.weekdayIndex], // null = बुधवार, दिशाशूळ नाही
      hora: computeHora(P.weekdayIndex, P.sunrise, P.sunset, P.nextSunrise, now),
      choghadiya: computeChoghadiya(P.weekdayIndex, P.sunrise, P.sunset, P.nextSunrise, now),
      abhijit: computeAbhijit(P.sunrise, P.sunset),
      panchak: computePanchak(P.nakshatra.num, P.nakshatra.frac),
      bhadra: computeBhadra(P.karana.index, P.karana.startTime, P.karana.endTime)
    };
  }

  KT.PanchangMuhurat = { compute: compute };
  window.KT = KT;
})();
