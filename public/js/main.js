// 页面加载完成
document.addEventListener('DOMContentLoaded', function() {
    console.log('K-Pop Universe 已加载');

    // 图片兜底处理：所有图片失败时尝试 data-fallback，否则用通用占位
    document.querySelectorAll('img').forEach(img => {
        const fallback = img.dataset.fallback || 'https://picsum.photos/400/300?blur=2';
        img.addEventListener('error', () => {
            if (img.dataset.errored) return; // 防止死循环
            img.dataset.errored = 'true';
            img.src = fallback;
        });
    });

    // 主题切换
    const themeToggle = document.getElementById('themeToggle');
    const bodyEl = document.body;
    const savedTheme = localStorage.getItem('kpop_theme') || 'light';
    if (savedTheme === 'dark') bodyEl.classList.add('dark-mode');
    if (themeToggle) {
        const updateIcon = () => {
            const icon = themeToggle.querySelector('i');
            if (!icon) return;
            if (bodyEl.classList.contains('dark-mode')) {
                icon.classList.remove('bi-moon');
                icon.classList.add('bi-sun');
            } else {
                icon.classList.remove('bi-sun');
                icon.classList.add('bi-moon');
            }
        };
        updateIcon();
        themeToggle.addEventListener('click', () => {
            bodyEl.classList.toggle('dark-mode');
            localStorage.setItem('kpop_theme', bodyEl.classList.contains('dark-mode') ? 'dark' : 'light');
            updateIcon();
        });
    }

    // 回到顶部
    const backToTop = document.getElementById('backToTop');
    if (backToTop) {
        backToTop.addEventListener('click', () => {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        });
        const toggleBackTop = () => {
            if (window.scrollY > 200) {
                backToTop.classList.add('show');
            } else {
                backToTop.classList.remove('show');
            }
        };
        toggleBackTop();
        window.addEventListener('scroll', toggleBackTop);
    }
    
    // 表单验证
    const forms = document.querySelectorAll('form');
    forms.forEach(form => {
        form.addEventListener('submit', function(e) {
            const required = form.querySelectorAll('[required]');
            let isValid = true;
            
            required.forEach(input => {
                if (!input.value.trim()) {
                    input.style.borderColor = '#FF4081';
                    isValid = false;
                } else {
                    input.style.borderColor = '';
                }
            });
            
            if (!isValid) {
                e.preventDefault();
                alert('请填写所有必填项');
            }
        });
    });
    
    // 显示消息
    window.showToast = function(message, type = 'info') {
        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <span>${message}</span>
                <button class="toast-close">&times;</button>
            </div>
        `;
        
        document.body.appendChild(toast);
        
        setTimeout(() => {
            toast.style.opacity = '0';
            setTimeout(() => toast.remove(), 300);
        }, 3000);
    };
});

// 导航激活状态
const currentPage = window.location.pathname;
document.querySelectorAll('.nav-link').forEach(link => {
    if (link.getAttribute('href') === currentPage) {
        link.classList.add('active');
    }
});