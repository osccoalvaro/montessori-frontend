document.addEventListener('DOMContentLoaded', () => {
    const carousel = document.querySelector('.testimonials-content');
    const slider = carousel.querySelector('.testimonials-slider');
    const track = carousel.querySelector('.testimonials-track');
    const prev = carousel.querySelector('.testimonials-prev');
    const next = carousel.querySelector('.testimonials-next');
    const pagination = carousel.querySelector('.testimonials-pagination');

    const slides = [...track.children];
    const total = slides.length;

    if (!total) return;

    let currentIndex = total;
    let isAnimating = false;
    let animationTimer;
    let startX = 0;
    let startY = 0;
    let pointerId = null;
    const AUTOPLAY_DELAY = 5000;
    let autoplayTimer;

    // Clonar tarjetas para crear el carrusel infinito
    const cloneSlide = slide => {
        const clone = slide.cloneNode(true);
        clone.setAttribute('aria-hidden', 'true');
        return clone;
    };

    track.prepend(...slides.map(cloneSlide));
    track.append(...slides.map(cloneSlide));

    // Crear indicadores de paginación
    const bullets = slides.map((_, index) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'testimonials-bullet';
        button.setAttribute('aria-label', `Ir al testimonio ${index + 1}`);
        button.addEventListener('click', () => {
            if (!isAnimating) {
                currentIndex = total + index;
                updateSlider();
                startAutoplay();
            }
        });
        pagination.appendChild(button);
        return button;
    });

    // Obtener el índice de la tarjeta original
    function getRealIndex() {
        return ((currentIndex - total) % total + total) % total;
    }

    // Actualizar los indicadores
    function updatePagination() {
        const realIndex = getRealIndex();
        bullets.forEach((bullet, index) => {
            const active = index === realIndex;
            bullet.classList.toggle('active', active);
            if (active) {
                bullet.setAttribute('aria-current', 'true');
            } else {
                bullet.removeAttribute('aria-current');
            }
        });
    }

    // Calcular la distancia de desplazamiento
    function getSlideWidth() {
        const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
        return slides[0].getBoundingClientRect().width + gap;
    }

    // Actualizar la posición del carrusel
    function updateSlider(animate = true) {
        clearTimeout(animationTimer);
        const reducedMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)'
        ).matches;
        animate = animate && !reducedMotion;
        track.style.transition = animate ? '' : 'none';
        track.style.transform =
            `translateX(${-currentIndex * getSlideWidth()}px)`;
        isAnimating = animate;
        updatePagination();
        if (animate) {
            animationTimer = setTimeout(finishTransition, 400);
        } else {
            track.getBoundingClientRect();
            track.style.transition = '';
        }
    }

    // Reiniciar silenciosamente al llegar a las tarjetas clonadas
    function finishTransition() {
        if (!isAnimating) return;
        clearTimeout(animationTimer);
        isAnimating = false;
        if (currentIndex < total || currentIndex >= total * 2) {
            currentIndex = total + getRealIndex();
            updateSlider(false);
        }
    }

    // Mover una tarjeta
    function moveSlide(direction) {
        if (isAnimating) return;
        currentIndex += direction;
        updateSlider();
        if (!isAnimating) {
            currentIndex = total + getRealIndex();
            updateSlider(false);
        }
    }

    function startAutoplay() {
        if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            return;
        }
        clearInterval(autoplayTimer);
        autoplayTimer = setInterval(() => {
            moveSlide(1);
        }, AUTOPLAY_DELAY);
    }

    function stopAutoplay() {
        clearInterval(autoplayTimer);
    }

    // Pausar al pasar el mouse sobre el carrusel
    slider.addEventListener('mouseenter', stopAutoplay);
    slider.addEventListener('mouseleave', startAutoplay);

    // Navegación mediante flechas
    next.addEventListener('click', () => {
        moveSlide(1);
        startAutoplay();
    });

    prev.addEventListener('click', () => {
        moveSlide(-1);
        startAutoplay();
    });

    // Finalizar la animación
    track.addEventListener('transitionend', event => {
        if (event.target === track && event.propertyName === 'transform') {
            finishTransition();
        }
    });

    // Swipe táctil
    slider.addEventListener('pointerdown', event => {
        if (!event.isPrimary) return;
        stopAutoplay();
        pointerId = event.pointerId;
        startX = event.clientX;
        startY = event.clientY;
        slider.classList.add('is-dragging');
        slider.setPointerCapture(pointerId);
    });

    slider.addEventListener('pointerup', event => {
        if (event.pointerId !== pointerId) return;
        const distanceX = startX - event.clientX;
        const distanceY = startY - event.clientY;
        pointerId = null;
        slider.classList.remove('is-dragging');
        if (
            Math.abs(distanceX) > 50 &&
            Math.abs(distanceX) > Math.abs(distanceY)
        ) {
            moveSlide(distanceX > 0 ? 1 : -1);
        }
        startAutoplay();
    });

    slider.addEventListener('pointercancel', () => {
        pointerId = null;
        slider.classList.remove('is-dragging');
        startAutoplay();
    });

    // Adaptar el carrusel cuando cambia su tamaño
    const resizeObserver = new ResizeObserver(() => {
        currentIndex = total + getRealIndex();
        updateSlider(false);
    });

    resizeObserver.observe(slider);

    // Posición inicial
    updateSlider(false);

    startAutoplay();
});