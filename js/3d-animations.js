(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    // Helper: Toast Notification
    const toastEl = document.getElementById('toast-3d');
    let toastTimer = null;
    function showToast(message) {
        if (!toastEl) return;
        toastEl.textContent = message;
        toastEl.classList.add('is-shown');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('is-shown'), 2200);
    }

    function copyText(text, label) {
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(text).then(() => {
                showToast(`Copied ${label}: ${text}`);
            }).catch(() => showToast(text));
        } else {
            showToast(text);
        }
    }

    // ==========================================
    // 0. 3D Onboarding Preloader
    // ==========================================
    const preloader = document.getElementById('preloader-3d');
    const barFill = document.getElementById('loader-bar-fill');
    const percentText = document.getElementById('loader-percent');

    if (preloader && barFill && percentText) {
        let progress = 0;
        const tick = setInterval(() => {
            progress += Math.floor(Math.random() * 18) + 12;
            if (progress >= 100) {
                progress = 100;
                clearInterval(tick);
                barFill.style.width = '100%';
                percentText.textContent = '100%';
                setTimeout(() => {
                    preloader.classList.add('is-done');
                    document.body.classList.remove('is-loading');
                }, 220);
            } else {
                barFill.style.width = `${progress}%`;
                percentText.textContent = `${progress}%`;
            }
        }, 45);
    }

    // ==========================================
    // 1. 3D Perspective Grid + Starfield Canvas
    // ==========================================
    const canvas = document.getElementById('bg-3d-canvas');
    let warpBoost = 0;

    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = 0;
        let height = 0;
        let dpr = Math.min(window.devicePixelRatio || 1, 2);

        function resizeCanvas() {
            width = window.innerWidth;
            height = window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 2);
            canvas.width = Math.floor(width * dpr);
            canvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        }
        resizeCanvas();
        window.addEventListener('resize', resizeCanvas);

        const starCount = width < 640 ? 75 : 150;
        const stars = Array.from({ length: starCount }, () => ({
            x: (Math.random() - 0.5) * width * 2.2,
            y: (Math.random() - 0.5) * height * 2.2,
            z: Math.random() * 1200 + 80,
            size: Math.random() * 1.9 + 0.7
        }));

        let targetMouseX = 0;
        let targetMouseY = 0;
        let mouseX = 0;
        let mouseY = 0;
        let gridOffset = 0;

        window.addEventListener('mousemove', (e) => {
            targetMouseX = (e.clientX / width - 0.5) * 70;
            targetMouseY = (e.clientY / height - 0.5) * 70;
        }, { passive: true });

        function getAccentRGB() {
            if (window.TimeColor && window.TimeColor.accentRgb) {
                return window.TimeColor.accentRgb;
            }
            return '56, 189, 248';
        }

        function drawPerspectiveGrid(rgb, cx, horizonY) {
            const cols = width < 640 ? 10 : 18;
            const rows = 10;
            const gridDepth = 900;
            const fov = 340;
            const floorY = height * 0.42;

            ctx.lineWidth = 1;

            // Longitudinal lines
            for (let i = -cols; i <= cols; i++) {
                const xWorld = i * 110 - mouseX * 3.5;
                const zNear = 90;
                const zFar = gridDepth;

                const sx1 = cx + (xWorld * fov) / zNear;
                const sy1 = horizonY + (floorY * fov) / zNear;
                const sx2 = cx + (xWorld * fov) / zFar;
                const sy2 = horizonY + (floorY * fov) / zFar;

                const distFade = Math.max(0.03, 0.14 - Math.abs(i) * 0.007);
                ctx.strokeStyle = `rgba(${rgb}, ${distFade})`;
                ctx.beginPath();
                ctx.moveTo(sx1, sy1);
                ctx.lineTo(sx2, sy2);
                ctx.stroke();
            }

            // Transverse lines moving toward viewer
            for (let r = 0; r < rows; r++) {
                const z = ((r * (gridDepth / rows) - gridOffset) % gridDepth + gridDepth) % gridDepth + 90;
                const scale = fov / z;
                const yScreen = horizonY + floorY * scale;
                const halfSpan = cols * 110 * scale;
                const alpha = Math.min(0.18, (1 - z / (gridDepth + 90)) * 0.22);

                ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
                ctx.beginPath();
                ctx.moveTo(cx - halfSpan - mouseX * 3.5 * scale, yScreen);
                ctx.lineTo(cx + halfSpan - mouseX * 3.5 * scale, yScreen);
                ctx.stroke();
            }
        }

        function render3DField() {
            ctx.clearRect(0, 0, width, height);

            mouseX += (targetMouseX - mouseX) * 0.06;
            mouseY += (targetMouseY - mouseY) * 0.06;
            warpBoost *= 0.92;

            const rgb = getAccentRGB();
            const cx = width / 2;
            const cy = height / 2;
            const horizonY = height * 0.56 - mouseY * 0.6;
            const focalLength = 420;
            const speed = (prefersReducedMotion ? 0.35 : 2.1) + warpBoost * 24;

            gridOffset = (gridOffset + speed * 0.85) % 900;
            drawPerspectiveGrid(rgb, cx, horizonY);

            const projected = [];

            for (const s of stars) {
                const prevZ = s.z;
                s.z -= speed;
                if (s.z <= 2) {
                    s.z = 1200;
                    s.x = (Math.random() - 0.5) * width * 2.2;
                    s.y = (Math.random() - 0.5) * height * 2.2;
                    continue;
                }

                const scale = focalLength / s.z;
                const px = cx + (s.x - mouseX * 4.2) * scale;
                const py = cy + (s.y - mouseY * 4.2) * scale;

                if (px >= -20 && px <= width + 20 && py >= -20 && py <= height + 20) {
                    const alpha = Math.min(0.88, (1200 - s.z) / 900) * 0.8;

                    if (warpBoost > 0.15) {
                        const prevScale = focalLength / prevZ;
                        const ppx = cx + (s.x - mouseX * 4.2) * prevScale;
                        const ppy = cy + (s.y - mouseY * 4.2) * prevScale;
                        ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.7})`;
                        ctx.lineWidth = Math.max(0.8, s.size * scale * 0.7);
                        ctx.beginPath();
                        ctx.moveTo(ppx, ppy);
                        ctx.lineTo(px, py);
                        ctx.stroke();
                    }

                    ctx.fillStyle = `rgba(${rgb}, ${alpha})`;
                    ctx.beginPath();
                    ctx.arc(px, py, Math.max(0.6, s.size * scale), 0, Math.PI * 2);
                    ctx.fill();

                    if (s.z < 520 && projected.length < 36) {
                        projected.push({ x: px, y: py, alpha });
                    }
                }
            }

            // Constellation energy links between nearby foreground nodes
            const maxDist = width < 640 ? 95 : 135;
            ctx.lineWidth = 0.8;
            for (let i = 0; i < projected.length; i++) {
                for (let j = i + 1; j < projected.length; j++) {
                    const dx = projected[i].x - projected[j].x;
                    const dy = projected[i].y - projected[j].y;
                    const dist = Math.hypot(dx, dy);
                    if (dist < maxDist) {
                        const linkAlpha = (1 - dist / maxDist) * 0.22;
                        ctx.strokeStyle = `rgba(${rgb}, ${linkAlpha})`;
                        ctx.beginPath();
                        ctx.moveTo(projected[i].x, projected[i].y);
                        ctx.lineTo(projected[j].x, projected[j].y);
                        ctx.stroke();
                    }
                }
            }

            requestAnimationFrame(render3DField);
        }

        render3DField();
    }

    // ==========================================
    // 2. Ambient Cursor Spotlight & Magnetic Buttons
    // ==========================================
    const cursorGlow = document.getElementById('cursor-glow');
    if (cursorGlow && !isCoarsePointer) {
        window.addEventListener('mousemove', (e) => {
            cursorGlow.style.left = `${e.clientX}px`;
            cursorGlow.style.top = `${e.clientY}px`;
        }, { passive: true });
    }

    if (!isCoarsePointer && !prefersReducedMotion) {
        document.querySelectorAll('.magnetic-btn').forEach((btn) => {
            btn.addEventListener('mousemove', (e) => {
                const rect = btn.getBoundingClientRect();
                const dx = (e.clientX - (rect.left + rect.width / 2)) * 0.22;
                const dy = (e.clientY - (rect.top + rect.height / 2)) * 0.22;
                btn.style.transform = `translate3d(${dx}px, ${dy}px, 16px)`;
            });
            btn.addEventListener('mouseleave', () => {
                btn.style.transform = '';
            });
        });
    }

    // ==========================================
    // 3. Interactive Drag-to-Rotate & Tap-to-Inspect 3D Skills Cube
    // ==========================================
    const cube = document.getElementById('interactive-cube');
    const cubeStage = document.getElementById('cube-stage');
    const cubeReadout = document.getElementById('cube-readout');
    const cubePills = Array.from(document.querySelectorAll('#cube-quick-pills .cube-pill'));

    const faceOrientations = {
        front:  { x: -6,  y: 0 },
        back:   { x: -6,  y: 180 },
        right:  { x: -6,  y: -90 },
        left:   { x: -6,  y: 90 },
        top:    { x: -90, y: 0 },
        bottom: { x: 90,  y: 0 }
    };

    let cubeDragging = false;
    let cubeMoved = false;
    let pressedFace = null;
    let cubeRotX = -18;
    let cubeRotY = 25;
    let velX = 0;
    let velY = 0.28;
    let targetRotX = null;
    let targetRotY = null;
    let snapLockUntil = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;

    function normalizeAngleNear(current, target) {
        let diff = ((target - current) % 360 + 540) % 360 - 180;
        return current + diff;
    }

    function applyProjectFilter(filterValue) {
        if (!filterValue) return;
        const targetBtn = document.querySelector(`.filter-chip[data-filter="${filterValue}"]`);
        if (targetBtn) targetBtn.click();
    }

    function inspectCubeFace(faceEl) {
        if (!faceEl || !cube || !cubeReadout) return;
        const faceKey = faceEl.dataset.face || 'front';
        const skill = faceEl.dataset.skill || '';
        const detail = faceEl.dataset.detail || '';
        const target = faceEl.dataset.target || 'projects';
        const filter = faceEl.dataset.filter || '';
        const tags = (faceEl.dataset.tags || '').split('|').filter(Boolean);
        const iconClass = faceEl.querySelector('i')?.className || 'fas fa-cube';

        // Highlight active face and pill
        cube.querySelectorAll('.cube-face').forEach((f) => f.classList.toggle('is-selected', f === faceEl));
        cubePills.forEach((p) => p.classList.toggle('is-active', p.dataset.face === faceKey));

        // Smoothly rotate cube to present the selected face front-and-center
        const orient = faceOrientations[faceKey];
        if (orient) {
            targetRotX = normalizeAngleNear(cubeRotX, orient.x);
            targetRotY = normalizeAngleNear(cubeRotY, orient.y);
            velX = 0;
            velY = 0;
            snapLockUntil = performance.now() + 2600;
        }

        const tagsHtml = tags.map((t) => `<span class="cube-readout-tag">${t}</span>`).join('');
        const ctaLabel = filter
            ? `View ${skill} Projects`
            : `Jump to ${target.charAt(0).toUpperCase() + target.slice(1)}`;

        cubeReadout.classList.add('is-active');
        cubeReadout.innerHTML = `
            <div class="cube-readout-header">
                <i class="${iconClass}" style="color: var(--accent-cyan);"></i>
                <span class="cube-readout-title">${skill}</span>
            </div>
            <span>${detail}</span>
            <div class="cube-readout-tags">${tagsHtml}</div>
            <button type="button" class="cube-readout-link" data-jump="${target}" data-filter="${filter}">
                <span>${ctaLabel}</span>
                <i class="fas fa-arrow-right"></i>
            </button>
        `;

        const jumpBtn = cubeReadout.querySelector('[data-jump]');
        if (jumpBtn) {
            jumpBtn.addEventListener('click', () => {
                if (filter) applyProjectFilter(filter);
                const idx = slides.findIndex((s) => s.id === target);
                if (idx !== -1) goToSlide(idx);
            });
        }
    }

    if (cube && cubeStage) {
        function animateCube() {
            if (!cube.classList.contains('is-invoking')) {
                if (!cubeDragging) {
                    if (targetRotX !== null && targetRotY !== null) {
                        cubeRotX += (targetRotX - cubeRotX) * 0.14;
                        cubeRotY += (targetRotY - cubeRotY) * 0.14;
                        if (Math.abs(targetRotX - cubeRotX) < 0.25 && Math.abs(targetRotY - cubeRotY) < 0.25) {
                            cubeRotX = targetRotX;
                            cubeRotY = targetRotY;
                            if (performance.now() > snapLockUntil) {
                                targetRotX = null;
                                targetRotY = null;
                            }
                        }
                    } else {
                        cubeRotY += velY;
                        cubeRotX += velX;
                        velX *= 0.94;
                        velY = velY * 0.96 + 0.22 * 0.04;
                        if (prefersReducedMotion) {
                            velX = 0;
                            velY = 0;
                        }
                    }
                }
                cube.style.transform = `rotateX(${cubeRotX.toFixed(2)}deg) rotateY(${cubeRotY.toFixed(2)}deg)`;
            }
            requestAnimationFrame(animateCube);
        }
        animateCube();

        cubeStage.addEventListener('pointerdown', (e) => {
            cubeDragging = true;
            cubeMoved = false;
            pressedFace = e.target.closest('.cube-face');
            targetRotX = null;
            targetRotY = null;
            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
            velX = 0;
            velY = 0;
            cube.classList.add('is-dragging');
            cubeStage.setPointerCapture(e.pointerId);
        });

        cubeStage.addEventListener('pointermove', (e) => {
            if (!cubeDragging) return;
            const dx = e.clientX - lastPointerX;
            const dy = e.clientY - lastPointerY;
            if (Math.hypot(dx, dy) > 5) cubeMoved = true;

            cubeRotY += dx * 0.55;
            cubeRotX -= dy * 0.55;
            velY = dx * 0.35;
            velX = -dy * 0.35;

            lastPointerX = e.clientX;
            lastPointerY = e.clientY;
        });

        function endCubeDrag(e) {
            if (!cubeDragging) return;
            cubeDragging = false;
            cube.classList.remove('is-dragging');
            if (e && cubeStage.hasPointerCapture(e.pointerId)) {
                cubeStage.releasePointerCapture(e.pointerId);
            }
            // Trigger face inspection when tapped without dragging
            if (!cubeMoved && pressedFace) {
                inspectCubeFace(pressedFace);
            }
            pressedFace = null;
        }

        cubeStage.addEventListener('pointerup', endCubeDrag);
        cubeStage.addEventListener('pointercancel', endCubeDrag);

        // Quick-spin skill pills below the cube
        cubePills.forEach((pill) => {
            pill.addEventListener('click', () => {
                const faceEl = cube.querySelector(`.cube-face[data-face="${pill.dataset.face}"]`);
                if (faceEl) inspectCubeFace(faceEl);
            });
        });
    }

    // ==========================================
    // 4. 3D Tilt + Specular Tracking on Cards & Surfaces
    // ==========================================
    const cards = Array.from(document.querySelectorAll('.card-3d-wrapper'));

    function toggleCardFlip(card) {
        const inner = card.querySelector('.card-3d-inner');
        const isFlipped = card.classList.toggle('is-flipped');
        card.setAttribute('aria-pressed', String(isFlipped));
        card.classList.remove('is-tilting');
        inner.style.transform = isFlipped ? 'rotateY(180deg)' : '';
    }

    cards.forEach((card) => {
        const inner = card.querySelector('.card-3d-inner');

        if (!isCoarsePointer && !prefersReducedMotion) {
            card.addEventListener('mousemove', (e) => {
                const rect = card.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                card.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
                card.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);

                if (card.classList.contains('is-flipped')) return;
                card.classList.add('is-tilting');
                const rotateY = ((x / rect.width) - 0.5) * 18;
                const rotateX = ((y / rect.height) - 0.5) * -18;
                inner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`;
            });

            card.addEventListener('mouseleave', () => {
                card.classList.remove('is-tilting');
                if (!card.classList.contains('is-flipped')) {
                    inner.style.transform = '';
                }
            });
        }

        card.addEventListener('click', () => toggleCardFlip(card));
        card.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleCardFlip(card);
            }
        });
    });

    // Subtle 3D tilt on timeline & contact surfaces
    if (!isCoarsePointer && !prefersReducedMotion) {
        document.querySelectorAll('.tilt-surface').forEach((el) => {
            el.addEventListener('mousemove', (e) => {
                const rect = el.getBoundingClientRect();
                const x = e.clientX - rect.left;
                const y = e.clientY - rect.top;
                el.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
                el.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
                const rotateY = ((x / rect.width) - 0.5) * 7;
                const rotateX = ((y / rect.height) - 0.5) * -7;
                el.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateZ(10px)`;
            });
            el.addEventListener('mouseleave', () => {
                el.style.transform = '';
            });
        });
    }

    // ==========================================
    // 5. Project Filter Chips & Flip All
    // ==========================================
    const filterButtons = document.querySelectorAll('.filter-chip[data-filter]');
    filterButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const filter = btn.dataset.filter;
            filterButtons.forEach((b) => b.classList.toggle('is-active', b === btn));

            cards.forEach((card) => {
                const match = filter === 'all' || card.dataset.category === filter;
                card.classList.toggle('is-hidden', !match);
            });
        });
    });

    const flipAllBtn = document.getElementById('btn-flip-all');
    if (flipAllBtn) {
        let allFlipped = false;
        flipAllBtn.addEventListener('click', () => {
            allFlipped = !allFlipped;
            cards.forEach((card) => {
                if (card.classList.contains('is-hidden')) return;
                const inner = card.querySelector('.card-3d-inner');
                card.classList.toggle('is-flipped', allFlipped);
                card.setAttribute('aria-pressed', String(allFlipped));
                inner.style.transform = allFlipped ? 'rotateY(180deg)' : '';
            });
            flipAllBtn.querySelector('span').textContent = allFlipped ? 'Reset Cards' : 'Flip All';
        });
    }

    // ==========================================
    // 6. Contact Copy & Interactive RGB Time Studio Popover
    // ==========================================
    document.querySelectorAll('.contact-pill[data-copy]').forEach((pill) => {
        pill.addEventListener('click', () => {
            const value = pill.dataset.copy;
            copyText(value, value.includes('@') ? 'Email' : 'Phone');
        });
    });

    const colorPill = document.getElementById('hud-color-pill');
    const spectrumPopover = document.getElementById('spectrum-popover');
    const btnCopyHex = document.getElementById('btn-copy-hex');
    const btnLiveTime = document.getElementById('btn-live-time');
    const sliderH = document.getElementById('slider-h');
    const sliderM = document.getElementById('slider-m');
    const sliderS = document.getElementById('slider-s');
    const presetButtons = document.querySelectorAll('.spectrum-preset-btn[data-preset]');

    function setPopoverOpen(open) {
        if (!spectrumPopover || !colorPill) return;
        spectrumPopover.hidden = !open;
        colorPill.setAttribute('aria-expanded', String(open));
    }

    if (colorPill && spectrumPopover) {
        colorPill.addEventListener('click', (e) => {
            e.stopPropagation();
            setPopoverOpen(spectrumPopover.hidden);
        });

        spectrumPopover.addEventListener('click', (e) => e.stopPropagation());

        document.addEventListener('click', () => {
            if (!spectrumPopover.hidden) setPopoverOpen(false);
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && !spectrumPopover.hidden) setPopoverOpen(false);
        });
    }

    if (btnCopyHex) {
        btnCopyHex.addEventListener('click', () => {
            const hex = window.TimeColor ? window.TimeColor.hex : '#06B6D4';
            copyText(hex, 'Proportional RGB Hex');
        });
    }

    function applySliders() {
        if (typeof window.setTimeColorOverride === 'function' && sliderH && sliderM && sliderS) {
            window.setTimeColorOverride(sliderH.value, sliderM.value, sliderS.value);
        }
    }

    [sliderH, sliderM, sliderS].forEach((slider) => {
        if (slider) slider.addEventListener('input', applySliders);
    });

    presetButtons.forEach((btn) => {
        btn.addEventListener('click', () => {
            const [h, m, s] = (btn.dataset.preset || '00:00:00').split(':').map(Number);
            if (typeof window.setTimeColorOverride === 'function') {
                window.setTimeColorOverride(h, m, s);
                showToast(`Previewing ${btn.dataset.preset} → ${window.TimeColor?.hex || ''}`);
            }
        });
    });

    if (btnLiveTime) {
        btnLiveTime.addEventListener('click', () => {
            if (typeof window.clearTimeColorOverride === 'function') {
                window.clearTimeColorOverride();
                showToast('Synced back to live local time');
            }
        });
    }

    // ==========================================
    // 7. 3D Slide Deck Controller + HUD Sync
    // ==========================================
    const slides = Array.from(document.querySelectorAll('.slide-3d'));
    const navLinks = Array.from(document.querySelectorAll('.nav-3d-dock a'));
    const hudSlideNum = document.getElementById('hud-slide-num');
    const hudSlideLabel = document.getElementById('hud-slide-label');
    const btnPrevSlide = document.getElementById('btn-prev-slide');
    const btnNextSlide = document.getElementById('btn-next-slide');

    let currentSlide = 0;
    let isTransitioning = false;

    function syncHUD() {
        const activeSlide = slides[currentSlide];
        const activeId = activeSlide.getAttribute('id');
        const activeTitle = activeSlide.dataset.title || activeId;

        if (hudSlideNum) hudSlideNum.textContent = String(currentSlide + 1).padStart(2, '0');
        if (hudSlideLabel) hudSlideLabel.textContent = activeTitle;
        if (btnPrevSlide) btnPrevSlide.disabled = currentSlide === 0;
        if (btnNextSlide) btnNextSlide.disabled = currentSlide === slides.length - 1;

        navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
        });
    }

    function goToSlide(targetIndex) {
        if (isTransitioning || targetIndex === currentSlide) return;
        if (targetIndex < 0 || targetIndex >= slides.length) return;

        isTransitioning = true;
        warpBoost = 1;

        const leavingHome = currentSlide === 0 && targetIndex > 0;
        if (leavingHome && cube) {
            cube.classList.add('is-invoking');
        }

        const delay = leavingHome ? 210 : 0;
        setTimeout(() => {
            currentSlide = targetIndex;
            slides.forEach((slide, idx) => {
                slide.classList.remove('is-active', 'is-above');
                if (idx === currentSlide) {
                    slide.classList.add('is-active');
                    slide.scrollTop = 0;
                } else if (idx < currentSlide) {
                    slide.classList.add('is-above');
                }
            });

            if (currentSlide === 0 && cube) {
                cube.classList.remove('is-invoking');
            }

            syncHUD();

            setTimeout(() => {
                isTransitioning = false;
            }, 640);
        }, delay);
    }

    syncHUD();

    if (btnPrevSlide) btnPrevSlide.addEventListener('click', () => goToSlide(currentSlide - 1));
    if (btnNextSlide) btnNextSlide.addEventListener('click', () => goToSlide(currentSlide + 1));

    // Wheel / Trackpad navigation (respects internal scroll on tall slides)
    window.addEventListener('wheel', (e) => {
        if (document.body.classList.contains('is-loading') || isTransitioning) return;
        if (Math.abs(e.deltaY) < 28) return;

        const activeSlide = slides[currentSlide];
        const canScroll = activeSlide.scrollHeight > activeSlide.clientHeight + 6;

        if (canScroll) {
            const atTop = activeSlide.scrollTop <= 2;
            const atBottom = activeSlide.scrollTop + activeSlide.clientHeight >= activeSlide.scrollHeight - 2;
            if (e.deltaY > 0 && !atBottom) return;
            if (e.deltaY < 0 && !atTop) return;
        }

        if (e.deltaY > 0) {
            goToSlide(currentSlide + 1);
        } else {
            goToSlide(currentSlide - 1);
        }
    }, { passive: true });

    // Touch swipe navigation (respects cube drag & internal slide scrolling)
    let touchStartY = 0;
    let touchStartX = 0;
    let touchOnCube = false;

    window.addEventListener('touchstart', (e) => {
        if (!e.touches.length) return;
        touchStartY = e.touches[0].clientY;
        touchStartX = e.touches[0].clientX;
        touchOnCube = Boolean(e.target.closest('#cube-stage'));
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
        if (document.body.classList.contains('is-loading') || isTransitioning || touchOnCube) return;
        if (!e.changedTouches.length) return;

        const deltaY = touchStartY - e.changedTouches[0].clientY;
        const deltaX = touchStartX - e.changedTouches[0].clientX;
        if (Math.abs(deltaY) < 55 || Math.abs(deltaY) < Math.abs(deltaX)) return;

        const activeSlide = slides[currentSlide];
        const canScroll = activeSlide.scrollHeight > activeSlide.clientHeight + 6;
        if (canScroll) {
            const atTop = activeSlide.scrollTop <= 2;
            const atBottom = activeSlide.scrollTop + activeSlide.clientHeight >= activeSlide.scrollHeight - 2;
            if (deltaY > 0 && !atBottom) return;
            if (deltaY < 0 && !atTop) return;
        }

        if (deltaY > 0) {
            goToSlide(currentSlide + 1);
        } else {
            goToSlide(currentSlide - 1);
        }
    }, { passive: true });

    // Keyboard navigation (Arrows, PageUp/Down, Home/End, 1-5)
    window.addEventListener('keydown', (e) => {
        if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
        if (e.key === 'ArrowDown' || e.key === 'PageDown') {
            goToSlide(currentSlide + 1);
        } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
            goToSlide(currentSlide - 1);
        } else if (e.key === 'Home') {
            goToSlide(0);
        } else if (e.key === 'End') {
            goToSlide(slides.length - 1);
        } else if (e.key >= '1' && e.key <= String(slides.length)) {
            goToSlide(Number(e.key) - 1);
        }
    });

    // Navbar & CTA hash links
    document.querySelectorAll('.nav-3d-dock a, #cta-explore-projects, #cta-contact').forEach((link) => {
        link.addEventListener('click', (e) => {
            const href = link.getAttribute('href');
            if (href && href.startsWith('#')) {
                e.preventDefault();
                const targetIdx = slides.findIndex((s) => s.getAttribute('id') === href.slice(1));
                if (targetIdx !== -1) goToSlide(targetIdx);
            }
        });
    });
})();
