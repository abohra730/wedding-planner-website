(function () {
  "use strict";

  var cfg = window.SITE_CONFIG || {};
  var doc = document.documentElement;
  doc.classList.remove("no-js");

  // Show clean addresses (/services, not /services.html; / for the home page)
  // when someone arrives through an old .html link.
  if (/\.html$/.test(location.pathname) && location.protocol !== "file:" && history.replaceState) {
    var cleanPath = location.pathname.replace(/(^|\/)index\.html$/, "$1").replace(/\.html$/, "");
    history.replaceState(null, "", cleanPath + location.search + location.hash);
  }

  function isSet(value) {
    return typeof value === "string" && value.trim() !== "" && !/^\[.*\]$/.test(value.trim());
  }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- Apply site settings ---------- */
  var textKeys = ["companyName", "plannerName", "email", "phone", "city", "monogram"];
  textKeys.forEach(function (key) {
    if (!cfg[key]) return;
    $all('[data-config="' + key + '"]').forEach(function (el) { el.textContent = cfg[key]; });
  });

  // Swap any "[Company Name]" / "[Planner Name]" / "[City, State]" left in the
  // page title and meta description.
  function fillTokens(str) {
    return str
      .replace(/\[Company Name\]/g, cfg.companyName || "[Company Name]")
      .replace(/\[Planner Name\]/g, cfg.plannerName || "[Planner Name]")
      .replace(/\[City, State\]/g, cfg.city || "[City, State]");
  }
  document.title = fillTokens(document.title);
  var metaDesc = document.querySelector('meta[name="description"]');
  if (metaDesc) metaDesc.setAttribute("content", fillTokens(metaDesc.getAttribute("content")));

  $all('[data-href="email"]').forEach(function (el) {
    if (isSet(cfg.email)) el.setAttribute("href", "mailto:" + cfg.email);
  });
  $all('[data-href="phone"]').forEach(function (el) {
    if (isSet(cfg.phone)) el.setAttribute("href", "tel:" + cfg.phone.replace(/[^\d+]/g, ""));
  });
  $all('[data-href="calendly"]').forEach(function (el) {
    if (isSet(cfg.calendlyUrl)) {
      el.setAttribute("href", cfg.calendlyUrl);
      el.setAttribute("target", "_blank");
      el.setAttribute("rel", "noopener");
    } else {
      // No Calendly link yet: send visitors to the contact page instead.
      el.setAttribute("href", "/contact#inquiry");
    }
  });
  ["instagram", "pinterest"].forEach(function (name) {
    var url = cfg[name + "Url"];
    $all('[data-href="' + name + '"]').forEach(function (el) {
      if (url) el.setAttribute("href", url); else el.hidden = true;
    });
  });

  if (isSet(cfg.logoSrc)) {
    $all(".brand__mark:not(.has-logo)").forEach(function (mark) {
      var img = new Image();
      img.alt = (cfg.companyName || "") + " logo";
      img.src = cfg.logoSrc;
      mark.textContent = "";
      mark.appendChild(img);
      mark.classList.add("has-logo");
    });
  }

  $all("[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Photos: show a real image once it exists ---------- */
  $all(".photo[data-src]").forEach(function (el) {
    // Use an absolute URL: a relative url() in a CSS variable resolves against
    // the stylesheet's folder, not the page.
    var src = new URL(el.getAttribute("data-src"), document.baseURI).href;
    var probe = new Image();
    probe.onload = function () {
      el.style.setProperty("--img", 'url("' + src + '")');
      el.classList.add("has-image");
    };
    probe.src = src;
  });

  /* ---------- Header ---------- */
  var header = document.querySelector(".site-header");
  function onScroll() { if (header) header.classList.toggle("is-scrolled", window.scrollY > 8); }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var toggle = document.querySelector(".nav__toggle");
  function setMenu(open) {
    document.body.classList.toggle("menu-open", open);
    if (toggle) {
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }
  }
  if (toggle) {
    toggle.addEventListener("click", function () { setMenu(!document.body.classList.contains("menu-open")); });
    $all(".nav__menu a").forEach(function (a) { a.addEventListener("click", function () { setMenu(false); }); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") setMenu(false); });
    window.addEventListener("resize", function () { if (window.innerWidth > 1080) setMenu(false); });
  }

  /* ---------- Reveal on scroll ---------- */
  // Fade in sections as they scroll into view. Anything already on screen at
  // load is left alone, and a timer un-hides everything as a safety net.
  if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    var pending = $all(".reveal").filter(function (el) {
      return el.getBoundingClientRect().top > window.innerHeight * 0.9;
    });
    var show = function (el) { el.classList.remove("will-reveal"); };
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) { show(entry.target); io.unobserve(entry.target); }
      });
    }, { rootMargin: "0px 0px -6% 0px", threshold: 0 });
    pending.forEach(function (el) { el.classList.add("will-reveal"); io.observe(el); });
    window.addEventListener("load", function () {
      setTimeout(function () {
        pending.forEach(function (el) {
          if (el.getBoundingClientRect().top < window.innerHeight) show(el);
        });
      }, 400);
    });
  }

  /* ---------- FAQ: keep one answer open at a time ---------- */
  $all(".faq details").forEach(function (d, _, list) {
    d.addEventListener("toggle", function () {
      if (d.open) list.forEach(function (other) { if (other !== d) other.open = false; });
    });
  });

  /* ---------- Portfolio filters ---------- */
  var filterButtons = $all(".filters button");
  filterButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var tag = btn.getAttribute("data-filter");
      filterButtons.forEach(function (b) { b.setAttribute("aria-pressed", String(b === btn)); });
      $all(".gallery .wedding-card").forEach(function (card) {
        var tags = (card.getAttribute("data-tags") || "").split(" ");
        card.classList.toggle("is-hidden", tag !== "all" && tags.indexOf(tag) === -1);
      });
    });
  });

  /* ---------- Autoplaying card videos ---------- */
  // Videos play muted on their own. Some browsers block autoplay until play()
  // is called, and visitors who ask for reduced motion see the still image.
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  $all("video.card-video").forEach(function (video) {
    video.muted = true;
    if (reduceMotion) { video.removeAttribute("autoplay"); video.pause(); return; }
    var attempt = video.play();
    if (attempt && attempt.catch) attempt.catch(function () {});
  });

  /* ---------- Portfolio pop-up gallery ---------- */
  // Cards with data-gallery="a.jpg, b.jpg" open their photos in a pop-up.
  var lightbox = document.getElementById("lightbox");
  if (lightbox && typeof lightbox.showModal === "function") {
    var lbImg = lightbox.querySelector(".lightbox__img");
    var lbTitle = lightbox.querySelector(".lightbox__title");
    var lbCount = lightbox.querySelector(".lightbox__count");
    var lbVideo = lightbox.querySelector(".lightbox__video");
    var navButtons = $all(".lightbox__nav", lightbox);
    var photos = [], current = 0, opener = null, cardVideo = null;

    // The pop-up shows either a photo gallery or a single video.
    var setMode = function (mode) {
      var isVideo = mode === "video";
      lbImg.hidden = isVideo;
      if (lbVideo) lbVideo.hidden = !isVideo;
      navButtons.forEach(function (b) { b.hidden = isVideo; });
      lbCount.hidden = isVideo;
    };

    var showPhoto = function (i) {
      if (!photos.length) return;
      current = (i + photos.length) % photos.length;
      lbImg.src = photos[current];
      lbImg.alt = lbTitle.textContent + ", photo " + (current + 1) + " of " + photos.length;
      lbCount.textContent = (current + 1) + " / " + photos.length;
      // Load the next photo early so paging feels instant.
      new Image().src = photos[(current + 1) % photos.length];
    };

    $all(".wedding-card[data-gallery]").forEach(function (card) {
      var btn = card.querySelector(".wedding-card__open");
      if (!btn) return;
      btn.addEventListener("click", function () {
        photos = card.getAttribute("data-gallery").split(",").map(function (s) { return s.trim(); }).filter(Boolean);
        if (!photos.length) return;
        lbTitle.textContent = (card.querySelector(".wedding-card__name") || {}).textContent || "";
        opener = btn;
        setMode("photos");
        showPhoto(0);
        lightbox.showModal();
      });
    });

    // Cards with data-video="clip.mp4" play the clip with sound in the pop-up.
    $all(".wedding-card[data-video]").forEach(function (card) {
      var btn = card.querySelector(".wedding-card__open");
      if (!btn || !lbVideo) return;
      btn.addEventListener("click", function () {
        photos = [];
        lbTitle.textContent = (card.querySelector(".wedding-card__name") || {}).textContent || "";
        opener = btn;
        cardVideo = card.querySelector("video.card-video");
        if (cardVideo) cardVideo.pause();
        setMode("video");
        lbVideo.src = card.getAttribute("data-video");
        lbVideo.setAttribute("aria-label", "Video: " + lbTitle.textContent);
        lightbox.showModal();
        lbVideo.muted = false;
        var attempt = lbVideo.play();
        if (attempt && attempt.catch) attempt.catch(function () {});
      });
    });

    lightbox.querySelector(".lightbox__close").addEventListener("click", function () { lightbox.close(); });
    lightbox.querySelector(".lightbox__nav--prev").addEventListener("click", function () { showPhoto(current - 1); });
    lightbox.querySelector(".lightbox__nav--next").addEventListener("click", function () { showPhoto(current + 1); });
    lightbox.addEventListener("click", function (e) {
      // Clicking the dark area around the photo closes the gallery.
      if (e.target === lightbox || e.target.classList.contains("lightbox__inner")) lightbox.close();
    });
    lightbox.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") showPhoto(current - 1);
      if (e.key === "ArrowRight") showPhoto(current + 1);
    });
    var touchX = null;
    lightbox.addEventListener("touchstart", function (e) { touchX = e.touches[0].clientX; }, { passive: true });
    lightbox.addEventListener("touchend", function (e) {
      if (touchX === null) return;
      var dx = e.changedTouches[0].clientX - touchX;
      if (Math.abs(dx) > 50 && photos.length) showPhoto(current + (dx < 0 ? 1 : -1));
      touchX = null;
    });
    lightbox.addEventListener("close", function () {
      lbImg.removeAttribute("src");
      if (lbVideo) { lbVideo.pause(); lbVideo.removeAttribute("src"); lbVideo.load(); }
      if (cardVideo && !reduceMotion) { var p = cardVideo.play(); if (p && p.catch) p.catch(function () {}); }
      cardVideo = null;
      if (opener) opener.focus();
    });
  }

  /* ---------- Contact page ---------- */
  var form = document.getElementById("inquiry-form");
  if (form) {
    // Pre-select a package when arriving from the pricing page (?package=full).
    var params = new URLSearchParams(window.location.search);
    var pkg = params.get("package");
    var serviceSelect = form.querySelector('[name="service"]');
    if (pkg && serviceSelect) {
      var match = serviceSelect.querySelector('option[data-key="' + pkg + '"]');
      if (match) serviceSelect.value = match.value;
    }

    var status = form.querySelector(".form__status");
    var submitBtn = form.querySelector('[type="submit"]');

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.querySelector('[name="_gotcha"]').value) return; // spam trap
      if (!form.checkValidity()) { form.reportValidity(); return; }

      var data = new FormData(form);
      data.delete("_gotcha");

      if (isSet(cfg.formEndpoint)) {
        submitBtn.disabled = true;
        status.textContent = "Sending…";
        fetch(cfg.formEndpoint, { method: "POST", body: data, headers: { Accept: "application/json" } })
          .then(function (res) {
            if (!res.ok) throw new Error("Request failed");
            form.reset();
            status.textContent = "Thank you! Your inquiry is on its way. We’ll be in touch within 48 hours.";
          })
          .catch(function () {
            status.textContent = "Something went wrong. Please email us directly at " + (cfg.email || "") + ".";
          })
          .then(function () { submitBtn.disabled = false; });
        return;
      }

      // No form service configured: open the visitor's email app with the answers.
      var lines = [];
      data.forEach(function (value, key) {
        var label = form.querySelector('[name="' + key + '"]');
        var name = label && label.id ? (form.querySelector('label[for="' + label.id + '"]') || {}).textContent : key;
        if (value) lines.push((name || key).replace(/\s*\*$/, "") + ": " + value);
      });
      var subject = "Wedding inquiry from " + (data.get("name") || "a couple");
      var to = isSet(cfg.email) ? cfg.email : "";
      window.location.href = "mailto:" + to + "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(lines.join("\n"));
      status.textContent = "Your email app should open with your details. If it doesn’t, email us at " + (cfg.email || "") + ".";
    });
  }

  // Inline Calendly scheduler (only once a real link is set).
  var embed = document.getElementById("calendly-embed");
  if (embed && isSet(cfg.calendlyUrl)) {
    embed.classList.add("calendly-inline-widget", "calendly-embed");
    embed.setAttribute("data-url", cfg.calendlyUrl + (cfg.calendlyUrl.indexOf("?") > -1 ? "&" : "?") + "hide_gdpr_banner=1&background_color=fbf9f4&primary_color=3e5340");
    embed.hidden = false;
    var s = document.createElement("script");
    s.src = "https://assets.calendly.com/assets/external/widget.js";
    s.async = true;
    document.body.appendChild(s);
  }
})();
