const header = document.querySelector("header");
const menu = document.querySelector('#menu-icon');
const navbar = document.querySelector('.navbar');
const mobileMenu = document.querySelector('.mobile-menu');
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let lastScrollY = window.scrollY;

window.addEventListener("scroll", function() {
    const currentScrollY = window.scrollY;
    header.classList.toggle("sticky", currentScrollY > 0);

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
}, { passive: true });

header.addEventListener('focusin', () => {
    header.classList.remove('header-hidden');
});

if (menu && mobileMenu) {
    const closeMobileMenu = () => {
        menu.classList.remove('bx-x');
        mobileMenu.classList.remove('active');
        menu.setAttribute('aria-expanded', 'false');
    };

    const toggleMobileMenu = () => {
        const willOpen = !mobileMenu.classList.contains('active');
        menu.classList.toggle('bx-x', willOpen);
        mobileMenu.classList.toggle('active', willOpen);
        menu.setAttribute('aria-expanded', String(willOpen));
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

const revealTargets = document.querySelectorAll(
    '.about-text, .about-photo, .center, .box, .feature-card, .skill-tags, .timeline, .contact-form'
);
revealTargets.forEach(el => el.classList.add('reveal'));

const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
        if (entry.isIntersecting) {
            entry.target.classList.add('visible');
            revealObserver.unobserve(entry.target);
        }
    });
}, { threshold: 0.15 });

revealTargets.forEach(el => revealObserver.observe(el));

const allNavLinks = [
    ...(navbar ? Array.from(navbar.querySelectorAll('a[href^="#"]')) : []),
    ...(mobileMenu ? Array.from(mobileMenu.querySelectorAll('a[href^="#"]')) : [])
];

if (allNavLinks.length) {
    // Sections without their own nav link (e.g. Featured Work, More Projects,
    // Education) fall back to the nearest preceding nav-mapped section, so
    // the active indicator never gets stuck while scrolling past them.
    const sectionNavMap = [
        { id: 'home', href: '#home' },
        { id: 'work', href: '#work' },
        { id: 'more-projects', href: '#work' },
        { id: 'about', href: '#about' },
        { id: 'skills', href: '#skills' },
        { id: 'experience', href: '#experience' },
        { id: 'contact', href: '#contact' }
    ].filter(entry => document.getElementById(entry.id) && allNavLinks.some(a => a.getAttribute('href') === entry.href));

    if (sectionNavMap.length) {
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
}

const idCardInner = document.querySelector('.id-card-inner');

if (idCardInner && !prefersReducedMotion) {
    const hero = document.querySelector('.home');

    const updateFlip = () => {
        const heroHeight = hero.offsetHeight;
        const flipRange = heroHeight * 0.6;
        const scrolled = Math.min(Math.max(-hero.getBoundingClientRect().top, 0), flipRange);
        const progress = flipRange > 0 ? scrolled / flipRange : 0;
        idCardInner.style.setProperty('--flip', `${progress * 180}deg`);
    };

    window.addEventListener('scroll', updateFlip, { passive: true });
    updateFlip();
}
