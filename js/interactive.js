(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Typing role animation
    const typed = document.getElementById('typed-role');
    const roles = [
        'Solar PV systems: 5 kW to 2 MW',
        'HV/LV Battery Energy Storage',
        'Power systems & grid stability',
        'IEEE MERCon 2025 author',
        'IEEE PES volunteer leader'
    ];
    if (typed) {
        if (reduceMotion) {
            typed.textContent = roles[0];
        } else {
            let r = 0, c = 0, deleting = false;
            (function type() {
                const word = roles[r];
                typed.textContent = word.slice(0, c);
                if (!deleting && c < word.length) { c++; setTimeout(type, 55); }
                else if (!deleting) { deleting = true; setTimeout(type, 1600); }
                else if (c > 0) { c--; setTimeout(type, 28); }
                else { deleting = false; r = (r + 1) % roles.length; setTimeout(type, 300); }
            })();
        }
    }

    // Animated stat counters (start once the preloader is gone)
    let counted = false;
    function runCounters() {
        if (counted || document.body.classList.contains('is-loading')) return;
        counted = true;
        document.querySelectorAll('[data-count]').forEach((el) => {
            const target = parseFloat(el.dataset.count);
            const decimals = parseInt(el.dataset.decimals || '0', 10);
            const suffix = el.dataset.suffix || '';
            if (reduceMotion) { el.textContent = target.toFixed(decimals) + suffix; return; }
            const t0 = performance.now();
            (function step(now) {
                const t = Math.min(1, (now - t0) / 1400);
                el.textContent = (target * (1 - Math.pow(1 - t, 3))).toFixed(decimals) + suffix;
                if (t < 1) requestAnimationFrame(step);
            })(t0);
        });
    }
    runCounters();
    new MutationObserver(runCounters).observe(document.body, { attributes: true, attributeFilter: ['class'] });

    // Click ripple
    if (!reduceMotion) {
        addEventListener('click', (e) => {
            const r = document.createElement('span');
            r.className = 'click-ripple';
            r.style.left = `${e.clientX}px`;
            r.style.top = `${e.clientY}px`;
            document.body.appendChild(r);
            setTimeout(() => r.remove(), 650);
        });
    }
})();
