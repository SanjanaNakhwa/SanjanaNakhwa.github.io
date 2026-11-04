const header = document.querySelector("header");
const menu = document.querySelector('#menu-icon');
const navbar = document.querySelector('.navbar');

let lastScrollY = window.scrollY;

window.addEventListener("scroll", function() {
    const currentScrollY = window.scrollY;
    header.classList.toggle("sticky", currentScrollY > 0);

    const menuOpen = navbar.classList.contains('active');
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

menu.addEventListener('click', () => {
    menu.classList.toggle('bx-x');
    navbar.classList.toggle('active');
});

navbar.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
        menu.classList.remove('bx-x');
        navbar.classList.remove('active');
    });
});

const revealTargets = document.querySelectorAll(
    '.about-text, .about-photo, .center, .row, .box, .feature-card, .contact-form'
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

const sectionLinks = Array.from(navbar.querySelectorAll('a[href^="#"]'));

if (sectionLinks.length) {
    // Sections without their own nav link (e.g. Featured Work) fall back to
    // the nearest preceding nav-mapped section, so the active indicator
    // never gets stuck while scrolling past them.
    const sectionNavMap = [
        { id: 'home', href: '#home' },
        { id: 'featured', href: '#home' },
        { id: 'about', href: '#about' },
        { id: 'skills', href: '#skills' },
        { id: 'contact', href: '#contact' }
    ].filter(entry => document.getElementById(entry.id) && sectionLinks.some(a => a.getAttribute('href') === entry.href));

    if (sectionNavMap.length) {
        const sectionObserver = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                const mapping = sectionNavMap.find(m => m.id === entry.target.id);
                const link = mapping && sectionLinks.find(a => a.getAttribute('href') === mapping.href);
                if (!link) return;
                sectionLinks.forEach(a => a.classList.remove('active'));
                link.classList.add('active');
            });
        }, { rootMargin: '-45% 0px -45% 0px' });

        sectionNavMap.forEach(m => sectionObserver.observe(document.getElementById(m.id)));
    }
}
