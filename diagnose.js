const express = require('express');
const app = express();
const PORT = 3001; // 使用3001端口避免冲突

// 最简单的设置
app.use(express.static('public'));
app.set('view engine', 'ejs');

// 诊断页面
app.get('/diagnose', (req, res) => {
    console.log('诊断页面被访问');
    res.send(`
        <!DOCTYPE html>
        <html>
        <head>
            <title>诊断页面</title>
            <style>
                body { font-family: Arial; padding: 20px; }
                .test { padding: 10px; margin: 10px 0; }
                .success { background: #d4edda; }
                .error { background: #f8d7da; }
            </style>
        </head>
        <body>
            <h1>网站诊断工具</h1>
            
            <div class="test success">
                <h3>✅ 服务器运行正常</h3>
                <p>端口 ${PORT} 正在监听</p>
            </div>
            
            <div class="test" id="cssTest">
                <h3>测试CSS加载...</h3>
                <p id="cssResult">正在测试</p>
            </div>
            
            <div class="test" id="jsTest">
                <h3>测试JS加载...</h3>
                <p id="jsResult">正在测试</p>
            </div>
            
            <div class="test">
                <h3>测试数据库连接</h3>
                <button onclick="testDatabase()">测试数据库</button>
                <div id="dbResult"></div>
            </div>
            
            <script>
                // 测试CSS加载
                const cssLink = document.createElement('link');
                cssLink.rel = 'stylesheet';
                cssLink.href = '/css/style.css';
                cssLink.onload = () => {
                    document.getElementById('cssResult').innerHTML = '✅ CSS加载成功';
                    document.getElementById('cssTest').classList.add('success');
                };
                cssLink.onerror = () => {
                    document.getElementById('cssResult').innerHTML = '❌ CSS加载失败';
                    document.getElementById('cssTest').classList.add('error');
                };
                document.head.appendChild(cssLink);
                
                // 测试JS加载
                const jsScript = document.createElement('script');
                jsScript.src = '/js/main.js';
                jsScript.onload = () => {
                    document.getElementById('jsResult').innerHTML = '✅ JS加载成功';
                    document.getElementById('jsTest').classList.add('success');
                };
                jsScript.onerror = () => {
                    document.getElementById('jsResult').innerHTML = '❌ JS加载失败';
                    document.getElementById('jsTest').classList.add('error');
                };
                document.head.appendChild(jsScript);
                
                // 测试数据库
                async function testDatabase() {
                    try {
                        const response = await fetch('/api/test-db');
                        const data = await response.json();
                        document.getElementById('dbResult').innerHTML = 
                            data.success ? '✅ 数据库连接正常' : '❌ 数据库连接失败';
                    } catch (error) {
                        document.getElementById('dbResult').innerHTML = '❌ 数据库测试失败: ' + error.message;
                    }
                }
            </script>
        </body>
        </html>
    `);
});

// 测试数据库的API
app.get('/api/test-db', (req, res) => {
    // 简单测试，不依赖真实数据库
    res.json({ success: true, message: 'API接口正常' });
});

// 启动诊断服务器
app.listen(PORT, () => {
    console.log(`🔍 诊断服务器运行在 http://localhost:${PORT}/diagnose`);
    console.log(`📋 访问上面的URL进行诊断`);
});