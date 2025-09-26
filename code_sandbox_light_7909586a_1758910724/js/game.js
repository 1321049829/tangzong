/**
 * 金字塔大冒险 - 主游戏逻辑
 * 横向卷轴射击游戏
 */

// 游戏状态枚举
const GameState = {
    MENU: 'menu',
    PLAYING: 'playing',
    PAUSED: 'paused',
    GAME_OVER: 'game_over'
};

// 游戏核心类
class Game {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        
        // 设置画布尺寸
        this.setupCanvas();
        
        // 游戏状态
        this.state = GameState.MENU;
        this.currentHero = 'jiahao';
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.lives = 3;
        this.timeRemaining = CONFIG.gameDuration;
        this.gameStartTime = 0;
        this.lastTime = 0;
        this.deltaTime = 0;
        
        // 资源管理
        this.assets = {};
        this.assetsLoaded = false;
        
        // 游戏对象
        this.hero = null;
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        this.backgrounds = [];
        
        // 对象池
        this.enemyPool = new ObjectPool(Enemy, CONFIG.objectPool.enemies);
        this.bulletPool = new ObjectPool(Bullet, CONFIG.objectPool.bullets);
        this.particlePool = new ObjectPool(Particle, CONFIG.objectPool.particles);
        
        // 输入管理
        this.input = new InputManager();
        
        // 音频系统
        this.audio = new AudioSystem();
        
        // 敌人生成器
        this.enemySpawner = new EnemySpawner(this);
        
        // 统计数据
        this.stats = {
            shotsFired: 0,
            shotsHit: 0,
            enemiesKilled: 0,
            survivalTime: 0
        };
        
        // 初始化
        this.init();
    }
    
    setupCanvas() {
        // 自适应画布大小
        const resizeCanvas = () => {
            const aspectRatio = CONFIG.canvas.width / CONFIG.canvas.height;
            const windowRatio = window.innerWidth / window.innerHeight;
            
            if (windowRatio > aspectRatio) {
                this.canvas.height = window.innerHeight;
                this.canvas.width = window.innerHeight * aspectRatio;
            } else {
                this.canvas.width = window.innerWidth;
                this.canvas.height = window.innerWidth / aspectRatio;
            }
            
            // 保持游戏坐标系统
            this.scale = this.canvas.width / CONFIG.canvas.width;
        };
        
        window.addEventListener('resize', resizeCanvas);
        resizeCanvas();
    }
    
    async init() {
        // 预加载资源
        await this.loadAssets();
        
        // 初始化背景
        this.initBackgrounds();
        
        // 绘制主页角色头像
        this.renderAvatars();
        
        // 绑定UI事件
        this.bindUIEvents();
        
        // 检测移动设备
        if (this.isMobile()) {
            document.getElementById('mobileControls').classList.remove('hidden');
        }
        
        // 开始游戏循环
        this.lastTime = performance.now();
        this.gameLoop();
    }
    
    async loadAssets() {
        const loadImage = (src) => {
            return new Promise((resolve, reject) => {
                const img = new Image();
                img.onload = () => resolve(img);
                img.onerror = () => {
                    console.warn(`Failed to load image: ${src}, using placeholder`);
                    // 创建占位符
                    const canvas = document.createElement('canvas');
                    canvas.width = 64;
                    canvas.height = 64;
                    const ctx = canvas.getContext('2d');
                    ctx.fillStyle = '#888';
                    ctx.fillRect(0, 0, 64, 64);
                    ctx.fillStyle = '#fff';
                    ctx.font = '12px Arial';
                    ctx.textAlign = 'center';
                    ctx.fillText('IMG', 32, 36);
                    resolve(canvas);
                };
                img.src = src;
            });
        };
        
        // 加载所有图片资源
        try {
            // 背景图层
            this.assets.backgrounds = await Promise.all(
                ASSETS.bgLayers.map(src => loadImage(src))
            );
            
            // 角色图片
            this.assets.jiahao = await loadImage(ASSETS.heroJiahao);
            this.assets.yuanyuan = await loadImage(ASSETS.heroYuanyuan);
            this.assets.taotao = await loadImage(ASSETS.enemyTaotao);
            
            // 子弹图片
            this.assets.bulletPistol = await loadImage(ASSETS.bullets.pistol);
            this.assets.bulletLmg = await loadImage(ASSETS.bullets.lmg);
            
            this.assetsLoaded = true;
        } catch (error) {
            console.error('Error loading assets:', error);
        }
    }
    
    initBackgrounds() {
        // 初始化多层背景
        this.backgrounds = [
            new Background(this, 0, CONFIG.parallax.far),   // 远景
            new Background(this, 1, CONFIG.parallax.mid),   // 中景
            new Background(this, 2, CONFIG.parallax.near)   // 近景
        ];
    }
    
    renderAvatars() {
        // 处理嘉豪图片
        this.renderCharacterAvatar('jiahaoAvatar', this.assets.jiahao, 'jiahao');
        // 处理媛媛图片
        this.renderCharacterAvatar('yuanyuanAvatar', this.assets.yuanyuan, 'yuanyuan');
    }
    
    renderCharacterAvatar(canvasId, sprite, characterType) {
        const canvas = document.getElementById(canvasId);
        if (!canvas || !sprite) return;
        
        const ctx = canvas.getContext('2d');
        const canvasWidth = canvas.width;
        const canvasHeight = canvas.height;
        
        // 清空画布
        ctx.clearRect(0, 0, canvasWidth, canvasHeight);
        
        // 添加圆形裁剪
        ctx.save();
        ctx.beginPath();
        ctx.arc(canvasWidth/2, canvasHeight/2, canvasWidth/2 - 2, 0, Math.PI * 2);
        ctx.clip();
        
        // 添加淡淡的渐变背景
        const gradient = ctx.createRadialGradient(canvasWidth/2, canvasHeight/2, 0, canvasWidth/2, canvasHeight/2, canvasWidth/2);
        if (characterType === 'yuanyuan') {
            gradient.addColorStop(0, 'rgba(255, 192, 203, 0.1)');
            gradient.addColorStop(1, 'rgba(255, 165, 0, 0.2)');
        } else {
            gradient.addColorStop(0, 'rgba(255, 215, 0, 0.1)');
            gradient.addColorStop(1, 'rgba(255, 165, 0, 0.2)');
        }
        ctx.fillStyle = gradient;
        ctx.fillRect(0, 0, canvasWidth, canvasHeight);
        
        if (sprite instanceof HTMLImageElement) {
            // 创建临时canvas处理背景
            const tempCanvas = document.createElement('canvas');
            const tempCtx = tempCanvas.getContext('2d');
            tempCanvas.width = sprite.width;
            tempCanvas.height = sprite.height;
            
            // 绘制原图
            tempCtx.drawImage(sprite, 0, 0);
            
            // 直接绘制原图，不处理背景
            // 计算缩放比例以适应画布（显示全身）
            const scale = Math.min(canvasWidth / sprite.width, canvasHeight / sprite.height) * 0.9;
            const drawWidth = sprite.width * scale;
            const drawHeight = sprite.height * scale;
            const drawX = (canvasWidth - drawWidth) / 2;
            const drawY = (canvasHeight - drawHeight) / 2;
            
            // 绘制图片
            ctx.drawImage(sprite, drawX, drawY, drawWidth, drawHeight);
        }
        
        ctx.restore();
        
        // 添加装饰框
        ctx.strokeStyle = characterType === 'yuanyuan' ? 'rgba(255, 192, 203, 0.5)' : 'rgba(255, 215, 0, 0.5)';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(canvasWidth/2, canvasHeight/2, canvasWidth/2 - 2, 0, Math.PI * 2);
        ctx.stroke();
    }
    
    bindUIEvents() {
        // 开始游戏按钮
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        // 角色选择
        document.querySelectorAll('.character-card').forEach(card => {
            card.addEventListener('click', () => {
                document.querySelectorAll('.character-card').forEach(c => 
                    c.classList.remove('selected'));
                card.classList.add('selected');
                this.currentHero = card.dataset.hero;
            });
        });
        
        // 暂停/恢复
        document.getElementById('pauseBtn').addEventListener('click', () => {
            this.togglePause();
        });
        
        document.getElementById('resumeBtn').addEventListener('click', () => {
            this.resumeGame();
        });
        
        // 重新开始
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        document.getElementById('playAgainBtn').addEventListener('click', () => {
            this.restartGame();
        });
        
        // 返回主菜单
        document.getElementById('quitBtn').addEventListener('click', () => {
            this.returnToMenu();
        });
        
        document.getElementById('mainMenuBtn').addEventListener('click', () => {
            this.returnToMenu();
        });
        
        // 音效开关
        document.getElementById('muteBtn').addEventListener('click', (e) => {
            this.audio.toggleMute();
            e.target.textContent = this.audio.muted ? '🔇' : '🔊';
        });
        
        // 调试模式
        document.getElementById('debugBtn').addEventListener('click', () => {
            CONFIG.debug.showHitboxes = !CONFIG.debug.showHitboxes;
        });
        
        // ESC键暂停
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.state === GameState.PLAYING) {
                this.togglePause();
            }
        });
    }
    
    startGame() {
        // 隐藏开始屏幕
        document.getElementById('startScreen').classList.remove('active');
        document.getElementById('gameUI').classList.remove('hidden');
        
        // 重置游戏状态
        this.score = 0;
        this.combo = 0;
        this.maxCombo = 0;
        this.lives = CONFIG.heroes[this.currentHero].lives;
        this.timeRemaining = CONFIG.gameDuration;
        this.gameStartTime = performance.now();
        
        // 重置统计
        this.stats = {
            shotsFired: 0,
            shotsHit: 0,
            enemiesKilled: 0,
            survivalTime: 0
        };
        
        // 清空游戏对象
        this.enemies = [];
        this.bullets = [];
        this.particles = [];
        
        // 创建英雄
        this.hero = new Hero(this, this.currentHero);
        
        // 更新UI
        this.updateHeroUI();
        
        // 开始游戏
        this.state = GameState.PLAYING;
        
        // 启动敌人生成器
        this.enemySpawner.start();
    }
    
    togglePause() {
        if (this.state === GameState.PLAYING) {
            this.state = GameState.PAUSED;
            document.getElementById('pauseScreen').classList.remove('hidden');
        } else if (this.state === GameState.PAUSED) {
            this.resumeGame();
        }
    }
    
    resumeGame() {
        this.state = GameState.PLAYING;
        document.getElementById('pauseScreen').classList.add('hidden');
    }
    
    restartGame() {
        document.getElementById('pauseScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        this.startGame();
    }
    
    returnToMenu() {
        this.state = GameState.MENU;
        document.getElementById('startScreen').classList.add('active');
        document.getElementById('gameUI').classList.add('hidden');
        document.getElementById('pauseScreen').classList.add('hidden');
        document.getElementById('gameOverScreen').classList.add('hidden');
        this.enemySpawner.stop();
    }
    
    gameLoop(currentTime) {
        requestAnimationFrame((time) => this.gameLoop(time));
        
        // 计算deltaTime
        this.deltaTime = (currentTime - this.lastTime) / 1000;
        this.lastTime = currentTime;
        
        // 限制deltaTime防止大跳帧
        this.deltaTime = Math.min(this.deltaTime, 0.1);
        
        // 根据游戏状态更新
        if (this.state === GameState.PLAYING) {
            this.update();
        }
        
        // 始终渲染
        this.render();
    }
    
    update() {
        // 更新游戏时间
        this.updateGameTime();
        
        // 更新背景
        this.backgrounds.forEach(bg => bg.update(this.deltaTime));
        
        // 更新英雄
        if (this.hero) {
            this.hero.update(this.deltaTime);
        }
        
        // 更新敌人
        this.enemies = this.enemies.filter(enemy => {
            enemy.update(this.deltaTime);
            return enemy.active;
        });
        
        // 更新子弹
        this.bullets = this.bullets.filter(bullet => {
            bullet.update(this.deltaTime);
            return bullet.active;
        });
        
        // 更新粒子效果
        this.particles = this.particles.filter(particle => {
            particle.update(this.deltaTime);
            return particle.active;
        });
        
        // 更新敌人生成器
        this.enemySpawner.update(this.deltaTime);
        
        // 碰撞检测
        this.checkCollisions();
        
        // 更新UI
        this.updateUI();
    }
    
    updateGameTime() {
        const elapsed = (performance.now() - this.gameStartTime) / 1000;
        this.timeRemaining = Math.max(0, CONFIG.gameDuration - elapsed);
        this.stats.survivalTime = elapsed;
        
        // 时间到，游戏胜利
        if (this.timeRemaining <= 0) {
            this.gameOver(true);
        }
    }
    
    checkCollisions() {
        // 子弹与敌人碰撞
        for (let bullet of this.bullets) {
            for (let enemy of this.enemies) {
                if (this.checkCollision(bullet, enemy)) {
                    // 击中敌人
                    enemy.hit(bullet.damage);
                    bullet.active = false;
                    
                    if (!enemy.active) {
                        // 敌人被消灭
                        this.onEnemyKilled(enemy);
                    }
                    
                    // 创建击中效果
                    this.createHitEffect(enemy.x, enemy.y);
                    this.audio.play('hit');
                    
                    this.stats.shotsHit++;
                    break;
                }
            }
        }
        
        // 英雄与敌人碰撞
        if (this.hero && !CONFIG.debug.invincible) {
            for (let enemy of this.enemies) {
                if (this.checkCollision(this.hero, enemy)) {
                    // 英雄受伤
                    this.hero.takeDamage();
                    enemy.active = false;
                    
                    // 创建爆炸效果
                    this.createExplosion(this.hero.x, this.hero.y);
                    this.audio.play('death');
                    
                    // 检查生命值
                    if (this.hero.lives <= 0) {
                        this.gameOver(false);
                    }
                    
                    break;
                }
            }
        }
    }
    
    checkCollision(obj1, obj2) {
        if (CONFIG.collision.type === 'rect') {
            // 矩形碰撞检测
            return obj1.x < obj2.x + obj2.width &&
                   obj1.x + obj1.width > obj2.x &&
                   obj1.y < obj2.y + obj2.height &&
                   obj1.y + obj1.height > obj2.y;
        } else {
            // 圆形碰撞检测
            const dx = obj1.x + obj1.width/2 - (obj2.x + obj2.width/2);
            const dy = obj1.y + obj1.height/2 - (obj2.y + obj2.height/2);
            const distance = Math.sqrt(dx * dx + dy * dy);
            const radius1 = Math.min(obj1.width, obj1.height) / 2;
            const radius2 = Math.min(obj2.width, obj2.height) / 2;
            return distance < radius1 + radius2;
        }
    }
    
    onEnemyKilled(enemy) {
        this.score++;
        this.combo++;
        this.maxCombo = Math.max(this.maxCombo, this.combo);
        this.stats.enemiesKilled++;
        
        // 连击奖励
        if (this.combo > 10) {
            this.score += Math.floor(this.combo / 10);
        }
    }
    
    createHitEffect(x, y) {
        for (let i = 0; i < 5; i++) {
            const particle = this.particlePool.get();
            if (particle) {
                particle.reset(x, y, 'hit');
                this.particles.push(particle);
            }
        }
    }
    
    createExplosion(x, y) {
        for (let i = 0; i < 20; i++) {
            const particle = this.particlePool.get();
            if (particle) {
                particle.reset(x, y, 'explosion');
                this.particles.push(particle);
            }
        }
    }
    
    updateUI() {
        // 更新分数
        document.getElementById('score').textContent = this.score;
        document.getElementById('combo').textContent = this.combo;
        document.getElementById('lives').textContent = this.hero ? this.hero.lives : 0;
        
        // 更新计时器
        const minutes = Math.floor(this.timeRemaining / 60);
        const seconds = Math.floor(this.timeRemaining % 60);
        document.getElementById('timer').textContent = 
            `${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
    }
    
    updateHeroUI() {
        const heroConfig = CONFIG.heroes[this.currentHero];
        document.getElementById('heroAvatar').src = heroConfig.sprite;
        document.getElementById('weaponIcon').textContent = 
            this.currentHero === 'jiahao' ? '🔫' : '⚡';
    }
    
    gameOver(victory) {
        this.state = GameState.GAME_OVER;
        this.enemySpawner.stop();
        
        // 显示结算界面
        document.getElementById('gameOverScreen').classList.remove('hidden');
        document.getElementById('gameOverTitle').textContent = 
            victory ? '任务完成！' : '游戏结束';
        
        // 更新统计数据
        document.getElementById('finalScore').textContent = this.score;
        const accuracy = this.stats.shotsFired > 0 ? 
            Math.round((this.stats.shotsHit / this.stats.shotsFired) * 100) : 0;
        document.getElementById('accuracy').textContent = accuracy + '%';
        document.getElementById('maxCombo').textContent = this.maxCombo;
        
        const survivalMinutes = Math.floor(this.stats.survivalTime / 60);
        const survivalSeconds = Math.floor(this.stats.survivalTime % 60);
        document.getElementById('survivalTime').textContent = 
            `${survivalMinutes.toString().padStart(2, '0')}:${survivalSeconds.toString().padStart(2, '0')}`;
    }
    
    render() {
        // 清空画布
        this.ctx.fillStyle = CONFIG.canvas.backgroundColor;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
        
        // 应用缩放
        this.ctx.save();
        this.ctx.scale(this.scale, this.scale);
        
        // 渲染背景
        this.backgrounds.forEach(bg => bg.render(this.ctx));
        
        // 渲染游戏对象
        if (this.state === GameState.PLAYING || this.state === GameState.PAUSED) {
            // 渲染敌人
            this.enemies.forEach(enemy => enemy.render(this.ctx));
            
            // 渲染英雄
            if (this.hero) {
                this.hero.render(this.ctx);
            }
            
            // 渲染子弹
            this.bullets.forEach(bullet => bullet.render(this.ctx));
            
            // 渲染粒子效果
            this.particles.forEach(particle => particle.render(this.ctx));
        }
        
        this.ctx.restore();
        
        // 渲染调试信息
        if (CONFIG.debug.showFPS) {
            this.renderFPS();
        }
    }
    
    renderFPS() {
        const fps = Math.round(1 / this.deltaTime);
        this.ctx.fillStyle = '#00ff00';
        this.ctx.font = '16px Arial';
        this.ctx.fillText(`FPS: ${fps}`, 10, 20);
    }
    
    isMobile() {
        return /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
    }
}

// 英雄类
class Hero {
    constructor(game, type) {
        this.game = game;
        this.type = type;
        this.config = CONFIG.heroes[type];
        this.processedSprite = null;  // 缓存处理后的图片
        
        // 位置和尺寸
        this.x = 100;
        this.y = CONFIG.canvas.height - 150 - this.config.height;  // 初始位置在地面上
        this.width = this.config.width;
        this.height = this.config.height;
        
        // 物理属性
        this.vx = 0;
        this.vy = 0;
        this.grounded = false;
        
        // 状态
        this.lives = this.config.lives;
        this.canShoot = true;
        this.lastShotTime = 0;
        this.shooting = false;
        this.canSwitch = true;
        this.lastSwitchTime = 0;
        this.invincible = false;
        this.invincibleTime = 0;
        
        // 动画
        this.animationFrame = 0;
        this.animationTime = 0;
        this.currentAnimation = 'idle';
        
        // 获取精灵图
        this.sprite = this.game.assets[type];
        this.processSprite();  // 处理图片背景
    }
    
    update(deltaTime) {
        // 处理输入
        this.handleInput();
        
        // 更新物理
        this.updatePhysics(deltaTime);
        
        // 更新动画
        this.updateAnimation(deltaTime);
        
        // 更新无敌时间
        if (this.invincible) {
            this.invincibleTime -= deltaTime;
            if (this.invincibleTime <= 0) {
                this.invincible = false;
            }
        }
        
        // 角色切换冷却
        if (!this.canSwitch) {
            const timeSinceSwitch = performance.now() - this.lastSwitchTime;
            if (timeSinceSwitch >= CONFIG.switchCooldown) {
                this.canSwitch = true;
                document.getElementById('switchCooldown').classList.add('hidden');
            }
        }
    }
    
    handleInput() {
        const input = this.game.input;
        
        // 移动
        if (input.isKeyDown('ArrowLeft') || input.isKeyDown('a')) {
            this.vx = -this.config.speed;
            this.currentAnimation = 'run';
        } else if (input.isKeyDown('ArrowRight') || input.isKeyDown('d')) {
            this.vx = this.config.speed;
            this.currentAnimation = 'run';
        } else {
            this.vx *= CONFIG.physics.friction;
            if (Math.abs(this.vx) < 0.1) {
                this.vx = 0;
                this.currentAnimation = 'idle';
            }
        }
        
        // 跳跃
        if ((input.isKeyDown('ArrowUp') || input.isKeyDown('w') || input.isKeyDown(' ')) && this.grounded) {
            this.vy = -this.config.jumpPower;
            this.grounded = false;
            this.currentAnimation = 'jump';
        }
        
        // 射击
        if (input.isKeyDown('j') || input.isMouseDown) {
            this.shoot();
        } else {
            this.shooting = false;
        }
        
        // 切换角色
        if (input.isKeyDown('q') && this.canSwitch) {
            this.switchHero();
        }
    }
    
    updatePhysics(deltaTime) {
        // 重力
        if (!this.grounded) {
            this.vy += CONFIG.physics.gravity;
            this.vy = Math.min(this.vy, CONFIG.physics.maxFallSpeed);
        }
        
        // 更新位置
        this.x += this.vx;
        this.y += this.vy;
        
        // 边界检测
        this.x = Math.max(0, Math.min(this.x, CONFIG.canvas.width - this.width));
        
        // 地面检测
        const groundY = CONFIG.canvas.height - 150;
        if (this.y >= groundY - this.height) {
            this.y = groundY - this.height;
            this.vy = 0;
            this.grounded = true;
        }
    }
    
    updateAnimation(deltaTime) {
        this.animationTime += deltaTime * 1000;
        const animConfig = CONFIG.animation['hero' + this.currentAnimation.charAt(0).toUpperCase() + this.currentAnimation.slice(1)];
        
        if (this.animationTime >= animConfig.duration) {
            this.animationTime = 0;
            this.animationFrame = (this.animationFrame + 1) % animConfig.frames;
        }
    }
    
    shoot() {
        const now = performance.now();
        const timeSinceLastShot = now - this.lastShotTime;
        
        // 检查射击冷却
        if (timeSinceLastShot < this.config.fireRate) {
            if (!this.config.continuous) return;  // 单发武器需要重新按键
            if (this.shooting) return;  // 连发武器已经在射击
        }
        
        // 创建子弹
        const bullet = this.game.bulletPool.get();
        if (bullet) {
            bullet.reset(
                this.x + this.width,
                this.y + this.height / 2,
                this.config.bulletSpeed,
                this.config.bulletDamage,
                this.config.weapon
            );
            this.game.bullets.push(bullet);
            
            // 更新状态
            this.lastShotTime = now;
            this.shooting = true;
            this.game.stats.shotsFired++;
            
            // 播放音效
            this.game.audio.play('shoot');
        }
    }
    
    switchHero() {
        // 切换角色类型
        const newType = this.type === 'jiahao' ? 'yuanyuan' : 'jiahao';
        
        // 更新配置
        this.type = newType;
        this.config = CONFIG.heroes[newType];
        this.sprite = this.game.assets[newType];
        this.processedSprite = null;  // 清空缓存
        this.processSprite();  // 重新处理新图片
        
        // 更新尺寸
        this.width = this.config.width;
        this.height = this.config.height;
        
        // 更新游戏中的当前英雄
        this.game.currentHero = newType;
        
        // 设置冷却
        this.canSwitch = false;
        this.lastSwitchTime = performance.now();
        
        // 显示冷却提示
        document.getElementById('switchCooldown').classList.remove('hidden');
        
        // 更新UI
        this.game.updateHeroUI();
        
        // 播放音效
        this.game.audio.play('swap');
    }
    
    takeDamage() {
        if (this.invincible) return;
        
        this.lives--;
        this.invincible = true;
        this.invincibleTime = 2;  // 2秒无敌时间
        
        // 重置连击
        this.game.combo = 0;
    }
    
    processSprite() {
        // 直接使用原图，不处理背景
        // JPEG图片无法完美去除背景，需要PNG透明图片
        this.processedSprite = this.sprite;
    }
    
    render(ctx) {
        // 无敌闪烁效果
        if (this.invincible && Math.floor(this.invincibleTime * 10) % 2 === 0) {
            ctx.globalAlpha = 0.5;
        }
        
        // 绘制角色
        const spriteToRender = this.processedSprite || this.sprite;
        
        if (spriteToRender) {
            if (spriteToRender instanceof HTMLCanvasElement || spriteToRender instanceof HTMLImageElement) {
                // 绘制处理后的图片
                ctx.drawImage(spriteToRender, this.x, this.y, this.width, this.height);
            }
        } else {
            // 占位符
            ctx.fillStyle = '#4a90e2';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#fff';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(this.config.name, this.x + this.width/2, this.y + this.height/2);
        }
        
        ctx.globalAlpha = 1;
        
        // 调试碰撞盒
        if (CONFIG.debug.showHitboxes) {
            ctx.strokeStyle = '#00ff00';
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        }
    }
}

// 敌人类
class Enemy {
    constructor() {
        this.active = false;  // 初始状态为未激活
        this.x = 0;
        this.y = 0;
        this.width = CONFIG.enemy.width;
        this.height = CONFIG.enemy.height;
        this.speed = 0;
        this.health = 1;
        this.animationFrame = 0;
        this.animationTime = 0;
        this.processedSprite = null;
        this.processSprite();
    }
    
    reset(x, y, speed) {
        this.x = x !== undefined ? x : CONFIG.canvas.width;
        this.y = y !== undefined ? y : Math.random() * (CONFIG.canvas.height - 250) + 50;
        this.width = CONFIG.enemy.width;
        this.height = CONFIG.enemy.height;
        this.speed = speed || Math.random() * 
            (CONFIG.enemy.speedMax - CONFIG.enemy.speedMin) + CONFIG.enemy.speedMin;
        this.health = CONFIG.enemy.health;
        this.active = true;  // 重置时激活
        
        // 动画
        this.animationFrame = 0;
        this.animationTime = 0;
    }
    
    update(deltaTime) {
        // 向左移动
        this.x -= this.speed;
        
        // 离开屏幕后失活
        if (this.x + this.width < 0) {
            this.active = false;
        }
        
        // 更新动画
        this.animationTime += deltaTime * 1000;
        if (this.animationTime >= CONFIG.animation.enemyWalk.duration) {
            this.animationTime = 0;
            this.animationFrame = (this.animationFrame + 1) % CONFIG.animation.enemyWalk.frames;
        }
    }
    
    hit(damage) {
        this.health -= damage;
        if (this.health <= 0) {
            this.active = false;
        }
    }
    
    processSprite() {
        // 直接使用原图，不处理背景
        if (window.game && window.game.assets.taotao) {
            this.processedSprite = window.game.assets.taotao;
        }
    }
    
    render(ctx) {
        // 如果没有处理过的图片，尝试处理
        if (!this.processedSprite) {
            this.processSprite();
        }
        
        const spriteToRender = this.processedSprite || (window.game ? window.game.assets.taotao : null);
        
        if (spriteToRender && (spriteToRender instanceof HTMLCanvasElement || spriteToRender instanceof HTMLImageElement)) {
            ctx.drawImage(spriteToRender, this.x, this.y, this.width, this.height);
        } else {
            // 占位符
            ctx.fillStyle = '#e74c3c';
            ctx.fillRect(this.x, this.y, this.width, this.height);
            ctx.fillStyle = '#fff';
            ctx.font = '12px Arial';
            ctx.textAlign = 'center';
            ctx.fillText('涛涛', this.x + this.width/2, this.y + this.height/2);
        }
        
        // 调试碰撞盒
        if (CONFIG.debug.showHitboxes) {
            ctx.strokeStyle = '#ff0000';
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        }
    }
}

// 子弹类
class Bullet {
    constructor() {
        this.active = false;  // 初始状态为未激活
        this.x = 0;
        this.y = 0;
        this.speed = 15;
        this.damage = 1;
        this.type = 'pistol';
        this.width = 20;
        this.height = 10;
    }
    
    reset(x, y, speed, damage, type) {
        this.x = x || 0;
        this.y = y || 0;
        this.speed = speed || 15;
        this.damage = damage || 1;
        this.type = type || 'pistol';
        this.width = type === 'pistol' ? 
            CONFIG.heroes.jiahao.bulletSize.width : 
            CONFIG.heroes.yuanyuan.bulletSize.width;
        this.height = type === 'pistol' ? 
            CONFIG.heroes.jiahao.bulletSize.height : 
            CONFIG.heroes.yuanyuan.bulletSize.height;
        this.active = true;
    }
    
    update(deltaTime) {
        this.x += this.speed;
        
        // 离开屏幕后失活
        if (this.x > CONFIG.canvas.width) {
            this.active = false;
        }
    }
    
    render(ctx) {
        const sprite = window.game ? (this.type === 'pistol' ? 
            window.game.assets.bulletPistol : window.game.assets.bulletLmg) : null;
        
        if (sprite instanceof HTMLImageElement) {
            ctx.drawImage(sprite, this.x, this.y, this.width, this.height);
        } else {
            // 占位符
            ctx.fillStyle = this.type === 'pistol' ? '#ffff00' : '#ff9900';
            ctx.fillRect(this.x, this.y, this.width, this.height);
        }
        
        // 调试碰撞盒
        if (CONFIG.debug.showHitboxes) {
            ctx.strokeStyle = '#ffff00';
            ctx.strokeRect(this.x, this.y, this.width, this.height);
        }
    }
}

// 粒子效果类
class Particle {
    constructor() {
        this.active = false;  // 初始状态为未激活
        this.x = 0;
        this.y = 0;
        this.vx = 0;
        this.vy = 0;
        this.life = 1;
        this.decay = 0.02;
        this.size = 4;
        this.color = '#ffff00';
        this.type = 'hit';
    }
    
    reset(x, y, type) {
        this.x = x || 0;
        this.y = y || 0;
        this.type = type || 'hit';
        this.vx = (Math.random() - 0.5) * 10;
        this.vy = (Math.random() - 0.5) * 10;
        this.life = 1;
        this.decay = 0.02;
        this.size = type === 'explosion' ? 8 : 4;
        this.color = type === 'explosion' ? '#ff6600' : '#ffff00';
        this.active = true;
    }
    
    update(deltaTime) {
        this.x += this.vx;
        this.y += this.vy;
        this.life -= this.decay;
        
        if (this.life <= 0) {
            this.active = false;
        }
    }
    
    render(ctx) {
        ctx.save();
        ctx.globalAlpha = this.life;
        ctx.fillStyle = this.color;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.restore();
    }
}

// 背景类
class Background {
    constructor(game, layerIndex, scrollSpeed) {
        this.game = game;
        this.layerIndex = layerIndex;
        this.scrollSpeed = scrollSpeed;
        this.x = 0;
        this.sprite = game.assets.backgrounds[layerIndex];
    }
    
    update(deltaTime) {
        // 视差滚动
        this.x -= this.scrollSpeed * 2;
        
        // 循环背景
        if (this.x <= -CONFIG.canvas.width) {
            this.x = 0;
        }
    }
    
    render(ctx) {
        if (this.sprite instanceof HTMLImageElement) {
            // 绘制两份以实现无缝滚动
            ctx.drawImage(this.sprite, this.x, 0, CONFIG.canvas.width, CONFIG.canvas.height);
            ctx.drawImage(this.sprite, this.x + CONFIG.canvas.width, 0, CONFIG.canvas.width, CONFIG.canvas.height);
        } else {
            // 绘制美丽的金字塔风景占位符
            this.renderPyramidScene(ctx);
        }
    }
    
    renderPyramidScene(ctx) {
        const width = CONFIG.canvas.width;
        const height = CONFIG.canvas.height;
        
        // 绘制两份以实现无缝滚动
        for (let offset = 0; offset <= 1; offset++) {
            const x = this.x + offset * width;
            
            if (this.layerIndex === 0) {
                // 远景层 - 天空和太阳
                const gradient = ctx.createLinearGradient(0, 0, 0, height);
                gradient.addColorStop(0, '#87CEEB');  // 天空蓝
                gradient.addColorStop(0.6, '#FFE5B4'); // 浅橙色
                gradient.addColorStop(1, '#FFD4A3');   // 沙漠色
                ctx.fillStyle = gradient;
                ctx.fillRect(x, 0, width, height);
                
                // 太阳
                ctx.save();
                ctx.fillStyle = '#FFD700';
                ctx.shadowBlur = 30;
                ctx.shadowColor = '#FFD700';
                ctx.beginPath();
                ctx.arc(x + width * 0.8, height * 0.2, 40, 0, Math.PI * 2);
                ctx.fill();
                ctx.restore();
                
                // 远处的金字塔
                ctx.fillStyle = '#D2691E';
                ctx.beginPath();
                ctx.moveTo(x + width * 0.2, height * 0.7);
                ctx.lineTo(x + width * 0.35, height * 0.4);
                ctx.lineTo(x + width * 0.5, height * 0.7);
                ctx.closePath();
                ctx.fill();
                
                // 金字塔阴影
                ctx.fillStyle = '#A0522D';
                ctx.beginPath();
                ctx.moveTo(x + width * 0.35, height * 0.4);
                ctx.lineTo(x + width * 0.5, height * 0.7);
                ctx.lineTo(x + width * 0.42, height * 0.7);
                ctx.closePath();
                ctx.fill();
                
            } else if (this.layerIndex === 1) {
                // 中景层 - 沙丘
                ctx.fillStyle = '#DEB887';
                
                // 绘制波浪状沙丘
                ctx.beginPath();
                ctx.moveTo(x, height * 0.7);
                for (let i = 0; i <= width; i += 50) {
                    ctx.quadraticCurveTo(
                        x + i + 25, height * 0.65,
                        x + i + 50, height * 0.7
                    );
                }
                ctx.lineTo(x + width, height);
                ctx.lineTo(x, height);
                ctx.closePath();
                ctx.fill();
                
                // 沙丘阴影
                ctx.fillStyle = '#CD853F';
                ctx.beginPath();
                ctx.moveTo(x, height * 0.75);
                for (let i = 0; i <= width; i += 80) {
                    ctx.quadraticCurveTo(
                        x + i + 40, height * 0.72,
                        x + i + 80, height * 0.75
                    );
                }
                ctx.lineTo(x + width, height);
                ctx.lineTo(x, height);
                ctx.closePath();
                ctx.fill();
                
                // 仙人掌
                for (let i = 0; i < 3; i++) {
                    const cactusX = x + width * (0.1 + i * 0.4);
                    const cactusY = height * 0.68;
                    
                    ctx.fillStyle = '#228B22';
                    ctx.fillRect(cactusX, cactusY, 15, 40);
                    ctx.fillRect(cactusX - 10, cactusY + 10, 10, 20);
                    ctx.fillRect(cactusX + 15, cactusY + 15, 10, 15);
                }
                
            } else if (this.layerIndex === 2) {
                // 近景层 - 地面
                ctx.fillStyle = '#D2B48C';
                ctx.fillRect(x, height * 0.8, width, height * 0.2);
                
                // 地面纹理
                ctx.strokeStyle = '#A0522D';
                ctx.lineWidth = 1;
                for (let i = 0; i < width; i += 30) {
                    ctx.beginPath();
                    ctx.moveTo(x + i, height * 0.8);
                    ctx.lineTo(x + i + 15, height);
                    ctx.stroke();
                }
                
                // 小石头
                ctx.fillStyle = '#8B7355';
                for (let i = 0; i < 8; i++) {
                    const stoneX = x + Math.random() * width;
                    const stoneY = height * 0.85 + Math.random() * height * 0.1;
                    ctx.beginPath();
                    ctx.arc(stoneX, stoneY, 3 + Math.random() * 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        }
    }
}

// 对象池类
class ObjectPool {
    constructor(objectClass, size) {
        this.objectClass = objectClass;
        this.pool = [];
        this.size = size;
        
        // 预创建对象
        for (let i = 0; i < size; i++) {
            this.pool.push(new objectClass());
        }
    }
    
    get() {
        for (let obj of this.pool) {
            if (!obj.active) {
                return obj;
            }
        }
        return null;
    }
}

// 输入管理器
class InputManager {
    constructor() {
        this.keys = {};
        this.mouseDown = false;
        this.mouseX = 0;
        this.mouseY = 0;
        
        this.bindEvents();
    }
    
    bindEvents() {
        // 键盘事件
        document.addEventListener('keydown', (e) => {
            this.keys[e.key.toLowerCase()] = true;
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key.toLowerCase()] = false;
        });
        
        // 鼠标事件
        document.addEventListener('mousedown', (e) => {
            if (e.button === 0) {
                this.mouseDown = true;
            }
        });
        
        document.addEventListener('mouseup', (e) => {
            if (e.button === 0) {
                this.mouseDown = false;
            }
        });
        
        document.addEventListener('mousemove', (e) => {
            const rect = game.canvas.getBoundingClientRect();
            this.mouseX = (e.clientX - rect.left) / game.scale;
            this.mouseY = (e.clientY - rect.top) / game.scale;
        });
        
        // 触摸事件（移动端）
        document.addEventListener('touchstart', (e) => {
            e.preventDefault();
            const touch = e.touches[0];
            const rect = game.canvas.getBoundingClientRect();
            this.mouseX = (touch.clientX - rect.left) / game.scale;
            this.mouseY = (touch.clientY - rect.top) / game.scale;
            this.mouseDown = true;
        });
        
        document.addEventListener('touchend', (e) => {
            e.preventDefault();
            this.mouseDown = false;
        });
        
        // 移动端虚拟按键
        document.querySelectorAll('.control-btn').forEach(btn => {
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                const action = btn.dataset.action;
                this.handleMobileControl(action, true);
            });
            
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                const action = btn.dataset.action;
                this.handleMobileControl(action, false);
            });
        });
    }
    
    handleMobileControl(action, pressed) {
        switch(action) {
            case 'left':
                this.keys['arrowleft'] = pressed;
                break;
            case 'right':
                this.keys['arrowright'] = pressed;
                break;
            case 'jump':
                this.keys[' '] = pressed;
                break;
            case 'shoot':
                this.mouseDown = pressed;
                break;
            case 'switch':
                this.keys['q'] = pressed;
                break;
        }
    }
    
    isKeyDown(key) {
        return this.keys[key.toLowerCase()] || false;
    }
    
    get isMouseDown() {
        return this.mouseDown;
    }
}

// 音频系统
class AudioSystem {
    constructor() {
        this.context = null;
        this.sounds = {};
        this.muted = false;
        
        this.init();
    }
    
    init() {
        try {
            const AudioContext = window.AudioContext || window.webkitAudioContext;
            this.context = new AudioContext();
            
            // 创建占位音效
            this.createPlaceholderSounds();
        } catch (error) {
            console.warn('Web Audio API not supported:', error);
        }
    }
    
    createPlaceholderSounds() {
        // 创建简单的音效
        const createTone = (frequency, duration) => {
            const oscillator = this.context.createOscillator();
            const gainNode = this.context.createGain();
            
            oscillator.connect(gainNode);
            gainNode.connect(this.context.destination);
            
            oscillator.frequency.value = frequency;
            gainNode.gain.setValueAtTime(0.3, this.context.currentTime);
            gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + duration);
            
            return () => {
                oscillator.start(this.context.currentTime);
                oscillator.stop(this.context.currentTime + duration);
            };
        };
        
        // 定义音效
        this.sounds.shoot = createTone(800, 0.1);
        this.sounds.hit = createTone(400, 0.2);
        this.sounds.swap = createTone(600, 0.15);
        this.sounds.death = createTone(200, 0.5);
    }
    
    play(soundName) {
        if (this.muted || !this.context || !this.sounds[soundName]) return;
        
        try {
            // 恢复音频上下文（处理自动播放策略）
            if (this.context.state === 'suspended') {
                this.context.resume();
            }
            
            this.sounds[soundName]();
        } catch (error) {
            console.warn('Error playing sound:', error);
        }
    }
    
    toggleMute() {
        this.muted = !this.muted;
    }
}

// 敌人生成器
class EnemySpawner {
    constructor(game) {
        this.game = game;
        this.active = false;
        this.nextSpawnTime = 0;
        this.spawnTimer = 0;
        this.difficulty = 1;
    }
    
    start() {
        this.active = true;
        this.difficulty = 1;
        this.spawnTimer = 0;
        this.scheduleNextSpawn();
        console.log('EnemySpawner started, next spawn in:', this.nextSpawnTime);
    }
    
    stop() {
        this.active = false;
    }
    
    update(deltaTime) {
        if (!this.active) return;
        
        // 增加难度
        this.difficulty = 1 + (CONFIG.gameDuration - this.game.timeRemaining) * CONFIG.enemy.difficultyGrowth;
        this.difficulty = Math.min(this.difficulty, CONFIG.enemy.maxDifficultyMultiplier);
        
        // 检查生成时间
        this.spawnTimer += deltaTime;
        if (this.spawnTimer >= this.nextSpawnTime) {
            this.spawnEnemy();
            this.scheduleNextSpawn();
        }
    }
    
    scheduleNextSpawn() {
        // 使用指数分布生成间隔
        const baseInterval = CONFIG.enemy.spawnIntervalMin + 
            Math.random() * (CONFIG.enemy.spawnIntervalMax - CONFIG.enemy.spawnIntervalMin);
        this.nextSpawnTime = (baseInterval / this.difficulty) / 1000;  // 转换为秒
        this.spawnTimer = 0;
    }
    
    spawnEnemy() {
        const enemy = this.game.enemyPool.get();
        if (enemy) {
            // 限制敌人只在地面下半部分生成
            const groundY = CONFIG.canvas.height - 150;  // 地面位置
            const minY = groundY - CONFIG.enemy.height - 50;  // 最高位置（地面上方50像素）
            const maxY = groundY - CONFIG.enemy.height;  // 最低位置（地面）
            const y = Math.random() * (maxY - minY) + minY;
            
            // 随机速度（受难度影响）
            const speed = (CONFIG.enemy.speedMin + 
                Math.random() * (CONFIG.enemy.speedMax - CONFIG.enemy.speedMin)) * 
                Math.sqrt(this.difficulty);
            
            enemy.reset(CONFIG.canvas.width, y, speed);
            this.game.enemies.push(enemy);
            console.log('Enemy spawned! Total enemies:', this.game.enemies.length);
        } else {
            console.log('No available enemy in pool!');
        }
    }
}

// 游戏实例
let game;

// 页面加载完成后初始化游戏
window.addEventListener('DOMContentLoaded', () => {
    window.game = game = new Game();
});