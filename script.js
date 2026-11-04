const header = document.querySelector("header");

window.addEventListener("scroll", function() {
    header.classList.toggle("sticky", window.scrollY > 0);
});

const menu = document.querySelector('#menu-icon');
const navbar = document.querySelector('.navbar');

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
