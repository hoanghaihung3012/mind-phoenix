/**
 * Học Viện Phú Thọ (Phu Tho Academy) - Canvas Rendering & World Controller
 * Bối cảnh trường học hoành tráng, nhân vật chibi xịn xò, thú cưng theo sau,
 * hệ thống cửa hàng, bảng nhiệm vụ và đại hội tri thức.
 */

import {
  MAP_CONFIG,
  POI_LOCATIONS,
  DEFAULT_NPCS,
  CAMPUS_NPCS,
  CUSTOMIZATION_OPTIONS,
  PET_CONFIGS,
  DAILY_MISSIONS,
  createDefaultPlayer,
  checkProximityPOI,
  isSpecialZoneUnlocked,
  calculateLevel,
  SoundController,
  AcademyNetworkManager,
  clamp,
  getOutfitDefinition,
  calculateMinimapCoords,
  findNearestPOI,
} from './academy.mjs';
import { MINIGAME_DATA } from './minigames.mjs';
import { SoccerMinigame } from './soccer.js';
import { BasketballMinigame } from './basketball.js';
import { FishingMinigame } from './fishing.js';
import { FlowerGardenMinigame } from './flowerGame.js';
import { WildlifeSystem } from './wildlife.js';
import {
  buildAllTextures,
  TEXTURES,
  PLATE_INFO,
  drawCharacter,
  drawPet,
  SKIN_STYLES,
  TEACHER_STYLE,
  CanvasGraphics,
} from './art/index.js';
import {
  BUILDINGS,
  TREES,
  BENCHES,
  FLOWER_BEDS,
  FLAGPOLE,
  FLOWER_GARDEN,
  BOARD,
  GATE,
  WORLD,
  BOUNDS,
  OBSTACLES,
} from './data/mapLayout.js';

export const BUILDING_SIGN_NAMES = {
  grand: 'TRƯỜNG TIỂU HỌC PHÚ THỌ',
  library: 'THƯ VIỆN TỪ VỰNG',
  literature: 'NHÀ NGỮ VĂN',
  spelling: 'KHU CHÍNH TẢ',
  arena: 'ĐẤU TRƯỜNG 60S',
  idiom: 'THÀNH NGỮ',
  math: 'VƯỜN TOÁN HỌC',
  pets: 'KHU THÚ CƯNG',
  shop: 'CỬA HÀNG',
  arcade: 'KHU TRÒ CHƠI',
  soccer: 'SÂN BÓNG ĐÁ',
  basketball: 'SÂN BÓNG RỔ',
  pond: 'HỒ CÁ PHÚ THỌ',
  flower_garden: 'VƯỜN HOA PHÚ THỌ',
};

export const HAIR_STYLE_MAP = {
  short: 0,
  spiky: 1,
  bob: 2,
  twintail: 3,
  ponytail: 4,
  curly: 5,
};

export const HAIR_COLORS_LIST = ['#1f1f1f', '#4a2c11', '#7c3f1d', '#1e3a8a', '#b45309'];

export const ARCADE_GAMES = [
  { id: 'apple-catch', title: 'Hứng Táo Vui Nhộn', icon: '🍎', category: 'action', badge: 'Phản xạ', desc: 'Di chuyển giỏ hứng táo chín mọng, né sâu bọ và giải đố nhanh!' },
  { id: 'breakout', title: 'Đập Gạch Vượt Ải', icon: '🧱', category: 'action', badge: 'Phản xạ', desc: 'Điều khiển thanh trượt đập vỡ các khối gạch tri thức thần kỳ!' },
  { id: 'duck-race', title: 'Đua Vịt Tri Thức', icon: '🦆', category: 'logic', badge: 'Thi đấu', desc: 'Cuộc đua vịt hồi hộp, giải đố để đưa chú vịt của bạn về đích!' },
  { id: 'code-the-bot', title: 'Lập Trình Robot', icon: '🤖', category: 'logic', badge: 'Tư duy', desc: 'Kéo thả câu lệnh lập trình dẫn chú robot vượt chướng ngại vật!' },
  { id: 'math-chain', title: 'Nối Chuỗi Toán Học', icon: '🧮', category: 'math', badge: 'Toán học', desc: 'Khám phá chuỗi phép tính kỳ diệu và tìm ra quy luật con số!' },
  { id: 'math-challenge', title: 'Thử Thách Tính Nhẩm', icon: '⚡', category: 'math', badge: 'Toán học', desc: 'Tính nhẩm siêu tốc trong 60 giây và chinh phục điểm số kỷ lục!' },
  { id: 'memory-safari', title: 'Lật Thẻ Trí Nhớ', icon: '🦁', category: 'logic', badge: 'Trí nhớ', desc: 'Lật tìm các cặp hình con vật đáng yêu trong khu rừng kỳ thú!' },
  { id: 'noi-tu', title: 'Đấu Trường Nối Từ', icon: '🔤', category: 'viet', badge: 'Tiếng Việt', desc: 'Nối từ tiếng Việt tài tình, mở rộng vốn từ vựng phong phú!' },
  { id: 'sentence-builder', title: 'Ghép Câu Hoàn Chỉnh', icon: '📝', category: 'viet', badge: 'Tiếng Việt', desc: 'Sắp xếp các khối từ thành câu văn chuẩn ngữ pháp tiếng Việt!' },
  { id: 'shadow-puzzle', title: 'Ghép Bóng Đồ Vật', icon: '👤', category: 'logic', badge: 'Quan sát', desc: 'Nhận diện hình dáng và ghép đồ vật vào đúng bóng râm!' },
  { id: 'sky-jump', title: 'Nhảy Cao Phiêu Lưu', icon: '🦘', category: 'action', badge: 'Phản xạ', desc: 'Nhảy qua các bậc thang mây bay lượn và thu thập ngôi sao may mắn!' },
  { id: 'soi-chinh-ta', title: 'Soi Lỗi Chính Tả', icon: '🔍', category: 'viet', badge: 'Tiếng Việt', desc: 'Thử tài làm biên tập viên nhí, phát hiện và sửa lỗi chính tả!' },
  { id: 'spell-quest', title: 'Hành Trình Ghép Chữ', icon: '🗺️', category: 'viet', badge: 'Tiếng Việt', desc: 'Điền chữ cái còn thiếu vào từ để hoàn thành câu đố học tập!' },
  { id: 'vua-tieng-viet', title: 'Vua Tiếng Việt', icon: '👑', category: 'viet', badge: 'Tiếng Việt', desc: 'Đoán từ bí mật theo phong cách gameshow Vua Tiếng Việt lôi cuốn!' },
  { id: 'word-pop', title: 'Bắn Bong Bóng Chữ', icon: '🎈', category: 'viet', badge: 'Ngôn ngữ', desc: 'Bắn vỡ bong bóng chữ theo đúng chủ đề từ vựng yêu cầu!' }
];

function drawFittedText(ctx, text, cx, cy, maxW, baseFontSize, fontFace, color, minFontSize = 8.5) {
  let size = baseFontSize;
  const targetW = Math.max(20, maxW - 8);
  ctx.font = `bold ${size}px ${fontFace}`;
  while (size > minFontSize && ctx.measureText(text).width > targetW) {
    size -= 0.5;
    ctx.font = `bold ${size}px ${fontFace}`;
  }
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, cx, cy, targetW);
}

class AcademyGame {
  constructor() {
    this.canvas = document.getElementById('gameCanvas');
    this.ctx = this.canvas.getContext('2d');
    this.sound = new SoundController();

    // Generate high-resolution procedural textures from phutho art
    buildAllTextures();

    const saved = this.loadLocalPlayer();
    this.player = createDefaultPlayer(saved);

    // Follower Pet position
    this.playerPetPos = { x: this.player.x - 40, y: this.player.y, animFrame: 0 };

    // Camera (zoom 0.85 = view balanced and crisp for expanded buildings)
    this.camera = {
      zoom: 0.85,
      x: this.player.x - (window.innerWidth / 0.85) / 2,
      y: this.player.y - (window.innerHeight / 0.85) / 2,
    };

    // Default student NPCs (legacy bots)
    this.npcs = DEFAULT_NPCS.map(n => ({
      ...n,
      petPos: { x: n.x - 35, y: n.y, animFrame: 0 },
      bobOffset: Math.random() * Math.PI * 2
    }));

    // Campus Staff NPCs (Thầy Hiệu Trưởng, Cô Giáo Mai, Bác Bảo Vệ, Bác Làm Vườn)
    this.campusNpcs = (CAMPUS_NPCS || []).map(n => ({
      ...n,
      petPos: { x: n.x - 35, y: n.y, animFrame: 0 },
      bobOffset: Math.random() * Math.PI * 2,
      lastSpeakTime: performance.now() + Math.random() * 8000,
      speakInterval: 18000 + Math.random() * 15000 // Nói định kỳ mỗi 18-33s
    }));

    // Other online players
    this.remotePlayers = new Map();

    // Chat and speech bubbles
    this.speechBubbles = new Map();

    // Particles & ripples
    this.clickRipples = [];
    this.particles = [];

    // Controls
    this.keys = {};
    this.activePOI = null;

    // Soccer, Basketball, Fishing & Flower Garden Minigames
    this.soccerGame = null;
    this.basketballGame = null;
    this.fishingGame = null;
    this.flowerGardenGame = null;
    this.campusBall = { x: 3350, y: 2020, vx: 0, vy: 0, r: 12, rot: 0 };
    this.campusBasketball = { x: 1950, y: 1520, vx: 0, vy: 0, r: 12, rot: 0 };

    // Hệ thống thiên nhiên: Chim & Bướm bay lượn trên sân trường
    this.wildlife = new WildlifeSystem({
      worldWidth: MAP_CONFIG.width,
      worldHeight: MAP_CONFIG.height,
      gardenCenter: { x: FLOWER_GARDEN.x, y: FLOWER_GARDEN.y }
    });

    // Network
    this.net = new AcademyNetworkManager(
      this.player,
      (remoteMap, onlineCount) => {
        this.remotePlayers.clear();
        for (const [id, data] of remoteMap.entries()) {
          this.remotePlayers.set(id, data);
        }
        this.updateOnlineBadge(onlineCount);
      },
      (chatMsg) => {
        this.addChatMessage(chatMsg.name, chatMsg.school, chatMsg.text);
        this.showSpeechBubble(chatMsg.id, chatMsg.text);
        this.sound.playChat();
      },
      (interaction) => {
        this.handleRemoteInteraction(interaction);
      }
    );

    this.setupViewport();
    this.setupInputs();
    this.setupUI();
    this.setupNPCBehavior();

    this.net.connect();

    this.lastTime = performance.now();
    requestAnimationFrame((t) => this.loop(t));
  }

  updateOnlineBadge(count) {
    const total = typeof count === 'number' ? count : (this.remotePlayers.size + 1);
    const badge = document.getElementById('onlineCountBadge');
    if (badge) {
      badge.textContent = `🟢 ${total} người chơi online`;
    }
  }

  loadLocalPlayer() {
    try {
      const raw = localStorage.getItem('phutho_academy_player');
      const data = raw ? JSON.parse(raw) : {};
      let tabId = sessionStorage.getItem('phutho_tab_player_id');
      if (!tabId) {
        tabId = (data.id || `pt_${Math.random().toString(36).slice(2, 8)}`) + '_' + Math.random().toString(36).slice(2, 6);
        sessionStorage.setItem('phutho_tab_player_id', tabId);
      }
      data.id = tabId;
      return data;
    } catch (_) {}
    return {};
  }

  savePlayerState() {
    try {
      localStorage.setItem('phutho_academy_player', JSON.stringify({
        id: this.player.id,
        name: this.player.name,
        school: this.player.school,
        character: this.player.character,
        skin: this.player.skin,
        hair: this.player.hair,
        hairColor: this.player.hairColor,
        outfit: this.player.outfit,
        bagColor: this.player.bagColor,
        accessory: this.player.accessory,
        pet: this.player.pet,
        coins: this.player.coins,
        xp: this.player.xp,
        level: this.player.level,
        points: this.player.points,
        clearedGames: this.player.clearedGames,
        specialUnlocked: this.player.specialUnlocked,
        ownedSkins: this.player.ownedSkins,
        ownedPets: this.player.ownedPets
      }));
    } catch (_) {}
  }

  setupViewport() {
    const resize = () => {
      this.canvas.width = window.innerWidth;
      this.canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', resize);
    resize();
  }

  setupInputs() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
      if (e.key === 'e' || e.key === 'E') {
        this.triggerPOIInteraction();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });

    this.canvas.addEventListener('mousedown', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const zoom = this.camera.zoom || 0.85;
      const clickWorldX = (e.clientX - rect.left) / zoom + this.camera.x;
      const clickWorldY = (e.clientY - rect.top) / zoom + this.camera.y;

      const targetEntity = this.findEntityAt(clickWorldX, clickWorldY);
      if (targetEntity) {
        this.openPlayerProfile(targetEntity);
        return;
      }

      this.player.targetX = clamp(clickWorldX, 60, MAP_CONFIG.width - 60);
      this.player.targetY = clamp(clickWorldY, 60, MAP_CONFIG.height - 60);
      this.addRipple(clickWorldX, clickWorldY);
      this.sound.playClick();
    });

    this.canvas.addEventListener('touchstart', (e) => {
      if (e.touches.length > 0) {
        const touch = e.touches[0];
        const rect = this.canvas.getBoundingClientRect();
        const zoom = this.camera.zoom || 0.85;
        const clickWorldX = (touch.clientX - rect.left) / zoom + this.camera.x;
        const clickWorldY = (touch.clientY - rect.top) / zoom + this.camera.y;

        const targetEntity = this.findEntityAt(clickWorldX, clickWorldY);
        if (targetEntity) {
          this.openPlayerProfile(targetEntity);
          return;
        }

        this.player.targetX = clamp(clickWorldX, 60, MAP_CONFIG.width - 60);
        this.player.targetY = clamp(clickWorldY, 60, MAP_CONFIG.height - 60);
        this.addRipple(clickWorldX, clickWorldY);
        this.sound.playClick();
      }
    }, { passive: true });
  }

  setupNPCBehavior() {
    // Nhân viên học viện (Thầy cô, Bác bảo vệ, Bác làm vườn) nói rất ít và hiếm để giữ không gian yên tĩnh
    const startNow = performance.now();
    for (const npc of this.campusNpcs || []) {
      npc.lastSpeakTime = startNow + 30000 + Math.random() * 45000; // Đợi ít nhất 30-75s sau khi vào game mới nói
      npc.speakInterval = 80000 + Math.random() * 70000; // 80 - 150 giây (1.3 - 2.5 phút) mới nói tiếp
    }
    this.npcSpeakTimer = setInterval(() => {
      if (!this.campusNpcs || this.campusNpcs.length === 0) return;
      const now = performance.now();
      // Tỉ lệ nói thấp (chỉ 40% cơ hội mỗi lần timer kích hoạt)
      if (Math.random() > 0.4) return;
      for (const npc of this.campusNpcs) {
        if (now > (npc.lastSpeakTime || 0) + (npc.speakInterval || 90000)) {
          const quotes = npc.quotes || [];
          if (quotes.length > 0) {
            const quote = quotes[Math.floor(Math.random() * quotes.length)];
            this.showSpeechBubble(npc.id, quote, 4200);
            this.addChatMessage(npc.name, '', quote, false, npc.role || '');
          }
          npc.lastSpeakTime = now;
          npc.speakInterval = 85000 + Math.random() * 80000; // 1.4 - 2.75 phút sau mới nói tiếp
          break; // Chỉ 1 người nói mỗi lượt
        }
      }
    }, 12000);
  }

  setupUI() {
    this.updateHUD();

    const muteBtn = document.getElementById('muteBtn');
    if (muteBtn) {
      muteBtn.addEventListener('click', () => {
        const isMuted = this.sound.toggleMute();
        muteBtn.textContent = isMuted ? '🔇 Đã tắt âm' : '🔊 Âm thanh';
      });
    }

    // Customization Modal
    const customizeBtn = document.getElementById('customizeBtn');
    const customModal = document.getElementById('customizeModal');
    const closeCustomBtn = document.getElementById('closeCustomModal');
    const saveCustomBtn = document.getElementById('saveCustomBtn');

    if (customizeBtn && customModal) {
      customizeBtn.addEventListener('click', () => {
        this.openCustomizationModal();
      });
    }
    if (closeCustomBtn && customModal) {
      closeCustomBtn.addEventListener('click', () => {
        this.closeCustomizationModal();
      });
    }
    if (saveCustomBtn && customModal) {
      saveCustomBtn.addEventListener('click', () => {
        this.applyCustomizationForm();
        this.closeCustomizationModal();
        this.savePlayerState();
        this.updateHUD();
        this.net.send({
          type: 'customization',
          name: this.player.name,
          school: this.player.school,
          character: this.player.character,
          skin: this.player.skin,
          hair: this.player.hair,
          hairColor: this.player.hairColor,
          outfit: this.player.outfit,
          bagColor: this.player.bagColor,
          accessory: this.player.accessory,
          pet: this.player.pet
        });
        this.sound.playSuccess();
      });
    }

    // Shop Modal
    const shopBtn = document.getElementById('shopBtn');
    const shopModal = document.getElementById('shopModal');
    const closeShopBtn = document.getElementById('closeShopModal');
    if (shopBtn && shopModal) {
      shopBtn.addEventListener('click', () => {
        this.renderShop();
        shopModal.classList.remove('hidden');
      });
    }
    if (closeShopBtn && shopModal) {
      closeShopBtn.addEventListener('click', () => shopModal.classList.add('hidden'));
    }

    // Pet Sanctuary Modal
    const petBtn = document.getElementById('petBtn');
    const petModal = document.getElementById('petModal');
    const closePetBtn = document.getElementById('closePetModal');
    if (petBtn && petModal) {
      petBtn.addEventListener('click', () => {
        this.renderPets();
        petModal.classList.remove('hidden');
      });
    }
    if (closePetBtn && petModal) {
      closePetBtn.addEventListener('click', () => petModal.classList.add('hidden'));
    }

    // Mission Board Modal
    const missionBtn = document.getElementById('missionBtn');
    const missionModal = document.getElementById('missionModal');
    const closeMissionBtn = document.getElementById('closeMissionModal');
    if (missionBtn && missionModal) {
      missionBtn.addEventListener('click', () => {
        this.renderMissions();
        missionModal.classList.remove('hidden');
      });
    }
    if (closeMissionBtn && missionModal) {
      closeMissionBtn.addEventListener('click', () => missionModal.classList.add('hidden'));
    }

    // Map Directory Modal (Minimap & Guide)
    const mapBtn = document.getElementById('mapBtn');
    const directoryModal = document.getElementById('directoryModal');
    const closeDirBtn = document.getElementById('closeDirBtn');
    if (mapBtn && directoryModal) {
      mapBtn.addEventListener('click', () => {
        this.openDirectoryModal();
      });
    }
    if (closeDirBtn && directoryModal) {
      closeDirBtn.addEventListener('click', () => {
        this.closeDirectoryModal();
      });
    }

    // Arcade Game Center Modal
    const arcadeBtn = document.getElementById('arcadeBtn');
    if (arcadeBtn) {
      arcadeBtn.addEventListener('click', () => this.openArcadeModal());
    }
    const closeArcadeModal = document.getElementById('closeArcadeModal');
    if (closeArcadeModal) {
      closeArcadeModal.addEventListener('click', () => this.closeArcadeModal());
    }
    const arcadeBackToListBtn = document.getElementById('arcadeBackToListBtn');
    if (arcadeBackToListBtn) {
      arcadeBackToListBtn.addEventListener('click', () => this.backToArcadeList());
    }

    // Soccer Stadium Penalty Minigame Modal
    const closeSoccerModal = document.getElementById('closeSoccerModal');
    if (closeSoccerModal) {
      closeSoccerModal.addEventListener('click', () => this.closeSoccerModal());
    }
    const soccerModeBtn = document.getElementById('soccerModeBtn');
    if (soccerModeBtn) {
      soccerModeBtn.addEventListener('click', () => {
        if (!this.soccerGame) return;
        const newMode = this.soccerGame.mode === 'penalty' ? 'free' : 'penalty';
        this.soccerGame.setMode(newMode);
        soccerModeBtn.textContent = newMode === 'penalty' ? '🎯 Chế độ: 5 Lượt' : '♾️ Chế độ: Tự do';
        this.sound.playClick();
      });
    }
    const soccerResetBtn = document.getElementById('soccerResetBtn');
    if (soccerResetBtn) {
      soccerResetBtn.addEventListener('click', () => {
        if (this.soccerGame) this.soccerGame.resetMatch();
        const resOverlay = document.getElementById('soccerResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        this.sound.playClick();
      });
    }
    const soccerPlayAgainBtn = document.getElementById('soccerPlayAgainBtn');
    if (soccerPlayAgainBtn) {
      soccerPlayAgainBtn.addEventListener('click', () => {
        const resOverlay = document.getElementById('soccerResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        if (this.soccerGame) this.soccerGame.resetMatch();
        this.sound.playClick();
      });
    }
    const soccerExitBtn = document.getElementById('soccerExitBtn');
    if (soccerExitBtn) {
      soccerExitBtn.addEventListener('click', () => this.closeSoccerModal());
    }

    // Basketball Stadium Minigame Modal
    const closeBasketballModal = document.getElementById('closeBasketballModal');
    if (closeBasketballModal) {
      closeBasketballModal.addEventListener('click', () => this.closeBasketballModal());
    }
    const basketballModeBtn = document.getElementById('basketballModeBtn');
    if (basketballModeBtn) {
      basketballModeBtn.addEventListener('click', () => {
        if (!this.basketballGame) return;
        const modes = ['challenge', 'free', 'timed'];
        const curIdx = modes.indexOf(this.basketballGame.mode);
        const nextMode = modes[(curIdx + 1) % modes.length];
        this.basketballGame.setMode(nextMode);
        const modeLabels = {
          challenge: '🎯 Chế độ: 10 Lượt',
          free: '♾️ Chế độ: Tự do',
          timed: '⏱️ Chế độ: 60 Giây'
        };
        basketballModeBtn.textContent = modeLabels[nextMode] || '🎯 Chế độ: 10 Lượt';
        this.sound.playClick();
      });
    }
    const basketballResetBtn = document.getElementById('basketballResetBtn');
    if (basketballResetBtn) {
      basketballResetBtn.addEventListener('click', () => {
        if (this.basketballGame) this.basketballGame.resetMatch();
        const resOverlay = document.getElementById('basketballResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        this.sound.playClick();
      });
    }
    const basketballPlayAgainBtn = document.getElementById('basketballPlayAgainBtn');
    if (basketballPlayAgainBtn) {
      basketballPlayAgainBtn.addEventListener('click', () => {
        const resOverlay = document.getElementById('basketballResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        if (this.basketballGame) this.basketballGame.resetMatch();
        this.sound.playClick();
      });
    }
    const basketballExitBtn = document.getElementById('basketballExitBtn');
    if (basketballExitBtn) {
      basketballExitBtn.addEventListener('click', () => this.closeBasketballModal());
    }

    // Fishing Pond Minigame Modal (Gold Miner Style)
    const closeFishingModal = document.getElementById('closeFishingModal');
    if (closeFishingModal) {
      closeFishingModal.addEventListener('click', () => this.closeFishingModal());
    }
    const fishingModeBtn = document.getElementById('fishingModeBtn');
    if (fishingModeBtn) {
      fishingModeBtn.addEventListener('click', () => {
        if (!this.fishingGame) return;
        const newMode = this.fishingGame.mode === 'free' ? 'timed' : 'free';
        this.fishingGame.setMode(newMode);
        fishingModeBtn.textContent = newMode === 'free' ? '⏱️ Chế độ: 60 Giây' : '♾️ Chế độ: Tự do';
        this.sound.playClick();
      });
    }
    const fishingResetBtn = document.getElementById('fishingResetBtn');
    if (fishingResetBtn) {
      fishingResetBtn.addEventListener('click', () => {
        if (this.fishingGame) this.fishingGame.resetGame();
        const resOverlay = document.getElementById('fishingResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        this.sound.playClick();
      });
    }
    const fishingCastBtn = document.getElementById('fishingCastBtn');
    if (fishingCastBtn) {
      fishingCastBtn.addEventListener('click', () => {
        if (this.fishingGame) this.fishingGame.dropHook();
      });
    }
    const fishingPlayAgainBtn = document.getElementById('fishingPlayAgainBtn');
    if (fishingPlayAgainBtn) {
      fishingPlayAgainBtn.addEventListener('click', () => {
        const resOverlay = document.getElementById('fishingResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        if (this.fishingGame) this.fishingGame.resetGame();
        this.sound.playClick();
      });
    }
    const fishingExitBtn = document.getElementById('fishingExitBtn');
    if (fishingExitBtn) {
      fishingExitBtn.addEventListener('click', () => this.closeFishingModal());
    }

    // Flower Garden Minigame Modal (Hái Hoa Muôn Sắc)
    const closeFlowerGardenModal = document.getElementById('closeFlowerGardenModal');
    if (closeFlowerGardenModal) {
      closeFlowerGardenModal.addEventListener('click', () => this.closeFlowerGardenModal());
    }
    const flowerTimedModeBtn = document.getElementById('flowerTimedModeBtn');
    const flowerBouquetModeBtn = document.getElementById('flowerBouquetModeBtn');
    const flowerFreeModeBtn = document.getElementById('flowerFreeModeBtn');

    const updateFlowerModeBtns = (activeBtn) => {
      [flowerTimedModeBtn, flowerBouquetModeBtn, flowerFreeModeBtn].forEach(b => b?.classList.remove('active'));
      activeBtn?.classList.add('active');
    };

    if (flowerTimedModeBtn) {
      flowerTimedModeBtn.addEventListener('click', () => {
        if (!this.flowerGardenGame) return;
        this.flowerGardenGame.setMode('timed');
        updateFlowerModeBtns(flowerTimedModeBtn);
        this.sound.playClick();
      });
    }
    if (flowerBouquetModeBtn) {
      flowerBouquetModeBtn.addEventListener('click', () => {
        if (!this.flowerGardenGame) return;
        this.flowerGardenGame.setMode('bouquet');
        updateFlowerModeBtns(flowerBouquetModeBtn);
        this.sound.playClick();
      });
    }
    if (flowerFreeModeBtn) {
      flowerFreeModeBtn.addEventListener('click', () => {
        if (!this.flowerGardenGame) return;
        this.flowerGardenGame.setMode('free');
        updateFlowerModeBtns(flowerFreeModeBtn);
        this.sound.playClick();
      });
    }
    const flowerResetBtn = document.getElementById('flowerResetBtn');
    if (flowerResetBtn) {
      flowerResetBtn.addEventListener('click', () => {
        if (this.flowerGardenGame) this.flowerGardenGame.reset();
        const resOverlay = document.getElementById('flowerResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        this.sound.playClick();
      });
    }
    const flowerPlayAgainBtn = document.getElementById('flowerPlayAgainBtn');
    if (flowerPlayAgainBtn) {
      flowerPlayAgainBtn.addEventListener('click', () => {
        const resOverlay = document.getElementById('flowerResultOverlay');
        if (resOverlay) resOverlay.classList.add('hidden');
        if (this.flowerGardenGame) this.flowerGardenGame.start();
        this.sound.playClick();
      });
    }
    const flowerExitBtn = document.getElementById('flowerExitBtn');
    if (flowerExitBtn) {
      flowerExitBtn.addEventListener('click', () => this.closeFlowerGardenModal());
    }

    // Chat Minimize & Expand Toggle
    const chatToggleBtn = document.getElementById('chatToggleBtn');
    const chatContainer = document.getElementById('chatContainer');
    const chatMinimizeBtn = document.getElementById('chatMinimizeBtn');
    const chatUnreadBadge = document.getElementById('chatUnreadBadge');

    if (chatToggleBtn && chatContainer) {
      chatToggleBtn.addEventListener('click', () => {
        chatContainer.classList.remove('collapsed');
        chatToggleBtn.classList.add('hidden');
        if (chatUnreadBadge) {
          chatUnreadBadge.textContent = '0';
          chatUnreadBadge.classList.add('hidden');
        }
        const input = document.getElementById('chatInput');
        if (input) input.focus();
        const box = document.getElementById('chatMessages');
        if (box) box.scrollTop = box.scrollHeight;
        this.sound.playClick();
      });
    }

    if (chatMinimizeBtn && chatContainer) {
      chatMinimizeBtn.addEventListener('click', () => {
        chatContainer.classList.add('collapsed');
        if (chatToggleBtn) chatToggleBtn.classList.remove('hidden');
        this.sound.playClick();
      });
    }

    // Leaderboard Modal
    const leaderboardBtn = document.getElementById('leaderboardBtn');
    const leaderboardModal = document.getElementById('leaderboardModal');
    const closeLbBtn = document.getElementById('closeLbBtn');
    if (leaderboardBtn && leaderboardModal) {
      leaderboardBtn.addEventListener('click', () => {
        this.renderLeaderboard();
        leaderboardModal.classList.remove('hidden');
      });
    }
    if (closeLbBtn && leaderboardModal) {
      closeLbBtn.addEventListener('click', () => leaderboardModal.classList.add('hidden'));
    }

    // Chat form
    const chatForm = document.getElementById('chatForm');
    const chatInput = document.getElementById('chatInput');
    if (chatForm && chatInput) {
      chatForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const text = chatInput.value.trim();
        if (text) {
          this.net.broadcastChat(text);
          this.addChatMessage(this.player.name, this.player.school, text, true);
          this.showSpeechBubble(this.player.id, text);
          this.sound.playChat();
          chatInput.value = '';
        }
      });
    }

    document.querySelectorAll('.emoji-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const emoji = btn.getAttribute('data-emoji') || btn.textContent;
        this.net.broadcastChat(emoji);
        this.addChatMessage(this.player.name, this.player.school, emoji, true);
        this.showSpeechBubble(this.player.id, emoji);
        this.sound.playChat();
      });
    });

    const actionBtn = document.getElementById('actionBtn');
    if (actionBtn) {
      actionBtn.addEventListener('click', () => this.triggerPOIInteraction());
    }
  }

  updateHUD() {
    const nameEl = document.getElementById('hudPlayerName');
    const schoolEl = document.getElementById('hudPlayerSchool');
    const pointsEl = document.getElementById('hudPoints');
    const coinsEl = document.getElementById('hudCoins');
    const levelEl = document.getElementById('hudLevel');
    const badgeEl = document.getElementById('hudBadge');
    const petBadge = document.getElementById('hudPetBadge');

    const { level, currentLevelXP, maxLevelXP } = calculateLevel(this.player.xp || 0);
    this.player.level = level;

    if (nameEl) nameEl.textContent = this.player.name;
    if (schoolEl) schoolEl.textContent = this.player.school;
    if (pointsEl) pointsEl.textContent = `${this.player.points || 0} ⭐`;
    if (coinsEl) coinsEl.textContent = `${this.player.coins || 0} 🪙`;
    if (levelEl) levelEl.textContent = `Cấp ${level} (${currentLevelXP}/${maxLevelXP} XP)`;

    if (badgeEl) {
      const unlocked = isSpecialZoneUnlocked(this.player);
      badgeEl.textContent = unlocked ? '👑 Thủ Lĩnh Học Viện' : '🌱 Học Sinh Năng Động';
      badgeEl.className = unlocked ? 'badge elite' : 'badge active';
    }

    if (petBadge) {
      const petDef = PET_CONFIGS.find(p => p.id === this.player.pet);
      petBadge.textContent = petDef ? `${petDef.icon} ${petDef.name}` : 'Không có pet';
    }
  }

  openCustomizationModal() {
    const customModal = document.getElementById('customizeModal');
    if (!customModal) return;
    this.customPreviewDir = 'down';
    this.customPreviewPose = 'idle';
    this.selectedOutfitId = this.player.outfit || 'default-student';
    this.populateCustomizationForm();
    customModal.classList.remove('hidden');
    this.startCustomPreviewLoop();
  }

  closeCustomizationModal() {
    const customModal = document.getElementById('customizeModal');
    if (customModal) customModal.classList.add('hidden');
    this.stopCustomPreviewLoop();
  }

  startCustomPreviewLoop() {
    this.stopCustomPreviewLoop();
    const loop = () => {
      this.updateCustomPreview();
      this.customPreviewAnimId = requestAnimationFrame(loop);
    };
    this.customPreviewAnimId = requestAnimationFrame(loop);
  }

  stopCustomPreviewLoop() {
    if (this.customPreviewAnimId) {
      cancelAnimationFrame(this.customPreviewAnimId);
      this.customPreviewAnimId = null;
    }
  }

  updateCustomPreview(previewOutfitId = null) {
    const canvas = document.getElementById('customPreviewCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cw = canvas.width;
    const ch = canvas.height;

    // Subtle stage pedestal
    const grad = ctx.createRadialGradient(cw / 2, ch - 35, 10, cw / 2, ch - 35, 80);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    grad.addColorStop(0.7, 'rgba(186, 230, 253, 0.15)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cw / 2, ch - 35, 75, 20, 0, 0, Math.PI * 2);
    ctx.fill();

    const charVal = document.querySelector('input[name="custom_character"]:checked')?.value || this.player.character || 'boy';
    const skinVal = document.querySelector('input[name="custom_skin"]:checked')?.value || this.player.skin || 'fair';
    const hairVal = document.querySelector('input[name="custom_hair"]:checked')?.value || this.player.hair || 'short';
    const hairColorVal = document.querySelector('input[name="custom_hairColor"]:checked')?.value || this.player.hairColor || '#1f1f1f';
    const bagColorVal = document.querySelector('input[name="custom_bagColor"]:checked')?.value || this.player.bagColor || 'blue';
    const accessoryVal = document.querySelector('input[name="custom_accessory"]:checked')?.value || this.player.accessory || 'none';

    const currentOutfitId = previewOutfitId || this.selectedOutfitId || this.player.outfit || 'default-student';
    const outfitDef = getOutfitDefinition(currentOutfitId);

    const hairStyle = HAIR_STYLE_MAP[hairVal] ?? (charVal === 'girl' ? 4 : 0);

    let hairColorIdx = HAIR_COLORS_LIST.indexOf(hairColorVal);
    if (hairColorIdx < 0) hairColorIdx = typeof hairColorVal === 'number' ? hairColorVal : 0;

    const style = outfitDef ? {
      shirt: outfitDef.shirt,
      bottom: outfitDef.bottom,
      accessory: outfitDef.accessory,
      scarf: outfitDef.scarf
    } : (SKIN_STYLES[currentOutfitId] || SKIN_STYLES['default-student']);

    const badge = document.getElementById('previewOutfitBadge');
    if (badge && outfitDef) {
      badge.textContent = `${outfitDef.icon || '✨'} ${outfitDef.label}`;
    }

    const statusPill = document.getElementById('previewActiveBadge');
    if (statusPill) {
      const isEquipped = currentOutfitId === this.player.outfit;
      statusPill.textContent = isEquipped ? 'Đang mặc' : 'Mặc thử';
      statusPill.style.background = isEquipped ? '#0284c7' : '#d97706';
    }

    ctx.save();
    ctx.translate(cw / 2, ch - 40);
    ctx.scale(1.35, 1.35);

    const dir = this.customPreviewDir || 'down';
    if (dir === 'left') {
      ctx.scale(-1, 1);
    }

    const pose = this.customPreviewPose || 'idle';
    const g = new CanvasGraphics(ctx);
    drawCharacter(g, {
      avatar: {
        character: charVal,
        hairStyle,
        hairColor: hairColorIdx,
        bagColor: bagColorVal,
        shoeColor: 'white',
        skin: skinVal,
        accessory: accessoryVal
      },
      style,
      dir: (dir === 'left' || dir === 'right') ? 'side' : dir,
      pose,
      phase: performance.now() * 0.005,
      t: performance.now() / 1000
    });

    ctx.restore();
  }

  populateCustomizationForm() {
    const nameInput = document.getElementById('customName');
    const schoolSelect = document.getElementById('customSchool');
    if (nameInput) nameInput.value = this.player.name;
    if (schoolSelect) schoolSelect.value = this.player.school;

    ['character', 'skin', 'hair', 'hairColor', 'bagColor', 'accessory'].forEach(prop => {
      const current = this.player[prop];
      const radio = document.querySelector(`input[name="custom_${prop}"][value="${current}"]`);
      if (radio) radio.checked = true;
    });

    this.selectedOutfitId = this.player.outfit || 'default-student';

    // Render outfit choices in #customOutfitGrid
    const outfitGrid = document.getElementById('customOutfitGrid');
    if (outfitGrid) {
      outfitGrid.innerHTML = CUSTOMIZATION_OPTIONS.outfits.map(o => {
        const isSelected = this.selectedOutfitId === o.id;
        const isEquipped = this.player.outfit === o.id;
        return `
          <div class="outfit-picker-card ${isSelected ? 'active' : ''}" data-outfit-id="${o.id}">
            <div class="outfit-card-title">
              <span>${o.icon || '👗'}</span>
              <span>${o.label}</span>
            </div>
            <div class="outfit-card-desc">${o.desc || ''}</div>
            <div class="outfit-card-status">
              <span style="color:${isEquipped ? '#0284c7' : '#64748b'}; font-weight:800;">
                ${isEquipped ? '✓ Đang mặc' : (isSelected ? '★ Đang chọn' : 'Thử ngay')}
              </span>
              ${o.price > 0 ? `<span style="color:#d97706; font-weight:800;">${o.price} 🪙</span>` : '<span style="color:#16a34a; font-weight:800;">Miễn phí</span>'}
            </div>
          </div>
        `;
      }).join('');

      outfitGrid.querySelectorAll('.outfit-picker-card').forEach(card => {
        const outfitId = card.getAttribute('data-outfit-id');
        card.addEventListener('click', () => {
          this.selectedOutfitId = outfitId;
          outfitGrid.querySelectorAll('.outfit-picker-card').forEach(c => c.classList.remove('active'));
          card.classList.add('active');
          this.updateCustomPreview();
          this.sound.playClick();
        });
        card.addEventListener('mouseenter', () => {
          this.updateCustomPreview(outfitId);
        });
        card.addEventListener('mouseleave', () => {
          this.updateCustomPreview();
        });
      });
    }

    // Attach listeners on all inputs to immediately redraw preview
    const inputs = document.querySelectorAll('#customizeModal input[type="radio"], #customizeModal select');
    inputs.forEach(inp => {
      inp.onchange = () => this.updateCustomPreview();
    });

    // Angle controls
    const setAngle = (dir) => {
      this.customPreviewDir = dir;
      ['previewAngleLeft', 'previewAngleFront', 'previewAngleRight'].forEach(id => {
        const btn = document.getElementById(id);
        if (btn) btn.classList.remove('active');
      });
      const activeBtn = document.getElementById(dir === 'left' ? 'previewAngleLeft' : (dir === 'right' ? 'previewAngleRight' : 'previewAngleFront'));
      if (activeBtn) activeBtn.classList.add('active');
      this.updateCustomPreview();
    };

    const btnLeft = document.getElementById('previewAngleLeft');
    const btnFront = document.getElementById('previewAngleFront');
    const btnRight = document.getElementById('previewAngleRight');
    const btnCheer = document.getElementById('previewPoseCheer');

    if (btnLeft) btnLeft.onclick = () => setAngle('left');
    if (btnFront) btnFront.onclick = () => setAngle('down');
    if (btnRight) btnRight.onclick = () => setAngle('right');
    if (btnCheer) btnCheer.onclick = () => {
      this.customPreviewPose = this.customPreviewPose === 'cheer' ? 'idle' : 'cheer';
      btnCheer.classList.toggle('active', this.customPreviewPose === 'cheer');
      this.updateCustomPreview();
    };

    this.updateCustomPreview();
  }

  applyCustomizationForm() {
    const nameInput = document.getElementById('customName');
    const schoolSelect = document.getElementById('customSchool');
    if (nameInput && nameInput.value.trim()) this.player.name = nameInput.value.trim().slice(0, 24);
    if (schoolSelect) this.player.school = schoolSelect.value;

    ['character', 'skin', 'hair', 'hairColor', 'bagColor', 'accessory'].forEach(prop => {
      const checked = document.querySelector(`input[name="custom_${prop}"]:checked`);
      if (checked) this.player[prop] = checked.value;
    });

    const isGirl = this.player.character === 'girl';
    this.player.hairStyle = HAIR_STYLE_MAP[this.player.hair] ?? (isGirl ? 4 : 0);
    const colorIdx = HAIR_COLORS_LIST.indexOf(this.player.hairColor);
    if (colorIdx >= 0) {
      this.player.hairColor = colorIdx;
    }

    if (this.selectedOutfitId) {
      this.player.outfit = this.selectedOutfitId;
      this.player.skinId = this.selectedOutfitId;
    }

    this.stopCustomPreviewLoop();

    if (this.net) {
      this.net.broadcastCustomization(this.player);
    }
  }

  // ==========================================================================
  // DIRECTORY MODAL: MINIMAP & CAMPUS GUIDE
  // ==========================================================================
  openDirectoryModal() {
    const dirModal = document.getElementById('directoryModal');
    if (!dirModal) return;
    dirModal.classList.remove('hidden');
    this.renderDirectoryGuide();
    this.startMinimapLoop();
    this.setupMinimapInteractions();
  }

  closeDirectoryModal() {
    const dirModal = document.getElementById('directoryModal');
    if (dirModal) dirModal.classList.add('hidden');
    this.stopMinimapLoop();
  }

  startMinimapLoop() {
    this.stopMinimapLoop();
    const loop = () => {
      this.renderMinimap();
      this.minimapAnimId = requestAnimationFrame(loop);
    };
    this.minimapAnimId = requestAnimationFrame(loop);
  }

  stopMinimapLoop() {
    if (this.minimapAnimId) {
      cancelAnimationFrame(this.minimapAnimId);
      this.minimapAnimId = null;
    }
  }

  renderMinimap() {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const mw = canvas.width;
    const mh = canvas.height;
    ctx.clearRect(0, 0, mw, mh);

    // 1. Draw entire campus background from TEXTURES['map-bg']
    if (TEXTURES['map-bg']) {
      ctx.drawImage(TEXTURES['map-bg'], 0, 0, mw, mh);
    } else {
      ctx.fillStyle = '#8fd36e';
      ctx.fillRect(0, 0, mw, mh);
    }

    // 2. Draw buildings on the minimap
    for (const b of BUILDINGS) {
      const bx = (b.cx / 4800) * mw;
      const by = (b.baseY / 3450) * mh;
      const bw = (b.w / 4800) * mw;
      const bh = (b.h / 3450) * mh;

      if (TEXTURES[b.texture]) {
        ctx.drawImage(TEXTURES[b.texture], bx - bw / 2, by - bh, bw, bh);
      } else {
        ctx.fillStyle = '#f1f5f9';
        ctx.strokeStyle = '#1e293b';
        ctx.lineWidth = 1;
        ctx.fillRect(bx - bw / 2, by - bh, bw, bh);
        ctx.strokeRect(bx - bw / 2, by - bh, bw, bh);
      }
    }

    // 3. Draw POIs as vibrant pins with icons
    const now = performance.now();
    for (const poi of POI_LOCATIONS) {
      const px = (poi.x / 4800) * mw;
      const py = (poi.y / 3450) * mh;

      const isSelected = this.selectedMapPOI === poi.id;

      // Draw highlighted ring if selected
      if (isSelected) {
        ctx.save();
        ctx.strokeStyle = '#f59e0b';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(px, py, 18 + Math.sin(now / 200) * 3, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      // Pin badge
      ctx.save();
      let pinColor = '#2563eb';
      if (poi.category === 'special_zone') pinColor = '#dc2626';
      else if (poi.panelType === 'arcade') pinColor = '#8b5cf6';
      else if (poi.panelType === 'soccer') pinColor = '#10b981';
      else if (poi.panelType === 'fishing' || poi.id === 'pond') pinColor = '#0284c7';
      else if (poi.category === 'sports') pinColor = '#10b981';
      else if (poi.category === 'panel') pinColor = '#16a34a';
      else if (poi.category === 'landmark' || poi.category === 'social') pinColor = '#f59e0b';

      ctx.fillStyle = pinColor;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(px, py, 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      ctx.font = '12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(poi.icon || '📍', px, py);

      // Label below pin
      ctx.font = 'bold 9px "Nunito", sans-serif';
      const labelText = poi.name.length > 16 ? poi.name.slice(0, 14) + '...' : poi.name;
      const lw = ctx.measureText(labelText).width + 8;
      ctx.fillStyle = 'rgba(15, 23, 42, 0.85)';
      ctx.beginPath();
      ctx.roundRect(px - lw / 2, py + 12, lw, 14, 4);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.fillText(labelText, px, py + 19);
      ctx.restore();
    }

    // 4. Draw Player Position Beacon & Radar Wave
    const plX = (this.player.x / 4800) * mw;
    const plY = (this.player.y / 3450) * mh;

    ctx.save();
    // Pulsing radar ripple
    const radar = 8 + (Math.sin(now / 220) + 1) * 7;
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.6)';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(plX, plY, radar, 0, Math.PI * 2);
    ctx.stroke();

    // Solid player beacon
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(plX, plY, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Player tag banner
    const playerTag = `📍 ${this.player.name || 'Bạn'}`;
    ctx.font = 'bold 10px "Nunito", sans-serif';
    const ptw = ctx.measureText(playerTag).width + 10;
    ctx.fillStyle = '#0284c7';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(plX - ptw / 2, plY - 24, ptw, 16, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#fef08a';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(playerTag, plX, plY - 16);
    ctx.restore();

    // 5. Update coordinates & nearest POI in toolbar
    const coordsEl = document.getElementById('minimapCoordsText');
    if (coordsEl) {
      coordsEl.textContent = `📍 X: ${Math.round(this.player.x)} | Y: ${Math.round(this.player.y)}`;
    }

    const { poi: nearestPOI, distance } = findNearestPOI(this.player.x, this.player.y);
    const nearestEl = document.getElementById('minimapNearestText');
    if (nearestEl && nearestPOI) {
      nearestEl.textContent = `${nearestPOI.icon} Gần: ${nearestPOI.name} (~${distance}m)`;
    }
  }

  setupMinimapInteractions() {
    const canvas = document.getElementById('minimapCanvas');
    if (!canvas || canvas.dataset.hasEvents) return;
    canvas.dataset.hasEvents = 'true';

    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = 4800 / rect.width;
      const scaleY = 3450 / rect.height;
      const clickX = (e.clientX - rect.left) * scaleX;
      const clickY = (e.clientY - rect.top) * scaleY;

      // Check if clicked near a POI
      let clickedPOI = null;
      let minDist = 220;
      for (const poi of POI_LOCATIONS) {
        const d = Math.hypot(clickX - poi.x, clickY - poi.y);
        if (d < minDist) {
          minDist = d;
          clickedPOI = poi;
        }
      }

      if (clickedPOI) {
        this.selectedMapPOI = clickedPOI.id;
        this.sound.playClick();
        this.highlightStationCard(clickedPOI.id);
      } else {
        // Player clicks directly to walk to that location on campus!
        this.player.targetX = clamp(clickX, BOUNDS.x, BOUNDS.x + BOUNDS.w);
        this.player.targetY = clamp(clickY, BOUNDS.y, BOUNDS.y + BOUNDS.h);
        this.sound.playClick();
        this.closeDirectoryModal();
      }
    });

    const centerBtn = document.getElementById('minimapCenterPlayerBtn');
    if (centerBtn) {
      centerBtn.onclick = () => {
        this.selectedMapPOI = null;
        this.camera.x = this.player.x - this.canvas.width / (2 * this.camera.zoom);
        this.camera.y = this.player.y - this.canvas.height / (2 * this.camera.zoom);
        this.sound.playClick();
      };
    }
  }

  highlightStationCard(poiId) {
    const list = document.getElementById('directoryStationsList');
    if (!list) return;
    list.querySelectorAll('.station-card').forEach(c => {
      const isTarget = c.getAttribute('data-id') === poiId;
      c.classList.toggle('highlighted', isTarget);
      if (isTarget) {
        c.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      }
    });
  }

  renderDirectoryGuide() {
    const list = document.getElementById('directoryStationsList');
    if (!list) return;

    list.innerHTML = POI_LOCATIONS.map(poi => {
      const isSelected = this.selectedMapPOI === poi.id;
      const unlocked = poi.category === 'special_zone' ? isSpecialZoneUnlocked(this.player) : true;
      let categoryLabel = 'Trạm Học Tập';
      if (poi.category === 'special_zone') categoryLabel = 'Đại Hội Tri Thức (Đỉnh cao)';
      else if (poi.panelType === 'arcade') categoryLabel = 'Khu Giải Trí Miễn Phí';
      else if (poi.panelType === 'soccer') categoryLabel = 'Sân Đá Banh Thể Thao (Chơi Vui)';
      else if (poi.panelType === 'fishing' || poi.id === 'pond') categoryLabel = 'Hồ Cá Giải Trí (Chơi Vui)';
      else if (poi.category === 'sports') categoryLabel = 'Sân Vận Động Thể Thao';
      else if (poi.category === 'panel') categoryLabel = 'Tiện Ích Học Đường';
      else if (poi.category === 'landmark' || poi.category === 'social') categoryLabel = 'Cảnh Quan Phú Thọ';

      return `
        <div class="station-card ${isSelected ? 'highlighted' : ''}" data-id="${poi.id}">
          <div class="station-top">
            <div class="station-icon">${poi.icon}</div>
            <div class="station-info">
              <div class="station-name">${poi.name}</div>
              <div class="station-cat">${categoryLabel}</div>
            </div>
          </div>
          <div class="station-desc">${poi.desc || ''}</div>
          <div class="station-bottom">
            <div class="station-reward">
              ${(poi.panelType === 'soccer') ? '⚽ Chơi vui rèn luyện • Không tính điểm level' : (poi.panelType === 'fishing' || poi.id === 'pond') ? '🎣 Chơi vui câu cá • Không tính điểm level' : (poi.rewardCoins ? `🪙 +${poi.rewardCoins} Xu | ⭐ +${poi.rewardXP || 0} XP` : (unlocked ? '✨ Tự do khám phá' : '🔒 Cần Cấp 3 hoặc 60⭐'))}
            </div>
            <button type="button" class="station-goto-btn" data-id="${poi.id}">🚶 Đi đến đây</button>
          </div>
        </div>
      `;
    }).join('');

    list.querySelectorAll('.station-card').forEach(card => {
      const id = card.getAttribute('data-id');
      card.addEventListener('mouseenter', () => {
        this.selectedMapPOI = id;
      });
    });

    list.querySelectorAll('.station-goto-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        const poi = POI_LOCATIONS.find(p => p.id === id);
        if (poi) {
          this.player.targetX = poi.x;
          this.player.targetY = poi.y;
          this.sound.playSuccess();
          this.closeDirectoryModal();
        }
      });
    });
  }

  // ==========================================================================
  // SHOP & OUTFIT TRY-ON PREVIEW
  // ==========================================================================
  renderShop() {
    const container = document.getElementById('shopItemsContainer');
    if (!container) return;

    const coinsEl = document.getElementById('shopModalCoins');
    if (coinsEl) coinsEl.textContent = `${this.player.coins || 0} 🪙 Xu`;

    container.innerHTML = `
      <div style="margin-bottom: 12px; font-weight: 800; font-size: 15px; color: #d97706;">
        Ví của bạn: <strong>${this.player.coins || 0} 🪙 Xu</strong>
      </div>
      <div class="choice-grid" style="grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));">
        ${CUSTOMIZATION_OPTIONS.outfits.map(o => {
          const owned = this.player.ownedSkins?.includes(o.id) || o.price === 0;
          const equipped = this.player.outfit === o.id;
          return `
            <div class="shop-card ${equipped ? 'equipped' : ''}" data-outfit-id="${o.id}" style="padding: 12px; border: 2px solid ${equipped ? '#0284c7' : '#e2e8f0'}; border-radius: 14px; background: #fff; cursor: pointer;">
              <div style="font-weight: 800; font-size: 14px; display:flex; align-items:center; gap:6px;">
                <span>${o.icon || '👗'}</span>
                <span>${o.label}</span>
              </div>
              <div style="font-size: 12px; color: #64748b; margin: 4px 0;">${o.desc || o.unlockRequirement || (o.price === 0 ? 'Miễn phí' : `${o.price} 🪙 Xu`)}</div>
              ${equipped ? '<span style="color:#0284c7; font-weight:800; font-size:12px;">Đang mặc</span>' :
                owned ? `<button class="btn secondary-btn equip-outfit-btn" data-id="${o.id}" style="padding:6px 12px; font-size:12px;">Mặc vào</button>` :
                `<button class="btn primary-btn buy-outfit-btn" data-id="${o.id}" data-price="${o.price}" style="padding:6px 12px; font-size:12px;">Mua ngay</button>`}
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Render live preview in shop modal
    this.updateShopPreview();

    container.querySelectorAll('.shop-card').forEach(card => {
      const outfitId = card.getAttribute('data-outfit-id');
      card.addEventListener('mouseenter', () => this.updateShopPreview(outfitId));
      card.addEventListener('mouseleave', () => this.updateShopPreview());
    });

    container.querySelectorAll('.equip-outfit-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const id = btn.getAttribute('data-id');
        this.player.outfit = id;
        this.player.skinId = id;
        this.savePlayerState();
        this.updateHUD();
        this.renderShop();
        this.sound.playClick();
      };
    });

    container.querySelectorAll('.buy-outfit-btn').forEach(btn => {
      btn.onclick = (e) => {
        e.stopPropagation();
        const price = Number(btn.getAttribute('data-price'));
        const id = btn.getAttribute('data-id');
        if ((this.player.coins || 0) >= price) {
          this.player.coins -= price;
          this.player.ownedSkins = this.player.ownedSkins || ['default-student'];
          this.player.ownedSkins.push(id);
          this.player.outfit = id;
          this.player.skinId = id;
          this.savePlayerState();
          this.updateHUD();
          this.renderShop();
          this.sound.playSuccess();
        } else {
          alert('Bạn chưa đủ Xu! Hãy làm thêm bài đố ở các trạm để tích lũy Xu nhé!');
        }
      };
    });
  }

  updateShopPreview(previewOutfitId = null) {
    const canvas = document.getElementById('shopPreviewCanvas');
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    const cw = canvas.width;
    const ch = canvas.height;

    // Pedestal
    const grad = ctx.createRadialGradient(cw / 2, ch - 30, 8, cw / 2, ch - 30, 70);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.35)');
    grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(cw / 2, ch - 30, 65, 18, 0, 0, Math.PI * 2);
    ctx.fill();

    const outfitId = previewOutfitId || this.player.outfit || 'default-student';
    const outfitDef = getOutfitDefinition(outfitId);

    const nameEl = document.getElementById('shopPreviewOutfitName');
    if (nameEl && outfitDef) {
      nameEl.textContent = `${outfitDef.icon || '👗'} ${outfitDef.label}`;
    }

    const badgeEl = document.getElementById('shopPreviewBadge');
    if (badgeEl) {
      badgeEl.textContent = outfitId === this.player.outfit ? 'Đang mặc' : 'Mặc thử';
      badgeEl.style.background = outfitId === this.player.outfit ? '#0284c7' : '#d97706';
    }

    const isGirl = this.player.character === 'girl';
    const hairStyle = typeof this.player.hairStyle === 'number'
      ? this.player.hairStyle
      : (HAIR_STYLE_MAP[this.player.hair] ?? (isGirl ? 4 : 0));
    const hairColor = typeof this.player.hairColor === 'number'
      ? this.player.hairColor
      : (typeof this.player.hairColor === 'string' ? Math.max(0, HAIR_COLORS_LIST.indexOf(this.player.hairColor)) : 0);
    const bagColor = this.player.bagColor || 'red';
    const shoeColor = this.player.shoeColor || 'white';
    const style = outfitDef ? {
      shirt: outfitDef.shirt,
      bottom: outfitDef.bottom,
      accessory: outfitDef.accessory,
      scarf: outfitDef.scarf
    } : (SKIN_STYLES[outfitId] || SKIN_STYLES['default-student']);

    ctx.save();
    ctx.translate(cw / 2, ch - 35);
    ctx.scale(1.25, 1.25);

    const g = new CanvasGraphics(ctx);
    drawCharacter(g, {
      avatar: {
        character: isGirl ? 'girl' : 'boy',
        hairStyle,
        hairColor,
        bagColor,
        shoeColor,
        skin: this.player.skin,
        accessory: this.player.accessory
      },
      style,
      dir: 'down',
      pose: 'idle',
      phase: 0,
      t: performance.now() / 1000
    });

    ctx.restore();
  }

  renderPets() {
    const container = document.getElementById('petListContainer');
    if (!container) return;

    container.innerHTML = `
      <div style="margin-bottom: 12px; font-weight: 800; font-size: 15px; color: #d97706;">
        Ví của bạn: <strong>${this.player.coins || 0} 🪙 Xu</strong>
      </div>
      <div class="choice-grid" style="grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));">
        ${PET_CONFIGS.map(p => {
          const owned = this.player.ownedPets?.includes(p.id) || p.price === 0;
          const equipped = this.player.pet === p.id;
          return `
            <div class="shop-card ${equipped ? 'equipped' : ''}" style="padding: 12px; border: 2px solid ${equipped ? '#16a34a' : '#e2e8f0'}; border-radius: 14px; background: #fff; text-align: center;">
              <div style="font-size: 36px;">${p.icon}</div>
              <div style="font-weight: 800; font-size: 15px; margin-top: 4px;">${p.name}</div>
              <div style="font-size: 12px; color: #64748b; margin: 4px 0;">${p.desc}</div>
              <div style="font-weight: 700; font-size: 13px; color: #b45309; margin-bottom: 8px;">${p.price === 0 ? 'Miễn phí' : `${p.price} 🪙`}</div>
              ${equipped ? '<span style="color:#16a34a; font-weight:800; font-size:12px;">Đang dẫn theo</span>' :
                owned ? `<button class="btn secondary-btn equip-pet-btn" data-id="${p.id}" style="padding:6px 12px; font-size:12px;">Chọn bạn này</button>` :
                `<button class="btn primary-btn buy-pet-btn" data-id="${p.id}" data-price="${p.price}" style="padding:6px 12px; font-size:12px;">Nhận nuôi</button>`}
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('.equip-pet-btn').forEach(btn => {
      btn.onclick = () => {
        this.player.pet = btn.getAttribute('data-id');
        this.savePlayerState();
        this.updateHUD();
        this.renderPets();
        this.sound.playClick();
      };
    });

    container.querySelectorAll('.buy-pet-btn').forEach(btn => {
      btn.onclick = () => {
        const price = Number(btn.getAttribute('data-price'));
        const id = btn.getAttribute('data-id');
        if ((this.player.coins || 0) >= price) {
          this.player.coins -= price;
          this.player.ownedPets = this.player.ownedPets || ['duck'];
          this.player.ownedPets.push(id);
          this.player.pet = id;
          this.savePlayerState();
          this.updateHUD();
          this.renderPets();
          this.sound.playSuccess();
        } else {
          alert('Bạn chưa đủ Xu để nhận nuôi thú cưng này! Hãy vượt qua các trạm đố để nhận thêm Xu nhé!');
        }
      };
    });
  }

  renderMissions() {
    const list = document.getElementById('missionList');
    if (!list) return;

    list.innerHTML = DAILY_MISSIONS.map(m => `
      <div style="padding: 12px; background: #fffbeb; border: 1.5px solid #fde68a; border-radius: 12px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-weight: 800; font-size: 14px; color: #1e293b;">${m.text}</div>
          <div style="font-size: 12px; color: #b45309; margin-top: 2px;">Phần thưởng: +${m.rewardCoins} 🪙 Xu · +${m.rewardXP} XP</div>
        </div>
        <div style="font-weight: 800; font-size: 13px; color: #0284c7;">
          ${this.player.clearedGames[m.category] ? '✔ Đã xong' : 'Chưa xong'}
        </div>
      </div>
    `).join('');
  }

  addChatMessage(name, school, text, isSelf = false, role = '') {
    const box = document.getElementById('chatMessages');
    if (!box) return;

    const row = document.createElement('div');
    row.className = `chat-msg ${isSelf ? 'self' : ''}`;
    row.innerHTML = `<strong>${this.escapeHtml(name)}:</strong> ${this.escapeHtml(text)}`;
    box.appendChild(row);
    box.scrollTop = box.scrollHeight;

    while (box.children.length > 50) {
      box.removeChild(box.firstChild);
    }

    // Nếu khung chat đang thu nhỏ, tăng số tin nhắn chưa đọc
    const chatContainer = document.getElementById('chatContainer');
    if (chatContainer && chatContainer.classList.contains('collapsed')) {
      const badge = document.getElementById('chatUnreadBadge');
      if (badge) {
        const cur = parseInt(badge.textContent || '0', 10) || 0;
        badge.textContent = cur + 1;
        badge.classList.remove('hidden');
      }
    }
  }

  showSpeechBubble(entityId, text, duration = 6500) {
    this.speechBubbles.set(entityId, {
      text,
      expireAt: performance.now() + duration
    });
  }

  addRipple(x, y) {
    this.clickRipples.push({
      x,
      y,
      radius: 4,
      maxRadius: 36,
      alpha: 1
    });
  }

  findEntityAt(worldX, worldY) {
    if (this.campusNpcs) {
      for (const npc of this.campusNpcs) {
        if (Math.hypot(worldX - npc.x, worldY - npc.y) < 42) {
          return { type: 'campus_npc', data: npc };
        }
      }
    }
    for (const npc of this.npcs) {
      if (Math.hypot(worldX - npc.x, worldY - npc.y) < 36) {
        return { type: 'npc', data: npc };
      }
    }
    for (const [_, p] of this.remotePlayers.entries()) {
      if (Math.hypot(worldX - p.x, worldY - p.y) < 36) {
        return { type: 'remote_player', data: p };
      }
    }
    return null;
  }

  openPlayerProfile(entity) {
    const { data } = entity;
    if (entity.type === 'campus_npc') {
      const quotes = data.quotes || [];
      const quote = quotes[Math.floor(Math.random() * quotes.length)] || 'Chào em!';
      this.showSpeechBubble(data.id, quote, 6500);
      this.addChatMessage(data.name, data.title || 'Học Viện Phú Thọ', quote, false, data.role || '');
      this.sound.playClick();
      return;
    }

    const modal = document.getElementById('profileModal');
    if (!modal) return;

    document.getElementById('profileName').textContent = data.name;
    document.getElementById('profileSchool').textContent = data.school;
    document.getElementById('profilePoints').textContent = `${data.points || 0} ⭐ Sao · Cấp ${data.level || 1}`;

    const emoteWave = document.getElementById('emoteWave');
    const emoteHeart = document.getElementById('emoteHeart');
    const emoteClap = document.getElementById('emoteClap');

    const sendEmote = (emote, label) => {
      this.net.broadcastInteraction(data.id, emote);
      this.showSpeechBubble(this.player.id, `${label} ${data.name}!`);
      this.addChatMessage(this.player.name, this.player.school, `${label} gửi tới ${data.name}!`, true);
      this.sound.playSuccess();
      modal.classList.add('hidden');
    };

    if (emoteWave) emoteWave.onclick = () => sendEmote('wave', '👋 Vẫy tay chào');
    if (emoteHeart) emoteHeart.onclick = () => sendEmote('heart', '❤️ Thả tim');
    if (emoteClap) emoteClap.onclick = () => sendEmote('clap', '👏 Vỗ tay khen ngợi');

    const closeBtn = document.getElementById('closeProfileBtn');
    if (closeBtn) closeBtn.onclick = () => modal.classList.add('hidden');

    modal.classList.remove('hidden');
  }

  handleRemoteInteraction(interaction) {
    const emojis = { wave: '👋', heart: '❤️', clap: '👏' };
    const icon = emojis[interaction.action] || '✨';
    const actionLabels = {
      wave: 'vẫy tay chào',
      heart: 'thả tim cho',
      clap: 'vỗ tay khen ngợi'
    };
    const actionText = actionLabels[interaction.action] || 'tương tác với';

    if (interaction.targetId === this.player.id) {
      this.showSpeechBubble(this.player.id, `${icon} Cảm ơn bạn ${interaction.fromName}!`);
      this.addChatMessage(interaction.fromName, 'Bạn', `${icon} đã ${actionText} bạn!`, true);
      this.sound.playSuccess();

      for (let i = 0; i < 8; i++) {
        this.particles.push({
          x: this.player.x + (Math.random() - 0.5) * 30,
          y: this.player.y - 40 + (Math.random() - 0.5) * 30,
          vx: (Math.random() - 0.5) * 60,
          vy: -40 - Math.random() * 60,
          color: interaction.action === 'heart' ? '#ef4444' : '#fbbf24',
          size: 5 + Math.random() * 4,
          life: 1,
          alpha: 1
        });
      }
    } else {
      const targetPlayer = this.remotePlayers.get(interaction.targetId);
      const targetName = targetPlayer ? targetPlayer.name : 'bạn học';
      this.showSpeechBubble(interaction.fromId, `${icon} -> ${targetName}`);
      this.addChatMessage(interaction.fromName, targetName, `${icon} đã ${actionText} ${targetName}!`, false);
    }
  }

  triggerPOIInteraction() {
    if (!this.activePOI) return;
    const poi = this.activePOI;

    if (poi.category === 'game') {
      this.openMinigame(poi.gameType, poi);
    } else if (poi.category === 'special_zone') {
      const unlocked = isSpecialZoneUnlocked(this.player);
      if (unlocked) {
        this.openMinigame('grand', poi);
      } else {
        this.showSpecialLockedModal(poi);
      }
    } else if (poi.category === 'panel') {
      if (poi.panelType === 'shop') {
        this.renderShop();
        document.getElementById('shopModal').classList.remove('hidden');
      } else if (poi.panelType === 'pets') {
        this.renderPets();
        document.getElementById('petModal').classList.remove('hidden');
      } else if (poi.panelType === 'missions') {
        this.renderMissions();
        document.getElementById('missionModal').classList.remove('hidden');
      } else if (poi.panelType === 'arcade') {
        this.openArcadeModal();
      } else if (poi.panelType === 'soccer' || poi.id === 'soccer') {
        this.openSoccerModal();
      } else if (poi.panelType === 'basketball' || poi.id === 'basketball') {
        this.openBasketballModal();
      } else if (poi.panelType === 'fishing' || poi.id === 'pond') {
        this.openFishingModal();
      } else if (poi.panelType === 'flower_garden' || poi.id === 'flower_garden') {
        this.openFlowerGardenModal();
      }
    } else if (poi.panelType === 'flower_garden' || poi.id === 'flower_garden' || poi.category === 'garden') {
      this.openFlowerGardenModal();
    } else if (poi.panelType === 'fishing' || poi.id === 'pond') {
      this.openFishingModal();
    } else if (poi.panelType === 'basketball' || poi.id === 'basketball') {
      this.openBasketballModal();
    } else if (poi.category === 'sports' || poi.panelType === 'soccer') {
      this.openSoccerModal();
    } else if (poi.category === 'landmark' || poi.category === 'welcome' || poi.category === 'social') {
      this.showSpeechBubble(this.player.id, `Đang ở ${poi.name}: ${poi.desc}`, 5000);
      this.sound.playClick();
    }
  }

  openFlowerGardenModal() {
    const modal = document.getElementById('flowerGardenModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const resOverlay = document.getElementById('flowerResultOverlay');
    if (resOverlay) resOverlay.classList.add('hidden');

    const canvas = document.getElementById('flowerGardenCanvas');
    if (!this.flowerGardenGame && canvas) {
      this.flowerGardenGame = new FlowerGardenMinigame({
        canvas,
        sound: this.sound,
        onClose: () => this.closeFlowerGardenModal(),
        onReward: (coins, stars) => {
          this.player.coins = (this.player.coins || 0) + coins;
          this.player.points = (this.player.points || 0) + stars;
          this.player.xp = (this.player.xp || 0) + Math.round(stars * 1.2);
          const { level } = calculateLevel(this.player.xp);
          this.player.level = level;
          this.savePlayerState();
          this.updateHUD();
          this.net.broadcastScore(this.player.points, this.player.xp, this.player.level, this.player.specialUnlocked);
          this.sound.playSuccess();
        }
      });
    }

    if (this.flowerGardenGame) {
      this.flowerGardenGame.start();
    }
    this.sound.playClick();
  }

  closeFlowerGardenModal() {
    const modal = document.getElementById('flowerGardenModal');
    if (modal) modal.classList.add('hidden');
    if (this.flowerGardenGame) {
      this.flowerGardenGame.stop();
    }
    this.sound.playClick();
  }

  openFishingModal() {
    const modal = document.getElementById('fishingModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const resOverlay = document.getElementById('fishingResultOverlay');
    if (resOverlay) resOverlay.classList.add('hidden');

    const canvas = document.getElementById('fishingCanvas');
    if (!this.fishingGame && canvas) {
      this.fishingGame = new FishingMinigame({
        canvas,
        sound: this.sound,
        onClose: () => this.closeFishingModal()
      });
    }

    if (this.fishingGame) {
      this.fishingGame.start();
    }
    this.sound.playClick();
  }

  closeFishingModal() {
    const modal = document.getElementById('fishingModal');
    if (modal) modal.classList.add('hidden');
    if (this.fishingGame) {
      this.fishingGame.stop();
    }
    this.sound.playClick();
  }

  openSoccerModal() {
    const modal = document.getElementById('soccerModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const resOverlay = document.getElementById('soccerResultOverlay');
    if (resOverlay) resOverlay.classList.add('hidden');

    const canvas = document.getElementById('soccerCanvas');
    if (!this.soccerGame && canvas) {
      this.soccerGame = new SoccerMinigame({
        canvas,
        sound: this.sound,
        onClose: () => this.closeSoccerModal()
      });
    }

    if (this.soccerGame) {
      this.soccerGame.start();
    }
    this.sound.playClick();
  }

  closeSoccerModal() {
    const modal = document.getElementById('soccerModal');
    if (modal) modal.classList.add('hidden');
    if (this.soccerGame) {
      this.soccerGame.stop();
    }
    this.sound.playClick();
  }

  openBasketballModal() {
    const modal = document.getElementById('basketballModal');
    if (!modal) return;
    modal.classList.remove('hidden');

    const resOverlay = document.getElementById('basketballResultOverlay');
    if (resOverlay) resOverlay.classList.add('hidden');

    const canvas = document.getElementById('basketballCanvas');
    if (!this.basketballGame && canvas) {
      this.basketballGame = new BasketballMinigame({
        canvas,
        sound: this.sound,
        onClose: () => this.closeBasketballModal()
      });
    }

    if (this.basketballGame) {
      this.basketballGame.start();
    }
    this.sound.playClick();
  }

  closeBasketballModal() {
    const modal = document.getElementById('basketballModal');
    if (modal) modal.classList.add('hidden');
    if (this.basketballGame) {
      this.basketballGame.stop();
    }
    this.sound.playClick();
  }

  openArcadeModal() {
    const modal = document.getElementById('arcadeModal');
    if (!modal) return;
    this.renderArcadeCatalog();
    modal.classList.remove('hidden');
    this.sound.playClick();
  }

  renderArcadeCatalog() {
    const grid = document.getElementById('arcadeGameGrid');
    const playerWrapper = document.getElementById('arcadePlayerWrapper');
    if (!grid) return;

    grid.classList.remove('hidden');
    if (playerWrapper) playerWrapper.classList.add('hidden');

    grid.innerHTML = ARCADE_GAMES.map(g => `
      <div class="arcade-card">
        <div class="arcade-card-top">
          <div class="arcade-card-icon">${g.icon}</div>
          <div class="arcade-card-info">
            <h4>${g.title}</h4>
            <span class="arcade-card-badge arcade-badge-${g.category}">${g.badge}</span>
          </div>
        </div>
        <p class="arcade-card-desc">${g.desc}</p>
        <button class="arcade-card-btn" data-game="${g.id}">Chơi Ngay 🎮</button>
      </div>
    `).join('');

    grid.querySelectorAll('.arcade-card-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const gameId = btn.getAttribute('data-game');
        this.playArcadeGame(gameId);
      });
    });
  }

  playArcadeGame(gameId) {
    const game = ARCADE_GAMES.find(g => g.id === gameId);
    if (!game) return;

    const grid = document.getElementById('arcadeGameGrid');
    const playerWrapper = document.getElementById('arcadePlayerWrapper');
    const iframe = document.getElementById('arcadeIframe');
    const titleEl = document.getElementById('arcadePlayingTitle');
    const extLink = document.getElementById('arcadeOpenExternalLink');

    if (grid) grid.classList.add('hidden');
    if (playerWrapper) playerWrapper.classList.remove('hidden');
    if (titleEl) titleEl.textContent = `${game.icon} ${game.title}`;
    if (extLink) extLink.href = `../${game.id}/`;

    if (iframe) {
      iframe.src = `../${game.id}/`;
    }
    this.sound.playSuccess();
  }

  backToArcadeList() {
    const iframe = document.getElementById('arcadeIframe');
    if (iframe) iframe.src = 'about:blank';
    this.renderArcadeCatalog();
    this.sound.playClick();
  }

  closeArcadeModal() {
    const modal = document.getElementById('arcadeModal');
    if (modal) modal.classList.add('hidden');
    const iframe = document.getElementById('arcadeIframe');
    if (iframe) iframe.src = 'about:blank';
    this.sound.playClick();
  }

  showSpecialLockedModal(poi) {
    const modal = document.getElementById('specialLockModal');
    if (!modal) return;
    const reqText = document.getElementById('lockReqText');
    const curStars = this.player.points || 0;
    const curLevel = this.player.level || 1;
    const completedCount = Object.keys(this.player.clearedGames || {}).length;

    if (reqText) {
      reqText.innerHTML = `
        <div style="margin: 12px 0; text-align: left; background: #fffbeb; padding: 14px; border-radius: 14px; border: 1.5px solid #fde68a;">
          <h4 style="color:#b45309; margin-bottom: 8px;">Cổng Đại Hội Tri Thức đang phát sáng phong ấn! 🔒</h4>
          <p>Tòa nhà Tân Cổ Điển này chỉ đón chào những học giả nhí xuất sắc nhất. Hãy đạt 1 trong 3 điều kiện sau để mở cổng:</p>
          <ul style="margin: 8px 0 8px 20px; line-height: 1.6;">
            <li>⭐ Đạt tối thiểu <strong>60 Sao Danh Dự</strong> (Hiện có: <strong>${curStars}/60</strong>)</li>
            <li>🎓 Đạt <strong>Cấp độ 3</strong> (Hiện tại: <strong>Cấp ${curLevel}/3</strong>)</li>
            <li>🎯 Hoàn thành thử thách ở <strong>3 trạm học tập</strong> (Hiện đạt: <strong>${completedCount}/3</strong>)</li>
          </ul>
          <p><em>Hãy ghé qua Thư viện từ vựng, Khu chính tả và Vườn toán học để tích lũy thêm XP và Sao nhé!</em></p>
        </div>
      `;
    }

    const closeBtn = document.getElementById('closeLockBtn');
    if (closeBtn) closeBtn.onclick = () => modal.classList.add('hidden');
    modal.classList.remove('hidden');
    this.sound.playClick();
  }

  openMinigame(gameType, poi) {
    const gameDef = MINIGAME_DATA[gameType];
    if (!gameDef) return;

    const modal = document.getElementById('minigameModal');
    if (!modal) return;

    document.getElementById('minigameTitle').textContent = gameDef.title;
    document.getElementById('minigameInstructions').textContent = gameDef.instructions;

    const container = document.getElementById('minigameContainer');
    container.innerHTML = '';

    let currentIdx = 0;
    let score = 0;

    // Phân loại câu hỏi theo độ khó: Dễ -> Vừa -> Thử thách (từ dễ đến khó)
    const easyPool = gameDef.questions.filter(q => q.difficulty === 'easy');
    const medPool = gameDef.questions.filter(q => q.difficulty === 'medium');
    const hardPool = gameDef.questions.filter(q => q.difficulty === 'hard');

    const randPick = (pool) => pool[Math.floor(Math.random() * pool.length)];

    let questions = [];
    if (gameType === 'grand') {
      // Đại Hội Tri Thức: 4 câu thử thách toàn diện từ dễ đến khó
      if (easyPool.length) questions.push(randPick(easyPool));
      if (medPool.length) questions.push(randPick(medPool));
      if (medPool.length > 1) {
        const remainingMed = medPool.filter(q => q !== questions[1]);
        questions.push(randPick(remainingMed.length ? remainingMed : medPool));
      }
      if (hardPool.length) questions.push(randPick(hardPool));
    } else {
      // Các trạm học viện khác: 3 câu tăng dần độ khó (Dễ -> Vừa -> Khó)
      if (easyPool.length) questions.push(randPick(easyPool));
      if (medPool.length) questions.push(randPick(medPool));
      if (hardPool.length) questions.push(randPick(hardPool));
    }

    if (questions.length < 3) {
      questions = [...gameDef.questions].sort(() => 0.5 - Math.random()).slice(0, 3);
    }

    const renderQuestion = () => {
      container.innerHTML = '';
      if (currentIdx >= questions.length) {
        // Hoàn thành vòng chơi!
        const earnedCoins = poi.rewardCoins || 25;
        const earnedXP = poi.rewardXP || 30;
        const earnedStars = gameType === 'grand' ? 50 : 20;

        this.player.coins = (this.player.coins || 0) + earnedCoins;
        this.player.xp = (this.player.xp || 0) + earnedXP;
        this.player.points = (this.player.points || 0) + earnedStars;
        this.player.clearedGames[gameType] = true;

        const { level } = calculateLevel(this.player.xp);
        this.player.level = level;

        if (isSpecialZoneUnlocked(this.player)) {
          this.player.specialUnlocked = true;
          if (!this.player.ownedSkins.includes('leader')) {
            this.player.ownedSkins.push('leader');
          }
        }

        this.savePlayerState();
        this.updateHUD();
        this.net.broadcastScore(this.player.points, this.player.xp, this.player.level, this.player.specialUnlocked);
        this.sound.playSuccess();

        container.innerHTML = `
          <div class="game-result">
            <div style="font-size: 52px; margin-bottom: 8px;">🎉🏆🌟</div>
            <h3>Xuất sắc vượt qua thử thách!</h3>
            <p>Bạn đã trả lời đúng <strong>${score}/${questions.length}</strong> câu hỏi!</p>
            <div style="display:flex; justify-content:center; gap:12px; margin: 14px 0;">
              <div class="reward-box">+${earnedStars} ⭐ Sao</div>
              <div class="reward-box" style="background:#fef9c3; border-color:#eab308; color:#854d0e;">+${earnedCoins} 🪙 Xu</div>
              <div class="reward-box" style="background:#eff6ff; border-color:#3b82f6; color:#1d4ed8;">+${earnedXP} XP</div>
            </div>
            ${gameType === 'grand' ? '<p class="elite-banner" style="font-size:16px;">👑 BẠN ĐÃ ĐOẠT DANH HIỆU THỦ LĨNH HỌC VIỆN PHÚ THỌ!<br>Mở khóa Áo Choàng Đỏ Hoàng Gia tại Cửa hàng!</p>' : ''}
            <button id="finishGameBtn" class="btn primary-btn" style="margin-top: 16px;">Nhận Thưởng & Trở Về Sân Trường</button>
          </div>
        `;

        document.getElementById('finishGameBtn').onclick = () => {
          modal.classList.add('hidden');
        };
        return;
      }

      const q = questions[currentIdx];
      const diffBadge = q.difficulty === 'easy'
        ? '<span class="diff-badge easy">🌱 Dễ</span>'
        : (q.difficulty === 'hard'
          ? '<span class="diff-badge hard">🔥 Thử thách</span>'
          : '<span class="diff-badge medium">⚡ Vừa</span>');

      const qDiv = document.createElement('div');
      qDiv.className = 'quiz-block';
      qDiv.innerHTML = `
        <div class="q-header-meta">
          <span class="q-progress">Câu hỏi ${currentIdx + 1} / ${questions.length}</span>
          ${diffBadge}
        </div>
        <div class="q-title">${this.escapeHtml(q.question)}</div>
        <div class="q-options">
          ${q.options.map((opt, i) => `
            <button class="opt-btn" data-index="${i}">${String.fromCharCode(65 + i)}. ${this.escapeHtml(opt)}</button>
          `).join('')}
        </div>
        <div id="qFeedback" class="q-feedback hidden"></div>
      `;

      container.appendChild(qDiv);

      const optBtns = qDiv.querySelectorAll('.opt-btn');
      optBtns.forEach(btn => {
        btn.onclick = () => {
          optBtns.forEach(b => b.disabled = true);
          const chosen = Number(btn.getAttribute('data-index'));
          const feedback = document.getElementById('qFeedback');
          feedback.classList.remove('hidden');

          if (chosen === q.answer) {
            score++;
            btn.classList.add('correct');
            feedback.innerHTML = `<span style="color:#059669; font-weight: bold;">✔ Chính xác!</span> ${this.escapeHtml(q.explanation)}`;
            this.sound.playCoin();
          } else {
            btn.classList.add('wrong');
            optBtns[q.answer].classList.add('correct');
            feedback.innerHTML = `<span style="color:#dc2626; font-weight: bold;">✘ Chưa đúng!</span> ${this.escapeHtml(q.explanation)}`;
            this.sound.playClick();
          }

          setTimeout(() => {
            currentIdx++;
            renderQuestion();
          }, 1800);
        };
      });
    };

    renderQuestion();

    const closeBtn = document.getElementById('closeMinigameBtn');
    if (closeBtn) closeBtn.onclick = () => modal.classList.add('hidden');

    modal.classList.remove('hidden');
    this.sound.playClick();
  }

  renderLeaderboard() {
    const list = document.getElementById('leaderboardList');
    if (!list) return;

    const all = [
      { name: this.player.name, school: this.player.school, points: this.player.points, coins: this.player.coins, isSelf: true },
      ...Array.from(this.remotePlayers.values()).map(p => ({
        name: p.name,
        school: p.school,
        points: p.points || 0,
        coins: p.coins || 0,
        isSelf: false
      })),
      { name: 'Nguyễn Minh Anh', school: 'TH Phú Thọ', points: 220, coins: 340, isSelf: false },
      { name: 'Trần Gia Bảo', school: 'TH Chu Văn An', points: 195, coins: 280, isSelf: false },
      { name: 'Lê Hoàng Nam', school: 'TH Phú Thọ', points: 170, coins: 230, isSelf: false },
      { name: 'Phạm Quỳnh Chi', school: 'TH Kim Đồng', points: 155, coins: 190, isSelf: false },
      { name: 'Vũ Đăng Khoa', school: 'TH Lê Quý Đôn', points: 130, coins: 150, isSelf: false },
    ];

    all.sort((a, b) => b.points - a.points);

    list.innerHTML = all.map((item, idx) => `
      <div class="lb-row ${item.isSelf ? 'lb-self' : ''}">
        <div class="lb-rank">${idx === 0 ? '🥇' : idx === 1 ? '🥈' : idx === 2 ? '🥉' : idx + 1}</div>
        <div class="lb-info">
          <div class="lb-name">${this.escapeHtml(item.name)} ${item.isSelf ? '<em>(Bạn)</em>' : ''}</div>
          <div class="lb-school">${this.escapeHtml(item.school)}</div>
        </div>
        <div class="lb-points">${item.points} ⭐</div>
      </div>
    `).join('');
  }

  escapeHtml(str) {
    if (!str) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  loop(now) {
    const dt = Math.min((now - this.lastTime) / 1000, 0.1);
    this.lastTime = now;

    this.update(dt);
    this.render();

    requestAnimationFrame((t) => this.loop(t));
  }

  update(dt) {
    let moveX = 0;
    let moveY = 0;
    if (this.keys['w'] || this.keys['arrowup']) moveY -= 1;
    if (this.keys['s'] || this.keys['arrowdown']) moveY += 1;
    if (this.keys['a'] || this.keys['arrowleft']) moveX -= 1;
    if (this.keys['d'] || this.keys['arrowright']) moveX += 1;

    if (moveX !== 0 || moveY !== 0) {
      const len = Math.hypot(moveX, moveY);
      moveX /= len;
      moveY /= len;

      this.player.x += moveX * this.player.speed * dt;
      this.player.y += moveY * this.player.speed * dt;
      this.player.targetX = this.player.x;
      this.player.targetY = this.player.y;
      this.player.moving = true;

      if (Math.abs(moveX) > Math.abs(moveY)) {
        this.player.direction = moveX > 0 ? 'right' : 'left';
      } else {
        this.player.direction = moveY > 0 ? 'down' : 'up';
      }
    } else {
      const dx = this.player.targetX - this.player.x;
      const dy = this.player.targetY - this.player.y;
      const dist = Math.hypot(dx, dy);

      if (dist > 5) {
        const step = Math.min(dist, this.player.speed * dt);
        this.player.x += (dx / dist) * step;
        this.player.y += (dy / dist) * step;
        this.player.moving = true;

        if (Math.abs(dx) > Math.abs(dy)) {
          this.player.direction = dx > 0 ? 'right' : 'left';
        } else {
          this.player.direction = dy > 0 ? 'down' : 'up';
        }
      } else {
        this.player.moving = false;
      }
    }

    const minX = MAP_CONFIG.bounds ? MAP_CONFIG.bounds.x : 60;
    const maxX = MAP_CONFIG.bounds ? MAP_CONFIG.bounds.x + MAP_CONFIG.bounds.w : MAP_CONFIG.width - 60;
    const minY = MAP_CONFIG.bounds ? MAP_CONFIG.bounds.y : 160;
    const maxY = MAP_CONFIG.bounds ? MAP_CONFIG.bounds.y + MAP_CONFIG.bounds.h : MAP_CONFIG.height - 80;

    this.player.x = clamp(this.player.x, minX, maxX);
    this.player.y = clamp(this.player.y, minY, maxY);

    const wasMoving = this.player.wasMoving || false;
    if (this.player.moving) {
      this.player.animFrame += dt * 9;
      this.net.broadcastMove(this.player.x, this.player.y, this.player.direction, 'walk');
      this.player.wasMoving = true;
    } else {
      this.player.animFrame = 0;
      if (wasMoving) {
        this.net.broadcastMove(this.player.x, this.player.y, this.player.direction, 'idle');
        this.player.wasMoving = false;
      }
    }

    // Smooth movement interpolation & walk animations for remote players
    for (const [_, rp] of this.remotePlayers.entries()) {
      if (typeof rp.targetX === 'number' && typeof rp.targetY === 'number') {
        const rdx = rp.targetX - rp.x;
        const rdy = rp.targetY - rp.y;
        const rdist = Math.hypot(rdx, rdy);
        if (rdist > 3) {
          const step = Math.min(rdist, (rp.speed || 250) * dt * 1.5);
          rp.x += (rdx / rdist) * step;
          rp.y += (rdy / rdist) * step;
          rp.moving = true;
          rp.animFrame = (rp.animFrame || 0) + dt * 9;
        } else {
          rp.x = rp.targetX;
          rp.y = rp.targetY;
          rp.moving = rp.anim === 'walk';
          if (!rp.moving) rp.animFrame = 0;
        }
      }

      // Remote player follower pet animation & physics
      if (rp.pet && rp.pet !== 'none') {
        if (!rp.petPos) {
          rp.petPos = { x: rp.x - 35, y: rp.y, animFrame: 0 };
        }
        const targetPetX = rp.direction === 'left' ? rp.x + 36 : rp.x - 36;
        const targetPetY = rp.y + 6;
        const pdx = targetPetX - rp.petPos.x;
        const pdy = targetPetY - rp.petPos.y;
        const pdist = Math.hypot(pdx, pdy);
        if (pdist > 8) {
          rp.petPos.x += pdx * Math.min(1, dt * 7);
          rp.petPos.y += pdy * Math.min(1, dt * 7);
          rp.petPos.animFrame += dt * 10;
        } else {
          rp.petPos.animFrame = 0;
        }
      }
    }

    // Follower Pet physics (leash follow with elastic delay)
    if (this.player.pet && this.player.pet !== 'none') {
      const targetPetX = this.player.direction === 'left' ? this.player.x + 36 : this.player.x - 36;
      const targetPetY = this.player.y + 6;
      const pdx = targetPetX - this.playerPetPos.x;
      const pdy = targetPetY - this.playerPetPos.y;
      const pdist = Math.hypot(pdx, pdy);

      if (pdist > 8) {
        this.playerPetPos.x += pdx * Math.min(1, dt * 7);
        this.playerPetPos.y += pdy * Math.min(1, dt * 7);
        this.playerPetPos.animFrame += dt * 10;
      } else {
        this.playerPetPos.animFrame = 0;
      }
    }

    // Campus soccer ball physics (trên sân đá banh trường)
    if (this.campusBall) {
      const cb = this.campusBall;
      const bdx = cb.x - this.player.x;
      const bdy = cb.y - this.player.y;
      const bdist = Math.hypot(bdx, bdy);
      const kickDist = cb.r + 22;

      if (bdist < kickDist && bdist > 0.1) {
        const nx = bdx / bdist;
        const ny = bdy / bdist;
        const kickPower = this.player.moving ? 260 : 130;
        cb.vx = nx * kickPower;
        cb.vy = ny * kickPower;
        if (Math.hypot(cb.vx, cb.vy) > 70 && this.sound && this.sound.playKick) {
          this.sound.playKick();
        }
      }

      cb.x += cb.vx * dt;
      cb.y += cb.vy * dt;
      cb.vx *= Math.pow(0.88, dt * 60);
      cb.vy *= Math.pow(0.88, dt * 60);
      if (Math.abs(cb.vx) < 1) cb.vx = 0;
      if (Math.abs(cb.vy) < 1) cb.vy = 0;

      const speed = Math.hypot(cb.vx, cb.vy);
      if (speed > 1) {
        cb.rot += (cb.vx > 0 ? 1 : -1) * speed * dt * 0.05;
      }

      // Giữ bóng trong sân bóng đá (cx: 3350, baseY: 2050, w: 320, h: 210)
      const minBx = 3350 - 145;
      const maxBx = 3350 + 145;
      const minBy = 2050 - 180;
      const maxBy = 2050 + 10;
      if (cb.x < minBx) { cb.x = minBx; cb.vx = -cb.vx * 0.6; }
      if (cb.x > maxBx) { cb.x = maxBx; cb.vx = -cb.vx * 0.6; }
      if (cb.y < minBy) { cb.y = minBy; cb.vy = -cb.vy * 0.6; }
      if (cb.y > maxBy) { cb.y = maxBy; cb.vy = -cb.vy * 0.6; }
    }

    // Campus basketball physics (trên sân bóng rổ trường cx: 1950, baseY: 1520)
    if (this.campusBasketball) {
      const cbb = this.campusBasketball;
      const bdx = cbb.x - this.player.x;
      const bdy = cbb.y - this.player.y;
      const bdist = Math.hypot(bdx, bdy);
      const kickDist = cbb.r + 22;

      if (bdist < kickDist && bdist > 0.1) {
        const nx = bdx / bdist;
        const ny = bdy / bdist;
        const dribblePower = this.player.moving ? 250 : 120;
        cbb.vx = nx * dribblePower;
        cbb.vy = ny * dribblePower;
        if (Math.hypot(cbb.vx, cbb.vy) > 70 && this.sound && this.sound.playBasketballBounce) {
          this.sound.playBasketballBounce();
        }
      }

      cbb.x += cbb.vx * dt;
      cbb.y += cbb.vy * dt;
      cbb.vx *= Math.pow(0.88, dt * 60);
      cbb.vy *= Math.pow(0.88, dt * 60);
      if (Math.abs(cbb.vx) < 1) cbb.vx = 0;
      if (Math.abs(cbb.vy) < 1) cbb.vy = 0;

      const speed = Math.hypot(cbb.vx, cbb.vy);
      if (speed > 1) {
        cbb.rot += (cbb.vx > 0 ? 1 : -1) * speed * dt * 0.05;
      }

      // Giữ bóng trong sân bóng rổ (cx: 1950, baseY: 1520, w: 320, h: 210)
      const minBx = 1950 - 150;
      const maxBx = 1950 + 150;
      const minBy = 1520 - 190;
      const maxBy = 1520 + 20;
      if (cbb.x < minBx) { cbb.x = minBx; cbb.vx = -cbb.vx * 0.6; }
      if (cbb.x > maxBx) { cbb.x = maxBx; cbb.vx = -cbb.vx * 0.6; }
      if (cbb.y < minBy) { cbb.y = minBy; cbb.vy = -cbb.vy * 0.6; }
      if (cbb.y > maxBy) { cbb.y = maxBy; cbb.vy = -cbb.vy * 0.6; }
    }

    // Check POI Proximity
    const prox = checkProximityPOI(this.player.x, this.player.y);
    const promptEl = document.getElementById('interactionPrompt');
    const actionBtn = document.getElementById('actionBtn');

    if (prox) {
      this.activePOI = prox.poi;
      if (promptEl) {
        promptEl.classList.remove('hidden');
        promptEl.innerHTML = `Nhấn <strong>[E]</strong> hoặc chạm để vào: <strong>${prox.poi.name}</strong>`;
      }
      if (actionBtn) {
        actionBtn.classList.remove('hidden');
        actionBtn.textContent = `Vào ${prox.poi.icon}`;
      }
    } else {
      this.activePOI = null;
      if (promptEl) promptEl.classList.add('hidden');
      if (actionBtn) actionBtn.classList.add('hidden');
    }

    // Camera follow (smooth lerp, zoom = 0.85)
    const zoom = this.camera.zoom || 0.85;
    const viewW = this.canvas.width / zoom;
    const viewH = this.canvas.height / zoom;
    const targetCamX = this.player.x - viewW / 2;
    const targetCamY = this.player.y - viewH / 2;
    this.camera.x += (targetCamX - this.camera.x) * 0.1;
    this.camera.y += (targetCamY - this.camera.y) * 0.1;
    this.camera.x = clamp(this.camera.x, 0, Math.max(0, MAP_CONFIG.width - viewW));
    this.camera.y = clamp(this.camera.y, 0, Math.max(0, MAP_CONFIG.height - viewH));

    // Ripples
    for (let i = this.clickRipples.length - 1; i >= 0; i--) {
      const r = this.clickRipples[i];
      r.radius += dt * 50;
      r.alpha = 1 - (r.radius / r.maxRadius);
      if (r.alpha <= 0) {
        this.clickRipples.splice(i, 1);
      }
    }

    // Cập nhật hệ thống Chim & Bướm bay lượn trên sân trường
    if (this.wildlife) {
      this.wildlife.update(dt, this.player.x, this.player.y);
    }
  }

  render() {
    const ctx = this.ctx;
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);

    const zoom = this.camera.zoom || 0.85;
    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // 1. School campus background (paths, cobblestones, flagpole plaza, lotus pond)
    if (TEXTURES['map-bg']) {
      ctx.drawImage(TEXTURES['map-bg'], 0, 0);
    } else {
      ctx.fillStyle = '#9ae6b4';
      ctx.fillRect(0, 0, MAP_CONFIG.width, MAP_CONFIG.height);
    }

    // 2. Click ripples on the ground
    this.renderRipples(ctx);

    // 3. Depth-sorted world scene (all buildings, props, students, pets sorted by Y depth)
    const renderList = [];

    // Buildings
    for (const b of BUILDINGS) {
      renderList.push({
        y: b.baseY,
        draw: (c) => {
          const img = TEXTURES[b.texture];
          if (img) c.drawImage(img, b.cx - b.w / 2, b.baseY - b.h);
          const plate = PLATE_INFO[b.texture];
          if (plate) {
            c.save();
            const poi = POI_LOCATIONS.find(p => p.id === b.zone);
            const label = BUILDING_SIGN_NAMES[b.zone] || (poi?.name || b.zone).toUpperCase();
            const baseFontSize = b.zone === 'grand' ? 18 : 13.5;
            drawFittedText(
              c,
              label,
              b.cx - b.w / 2 + plate.x,
              b.baseY - b.h + plate.y,
              plate.w,
              baseFontSize,
              '"Baloo 2", "Nunito", sans-serif',
              '#1558b0',
              8.5
            );
            c.restore();
          }
          if (b.zone === 'grand') {
            const unlocked = isSpecialZoneUnlocked(this.player);
            if (!unlocked) {
              const pulse = Math.sin(performance.now() / 320) * 4;
              c.save();
              c.font = '28px sans-serif';
              c.textAlign = 'center';
              c.fillText('🔒', b.cx, b.baseY - 70 + pulse);
              
              const lockText = 'Cần Cấp 3 hoặc 60 ⭐';
              c.font = 'bold 12px "Nunito", sans-serif';
              const tw = c.measureText(lockText).width;
              const pw = tw + 20;
              c.fillStyle = 'rgba(255, 255, 255, 0.95)';
              c.strokeStyle = '#dc2626';
              c.lineWidth = 1.5;
              c.beginPath();
              c.roundRect(b.cx - pw / 2, b.baseY - 57 + pulse, pw, 22, 11);
              c.fill();
              c.stroke();
              
              c.fillStyle = '#dc2626';
              c.textBaseline = 'middle';
              c.fillText(lockText, b.cx, b.baseY - 46 + pulse, pw - 8);
              c.restore();
            }
          }
        }
      });
    }

    // Trees
    for (const t of TREES) {
      renderList.push({
        y: t.y,
        draw: (c) => {
          const img = TEXTURES['prop-tree-' + t.v];
          if (img) c.drawImage(img, t.x - img.width / 2, t.y - img.height * 0.97);
        }
      });
    }

    // Benches
    for (const b of BENCHES) {
      renderList.push({
        y: b.y,
        draw: (c) => {
          const img = TEXTURES['prop-bench'];
          if (img) c.drawImage(img, b.x - img.width / 2, b.y - img.height * 0.95);
        }
      });
    }

    // Flower beds
    for (const f of FLOWER_BEDS) {
      renderList.push({
        y: f.y,
        draw: (c) => {
          const img = TEXTURES['prop-bed-' + f.w];
          if (img) c.drawImage(img, f.x - img.width / 2, f.y - img.height);
        }
      });
    }

    // Flagpole
    renderList.push({
      y: FLAGPOLE.y + 3,
      draw: (c) => {
        const img = TEXTURES['prop-flag'];
        if (img) c.drawImage(img, FLAGPOLE.x - img.width * 0.435, FLAGPOLE.y + 3 - img.height * 0.97);
      }
    });

    // Board
    renderList.push({
      y: BOARD.baseY,
      draw: (c) => {
        const img = TEXTURES['prop-board'];
        if (img) c.drawImage(img, BOARD.x - BOARD.w / 2, BOARD.baseY - img.height * 0.94);
        c.save();
        const boardTitle = 'BẢNG NHIỆM VỤ';
        c.font = 'bold 12px "Nunito", sans-serif';
        const bw = Math.max(130, c.measureText(boardTitle).width + 24);
        c.fillStyle = '#fff9e6';
        c.strokeStyle = '#1f2a44';
        c.lineWidth = 2;
        c.beginPath();
        c.roundRect(BOARD.x - bw / 2, BOARD.baseY - BOARD.h - 14, bw, 24, 12);
        c.fill();
        c.stroke();
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillStyle = '#1f2a44';
        c.fillText(boardTitle, BOARD.x, BOARD.baseY - BOARD.h - 2, bw - 8);
        c.restore();
      }
    });

    // Gate
    renderList.push({
      y: GATE.y,
      draw: (c) => {
        const img = TEXTURES['prop-gate'];
        if (img) c.drawImage(img, GATE.x - img.width / 2, GATE.y - img.height);
        const gp = PLATE_INFO['prop-gate'];
        if (gp) {
          c.save();
          drawFittedText(
            c,
            'TRƯỜNG TIỂU HỌC PHÚ THỌ',
            GATE.x - img.width / 2 + gp.x,
            GATE.y - img.height + gp.y,
            gp.w,
            18,
            '"Baloo 2", "Nunito", sans-serif',
            '#1558b0',
            11
          );
          c.restore();
        }
      }
    });

    // Campus Soccer Ball (Quả bóng đá trên sân trường)
    if (this.campusBall) {
      const cb = this.campusBall;
      renderList.push({
        y: cb.y,
        draw: (c) => {
          c.save();
          // Bóng đổ
          c.fillStyle = 'rgba(0, 0, 0, 0.25)';
          c.beginPath();
          c.ellipse(cb.x, cb.y + cb.r * 0.7, cb.r * 1.1, cb.r * 0.4, 0, 0, Math.PI * 2);
          c.fill();

          c.translate(cb.x, cb.y);
          c.rotate(cb.rot || 0);

          // Thân bóng trắng
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.arc(0, 0, cb.r, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#0f172a';
          c.lineWidth = 1.8;
          c.stroke();

          // Họa tiết đen lục giác
          c.fillStyle = '#1e293b';
          c.beginPath();
          c.arc(0, 0, cb.r * 0.38, 0, Math.PI * 2);
          c.fill();

          for (let i = 0; i < 4; i++) {
            const a = (Math.PI * 2 * i) / 4;
            c.beginPath();
            c.arc(Math.cos(a) * cb.r * 0.78, Math.sin(a) * cb.r * 0.78, cb.r * 0.24, 0, Math.PI * 2);
            c.fill();
          }

          c.restore();
        }
      });
    }

    // Campus Basketball (Quả bóng rổ trên sân trường cx: 1950, baseY: 1520)
    if (this.campusBasketball) {
      const cbb = this.campusBasketball;
      renderList.push({
        y: cbb.y,
        draw: (c) => {
          c.save();
          // Bóng đổ
          c.fillStyle = 'rgba(0, 0, 0, 0.25)';
          c.beginPath();
          c.ellipse(cbb.x, cbb.y + cbb.r * 0.7, cbb.r * 1.1, cbb.r * 0.4, 0, 0, Math.PI * 2);
          c.fill();

          c.translate(cbb.x, cbb.y);
          c.rotate(cbb.rot || 0);

          // Thân bóng rổ cam
          c.fillStyle = '#ea580c';
          c.beginPath();
          c.arc(0, 0, cbb.r, 0, Math.PI * 2);
          c.fill();
          c.strokeStyle = '#1e1b18';
          c.lineWidth = 1.8;
          c.stroke();

          // Các đường gân đen
          c.strokeStyle = '#291e14';
          c.lineWidth = 1.6;
          c.beginPath();
          c.moveTo(-cbb.r + 2, 0);
          c.lineTo(cbb.r - 2, 0);
          c.stroke();

          c.beginPath();
          c.moveTo(0, -cbb.r + 2);
          c.lineTo(0, cbb.r - 2);
          c.stroke();

          c.beginPath();
          c.arc(-cbb.r * 0.75, 0, cbb.r * 0.85, -Math.PI / 3, Math.PI / 3);
          c.stroke();

          c.beginPath();
          c.arc(cbb.r * 0.75, 0, cbb.r * 0.85, (Math.PI * 2) / 3, (Math.PI * 4) / 3);
          c.stroke();

          c.restore();
        }
      });
    }

    // Local player
    renderList.push({
      y: this.player.y,
      draw: (c) => {
        this.renderCharacterChibi(c, this.player, true);
      }
    });
    if (this.player.pet && this.player.pet !== 'none') {
      renderList.push({
        y: this.playerPetPos.y,
        draw: (c) => {
          this.renderPet(c, this.playerPetPos.x, this.playerPetPos.y, this.player.pet, this.playerPetPos.animFrame);
        }
      });
    }

    // Campus Staff NPCs (Thầy Hiệu Trưởng, Cô Giáo Mai, Bác Bảo Vệ, Bác Làm Vườn)
    if (this.campusNpcs) {
      for (const npc of this.campusNpcs) {
        renderList.push({
          y: npc.y,
          draw: (c) => {
            this.renderCharacterChibi(c, npc, false, true);
          }
        });
      }
    }

    // Default student NPCs
    for (const npc of this.npcs) {
      renderList.push({
        y: npc.y,
        draw: (c) => {
          this.renderCharacterChibi(c, npc, false, true);
        }
      });
      if (npc.pet && npc.pet !== 'none') {
        renderList.push({
          y: npc.petPos.y,
          draw: (c) => {
            this.renderPet(c, npc.petPos.x, npc.petPos.y, npc.pet, npc.petPos.animFrame);
          }
        });
      }
    }

    // Remote players
    for (const [_, rp] of this.remotePlayers.entries()) {
      renderList.push({
        y: rp.y,
        draw: (c) => {
          this.renderCharacterChibi(c, rp, false, false);
        }
      });
      if (rp.pet && rp.pet !== 'none') {
        const petPos = rp.petPos || { x: rp.x - 35, y: rp.y, animFrame: 0 };
        renderList.push({
          y: petPos.y,
          draw: (c) => {
            this.renderPet(c, petPos.x, petPos.y, rp.pet, petPos.animFrame || 0);
          }
        });
      }
    }

    // Sort all by depth y
    renderList.sort((a, b) => a.y - b.y);

    for (const item of renderList) {
      item.draw(ctx);
    }

    // 4. Floating POI Interaction Prompts
    if (this.activePOI) {
      const poi = this.activePOI;
      const floatY = Math.sin(performance.now() / 260) * 6;
      ctx.save();
      ctx.translate(poi.x, poi.y - 60 + floatY);

      const promptText = poi.icon + ' ' + poi.name;
      ctx.font = 'bold 13px "Nunito", sans-serif';
      const textW = ctx.measureText(promptText).width;
      const pillW = Math.max(160, Math.min(320, textW + 36));

      ctx.fillStyle = 'rgba(2, 132, 199, 0.94)';
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.shadowColor = 'rgba(0, 0, 0, 0.2)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(-pillW / 2, -18, pillW, 36, 18);
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(promptText, 0, 0, pillW - 16);
      ctx.restore();
    }

    // 5. Speech bubbles
    this.renderSpeechBubbles(ctx);

    // 6. Đàn bướm dập dờn quanh luống hoa & Đàn chim én lượn trên bầu trời cao
    if (this.wildlife) {
      this.wildlife.renderButterflies(ctx);
      this.wildlife.renderBirds(ctx);
    }

    ctx.restore();
  }

  renderRipples(ctx) {
    for (const r of this.clickRipples) {
      ctx.save();
      ctx.strokeStyle = 'rgba(245, 158, 11, ' + r.alpha + ')';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(r.x, r.y, r.radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }
  }

  renderCharacterChibi(ctx, char, isLocal = false, isNpc = false) {
    ctx.save();
    ctx.translate(char.x, char.y);

    const isGirl = char.character === 'girl';
    const isMoving = Boolean(char.moving);
    const pose = char.cheering ? 'cheer' : (isMoving ? 'walk' : 'idle');
    const dir = char.direction || 'down';
    const side = dir === 'left' || dir === 'right';

    if (dir === 'left') {
      ctx.scale(-1, 1);
    }

    const phase = char.animFrame || (performance.now() * 0.0125);
    const t = performance.now() / 1000;

    const hairStyle = typeof char.hairStyle === 'number'
      ? char.hairStyle
      : (HAIR_STYLE_MAP[char.hair] ?? (isGirl ? 4 : 0));
    const hairColor = typeof char.hairColor === 'number'
      ? char.hairColor
      : (typeof char.hairColor === 'string' ? Math.max(0, HAIR_COLORS_LIST.indexOf(char.hairColor)) : 0);
    const bagColor = char.bagColor || 'red';
    const shoeColor = char.shoeColor || 'white';
    const skin = char.skin || 'fair';
    const accessory = char.accessory || (isLocal ? this.player.accessory : 'none');
    const skinId = char.skinId || char.outfit || 'default-student';
    const outfitDef = getOutfitDefinition(skinId);
    const style = outfitDef ? {
      shirt: outfitDef.shirt,
      bottom: outfitDef.bottom,
      accessory: outfitDef.accessory,
      scarf: outfitDef.scarf
    } : (char.style || SKIN_STYLES[skinId] || SKIN_STYLES['default-student'] || { shirt: '#8fd3ff', bottom: '#2f4b9b', accessory: 'none' });

    const g = new CanvasGraphics(ctx);
    drawCharacter(g, {
      avatar: {
        character: isGirl ? 'girl' : 'boy',
        hairStyle,
        hairColor,
        bagColor,
        shoeColor,
        skin,
        accessory,
      },
      style,
      dir: side ? 'side' : dir,
      pose,
      phase,
      t,
    });

    ctx.restore();

    // Render name badge above head
    this.renderPlayerBadge(ctx, char, isLocal, isNpc);
  }

  renderPlayerBadge(ctx, char, isLocal = false, isNpc = false) {
    ctx.save();
    ctx.translate(char.x, char.y - 105);

    ctx.font = 'bold 12px "Nunito", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    const tagText = char.name;
    const tagWidth = ctx.measureText(tagText).width + 16;

    let bg = 'rgba(15, 23, 42, 0.8)';
    if (isLocal) {
      bg = 'rgba(2, 132, 199, 0.9)';
    } else if (isNpc) {
      if (char.role === 'teacher') bg = 'rgba(109, 40, 217, 0.92)';
      else if (char.role === 'guard') bg = 'rgba(30, 64, 175, 0.92)';
      else if (char.role === 'gardener') bg = 'rgba(21, 128, 61, 0.92)';
      else bg = 'rgba(22, 101, 52, 0.85)';
    }

    ctx.fillStyle = bg;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(-tagWidth / 2, -10, tagWidth, 20, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = isLocal ? '#fef08a' : '#ffffff';
    ctx.fillText(tagText, 0, 0);

    ctx.restore();
  }

  renderPet(ctx, x, y, petId, animFrame = 0) {
    if (!petId || petId === 'none') return;
    const kind = (petId === 'cat' ? 'dog' : petId);
    ctx.save();
    ctx.translate(x, y);

    // Subtle shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.2)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 13, 5, 0, 0, Math.PI * 2);
    ctx.fill();

    // Hopping bounce
    const hop = Math.abs(Math.sin(animFrame * 2)) * 4;
    ctx.translate(0, -hop);

    const g = new CanvasGraphics(ctx);
    drawPet(g, kind);

    ctx.restore();
  }

  getSkinColor(skinId) {
    const s = CUSTOMIZATION_OPTIONS.skins.find(item => item.id === skinId);
    return s ? s.color : '#ffd9b8';
  }

  renderSpeechBubbles(ctx) {
    const now = performance.now();

    for (const [entityId, bubble] of this.speechBubbles.entries()) {
      if (now > bubble.expireAt) {
        this.speechBubbles.delete(entityId);
        continue;
      }

      let target = null;
      if (entityId === this.player.id) {
        target = this.player;
      } else {
        const campusNpc = this.campusNpcs ? this.campusNpcs.find(n => n.id === entityId) : null;
        if (campusNpc) target = campusNpc;
        else {
          const npc = this.npcs.find(n => n.id === entityId);
          if (npc) target = npc;
          else target = this.remotePlayers.get(entityId);
        }
      }

      if (!target) continue;

      ctx.save();
      ctx.font = 'bold 12.5px "Nunito", sans-serif';
      const text = bubble.text;

      // Wrap text into multiple lines if longer than 220px
      const words = text.split(' ');
      const lines = [];
      let curLine = '';
      const maxLineW = 220;

      for (const w of words) {
        const test = curLine ? curLine + ' ' + w : w;
        if (ctx.measureText(test).width <= maxLineW) {
          curLine = test;
        } else {
          if (curLine) lines.push(curLine);
          curLine = w;
        }
      }
      if (curLine) lines.push(curLine);
      if (lines.length === 0) lines.push(text);

      let maxW = 60;
      for (const l of lines) {
        maxW = Math.max(maxW, ctx.measureText(l).width);
      }

      const bubbleWidth = maxW + 24;
      const lineHeight = 18;
      const bubbleHeight = 16 + lines.length * lineHeight;

      ctx.translate(target.x, target.y - 75);

      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = '#0284c7';
      ctx.lineWidth = 2.5;
      ctx.shadowColor = 'rgba(0,0,0,0.18)';
      ctx.shadowBlur = 8;
      ctx.beginPath();
      ctx.roundRect(-bubbleWidth / 2, -bubbleHeight, bubbleWidth, bubbleHeight, 12);
      ctx.fill();
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(-6, 0);
      ctx.lineTo(0, 8);
      ctx.lineTo(6, 0);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
      ctx.stroke();

      ctx.shadowBlur = 0;
      ctx.fillStyle = '#0f172a';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';

      const startY = -bubbleHeight + 12 + lineHeight / 2;
      for (let i = 0; i < lines.length; i++) {
        ctx.fillText(lines[i], 0, startY + i * lineHeight, bubbleWidth - 12);
      }

      ctx.restore();
    }
  }
}

if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
  window.addEventListener('DOMContentLoaded', () => {
    window.academyGame = new AcademyGame();
  });
}
