const header = document.querySelector("header");
const menu = document.querySelector('#menu-icon');
const navbar = document.querySelector('.navbar');
const mobileMenu = document.querySelector('.mobile-menu');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ---------- Nav: hairline after 40px, hide while scrolling down ---------- */
let lastScrollY = window.scrollY;

const onScroll = () => {
    const currentScrollY = window.scrollY;
    header.classList.toggle("sticky", currentScrollY > 40);

    const menuOpen = mobileMenu && mobileMenu.classList.contains('active');
    const keyboardFocusInHeader = header.contains(document.activeElement) && document.activeElement !== document.body;
    const scrollingDown = currentScrollY > lastScrollY;
    const pastThreshold = currentScrollY > 160;

    if (menuOpen || keyboardFocusInHeader) {
        header.classList.remove('header-hidden');
    } else if (scrollingDown && pastThreshold) {
        header.classList.add('header-hidden');
    } else if (!scrollingDown) {
        header.classList.remove('header-hidden');
    }

    lastScrollY = currentScrollY;
};

window.addEventListener("scroll", onScroll, { passive: true });
onScroll();

header.addEventListener('focusin', () => {
    header.classList.remove('header-hidden');
});

/* ---------- Mobile menu ---------- */
if (menu && mobileMenu) {
    const closeMobileMenu = () => {
        menu.classList.remove('bx-x');
        mobileMenu.classList.remove('active');
        menu.setAttribute('aria-expanded', 'false');
        menu.setAttribute('aria-label', 'Open menu');
    };

    const toggleMobileMenu = () => {
        const willOpen = !mobileMenu.classList.contains('active');
        menu.classList.toggle('bx-x', willOpen);
        mobileMenu.classList.toggle('active', willOpen);
        menu.setAttribute('aria-expanded', String(willOpen));
        menu.setAttribute('aria-label', willOpen ? 'Close menu' : 'Open menu');
    };

    menu.addEventListener('click', toggleMobileMenu);

    menu.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
            e.preventDefault();
            toggleMobileMenu();
        }
    });

    mobileMenu.querySelectorAll('a').forEach(link => {
        link.addEventListener('click', closeMobileMenu);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeMobileMenu();
    });
}

/* ---------- Fade content up as it enters ---------- */
// The homepage marks its own .reveal elements; secondary pages get these.
document.querySelectorAll('.center, .box, .cs-hero, .cs-body section')
    .forEach(el => el.classList.add('reveal'));

const revealTargets = document.querySelectorAll('.reveal');

if (prefersReducedMotion || !('IntersectionObserver' in window)) {
    revealTargets.forEach(el => el.classList.add('visible'));
} else {
    const revealObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                revealObserver.unobserve(entry.target);
            }
        });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    revealTargets.forEach(el => revealObserver.observe(el));
}

/* ---------- Active nav link ---------- */
const allNavLinks = [
    ...(navbar ? Array.from(navbar.querySelectorAll('a[href^="#"]')) : []),
    ...(mobileMenu ? Array.from(mobileMenu.querySelectorAll('a[href^="#"]')) : [])
];

if (allNavLinks.length) {
    const sectionNavMap = [
        { id: 'home', href: null },
        { id: 'work', href: '#work' },
        { id: 'about', href: '#about' },
        { id: 'skills', href: '#skills' },
        { id: 'experience', href: '#experience' },
        { id: 'contact', href: '#contact' }
    ].filter(entry => document.getElementById(entry.id));

    const setActive = (href) => {
        allNavLinks.forEach(a => a.classList.toggle('active', a.getAttribute('href') === href));
    };

    const sectionObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (!entry.isIntersecting) return;
            const mapping = sectionNavMap.find(m => m.id === entry.target.id);
            if (mapping) setActive(mapping.href);
        });
    }, { rootMargin: '-45% 0px -45% 0px' });

    sectionNavMap.forEach(m => sectionObserver.observe(document.getElementById(m.id)));
}

/* ---------- Cursor dot and ring (fine pointers only) ---------- */
const dot = document.querySelector('.cursor-dot');
const ring = document.querySelector('.cursor-ring');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (dot && ring && finePointer && !prefersReducedMotion) {
    let mx = 0, my = 0, rx = 0, ry = 0;

    window.addEventListener('mousemove', (e) => {
        mx = e.clientX;
        my = e.clientY;
        dot.style.transform = `translate(${mx}px, ${my}px)`;
        document.body.classList.add('has-cursor');
    }, { passive: true });

    document.addEventListener('mouseleave', () => document.body.classList.remove('has-cursor'));

    const follow = () => {
        rx += (mx - rx) * 0.18;
        ry += (my - ry) * 0.18;
        ring.style.transform = `translate(${rx}px, ${ry}px)`;
        requestAnimationFrame(follow);
    };
    requestAnimationFrame(follow);

    document.querySelectorAll('a, button, [role="button"], input, textarea').forEach(el => {
        el.addEventListener('mouseenter', () => document.body.classList.add('cursor-hover'));
        el.addEventListener('mouseleave', () => document.body.classList.remove('cursor-hover'));
    });
}

/* ---------- Skills pack: tear the top, pull the stack, deal and flip ----------
   The cards are plain, readable HTML. This only layers the reveal on top,
   and skips it entirely for reduced motion. Dragging across the strip
   tears it; a click, tap, Enter or Space on the strip does the same. */
const packStage = document.querySelector('[data-skill-pack]');

if (packStage && !prefersReducedMotion) {
    const pack = packStage.querySelector('.skill-pack');
    const wrapper = packStage.querySelector('.pack-wrapper');
    const strip = packStage.querySelector('.pack-strip');
    const after = packStage.querySelector('.pack-after');
    const replay = packStage.querySelector('.pack-replay');
    const status = packStage.querySelector('[data-pack-status]');
    const cards = Array.from(packStage.querySelectorAll('.skill-card'));
    const tilts = Array.from(packStage.querySelectorAll('.card-tilt'));
    const stackOffsets = [[-6, 8, -4], [4, 4, 2], [0, 0, -1]]; // x, y, deg; last card on top
    const AUTO_OPEN_MS = 6000;
    const flips = [];
    const STAGE_STATES = ['is-torn', 'is-rising', 'is-unwrapped'];

    let sealed = true;
    let timers = [];
    const later = (fn, ms) => timers.push(setTimeout(fn, ms));
    const clearTimers = () => { timers.forEach(clearTimeout); timers = []; };

    const sealedHeight = () => pack.offsetTop + pack.offsetHeight;

    // Where each card has to sit to be inside the pack, and how small
    const measure = () => {
        const packW = wrapper.offsetWidth;
        const packH = wrapper.offsetHeight;
        const packCx = pack.offsetLeft + packW / 2;
        const packCy = pack.offsetTop + packH / 2 + 10;
        cards.forEach((card, i) => {
            const scale = Math.min((packW * 0.84) / card.offsetWidth, (packH * 0.6) / card.offsetHeight);
            const cx = card.offsetLeft + card.offsetWidth / 2;
            const cy = card.offsetTop + card.offsetHeight / 2;
            const [sx, sy, sr] = stackOffsets[i % stackOffsets.length];
            card.style.setProperty('--dx', `${packCx - cx}px`);
            card.style.setProperty('--dy', `${packCy - cy}px`);
            card.style.setProperty('--ds', scale.toFixed(3));
            card.style.setProperty('--rise', `${Math.round(card.offsetHeight * scale * 0.62)}px`);
            card.style.setProperty('--sx', `${sx}px`);
            card.style.setProperty('--sy', `${sy}px`);
            card.style.setProperty('--sr', `${sr}deg`);
        });
    };

    const setDelays = (phase) => {
        cards.forEach((card, i) => {
            let deal = 0;
            let flip = 0;
            if (phase === 'rise') deal = i * 0.07;
            if (phase === 'deal') deal = (cards.length - 1 - i) * 0.12; // top of the stack leaves first
            if (phase === 'autoflip') flip = 0.55 + i * 0.12;              // all three turn over, left to right
            card.style.setProperty('--deal-delay', `${deal}s`);
            card.querySelector('.card-inner').style.setProperty('--flip-delay', `${flip}s`);
        });
    };

    const setTear = (t, dir) => {
        strip.style.setProperty('--tear', t.toFixed(3));
        if (dir) {
            strip.style.setProperty('--dir', dir);
            strip.style.setProperty('--tear-origin', dir > 0 ? '100% 100%' : '0% 100%');
            strip.style.setProperty('--tear-side', dir > 0 ? 'left' : 'right');
        }
    };

    // The end stage: every card face up, and the pack can be pulled again
    const finish = (focusReplay) => {
        replay.classList.remove('is-waiting');
        status.textContent = 'All three cards revealed.';
        if (focusReplay) replay.focus({ preventScroll: true });
    };

    const flipCard = (i) => {
        const card = cards[i];
        if (!card.classList.contains('is-face-down')) return;
        const hadFocus = document.activeElement === flips[i];
        card.querySelector('.card-inner').style.setProperty('--flip-delay', '0s');
        card.classList.remove('is-face-down');
        flips[i].hidden = true;
        const next = flips.find(b => !b.hidden);
        if (next) {
            if (hadFocus) next.focus({ preventScroll: true });
        } else {
            finish(hadFocus);
        }
    };

    const openPack = (auto = false) => {
        if (!sealed) return;
        sealed = false;
        clearTimers();
        const stripHadFocus = document.activeElement === strip;

        // 1. The strip tears away
        setTear(1);
        packStage.classList.add('is-torn');
        status.textContent = 'Pack torn open.';

        // 2. The stack comes out of the pack, still face down
        later(() => { setDelays('rise'); packStage.classList.add('is-rising'); }, 350);

        // 3. The empty wrapper drops away
        later(() => packStage.classList.add('is-unwrapped'), 1300);

        // 4. Deal the stack into place, still face down. Each card then
        //    flips when it is clicked, tapped or activated from the keyboard.
        //    If the pack opened by itself, the cards turn over by themselves too.
        later(() => {
            setDelays(auto ? 'autoflip' : 'deal');
            packStage.style.height = `${sealedHeight()}px`;
            packStage.classList.remove('is-sealed', 'is-rising');
            packStage.classList.add('is-open');
            packStage.style.height = `${after.offsetTop + after.offsetHeight}px`;
            if (auto) {
                cards.forEach(card => card.classList.remove('is-face-down'));
                finish(false);
            } else {
                flips.forEach(b => { b.hidden = false; });
                status.textContent = 'Three cards dealt face down. Select each card to flip it.';
                if (stripHadFocus) flips[0].focus({ preventScroll: true });
            }
        }, 2400);

        later(() => {
            packStage.style.height = '';
            pack.hidden = true;
            packStage.classList.remove(...STAGE_STATES);
        }, 4700);
    };

    const resealPack = () => {
        clearTimers();
        sealed = true;
        setDelays('seal');
        packStage.style.height = `${packStage.offsetHeight}px`;
        pack.hidden = false;
        setTear(0);
        packStage.classList.remove('is-open', ...STAGE_STATES);
        packStage.classList.add('is-sealed');
        cards.forEach(card => card.classList.add('is-face-down'));
        flips.forEach(b => { b.hidden = true; });
        measure();
        status.textContent = 'Cards shuffled back into the pack.';
        requestAnimationFrame(() => {
            packStage.style.height = `${sealedHeight()}px`;
            later(() => {
                replay.classList.add('is-waiting');
                strip.focus({ preventScroll: true });
            }, 500);
        });
    };

    // A flip button over each card, used once the cards are dealt
    cards.forEach((card, i) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'card-flip';
        b.hidden = true;
        b.setAttribute('aria-label', `Flip card ${i + 1} of ${cards.length}: ${card.querySelector('h3').textContent}`);
        b.addEventListener('click', () => flipCard(i));
        card.appendChild(b);
        flips.push(b);
        card.classList.add('is-face-down');
    });
    replay.hidden = false;
    replay.classList.add('is-waiting');

    // Seal the pack
    packStage.classList.add('pack-ready', 'is-sealed');
    pack.hidden = false;
    measure();
    packStage.style.height = `${sealedHeight()}px`;

    // Drag across the strip to tear it. A plain click also tears it, so the
    // gesture is never the only way in (and Enter or Space work natively).
    let drag = null;
    let suppressClick = false;

    strip.addEventListener('pointerdown', (e) => {
        if (!sealed || (e.pointerType === 'mouse' && e.button !== 0)) return;
        drag = { x: e.clientX, y: e.clientY, id: e.pointerId, moved: false };
        strip.setPointerCapture(e.pointerId);
        wrapper.classList.add('is-tearing');
    });

    strip.addEventListener('pointermove', (e) => {
        if (!drag || e.pointerId !== drag.id) return;
        const dx = e.clientX - drag.x;
        const dy = e.clientY - drag.y;
        if (!drag.moved) {
            if (Math.abs(dx) < 6) return;
            // A mostly vertical swipe on a phone is a scroll, not a tear
            if (Math.abs(dy) > Math.abs(dx)) { endDrag(); return; }
            drag.moved = true;
            strip.classList.add('is-dragging');
        }
        const t = Math.min(Math.abs(dx) / (strip.offsetWidth * 0.55), 1);
        setTear(t, dx > 0 ? 1 : -1);
        if (t >= 1) {
            suppressClick = true;
            endDrag();
            openPack();
        }
    });

    const endDrag = () => {
        if (!drag) return;
        if (drag.moved) suppressClick = true;
        if (strip.hasPointerCapture(drag.id)) strip.releasePointerCapture(drag.id);
        drag = null;
        strip.classList.remove('is-dragging');
        wrapper.classList.remove('is-tearing');
        if (sealed) setTear(0); // not far enough: the strip settles back
    };

    strip.addEventListener('pointerup', endDrag);
    strip.addEventListener('pointercancel', endDrag);

    strip.addEventListener('click', () => {
        if (suppressClick) { suppressClick = false; return; }
        openPack();
    });

    replay.addEventListener('click', resealPack);

    window.addEventListener('resize', () => {
        if (sealed) {
            measure();
            packStage.style.height = `${sealedHeight()}px`;
        }
    }, { passive: true });

    // Recruiters skimming still see the skills: if nobody tears it, the
    // pack opens itself a few seconds after it comes into view.
    if ('IntersectionObserver' in window) {
        let autoArmed = true;
        let autoTimer = null;
        const autoObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!autoArmed || !sealed) return;
                if (entry.isIntersecting) {
                    autoTimer = setTimeout(() => {
                        if (drag) return;
                        autoArmed = false;
                        strip.classList.add('is-dragging');
                        setTear(0, 1);
                        requestAnimationFrame(() => {
                            strip.classList.remove('is-dragging');
                            setTear(0.6, 1);
                            setTimeout(() => openPack(true), 420);
                        });
                    }, AUTO_OPEN_MS);
                } else {
                    clearTimeout(autoTimer);
                }
            });
        }, { threshold: 0.5 });
        autoObserver.observe(pack);
        strip.addEventListener('pointerdown', () => { autoArmed = false; clearTimeout(autoTimer); });
        replay.addEventListener('click', () => { autoArmed = false; });
    } else {
        openPack(true);
    }

    // Tilt and foil follow the pointer (mouse and pen only)
    if (finePointer) {
        const track = (el, source = el) => {
            let frame = null;
            source.addEventListener('pointermove', (e) => {
                if (e.pointerType === 'touch' || el.classList.contains('is-tearing')) return;
                const r = source.getBoundingClientRect();
                const px = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
                const py = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
                cancelAnimationFrame(frame);
                frame = requestAnimationFrame(() => {
                    el.classList.add('is-tracking');
                    el.style.setProperty('--ry', `${(px - 0.5) * 16}deg`);
                    el.style.setProperty('--rx', `${(0.5 - py) * 14}deg`);
                    el.style.setProperty('--mx', `${px * 100}%`);
                    el.style.setProperty('--my', `${py * 100}%`);
                    el.style.setProperty('--fx', `${15 + px * 70}%`);
                    el.style.setProperty('--fy', `${15 + py * 70}%`);
                });
            });
            source.addEventListener('pointerleave', () => {
                cancelAnimationFrame(frame);
                el.classList.remove('is-tracking');
                el.style.setProperty('--rx', '0deg');
                el.style.setProperty('--ry', '0deg');
            });
        };
        tilts.forEach((t, i) => track(t, cards[i]));
        track(wrapper);
    }
}
