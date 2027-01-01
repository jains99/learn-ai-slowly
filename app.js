(function () {
  "use strict";
  var data = window.LEARNING_DATA;
  var LESSON_KEY = "learn-ai-slowly:lessons-done";
  var WORD_KEY = "learn-ai-slowly:words-known";

  function loadSet(key) {
    try {
      var raw = localStorage.getItem(key);
      return new Set(raw ? JSON.parse(raw) : []);
    } catch (e) {
      return new Set();
    }
  }
  function saveSet(key, set) {
    try {
      localStorage.setItem(key, JSON.stringify(Array.from(set)));
    } catch (e) { /* storage unavailable; progress just won't persist */ }
  }

  var lessonsDone = loadSet(LESSON_KEY);
  var wordsKnown = loadSet(WORD_KEY);
  // Lesson being browsed on Today; null means "follow the next unfinished lesson".
  var viewedIndex = null;

  // Flatten lessons with stable ids.
  var allLessons = [];
  data.stages.forEach(function (stage, s) {
    stage.lessons.forEach(function (lesson, l) {
      allLessons.push({ id: "s" + s + "-l" + l, stage: stage.name, lesson: lesson });
    });
  });

  function esc(text) {
    return String(text)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }

  function lessonCard(entry, index) {
    var done = lessonsDone.has(entry.id);
    var position = typeof index === "number"
      ? "Lesson " + (index + 1) + " of " + allLessons.length + " · " : "";
    return '<article class="card' + (done ? " done" : "") + '">' +
      '<p class="meta">' + position + esc(entry.stage) + " · " + entry.lesson.minutes + " min</p>" +
      "<h3>" + esc(entry.lesson.title) + "</h3>" +
      "<p>" + esc(entry.lesson.explanation) + "</p>" +
      '<p class="analogy"><strong>Think of it like this</strong>' + esc(entry.lesson.analogy) + "</p>" +
      '<p class="try"><strong>Try it</strong>' + esc(entry.lesson.tryIt) + "</p>" +
      '<label class="check-row"><input type="checkbox" data-lesson="' + entry.id + '"' +
      ' aria-label="I finished this lesson: ' + esc(entry.lesson.title) + '"' +
      (done ? " checked" : "") + "> I finished this lesson</label>" +
      "</article>";
  }

  function wordOfTheDay() {
    var now = new Date();
    var dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return data.words[dayNumber % data.words.length];
  }

  function nextLessonIndex() {
    for (var i = 0; i < allLessons.length; i++) {
      if (!lessonsDone.has(allLessons[i].id)) return i;
    }
    return -1;
  }

  function renderToday() {
    var nextIndex = nextLessonIndex();
    var index = viewedIndex === null
      ? (nextIndex === -1 ? allLessons.length - 1 : nextIndex)
      : Math.min(Math.max(viewedIndex, 0), allLessons.length - 1);
    var word = wordOfTheDay();
    var pct = Math.round((lessonsDone.size / allLessons.length) * 100);
    var html = "<h2>Today</h2>" +
      '<div class="card"><p class="progress-line">' + lessonsDone.size + " of " + allLessons.length +
      " lessons done · " + wordsKnown.size + " of " + data.words.length + " words known</p>" +
      '<div class="progress-bar" role="progressbar" aria-label="Lessons done"' +
      ' aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"' +
      ' aria-valuetext="' + lessonsDone.size + " of " + allLessons.length + ' lessons done">' +
      '<div style="width:' + pct + '%"></div></div>' +
      "<p class=\"meta\">Small steps count. One lesson is enough for today.</p></div>";
    if (nextIndex === -1) {
      html += '<div class="card"><h3>You finished the whole path 🎉</h3>' +
        "<p>Revisit any lesson below or in The Path, or keep learning new words.</p></div>";
    }
    html += '<div id="today-lesson"><h2 id="today-lesson-heading" tabindex="-1">' +
      (index === nextIndex ? "Your next lesson" : "Lesson " + (index + 1) + " of " + allLessons.length) +
      "</h2>" + lessonCard(allLessons[index], index) +
      '<nav class="lesson-nav" aria-label="Lesson navigation">' +
      '<button type="button" class="nav-btn" data-nav="-1"' +
      (index === 0 ? " disabled"
        : ' aria-label="Previous lesson: Lesson ' + index + ": " +
          esc(allLessons[index - 1].lesson.title) + '"') +
      ">← Previous</button>" +
      '<button type="button" class="nav-btn nav-next" data-nav="1"' +
      (index === allLessons.length - 1 ? " disabled"
        : ' aria-label="Next lesson: Lesson ' + (index + 2) + ": " +
          esc(allLessons[index + 1].lesson.title) + '"') +
      ">Next →</button></nav>" +
      (nextIndex !== -1 && index !== nextIndex
        ? '<button type="button" class="back-next" data-back-next="1">' +
          "↩ Back to my next step (Lesson " + (nextIndex + 1) + ")</button>"
        : "") +
      "</div>";
    var wordKnown = wordsKnown.has(word.term);
    html += "<h2>Word of the day</h2>" +
      '<article class="card' + (wordKnown ? " done" : "") + '"><span class="badge">' +
      esc(word.category) + "</span>" +
      "<h3>" + esc(word.term) + "</h3><p>" + esc(word.meaning) + "</p>" +
      '<p class="meta">Example: ' + esc(word.example) + "</p>" +
      '<label class="check-row"><input type="checkbox" data-word="' + esc(word.term) + '"' +
      ' aria-label="I know this word: ' + esc(word.term) + '"' +
      (wordKnown ? " checked" : "") + "> I know this word</label></article>";
    document.getElementById("view-today").innerHTML = html;
  }

  // Long lists (24 lessons, 36 words) end far from the tabs/search at the
  // top, especially on a phone. One clear way back.
  function backToTopButton() {
    return '<button type="button" class="back-to-top" data-back-top="1">' +
      "↑ Back to top</button>";
  }

  function renderPath() {
    var html = "<h2>The Path</h2><p class=\"meta\">6 stages, 24 short lessons. Go in order, at your own speed.</p>";
    var offset = 0;
    data.stages.forEach(function (stage, s) {
      html += "<h2>" + esc(stage.name) + "</h2>";
      stage.lessons.forEach(function (lesson, l) {
        html += lessonCard({ id: "s" + s + "-l" + l, stage: stage.name, lesson: lesson }, offset + l);
      });
      offset += stage.lessons.length;
    });
    html += backToTopButton();
    document.getElementById("view-path").innerHTML = html;
  }

  var activeCategory = "All";
  function renderWordFilters() {
    var cats = ["All"];
    data.words.forEach(function (w) {
      if (cats.indexOf(w.category) === -1) cats.push(w.category);
    });
    document.getElementById("word-filters").innerHTML = cats.map(function (c) {
      return '<button type="button" class="filter-btn' + (c === activeCategory ? " active" : "") +
        '" data-category="' + esc(c) + '" aria-pressed="' +
        (c === activeCategory ? "true" : "false") + '">' + esc(c) + "</button>";
    }).join("");
  }

  function renderWords() {
    var query = document.getElementById("word-search").value.trim().toLowerCase();
    var shown = data.words.filter(function (w) {
      var inCategory = activeCategory === "All" || w.category === activeCategory;
      var inQuery = !query ||
        w.term.toLowerCase().indexOf(query) !== -1 ||
        w.meaning.toLowerCase().indexOf(query) !== -1;
      return inCategory && inQuery;
    });
    // Persistent live region: update its text in place so screen readers
    // announce the new count when search or filter changes.
    document.getElementById("words-count").textContent =
      shown.length + " of " + data.words.length +
      " words · " + wordsKnown.size + " known";
    var html = "";
    if (!shown.length) {
      html += '<p class="empty">No words match. Try a shorter search.</p>' +
        '<button type="button" class="clear-words" data-clear-words="1">' +
        "Show all words</button>";
    }
    shown.forEach(function (w) {
      var known = wordsKnown.has(w.term);
      html += '<article class="card' + (known ? " done" : "") + '">' +
        '<span class="badge">' + esc(w.category) + "</span>" +
        "<h3>" + esc(w.term) + "</h3><p>" + esc(w.meaning) + "</p>" +
        '<p class="meta">Example: ' + esc(w.example) + "</p>" +
        '<label class="check-row"><input type="checkbox" data-word="' + esc(w.term) + '"' +
        ' aria-label="I know this word: ' + esc(w.term) + '"' +
        (known ? " checked" : "") + "> I know this word</label></article>";
    });
    if (shown.length) html += backToTopButton();
    document.getElementById("words-list").innerHTML = html;
  }

  function renderLatest() {
    var html = "<h2>Latest</h2>" +
      '<p class="meta">Snapshot from ' + esc(data.latestSnapshotDate) +
      " — updated daily.</p>";
    data.latest.forEach(function (item) {
      html += '<article class="card"><span class="badge">' + esc(item.category) + "</span>" +
        "<h3>" + esc(item.headline) + "</h3><p>" + esc(item.what) + "</p>" +
        '<p class="why"><strong>Why it matters</strong>' + esc(item.why) + "</p>" +
        '<p class="word-note"><strong>One word: ' + esc(item.word) + "</strong>" + esc(item.wordMeaning) + "</p>" +
        '<p class="meta">Source: <a href="' + esc(item.sourceUrl) + '" target="_blank" rel="noopener">' +
        esc(item.sourceName) + ' <span class="visually-hidden">(opens in new tab)</span></a></p></article>';
    });
    document.getElementById("view-latest").innerHTML = html;
  }

  function renderAll() {
    renderToday();
    renderPath();
    renderWordFilters();
    renderWords();
    renderLatest();
  }

  // Tabs
  var tabs = document.querySelectorAll(".tab");
  function showView(name) {
    tabs.forEach(function (tab) {
      var isActive = tab.getAttribute("data-view") === name;
      tab.classList.toggle("active", isActive);
      if (isActive) tab.setAttribute("aria-current", "page");
      else tab.removeAttribute("aria-current");
    });
    ["today", "path", "words", "latest"].forEach(function (view) {
      document.getElementById("view-" + view).hidden = view !== name;
    });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { showView(tab.getAttribute("data-view")); });
  });

  // Re-rendering replaces the checkbox that was just toggled, which drops
  // keyboard focus to the page body. Put focus back on the same checkbox
  // in the visible view (the same lesson also exists in the hidden view).
  function focusCheckbox(attr, value) {
    var inputs = document.querySelectorAll("input[" + attr + "]");
    for (var i = 0; i < inputs.length; i++) {
      if (inputs[i].getAttribute(attr) === value && inputs[i].offsetParent !== null) {
        inputs[i].focus({ preventScroll: true });
        return true;
      }
    }
    return false;
  }

  // Progress checkboxes (event delegation, survives re-renders)
  document.addEventListener("change", function (event) {
    var el = event.target;
    // Only keyboard toggles need focus restored; a mouse/touch tap should
    // not suddenly gain a focus ring.
    var restoreFocus = !!(el.matches && el.matches(":focus-visible"));
    if (el.matches("[data-lesson]")) {
      var lessonId = el.getAttribute("data-lesson");
      var wasNext = nextLessonIndex() !== -1 &&
        allLessons[nextLessonIndex()].id === lessonId;
      if (el.checked) lessonsDone.add(lessonId);
      else lessonsDone.delete(lessonId);
      // Finishing the next lesson moves Today on to the following one.
      if (el.checked && wasNext) viewedIndex = null;
      saveSet(LESSON_KEY, lessonsDone);
      renderToday(); renderPath();
      // If Today advanced, that checkbox is no longer visible there, so
      // land on the new lesson heading instead (as Previous/Next does).
      if (restoreFocus && !focusCheckbox("data-lesson", lessonId)) {
        focusLessonHeading();
      }
    } else if (el.matches("[data-word]")) {
      var term = el.getAttribute("data-word");
      if (el.checked) wordsKnown.add(term);
      else wordsKnown.delete(term);
      saveSet(WORD_KEY, wordsKnown);
      renderToday(); renderWords();
      if (restoreFocus) focusCheckbox("data-word", term);
    }
  });

  // After browsing, move focus to the lesson heading so keyboard and
  // screen-reader users start at the top of the new lesson, and respect
  // reduced-motion settings instead of always smooth-scrolling.
  function focusLessonHeading() {
    var heading = document.getElementById("today-lesson-heading");
    if (!heading) return;
    var reduceMotion = window.matchMedia &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
  }

  // Previous / Next lesson buttons (browsing only; progress is untouched)
  document.addEventListener("click", function (event) {
    var topBtn = event.target.closest("[data-back-top]");
    if (topBtn) {
      var reduceMotion = window.matchMedia &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
      // Keyboard users land on the active tab at the top; a touch tap
      // just scrolls, with no focus ring appearing.
      if (topBtn.matches && topBtn.matches(":focus-visible")) {
        var activeTab = document.querySelector(".tab.active");
        if (activeTab) activeTab.focus({ preventScroll: true });
      }
      return;
    }
    var clearBtn = event.target.closest("[data-clear-words]");
    if (clearBtn) {
      // Keyboard users land back in the search box; a touch tap should
      // not suddenly open the on-screen keyboard.
      var refocusSearch = !!(clearBtn.matches &&
        clearBtn.matches(":focus-visible"));
      document.getElementById("word-search").value = "";
      activeCategory = "All";
      renderWordFilters();
      renderWords();
      if (refocusSearch) {
        document.getElementById("word-search").focus({ preventScroll: true });
      }
      return;
    }
    if (event.target.closest("[data-back-next]")) {
      viewedIndex = null;
      renderToday();
      focusLessonHeading();
      return;
    }
    var btn = event.target.closest("[data-nav]");
    if (!btn || btn.disabled) return;
    var nextIndex = nextLessonIndex();
    var current = viewedIndex === null
      ? (nextIndex === -1 ? allLessons.length - 1 : nextIndex)
      : viewedIndex;
    viewedIndex = Math.min(Math.max(current + Number(btn.getAttribute("data-nav")), 0),
      allLessons.length - 1);
    renderToday();
    focusLessonHeading();
  });

  document.getElementById("word-search").addEventListener("input", renderWords);
  document.getElementById("word-filters").addEventListener("click", function (event) {
    var btn = event.target.closest("[data-category]");
    if (!btn) return;
    // Re-rendering the chips replaces the one just activated, which drops
    // keyboard focus. Put focus back on the same chip, but only for
    // keyboard use so a mouse/touch tap gains no focus ring.
    var restoreFocus = !!(btn.matches && btn.matches(":focus-visible"));
    activeCategory = btn.getAttribute("data-category");
    renderWordFilters();
    renderWords();
    if (restoreFocus) {
      var chips = document.querySelectorAll("#word-filters [data-category]");
      for (var i = 0; i < chips.length; i++) {
        if (chips[i].getAttribute("data-category") === activeCategory) {
          chips[i].focus({ preventScroll: true });
          break;
        }
      }
    }
  });

  renderAll();
  showView("today");
})();
