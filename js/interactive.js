(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    // Helper toast (uses existing #toast-3d)
    function showToast(msg) {
        const toast = document.getElementById('toast-3d');
        if (!toast) return;
        toast.textContent = msg;
        toast.classList.add('is-shown');
        clearTimeout(showToast._t);
        showToast._t = setTimeout(() => toast.classList.remove('is-shown'), 2000);
    }

    // 1. Typing role animation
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

    // 2. Animated stat counters (start once the preloader is gone)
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

    // 3. Click ripple
    if (!reduceMotion) {
        addEventListener('click', (e) => {
            if (e.target.closest('.cmd-palette-panel')) return;
            const r = document.createElement('span');
            r.className = 'click-ripple';
            r.style.left = `${e.clientX}px`;
            r.style.top = `${e.clientY}px`;
            document.body.appendChild(r);
            setTimeout(() => r.remove(), 650);
        });
    }

    // 4. Smooth Spring-Damped 3D Camera Parallax (Desktop)
    let parallaxEnabled = !reduceMotion && !isCoarsePointer;
    let targetPX = 0, targetPY = 0, curPX = 0, curPY = 0;
    const shapesLayer = document.getElementById('shapes-3d-layer');

    if (!reduceMotion && !isCoarsePointer) {
        addEventListener('mousemove', (e) => {
            targetPX = (e.clientX / window.innerWidth - 0.5) * 2;
            targetPY = (e.clientY / window.innerHeight - 0.5) * 2;
        }, { passive: true });

        (function parallaxLoop() {
            curPX += (targetPX - curPX) * 0.08;
            curPY += (targetPY - curPY) * 0.08;

            if (parallaxEnabled && shapesLayer) {
                shapesLayer.style.transform = `translate3d(${(-curPX * 18).toFixed(1)}px, ${(-curPY * 14).toFixed(1)}px, 0)`;
            } else if (shapesLayer) {
                shapesLayer.style.transform = '';
            }
            requestAnimationFrame(parallaxLoop);
        })();
    }

    // 5. 3D Warp Speed Mode
    function toggleWarp() {
        const active = document.body.classList.toggle('warp-mode');
        showToast(active ? '3D Warp Speed: ON' : '3D Warp Speed: OFF');
    }

    function toggleParallax() {
        parallaxEnabled = !parallaxEnabled;
        showToast(parallaxEnabled ? '3D Camera Parallax: ON' : '3D Camera Parallax: OFF');
    }

    // 6. 3D Command Palette (Ctrl+K / Cmd+K / HUD button)
    const palette = document.getElementById('cmd-palette');
    const paletteInput = document.getElementById('cmd-palette-input');
    const paletteBtn = document.getElementById('btn-cmd-palette');
    const cmdItems = Array.from(document.querySelectorAll('#cmd-palette-list .cmd-item'));

    function openPalette() {
        if (!palette) return;
        palette.hidden = false;
        if (paletteInput) {
            paletteInput.value = '';
            filterCommands('');
            setTimeout(() => paletteInput.focus(), 30);
        }
    }

    function closePalette() {
        if (!palette) return;
        palette.hidden = true;
    }

    function filterCommands(query) {
        const q = query.trim().toLowerCase();
        cmdItems.forEach((item) => {
            const text = item.textContent.toLowerCase();
            item.style.display = text.includes(q) ? 'flex' : 'none';
        });
    }

    function runCommand(item) {
        const action = item.dataset.action;
        closePalette();
        if (action === 'slide') {
            const link = document.querySelector(`.nav-3d-dock a[href="#${item.dataset.target}"]`);
            if (link) link.click();
        } else if (action === 'warp') {
            toggleWarp();
        } else if (action === 'parallax') {
            toggleParallax();
        } else if (action === 'copy-email') {
            if (navigator.clipboard) {
                navigator.clipboard.writeText('shakirwazeer10@gmail.com').then(() => showToast('Copied shakirwazeer10@gmail.com'));
            }
        }
    }

    if (paletteBtn) paletteBtn.addEventListener('click', openPalette);
    if (palette) {
        palette.addEventListener('click', (e) => {
            if (e.target === palette) closePalette();
        });
    }
    if (paletteInput) {
        paletteInput.addEventListener('input', (e) => filterCommands(e.target.value));
        paletteInput.addEventListener('keydown', (e) => {
            if (e.key === 'Enter') {
                const firstVisible = cmdItems.find((i) => i.style.display !== 'none');
                if (firstVisible) runCommand(firstVisible);
            }
        });
    }
    cmdItems.forEach((item) => item.addEventListener('click', () => runCommand(item)));

    addEventListener('keydown', (e) => {
        if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
            e.preventDefault();
            palette && palette.hidden ? openPalette() : closePalette();
            return;
        }
        if (e.key === 'Escape' && palette && !palette.hidden) {
            closePalette();
            return;
        }
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key.toLowerCase() === 'w' && !e.ctrlKey && !e.metaKey) toggleWarp();
        if (e.key.toLowerCase() === 'p' && !e.ctrlKey && !e.metaKey) toggleParallax();
    });
})();

// 7. Mobile Gyroscope 3D Parallax & Touch-Swipe 3D Bend
(() => {
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;
    if (reduceMotion || !isCoarsePointer) return;

    const shapesLayer = document.getElementById('shapes-3d-layer');
    let gx = 0, gy = 0, cgx = 0, cgy = 0;

    if ('DeviceOrientationEvent' in window) {
        window.addEventListener('deviceorientation', (e) => {
            if (e.gamma === null || e.beta === null) return;
            gx = Math.max(-1, Math.min(1, e.gamma / 30));
            gy = Math.max(-1, Math.min(1, (e.beta - 45) / 30));
        }, { passive: true });

        (function gyroLoop() {
            cgx += (gx - cgx) * 0.08;
            cgy += (gy - cgy) * 0.08;
            if (shapesLayer) {
                shapesLayer.style.transform = `translate3d(${(cgx * 20).toFixed(1)}px, ${(cgy * 16).toFixed(1)}px, 0) rotateY(${(cgx * 6).toFixed(1)}deg) rotateX(${(-cgy * 6).toFixed(1)}deg)`;
            }
            requestAnimationFrame(gyroLoop);
        })();
    }

    // Real-time 3D perspective bend while swiping vertically on mobile
    let swipeStartY = null;
    window.addEventListener('touchstart', (e) => {
        if (e.target.closest('.cube-stage')) return;
        swipeStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchmove', (e) => {
        if (swipeStartY === null) return;
        const activeSlide = document.querySelector('.slide-3d.is-active');
        if (!activeSlide) return;
        const dy = e.touches[0].clientY - swipeStartY;
        const clamped = Math.max(-90, Math.min(90, dy));
        const tiltX = (clamped / 90) * 6;
        activeSlide.style.transform = `perspective(1400px) rotateX(${tiltX.toFixed(2)}deg) translateZ(${(-Math.abs(clamped) * 0.25).toFixed(1)}px)`;
    }, { passive: true });

    const resetSwipeBend = () => {
        swipeStartY = null;
        const activeSlide = document.querySelector('.slide-3d.is-active');
        if (activeSlide) activeSlide.style.transform = '';
    };
    window.addEventListener('touchend', resetSwipeBend, { passive: true });
    window.addEventListener('touchcancel', resetSwipeBend, { passive: true });
})();
