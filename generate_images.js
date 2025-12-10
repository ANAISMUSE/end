const fs = require('fs');
const path = require('path');

console.log('🚀 开始创建项目目录和占位图片...');

// 创建必要的文件夹结构
const folders = [
    'public',
    'public/css',
    'public/js',
    'public/images',
    'public/images/banners',
    'public/images/logos',
    'public/images/artists',
    'public/images/covers',
    'public/images/avatars',
    'public/images/news',
    'views',
    'views/partials',
    'data'
];

folders.forEach(folder => {
    const fullPath = path.join(__dirname, folder);
    if (!fs.existsSync(fullPath)) {
        fs.mkdirSync(fullPath, { recursive: true });
        console.log(`✅ 创建目录: ${folder}`);
    } else {
        console.log(`📁 目录已存在: ${folder}`);
    }
});

// 创建简单的占位文本文件
console.log('\n📄 创建占位说明文件...');

const placeholderFiles = [
    {
        path: 'public/images/README.txt',
        content: '图片目录说明\n' +
                '=============\n' +
                '请在此目录下放置以下图片：\n' +
                '1. banners/ - 横幅图片（800x400）\n' +
                '2. logos/ - 公司Logo\n' +
                '3. artists/ - 艺人照片\n' +
                '4. covers/ - 专辑封面\n' +
                '5. avatars/ - 用户头像\n' +
                '6. news/ - 新闻配图\n' +
                '\n' +
                '或者使用在线图片URL替代。\n' +
                '示例：https://picsum.photos/800/400\n'
    },
    {
        path: 'public/images/banners/README.txt',
        content: '将banner图片放置于此\n' +
                '推荐尺寸：800x400\n' +
                '可以使用在线图片：\n' +
                '- https://picsum.photos/800/400\n' +
                '- https://placekitten.com/800/400'
    }
];

placeholderFiles.forEach(file => {
    const fullPath = path.join(__dirname, file.path);
    fs.writeFileSync(fullPath, file.content, 'utf8');
    console.log(`📝 创建: ${file.path}`);
});

// 创建CSS文件
console.log('\n🎨 创建CSS文件...');
const styleCSS = `/* 基础样式 */
* {
    margin: 0;
    padding: 0;
    box-sizing: border-box;
}

body {
    font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
    background-color: #f8f9fa;
    color: #333;
}

.container {
    max-width: 1200px;
    margin: 0 auto;
    padding: 0 15px;
}

/* 导航栏 */
.navbar {
    background: linear-gradient(135deg, #FF4081, #3F51B5);
    padding: 1rem 0;
    box-shadow: 0 2px 10px rgba(0,0,0,0.1);
}

.navbar-brand {
    color: white;
    font-size: 1.5rem;
    font-weight: bold;
    text-decoration: none;
}

/* 卡片样式 */
.card {
    background: white;
    border-radius: 10px;
    box-shadow: 0 3px 10px rgba(0,0,0,0.1);
    padding: 1.5rem;
    margin-bottom: 1rem;
}

.card:hover {
    transform: translateY(-5px);
    transition: transform 0.3s ease;
}

/* 按钮样式 */
.btn {
    padding: 0.5rem 1rem;
    border: none;
    border-radius: 5px;
    cursor: pointer;
    font-weight: 500;
}

.btn-primary {
    background: linear-gradient(135deg, #FF4081, #3F51B5);
    color: white;
}

.btn-primary:hover {
    background: linear-gradient(135deg, #3F51B5, #FF4081);
}

/* 响应式设计 */
@media (max-width: 768px) {
    .container {
        padding: 0 10px;
    }
    
    .card {
        padding: 1rem;
    }
}`;

fs.writeFileSync(path.join(__dirname, 'public/css/style.css'), styleCSS, 'utf8');
console.log('✅ 创建: public/css/style.css');

// 创建JS文件
console.log('\n⚡ 创建JavaScript文件...');
const mainJS = `// 页面加载完成
document.addEventListener('DOMContentLoaded', function() {
    console.log('K-Pop Universe 已加载');
    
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
        toast.className = \`toast toast-\${type}\`;
        toast.innerHTML = \`
            <div class="toast-content">
                <span>\${message}</span>
                <button class="toast-close">&times;</button>
            </div>
        \`;
        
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
});`;

fs.writeFileSync(path.join(__dirname, 'public/js/main.js'), mainJS, 'utf8');
console.log('✅ 创建: public/js/main.js');

// 创建404页面
console.log('\n📄 创建404页面...');
const notFoundHTML = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>页面不存在 - K-Pop Universe</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <style>
        body {
            background: linear-gradient(135deg, #FF4081, #3F51B5);
            color: white;
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
        }
        .error-code {
            font-size: 8rem;
            font-weight: bold;
            margin-bottom: 1rem;
        }
    </style>
</head>
<body>
    <div class="container">
        <div class="error-code">404</div>
        <h1 class="mb-4">页面不存在</h1>
        <p class="lead mb-5">抱歉，您访问的页面不存在或已被移除。</p>
        <a href="/" class="btn btn-light btn-lg">
            <i class="bi bi-house-door me-2"></i>返回首页
        </a>
    </div>
</body>
</html>`;

fs.writeFileSync(path.join(__dirname, 'views/404.ejs'), notFoundHTML, 'utf8');
console.log('✅ 创建: views/404.ejs');

console.log('\n🎉 项目初始化完成！');
console.log('\n接下来运行:');
console.log('1. node init_db.js      # 初始化数据库');
console.log('2. npm run dev          # 启动开发服务器');
console.log('3. 访问 http://localhost:3000');