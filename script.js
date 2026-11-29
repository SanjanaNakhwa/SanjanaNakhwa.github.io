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
