class KPopCarousel {
    constructor(elementId, options = {}) {
        this.container = document.getElementById(elementId);
        if (!this.container) return;
        
        this.options = {
            autoplay: true,
            interval: 5000,
            indicators: true,
            controls: true,
            ...options
        };
        
        this.slides = this.container.querySelectorAll('.carousel-item');
        this.currentIndex = 0;
        this.timer = null;
        
        this.init();
    }
    
    init() {
        // 初始化第一个slide
        this.slides[0].classList.add('active');
        
        // 添加指示器
        if (this.options.indicators) {
            this.createIndicators();
        }
        
        // 添加控制按钮
        if (this.options.controls) {
            this.createControls();
        }
        
        // 开始自动播放
        if (this.options.autoplay) {
            this.startAutoplay();
        }
        
        // 添加触摸支持
        this.addTouchSupport();
        
        // 键盘控制
        this.addKeyboardSupport();
    }
    
    createIndicators() {
        const indicators = document.createElement('div');
        indicators.className = 'carousel-indicators';
        
        this.slides.forEach((_, index) => {
            const indicator = document.createElement('button');
            indicator.type = 'button';
            indicator.setAttribute('data-bs-target', `#${this.container.id}`);
            indicator.setAttribute('data-bs-slide-to', index);
            indicator.setAttribute('aria-label', `Slide ${index + 1}`);
            
            if (index === 0) {
                indicator.classList.add('active');
                indicator.setAttribute('aria-current', 'true');
            }
            
            indicator.addEventListener('click', () => {
                this.goToSlide(index);
            });
            
            indicators.appendChild(indicator);
        });
        
        this.container.appendChild(indicators);
    }
    
    createControls() {
        // 上一张按钮
        const prevButton = document.createElement('button');
        prevButton.className = 'carousel-control-prev';
        prevButton.type = 'button';
        prevButton.innerHTML = `
            <span class="carousel-control-prev-icon" aria-hidden="true"></span>
            <span class="visually-hidden">Previous</span>
        `;
        prevButton.addEventListener('click', () => {
            this.prevSlide();
        });
        
        // 下一张按钮
        const nextButton = document.createElement('button');
        nextButton.className = 'carousel-control-next';
        nextButton.type = 'button';
        nextButton.innerHTML = `
            <span class="carousel-control-next-icon" aria-hidden="true"></span>
            <span class="visually-hidden">Next</span>
        `;
        nextButton.addEventListener('click', () => {
            this.nextSlide();
        });
        
        this.container.appendChild(prevButton);
        this.container.appendChild(nextButton);
    }
    
    addTouchSupport() {
        let touchStartX = 0;
        let touchEndX = 0;
        
        this.container.addEventListener('touchstart', (e) => {
            touchStartX = e.changedTouches[0].screenX;
        });
        
        this.container.addEventListener('touchend', (e) => {
            touchEndX = e.changedTouches[0].screenX;
            this.handleSwipe(touchStartX, touchEndX);
        });
    }
    
    handleSwipe(startX, endX) {
        const threshold = 50;
        const diff = startX - endX;
        
        if (Math.abs(diff) > threshold) {
            if (diff > 0) {
                this.nextSlide();
            } else {
                this.prevSlide();
            }
        }
    }
    
    addKeyboardSupport() {
        document.addEventListener('keydown', (e) => {
            if (e.target !== this.container && !this.container.contains(e.target)) return;
            
            switch(e.key) {
                case 'ArrowLeft':
                    this.prevSlide();
                    break;
                case 'ArrowRight':
                    this.nextSlide();
                    break;
                case 'Home':
                    this.goToSlide(0);
                    break;
                case 'End':
                    this.goToSlide(this.slides.length - 1);
                    break;
            }
        });
    }
    
    goToSlide(index) {
        // 确保索引在范围内
        if (index < 0) index = this.slides.length - 1;
        if (index >= this.slides.length) index = 0;
        
        // 更新当前slide
        this.slides[this.currentIndex].classList.remove('active');
        this.slides[index].classList.add('active');
        
        // 更新指示器
        const indicators = this.container.querySelectorAll('.carousel-indicators button');
        if (indicators.length > 0) {
            indicators[this.currentIndex].classList.remove('active');
            indicators[this.currentIndex].removeAttribute('aria-current');
            indicators[index].classList.add('active');
            indicators[index].setAttribute('aria-current', 'true');
        }
        
        // 触发自定义事件
        const event = new CustomEvent('slideChanged', {
            detail: {
                previousIndex: this.currentIndex,
                currentIndex: index,
                slide: this.slides[index]
            }
        });
        this.container.dispatchEvent(event);
        
        this.currentIndex = index;
        
        // 重置自动播放
        if (this.options.autoplay) {
            this.resetAutoplay();
        }
    }
    
    nextSlide() {
        this.goToSlide(this.currentIndex + 1);
    }
    
    prevSlide() {
        this.goToSlide(this.currentIndex - 1);
    }
    
    startAutoplay() {
        if (this.timer) {
            clearInterval(this.timer);
        }
        
        this.timer = setInterval(() => {
            this.nextSlide();
        }, this.options.interval);
        
        // 鼠标悬停时暂停
        this.container.addEventListener('mouseenter', () => {
            if (this.timer) {
                clearInterval(this.timer);
                this.timer = null;
            }
        });
        
        // 鼠标离开时恢复
        this.container.addEventListener('mouseleave', () => {
            if (this.options.autoplay && !this.timer) {
                this.startAutoplay();
            }
        });
    }
    
    resetAutoplay() {
        if (this.options.autoplay && this.timer) {
            clearInterval(this.timer);
            this.startAutoplay();
        }
    }
    
    stopAutoplay() {
        if (this.timer) {
            clearInterval(this.timer);
            this.timer = null;
        }
    }
    
    updateOptions(newOptions) {
        this.options = { ...this.options, ...newOptions };
        
        if (this.options.autoplay) {
            this.startAutoplay();
        } else {
            this.stopAutoplay();
        }
    }
    
    destroy() {
        this.stopAutoplay();
        
        // 移除事件监听器
        const prevButton = this.container.querySelector('.carousel-control-prev');
        const nextButton = this.container.querySelector('.carousel-control-next');
        const indicators = this.container.querySelectorAll('.carousel-indicators button');
        
        if (prevButton) prevButton.remove();
        if (nextButton) nextButton.remove();
        if (indicators) {
            indicators.forEach(indicator => indicator.remove());
        }
    }
}

// 自动初始化所有轮播图
document.addEventListener('DOMContentLoaded', function() {
    const carousels = document.querySelectorAll('[data-carousel="kpop"]');
    
    carousels.forEach((carousel, index) => {
        const options = {
            autoplay: carousel.dataset.autoplay === 'true',
            interval: parseInt(carousel.dataset.interval) || 5000,
            indicators: carousel.dataset.indicators !== 'false',
            controls: carousel.dataset.controls !== 'false'
        };
        
        // 生成唯一ID
        const carouselId = carousel.id || `kpop-carousel-${index}`;
        carousel.id = carouselId;
        
        // 初始化轮播图
        window[carouselId] = new KPopCarousel(carouselId, options);
        
        // 添加自定义事件监听
        carousel.addEventListener('slideChanged', (e) => {
            console.log(`Slide changed from ${e.detail.previousIndex} to ${e.detail.currentIndex}`);
        });
    });
});

// 导出为全局变量
if (typeof window !== 'undefined') {
    window.KPopCarousel = KPopCarousel;
}