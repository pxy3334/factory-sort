import { Game } from './game.js';
import { init, id } from '@instantdb/core';

const APP_ID = '93e17446-2b47-4977-8d00-4b89f816c72e'; // Temporary public app id
const db = init({ appId: APP_ID });

window.ProgressLogger.logProgress('startup', { message: 'Main script loaded' });

const canvas = document.getElementById('gameCanvas');
const startScreen = document.getElementById('start-screen');
const startBtn = document.getElementById('start-btn');

const game = new Game(canvas);

// Load assets
const assets = {
    images: {
        item_chips: 'assets/item_chips-2.webp',
        item_soap: 'assets/item_soap-2.webp',
        item_milk: 'assets/item_milk-2.webp',
        item_soda: 'assets/item_soda.webp',
        item_coffee: 'assets/item_coffee.webp',
        item_donut: 'assets/item_donut-webp.webp',
        item_cereal: 'assets/item_cereal-webp.webp',
        overflow_bin: 'assets/overflow_bin.webp',
        item_chips_neon: 'assets/item_chips_neon.webp',
        item_soap_neon: 'assets/item_soap_neon.webp',
        item_milk_neon: 'assets/item_milk_neon.webp',
        item_soda_neon: 'assets/item_soda_neon.webp',
        item_coffee_neon: 'assets/item_coffee_neon.webp',
        item_donut_neon: 'assets/item_donut_neon.webp',
        item_cereal_neon: 'assets/item_cereal_neon.webp',
        item_chips_golden: 'assets/item_chips_golden.webp',
        item_soap_golden: 'assets/item_soap_golden.webp',
        item_milk_golden: 'assets/item_milk_golden.webp',
        item_soda_golden: 'assets/item_soda_golden.webp',
        item_coffee_golden: 'assets/item_coffee_golden.webp',
        item_donut_golden: 'assets/item_donut_golden.webp',
        item_cereal_golden: 'assets/item_cereal_golden.webp',
        item_chips_cyber: 'assets/item_chips_cyber.webp',
        item_soap_cyber: 'assets/item_soap_cyber.webp',
        item_milk_cyber: 'assets/item_milk_cyber.webp',
        item_soda_cyber: 'assets/item_soda_cyber.webp',
        item_coffee_cyber: 'assets/item_coffee_cyber.webp',
        item_donut_cyber: 'assets/item_donut_cyber.webp',
        item_cereal_cyber: 'assets/item_cereal_cyber.webp',
        item_chips_space: 'assets/item_chips_space.webp',
        item_soap_space: 'assets/item_soap_space.webp',
        item_milk_space: 'assets/item_milk_space.webp',
        item_soda_space: 'assets/item_soda_space.webp',
        item_coffee_space: 'assets/item_coffee_space.webp',
        item_donut_space: 'assets/item_donut_space.webp',
        item_cereal_space: 'assets/item_cereal_space.webp',
        item_chips_pixel: 'assets/item_chips_pixel.webp',
        item_soap_pixel: 'assets/item_soap_pixel.webp',
        item_milk_pixel: 'assets/item_milk_pixel.webp',
        item_soda_pixel: 'assets/item_soda_pixel.webp',
        item_coffee_pixel: 'assets/item_coffee_pixel.webp',
        item_donut_pixel: 'assets/item_donut_pixel_extra.webp',
        item_cereal_pixel: 'assets/item_cereal_pixel_extra.webp',
        item_chips_rare: 'assets/item_chips_golden_extra.webp',
        item_soap_rare: 'assets/item_soap_golden_extra.webp',
        item_milk_rare: 'assets/item_milk_golden_extra.webp',
        item_soda_rare: 'assets/item_soda_rare.webp',
        item_coffee_rare: 'assets/item_coffee_rare.webp',
        item_donut_rare: 'assets/item_donut_rare.webp',
        item_cereal_rare: 'assets/item_cereal_rare.webp',
        bg_classic: 'assets/bg_classic.webp',
        bg_neon: 'assets/bg_neon.webp',
        bg_cyber: 'assets/bg_cyber.webp',
        bg_space: 'assets/bg_space.webp',
        bg_pixel: 'assets/bg_pixel.webp',
        bg_golden: 'assets/bg_golden.webp'
    },
    audio: {
        bgm: 'assets/audio/bgm_loop.mp3',
        sfx_grab: 'assets/audio/sfx_grab.mp3',
        sfx_sort_correct: 'assets/audio/sfx_sort_correct.mp3',
        sfx_sort_wrong: 'assets/audio/sfx_sort_wrong.mp3',
        sfx_overflow: 'assets/audio/sfx_overflow.mp3',
        sfx_tape: 'assets/audio/sfx_tape.mp3',
        sfx_gameover: 'assets/audio/sfx_gameover.mp3',
        sfx_levelup: 'assets/audio/sfx_levelup.mp3'
    }
};

window.ProgressLogger.logProgress('startup', { message: 'Loading assets...' });

async function loadAssets() {
    const loadPromises = [];

    // Load Images
    for (const [key, path] of Object.entries(assets.images)) {
        loadPromises.push(new Promise((resolve, reject) => {
            const img = new Image();
            img.crossOrigin = 'anonymous';
            img.onload = () => {
                game.assets.images[key] = img;
                resolve();
            };
            img.onerror = reject;
            img.src = path;
        }));
    }

    // Load Audio (Audio elements)
    for (const [key, path] of Object.entries(assets.audio)) {
        const audio = new Audio();
        audio.src = path;
        // Don't strictly wait for audio to load fully before starting, just create the element
        if (key === 'bgm') {
            audio.loop = true;
            audio.volume = 0.4;
        } else {
            audio.volume = 0.8;
        }
        game.assets.audio[key] = audio;
    }

    try {
        await Promise.all(loadPromises);
        window.ProgressLogger.logProgress('startup', { message: 'Assets loaded successfully' });
        
        startBtn.textContent = '开始游戏';
        startBtn.addEventListener('click', startGame);
    } catch (e) {
        console.error("Failed to load assets", e);
        startBtn.textContent = '资源加载失败';
    }
}

function startGame() {
    startScreen.style.display = 'none';
    const adReviveBtn = document.getElementById('ad-revive-btn');
    adReviveBtn.style.display = 'none';
    
    // Hide game over summary
    const summary = document.getElementById('game-over-summary');
    const startDesc = document.getElementById('start-desc');
    summary.style.display = 'none';
    startDesc.style.display = 'block';
    startScreen.querySelector('h1').innerHTML = '极速<br>分拣';
    const tutorialScreen = document.getElementById('tutorial-screen');
    const tutorialTimerEl = document.getElementById('tutorial-timer');
    const skipBtn = document.getElementById('skip-tutorial-btn');
    
    tutorialScreen.style.display = 'flex';
    
    let timeLeft = 5;
    tutorialTimerEl.textContent = `${timeLeft}秒后开始...`;
    
    // Attempt to play bgm
    if (game.assets.audio.bgm) {
        game.assets.audio.bgm.play().catch(e => console.warn("Audio autoplay prevented", e));
    }
    
    const intervalId = setInterval(() => {
        timeLeft--;
        if (timeLeft > 0) {
            tutorialTimerEl.textContent = `${timeLeft}秒后开始...`;
        }
    }, 1000);
    
    const timeoutId = setTimeout(() => {
        finishTutorial();
    }, 5000);
    
    function finishTutorial() {
        clearInterval(intervalId);
        clearTimeout(timeoutId);
        tutorialScreen.style.display = 'none';
        skipBtn.removeEventListener('click', finishTutorial);
        game.start();
    }
    
    skipBtn.addEventListener('click', finishTutorial);
}

const adReviveBtn = document.getElementById('ad-revive-btn');
adReviveBtn.addEventListener('click', () => {
    const adOverlay = document.getElementById('ad-overlay');
    const adTimer = document.getElementById('ad-timer');
    adOverlay.style.display = 'flex';
    
    let timeLeft = 5;
    adTimer.textContent = timeLeft;
    
    const interval = setInterval(() => {
        timeLeft--;
        adTimer.textContent = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(interval);
            adOverlay.style.display = 'none';
            // Reward: Clear overflow
            game.overflow = 0;
            game.updateUI();
            startScreen.style.display = 'none';
            game.isRunning = true;
            game.lastTime = performance.now();
            requestAnimationFrame(game.loop.bind(game));
        }
    }, 1000);
});

// Emergency Cleanup Logic
const clearOverflowBtn = document.getElementById('clear-overflow-btn');
clearOverflowBtn.addEventListener('click', () => {
    if (game.score >= 500) {
        game.score -= 500;
        game.clearOverflow();
        showToast('清理成功！扣除 500 积分');
    } else {
        showToast('积分不足 (需要 500 积分)', true);
    }
});

// Ad Skip Level Logic
const adSkipBtn = document.getElementById('ad-skip-btn');
adSkipBtn.addEventListener('click', () => {
    const adOverlay = document.getElementById('ad-overlay');
    const adTimer = document.getElementById('ad-timer');
    const levelClearOverlay = document.getElementById('level-clear-overlay');
    
    adOverlay.style.display = 'flex';
    levelClearOverlay.style.display = 'none';
    
    let timeLeft = 5;
    adTimer.textContent = timeLeft;
    
    const interval = setInterval(() => {
        timeLeft--;
        adTimer.textContent = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(interval);
            adOverlay.style.display = 'none';
            // Reward: Skip an extra level (current level + 2 total progress)
            game.level += 2;
            if (window.setMaxLevelReached) window.setMaxLevelReached(game.level); // Update progression
            game.setupLevel();
            game.isRunning = true;
            game.lastTime = performance.now();
            requestAnimationFrame(game.loop.bind(game));
            showToast('已跳过关卡！');
        }
    }, 1000);
});

// Pause Menu Logic
const pauseMenuBtn = document.getElementById('pause-menu-btn');
if (pauseMenuBtn) {
    pauseMenuBtn.addEventListener('click', () => {
        game.returnToMenu();
    });
}

game.onReturnToMenu = () => {
    startScreen.style.display = 'flex';
    // Reset start screen state
    const summary = document.getElementById('game-over-summary');
    const startDesc = document.getElementById('start-desc');
    summary.style.display = 'none';
    startDesc.style.display = 'block';
    startBtn.textContent = '开始游戏';
};

// Level Select Logic
const levelSelectOverlay = document.getElementById('level-select-overlay');
const levelSelectBtn = document.getElementById('level-select-btn');
const closeLevelSelectBtn = document.getElementById('close-level-select-btn');
const levelGrid = document.getElementById('level-grid');

function getMaxLevelReached() {
    return parseInt(localStorage.getItem('maxLevelReached')) || 1;
}

window.setMaxLevelReached = function(level) {
    const currentMax = getMaxLevelReached();
    if (level > currentMax) {
        localStorage.setItem('maxLevelReached', level);
    }
}

levelSelectBtn.addEventListener('click', () => {
    updateLevelSelectUI();
    levelSelectOverlay.style.display = 'flex';
});

closeLevelSelectBtn.addEventListener('click', () => {
    levelSelectOverlay.style.display = 'none';
});

function updateLevelSelectUI() {
    const maxLevel = getMaxLevelReached();
    levelGrid.innerHTML = '';
    
    // Show up to 16 levels or maxLevel + 4
    const displayCount = Math.max(16, maxLevel + 4);
    
    for (let i = 1; i <= displayCount; i++) {
        const isUnlocked = i <= maxLevel;
        const btn = document.createElement('button');
        btn.textContent = i;
        btn.style.width = '100%';
        btn.style.height = '60px';
        btn.style.fontSize = '1.2rem';
        btn.style.padding = '0';
        btn.style.borderRadius = '12px';
        btn.style.background = isUnlocked ? 'linear-gradient(to bottom, #54a0ff, #2e86de)' : '#636e72';
        btn.style.boxShadow = isUnlocked ? '0 4px 0 #2e86de' : 'none';
        btn.style.opacity = isUnlocked ? '1' : '0.5';
        btn.disabled = !isUnlocked;
        
        if (isUnlocked) {
            btn.addEventListener('click', () => {
                levelSelectOverlay.style.display = 'none';
                startScreen.style.display = 'none';
                game.start(i);
            });
        }
        
        levelGrid.appendChild(btn);
    }
}

// Shop Logic
const shopOverlay = document.getElementById('shop-overlay');
const shopBtn = document.getElementById('shop-btn');
const closeShopBtn = document.getElementById('close-shop-btn');
const shopPointsDisplay = document.getElementById('shop-points');
const shopGrid = document.getElementById('shop-grid');
const tabSkins = document.getElementById('tab-skins');
const tabUpgrades = document.getElementById('tab-upgrades');

let currentShopTab = 'skins';

const SKINS = [
    { id: 'classic', name: '经典款式', price: 0, image: 'item_chips' },
    { id: 'neon', name: '赛博霓虹', price: 2000, image: 'item_soda_neon' },
    { id: 'golden', name: '奢华纯金', price: 5000, image: 'item_donut_golden' },
    { id: 'cyber', name: '未来科技', price: 8000, image: 'item_coffee_cyber' },
    { id: 'space', name: '星际探索', price: 12000, image: 'item_milk_space' },
    { id: 'pixel', name: '复古像素', price: 15000, image: 'item_cereal_pixel' }
];

const UPGRADES = [
    { id: 'conveyorSpeed', name: '极速传送', description: '提高传送速度 (更具挑战)', maxLevel: 5, basePrice: 1000 },
    { id: 'overflowCapacity', name: '仓库扩容', description: '增加 5 个溢出上限', maxLevel: 5, basePrice: 2000 },
    { id: 'bonusMultiplier', name: '效率提升', description: '每件物品额外 +5 分', maxLevel: 10, basePrice: 1500 },
    { id: 'comboSaver', name: '连击保险', description: '15% 概率在失误时不重置连击', maxLevel: 3, basePrice: 3000 },
    { id: 'goldenChance', name: '幸运星', description: '增加 5% 稀有黄金物品出现率 (10倍分数)', maxLevel: 5, basePrice: 4000 },
    { id: 'tapeSpeed', name: '快速封箱', description: '封箱速度提升 25%', maxLevel: 4, basePrice: 2500 },
    { id: 'magnet', name: '强力磁铁', description: '拖拽时物品会自动吸附到正确箱子', maxLevel: 3, basePrice: 5000 },
    { id: 'doubleChance', name: '幸运双倍', description: '10% 概率获得双倍分数', maxLevel: 5, basePrice: 6000 },
    { id: 'stability', name: '传送带稳定', description: '物品不再随机倾斜，更容易抓取', maxLevel: 1, basePrice: 10000 },
    { id: 'timeFreeze', name: '时空静止', description: '大幅减慢物品掉入溢出区的速度', maxLevel: 5, basePrice: 4500 }
];

function getOwnedSkins() {
    return JSON.parse(localStorage.getItem('ownedSkins')) || ['classic'];
}

function getUpgrades() {
    return JSON.parse(localStorage.getItem('upgrades')) || {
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
}

function getTotalPoints() {
    return parseInt(localStorage.getItem('totalPoints')) || 0;
}

function addPoints(amount) {
    const total = getTotalPoints() + amount;
    localStorage.setItem('totalPoints', total);
    updateShopUI();
}

shopBtn.addEventListener('click', () => {
    updateShopUI();
    shopOverlay.style.display = 'flex';
});

closeShopBtn.addEventListener('click', () => {
    shopOverlay.style.display = 'none';
});

tabSkins.addEventListener('click', () => {
    currentShopTab = 'skins';
    tabSkins.classList.add('active');
    tabUpgrades.classList.remove('active');
    updateShopUI();
});

tabUpgrades.addEventListener('click', () => {
    currentShopTab = 'upgrades';
    tabUpgrades.classList.add('active');
    tabSkins.classList.remove('active');
    updateShopUI();
});

function updateShopUI() {
    const points = getTotalPoints();
    shopPointsDisplay.textContent = points.toLocaleString();
    shopGrid.innerHTML = '';
    
    if (currentShopTab === 'skins') {
        const owned = getOwnedSkins();
        const selected = game.selectedSkin;
        
        SKINS.forEach(skin => {
            const isOwned = owned.includes(skin.id);
            const isSelected = selected === skin.id;
            const canAfford = points >= skin.price;
            
            const item = document.createElement('div');
            item.className = `shop-item ${isSelected ? 'selected' : ''}`;
            
            const img = game.assets.images[skin.image];
            const imgSrc = img ? img.src : '';
            
            item.innerHTML = `
                <img src="${imgSrc}" alt="${skin.name}">
                <div class="skin-name">${skin.name}</div>
                <div style="color: #feca57; font-weight: bold;">${isOwned ? '已拥有' : skin.price + ' 积分'}</div>
                <button class="buy-btn ${isOwned ? 'owned' : ''}" 
                    ${!isOwned && !canAfford ? 'disabled' : ''}>
                    ${isOwned ? (isSelected ? '已选择' : '选择') : '购买'}
                </button>
            `;
            
            const btn = item.querySelector('.buy-btn');
            btn.addEventListener('click', () => {
                if (isOwned) {
                    game.setSkin(skin.id);
                    updateShopUI();
                } else if (canAfford) {
                    const newTotal = points - skin.price;
                    localStorage.setItem('totalPoints', newTotal);
                    const newOwned = [...owned, skin.id];
                    localStorage.setItem('ownedSkins', JSON.stringify(newOwned));
                    game.setSkin(skin.id);
                    updateShopUI();
                }
            });
            shopGrid.appendChild(item);
        });
    } else {
        const upgrades = getUpgrades();
        
        UPGRADES.forEach(upg => {
            const level = upgrades[upg.id] || 0;
            const isMax = level >= upg.maxLevel;
            const price = upg.basePrice * (level + 1);
            const canAfford = points >= price;
            
            const item = document.createElement('div');
            item.className = 'shop-item';
            item.style.gridColumn = 'span 2';
            item.style.flexDirection = 'row';
            item.style.justifyContent = 'space-between';
            item.style.textAlign = 'left';
            item.style.alignItems = 'center';
            
            item.innerHTML = `
                <div style="flex: 1;">
                    <div class="skin-name">${upg.name} <span style="color: #1dd1a1;">Lv.${level}</span></div>
                    <div style="font-size: 0.9rem; color: #aaa;">${upg.description}</div>
                </div>
                <div style="width: 120px; text-align: right;">
                    <div style="color: #feca57; font-weight: bold; margin-bottom: 5px;">${isMax ? '最高等级' : price + ' 积分'}</div>
                    <button class="buy-btn" ${isMax || !canAfford ? 'disabled' : ''}>
                        ${isMax ? '已满级' : '升级'}
                    </button>
                </div>
            `;
            
            const btn = item.querySelector('.buy-btn');
            if (!isMax) {
                btn.addEventListener('click', () => {
                    if (canAfford) {
                        const newTotal = points - price;
                        localStorage.setItem('totalPoints', newTotal);
                        upgrades[upg.id] = level + 1;
                        localStorage.setItem('upgrades', JSON.stringify(upgrades));
                        game.applyUpgrades();
                        updateShopUI();
                    }
                });
            }
            shopGrid.appendChild(item);
        });
    }
}

// Toast Utility
function showToast(message, isError = false) {
    rewardToast.textContent = message;
    rewardToast.style.background = isError ? 'rgba(238, 82, 83, 0.95)' : 'rgba(29, 209, 161, 0.95)';
    rewardToast.style.display = 'block';
    
    // Reset animation
    rewardToast.style.animation = 'none';
    rewardToast.offsetHeight; // trigger reflow
    rewardToast.style.animation = 'slideDown 0.5s ease-out, fadeOut 0.5s ease-in 2.5s forwards';
    
    setTimeout(() => {
        rewardToast.style.display = 'none';
    }, 3000);
}

// Daily Reward Logic
const dailyRewardBtn = document.getElementById('daily-reward-btn');
const rewardDot = dailyRewardBtn.querySelector('.reward-dot');
const rewardToast = document.getElementById('reward-toast');
const doubleRewardOverlay = document.getElementById('double-reward-overlay');
const adDoubleBtn = document.getElementById('ad-double-btn');
const skipDoubleBtn = document.getElementById('skip-double-btn');

let bonusScore = 0;

function checkDailyReward() {
    const lastClaim = localStorage.getItem('lastRewardClaim');
    const today = new Date().toDateString();
    
    if (lastClaim !== today) {
        rewardDot.style.display = 'block';
        dailyRewardBtn.disabled = false;
        dailyRewardBtn.style.opacity = '1';
    } else {
        rewardDot.style.display = 'none';
        dailyRewardBtn.style.opacity = '0.7';
    }
}

dailyRewardBtn.addEventListener('click', () => {
    const lastClaim = localStorage.getItem('lastRewardClaim');
    const today = new Date().toDateString();
    
    if (lastClaim !== today) {
        doubleRewardOverlay.style.display = 'flex';
    } else {
        showToast('你今天已经领取过奖励啦，明天再来吧！', true);
    }
});

function claimReward(doubled = false) {
    const today = new Date().toDateString();
    localStorage.setItem('lastRewardClaim', today);
    
    const amount = doubled ? 1000 : 500;
    addPoints(amount); // Add to shop points
    
    bonusScore = amount;
    rewardDot.style.display = 'none';
    dailyRewardBtn.style.opacity = '0.7';
    doubleRewardOverlay.style.display = 'none';
    
    showToast(`恭喜获得 ${bonusScore} 奖励分！`);
    
    window.ProgressLogger.logProgress('gameplay', { message: `Daily reward claimed: ${bonusScore} points` });
}

adDoubleBtn.addEventListener('click', () => {
    const adOverlay = document.getElementById('ad-overlay');
    const adTimer = document.getElementById('ad-timer');
    adOverlay.style.display = 'flex';
    doubleRewardOverlay.style.display = 'none';
    
    let timeLeft = 5;
    adTimer.textContent = timeLeft;
    
    const interval = setInterval(() => {
        timeLeft--;
        adTimer.textContent = timeLeft;
        if (timeLeft <= 0) {
            clearInterval(interval);
            adOverlay.style.display = 'none';
            claimReward(true);
        }
    }, 1000);
});

skipDoubleBtn.addEventListener('click', () => {
    claimReward(false);
});

// Update startGame to include bonus
const originalStartGame = startGame;
function startGameWithBonus() {
    originalStartGame();
    if (bonusScore > 0) {
        game.score = bonusScore;
        game.updateUI();
        bonusScore = 0; // Reset for next time
    }
}
startBtn.removeEventListener('click', startGame);
startBtn.addEventListener('click', startGameWithBonus);

// Leaderboard Logic
const leaderboardOverlay = document.getElementById('leaderboard-overlay');
const leaderboardBtn = document.getElementById('leaderboard-btn');
const closeLeaderboardBtn = document.getElementById('close-leaderboard-btn');
const leaderboardList = document.getElementById('leaderboard-list');
const nameInputContainer = document.getElementById('name-input-container');
const playerNameInput = document.getElementById('player-name');
const submitScoreBtn = document.getElementById('submit-score-btn');

let currentFinalScore = 0;

leaderboardBtn.addEventListener('click', () => showLeaderboard());
closeLeaderboardBtn.addEventListener('click', () => {
    leaderboardOverlay.style.display = 'none';
});

async function showLeaderboard(isHighScore = false) {
    leaderboardOverlay.style.display = 'flex';
    nameInputContainer.style.display = isHighScore ? 'flex' : 'none';
    
    leaderboardList.innerHTML = '<li class="leaderboard-item">加载中...</li>';
    
    try {
        // Simple fetch of top 10 scores
        db.subscribe({ leaderboards: {} }, (result) => {
            if (result.error) {
                leaderboardList.innerHTML = '<li class="leaderboard-item">加载失败</li>';
                return;
            }
            
            const scores = result.data.leaderboards
                .sort((a, b) => b.score - a.score)
                .slice(0, 10);
            
            leaderboardList.innerHTML = '';
            if (scores.length === 0) {
                leaderboardList.innerHTML = '<li class="leaderboard-item">暂无记录</li>';
            } else {
                scores.forEach((entry, index) => {
                    const li = document.createElement('li');
                    li.className = 'leaderboard-item';
                    li.innerHTML = `
                        <span><span class="rank">#${index + 1}</span> ${entry.name}</span>
                        <span>${entry.score.toLocaleString()}</span>
                    `;
                    leaderboardList.appendChild(li);
                });
            }
        });
    } catch (e) {
        leaderboardList.innerHTML = '<li class="leaderboard-item">连接错误</li>';
    }
}

submitScoreBtn.addEventListener('click', async () => {
    const name = playerNameInput.value.trim() || '匿名工友';
    if (currentFinalScore > 0) {
        try {
            await db.transact([
                db.tx.leaderboards[id()].update({
                    name: name,
                    score: currentFinalScore,
                    date: Date.now()
                })
            ]);
            nameInputContainer.style.display = 'none';
            playerNameInput.value = '';
            currentFinalScore = 0;
            showToast('分数已成功提交！');
        } catch (e) {
            showToast('提交失败，请重试', true);
        }
    }
});

game.onGameOver = (score) => {
    currentFinalScore = score;
    
    // Points to Coins conversion (10 points = 1 coin)
    const earnedCoins = Math.floor(score / 10);
    addPoints(earnedCoins); 
    
    startScreen.style.display = 'flex';
    startScreen.querySelector('h1').textContent = '游戏结束';
    
    const startDesc = document.getElementById('start-desc');
    const summary = document.getElementById('game-over-summary');
    const finalScoreVal = document.getElementById('final-score-val');
    const earnedCoinsVal = document.getElementById('earned-coins-val');
    
    startDesc.style.display = 'none';
    summary.style.display = 'block';
    finalScoreVal.textContent = score.toLocaleString();
    earnedCoinsVal.textContent = `+${earnedCoins.toLocaleString()}`;
    
    startBtn.textContent = '重新开始';
    
    const adReviveBtn = document.getElementById('ad-revive-btn');
    adReviveBtn.style.display = 'block';

    // Show leaderboard if it's a significant score
    if (score > 0) {
        setTimeout(() => showLeaderboard(true), 1500);
    }
};

// Handle window resize
window.addEventListener('resize', () => {
    game.resize();
});

loadAssets();
checkDailyReward();
