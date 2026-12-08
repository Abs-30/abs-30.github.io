(() => {
    // 0. Epic 3D Onboarding Preloader
    const preloader = document.getElementById('preloader-3d');
    const barFill = document.getElementById('loader-bar-fill');
    const percentText = document.getElementById('loader-percent');

    if (preloader && barFill && percentText) {
        let progress = 0;
        const tick = setInterval(() => {
            progress += Math.floor(Math.random() * 14) + 8;
            if (progress >= 100) {
                progress = 100;
                clearInterval(tick);
                barFill.style.width = '100%';
                percentText.textContent = '100%';
                setTimeout(() => {
                    preloader.classList.add('is-done');
                    document.body.classList.remove('is-loading');
                }, 260);
            } else {
                barFill.style.width = `${progress}%`;
                percentText.textContent = `${progress}%`;
            }
        }, 55);
    }

    // 1. 3D Depth Starfield Canvas
    const canvas = document.getElementById('bg-3d-canvas');
    if (canvas) {
        const ctx = canvas.getContext('2d');
        let width = (canvas.width = window.innerWidth);
        let height = (canvas.height = window.innerHeight);

        const numStars = 140;
        const stars = Array.from({ length: numStars }, () => ({
            x: (Math.random() - 0.5) * width * 2,
            y: (Math.random() - 0.5) * height * 2,
            z: Math.random() * 1200 + 100,
            size: Math.random() * 1.8 + 0.6
        }));

        let mouseX = 0;
        let mouseY = 0;

        window.addEventListener('resize', () => {
            width = canvas.width = window.innerWidth;
            height = canvas.height = window.innerHeight;
        });

        window.addEventListener('mousemove', (e) => {
            mouseX = (e.clientX / width - 0.5) * 60;
            mouseY = (e.clientY / height - 0.5) * 60;
        });

        function render3DField() {
            ctx.clearRect(0, 0, width, height);
            const cx = width / 2;
            const cy = height / 2;
            const focalLength = 420;

            for (const s of stars) {
                s.z -= 2.2;
                if (s.z <= 1) {
                    s.z = 1200;
                    s.x = (Math.random() - 0.5) * width * 2;
                    s.y = (Math.random() - 0.5) * height * 2;
                }

                const scale = focalLength / s.z;
                const px = cx + (s.x - mouseX * 4) * scale;
                const py = cy + (s.y - mouseY * 4) * scale;

                if (px >= 0 && px <= width && py >= 0 && py <= height) {
                    const alpha = Math.min(1, (1200 - s.z) / 900) * 0.75;
                    ctx.fillStyle = `rgba(6, 182, 212, ${alpha})`;
                    ctx.beginPath();
                    ctx.arc(px, py, s.size * scale, 0, Math.PI * 2);
                    ctx.fill();
                }
            }

            requestAnimationFrame(render3DField);
        }

        render3DField();
    }

    // 2. 3D Tilt & Specular Tracking on Cards + Click to Flip
    const cards = document.querySelectorAll('.card-3d-wrapper');
    cards.forEach((card) => {
        const inner = card.querySelector('.card-3d-inner');

        card.addEventListener('mousemove', (e) => {
            if (card.classList.contains('is-flipped')) return;
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const rotateY = ((x / rect.width) - 0.5) * 18;
            const rotateX = ((y / rect.height) - 0.5) * -18;

            inner.style.transform = `rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.03, 1.03, 1.03)`;
            card.style.setProperty('--mouse-x', `${(x / rect.width) * 100}%`);
            card.style.setProperty('--mouse-y', `${(y / rect.height) * 100}%`);
        });

        card.addEventListener('mouseleave', () => {
            if (!card.classList.contains('is-flipped')) {
                inner.style.transform = '';
            }
        });

        card.addEventListener('click', () => {
            card.classList.toggle('is-flipped');
            inner.style.transform = card.classList.contains('is-flipped') ? 'rotateY(180deg)' : '';
        });
    });

    // 3. 3D Slide Deck & Cube-Invoked Transition Controller
    const slides = Array.from(document.querySelectorAll('.slide-3d'));
    const navLinks = Array.from(document.querySelectorAll('.nav-3d-dock a'));
    const heroCube = document.querySelector('.cube-3d');
    let currentSlide = 0;
    let isTransitioning = false;

    function goToSlide(targetIndex) {
        if (isTransitioning || targetIndex === currentSlide) return;
        if (targetIndex < 0 || targetIndex >= slides.length) return;

        isTransitioning = true;
        const leavingHome = currentSlide === 0 && targetIndex > 0;

        if (leavingHome && heroCube) {
            heroCube.classList.add('is-invoking');
        }

        const delay = leavingHome ? 240 : 0;
        setTimeout(() => {
            currentSlide = targetIndex;
            slides.forEach((slide, idx) => {
                slide.classList.remove('is-active', 'is-above');
                if (idx === currentSlide) {
                    slide.classList.add('is-active');
                } else if (idx < currentSlide) {
                    slide.classList.add('is-above');
                }
            });

            if (currentSlide === 0 && heroCube) {
                heroCube.classList.remove('is-invoking');
            }

            const activeId = slides[currentSlide].getAttribute('id');
            navLinks.forEach((link) => {
                link.classList.toggle('active', link.getAttribute('href') === `#${activeId}`);
            });

            setTimeout(() => {
                isTransitioning = false;
            }, 700);
        }, delay);
    }

    // Wheel / Trackpad navigation (respects internal slide scroll if taller than 100vh)
    window.addEventListener('wheel', (e) => {
        if (document.body.classList.contains('is-loading') || isTransitioning) return;
        if (Math.abs(e.deltaY) < 25) return;

        const activeSlide = slides[currentSlide];
        const canScroll = activeSlide.scrollHeight > activeSlide.clientHeight + 4;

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

    // Touch swipe navigation for mobile
    let touchStartY = 0;
    window.addEventListener('touchstart', (e) => {
        touchStartY = e.touches[0].clientY;
    }, { passive: true });

    window.addEventListener('touchend', (e) => {
        if (document.body.classList.contains('is-loading') || isTransitioning) return;
        const deltaY = touchStartY - e.changedTouches[0].clientY;
        if (Math.abs(deltaY) < 45) return;
        if (deltaY > 0) {
            goToSlide(currentSlide + 1);
        } else {
            goToSlide(currentSlide - 1);
        }
    }, { passive: true });

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
        if (e.key === 'ArrowDown' || e.key === 'PageDown') {
            goToSlide(currentSlide + 1);
        } else if (e.key === 'ArrowUp' || e.key === 'PageUp') {
            goToSlide(currentSlide - 1);
        }
    });

    // Navbar & CTA click navigation
    document.querySelectorAll('.nav-3d-dock a, #cta-explore-projects').forEach((link) => {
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
