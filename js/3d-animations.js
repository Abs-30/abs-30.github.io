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

    // 3. 3D Scroll-Reveal Observer
    const sections = document.querySelectorAll('.section-3d');
    const observer = new IntersectionObserver(
        (entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('is-visible');
                }
            });
        },
        { threshold: 0.12 }
    );

    sections.forEach((sec) => observer.observe(sec));

    // 3b. Continuous Scroll-Driven 3D Perspective Transitions
    function updateScroll3D() {
        const vh = window.innerHeight;
        sections.forEach((sec) => {
            if (!sec.classList.contains('is-visible')) return;
            const rect = sec.getBoundingClientRect();
            const centerOffset = (rect.top + rect.height / 2 - vh / 2) / vh;
            const clamped = Math.max(-1, Math.min(1, centerOffset));
            const rotateX = clamped * -6;
            const translateZ = (1 - Math.abs(clamped)) * 20 - 10;
            sec.style.transform = `perspective(1200px) rotateX(${rotateX.toFixed(2)}deg) translateZ(${translateZ.toFixed(1)}px)`;
        });
    }
    window.addEventListener('scroll', () => requestAnimationFrame(updateScroll3D), { passive: true });

    // 4. Active Nav Dock Link on Scroll
    const navLinks = document.querySelectorAll('.nav-3d-dock a');
    window.addEventListener('scroll', () => {
        let current = 'home';
        document.querySelectorAll('section[id]').forEach((sec) => {
            if (window.scrollY >= sec.offsetTop - 220) {
                current = sec.getAttribute('id');
            }
        });

        navLinks.forEach((link) => {
            link.classList.toggle('active', link.getAttribute('href') === `#${current}`);
        });
    });
})();
