export class Game {
    constructor(canvas) {
        this.canvas = canvas;
        this.ctx = canvas.getContext('2d');
        this.assets = {
            images: {},
            audio: {}
        };
        
        // Game State
        this.isRunning = false;
        this.lastTime = 0;
        
        this.score = 0;
        this.combo = 1;
        this.overflow = 0;
        this.maxOverflow = 5;
        
        this.items = [];
        this.conveyorSpeed = 120; // pixels per second
        this.spawnTimer = 0;
        this.spawnInterval = 2000; // ms
        
        // Interaction state
        this.draggedItem = null;
        this.pointers = {};
        this.tapeTool = {
            baseX: 0, baseY: 0,
            x: 0, y: 0,
            isDragged: false,
            dragPointerId: null
        };
        
        // Layout metrics
        this.conveyorY = 0;
        this.itemSize = 80;
        this.binSize = 100;
        this.bins = [];
        this.animatingBins = [];
        this.particles = [];
        this.overflowBox = null;
        this.level = 1;
        this.scrollY = 0;
        this.targetScrollY = 0;
        this.maxScroll = 0;
        this.isScrolling = false;
        this.scrollPointerId = null;
        
        // UI elements
        this.scoreEl = document.getElementById('score-val');
        this.comboEl = document.getElementById('combo-val');
        this.levelEl = document.getElementById('level-display');
        this.themeNameEl = document.getElementById('theme-name');
        this.overflowEl = document.getElementById('overflow-val');
        this.levelUpOverlay = document.getElementById('level-up-overlay');
        this.levelClearOverlay = document.getElementById('level-clear-overlay');
        this.nextLevelBtn = document.getElementById('next-level-btn');
        this.clearLevelNameEl = document.getElementById('clear-level-name');
        this.clearScoreValEl = document.getElementById('clear-score-val');
        this.clearOverflowBtn = document.getElementById('clear-overflow-btn');
        this.adSkipBtn = document.getElementById('ad-skip-btn');
        this.pauseBtn = document.getElementById('pause-btn');
        this.pauseOverlay = document.getElementById('pause-overlay');
        this.resumeBtn = document.getElementById('resume-btn');
        
        if (this.pauseBtn) {
            this.pauseBtn.addEventListener('click', () => this.pause());
        }
        if (this.resumeBtn) {
            this.resumeBtn.addEventListener('click', () => this.resume());
        }
        
        if (this.nextLevelBtn) {
            this.nextLevelBtn.addEventListener('click', () => {
                this.levelClearOverlay.style.display = 'none';
                this.level++;
                if (window.setMaxLevelReached) window.setMaxLevelReached(this.level);
                this.setupLevel();
                this.isRunning = true;
                this.lastTime = performance.now();
                requestAnimationFrame(this.loop.bind(this));
            });
        }
        
        this.selectedSkin = localStorage.getItem('selectedSkin') || 'classic';
        this.currentTheme = 'classic';
        
        // Load Upgrades
        const savedUpgrades = JSON.parse(localStorage.getItem('upgrades')) || {
            conveyorSpeed: 0,
            overflowCapacity: 0,
            bonusMultiplier: 0,
            comboSaver: 0,
            goldenChance: 0,
            tapeSpeed: 0,
            magnet: 0,
            doubleChance: 0,
            stability: 0,
            timeFreeze: 0
        };
        this.upgrades = savedUpgrades;
        this.maxOverflow = 5 + (this.upgrades.overflowCapacity || 0) * 5;
        
        this.resize();
        this.setupInput();
    }
    
    setSkin(skinId) {
        this.selectedSkin = skinId;
        localStorage.setItem('selectedSkin', skinId);
    }

    applyUpgrades() {
        const savedUpgrades = JSON.parse(localStorage.getItem('upgrades')) || {
            conveyorSpeed: 0,
            overflowCapacity: 0,
            bonusMultiplier: 0,
            comboSaver: 0,
            goldenChance: 0,
            tapeSpeed: 0,
            magnet: 0,
            doubleChance: 0,
            stability: 0,
            timeFreeze: 0
        };
        this.upgrades = savedUpgrades;
        this.maxOverflow = 5 + (this.upgrades.overflowCapacity || 0) * 5;
    }
    
    resize() {
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        this.dpr = dpr;
        this.width = window.innerWidth;
        this.height = window.innerHeight;
        
        this.canvas.width = this.width * dpr;
        this.canvas.height = this.height * dpr;
        this.canvas.style.width = `${this.width}px`;
        this.canvas.style.height = `${this.height}px`;
        
        this.ctx.scale(dpr, dpr);
        
        // Mobile portrait layout - moved down to avoid UI overlap
        this.conveyorHeight = Math.min(this.height * 0.22, 180);
        this.conveyorY = this.height * 0.38; 
        
        this.overflowWidth = this.width * 0.30;
        this.conveyorWidth = this.width - this.overflowWidth;
        
        this.sortingAreaY = this.conveyorY + this.conveyorHeight / 2 + 80;
        
        const margin = 15;
        const workingWidth = this.width - margin * 2;
        const columns = 3;
        const binSpacing = workingWidth / columns;
        
        this.binSize = binSpacing * 0.75; // Bins are now larger
        const verticalSpacing = this.binSize * 1.6;
        
        this.itemSize = Math.min(this.width * 0.22, 110); 
        
        if (this.bins && this.bins.length > 0) {
            this.bins.forEach((bin) => {
                bin.x = margin + binSpacing * (bin.col + 0.5);
                bin.baseY = this.sortingAreaY + this.binSize * 0.8 + bin.row * verticalSpacing;
                bin.width = this.binSize;
                bin.height = this.binSize;
            });
            const totalBoxes = 3 * this.level;
            const totalRows = Math.ceil(totalBoxes / columns);
            const totalHeight = totalRows * verticalSpacing;
            const availableHeight = this.height - this.sortingAreaY;
            this.maxScroll = Math.max(0, totalHeight - availableHeight + this.binSize * 2);
        } else {
            this.setupLevel();
        }
        
        this.overflowBox = {
            x: this.conveyorWidth,
            y: this.conveyorY - this.conveyorHeight/2,
            w: this.overflowWidth,
            h: this.conveyorHeight
        };

        // Move tape tool further down so it doesn't overlap bins initially
        this.tapeTool.baseX = this.width - 60;
        this.tapeTool.baseY = this.height - 100;
        if (!this.tapeTool.isDragged) {
            this.tapeTool.x = this.tapeTool.baseX;
            this.tapeTool.y = this.tapeTool.baseY;
        }
    }
    
    setupLevel() {
        // Reset per-level state
        this.items = [];
        this.overflow = 0;
        this.conveyorSpeed = 120 + (this.upgrades.conveyorSpeed || 0) * 30;
        this.updateUI();

        // Theme selection based on level
        const themes = [
            { level: 1, id: 'classic', name: '标准车间' },
            { level: 3, id: 'neon', name: '霓虹工厂' },
            { level: 5, id: 'cyber', name: '赛博实验室' },
            { level: 7, id: 'space', name: '星际货仓' },
            { level: 9, id: 'pixel', name: '像素空间' },
            { level: 11, id: 'golden', name: '黄金车间' }
        ];
        
        const theme = themes.reverse().find(t => this.level >= t.level) || themes[themes.length - 1];
        this.currentTheme = theme.id;
        if (this.themeNameEl) this.themeNameEl.textContent = theme.name;

        const totalBoxes = 3 * this.level;
        this.bins = [];
        const columns = 3;
        
        const margin = 10;
        const workingWidth = this.width - margin * 2;
        const binSpacing = workingWidth / columns;
        
        this.binSize = binSpacing * 0.75; 
        const verticalSpacing = this.binSize * 1.6;
        
        const allAvailableTypes = ['milk', 'chips', 'soap', 'soda', 'coffee', 'donut', 'cereal'];
        // Unlock items faster: 3 types at Level 1, then +2 per level
        const typeCount = Math.min(allAvailableTypes.length, 1 + this.level * 2);
        const availableTypes = allAvailableTypes.slice(0, typeCount);
        
        for (let i = 0; i < totalBoxes; i++) {
            const row = Math.floor(i / columns);
            const col = i % columns;
            
            this.bins.push({
                type: availableTypes[Math.floor(Math.random() * availableTypes.length)],
                col: col,
                row: row,
                x: margin + binSpacing * (col + 0.5),
                baseY: this.sortingAreaY + this.binSize * 0.8 + row * verticalSpacing,
                y: 0,
                width: this.binSize,
                height: this.binSize,
                contents: [],
                state: 'open',
                flapAngle: 0,
                tapeProgress: 0,
                offsetX: 0,
                isDone: false
            });
        }
        
        this.scrollY = 0;
        this.targetScrollY = 0;
        
        const totalRows = Math.ceil(totalBoxes / columns);
        const totalHeight = totalRows * verticalSpacing;
        const availableHeight = this.height - this.sortingAreaY;
        
        this.maxScroll = Math.max(0, totalHeight - availableHeight + this.binSize * 2); 
        
        if (this.levelEl) {
            this.levelEl.textContent = `第 ${this.level} 关`;
        }
    }
    
    setupInput() {
        this.canvas.addEventListener('pointerdown', this.onPointerDown.bind(this));
        this.canvas.addEventListener('pointermove', this.onPointerMove.bind(this));
        this.canvas.addEventListener('pointerup', this.onPointerUp.bind(this));
        this.canvas.addEventListener('pointercancel', this.onPointerUp.bind(this));
    }
    
    playSound(key) {
        if (this.assets.audio[key]) {
            const snd = this.assets.audio[key].cloneNode();
            snd.volume = this.assets.audio[key].volume;
            if (key === 'sfx_sort_correct' && this.combo > 1) {
                snd.playbackRate = 1.0 + Math.min((this.combo - 1) * 0.05, 0.5);
            }
            snd.play().catch(() => {});
        }
    }
    
    onPointerDown(e) {
        if (!this.isRunning) return;
        const rect = this.canvas.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        
        // Check tape tool
        if (Math.hypot(this.tapeTool.x - x, this.tapeTool.y - y) < 80) {
            this.tapeTool.isDragged = true;
            this.tapeTool.dragPointerId = e.pointerId;
            this.playSound('sfx_grab');
            return;
        }
        
        let grabbedItem = false;
        for (let i = this.items.length - 1; i >= 0; i--) {
            const item = this.items[i];
            const dist = Math.hypot(item.x - x, item.y - y);
            if (dist < this.itemSize * 1.5) { // Keeps generous touch target despite smaller visuals
                this.draggedItem = item;
                item.isDragged = true;
                item.dragPointerId = e.pointerId;
                item.targetScale = 1.0;
                
                if (item.state === 'overflow') {
                    this.overflow = Math.max(0, this.overflow - 1);
                    this.updateUI();
                }
                item.state = 'dragged';
                grabbedItem = true;
                
                this.playSound('sfx_grab');
                break;
            }
        }
        
        if (!grabbedItem && y > this.sortingAreaY) {
            this.isScrolling = true;
            this.scrollPointerId = e.pointerId;
            this.lastTouchY = y;
        }
    }
    
    onPointerMove(e) {
        if (!this.isRunning) return;
        const rect = this.canvas.getBoundingClientRect();
        const y = e.clientY - rect.top;
        const x = e.clientX - rect.left;
        
        if (this.isScrolling && this.scrollPointerId === e.pointerId) {
            const delta = y - this.lastTouchY;
            this.targetScrollY -= delta;
            this.targetScrollY = Math.max(0, Math.min(this.targetScrollY, this.maxScroll));
            this.lastTouchY = y;
            return;
        }
        
        if (this.tapeTool.isDragged && this.tapeTool.dragPointerId === e.pointerId) {
            this.tapeTool.x = x;
            this.tapeTool.y = y;
            return;
        }
        
        if (!this.draggedItem) return;
        if (this.draggedItem.dragPointerId === e.pointerId) {
            let targetX = x;
            let targetY = y;

            // Magnet logic
            if (this.upgrades.magnet > 0) {
                const magnetRange = 100 + this.upgrades.magnet * 50;
                let nearestMatchingBin = null;
                let minDist = magnetRange;

                for (const bin of this.bins) {
                    if (bin.state === 'open' && bin.type === this.draggedItem.type) {
                        const dist = Math.hypot(x - (bin.x + bin.offsetX), y - bin.y);
                        if (dist < minDist) {
                            minDist = dist;
                            nearestMatchingBin = bin;
                        }
                    }
                }

                if (nearestMatchingBin) {
                    // Smoothly pull towards the bin
                    const pullStrength = 0.3 + (this.upgrades.magnet * 0.1);
                    targetX = x + ((nearestMatchingBin.x + nearestMatchingBin.offsetX) - x) * pullStrength;
                    targetY = y + (nearestMatchingBin.y - y) * pullStrength;
                    this.draggedItem.isMagnetized = true;
                } else {
                    this.draggedItem.isMagnetized = false;
                }
            }

            this.draggedItem.x = targetX;
            this.draggedItem.y = targetY;
        }
    }
    
    onPointerUp(e) {
        if (!this.isRunning) return;
        
        if (this.isScrolling && this.scrollPointerId === e.pointerId) {
            this.isScrolling = false;
            this.scrollPointerId = null;
        }
        
        if (this.tapeTool.isDragged && this.tapeTool.dragPointerId === e.pointerId) {
            this.tapeTool.isDragged = false;
            this.tapeTool.dragPointerId = null;
            
            const rect = this.canvas.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            
            let tapedBin = null;
            for (const bin of this.bins) {
                if (bin.state === 'needs_tape') {
                    const bx = bin.x + bin.offsetX;
                    if (Math.abs(x - bx) < bin.width/2 && Math.abs(y - bin.y) < bin.height/2) {
                        tapedBin = bin;
                        break;
                    }
                }
            }
            
            if (tapedBin) {
                tapedBin.state = 'taping';
                this.playSound('sfx_tape');
                this.spawnParticles(tapedBin.x + tapedBin.offsetX, tapedBin.y, '#feca57', 25, 400); // Taping burst
                this.score += 50 * this.combo; // Bonus for taping!
                this.updateUI();
            }
            
            this.tapeTool.x = this.tapeTool.baseX;
            this.tapeTool.y = this.tapeTool.baseY;
            return;
        }
        
        if (!this.draggedItem) return;
        if (this.draggedItem.dragPointerId === e.pointerId) {
            const item = this.draggedItem;
            item.isDragged = false;
            item.dragPointerId = null;
            this.draggedItem = null;
            
            let droppedInBin = null;
            for (const bin of this.bins) {
                if (bin.state === 'open') {
                    const bx = bin.x + bin.offsetX;
                    if (item.x > bx - bin.width && item.x < bx + bin.width &&
                        item.y > bin.y - bin.height && item.y < bin.y + bin.height) {
                        droppedInBin = bin;
                        break;
                    }
                }
            }

            // Magnet assistance for dropping
            if (!droppedInBin && this.upgrades.magnet > 0) {
                const magnetRange = 80 + this.upgrades.magnet * 40;
                let nearestMatchingBin = null;
                let minDist = magnetRange;

                for (const bin of this.bins) {
                    if (bin.state === 'open' && bin.type === item.type) {
                        const dist = Math.hypot(item.x - (bin.x + bin.offsetX), item.y - bin.y);
                        if (dist < minDist) {
                            minDist = dist;
                            nearestMatchingBin = bin;
                        }
                    }
                }
                if (nearestMatchingBin) {
                    droppedInBin = nearestMatchingBin;
                }
            }
            
            if (droppedInBin) {
                if (droppedInBin.type === item.type && droppedInBin.contents.length < 2) {
                    let basePoints = item.isRare ? 100 : 10;
                    const doubleChance = (this.upgrades.doubleChance || 0) * 0.1;
                    if (Math.random() < doubleChance) {
                        basePoints *= 2;
                    }
                    const bonus = (this.upgrades.bonusMultiplier || 0) * 5;
                    this.score += (basePoints + bonus) * this.combo;
                    this.combo++;
                    this.playSound('sfx_sort_correct');
                    this.spawnParticles(item.targetX, item.targetY, '#1dd1a1', 15, 300); // Correct match burst
                    this.updateUI();
                    
                    const slotIndex = droppedInBin.contents.length;
                    item.targetX = droppedInBin.x + (slotIndex === 0 ? -this.binSize * 0.22 : this.binSize * 0.22);
                    item.targetY = droppedInBin.y;
                    item.targetRot = slotIndex === 0 ? -0.2 : 0.2;
                    item.targetScale = (this.binSize * 0.45) / this.itemSize;
                    item.state = 'bin_snapping';
                    
                    droppedInBin.contents.push(item);
                    this.items = this.items.filter(i => i !== item);
                } else {
                    const saverChance = (this.upgrades.comboSaver || 0) * 0.15;
                    if (Math.random() > saverChance) {
                        this.combo = 1;
                    }
                    this.playSound('sfx_sort_wrong');
                    this.updateUI();
                    this.returnItemToConveyor(item);
                }
            } else {
                this.returnItemToConveyor(item);
            }
        }
    }
    
    returnItemToConveyor(item) {
        item.state = 'conveyor';
        item.y = this.conveyorY;
        if (item.x > this.conveyorWidth - this.itemSize) {
            item.x = this.conveyorWidth - this.itemSize;
        }
        item.rotation = (Math.random() - 0.5) * 0.2;
        item.targetScale = 1.0;
    }
    
    updateUI() {
        if(this.scoreEl) this.scoreEl.textContent = this.score.toString().padStart(6, '0');
        if(this.comboEl) this.comboEl.textContent = `连击 ${Math.max(0, this.combo - 1)}X`;
        if(this.overflowEl) this.overflowEl.textContent = this.overflow;
        
        if (this.clearOverflowBtn) {
            this.clearOverflowBtn.style.display = (this.isRunning && this.overflow > 0) ? 'block' : 'none';
        }

        if(this.scoreEl) {
            this.scoreEl.style.transform = 'scale(1.3)';
            setTimeout(() => this.scoreEl.style.transform = 'scale(1)', 150);
        }
    }
    
    start(startingLevel = 1) {
        this.applyUpgrades();
        this.isRunning = true;
        this.score = 0;
        this.combo = 1;
        this.overflow = 0;
        this.items = [];
        this.level = startingLevel;
        this.conveyorSpeed = 120 + this.upgrades.conveyorSpeed * 30;
        this.setupLevel();
        this.updateUI();
        
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop.bind(this));
    }

    clearOverflow() {
        // Find items in overflow or falling to it
        this.items = this.items.filter(item => item.state !== 'overflow' && item.state !== 'falling');
        this.overflow = 0;
        this.updateUI();
        this.playSound('sfx_tape'); // Reuse tape sound for a "cleanup" feel
    }
    
    gameOver() {
        this.isRunning = false;
        this.playSound('sfx_gameover');
        if (this.onGameOver) this.onGameOver(this.score);
    }

    pause() {
        if (!this.isRunning) return;
        this.isRunning = false;
        if (this.pauseOverlay) this.pauseOverlay.style.display = 'flex';
    }

    resume() {
        if (this.isRunning) return;
        this.isRunning = true;
        if (this.pauseOverlay) this.pauseOverlay.style.display = 'none';
        this.lastTime = performance.now();
        requestAnimationFrame(this.loop.bind(this));
    }

    returnToMenu() {
        this.isRunning = false;
        if (this.pauseOverlay) this.pauseOverlay.style.display = 'none';
        if (this.onReturnToMenu) this.onReturnToMenu();
    }
    
    spawnItem() {
        const currentTypes = this.bins.map(b => b.type);
        const type = currentTypes[Math.floor(Math.random() * currentTypes.length)];
        
        const rareChance = (this.upgrades.goldenChance || 0) * 0.05;
        const isRare = Math.random() < rareChance;

        const stability = this.upgrades.stability || 0;
        const rotation = stability > 0 ? 0 : (Math.random() - 0.5) * 0.2;

        this.items.push({
            type: type,
            isRare: isRare,
            x: -this.itemSize,
            y: this.conveyorY,
            isDragged: false,
            state: 'conveyor',
            rotation: rotation,
            scale: 1.0,
            targetScale: 1.0
        });
    }

    spawnParticles(x, y, color, count = 10, speed = 200) {
        const colors = color ? [color] : ['#1dd1a1', '#feca57', '#ff4757', '#54a0ff', '#5f27cd'];
        for (let i = 0; i < count; i++) {
            this.particles.push({
                x: x,
                y: y,
                vx: (Math.random() - 0.5) * speed,
                vy: (Math.random() - 0.5) * speed,
                size: Math.random() * 5 + 2,
                color: colors[Math.floor(Math.random() * colors.length)],
                life: 1.0,
                decay: Math.random() * 2 + 1
            });
        }
    }
    
    update(dt) {
        // Remove done bins at the start so shifting logic is accurate
        this.bins = this.bins.filter(b => !b.isDone);

        // Only update gameplay logic if running
        if (!this.isRunning) return;

        // Dynamic column-based shifting: boxes move up to fill gaps in their own column
        const columns = 3;
        const verticalSpacing = this.binSize * 1.6;
        const targetSortingY = this.sortingAreaY + this.binSize * 0.8;

        for (let col = 0; col < columns; col++) {
            // Get all bins in this column, sorted by their original row
            const columnBins = this.bins
                .filter(b => b.col === col)
                .sort((a, b) => a.row - b.row);
            
            // Assign each bin a "target row index" based on its position in the remaining stack
            columnBins.forEach((bin, index) => {
                const targetBaseY = targetSortingY + index * verticalSpacing;
                bin.baseY += (targetBaseY - bin.baseY) * 5 * dt; // Smoothly slide to new position
            });
        }

        const oldSpeed = this.conveyorSpeed;
        this.conveyorSpeed += dt * 0.5;
        
        // Tiered Speed Up Notification (every 50 speed units)
        const startSpeed = 120 + (this.upgrades?.conveyorSpeed || 0) * 30;
        const oldTier = Math.floor((oldSpeed - startSpeed) / 50);
        const newTier = Math.floor((this.conveyorSpeed - startSpeed) / 50);
        
        if (newTier > oldTier) {
            this.showLevelUpAnimation(`加速！`);
        }

        this.spawnTimer -= dt * 1000;
        if (this.spawnTimer <= 0) {
            this.spawnItem();
            this.spawnInterval = Math.max(700, 1800 - (this.conveyorSpeed - 120) * 5);
            this.spawnTimer = this.spawnInterval;
        }
        
        for (let i = this.items.length - 1; i >= 0; i--) {
            const item = this.items[i];
            
            if (item.targetScale !== undefined) {
                item.scale += (item.targetScale - item.scale) * 15 * dt;
            }

            if (!item.isDragged) {
                if (item.state === 'conveyor') {
                    item.x += this.conveyorSpeed * dt;
                    
                    // Check overflow
                    if (item.x > this.conveyorWidth + this.itemSize * 0.2) {
                        item.state = 'falling';
                        
                        const padX = 15;
                        const borderW = 12;
                        const innerX = this.overflowBox.x + padX + borderW;
                        const innerW = this.overflowBox.w - padX * 2 - borderW;
                        const padTop = 15;
                        const padBot = 30;
                        const innerY = this.overflowBox.y + padTop;
                        const innerH = this.overflowBox.h - padTop - padBot;
                        
                        const margin = this.itemSize / 2;
                        item.targetX = innerX + margin + Math.random() * (innerW - margin * 2);
                        item.targetY = innerY + 20 + margin + Math.random() * (innerH - 20 - margin * 2);
                        item.targetRot = item.rotation + (Math.random() - 0.5) * Math.PI;
                        item.targetScale = 0.8;
                    }
                } else if (item.state === 'falling') {
                    const freezeMultiplier = 1 - (this.upgrades.timeFreeze || 0) * 0.15;
                    const fallSpeed = 8 * freezeMultiplier;
                    
                    item.x += (item.targetX - item.x) * fallSpeed * dt;
                    item.y += (item.targetY - item.y) * fallSpeed * dt;
                    item.rotation += (item.targetRot - item.rotation) * fallSpeed * dt;

                    if (Math.hypot(item.targetX - item.x, item.targetY - item.y) < 5) {
                        item.x = item.targetX;
                        item.y = item.targetY;
                        item.state = 'overflow';
                        this.overflow++;
                        this.combo = 1;
                        this.playSound('sfx_overflow');
                        this.updateUI();
                        
                        if (this.overflow > 5) {
                            this.gameOver();
                        }
                    }
                }
            }
        }
        
        // Handle Scrolling smoothly
        if (this.targetScrollY !== undefined) {
            this.scrollY += (this.targetScrollY - this.scrollY) * 15 * dt;
        }
        
        // Update active bins' items and states
        for (const bin of this.bins) {
            bin.y = bin.baseY - (this.scrollY || 0); // Apply scroll offset
            
            for (const item of bin.contents) {
                // Keep item targetY aligned with bin's scrolling Y
                item.targetY = bin.y;
                item.x += (item.targetX + bin.offsetX - item.x) * 15 * dt;
                item.y += (item.targetY - item.y) * 15 * dt;
                item.rotation += (item.targetRot - item.rotation) * 15 * dt;
                if (item.targetScale !== undefined) {
                    item.scale += (item.targetScale - item.scale) * 15 * dt;
                }
            }
            
            if (bin.state === 'open') {
                if (bin.contents.length >= 2) {
                    const allSnapped = bin.contents.every(item => 
                        Math.hypot((item.targetX + bin.offsetX) - item.x, item.targetY - item.y) < 2
                    );
                    if (allSnapped) bin.state = 'closing';
                }
            } else if (bin.state === 'closing') {
                bin.flapAngle = Math.min(1, bin.flapAngle + dt * 4);
                if (bin.flapAngle >= 1) bin.state = 'needs_tape';
            } else if (bin.state === 'taping') {
                const tapeSpeedMultiplier = 1 + (this.upgrades.tapeSpeed || 0) * 0.25;
                bin.tapeProgress = Math.min(1, bin.tapeProgress + dt * 3 * tapeSpeedMultiplier);
                if (bin.tapeProgress >= 1) bin.state = 'moving_out';
            } else if (bin.state === 'moving_out') {
                bin.offsetX += 1000 * dt;
                if (bin.offsetX > this.width) {
                    bin.isDone = true;
                }
            }
        }

        // Update particles
        for (let i = this.particles.length - 1; i >= 0; i--) {
            const p = this.particles[i];
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 400 * dt; // gravity
            p.life -= p.decay * dt;
            if (p.life <= 0) {
                this.particles.splice(i, 1);
            }
        }
        
        // Remove done bins and check level completion
        if (this.bins.length === 0) {
            this.showLevelClear();
        }
    }

    showLevelClear() {
        this.isRunning = false;
        
        if (this.levelClearOverlay) {
            if (this.clearLevelNameEl) {
                const themes = {
                    classic: '标准车间', neon: '霓虹工厂', cyber: '赛博实验室',
                    space: '星际货仓', pixel: '像素空间', golden: '黄金车间'
                };
                this.clearLevelNameEl.textContent = themes[this.currentTheme] || '车间完成';
            }
            if (this.clearScoreValEl) {
                this.clearScoreValEl.textContent = this.score.toLocaleString();
            }
            
            this.levelClearOverlay.style.display = 'flex';
            this.playSound('sfx_levelup');
            
            // Celebration particles
            const colors = ['#1dd1a1', '#feca57', '#ff4757', '#54a0ff', '#5f27cd'];
            for (let i = 0; i < 60; i++) {
                this.particles.push({
                    x: this.width / 2,
                    y: this.height / 2,
                    vx: (Math.random() - 0.5) * 800,
                    vy: (Math.random() - 0.5) * 800,
                    size: Math.random() * 10 + 5,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    life: 1.5,
                    decay: Math.random() * 0.4 + 0.3
                });
            }
        }
    }

    showLevelUpAnimation(text) {
        if (this.levelUpOverlay) {
            const banner = this.levelUpOverlay.querySelector('.level-up-banner');
            banner.textContent = text;
            this.levelUpOverlay.style.display = 'flex';
            this.playSound('sfx_levelup');
            
            // Create particle explosion
            const colors = ['#1dd1a1', '#feca57', '#ff4757', '#54a0ff', '#5f27cd'];
            for (let i = 0; i < 50; i++) {
                this.particles.push({
                    x: this.width / 2,
                    y: this.height / 2,
                    vx: (Math.random() - 0.5) * 600,
                    vy: (Math.random() - 0.5) * 600,
                    size: Math.random() * 8 + 4,
                    color: colors[Math.floor(Math.random() * colors.length)],
                    life: 1.0,
                    decay: Math.random() * 0.5 + 0.5
                });
            }

            // The CSS animation handles the timing and fade out, we just hide the container after
            setTimeout(() => {
                this.levelUpOverlay.style.display = 'none';
            }, 1600);
        }
    }
    
    drawBackground() {
        const bgImg = this.assets.images[`bg_${this.currentTheme}`];
        if (bgImg) {
            // Draw background image scaled to cover the screen
            const canvasAspect = this.width / this.height;
            const imgAspect = bgImg.width / bgImg.height;
            
            let drawW, drawH, drawX, drawY;
            if (canvasAspect > imgAspect) {
                drawW = this.width;
                drawH = this.width / imgAspect;
                drawX = 0;
                drawY = (this.height - drawH) / 2;
            } else {
                drawW = this.height * imgAspect;
                drawH = this.height;
                drawX = (this.width - drawW) / 2;
                drawY = 0;
            }
            this.ctx.drawImage(bgImg, drawX, drawY, drawW, drawH);
            
            // Subtle overlay to keep UI readable
            this.ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
            this.ctx.fillRect(0, 0, this.width, this.height);
        } else {
            this.ctx.fillStyle = '#252525';
            this.ctx.fillRect(0, 0, this.width, this.height);
            
            this.ctx.strokeStyle = '#2E2E2E';
            this.ctx.lineWidth = 1;
            const gridSize = 40;
            
            this.ctx.beginPath();
            for (let x = 0; x < this.width; x += gridSize) {
                this.ctx.moveTo(x, 0);
                this.ctx.lineTo(x, this.height);
            }
            for (let y = 0; y < this.height; y += gridSize) {
                this.ctx.moveTo(0, y);
                this.ctx.lineTo(this.width, y);
            }
            this.ctx.stroke();
        }
    }
    
    drawHazardBorder(x, y, w, h, color = '#EBB30A') {
        this.ctx.fillStyle = '#303030';
        this.ctx.fillRect(x, y, w, h);
        
        this.ctx.fillStyle = color;
        const stripeWidth = 20;
        const stripeSpacing = 40;
        const offset = (performance.now() / 1000 * this.conveyorSpeed * 0.5) % stripeSpacing;
        
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(x, y, w, h);
        this.ctx.clip();
        for (let sx = -stripeSpacing + offset; sx < w; sx += stripeSpacing) {
            this.ctx.fillRect(sx, y, stripeWidth, h);
        }
        this.ctx.restore();
    }

    drawVerticalHazardBorder(x, y, w, h, color = '#EBB30A') {
        this.ctx.fillStyle = '#303030';
        this.ctx.fillRect(x, y, w, h);
        
        this.ctx.fillStyle = color;
        const stripeHeight = 20;
        const stripeSpacing = 40;
        
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(x, y, w, h);
        this.ctx.clip();
        for (let sy = 0; sy < h; sy += stripeSpacing) {
            this.ctx.fillRect(x, sy, w, stripeHeight);
        }
        this.ctx.restore();
    }

    drawConveyor() {
        const topY = this.conveyorY - this.conveyorHeight/2;
        const bottomY = this.conveyorY + this.conveyorHeight/2;
        
        // Belt colors based on theme
        const themeColors = {
            classic: { belt: '#AD8B63', lines: '#93744D', hazard: '#EBB30A' },
            neon: { belt: '#2d3436', lines: '#a29bfe', hazard: '#00d2ff' },
            cyber: { belt: '#636e72', lines: '#0984e3', hazard: '#74b9ff' },
            space: { belt: '#2c3e50', lines: '#95a5a6', hazard: '#e74c3c' },
            pixel: { belt: '#d35400', lines: '#e67e22', hazard: '#f1c40f' },
            golden: { belt: '#f1c40f', lines: '#f39c12', hazard: '#ffffff' }
        };
        const colors = themeColors[this.currentTheme] || themeColors.classic;

        // Belt
        this.ctx.fillStyle = colors.belt;
        this.ctx.fillRect(0, topY, this.conveyorWidth, this.conveyorHeight);
        
        // Belt lines
        this.ctx.strokeStyle = colors.lines;
        this.ctx.lineWidth = 2;
        const lineSpacing = 60;
        const offset = (performance.now() / 1000 * this.conveyorSpeed) % lineSpacing;
        
        this.ctx.beginPath();
        for (let x = -lineSpacing + offset; x < this.conveyorWidth; x += lineSpacing) {
            this.ctx.moveTo(x, topY);
            this.ctx.lineTo(x, bottomY);
        }
        this.ctx.stroke();
        
        const borderHeight = 12;
        this.drawHazardBorder(0, topY - borderHeight, this.conveyorWidth, borderHeight, colors.hazard);
        this.drawHazardBorder(0, bottomY, this.conveyorWidth, borderHeight, colors.hazard);
    }
    
    drawOverflow() {
        const { x, y, w, h } = this.overflowBox;
        
        const themeColors = {
            classic: { belt: '#AD8B63', hazard: '#EBB30A' },
            neon: { belt: '#2d3436', hazard: '#00d2ff' },
            cyber: { belt: '#636e72', hazard: '#74b9ff' },
            space: { belt: '#2c3e50', hazard: '#e74c3c' },
            pixel: { belt: '#d35400', hazard: '#f1c40f' },
            golden: { belt: '#f1c40f', hazard: '#ffffff' }
        };
        const colors = themeColors[this.currentTheme] || themeColors.classic;

        // Background
        this.ctx.fillStyle = colors.belt;
        this.ctx.fillRect(x, y, w, h);
        
        // Borders
        const borderW = 12;
        // Top
        this.drawHazardBorder(x, y - borderW, w, borderW, colors.hazard);
        // Bottom
        this.drawHazardBorder(x, y + h, w, borderW, colors.hazard);
        // Left
        this.drawVerticalHazardBorder(x, y - borderW, borderW, h + borderW * 2, colors.hazard);
        // Right
        this.drawVerticalHazardBorder(x + w - borderW, y - borderW, borderW, h + borderW * 2, colors.hazard);
        
        // Inner dark box
        const padX = 10;
        const padTop = 15;
        const padBot = 30;
        
        const innerX = x + borderW + padX;
        const innerW = w - borderW * 2 - padX * 2;
        const innerY = y + padTop;
        const innerH = h - padTop - padBot;
        
        this.ctx.fillStyle = '#1A1A1A';
        this.ctx.fillRect(innerX, innerY, innerW, innerH);
        
        // Orange bar
        const barW = innerW * 0.6;
        const barH = 6;
        const barX = innerX + (innerW - barW)/2;
        const barY = innerY + 10;
        
        this.ctx.fillStyle = '#444';
        this.ctx.fillRect(barX, barY, barW, barH);
        
        this.ctx.fillStyle = '#FF6B00';
        const fillW = barW * Math.min(1, this.overflow / this.maxOverflow);
        this.ctx.fillRect(barX, barY, fillW, barH);
        
        // Text
        this.ctx.fillStyle = this.currentTheme === 'classic' ? '#1A1A1A' : '#ffffff';
        this.ctx.font = 'bold 12px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText("溢出区", x + w/2, y + h - 10);
    }
    
    drawSortingArea() {
        const topY = this.conveyorY + this.conveyorHeight/2 + 40;
        
        this.ctx.fillStyle = '#515151';
        this.ctx.font = 'bold 14px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.fillText(`第 ${this.level} 关 分拣中`, this.width/2, topY);
        
        const margin = 20;
        const areaX = margin;
        const areaY = topY + 20;
        const areaW = this.width - margin * 2;
        const areaH = this.height - areaY - margin;
        
        this.ctx.strokeStyle = '#AFA01A';
        this.ctx.lineWidth = 3;
        const cl = 15;
        
        this.ctx.beginPath();
        this.ctx.moveTo(areaX, areaY + cl); this.ctx.lineTo(areaX, areaY); this.ctx.lineTo(areaX + cl, areaY);
        this.ctx.moveTo(areaX + areaW - cl, areaY); this.ctx.lineTo(areaX + areaW, areaY); this.ctx.lineTo(areaX + areaW, areaY + cl);
        this.ctx.moveTo(areaX, areaY + areaH - cl); this.ctx.lineTo(areaX, areaY + areaH); this.ctx.lineTo(areaX + cl, areaY + areaH);
        this.ctx.moveTo(areaX + areaW - cl, areaY + areaH); this.ctx.lineTo(areaX + areaW, areaY + areaH); this.ctx.lineTo(areaX + areaW, areaY + areaH - cl);
        this.ctx.stroke();
        
        // Add Clipping for bins and scrolling
        this.ctx.save();
        this.ctx.beginPath();
        this.ctx.rect(0, areaY, this.width, this.height - areaY);
        this.ctx.clip();
        
        // Draw bins sorted by offsetX so moving ones overlap properly
        const sortedBins = [...this.bins].sort((a, b) => a.offsetX - b.offsetX);
        for (const bin of sortedBins) {
            this.drawBin(bin);
        }
        
        this.ctx.restore();
        
        this.drawTapeTool();
    }
    
    drawTapeTool() {
        const {x, y, isDragged} = this.tapeTool;
        this.ctx.save();
        this.ctx.translate(x, y);
        
        // Double the size of the tape dispenser
        this.ctx.scale(2.0, 2.0);
        
        if (isDragged) {
            this.ctx.scale(1.2, 1.2);
            this.ctx.shadowColor = 'rgba(0,0,0,0.3)';
            this.ctx.shadowBlur = 10;
            this.ctx.shadowOffsetY = 15;
        }

        // Dispenser body
        this.ctx.fillStyle = '#E63946';
        this.ctx.fillRect(-20, -15, 40, 30);
        
        // Tape roll
        this.ctx.fillStyle = '#F1FAEE';
        this.ctx.beginPath();
        this.ctx.arc(-5, 0, 12, 0, Math.PI*2);
        this.ctx.fill();
        this.ctx.fillStyle = '#1D3557';
        this.ctx.beginPath();
        this.ctx.arc(-5, 0, 4, 0, Math.PI*2);
        this.ctx.fill();
        
        // Tape cutter
        this.ctx.fillStyle = '#A8DADC';
        this.ctx.fillRect(15, -5, 10, 20);
        
        // "TAPE" Label floating above
        this.ctx.fillStyle = '#FFFFFF';
        this.ctx.font = 'bold 12px sans-serif';
        this.ctx.textAlign = 'center';
        this.ctx.textBaseline = 'middle';
        this.ctx.fillText('封箱带', 0, -22);

        this.ctx.restore();
    }
    
    drawBin(bin) {
        this.ctx.save();
        this.ctx.translate(bin.offsetX, 0);
        
        const bx = bin.x - bin.width/2;
        const by = bin.y - bin.height/2;
        
        // Draw box interior (darker)
        this.ctx.fillStyle = '#947254';
        this.ctx.fillRect(bx, by, bin.width, bin.height);
        this.ctx.strokeStyle = '#7C6044';
        this.ctx.lineWidth = 4;
        this.ctx.strokeRect(bx, by, bin.width, bin.height);
        
        if (bin.state === 'open') {
            const skinSuffix = this.selectedSkin === 'classic' ? '' : '_' + this.selectedSkin;
            const imgKey = `item_${bin.type}${skinSuffix}`;
            const img = this.assets.images[imgKey] || this.assets.images[`item_${bin.type}`];
            if (img) {
                const s = this.binSize * 0.45;
                if (bin.contents.length < 1) {
                    this.ctx.save();
                    this.ctx.globalAlpha = 0.4;
                    this.ctx.translate(bin.x - this.binSize * 0.22, bin.y);
                    this.ctx.rotate(-0.2);
                    this.ctx.drawImage(img, -s/2, -s/2, s, s);
                    this.ctx.restore();
                }
                if (bin.contents.length < 2) {
                    this.ctx.save();
                    this.ctx.globalAlpha = 0.4;
                    this.ctx.translate(bin.x + this.binSize * 0.22, bin.y);
                    this.ctx.rotate(0.2);
                    this.ctx.drawImage(img, -s/2, -s/2, s, s);
                    this.ctx.restore();
                }
            }
        }
        
        if (bin.contents) {
            for (const item of bin.contents) {
                const skinSuffix = this.selectedSkin === 'classic' ? '' : '_' + this.selectedSkin;
                const iImgKey = item.isRare ? `item_${item.type}_rare` : `item_${item.type}${skinSuffix}`;
                const iImg = this.assets.images[iImgKey] || this.assets.images[`item_${item.type}`];
                if (iImg) {
                    this.ctx.save();
                    // Item handles its own absolute positioning, so we need to counter the bin.offsetX translation
                    this.ctx.translate(item.x - bin.offsetX, item.y);
                    this.ctx.rotate(item.rotation);
                    const s = this.itemSize * (item.scale !== undefined ? item.scale : 1);
                    this.ctx.drawImage(iImg, -s/2, -s/2, s, s);
                    this.ctx.restore();
                }
            }
        }

        // Flaps (Left and Right)
        this.ctx.fillStyle = '#C3A17B';
        this.ctx.strokeStyle = '#7C6044';
        this.ctx.lineWidth = 3;
        const flapWidth = bin.width / 2;
        
        const lerp = (a, b, t) => a + (b - a) * t;
        
        // flapAngle goes 0 (open) to 1 (closed)
        const leftFlapW = lerp(-flapWidth, flapWidth, bin.flapAngle);
        
        this.ctx.save();
        this.ctx.translate(bin.x - bin.width/2, bin.y);
        this.ctx.fillRect(0, -bin.height/2, leftFlapW, bin.height);
        this.ctx.strokeRect(0, -bin.height/2, leftFlapW, bin.height);
        this.ctx.restore();
        
        // Right flap
        // Flap draws from hinge towards center. Hinge is at right edge.
        // When open (0), it extends outward to the right, so width is +flapWidth (relative to right hinge, wait).
        // If we draw from right hinge, we want to go right when open (width = +flapWidth).
        // When closed (1), we want to go left to center (width = -flapWidth).
        const rightFlapW = lerp(flapWidth, -flapWidth, bin.flapAngle);
        
        this.ctx.save();
        this.ctx.translate(bin.x + bin.width/2, bin.y);
        this.ctx.fillRect(0, -bin.height/2, rightFlapW, bin.height);
        this.ctx.strokeRect(0, -bin.height/2, rightFlapW, bin.height);
        this.ctx.restore();
        
        // Vertical line when fully closed
        if (bin.flapAngle > 0.95) {
            this.ctx.beginPath();
            this.ctx.moveTo(bin.x, bin.y - bin.height/2);
            this.ctx.lineTo(bin.x, bin.y + bin.height/2);
            this.ctx.stroke();
        }
        
        // Tape
        if (bin.tapeProgress > 0) {
            this.ctx.fillStyle = 'rgba(235, 213, 179, 0.9)';
            const maxTapeWidth = bin.width * 0.8;
            const tapeWidth = maxTapeWidth * bin.tapeProgress;
            // Tape goes across the middle vertical seam, so we draw it centered horizontally.
            // Let's make the tape vertical or horizontal?
            // "a single neat square box with a clear vertical line down the middle where the flaps join."
            // So the seam is vertical. The tape should probably go horizontally across the vertical seam!
            this.ctx.fillRect(bin.x - tapeWidth/2, bin.y - 15, tapeWidth, 30);
        }
        
        // Needs tape pulsing indicator
        if (bin.state === 'needs_tape') {
            this.ctx.fillStyle = `rgba(230, 57, 70, ${0.5 + Math.sin(performance.now()/150)*0.3})`;
            this.ctx.beginPath();
            this.ctx.arc(bin.x, bin.y, 10, 0, Math.PI*2);
            this.ctx.fill();
        }

        this.ctx.restore();
    }
    
    drawItems() {
        const toDraw = [...this.items].sort((a, b) => (a.isDragged === b.isDragged) ? 0 : a.isDragged ? 1 : -1);
        for (const item of toDraw) {
            const skinSuffix = this.selectedSkin === 'classic' ? '' : '_' + this.selectedSkin;
            const imgKey = item.isRare ? `item_${item.type}_rare` : `item_${item.type}${skinSuffix}`;
            const img = this.assets.images[imgKey] || this.assets.images[`item_${item.type}`];
            if (img) {
                this.ctx.save();
                this.ctx.translate(item.x, item.y);
                this.ctx.rotate(item.rotation);
                const baseScale = item.scale !== undefined ? item.scale : 1;
                const scale = item.isDragged ? baseScale * 1.2 : baseScale;
                this.ctx.scale(scale, scale);
                if (item.isDragged) {
                    this.ctx.shadowColor = 'rgba(0,0,0,0.3)';
                    this.ctx.shadowBlur = 10;
                    this.ctx.shadowOffsetY = 15;
                }

                // Add sparkle for rare items
                if (item.isRare) {
                    this.ctx.shadowColor = '#FFD700';
                    this.ctx.shadowBlur = 15;
                }

                // Add time freeze effect
                if (item.state === 'falling' && (this.upgrades.timeFreeze || 0) > 0) {
                    this.ctx.shadowColor = '#00f2ff';
                    this.ctx.shadowBlur = 20;
                    this.ctx.globalAlpha = 0.8;
                }

                // Add magnetic glow
                if (item.isMagnetized) {
                    this.ctx.shadowColor = '#00D2FF';
                    this.ctx.shadowBlur = 20;
                    this.ctx.strokeStyle = '#00D2FF';
                    this.ctx.lineWidth = 3;
                    this.ctx.strokeRect(-this.itemSize/2 - 5, -this.itemSize/2 - 5, this.itemSize + 10, this.itemSize + 10);
                }
                
                this.ctx.drawImage(img, -this.itemSize/2, -this.itemSize/2, this.itemSize, this.itemSize);
                this.ctx.restore();
            }
        }
    }
    
    draw() {
        this.drawBackground();
        this.drawConveyor();
        this.drawOverflow();
        this.drawSortingArea();
        this.drawItems();
        this.drawParticles();
    }

    drawParticles() {
        for (const p of this.particles) {
            this.ctx.save();
            this.ctx.globalAlpha = p.life;
            this.ctx.fillStyle = p.color;
            this.ctx.beginPath();
            this.ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            this.ctx.fill();
            this.ctx.restore();
        }
    }
    
    loop(timestamp) {
        const dt = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;
        
        if (dt < 0.1) {
            this.update(dt);
            
            // Always update particles even when game is paused for overlay
            if (!this.isRunning) {
                for (let i = this.particles.length - 1; i >= 0; i--) {
                    const p = this.particles[i];
                    p.x += p.vx * dt;
                    p.y += p.vy * dt;
                    p.vy += 400 * dt; // gravity
                    p.life -= p.decay * dt;
                    if (p.life <= 0) {
                        this.particles.splice(i, 1);
                    }
                }
            }
            
            this.draw();
        }
        requestAnimationFrame(this.loop.bind(this));
    }
}
