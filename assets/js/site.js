/* Shravan Chaudhari — site behaviour
   theme toggle · hover clips · lightbox · publication filters · BibTeX · active nav */
(function () {
    'use strict';

    var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var canHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
    var saveData = !!(navigator.connection && navigator.connection.saveData);

    function track(name, params) {
        if (typeof window.gtag === 'function') window.gtag('event', name, params || {});
    }

    /* ---------------- theme toggle ---------------- */
    var themeBtn = document.getElementById('theme-toggle');
    if (themeBtn) {
        var icon = themeBtn.querySelector('i');
        var setIcon = function () {
            var t = document.documentElement.getAttribute('data-theme');
            icon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
        };
        setIcon();
        themeBtn.addEventListener('click', function () {
            var t = document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
            document.documentElement.setAttribute('data-theme', t);
            try { localStorage.setItem('theme', t); } catch (e) {}
            setIcon();
        });
    }

    /* ---------------- hover clips / figure swaps ---------------- */
    function ensureHoverImg(media) {
        var img = media.querySelector('img.hover');
        if (img) return img;
        img = document.createElement('img');
        img.className = 'hover';
        img.alt = '';
        img.setAttribute('aria-hidden', 'true');
        img.decoding = 'async';
        img.addEventListener('load', function () {
            img.dataset.ready = '1';
            if (media.dataset.want === '1') media.classList.add('playing');
        });
        img.src = media.dataset.hover;
        media.insertBefore(img, media.querySelector('.venue-tag'));
        return img;
    }
    function play(media) {
        media.dataset.want = '1';
        var img = ensureHoverImg(media);
        if (img.dataset.ready === '1') media.classList.add('playing');
    }
    function stop(media) {
        media.dataset.want = '0';
        media.classList.remove('playing');
    }

    var hoverables = document.querySelectorAll('.pub-media[data-hover]');
    if (!reduceMotion) {
        if (canHover) {
            hoverables.forEach(function (m) {
                m.addEventListener('mouseenter', function () { play(m); });
                m.addEventListener('mouseleave', function () { stop(m); });
                m.addEventListener('focus', function () { play(m); });
                m.addEventListener('blur', function () { stop(m); });
            });
        } else if (!saveData && 'IntersectionObserver' in window) {
            // Touch screens: play clips (not static swaps) while they are mostly in view.
            var io = new IntersectionObserver(function (entries) {
                entries.forEach(function (en) {
                    if (en.isIntersecting && en.intersectionRatio >= 0.6) play(en.target);
                    else stop(en.target);
                });
            }, { threshold: [0, 0.6] });
            hoverables.forEach(function (m) {
                if (/clip\.webp$/.test(m.dataset.hover)) io.observe(m);
            });
        }
    }

    /* ---------------- lightbox ---------------- */
    var lb = document.getElementById('lightbox');
    var lbImg = lb.querySelector('.lb-img');
    var lbTitle = lb.querySelector('.lb-title');
    var lbCap = lb.querySelector('.lb-cap');
    var lbCount = lb.querySelector('.lb-count');
    var lbPrev = lb.querySelector('.lb-prev');
    var lbNext = lb.querySelector('.lb-next');
    var lbClose = lb.querySelector('.lb-close');
    var gallery = [], gIdx = 0, lastFocus = null;

    function renderLB() {
        var item = gallery[gIdx];
        lbImg.src = item.src;
        lbImg.alt = item.cap || '';
        lbCap.textContent = item.cap || '';
        lbCount.textContent = gallery.length > 1 ? (gIdx + 1) + ' / ' + gallery.length : '';
        lbPrev.hidden = lbNext.hidden = gallery.length < 2;
    }
    function openLB(media) {
        try { gallery = JSON.parse(media.dataset.gallery || '[]'); } catch (e) { gallery = []; }
        if (!gallery.length) return;
        var pub = media.closest('.pub');
        var title = pub ? pub.querySelector('.pub-title').textContent.trim() : '';
        lbTitle.textContent = title;
        gIdx = 0;
        renderLB();
        lastFocus = media;
        lb.hidden = false;
        document.body.style.overflow = 'hidden';
        lbClose.focus();
        track('figure_open', { paper_title: title.slice(0, 100) });
    }
    function closeLB() {
        lb.hidden = true;
        lbImg.removeAttribute('src');
        document.body.style.overflow = '';
        if (lastFocus) lastFocus.focus();
    }
    function step(d) {
        if (gallery.length < 2) return;
        gIdx = (gIdx + d + gallery.length) % gallery.length;
        renderLB();
    }

    document.querySelectorAll('.pub-media').forEach(function (m) {
        m.addEventListener('click', function () { openLB(m); });
    });
    lbClose.addEventListener('click', closeLB);
    lbPrev.addEventListener('click', function () { step(-1); });
    lbNext.addEventListener('click', function () { step(1); });
    lb.addEventListener('click', function (e) { if (e.target === lb) closeLB(); });
    document.addEventListener('keydown', function (e) {
        if (lb.hidden) return;
        if (e.key === 'Escape') closeLB();
        else if (e.key === 'ArrowLeft') step(-1);
        else if (e.key === 'ArrowRight') step(1);
        else if (e.key === 'Tab') {
            // keep focus inside the dialog
            var f = [lbClose, lbPrev, lbNext].filter(function (b) { return !b.hidden; });
            var i = f.indexOf(document.activeElement);
            e.preventDefault();
            f[(i + (e.shiftKey ? -1 : 1) + f.length) % f.length].focus();
        }
    });

    /* ---------------- publication filters ---------------- */
    var pubs = Array.prototype.slice.call(document.querySelectorAll('.pub'));
    var groups = document.querySelectorAll('.year-group');
    var chips = document.querySelectorAll('.chip');
    var status = document.querySelector('.filter-status');

    function tagsOf(p) { return (p.dataset.tags || '').split(/\s+/); }
    function countFor(f) {
        return f === 'all' ? pubs.length : pubs.filter(function (p) { return tagsOf(p).indexOf(f) !== -1; }).length;
    }
    chips.forEach(function (c) {
        var n = c.querySelector('.n');
        if (n) n.textContent = countFor(c.dataset.filter);
    });
    document.querySelectorAll('[data-count-for]').forEach(function (el) {
        var n = countFor(el.dataset.countFor);
        el.textContent = n + (n === 1 ? ' paper' : ' papers') + ' →';
    });

    function applyFilter(f) {
        var shown = 0;
        pubs.forEach(function (p) {
            var ok = f === 'all' || tagsOf(p).indexOf(f) !== -1;
            p.hidden = !ok;
            if (ok) shown++;
        });
        groups.forEach(function (g) {
            g.hidden = !g.querySelector('.pub:not([hidden])');
        });
        chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.filter === f)); });
        if (f === 'all') {
            status.textContent = '';
        } else {
            var label = document.querySelector('.chip[data-filter="' + f + '"]').firstChild.textContent.trim();
            status.innerHTML = '';
            status.appendChild(document.createTextNode('Showing ' + shown + ' of ' + pubs.length + ' papers in “' + label + '” · '));
            var clear = document.createElement('a');
            clear.href = '#publications';
            clear.textContent = 'show all';
            clear.addEventListener('click', function (e) { e.preventDefault(); applyFilter('all'); });
            status.appendChild(clear);
        }
    }
    chips.forEach(function (c) {
        c.addEventListener('click', function () {
            applyFilter(c.dataset.filter);
            track('pub_filter', { filter: c.dataset.filter, source: 'chip' });
        });
    });
    document.querySelectorAll('.theme[data-filter]').forEach(function (t) {
        t.addEventListener('click', function () {
            applyFilter(t.dataset.filter);
            track('pub_filter', { filter: t.dataset.filter, source: 'theme_card' });
            document.getElementById('publications').scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
        });
    });

    /* ---------------- BibTeX ---------------- */
    document.querySelectorAll('.bib-btn').forEach(function (btn) {
        btn.addEventListener('click', function () {
            var text = btn.closest('.pub-text');
            var pre = text.querySelector('pre.bib');
            var wrap = pre.parentElement.classList.contains('bib-wrap') ? pre.parentElement : null;
            if (!wrap) {
                wrap = document.createElement('div');
                wrap.className = 'bib-wrap';
                pre.parentNode.insertBefore(wrap, pre);
                wrap.appendChild(pre);
                var copy = document.createElement('button');
                copy.className = 'bib-copy';
                copy.type = 'button';
                copy.textContent = 'copy';
                copy.addEventListener('click', function () {
                    var done = function () { copy.textContent = 'copied'; setTimeout(function () { copy.textContent = 'copy'; }, 1500); };
                    if (navigator.clipboard && navigator.clipboard.writeText) {
                        navigator.clipboard.writeText(pre.textContent).then(done, function () {});
                    } else {
                        var r = document.createRange(); r.selectNodeContents(pre);
                        var s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
                        try { document.execCommand('copy'); done(); } catch (e) {}
                    }
                    track('bibtex_copy', { paper_title: text.querySelector('.pub-title').textContent.trim().slice(0, 100) });
                });
                wrap.appendChild(copy);
                wrap.hidden = true;
                pre.hidden = false;
            }
            var open = wrap.hidden;
            wrap.hidden = !open;
            btn.setAttribute('aria-expanded', String(open));
        });
    });

    /* ---------------- active nav link ---------------- */
    if ('IntersectionObserver' in window) {
        var links = {};
        document.querySelectorAll('.nav-links a[href^="#"]').forEach(function (a) { links[a.getAttribute('href').slice(1)] = a; });
        var spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (en) {
                var a = links[en.target.id];
                if (!a) return;
                if (en.isIntersecting) {
                    Object.keys(links).forEach(function (k) { links[k].classList.remove('active'); });
                    a.classList.add('active');
                }
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        Object.keys(links).forEach(function (id) {
            var el = document.getElementById(id);
            if (el) spy.observe(el);
        });
    }
})();
