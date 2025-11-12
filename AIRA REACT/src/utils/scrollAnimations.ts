// Scroll-based animation utilities
export const initScrollAnimations = () => {
  const observerOptions = {
    threshold: 0.1,
    rootMargin: '0px 0px -50px 0px'
  };

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
      }
    });
  }, observerOptions);

  // Observe elements with scroll animation class
  const animateElements = document.querySelectorAll('.animate-on-scroll');
  animateElements.forEach((el) => observer.observe(el));

  return observer;
};

// Smooth parallax effect for hero elements
export const initParallax = () => {
  let ticking = false;

  const updateParallax = () => {
    const scrolled = window.pageYOffset;
    const parallaxElements = document.querySelectorAll('.parallax');
    
    parallaxElements.forEach((element) => {
      const rate = scrolled * -0.5;
      (element as HTMLElement).style.transform = `translate3d(0, ${rate}px, 0)`;
    });

    ticking = false;
  };

  const handleScroll = () => {
    if (!ticking) {
      requestAnimationFrame(updateParallax);
      ticking = true;
    }
  };

  window.addEventListener('scroll', handleScroll);
  
  return () => window.removeEventListener('scroll', handleScroll);
};

// Add floating animation delays for staggered effects
export const addStaggeredAnimations = () => {
  const staggerElements = document.querySelectorAll('[class*="stagger-"]');
  
  staggerElements.forEach((element) => {
    const classList = Array.from(element.classList);
    const staggerClass = classList.find(cls => cls.startsWith('stagger-'));
    
    if (staggerClass) {
      const delay = parseInt(staggerClass.split('-')[1]) * 100;
      (element as HTMLElement).style.animationDelay = `${delay}ms`;
    }
  });
};

// Enhanced mouse tracking for interactive elements
export const initMouseTracking = () => {
  const trackingElements = document.querySelectorAll('.mouse-track');
  
  trackingElements.forEach((element) => {
    element.addEventListener('mousemove', (e: Event) => {
      const rect = (element as HTMLElement).getBoundingClientRect();
      const x = (e as MouseEvent).clientX - rect.left;
      const y = (e as MouseEvent).clientY - rect.top;
      
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      
      const rotateX = (y - centerY) / 10;
      const rotateY = (centerX - x) / 10;
      
      (element as HTMLElement).style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`;
    });
    
    element.addEventListener('mouseleave', () => {
      (element as HTMLElement).style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)';
    });
  });
};