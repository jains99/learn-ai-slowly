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

  function lessonCard(entry) {
    var done = lessonsDone.has(entry.id);
    return '<article class="card' + (done ? " done" : "") + '">' +
      '<p class="meta">' + esc(entry.stage) + " · " + entry.lesson.minutes + " min</p>" +
      "<h3>" + esc(entry.lesson.title) + "</h3>" +
      "<p>" + esc(entry.lesson.explanation) + "</p>" +
      '<p class="analogy"><strong>Think of it like this</strong>' + esc(entry.lesson.analogy) + "</p>" +
      '<p class="try"><strong>Try it</strong>' + esc(entry.lesson.tryIt) + "</p>" +
      '<label class="check-row"><input type="checkbox" data-lesson="' + entry.id + '"' +
      (done ? " checked" : "") + "> I finished this lesson</label>" +
      "</article>";
  }

  function wordOfTheDay() {
    var now = new Date();
    var dayNumber = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 86400000);
    return data.words[dayNumber % data.words.length];
  }

  function renderToday() {
    var next = null;
    for (var i = 0; i < allLessons.length; i++) {
      if (!lessonsDone.has(allLessons[i].id)) { next = allLessons[i]; break; }
    }
    var word = wordOfTheDay();
    var pct = Math.round((lessonsDone.size / allLessons.length) * 100);
    var html = "<h2>Today</h2>" +
      '<div class="card"><p class="progress-line">' + lessonsDone.size + " of " + allLessons.length +
      " lessons done · " + wordsKnown.size + " of " + data.words.length + " words known</p>" +
      '<div class="progress-bar"><div style="width:' + pct + '%"></div></div>' +
      "<p class=\"meta\">Small steps count. One lesson is enough for today.</p></div>";
    if (next) {
      html += "<h2>Your next lesson</h2>" + lessonCard(next);
    } else {
      html += '<div class="card"><h3>You finished the whole path 🎉</h3>' +
        "<p>Revisit any lesson in The Path, or keep learning new words.</p></div>";
    }
    html += "<h2>Word of the day</h2>" +
      '<article class="card"><span class="badge">' + esc(word.category) + "</span>" +
      "<h3>" + esc(word.term) + "</h3><p>" + esc(word.meaning) + "</p>" +
      '<p class="meta">Example: ' + esc(word.example) + "</p></article>";
    document.getElementById("view-today").innerHTML = html;
  }

  function renderPath() {
    var html = "<h2>The Path</h2><p class=\"meta\">6 stages, 24 short lessons. Go in order, at your own speed.</p>";
    data.stages.forEach(function (stage, s) {
      html += "<h2>" + esc(stage.name) + "</h2>";
      stage.lessons.forEach(function (lesson, l) {
        html += lessonCard({ id: "s" + s + "-l" + l, stage: stage.name, lesson: lesson });
      });
    });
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
        '" data-category="' + esc(c) + '">' + esc(c) + "</button>";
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
    var html = '<p class="meta">' + shown.length + " of " + data.words.length +
      " words · " + wordsKnown.size + " known</p>";
    if (!shown.length) {
      html += '<p class="empty">No words match. Try a shorter search.</p>';
    }
    shown.forEach(function (w) {
      var known = wordsKnown.has(w.term);
      html += '<article class="card' + (known ? " done" : "") + '">' +
        '<span class="badge">' + esc(w.category) + "</span>" +
        "<h3>" + esc(w.term) + "</h3><p>" + esc(w.meaning) + "</p>" +
        '<p class="meta">Example: ' + esc(w.example) + "</p>" +
        '<label class="check-row"><input type="checkbox" data-word="' + esc(w.term) + '"' +
        (known ? " checked" : "") + "> I know this word</label></article>";
    });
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
        esc(item.sourceName) + "</a></p></article>";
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
      tab.classList.toggle("active", tab.getAttribute("data-view") === name);
    });
    ["today", "path", "words", "latest"].forEach(function (view) {
      document.getElementById("view-" + view).hidden = view !== name;
    });
  }
  tabs.forEach(function (tab) {
    tab.addEventListener("click", function () { showView(tab.getAttribute("data-view")); });
  });

  // Progress checkboxes (event delegation, survives re-renders)
  document.addEventListener("change", function (event) {
    var el = event.target;
    if (el.matches("[data-lesson]")) {
      if (el.checked) lessonsDone.add(el.getAttribute("data-lesson"));
      else lessonsDone.delete(el.getAttribute("data-lesson"));
      saveSet(LESSON_KEY, lessonsDone);
      renderToday(); renderPath();
    } else if (el.matches("[data-word]")) {
      if (el.checked) wordsKnown.add(el.getAttribute("data-word"));
      else wordsKnown.delete(el.getAttribute("data-word"));
      saveSet(WORD_KEY, wordsKnown);
      renderToday(); renderWords();
    }
  });

  document.getElementById("word-search").addEventListener("input", renderWords);
  document.getElementById("word-filters").addEventListener("click", function (event) {
    var btn = event.target.closest("[data-category]");
    if (!btn) return;
    activeCategory = btn.getAttribute("data-category");
    renderWordFilters();
    renderWords();
  });

  renderAll();
  showView("today");
})();
