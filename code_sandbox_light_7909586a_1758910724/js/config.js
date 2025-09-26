/**
 * 游戏配置文件
 * 包含所有可调整的游戏参数
 */

// 资源路径配置
const ASSETS = {
    bgLayers: [
        'assets/bg_far.png',    // 远景层（金字塔）
        'assets/bg_mid.png',    // 中景层
        'assets/bg_near.png'    // 近景层
    ],
    heroJiahao: 'assets/jiahao.png',
    heroYuanyuan: 'assets/yuanyuan.png',
    enemyTaotao: 'assets/taotao.png',
    bullets: {
        pistol: 'assets/bullet_pistol.png',
        lmg: 'assets/bullet_lmg.png'
    },
    sfx: {
        shoot: 'assets/shoot.wav',
        hit: 'assets/hit.wav',
        swap: 'assets/swap.wav',
        death: 'assets/death.wav'
    }
};

// 游戏配置
const CONFIG = {
    // 画布设置
    canvas: {
        width: 1280,
        height: 720,
        backgroundColor: '#87CEEB'  // 天空蓝
    },
    
    // 游戏时长（秒）
    gameDuration: 180,  // 3分钟
    
    // 英雄角色配置
    heroes: {
        jiahao: {
            name: '嘉豪',
            sprite: ASSETS.heroJiahao,
            weapon: 'pistol',
            width: 140,
            height: 180,
            speed: 5,
            jumpPower: 15,
            lives: 3,
            // 手枪配置
            fireRate: 500,  // 射击间隔（毫秒）
            bulletSpeed: 15,
            bulletDamage: 1,
            bulletSize: { width: 20, height: 10 },
            continuous: false  // 不能连发
        },
        yuanyuan: {
            name: '媛媛',
            sprite: ASSETS.heroYuanyuan,
            weapon: 'lmg',
            width: 120,
            height: 200,
            speed: 4.5,
            jumpPower: 14,
            lives: 3,
            // 机关枪配置
            fireRate: 100,  // 射击间隔（毫秒）
            bulletSpeed: 20,
            bulletDamage: 0.7,
            bulletSize: { width: 15, height: 8 },
            continuous: true  // 可以连发
        }
    },
    
    // 角色切换冷却时间（毫秒）
    switchCooldown: 400,
    
    // 敌人配置
    enemy: {
        name: '涛涛',
        sprite: ASSETS.enemyTaotao,
        width: 120,
        height: 160,
        health: 1,
        // 速度范围
        speedMin: 2,
        speedMax: 5,
        // 生成间隔（毫秒）
        spawnIntervalMin: 800,
        spawnIntervalMax: 2500,
        // 随时间增长的难度系数
        difficultyGrowth: 0.005,  // 每秒增加0.5%难度
        maxDifficultyMultiplier: 2.5  // 最大难度倍数
    },
    
    // 碰撞检测配置
    collision: {
        type: 'rect',  // 'rect' 或 'circle'
        heroHitboxJiahao: { width: 100, height: 140 },  // 嘉豪碰撞盒
        heroHitboxYuanyuan: { width: 90, height: 160 },  // 媛媛碰撞盒（更高）
        enemyHitbox: { width: 90, height: 120 },  // 敌人碰撞盒
        bulletHitbox: { width: 12, height: 10 }   // 子弹碰撞盒
    },
    
    // 视差滚动速度（相对于基础速度的比例）
    parallax: {
        far: 0.3,    // 远景层速度
        mid: 0.6,    // 中景层速度
        near: 1.0    // 近景层速度
    },
    
    // 对象池大小
    objectPool: {
        bullets: 50,
        enemies: 20,
        particles: 100
    },
    
    // 物理参数
    physics: {
        gravity: 0.8,
        friction: 0.85,
        maxFallSpeed: 20
    },
    
    // 动画帧配置
    animation: {
        heroIdle: { frames: 4, duration: 200 },
        heroRun: { frames: 6, duration: 100 },
        heroJump: { frames: 4, duration: 150 },
        heroShoot: { frames: 3, duration: 100 },
        enemyWalk: { frames: 4, duration: 150 },
        explosion: { frames: 8, duration: 50 }
    },
    
    // 音频配置
    audio: {
        masterVolume: 0.7,
        sfxVolume: 0.8,
        musicVolume: 0.5
    },
    
    // UI配置
    ui: {
        fontSize: {
            small: 14,
            normal: 18,
            large: 24,
            huge: 48
        },
        colors: {
            primary: '#FFD700',
            danger: '#FF4444',
            success: '#44FF44',
            info: '#4444FF'
        }
    },
    
    // 调试选项
    debug: {
        showHitboxes: false,
        showFPS: false,
        showStats: false,
        invincible: false
    }
};

// 导出配置（用于模块化）
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { CONFIG, ASSETS };
}