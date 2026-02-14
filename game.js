class PixelRacing {
    constructor() {
        this.canvas = document.getElementById('gameCanvas');
        this.ctx = this.canvas.getContext('2d');
        this.width = this.canvas.width;
        this.height = this.canvas.height;
        
        this.gameRunning = false;
        this.score = 0;
        this.highScore = localStorage.getItem('pixelRacingHighScore') || 0;
        this.distance = 0;
        this.maxSpeed = 0;
        this.combo = 1;
        this.comboTimer = 0;
        
        this.playerCar = {
            x: this.width / 2 - 16,
            y: this.height - 80,
            width: 32,
            height: 48,
            speed: 0,
            maxSpeed: 6,
            acceleration: 0.2,
            deceleration: 0.1,
            brakeDeceleration: 0.3,
            color: '#ff0000',
            trail: []
        };
        
        this.nitro = {
            active: false,
            amount: 100,
            maxAmount: 100,
            rechargeRate: 0.1,
            consumptionRate: 1.5,
            boostMultiplier: 1.8
        };
        
        this.trafficCars = [];
        this.particles = [];
        this.roadLines = [];
        this.keys = {};
        
        this.roadWidth = 240;
        this.roadX = (this.width - this.roadWidth) / 2;
        this.lanes = [this.roadX + 30, this.roadX + 90, this.roadX + 150, this.roadX + 210];
        
        this.achievements = [];
        this.lastNearMiss = 0;
        this.nearMissCount = 0;
        
        this.stars = [];
        this.cityscape = [];
        this.trees = [];
        
        this.init();
    }
    
    init() {
        this.setupEventListeners();
        this.updateHighScore();
        this.createRoadLines();
        this.createEnvironment();
    }
    
    createEnvironment() {
        // Create stars
        for (let i = 0; i < 50; i++) {
            this.stars.push({
                x: Math.random() * this.width,
                y: Math.random() * this.height * 0.4,
                size: Math.random() * 2 + 1,
                brightness: Math.random()
            });
        }
        
        // Create cityscape
        for (let i = 0; i < 8; i++) {
            this.cityscape.push({
                x: i * 60,
                width: Math.random() * 40 + 30,
                height: Math.random() * 80 + 40,
                color: `hsl(220, 20%, ${Math.random() * 20 + 10}%)`
            });
        }
        
        // Create trees
        for (let i = 0; i < 12; i++) {
            this.trees.push({
                x: Math.random() * this.width,
                y: Math.random() * 100 + 100,
                size: Math.random() * 20 + 15
            });
        }
    }
    
    setupEventListeners() {
        // Keyboard controls
        document.addEventListener('keydown', (e) => {
            this.keys[e.key] = true;
            if (e.key === ' ') e.preventDefault();
        });
        
        document.addEventListener('keyup', (e) => {
            this.keys[e.key] = false;
            if (e.key === ' ') {
                this.nitro.active = false;
            }
        });
        
        // Mobile controls
        this.setupMobileControls();
        
        // Game controls
        document.getElementById('startBtn').addEventListener('click', () => {
            this.startGame();
        });
        
        document.getElementById('restartBtn').addEventListener('click', () => {
            this.restartGame();
        });
    }
    
    setupMobileControls() {
        const leftBtn = document.getElementById('leftBtn');
        const rightBtn = document.getElementById('rightBtn');
        const accelBtn = document.getElementById('accelBtn');
        const brakeBtn = document.getElementById('brakeBtn');
        const nitroBtn = document.getElementById('nitroBtn');
        
        // Touch events
        const addTouchListeners = (btn, key, isNitro = false) => {
            btn.addEventListener('touchstart', (e) => {
                e.preventDefault();
                this.keys[key] = true;
                if (isNitro) this.nitro.active = true;
            });
            
            btn.addEventListener('touchend', (e) => {
                e.preventDefault();
                this.keys[key] = false;
                if (isNitro) this.nitro.active = false;
            });
            
            btn.addEventListener('mousedown', (e) => {
                this.keys[key] = true;
                if (isNitro) this.nitro.active = true;
            });
            
            btn.addEventListener('mouseup', (e) => {
                this.keys[key] = false;
                if (isNitro) this.nitro.active = false;
            });
            
            // Prevent context menu on long press
            btn.addEventListener('contextmenu', (e) => e.preventDefault());
        };
        
        addTouchListeners(leftBtn, 'ArrowLeft');
        addTouchListeners(rightBtn, 'ArrowRight');
        addTouchListeners(accelBtn, 'ArrowUp');
        addTouchListeners(brakeBtn, 'ArrowDown');
        addTouchListeners(nitroBtn, ' ', true);
    }
    
    createRoadLines() {
        for (let i = 0; i < 6; i++) {
            this.roadLines.push({
                y: i * 80,
                height: 40
            });
        }
    }
    
    startGame() {
        document.getElementById('startScreen').style.display = 'none';
        this.gameRunning = true;
        this.resetGame();
        this.gameLoop();
    }
    
    resetGame() {
        this.score = 0;
        this.distance = 0;
        this.maxSpeed = 0;
        this.combo = 1;
        this.comboTimer = 0;
        this.nitro.amount = 100;
        this.nitro.active = false;
        this.trafficCars = [];
        this.particles = [];
        this.playerCar.x = this.width / 2 - 16;
        this.playerCar.speed = 0;
        this.playerCar.trail = [];
        this.nearMissCount = 0;
        this.updateUI();
    }
    
    restartGame() {
        document.getElementById('gameOver').style.display = 'none';
        this.startGame();
    }
    
    gameLoop() {
        if (!this.gameRunning) return;
        
        this.update();
        this.draw();
        requestAnimationFrame(() => this.gameLoop());
    }
    
    update() {
        this.handleInput();
        this.updatePlayerCar();
        this.updateSpeed();
        this.updateRoadLines();
        this.updateTrafficCars();
        this.updateParticles();
        this.updateNitro();
        this.checkCollisions();
        this.checkNearMisses();
        this.updateScore();
        this.updateCombo();
        this.spawnTrafficCars();
        this.updateDistance();
    }
    
    handleInput() {
        const turnSpeed = 4;
        
        if (this.keys['ArrowLeft'] && this.playerCar.x > this.roadX) {
            this.playerCar.x -= turnSpeed;
            
            if (this.playerCar.speed > 2) {
                this.createTireParticles(this.playerCar.x + this.playerCar.width, this.playerCar.y + this.playerCar.height);
            }
        }
        if (this.keys['ArrowRight'] && this.playerCar.x < this.roadX + this.roadWidth - this.playerCar.width) {
            this.playerCar.x += turnSpeed;
            
            if (this.playerCar.speed > 2) {
                this.createTireParticles(this.playerCar.x, this.playerCar.y + this.playerCar.height);
            }
        }
        
        if (this.keys['ArrowUp']) {
            this.playerCar.speed = Math.min(this.playerCar.speed + this.playerCar.acceleration, this.playerCar.maxSpeed);
        } else if (this.keys['ArrowDown']) {
            this.playerCar.speed = Math.max(this.playerCar.speed - this.playerCar.brakeDeceleration, -1);
        } else {
            this.playerCar.speed = Math.max(this.playerCar.speed - this.playerCar.deceleration, 0);
        }
        
        if (this.keys[' '] && this.nitro.amount > 0) {
            this.nitro.active = true;
        }
    }
    
    updatePlayerCar() {
        const actualSpeed = this.nitro.active ? this.playerCar.speed * this.nitro.boostMultiplier : this.playerCar.speed;
        
        this.playerCar.x = Math.max(this.roadX, Math.min(this.playerCar.x, this.roadX + this.roadWidth - this.playerCar.width));
        
        if (actualSpeed > 1) {
            this.playerCar.trail.push({
                x: this.playerCar.x + this.playerCar.width / 2,
                y: this.playerCar.y + this.playerCar.height,
                opacity: 0.3
            });
        }
        
        this.playerCar.trail = this.playerCar.trail.filter(trail => {
            trail.opacity -= 0.05;
            trail.y += actualSpeed * 0.3;
            return trail.opacity > 0;
        });
        
        if (this.nitro.active && actualSpeed > 3) {
            this.createExhaustParticles();
        }
    }
    
    updateNitro() {
        if (this.nitro.active && this.nitro.amount > 0) {
            this.nitro.amount = Math.max(0, this.nitro.amount - this.nitro.consumptionRate);
        } else {
            this.nitro.active = false;
            this.nitro.amount = Math.min(this.nitro.maxAmount, this.nitro.amount + this.nitro.rechargeRate);
        }
        
        document.getElementById('nitroFill').style.width = `${this.nitro.amount}%`;
    }
    
    createTireParticles(x, y) {
        for (let i = 0; i < 2; i++) {
            this.particles.push({
                x: x + Math.random() * 8 - 4,
                y: y,
                vx: Math.random() * 2 - 1,
                vy: Math.random() * 2 + 1,
                size: Math.random() * 2 + 2,
                color: '#444',
                life: 1,
                type: 'tire'
            });
        }
    }
    
    createExhaustParticles() {
        const x = this.playerCar.x + this.playerCar.width / 2;
        const y = this.playerCar.y + this.playerCar.height;
        
        for (let i = 0; i < 3; i++) {
            this.particles.push({
                x: x + Math.random() * 16 - 8,
                y: y,
                vx: Math.random() * 2 - 1,
                vy: Math.random() * 2 + 2,
                size: Math.random() * 3 + 2,
                color: this.nitro.active ? '#ff6b6b' : '#666',
                life: 1,
                type: 'exhaust'
            });
        }
    }
    
    updateParticles() {
        this.particles = this.particles.filter(particle => {
            particle.x += particle.vx;
            particle.y += particle.vy;
            particle.life -= 0.02;
            particle.size *= 0.98;
            
            if (particle.type === 'exhaust') {
                particle.vy += 0.1;
            }
            
            return particle.life > 0;
        });
    }
    
    updateSpeed() {
        const actualSpeed = this.nitro.active ? this.playerCar.speed * this.nitro.boostMultiplier : this.playerCar.speed;
        const displaySpeed = Math.round(actualSpeed * 20);
        document.getElementById('speed').textContent = displaySpeed;
        
        this.maxSpeed = Math.max(this.maxSpeed, displaySpeed);
    }
    
    updateRoadLines() {
        const actualSpeed = this.nitro.active ? this.playerCar.speed * this.nitro.boostMultiplier : this.playerCar.speed;
        
        this.roadLines.forEach(line => {
            line.y += actualSpeed;
            if (line.y > this.height) {
                line.y = -line.height;
            }
        });
    }
    
    spawnTrafficCars() {
        const spawnRate = this.nitro.active ? 0.025 : 0.015;
        
        if (Math.random() < spawnRate && this.trafficCars.length < 4) {
            const lane = this.lanes[Math.floor(Math.random() * this.lanes.length)];
            const colors = ['#00ff00', '#0000ff', '#ffff00', '#ff00ff', '#00ffff', '#ffffff'];
            
            this.trafficCars.push({
                x: lane - 16,
                y: -60,
                width: 32,
                height: 48,
                speed: 1 + Math.random() * 3,
                color: colors[Math.floor(Math.random() * colors.length)]
            });
        }
    }
    
    updateTrafficCars() {
        const actualSpeed = this.nitro.active ? this.playerCar.speed * this.nitro.boostMultiplier : this.playerCar.speed;
        
        this.trafficCars = this.trafficCars.filter(car => {
            car.y += car.speed + actualSpeed * 0.5;
            return car.y < this.height + 80;
        });
    }
    
    checkNearMisses() {
        this.trafficCars.forEach(car => {
            const distance = Math.abs(car.y - this.playerCar.y);
            const horizontalDistance = Math.abs((car.x + car.width/2) - (this.playerCar.x + this.playerCar.width/2));
            
            if (distance < 80 && distance > 40 && horizontalDistance < 50) {
                const now = Date.now();
                if (now - this.lastNearMiss > 1000) {
                    this.nearMissCount++;
                    this.score += 50 * this.combo;
                    this.combo = Math.min(this.combo + 1, 10);
                    this.comboTimer = 120;
                    this.lastNearMiss = now;
                    
                    if (this.nearMissCount === 5) {
                        this.showAchievement('NEAR MISS MASTER');
                    }
                }
            }
        });
    }
    
    checkCollisions() {
        for (let car of this.trafficCars) {
            if (this.isColliding(this.playerCar, car)) {
                this.gameOver();
                return;
            }
        }
    }
    
    isColliding(rect1, rect2) {
        return rect1.x < rect2.x + rect2.width &&
               rect1.x + rect1.width > rect2.x &&
               rect1.y < rect2.y + rect2.height &&
               rect1.y + rect1.height > rect2.y;
    }
    
    updateCombo() {
        if (this.comboTimer > 0) {
            this.comboTimer--;
            document.getElementById('combo').textContent = `x${this.combo}`;
        } else {
            this.combo = 1;
            document.getElementById('combo').textContent = 'x1';
        }
    }
    
    updateScore() {
        if (this.playerCar.speed > 0) {
            const actualSpeed = this.nitro.active ? this.playerCar.speed * this.nitro.boostMultiplier : this.playerCar.speed;
            this.score += Math.round(actualSpeed * this.combo);
            document.getElementById('score').textContent = this.score;
        }
    }
    
    updateDistance() {
        const actualSpeed = this.nitro.active ? this.playerCar.speed * this.nitro.boostMultiplier : this.playerCar.speed;
        this.distance += actualSpeed * 0.5;
        document.getElementById('distance').textContent = `${Math.round(this.distance)}m`;
        
        if (this.distance >= 1000 && !this.achievements.includes('1000m')) {
            this.showAchievement('1000M CLUB');
            this.achievements.push('1000m');
        }
        
        if (this.distance >= 5000 && !this.achievements.includes('5000m')) {
            this.showAchievement('5000M ELITE');
            this.achievements.push('5000m');
        }
    }
    
    updateUI() {
        document.getElementById('score').textContent = this.score;
        document.getElementById('combo').textContent = `x${this.combo}`;
        document.getElementById('distance').textContent = '0m';
        document.getElementById('speed').textContent = '0';
        document.getElementById('nitroFill').style.width = '100%';
    }
    
    draw() {
        this.drawBackground();
        this.drawRoad();
        this.drawRoadLines();
        this.drawParticles();
        this.drawPlayerTrail();
        this.drawTrafficCars();
        this.drawPlayerCar();
        this.drawEffects();
    }
    
    drawBackground() {
        // Night sky
        const gradient = this.ctx.createLinearGradient(0, 0, 0, this.height * 0.6);
        gradient.addColorStop(0, '#0a0a1a');
        gradient.addColorStop(1, '#1a1a3a');
        this.ctx.fillStyle = gradient;
        this.ctx.fillRect(0, 0, this.width, this.height);
        
        // Stars
        this.stars.forEach(star => {
            this.ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
            this.ctx.fillRect(star.x, star.y, star.size, star.size);
        });
        
        // Cityscape
        this.cityscape.forEach(building => {
            this.ctx.fillStyle = building.color;
            this.ctx.fillRect(building.x, this.height * 0.6 - building.height, building.width, building.height);
            
            // Windows
            this.ctx.fillStyle = '#ffff00';
            for (let i = 0; i < building.height; i += 10) {
                for (let j = 0; j < building.width; j += 8) {
                    if (Math.random() > 0.3) {
                        this.ctx.fillRect(building.x + j + 2, this.height * 0.6 - building.height + i + 2, 4, 4);
                    }
                }
            }
        });
        
        // Trees
        this.trees.forEach(tree => {
            this.ctx.fillStyle = '#0a4a0a';
            this.ctx.fillRect(tree.x - tree.size/2, tree.y, tree.size, tree.size * 2);
            this.ctx.fillStyle = '#0a6a0a';
            this.ctx.fillRect(tree.x - tree.size, tree.y - tree.size/2, tree.size * 2, tree.size);
        });
    }
    
    drawRoad() {
        this.ctx.fillStyle = '#333';
        this.ctx.fillRect(this.roadX, 0, this.roadWidth, this.height);
        
        // Road sides with stripes
        this.ctx.fillStyle = '#fff';
        for (let i = 0; i < this.height; i += 20) {
            this.ctx.fillRect(this.roadX - 4, i, 4, 10);
            this.ctx.fillRect(this.roadX + this.roadWidth, i, 4, 10);
        }
    }
    
    drawRoadLines() {
        this.ctx.fillStyle = '#fff';
        this.roadLines.forEach(line => {
            this.ctx.fillRect(this.lanes[1] - 2, line.y, 4, line.height);
            this.ctx.fillRect(this.lanes[2] - 2, line.y, 4, line.height);
        });
    }
    
    drawParticles() {
        this.particles.forEach(particle => {
            this.ctx.globalAlpha = particle.life;
            this.ctx.fillStyle = particle.color;
            this.ctx.fillRect(
                Math.floor(particle.x - particle.size/2), 
                Math.floor(particle.y - particle.size/2), 
                Math.ceil(particle.size), 
                Math.ceil(particle.size)
            );
        });
        this.ctx.globalAlpha = 1;
    }
    
    drawPlayerTrail() {
        this.playerCar.trail.forEach(trail => {
            this.ctx.globalAlpha = trail.opacity * 0.3;
            this.ctx.fillStyle = '#ff6b6b';
            this.ctx.fillRect(Math.floor(trail.x - 4), Math.floor(trail.y - 2), 8, 4);
        });
        this.ctx.globalAlpha = 1;
    }
    
    drawPixelCar(car, isPlayer = false) {
        const x = Math.floor(car.x);
        const y = Math.floor(car.y);
        const w = Math.floor(car.width);
        const h = Math.floor(car.height);
        
        // Car body
        this.ctx.fillStyle = car.color;
        this.ctx.fillRect(x + 4, y + 8, w - 8, h - 16);
        
        // Car roof
        this.ctx.fillStyle = isPlayer ? '#cc0000' : this.adjustColor(car.color, -30);
        this.ctx.fillRect(x + 8, y + 12, w - 16, h - 24);
        
        // Windshield
        this.ctx.fillStyle = '#87CEEB';
        this.ctx.fillRect(x + 10, y + 14, w - 20, 8);
        
        // Headlights
        this.ctx.fillStyle = '#ffff00';
        this.ctx.fillRect(x + 6, y + 4, 6, 4);
        this.ctx.fillRect(x + w - 12, y + 4, 6, 4);
        
        // Rear lights
        this.ctx.fillStyle = '#ff0000';
        this.ctx.fillRect(x + 6, y + h - 8, 6, 4);
        this.ctx.fillRect(x + w - 12, y + h - 8, 6, 4);
        
        // Wheels
        this.ctx.fillStyle = '#000';
        this.ctx.fillRect(x + 2, y + 6, 4, 8);
        this.ctx.fillRect(x + w - 6, y + 6, 4, 8);
        this.ctx.fillRect(x + 2, y + h - 14, 4, 8);
        this.ctx.fillRect(x + w - 6, y + h - 14, 4, 8);
        
        // Nitro flames
        if (isPlayer && this.nitro.active) {
            this.ctx.fillStyle = '#ff6b6b';
            this.ctx.fillRect(x + 8, y + h, 4, 8);
            this.ctx.fillRect(x + w - 12, y + h, 4, 8);
            this.ctx.fillStyle = '#ffff00';
            this.ctx.fillRect(x + 10, y + h + 2, 2, 4);
            this.ctx.fillRect(x + w - 10, y + h + 2, 2, 4);
        }
    }
    
    drawPlayerCar() {
        this.drawPixelCar(this.playerCar, true);
    }
    
    drawTrafficCars() {
        this.trafficCars.forEach(car => {
            this.drawPixelCar(car, false);
        });
    }
    
    drawEffects() {
        if (this.combo > 3) {
            this.ctx.strokeStyle = '#ff6b6b';
            this.ctx.lineWidth = 2;
            this.ctx.strokeRect(
                Math.floor(this.playerCar.x - 2), 
                Math.floor(this.playerCar.y - 2), 
                Math.floor(this.playerCar.width + 4), 
                Math.floor(this.playerCar.height + 4)
            );
        }
    }
    
    adjustColor(color, amount) {
        const colors = {
            '#00ff00': '#00cc00',
            '#0000ff': '#0000cc',
            '#ffff00': '#cccc00',
            '#ff00ff': '#cc00cc',
            '#00ffff': '#00cccc',
            '#ffffff': '#cccccc'
        };
        return colors[color] || color;
    }
    
    showAchievement(text) {
        const achievementDiv = document.createElement('div');
        achievementDiv.className = 'achievement';
        achievementDiv.textContent = `🏆 ${text}`;
        document.getElementById('achievements').appendChild(achievementDiv);
        
        setTimeout(() => {
            achievementDiv.remove();
        }, 3000);
    }
    
    gameOver() {
        this.gameRunning = false;
        
        if (this.score > this.highScore) {
            this.highScore = this.score;
            localStorage.setItem('pixelRacingHighScore', this.highScore);
            this.updateHighScore();
            this.showAchievement('NEW HIGH SCORE!');
        }
        
        document.getElementById('finalScore').textContent = this.score;
        document.getElementById('finalDistance').textContent = `${Math.round(this.distance)}m`;
        document.getElementById('maxSpeed').textContent = `${this.maxSpeed} km/h`;
        document.getElementById('gameOver').style.display = 'block';
    }
    
    updateHighScore() {
        document.getElementById('high-score').textContent = this.highScore;
    }
}

const game = new PixelRacing();
