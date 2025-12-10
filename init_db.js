const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const path = require('path');

console.log('🗄️ 开始初始化数据库...');

// 确保data目录存在
const dataDir = path.join(__dirname, 'data');
if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
    console.log('✅ 创建目录: data');
}

// 数据库路径
const dbPath = path.join(dataDir, 'kpop.db');

// 如果数据库文件已存在，先备份
if (fs.existsSync(dbPath)) {
    const backupPath = dbPath + '.backup';
    fs.copyFileSync(dbPath, backupPath);
    console.log('📋 数据库已存在，创建备份:', backupPath);
}

// 连接数据库
const db = new sqlite3.Database(dbPath, (err) => {
    if (err) {
        console.error('❌ 数据库连接失败:', err.message);
        return;
    }
    console.log('✅ 成功连接到SQLite数据库');
    console.log('📁 数据库文件:', dbPath);
    
    // 开启外键约束
    db.run('PRAGMA foreign_keys = ON');
    
    // 初始化表
    initTables(db);
});

function initTables(db) {
    console.log('\n📊 创建数据表...');
    
    // 用户表
    db.run(`CREATE TABLE IF NOT EXISTS users (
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
    )`, (err) => {
        if (err) console.error('❌ 创建users表失败:', err.message);
        else console.log('✅ 创建表: users');
    });

    // 歌曲表
    db.run(`CREATE TABLE IF NOT EXISTS songs (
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
    )`, (err) => {
        if (err) console.error('❌ 创建songs表失败:', err.message);
        else console.log('✅ 创建表: songs');
    });

    // 社区表
    db.run(`CREATE TABLE IF NOT EXISTS communities (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        logo TEXT,
        description TEXT,
        members INTEGER DEFAULT 0,
        posts INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) console.error('❌ 创建communities表失败:', err.message);
        else console.log('✅ 创建表: communities');
    });

    // 帖子表
    db.run(`CREATE TABLE IF NOT EXISTS posts (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        content TEXT NOT NULL,
        user_id INTEGER,
        community_id INTEGER,
        likes INTEGER DEFAULT 0,
        comments INTEGER DEFAULT 0,
        views INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) console.error('❌ 创建posts表失败:', err.message);
        else console.log('✅ 创建表: posts');
    });

    // 收藏表
    db.run(`CREATE TABLE IF NOT EXISTS favorites (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id INTEGER,
        song_id INTEGER,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )`, (err) => {
        if (err) console.error('❌ 创建favorites表失败:', err.message);
        else console.log('✅ 创建表: favorites');
    });

    // 所有表创建完成后插入示例数据
    setTimeout(() => {
        insertSampleData(db);
    }, 1000);
}

function insertSampleData(db) {
    console.log('\n📝 插入示例数据...');
    
    // 先检查是否已有数据
    db.get("SELECT COUNT(*) as count FROM users", [], (err, row) => {
        if (err) {
            console.error('❌ 查询用户数失败:', err.message);
            closeDatabase(db);
            return;
        }
        
        if (row && row.count > 0) {
            console.log('ℹ️  数据库中已有数据，跳过示例数据插入');
            closeDatabase(db);
            return;
        }
        
        console.log('🔄 开始插入示例数据...');
        
        // 插入用户
        const users = [
            ['kpopfan', 'fan@test.com', '123456', 'default.png', 'K-Pop爱好者', 'male', '1995-06-15', 'CN', '热爱K-Pop音乐！'],
            ['musiclover', 'music@test.com', '123456', 'user1.png', '音乐达人', 'female', '1998-03-22', 'KR', '专注于K-Pop音乐分享']
        ];
        
        let userInserted = 0;
        users.forEach(user => {
            db.run(`INSERT INTO users (username, email, password, avatar, nickname, gender, birthdate, country, bio) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, user, function(err) {
                if (err) {
                    console.error('❌ 插入用户失败:', err.message);
                } else {
                    userInserted++;
                    console.log(`✅ 插入用户: ${user[0]}`);
                }
            });
        });
        
        // 插入歌曲
        const songs = [
            ['Love Scenario', 'iKON', 'Return', 'Hip-Hop', 'happy', 'ikons.jpg', '2018-01-25', '3:29', 95],
            ['Dynamite', 'BTS', 'BE', 'Pop', 'energetic', 'bts.jpg', '2020-08-21', '3:19', 98],
            ['Kill This Love', 'BLACKPINK', 'Kill This Love', 'Hip-Hop', 'powerful', 'bp.jpg', '2019-04-05', '3:09', 92],
            ['Spring Day', 'BTS', 'You Never Walk Alone', 'Ballad', 'nostalgic', 'bts2.jpg', '2017-02-13', '4:34', 90],
            ['Psycho', 'Red Velvet', 'The ReVe Festival: Finale', 'R&B', 'dark', 'rv.jpg', '2019-12-23', '3:31', 88]
        ];
        
        let songInserted = 0;
        songs.forEach(song => {
            db.run(`INSERT INTO songs (title, artist, album, genre, mood, cover, release_date, duration, popularity) 
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`, song, function(err) {
                if (err) {
                    console.error('❌ 插入歌曲失败:', err.message);
                } else {
                    songInserted++;
                    console.log(`✅ 插入歌曲: ${song[0]} - ${song[1]}`);
                }
            });
        });
        
        // 插入社区
        const communities = [
            ['SM Entertainment', 'sm.png', 'SM家族粉丝社区，分享SM艺人的最新资讯和讨论', 12500, 3400],
            ['YG Entertainment', 'yg.png', 'YG家族粉丝社区，BLACKPINK、iKON等艺人的交流平台', 9800, 2100],
            ['JYP Entertainment', 'jyp.png', 'JYP家族粉丝社区，TWICE、Stray Kids等艺人的粉丝聚集地', 11300, 2900],
            ['HYBE Labels', 'hybe.png', 'HYBE家族粉丝社区，BTS、SEVENTEEN等艺人的官方社区', 15600, 4200]
        ];
        
        let communityInserted = 0;
        communities.forEach(community => {
            db.run(`INSERT INTO communities (name, logo, description, members, posts) 
                    VALUES (?, ?, ?, ?, ?)`, community, function(err) {
                if (err) {
                    console.error('❌ 插入社区失败:', err.message);
                } else {
                    communityInserted++;
                    console.log(`✅ 插入社区: ${community[0]}`);
                }
            });
        });
        
        // 等待所有插入完成
        setTimeout(() => {
            console.log('\n📊 数据插入统计:');
            console.log(`  用户: ${userInserted} 条`);
            console.log(`  歌曲: ${songInserted} 条`);
            console.log(`  社区: ${communityInserted} 条`);
            
            console.log('\n🎉 数据库初始化完成！');
            console.log('\n🔑 测试账号信息:');
            console.log('   用户名: kpopfan');
            console.log('   密码: 123456');
            console.log('   邮箱: fan@test.com');
            
            closeDatabase(db);
        }, 2000);
    });
}

function closeDatabase(db) {
    console.log('\n🔒 关闭数据库连接...');
    db.close((err) => {
        if (err) {
            console.error('❌ 关闭数据库失败:', err.message);
        } else {
            console.log('✅ 数据库连接已安全关闭');
            console.log('\n🚀 现在可以运行: npm run dev');
        }
    });
}

// 导出函数供其他模块使用（如果需要）
module.exports = { initTables, insertSampleData };