(() => {
    const canvas = document.getElementById('scene');
    const ctx = canvas.getContext('2d');

    const netCursor = document.getElementById('netCursor');
    const jarEl = document.getElementById('jar');
    const jarGlow = document.getElementById('jarGlow');
    const timeLeftEl = document.getElementById('timeLeft');
    const scoreEl = document.getElementById('score');
    const bestScoreEl = document.getElementById('bestScore');
    const startOverlay = document.getElementById('startOverlay');
    const endOverlay = document.getElementById('endOverlay');
    const startBtn = document.getElementById('startBtn');
    const restartBtn = document.getElementById('restartBtn');
    const finalScoreText = document.getElementById('finalScoreText');
    const newBestText = document.getElementById('newBestText');

    const ROUND_SECONDS = 60;
    const CATCH_RADIUS = 26;
    const BEST_KEY = 'firefly-catcher-best';

    let width, height;
    let stars = [];
    let fireflies = [];
    let particles = [];
    let mouse = { x: -100, y: -100 };
    let score = 0;
    let timeLeft = ROUND_SECONDS;
    let running = false;
    let lastTick = performance.now();
    let timerAccum = 0;
    let animId = null;

    function resize() {
        width = canvas.width = window.innerWidth;
        height = canvas.height = window.innerHeight;
    }
    window.addEventListener('resize', resize);
    resize();

    function makeStars() {
        stars = [];
        const count = Math.floor((width * height) / 9000);
        for (let i = 0; i < count; i++) {
            stars.push({
                x: Math.random() * width,
                y: Math.random() * height * 0.75,
                r: Math.random() * 1.4 + 0.3,
                phase: Math.random() * Math.PI * 2,
                speed: 0.5 + Math.random() * 1.2
            });
        }
    }

    function maxFireflies() {
        return Math.min(10 + Math.floor(score / 3), 26);
    }

    function spawnFirefly() {
        const groundY = height * 0.82;
        fireflies.push({
            x: Math.random() * width,
            y: groundY - Math.random() * (height * 0.6),
            baseSpeed: 0.4 + Math.random() * 0.5,
            angle: Math.random() * Math.PI * 2,
            turnSpeed: (Math.random() - 0.5) * 0.06,
            radius: 3 + Math.random() * 2,
            glowPhase: Math.random() * Math.PI * 2,
            glowSpeed: 1.2 + Math.random() * 1.5,
            hue: 60 + Math.random() * 30,
            caught: false,
            scale: 1
        });
    }

    function seedFireflies() {
        fireflies = [];
        const n = 12;
        for (let i = 0; i < n; i++) spawnFirefly();
    }

    function spawnParticles(x, y, hue) {
        for (let i = 0; i < 10; i++) {
            const a = Math.random() * Math.PI * 2;
            const speed = 1 + Math.random() * 2.2;
            particles.push({
                x, y,
                vx: Math.cos(a) * speed,
                vy: Math.sin(a) * speed,
                life: 1,
                hue
            });
        }
    }

    function drawBackground(t) {
        const g = ctx.createLinearGradient(0, 0, 0, height);
        g.addColorStop(0, '#050914');
        g.addColorStop(0.6, '#0a1730');
        g.addColorStop(1, '#0e2318');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, width, height);

        ctx.save();
        for (const s of stars) {
            const tw = 0.5 + 0.5 * Math.sin(t * 0.001 * s.speed + s.phase);
            ctx.globalAlpha = 0.3 + tw * 0.6;
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
            ctx.fill();
        }
        ctx.restore();

        // moon
        ctx.save();
        ctx.globalAlpha = 0.9;
        ctx.fillStyle = '#f4f3e6';
        ctx.shadowColor = 'rgba(244,243,230,0.6)';
        ctx.shadowBlur = 30;
        ctx.beginPath();
        ctx.arc(width * 0.85, height * 0.15, 34, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // ground / grass silhouette
        ctx.save();
        ctx.fillStyle = '#040a06';
        ctx.beginPath();
        ctx.moveTo(0, height);
        const groundY = height * 0.86;
        ctx.lineTo(0, groundY);
        for (let x = 0; x <= width; x += 24) {
            const bladeH = 10 + Math.sin(x * 0.05 + t * 0.0006) * 6 + Math.random() * 4;
            ctx.lineTo(x, groundY - bladeH);
        }
        ctx.lineTo(width, height);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
    }

    function updateFireflies(dt) {
        const groundY = height * 0.82;
        for (const f of fireflies) {
            f.angle += f.turnSpeed + (Math.random() - 0.5) * 0.08;
            const speed = f.baseSpeed * (mouse.nearBoost && dist(f, mouse) < 80 ? 2.2 : 1);
            f.x += Math.cos(f.angle) * speed;
            f.y += Math.sin(f.angle) * speed * 0.6;

            if (f.x < 10) { f.x = 10; f.angle = Math.PI - f.angle; }
            if (f.x > width - 10) { f.x = width - 10; f.angle = Math.PI - f.angle; }
            if (f.y < height * 0.05) { f.y = height * 0.05; f.angle = -f.angle; }
            if (f.y > groundY) { f.y = groundY; f.angle = -f.angle; }

            f.glowPhase += dt * 0.001 * f.glowSpeed;
        }
    }

    function dist(a, b) {
        const dx = a.x - b.x, dy = a.y - b.y;
        return Math.sqrt(dx * dx + dy * dy);
    }

    function drawFireflies() {
        for (const f of fireflies) {
            const glow = 0.55 + 0.45 * Math.sin(f.glowPhase);
            const r = f.radius * f.scale;
            ctx.save();
            ctx.globalAlpha = glow;
            const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, r * 6);
            grad.addColorStop(0, `hsla(${f.hue}, 100%, 80%, 0.9)`);
            grad.addColorStop(1, `hsla(${f.hue}, 100%, 60%, 0)`);
            ctx.fillStyle = grad;
            ctx.beginPath();
            ctx.arc(f.x, f.y, r * 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 0.9;
            ctx.fillStyle = `hsla(${f.hue}, 100%, 90%, 1)`;
            ctx.beginPath();
            ctx.arc(f.x, f.y, r, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function updateParticles(dt) {
        for (let i = particles.length - 1; i >= 0; i--) {
            const p = particles[i];
            p.x += p.vx;
            p.y += p.vy;
            p.vy += 0.02;
            p.life -= dt * 0.0022;
            if (p.life <= 0) particles.splice(i, 1);
        }
    }

    function drawParticles() {
        for (const p of particles) {
            ctx.save();
            ctx.globalAlpha = Math.max(p.life, 0);
            ctx.fillStyle = `hsla(${p.hue}, 100%, 80%, 1)`;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 2, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
        }
    }

    function tryCatch(x, y) {
        if (!running) return;
        let caughtOne = false;
        for (const f of fireflies) {
            if (f.caught) continue;
            if (dist(f, { x, y }) <= CATCH_RADIUS) {
                f.caught = true;
                caughtOne = true;
                spawnParticles(f.x, f.y, f.hue);
                score += 1;
                scoreEl.textContent = score;
                addJarDot(f.hue);
                jarEl.classList.add('bump');
                setTimeout(() => jarEl.classList.remove('bump'), 150);
                break;
            }
        }
        fireflies = fireflies.filter(f => !f.caught);
        while (fireflies.length < maxFireflies() && Math.random() < 0.9) {
            spawnFirefly();
        }
        netCursor.classList.add('catching');
        setTimeout(() => netCursor.classList.remove('catching'), 100);
        return caughtOne;
    }

    function addJarDot(hue) {
        const NS = 'http://www.w3.org/2000/svg';
        const dot = document.createElementNS(NS, 'circle');
        const cx = 30 + Math.random() * 40;
        const cy = 40 + Math.random() * 70;
        dot.setAttribute('cx', cx);
        dot.setAttribute('cy', cy);
        dot.setAttribute('r', 2.4);
        dot.setAttribute('fill', `hsl(${hue}, 100%, 75%)`);
        dot.setAttribute('opacity', '0.95');
        jarGlow.appendChild(dot);
        if (jarGlow.childNodes.length > 60) {
            jarGlow.removeChild(jarGlow.firstChild);
        }
    }

    function clearJar() {
        while (jarGlow.firstChild) jarGlow.removeChild(jarGlow.firstChild);
    }

    function onPointerMove(e) {
        const rect = canvas.getBoundingClientRect();
        const cx = (e.touches ? e.touches[0].clientX : e.clientX);
        const cy = (e.touches ? e.touches[0].clientY : e.clientY);
        mouse.x = cx - rect.left;
        mouse.y = cy - rect.top;
        mouse.nearBoost = true;
        netCursor.style.transform = `translate(${cx}px, ${cy}px)`;
    }

    function onPointerDown(e) {
        if (!running) return;
        const rect = canvas.getBoundingClientRect();
        const cx = (e.touches ? e.touches[0].clientX : e.clientX);
        const cy = (e.touches ? e.touches[0].clientY : e.clientY);
        tryCatch(cx - rect.left, cy - rect.top);
    }

    window.addEventListener('mousemove', onPointerMove);
    window.addEventListener('touchmove', onPointerMove, { passive: true });
    window.addEventListener('mousedown', onPointerDown);
    window.addEventListener('touchstart', onPointerDown, { passive: true });

    function loop(t) {
        const dt = t - lastTick;
        lastTick = t;

        ctx.clearRect(0, 0, width, height);
        drawBackground(t);
        updateFireflies(dt);
        drawFireflies();
        updateParticles(dt);
        drawParticles();

        if (running) {
            timerAccum += dt;
            if (timerAccum >= 1000) {
                timerAccum -= 1000;
                timeLeft -= 1;
                timeLeftEl.textContent = Math.max(timeLeft, 0);
                if (timeLeft <= 0) {
                    endRound();
                }
            }
        }

        animId = requestAnimationFrame(loop);
    }

    function startRound() {
        score = 0;
        timeLeft = ROUND_SECONDS;
        timerAccum = 0;
        scoreEl.textContent = '0';
        timeLeftEl.textContent = String(ROUND_SECONDS);
        clearJar();
        seedFireflies();
        particles = [];
        running = true;
        startOverlay.classList.add('hidden');
        endOverlay.classList.add('hidden');
    }

    function endRound() {
        running = false;
        const best = Number(localStorage.getItem(BEST_KEY) || 0);
        const isNewBest = score > best;
        if (isNewBest) {
            localStorage.setItem(BEST_KEY, String(score));
            bestScoreEl.textContent = String(score);
        }
        finalScoreText.textContent = `You caught ${score} firefl${score === 1 ? 'y' : 'ies'}.`;
        newBestText.classList.toggle('hidden', !isNewBest);
        endOverlay.classList.remove('hidden');
    }

    startBtn.addEventListener('click', startRound);
    restartBtn.addEventListener('click', startRound);

    makeStars();
    seedFireflies();
    const best = Number(localStorage.getItem(BEST_KEY) || 0);
    bestScoreEl.textContent = String(best);
    animId = requestAnimationFrame(loop);
})();
