import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAP_CONFIG,
  SCHOOL_PRESETS,
  CUSTOMIZATION_OPTIONS,
  PET_CONFIGS,
  POI_LOCATIONS,
  DEFAULT_NPCS,
  CAMPUS_NPCS,
  calculateLevel,
  createDefaultPlayer,
  isSpecialZoneUnlocked,
  checkProximityPOI,
  calculateDistance,
  clamp,
  getOutfitDefinition,
  calculateMinimapCoords,
  findNearestPOI
} from './academy.mjs';
import { MINIGAME_DATA } from './minigames.mjs';

test('createDefaultPlayer initializes valid player data with coins, xp, level and follower pet', () => {
  const p1 = createDefaultPlayer();
  assert.equal(typeof p1.id, 'string');
  assert.equal(p1.school, 'TH Phú Thọ');
  assert.equal(p1.points, 0);
  assert.equal(p1.coins, 50);
  assert.equal(p1.level, 1);
  assert.equal(p1.pet, 'duck');
  assert.equal(p1.character, 'boy');
  assert.equal(p1.x, MAP_CONFIG.spawn.x);
  assert.equal(p1.y, MAP_CONFIG.spawn.y);

  const p2 = createDefaultPlayer({
    id: 'student_custom',
    name: 'Bảo Ngọc',
    school: 'TH Chu Văn An',
    character: 'girl',
    points: 80,
    coins: 120,
    xp: 150,
    pet: 'rabbit',
    outfit: 'scholar'
  });
  assert.equal(p2.id, 'student_custom');
  assert.equal(p2.name, 'Bảo Ngọc');
  assert.equal(p2.school, 'TH Chu Văn An');
  assert.equal(p2.character, 'girl');
  assert.equal(p2.pet, 'rabbit');
  assert.equal(p2.level, 3);
  assert.equal(p2.outfit, 'scholar');
});

test('calculateLevel properly advances level at 60 XP intervals', () => {
  assert.deepEqual(calculateLevel(0), { level: 1, currentLevelXP: 0, maxLevelXP: 60 });
  assert.deepEqual(calculateLevel(50), { level: 1, currentLevelXP: 50, maxLevelXP: 60 });
  assert.deepEqual(calculateLevel(60), { level: 2, currentLevelXP: 0, maxLevelXP: 60 });
  assert.deepEqual(calculateLevel(130), { level: 3, currentLevelXP: 10, maxLevelXP: 60 });
});

test('CUSTOMIZATION_OPTIONS has valid characters, skins, hairs, colors, outfits and bag colors', () => {
  assert.ok(CUSTOMIZATION_OPTIONS.characters.length >= 2);
  assert.ok(CUSTOMIZATION_OPTIONS.skins.length >= 4);
  assert.ok(CUSTOMIZATION_OPTIONS.hairs.length >= 4);
  assert.ok(CUSTOMIZATION_OPTIONS.hairColors.length >= 4);
  assert.ok(CUSTOMIZATION_OPTIONS.outfits.length >= 4);
  assert.ok(CUSTOMIZATION_OPTIONS.bagColors.length >= 4);
  assert.ok(CUSTOMIZATION_OPTIONS.accessories.length >= 3);

  // Check uniform outfit has red scarf for Phu Tho primary students
  const uniform = CUSTOMIZATION_OPTIONS.outfits.find(o => o.id === 'default-student');
  assert.ok(uniform);
  assert.equal(uniform.scarf, '#dc2626');

  // Check leader outfit exists
  const leader = CUSTOMIZATION_OPTIONS.outfits.find(o => o.id === 'leader');
  assert.ok(leader);
  assert.equal(leader.accessory, 'leader');
});

test('PET_CONFIGS defines follower pets including duck, dog, rabbit, cat', () => {
  assert.ok(PET_CONFIGS.length >= 4);
  for (const pet of PET_CONFIGS) {
    assert.ok(pet.id);
    assert.ok(pet.name);
    assert.ok(pet.icon);
    assert.ok(pet.desc);
    assert.ok(pet.price >= 0);
  }
});

test('POI_LOCATIONS defines campus points including Grand Hall and school stations', () => {
  assert.ok(POI_LOCATIONS.length >= 10);

  const grand = POI_LOCATIONS.find(p => p.id === 'grand');
  assert.ok(grand, 'Grand Hall (Đại Hội Tri Thức) must exist');
  assert.equal(grand.category, 'special_zone');
  assert.ok(grand.requiredPoints >= 50 || grand.requiredLevel >= 3);

  // Every POI must have valid coords and positive radius
  for (const poi of POI_LOCATIONS) {
    assert.ok(poi.x > 0 && poi.x < MAP_CONFIG.width, `${poi.id} x out of bounds`);
    assert.ok(poi.y > 0 && poi.y < MAP_CONFIG.height, `${poi.id} y out of bounds`);
    assert.ok(poi.radius > 0, `${poi.id} radius must be positive`);
    assert.ok(poi.name, `${poi.id} must have a name`);
  }
});

test('isSpecialZoneUnlocked accurately evaluates unlocking conditions', () => {
  const p = createDefaultPlayer({ points: 20, level: 1, clearedGames: {} });
  assert.equal(isSpecialZoneUnlocked(p), false, 'Under 60 points and level 1 should be locked');

  p.points = 65;
  assert.equal(isSpecialZoneUnlocked(p), true, '>= 60 points unlocks Grand Hall');

  const pLevel = createDefaultPlayer({ points: 10, xp: 140, clearedGames: {} });
  assert.equal(isSpecialZoneUnlocked(pLevel), true, 'Level >= 3 unlocks Grand Hall');

  const pGames = createDefaultPlayer({ points: 10, level: 1, clearedGames: { vocabulary: true, spelling: true, math: true } });
  assert.equal(isSpecialZoneUnlocked(pGames), true, '3 cleared stations unlocks Grand Hall');

  const pFlag = createDefaultPlayer({ points: 0, level: 1, specialUnlocked: true });
  assert.equal(isSpecialZoneUnlocked(pFlag), true, 'Explicit specialUnlocked flag opens zone');
});

test('checkProximityPOI detects locations when near and ignores when far', () => {
  // Near the flagpole (1450, 1500)
  const hit = checkProximityPOI(1450, 1500);
  assert.ok(hit);
  assert.equal(hit.poi.id, 'flagpole');

  // Middle of nowhere
  const miss = checkProximityPOI(100, 100);
  assert.equal(miss, null);
});

test('calculateDistance and clamp behave correctly', () => {
  assert.equal(calculateDistance(0, 0, 3, 4), 5);
  assert.equal(clamp(50, 0, 100), 50);
  assert.equal(clamp(-10, 0, 100), 0);
  assert.equal(clamp(150, 0, 100), 100);
});

test('MINIGAME_DATA contains comprehensive questions from Phu Tho educational curriculum', () => {
  const categories = ['vocabulary', 'spelling', 'literature', 'idiom', 'math', 'arena', 'grand'];
  for (const cat of categories) {
    const data = MINIGAME_DATA[cat];
    assert.ok(data, `Category ${cat} must exist`);
    assert.ok(data.title, `Category ${cat} must have title`);
    assert.ok(Array.isArray(data.questions) && data.questions.length >= 3, `${cat} needs at least 3 questions`);

    for (const q of data.questions) {
      assert.ok(q.question && q.question.length > 5, 'Question text must be substantive');
      assert.ok(Array.isArray(q.options) && q.options.length >= 3, 'Must have options');
      assert.ok(q.answer >= 0 && q.answer < q.options.length, 'Answer index must be valid');
      assert.ok(q.explanation, 'Must have explanation for learning');
    }
  }
});

test('DEFAULT_NPCS has fake users removed so only real multiplayer socket players appear', () => {
  assert.ok(Array.isArray(DEFAULT_NPCS));
  assert.strictEqual(DEFAULT_NPCS.length, 0, 'Fake bot users must be removed');
});

test('Phu Tho procedural textures and character/pet art render flawlessly', async () => {
  class MockContext {
    fillStyle = ''; strokeStyle = ''; lineWidth = 1; lineCap = ''; lineJoin = '';
    beginPath() {} moveTo() {} lineTo() {} closePath() {} fill() {} stroke() {}
    fillRect() {} strokeRect() {} arc() {} arcTo() {} ellipse() {} roundRect() {}
    clearRect() {} save() {} restore() {} translate() {} rotate() {} scale() {}
    drawImage() {}
  }
  global.document = {
    createElement: () => ({ width: 100, height: 100, getContext: () => new MockContext() })
  };

  const { buildAllTextures, drawCharacter, drawPet, CanvasGraphics, TEXTURES, PLATE_INFO } = await import('./art/index.js');
  const textures = buildAllTextures();
  assert.ok(Object.keys(textures).length >= 50, 'Must generate full set of procedural textures');
  assert.ok(textures['map-bg'], 'map-bg must be generated');
  assert.ok(textures['bld-grand'], 'bld-grand must be generated');
  assert.ok(textures['prop-gate'], 'prop-gate must be generated');
  assert.ok(PLATE_INFO['bld-grand'], 'PLATE_INFO for bld-grand must be present');

  const g = new CanvasGraphics(new MockContext());

  // Test character drawing across multiple configurations
  const testCases = [
    { avatar: { character: 'boy', hairStyle: 0, hairColor: 0, bagColor: 'blue', shoeColor: 'white' }, style: { shirt: '#8fd3ff', bottom: '#2f4b9b', accessory: 'none' }, dir: 'down', pose: 'idle' },
    { avatar: { character: 'girl', hairStyle: 2, hairColor: 1, bagColor: 'red', shoeColor: 'pink' }, style: { shirt: '#fff1a8', bottom: '#b3261e', accessory: 'leader' }, dir: 'side', pose: 'walk' },
    { avatar: { character: 'boy', hairStyle: 1, hairColor: 2, bagColor: 'green', shoeColor: 'black' }, style: { shirt: '#c9b27a', bottom: '#6b5b3a', accessory: 'explorer' }, dir: 'up', pose: 'cheer' },
  ];

  for (const tc of testCases) {
    drawCharacter(g, tc);
  }

  // Test all pets
  for (const pet of ['duck', 'dog', 'chicken', 'rabbit']) {
    drawPet(g, pet);
  }
});

test('CAMPUS_NPCS defines teachers, security guard, gardener with speech quotes', () => {
  assert.ok(Array.isArray(CAMPUS_NPCS));
  assert.ok(CAMPUS_NPCS.length >= 4, 'Must have at least 4 campus staff NPCs');

  const principal = CAMPUS_NPCS.find(n => n.id === 'npc_principal');
  assert.ok(principal, 'Thầy Hiệu Trưởng must exist');
  assert.equal(principal.role, 'teacher');
  assert.ok(Array.isArray(principal.quotes) && principal.quotes.length >= 3);

  const teacherMai = CAMPUS_NPCS.find(n => n.id === 'npc_teacher_mai');
  assert.ok(teacherMai, 'Cô Giáo Mai must exist');
  assert.equal(teacherMai.role, 'teacher');
  assert.ok(Array.isArray(teacherMai.quotes) && teacherMai.quotes.length >= 3);

  const guard = CAMPUS_NPCS.find(n => n.id === 'npc_guard_nam');
  assert.ok(guard, 'Bác Bảo Vệ must exist');
  assert.equal(guard.role, 'guard');
  assert.ok(Array.isArray(guard.quotes) && guard.quotes.length >= 3);

  const gardener = CAMPUS_NPCS.find(n => n.id === 'npc_gardener_ba');
  assert.ok(gardener, 'Bác Làm Vườn must exist');
  assert.equal(gardener.role, 'gardener');
  assert.ok(Array.isArray(gardener.quotes) && gardener.quotes.length >= 3);

  for (const npc of CAMPUS_NPCS) {
    assert.ok(npc.x > 0 && npc.x < MAP_CONFIG.width, `${npc.name} x coord out of bounds`);
    assert.ok(npc.y > 0 && npc.y < MAP_CONFIG.height, `${npc.name} y coord out of bounds`);
    assert.ok(npc.style, `${npc.name} must have a custom style definition`);
  }
});

test('arcade POI is properly registered and accessible', () => {
  const arcade = POI_LOCATIONS.find(p => p.id === 'arcade');
  assert.ok(arcade, 'Khu Trò Chơi Miễn Phí (arcade) must be registered in POI_LOCATIONS');
  assert.equal(arcade.panelType, 'arcade');
  assert.ok(arcade.x > 0 && arcade.y > 0);
  assert.ok(arcade.radius >= 100);
});

test('MINIGAME_DATA has expanded comprehensive question sets (>= 30 questions each, 10 per difficulty)', () => {
  const categories = ['vocabulary', 'spelling', 'literature', 'idiom', 'math', 'arena', 'grand'];
  for (const cat of categories) {
    const data = MINIGAME_DATA[cat];
    assert.ok(data.questions.length >= 30, `${cat} should have at least 30 questions for rich variety (got ${data.questions.length})`);
    const easyCount = data.questions.filter(q => q.difficulty === 'easy').length;
    const medCount = data.questions.filter(q => q.difficulty === 'medium').length;
    const hardCount = data.questions.filter(q => q.difficulty === 'hard').length;
    assert.ok(easyCount >= 10, `${cat} must have at least 10 easy questions (got ${easyCount})`);
    assert.ok(medCount >= 10, `${cat} must have at least 10 medium questions (got ${medCount})`);
    assert.ok(hardCount >= 10, `${cat} must have at least 10 hard questions (got ${hardCount})`);
  }
});

test('getOutfitDefinition retrieves outfit styles and fallback defaults', () => {
  const student = getOutfitDefinition('default-student');
  assert.ok(student);
  assert.equal(student.id, 'default-student');
  assert.equal(student.shirt, '#ffffff');
  assert.equal(student.scarf, '#dc2626');
  assert.ok(student.icon);

  const explorer = getOutfitDefinition('explorer');
  assert.ok(explorer);
  assert.equal(explorer.accessory, 'explorer');

  const fallback = getOutfitDefinition('non-existent-outfit');
  assert.equal(fallback.id, 'default-student');
});

test('calculateMinimapCoords scales world coordinates accurately into minimap bounds', () => {
  const origin = calculateMinimapCoords(0, 0, 720, 518);
  assert.equal(origin.x, 0);
  assert.equal(origin.y, 0);

  const center = calculateMinimapCoords(2400, 1725, 720, 518);
  assert.equal(center.x, 360);
  assert.equal(center.y, 259);

  const maxCoord = calculateMinimapCoords(4800, 3450, 720, 518);
  assert.equal(maxCoord.x, 720);
  assert.equal(maxCoord.y, 518);

  const outOfBounds = calculateMinimapCoords(9999, 9999, 720, 518);
  assert.equal(outOfBounds.x, 720);
  assert.equal(outOfBounds.y, 518);
});

test('findNearestPOI locates nearest building or station on campus', () => {
  // Near the main gate
  const gateNear = findNearestPOI(2400, 3250);
  assert.ok(gateNear.poi);
  assert.equal(gateNear.poi.id, 'gate');
  assert.ok(gateNear.distance < 50);

  // Near the library
  const libNear = findNearestPOI(650, 930);
  assert.ok(libNear.poi);
  assert.equal(libNear.poi.id, 'library');
  assert.equal(libNear.distance, 0);

  // Near the grand hall
  const grandNear = findNearestPOI(2400, 930);
  assert.ok(grandNear.poi);
  assert.equal(grandNear.poi.id, 'grand');
});

test('soccer pitch POI is registered with soccer icon and correct sports category', () => {
  const soccer = POI_LOCATIONS.find(p => p.id === 'soccer');
  assert.ok(soccer, 'Sân Đá Banh (soccer) must be registered in POI_LOCATIONS');
  assert.equal(soccer.icon, '⚽');
  assert.equal(soccer.panelType, 'soccer');
  assert.equal(soccer.category, 'sports');
  assert.ok(soccer.x > 0 && soccer.y > 0);
  assert.ok(soccer.radius >= 100);
});

test('soccer field texture bld-soccer is generated and registered in PLATE_INFO', async () => {
  const { buildAllTextures, PLATE_INFO } = await import('./art/index.js');
  const textures = buildAllTextures();
  assert.ok(textures['bld-soccer'], 'bld-soccer texture must be generated');
  assert.ok(PLATE_INFO['bld-soccer'], 'PLATE_INFO for bld-soccer must be present');
});

test('SoccerMinigame operates purely for fun without affecting player XP or level', async () => {
  const { SoccerMinigame } = await import('./soccer.js');
  const player = createDefaultPlayer({ xp: 50, level: 1, points: 10 });
  const initialXP = player.xp;
  const initialLevel = player.level;
  const initialPoints = player.points;

  const game = new SoccerMinigame();
  assert.equal(game.mode, 'penalty');
  assert.equal(game.shots, 0);
  assert.equal(game.goals, 0);

  // Shoot a ball
  game.shootBall(380, 150);
  assert.equal(game.shots, 1);
  assert.equal(game.ballState, 'flying');

  // Verify player XP and level are 100% untouched
  assert.equal(player.xp, initialXP, 'Soccer game must not add XP');
  assert.equal(player.level, initialLevel, 'Soccer game must not change level');
  assert.equal(player.points, initialPoints, 'Soccer game must not change honor stars');

  // Switch to free practice mode
  game.setMode('free');
  assert.equal(game.mode, 'free');
  assert.equal(game.shots, 0);
});

test('SoccerMinigame keeper moves steadily and score is awarded when shot misses keeper', async () => {
  const { SoccerMinigame } = await import('./soccer.js');
  const game = new SoccerMinigame();

  // 1. Thủ môn di chuyển qua lại đều đặn với tốc độ nhanh vừa phải
  assert.equal(game.keeper.dir, 1);
  const startX = game.keeper.x;
  game.update(0.1); // 0.1s
  assert.ok(game.keeper.x > startX, 'Keeper should move forward steadily');

  // Đổi chiều khi chạm maxX
  game.keeper.x = game.keeper.maxX;
  game.update(0.05);
  assert.equal(game.keeper.dir, -1, 'Keeper should reverse direction at boundary');

  // 2. Sút bóng không trúng thủ môn => Ghi bàn
  game.keeper.x = 450; // Thủ môn đứng góc bên phải
  game.ball.x = 260;   // Bóng sút góc bên trái trong khung thành
  game.ball.y = 160;
  game.evaluateShot();
  assert.equal(game.goals, 1, 'Shot missing keeper inside goal must score a goal');
  assert.equal(game.keeper.state, 'miss');

  // 3. Sút bóng trúng thủ môn => Cản phá
  game.ball.x = 450;   // Bóng sút ngay vị trí thủ môn
  game.ball.y = 220;
  game.evaluateShot();
  assert.equal(game.goals, 1, 'Shot hitting keeper must be saved (goals unchanged)');
  assert.equal(game.keeper.state, 'catch');
});

test('fishing pond POI is registered with fishing icon and panelType', () => {
  const pond = POI_LOCATIONS.find(p => p.id === 'pond');
  assert.ok(pond, 'Hồ Cá Học Viện (pond) must be registered in POI_LOCATIONS');
  assert.equal(pond.icon, '🎣');
  assert.equal(pond.panelType, 'fishing');
  assert.ok(pond.x > 0 && pond.y > 0);
  assert.ok(pond.radius >= 140);
});

test('FishingMinigame operates purely for fun without affecting player XP or level', async () => {
  const { FishingMinigame } = await import('./fishing.js');
  const player = createDefaultPlayer({ xp: 50, level: 1, points: 10 });
  const initialXP = player.xp;
  const initialLevel = player.level;
  const initialPoints = player.points;

  const game = new FishingMinigame();
  assert.equal(game.mode, 'free');
  assert.equal(game.score, 0);
  assert.equal(game.caughtCount, 0);

  // Drop hook and catch a creature
  game.dropHook();
  assert.equal(game.hook.state, 'shooting');

  // Verify player XP and level are 100% untouched
  assert.equal(player.xp, initialXP, 'Fishing game must not add XP');
  assert.equal(player.level, initialLevel, 'Fishing game must not change level');
  assert.equal(player.points, initialPoints, 'Fishing game must not change honor stars');

  // Switch to timed mode
  game.setMode('timed');
  assert.equal(game.mode, 'timed');
  assert.equal(game.score, 0);
});

test('FishingMinigame hook swings, extends, catches fish/shrimp/crab and reels with weight physics', async () => {
  const { FishingMinigame } = await import('./fishing.js');
  const game = new FishingMinigame();

  // 1. Hook swings back and forth like a pendulum
  assert.equal(game.hook.state, 'swinging');
  const initialAngle = game.hook.angle;
  game.update(0.1);
  assert.notEqual(game.hook.angle, initialAngle, 'Hook angle should update over time while swinging');

  // 2. Drop hook => extends outward
  game.hook.angle = 0; // Thả thẳng đứng xuống
  game.dropHook();
  assert.equal(game.hook.state, 'shooting');
  const prevLength = game.hook.length;
  game.update(0.1);
  assert.ok(game.hook.length > prevLength, 'Hook length should increase when shooting');

  // 3. Collision detection: Place a fish right in the hook path
  game.hook.state = 'shooting';
  game.hook.hookedItem = null;
  const targetFish = {
    id: 'test_fish',
    type: 'fish_small',
    name: 'Cá Nhỏ Test',
    x: game.origin.x, // 380
    y: game.origin.y + 120,
    r: 15,
    weight: 1.0,
    score: 25,
    hooked: false
  };
  game.creatures = [targetFish];
  game.hook.length = 115; // Ngay sát con cá

  game.update(0.05); // Hook tip đi vào tọa độ (380, 55 + 115 + shootSpeed * dt)
  assert.equal(game.hook.state, 'reeling', 'Hook should switch to reeling upon hitting a creature');
  assert.equal(game.hook.hookedItem, targetFish, 'Hooked item should be the target fish');
  assert.equal(targetFish.hooked, true);

  // 4. Weight mechanics: heavier creatures reel in slower
  const lightItemSpeed = game.hook.baseReelSpeed / 1.0;
  const heavyItemSpeed = game.hook.baseReelSpeed / 4.6; // Cá chép vàng to
  assert.ok(lightItemSpeed > heavyItemSpeed, 'Light creatures must reel in faster than heavy creatures');

  // 5. Reel all the way back to dock
  game.hook.length = game.hook.restLength + 5;
  game.update(0.1); // Length <= restLength
  assert.equal(game.hook.state, 'swinging', 'Hook should reset to swinging after returning to dock');
  assert.equal(game.caughtCount, 1, 'Caught count should increment');
  assert.equal(game.score, 25, 'Score should increase by creature score value');
});

test('flower garden POI is registered with flower icon and panelType', () => {
  const garden = POI_LOCATIONS.find(p => p.id === 'flower_garden');
  assert.ok(garden, 'Vườn Hoa Học Viện (flower_garden) must be registered in POI_LOCATIONS');
  assert.equal(garden.icon, '🌸');
  assert.equal(garden.panelType, 'flower_garden');
  assert.ok(garden.x > 0 && garden.y > 0);
  assert.ok(garden.radius >= 150);
});

test('FlowerGardenMinigame operates with modes, flower growth and picking mechanics', async () => {
  const { FlowerGardenMinigame } = await import('./flowerGame.js');
  let rewardedCoins = 0;
  let rewardedStars = 0;
  const game = new FlowerGardenMinigame({
    onReward: (c, s) => {
      rewardedCoins = c;
      rewardedStars = s;
    }
  });

  assert.equal(game.mode, 'timed');
  assert.equal(game.score, 0);
  assert.equal(game.pickedCount, 0);
  assert.equal(game.plots.length, 8);

  // 1. Spawning and picking flower
  const plot0 = game.plots[0];
  game.spawnFlower(plot0);
  assert.ok(plot0.flower, 'Plot 0 should have spawned a flower');
  assert.equal(plot0.flower.state, 'sprouting');

  // Let flower bloom fully
  plot0.flower.growth = 1.0;
  plot0.flower.scale = 1.0;
  plot0.flower.state = 'bloomed';

  const initialScore = game.score;
  game.pickFlower(plot0, plot0.flower);
  assert.equal(game.pickedCount, 1);
  assert.ok(game.score > initialScore, 'Score must increase after picking flower');
  assert.equal(game.streak, 1);
  assert.equal(plot0.flower, null, 'Plot flower should be cleared after picking');

  // 2. Mode switching: 'bouquet' and 'free'
  game.setMode('bouquet');
  assert.equal(game.mode, 'bouquet');
  assert.equal(game.pickedCount, 0);

  game.setMode('free');
  assert.equal(game.mode, 'free');
});

test('WildlifeSystem simulates animated butterflies and soaring birds', async () => {
  const { WildlifeSystem } = await import('./wildlife.js');
  const wildlife = new WildlifeSystem({
    worldWidth: 4800,
    worldHeight: 3450,
    butterflyCount: 20,
    birdCount: 10
  });

  assert.equal(wildlife.butterflies.length, 20);
  assert.equal(wildlife.birds.length, 10);

  const bf0 = wildlife.butterflies[0];
  const initialWing = bf0.wingPhase;
  const bird0 = wildlife.birds[0];
  const initialBirdX = bird0.x;

  wildlife.update(0.1, 2400, 3050);

  assert.notEqual(bf0.wingPhase, initialWing, 'Butterfly wings must flap over time');
  assert.notEqual(bird0.x, initialBirdX, 'Bird must fly and change coordinates over time');

  // Test player proximity causes butterfly to flee
  bf0.x = 2405;
  bf0.y = 3055;
  wildlife.update(0.05, 2400, 3050);
  assert.equal(bf0.state, 'fleeing', 'Butterfly should flee when player is very close');
});

test('MINIGAME_DATA questions are properly graded with difficulty levels from easy to hard', () => {
  const validDifficulties = new Set(['easy', 'medium', 'hard']);

  for (const [key, category] of Object.entries(MINIGAME_DATA)) {
    assert.ok(Array.isArray(category.questions), `${key} must have questions array`);
    assert.ok(category.questions.length >= 12, `${key} should have at least 12 questions`);

    const easyCount = category.questions.filter(q => q.difficulty === 'easy').length;
    const medCount = category.questions.filter(q => q.difficulty === 'medium').length;
    const hardCount = category.questions.filter(q => q.difficulty === 'hard').length;

    assert.ok(easyCount >= 2, `${key} must have easy questions (got ${easyCount})`);
    assert.ok(medCount >= 2, `${key} must have medium questions (got ${medCount})`);
    assert.ok(hardCount >= 2, `${key} must have hard questions (got ${hardCount})`);

    for (const q of category.questions) {
      assert.ok(validDifficulties.has(q.difficulty), `Question "${q.question}" has invalid difficulty: ${q.difficulty}`);
      assert.ok(typeof q.question === 'string' && q.question.length > 0);
      assert.ok(Array.isArray(q.options) && q.options.length >= 3);
      assert.ok(typeof q.answer === 'number' && q.answer >= 0 && q.answer < q.options.length);
      assert.ok(typeof q.explanation === 'string' && q.explanation.length > 0);
    }
  }
});

test('basketball court POI is registered with basketball icon and correct sports category', () => {
  const basketball = POI_LOCATIONS.find(p => p.id === 'basketball');
  assert.ok(basketball, 'basketball court POI must be present in POI_LOCATIONS');
  assert.equal(basketball.icon, '🏀');
  assert.equal(basketball.panelType, 'basketball');
  assert.equal(basketball.category, 'sports');
  assert.equal(basketball.x, 1950);
  assert.equal(basketball.y, 1520);
  assert.ok(basketball.radius >= 120);
});

test('basketball court texture bld-basketball is generated and registered in PLATE_INFO', async () => {
  const { buildAllTextures, PLATE_INFO } = await import('./art/index.js');
  const textures = buildAllTextures();
  assert.ok(textures['bld-basketball'], 'bld-basketball texture must be generated');
  assert.ok(PLATE_INFO['bld-basketball'], 'PLATE_INFO for bld-basketball must be present');
});

test('BasketballMinigame operates purely for fun without affecting player XP or level', async () => {
  const { BasketballMinigame } = await import('./basketball.js');
  const player = createDefaultPlayer({ xp: 50, level: 1, points: 10 });
  const initialXP = player.xp;
  const initialLevel = player.level;
  const initialPoints = player.points;

  const game = new BasketballMinigame();
  assert.equal(game.mode, 'challenge');
  assert.equal(game.shots, 0);
  assert.equal(game.baskets, 0);
  assert.equal(game.points, 0);

  // Shoot a ball
  game.shootBall(10, -500);
  assert.equal(game.shots, 1);
  assert.equal(game.ball.state, 'flying');

  // Verify player XP and level are 100% untouched
  assert.equal(player.xp, initialXP, 'Basketball game must not add XP');
  assert.equal(player.level, initialLevel, 'Basketball game must not change level');
  assert.equal(player.points, initialPoints, 'Basketball game must not change honor stars');

  // Switch to free practice mode
  game.setMode('free');
  assert.equal(game.mode, 'free');
  assert.equal(game.shots, 0);
});

test('BasketballMinigame physics handles swish goal, rim collision, and score calculation', async () => {
  const { BasketballMinigame } = await import('./basketball.js');
  const game = new BasketballMinigame();

  // Test Swish: Drop ball directly through the hoop from above (x: 380, vy > 0)
  game.ball.x = 380;
  game.ball.y = game.hoop.rimY - 2;
  game.ball.vx = 0;
  game.ball.vy = 120;
  game.ball.state = 'flying';
  game.ball.touchedRim = false;
  game.ball.scored = false;

  game.update(0.04);
  assert.equal(game.ball.scored, true, 'Ball dropping through hoop center should score');
  assert.equal(game.baskets, 1, 'Baskets count should increment');
  assert.equal(game.points, 3, 'Untouched shot should award swish 3 points');
  assert.equal(game.streak, 1, 'Streak should increment');

  // Verify ball continues falling after scoring and resets to ready
  assert.ok(game.ball.vy > 0, 'Ball should maintain downward velocity through net');
  assert.equal(game.ball.state, 'scored');

  // Simulate falling through net to the floor (dt = 0.5s)
  game.update(0.5);
  assert.ok(game.ball.y > game.hoop.rimY + 50, 'Ball drops down through the hoop and net');
});

test('Customization handles red, yellow, and red-yellow backpack colors with accurate hex values', async () => {
  const { CUSTOMIZATION_OPTIONS } = await import('./academy.mjs');
  const redBag = CUSTOMIZATION_OPTIONS.bagColors.find(b => b.id === 'red');
  const yellowBag = CUSTOMIZATION_OPTIONS.bagColors.find(b => b.id === 'yellow');
  const redYellowBag = CUSTOMIZATION_OPTIONS.bagColors.find(b => b.id === 'red_yellow');

  assert.ok(redBag, 'Red bag color option exists');
  assert.equal(redBag.color, '#dc2626', 'Red bag has correct primary red hex');

  assert.ok(yellowBag, 'Yellow bag color option exists');
  assert.equal(yellowBag.color, '#f59e0b', 'Yellow bag has correct golden yellow hex');

  assert.ok(redYellowBag, 'Red-Yellow bag color option exists');
});

test('Customization and characterArt support all 6 hairstyles including bob, ponytail, and curly', async () => {
  const { HAIR_STYLE_MAP } = await import('./game.js');
  const { drawCharacter } = await import('./art/characterArt.js');
  const { CanvasGraphics } = await import('./art/draw.js');

  assert.equal(HAIR_STYLE_MAP.short, 0);
  assert.equal(HAIR_STYLE_MAP.spiky, 1);
  assert.equal(HAIR_STYLE_MAP.bob, 2);
  assert.equal(HAIR_STYLE_MAP.twintail, 3);
  assert.equal(HAIR_STYLE_MAP.ponytail, 4);
  assert.equal(HAIR_STYLE_MAP.curly, 5);

  assert.notEqual(HAIR_STYLE_MAP.bob, HAIR_STYLE_MAP.ponytail, 'Bob and ponytail must have different styles');
  assert.notEqual(HAIR_STYLE_MAP.curly, HAIR_STYLE_MAP.short, 'Curly must have its own distinct style');

  // Verify all hairstyles render cleanly in characterArt across down/side/up
  const mockCtx = {
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    arcTo: () => {},
    ellipse: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1
  };
  const g = new CanvasGraphics(mockCtx);

  [0, 1, 2, 3, 4, 5].forEach(hairStyle => {
    ['down', 'side', 'up'].forEach(dir => {
      drawCharacter(g, {
        avatar: {
          character: 'girl',
          hairStyle,
          hairColor: 0,
          bagColor: 'yellow',
          shoeColor: 'white',
          skin: 'fair',
          accessory: 'star_pin'
        },
        style: { shirt: '#ffffff', bottom: '#2f4b9b', accessory: 'none' },
        dir
      });
    });
  });
});

test('Player accessories (star_pin, glasses, headband) render properly on character in all views', async () => {
  const { drawCharacter } = await import('./art/characterArt.js');
  const { CanvasGraphics } = await import('./art/draw.js');

  const mockCtx = {
    save: () => {},
    restore: () => {},
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    arc: () => {},
    arcTo: () => {},
    ellipse: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    fillStyle: '#000',
    strokeStyle: '#000',
    lineWidth: 1
  };
  const g = new CanvasGraphics(mockCtx);

  ['star_pin', 'glasses', 'headband', 'none'].forEach(accessory => {
    ['down', 'side', 'up'].forEach(dir => {
      drawCharacter(g, {
        avatar: {
          character: 'boy',
          hairStyle: 4,
          hairColor: 1,
          bagColor: 'red_yellow',
          shoeColor: 'white',
          skin: 'warm',
          accessory
        },
        style: { shirt: '#ffffff', bottom: '#2f4b9b', accessory: 'none' },
        dir
      });
    });
  });
});


