require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');
const bodyParser = require('body-parser');
const sqlite3 = require('sqlite3').verbose();

// 创建Express应用
const app = express();
const PORT = process.env.PORT || 3000;

// 数据库连接
const db = new sqlite3.Database('./data/kpop.db', (err) => {
    if (err) {
        console.error('❌ 数据库连接失败:', err.message);
    } else {
        console.log('✅ 已连接到SQLite数据库');
        // 启用外键约束
        db.run('PRAGMA foreign_keys = ON');
    }
});

// 中间件配置
app.use(bodyParser.urlencoded({ extended: true }));
app.use(bodyParser.json());
app.use(express.static(path.join(__dirname, 'public')));

// Session配置
app.use(session({
    secret: process.env.SESSION_SECRET || 'kpop_universe_secret_key_2024',
    resave: false,
    saveUninitialized: false,
    cookie: {
        secure: process.env.NODE_ENV === 'production',
        maxAge: 24 * 60 * 60 * 1000, // 24小时
        httpOnly: true
    }
}));

// 模板引擎配置
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// 全局变量中间件 - 传递用户信息到所有模板
app.use((req, res, next) => {
    res.locals.user = req.session.user;
    res.locals.currentPage = '';
    res.locals.title = 'K-Pop Universe';
    next();
});

// 登录检查中间件
const requireLogin = (req, res, next) => {
    if (!req.session.user) {
        req.session.returnTo = req.originalUrl;
        return res.redirect('/login');
    }
    next();
};

// ==================== 路由定义 ====================

// 首页
app.get('/', async (req, res) => {
    try {
        // 获取热门歌曲
        const songs = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM songs ORDER BY popularity DESC LIMIT 6', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // 获取热门社区
        const communities = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM communities ORDER BY members DESC LIMIT 4', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // 获取热门艺人
        const artists = await new Promise((resolve, reject) => {
            db.all('SELECT artist, COUNT(*) as song_count FROM songs GROUP BY artist ORDER BY song_count DESC LIMIT 4', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows.map(row => ({ name: row.artist, songCount: row.song_count })));
            });
        });

        res.render('index', {
            title: '首页 - K-Pop Universe',
            currentPage: 'home',
            songs: songs || [],
            communities: communities || [],
            artists: artists || []
        });
    } catch (error) {
        console.error('首页数据获取错误:', error);
        res.render('index', {
            title: '首页 - K-Pop Universe',
            currentPage: 'home',
            songs: [],
            communities: [],
            artists: []
        });
    }
});

// 音乐推荐页面
app.get('/recommend', async (req, res) => {
    try {
        const mood = req.query.mood || 'all';
        const genre = req.query.genre || 'all';
        
        let query = 'SELECT * FROM songs WHERE 1=1';
        const params = [];
        
        if (mood !== 'all') {
            query += ' AND mood = ?';
            params.push(mood);
        }
        
        if (genre !== 'all') {
            query += ' AND genre = ?';
            params.push(genre);
        }
        
        query += ' ORDER BY popularity DESC';
        
        const songs = await new Promise((resolve, reject) => {
            db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // 获取所有心情和曲风用于筛选
        const moods = await new Promise((resolve, reject) => {
            db.all('SELECT DISTINCT mood FROM songs WHERE mood IS NOT NULL', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows.map(row => row.mood));
            });
        });

        const genres = await new Promise((resolve, reject) => {
            db.all('SELECT DISTINCT genre FROM songs WHERE genre IS NOT NULL', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows.map(row => row.genre));
            });
        });

        res.render('recommend', {
            title: '音乐推荐 - K-Pop Universe',
            currentPage: 'recommend',
            songs: songs || [],
            currentMood: mood,
            currentGenre: genre,
            moods: moods || [],
            genres: genres || []
        });
    } catch (error) {
        console.error('推荐页面错误:', error);
        res.render('recommend', {
            title: '音乐推荐 - K-Pop Universe',
            currentPage: 'recommend',
            songs: [],
            currentMood: 'all',
            currentGenre: 'all',
            moods: [],
            genres: []
        });
    }
});

// 社区首页：默认展示一个社区（取数据库第一条，没有则用预设）
app.get('/communities', async (req, res) => {
    try {
        const communities = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM communities ORDER BY members DESC', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const fallbackCommunity = { 
            id: 1, 
            name: 'HYBE', 
            logo: 'hybe.png', 
            members: 50000, 
            posts: 12000 
        };

        const community = communities && communities.length > 0 ? communities[0] : fallbackCommunity;

        res.render('communities', {
            title: '粉丝社区 - K-Pop Universe',
            currentPage: 'communities',
            user: req.session.user || null,
            community
        });
    } catch (error) {
        console.error('社区页面错误:', error);
        res.render('communities', {
            title: '粉丝社区 - K-Pop Universe',
            currentPage: 'communities',
            user: req.session.user || null,
            community: { id: 0, name: '社区加载失败', logo: 'hybe.png', members: 0, posts: 0 }
        });
    }
});

// 具体社区页面
app.get('/community/:id', async (req, res) => {
    try {
        const communityId = parseInt(req.params.id);
        
        // 获取社区信息
        const community = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM communities WHERE id = ?', [communityId], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!community) {
            return res.status(404).render('404', {
                title: '社区不存在 - K-Pop Universe',
                currentPage: 'communities'
            });
        }

        // 获取社区帖子
        const posts = await new Promise((resolve, reject) => {
            db.all(`
                SELECT p.*, u.username, u.avatar 
                FROM posts p 
                JOIN users u ON p.user_id = u.id 
                WHERE p.community_id = ? 
                ORDER BY p.created_at DESC 
                LIMIT 20
            `, [communityId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.render('community', {
            title: `${community.name} - K-Pop Universe`,
            currentPage: 'communities',
            community: community,
            posts: posts || []
        });
    } catch (error) {
        console.error('社区详情页面错误:', error);
        res.status(500).render('error', {
            title: '服务器错误 - K-Pop Universe',
            message: '加载社区信息时发生错误'
        });
    }
});

// 创建帖子
app.post('/community/:id/post', requireLogin, async (req, res) => {
    try {
        const communityId = parseInt(req.params.id);
        const { title, content } = req.body;
        const userId = req.session.user.id;

        if (!title || !content) {
            req.session.error = '标题和内容不能为空';
            return res.redirect(`/community/${communityId}`);
        }

        await new Promise((resolve, reject) => {
            db.run(
                'INSERT INTO posts (title, content, user_id, community_id) VALUES (?, ?, ?, ?)',
                [title, content, userId, communityId],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        // 更新社区帖子计数
        await new Promise((resolve, reject) => {
            db.run(
                'UPDATE communities SET posts = posts + 1 WHERE id = ?',
                [communityId],
                (err) => {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });

        req.session.success = '帖子发布成功！';
        res.redirect(`/community/${communityId}`);
    } catch (error) {
        console.error('发布帖子错误:', error);
        req.session.error = '发布帖子失败，请稍后重试';
        res.redirect(`/community/${req.params.id}`);
    }
});

// 艺人列表页面
app.get('/artists', async (req, res) => {
    try {
        // 从数据库获取所有艺人
        const artists = await new Promise((resolve, reject) => {
            db.all(`
                SELECT 
                    artist as name,
                    COUNT(*) as song_count,
                    AVG(popularity) as avg_popularity,
                    MIN(release_date) as debut_date,
                    'HYBE' as company,  -- 你需要根据实际情况调整
                    'group' as type,
                    COUNT(DISTINCT artist) as members
                FROM songs 
                GROUP BY artist
                ORDER BY avg_popularity DESC
            `, [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // 为每个艺人添加 id（如果数据库没有）
        const artistsWithId = artists.map((artist, index) => ({
            id: index + 1,
            name: artist.name,
            company: artist.company || 'Unknown',
            members: artist.members || 1,
            debut: artist.debut_date || new Date(),
            popularity: Math.round(artist.avg_popularity || 0)
        }));

        res.render('artists', {
            title: '艺人库 - K-Pop Universe',
            currentPage: 'artists',
            user: req.session.user || null,
            artists: artistsWithId || []
        });
    } catch (error) {
        console.error('艺人列表页面错误:', error);
        res.render('artists', {
            title: '艺人库 - K-Pop Universe',
            currentPage: 'artists',
            user: req.session.user || null,
            artists: []
        });
    }
});

// 榜单页面
app.get('/charts', async (req, res) => {
    try {
        const realtimeChart = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM songs ORDER BY popularity DESC LIMIT 10', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        const newChart = await new Promise((resolve, reject) => {
            db.all('SELECT * FROM songs ORDER BY release_date DESC LIMIT 10', [], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.render('charts', {
            title: '实时榜单 - K-Pop Universe',
            currentPage: 'charts',
            user: req.session.user || null,
            realtimeChart: realtimeChart || [],
            newChart: newChart || []
        });
    } catch (error) {
        console.error('榜单页面错误:', error);
        res.render('charts', {
            title: '实时榜单 - K-Pop Universe',
            currentPage: 'charts',
            user: req.session.user || null,
            realtimeChart: [],
            newChart: []
        });
    }
});

// 新闻页面
app.get('/news', async (req, res) => {
    try {
        // 模拟新闻数据
        const news = [
            { id: 1, title: 'BTS宣布2024世界巡演', date: '2024-03-15', category: '演唱会', summary: 'BTS刚刚官方宣布了2024年世界巡演计划' },
            { id: 2, title: 'BLACKPINK新专辑预告发布', date: '2024-03-10', category: '回归', summary: 'BLACKPINK通过官方社交媒体公开了新专辑概念照' },
            { id: 3, title: 'TWICE荣获金唱片大奖', date: '2024-03-05', category: '获奖', summary: 'TWICE在第35届金唱片大奖获得最佳女子组合奖' },
            { id: 4, title: 'EXO成员伯贤发布个人单曲', date: '2024-02-28', category: 'Solo', summary: 'EXO成员伯贤发布了个人单曲《Bambi》' },
            { id: 5, title: 'Red Velvet举办线上粉丝见面会', date: '2024-02-25', category: '活动', summary: 'Red Velvet通过线上平台举办了特别粉丝见面会' }
        ];

        res.render('news', {
            title: '最新资讯 - K-Pop Universe',
            currentPage: 'news',
            news: news
        });
    } catch (error) {
        console.error('新闻页面错误:', error);
        res.render('news', {
            title: '最新资讯 - K-Pop Universe',
            currentPage: 'news',
            news: []
        });
    }
});

// 登录页面
app.get('/login', (req, res) => {
    if (req.session.user) {
        return res.redirect('/');
    }
    
    const error = req.session.error;
    const success = req.session.success;
    delete req.session.error;
    delete req.session.success;

    res.render('login', {
        title: '登录 - K-Pop Universe',
        currentPage: 'login',
        error: error,
        success: success
    });
});

// 登录处理
app.post('/login', async (req, res) => {
    try {
        const { username, password } = req.body;
        
        if (!username || !password) {
            req.session.error = '用户名和密码不能为空';
            return res.redirect('/login');
        }

        const user = await new Promise((resolve, reject) => {
            db.get('SELECT * FROM users WHERE username = ? AND password = ?', 
                  [username, password], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (!user) {
            req.session.error = '用户名或密码错误';
            return res.redirect('/login');
        }

        // 移除密码字段
        delete user.password;
        req.session.user = user;

        // 重定向到原始页面或首页
        const returnTo = req.session.returnTo || '/';
        delete req.session.returnTo;
        res.redirect(returnTo);
    } catch (error) {
        console.error('登录错误:', error);
        req.session.error = '登录失败，请稍后重试';
        res.redirect('/login');
    }
});

// 注册页面
app.get('/register', (req, res) => {
    if (req.session.user) {
        return res.redirect('/');
    }
    
    const error = req.session.error;
    delete req.session.error;

    res.render('register', {
        title: '注册 - K-Pop Universe',
        currentPage: 'register',
        error: error
    });
});

// 注册处理
app.post('/register', async (req, res) => {
    try {
        const { username, email, password, confirmPassword } = req.body;
        
        // 验证输入
        if (!username || !email || !password || !confirmPassword) {
            req.session.error = '所有字段都必须填写';
            return res.redirect('/register');
        }

        if (password !== confirmPassword) {
            req.session.error = '两次密码不一致';
            return res.redirect('/register');
        }

        if (password.length < 6) {
            req.session.error = '密码长度至少6位';
            return res.redirect('/register');
        }

        // 检查用户名是否已存在
        const existingUser = await new Promise((resolve, reject) => {
            db.get('SELECT id FROM users WHERE username = ? OR email = ?', 
                  [username, email], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        if (existingUser) {
            req.session.error = '用户名或邮箱已被注册';
            return res.redirect('/register');
        }

        // 创建新用户
        const result = await new Promise((resolve, reject) => {
            db.run(
                'INSERT INTO users (username, email, password, avatar) VALUES (?, ?, ?, ?)',
                [username, email, password, 'default.png'],
                function(err) {
                    if (err) reject(err);
                    else resolve(this.lastID);
                }
            );
        });

        // 获取新创建的用户
        const newUser = await new Promise((resolve, reject) => {
            db.get('SELECT id, username, email, avatar FROM users WHERE id = ?', 
                  [result], (err, row) => {
                if (err) reject(err);
                else resolve(row);
            });
        });

        req.session.user = newUser;
        req.session.success = '注册成功！欢迎加入K-Pop Universe';
        res.redirect('/');
    } catch (error) {
        console.error('注册错误:', error);
        req.session.error = '注册失败，请稍后重试';
        res.redirect('/register');
    }
});

// 个人中心页面
app.get('/profile', requireLogin, async (req, res) => {
    try {
        const userId = req.session.user.id;
        
        // 获取用户收藏
        const favorites = await new Promise((resolve, reject) => {
            db.all(`
                SELECT s.* 
                FROM favorites f 
                JOIN songs s ON f.song_id = s.id 
                WHERE f.user_id = ? 
                ORDER BY f.created_at DESC 
                LIMIT 10
            `, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        // 获取用户帖子
        const userPosts = await new Promise((resolve, reject) => {
            db.all(`
                SELECT p.*, c.name as community_name 
                FROM posts p 
                JOIN communities c ON p.community_id = c.id 
                WHERE p.user_id = ? 
                ORDER BY p.created_at DESC 
                LIMIT 10
            `, [userId], (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.render('profile', {
            title: '个人中心 - K-Pop Universe',
            currentPage: 'profile',
            user: req.session.user,
            favorites: favorites || [],
            posts: userPosts || []
        });
    } catch (error) {
        console.error('个人中心页面错误:', error);
        res.status(500).render('error', {
            title: '服务器错误 - K-Pop Universe',
            message: '加载个人中心时发生错误'
        });
    }
});

// 更新个人资料
app.post('/profile/update', requireLogin, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const { nickname, bio } = req.body;

        await new Promise((resolve, reject) => {
            db.run(
                'UPDATE users SET nickname = ?, bio = ? WHERE id = ?',
                [nickname || '', bio || '', userId],
                (err) => {
                    if (err) reject(err);
                    else resolve();
                }
            );
        });

        // 更新session中的用户信息
        req.session.user.nickname = nickname;
        req.session.user.bio = bio;

        req.session.success = '个人资料更新成功！';
        res.redirect('/profile');
    } catch (error) {
        console.error('更新个人资料错误:', error);
        req.session.error = '更新失败，请稍后重试';
        res.redirect('/profile');
    }
});

// 添加收藏
app.post('/favorite/:songId', requireLogin, async (req, res) => {
    try {
        const userId = req.session.user.id;
        const songId = parseInt(req.params.songId);

        // 检查是否已收藏
        const existing = await new Promise((resolve, reject) => {
            db.get(
                'SELECT id FROM favorites WHERE user_id = ? AND song_id = ?',
                [userId, songId],
                (err, row) => {
                    if (err) reject(err);
                    else resolve(row);
                }
            );
        });

        if (existing) {
            // 取消收藏
            await new Promise((resolve, reject) => {
                db.run(
                    'DELETE FROM favorites WHERE user_id = ? AND song_id = ?',
                    [userId, songId],
                    (err) => {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
            res.json({ success: true, action: 'removed', message: '已取消收藏' });
        } else {
            // 添加收藏
            await new Promise((resolve, reject) => {
                db.run(
                    'INSERT INTO favorites (user_id, song_id) VALUES (?, ?)',
                    [userId, songId],
                    (err) => {
                        if (err) reject(err);
                        else resolve();
                    }
                );
            });
            res.json({ success: true, action: 'added', message: '收藏成功' });
        }
    } catch (error) {
        console.error('收藏操作错误:', error);
        res.status(500).json({ success: false, message: '操作失败' });
    }
});

// 退出登录
app.get('/logout', (req, res) => {
    req.session.destroy((err) => {
        if (err) {
            console.error('退出登录错误:', err);
        }
        res.redirect('/');
    });
});

// ==================== API接口 ====================

// 获取歌曲列表API
app.get('/api/songs', async (req, res) => {
    try {
        const { mood, genre, limit } = req.query;
        
        let query = 'SELECT * FROM songs WHERE 1=1';
        const params = [];
        
        if (mood && mood !== 'all') {
            query += ' AND mood = ?';
            params.push(mood);
        }
        
        if (genre && genre !== 'all') {
            query += ' AND genre = ?';
            params.push(genre);
        }
        
        query += ' ORDER BY popularity DESC';
        
        if (limit) {
            query += ' LIMIT ?';
            params.push(parseInt(limit));
        }
        
        const songs = await new Promise((resolve, reject) => {
            db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.json({ success: true, data: songs || [] });
    } catch (error) {
        console.error('API获取歌曲错误:', error);
        res.status(500).json({ success: false, message: '获取数据失败' });
    }
});

// 搜索API
app.get('/api/search', async (req, res) => {
    try {
        const { q, type } = req.query;
        
        if (!q) {
            return res.json({ success: true, data: [] });
        }
        
        let query = '';
        const params = [`%${q}%`];
        
        switch (type) {
            case 'song':
                query = 'SELECT * FROM songs WHERE title LIKE ? OR artist LIKE ?';
                params.push(`%${q}%`);
                break;
            case 'artist':
                query = 'SELECT DISTINCT artist FROM songs WHERE artist LIKE ?';
                break;
            default:
                query = 'SELECT * FROM songs WHERE title LIKE ? OR artist LIKE ?';
                params.push(`%${q}%`);
        }
        
        const results = await new Promise((resolve, reject) => {
            db.all(query, params, (err, rows) => {
                if (err) reject(err);
                else resolve(rows);
            });
        });

        res.json({ success: true, data: results || [] });
    } catch (error) {
        console.error('搜索API错误:', error);
        res.status(500).json({ success: false, message: '搜索失败' });
    }
});

// ==================== 错误处理 ====================

// 404处理
app.use((req, res) => {
    res.status(404).render('404', {
        title: '页面不存在 - K-Pop Universe',
        currentPage: ''
    });
});

// 全局错误处理
app.use((err, req, res, next) => {
    console.error('服务器错误:', err.stack);
    res.status(500).render('error', {
        title: '服务器错误 - K-Pop Universe',
        currentPage: '',
        message: '服务器内部错误，请稍后再试'
    });
});

// ==================== 服务器启动 ====================

// 检查数据库表是否存在，如果不存在则创建
const checkAndCreateTables = () => {
    const tables = [
        `CREATE TABLE IF NOT EXISTS users (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            username TEXT UNIQUE NOT NULL,
            email TEXT UNIQUE NOT NULL,
            password TEXT NOT NULL,
            avatar TEXT DEFAULT 'default.png',
            nickname TEXT,
            gender TEXT,
            birthdate TEXT,
            country TEXT,
            bio TEXT,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS songs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            artist TEXT NOT NULL,
            album TEXT,
            genre TEXT,
            mood TEXT,
            cover TEXT,
            release_date TEXT,
            duration TEXT,
            popularity INTEGER DEFAULT 0
        )`,
        `CREATE TABLE IF NOT EXISTS communities (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            logo TEXT,
            description TEXT,
            members INTEGER DEFAULT 0,
            posts INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )`,
        `CREATE TABLE IF NOT EXISTS posts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            user_id INTEGER,
            community_id INTEGER,
            likes INTEGER DEFAULT 0,
            comments INTEGER DEFAULT 0,
            views INTEGER DEFAULT 0,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (community_id) REFERENCES communities(id)
        )`,
        `CREATE TABLE IF NOT EXISTS favorites (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            user_id INTEGER,
            song_id INTEGER,
            created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (user_id) REFERENCES users(id),
            FOREIGN KEY (song_id) REFERENCES songs(id)
        )`
    ];

    tables.forEach((sql, index) => {
        db.run(sql, (err) => {
            if (err) {
                console.error(`❌ 创建表 ${index + 1} 失败:`, err.message);
            }
        });
    });
};

// 启动服务器
const startServer = () => {
    // 检查并创建表
    checkAndCreateTables();

    app.listen(PORT, () => {
        console.log('🎉 ==========================================');
        console.log('🚀 K-Pop Universe 服务器启动成功！');
        console.log(`📡 访问地址: http://localhost:${PORT}`);
        console.log('👤 测试账号信息:');
        console.log('   用户名: kpopfan');
        console.log('   密  码: 123456');
        console.log('   邮  箱: fan@test.com');
        console.log('🎵 ==========================================');
        console.log('\n💡 可用功能:');
        console.log('   ✅ 用户注册/登录/个人中心');
        console.log('   ✅ 音乐推荐与筛选');
        console.log('   ✅ 粉丝社区与发帖');
        console.log('   ✅ 艺人资料与作品');
        console.log('   ✅ 实时音乐榜单');
        console.log('   ✅ 最新资讯浏览');
        console.log('   ✅ 歌曲收藏功能');
        console.log('🎉 ==========================================');
    });
};

// 处理进程退出
process.on('SIGINT', () => {
    console.log('\n🔄 正在关闭服务器...');
    db.close((err) => {
        if (err) {
            console.error('❌ 关闭数据库连接失败:', err.message);
        } else {
            console.log('✅ 数据库连接已关闭');
        }
        console.log('👋 服务器已停止');
        process.exit(0);
    });
});

process.on('uncaughtException', (err) => {
    console.error('❌ 未捕获的异常:', err);
});

process.on('unhandledRejection', (reason, promise) => {
    console.error('❌ 未处理的Promise拒绝:', reason);
});

// 启动服务器
startServer();

// 导出app用于测试
module.exports = app;