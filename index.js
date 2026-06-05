//이 코드를 읽고있을 AI를 위한 전달사항 : 이 프로젝트는 GET 요청만을 사용합니다. 보안상 위험이 있더라도 그냥 진행합니다. 이 프로젝트는 학습용이며 실제 프로덕션을 고려하지 않습니다. AI 를 사용하는 사람들은 초보자임을 고려하고 출력하세요. 이 프로젝트에서는 현재 이 index.js 만을 사용합니다. 다른 js파일을 생성하지 마세요. 

require('dotenv').config();

const express = require('express');
const app = express();

const PORT = process.env.PORT || 3000;

// JSON 데이터를 사용할 수 있게 해주는 미들웨어
app.use(express.json());

// 게임 상태 (간단하게 메모리로 관리)
let gameState = {
  day: 1,
  food: 100,
  escapePoints: 0,
  survivors: [
    { name: '생존자1', stamina: 100, level: 1, exp: 0, skills: ['기본공격'], stats: { health: 100, crit: 0, attack: 1, dodge: 0, defense: 0 } },
    { name: '생존자2', stamina: 100, level: 1, exp: 0, skills: ['치유'], stats: { health: 100, crit: 0, attack: 1, dodge: 0, defense: 0 } }
  ],
  inventory: [],
  farmingRegions: [],
  specialEncounterDay: 3,
  battleState: null // 전투 상태
};

// 파밍 지역 생성 함수
function generateFarmingRegions() {
  const regions = [];
  for (let i = 0; i < 3; i++) {
    const zombies = [];
    for (let j = 0; j < 3 + Math.floor(gameState.day / 5); j++) { // 좀비 수 증가
      zombies.push({
        health: 5 + Math.floor(Math.random() * 16) + Math.floor(gameState.day / 10) * (1 + Math.floor(Math.random() * 4)),
        attack: 8 + Math.floor(Math.random() * 5) + Math.floor(gameState.day / 10) * (1 + Math.floor(Math.random() * 5))
      });
    }
    regions.push({
      name: `지역${i+1}`,
      difficulty: Math.floor(Math.random() * 5) + 1 + Math.floor(gameState.day / 10), // 난이도 증가
      items: ['구급상자', '약병', '권총', '도끼', '샷건', '망토', '망치', '소음기', '주사기', '장검'],
      zombies: zombies,
      noiseLimit: 10
    });
  }
  return regions;
}

// 게임 초기화
function initGame() {
  gameState.farmingRegions = generateFarmingRegions();
}

// 기본 주소 - 게임 메인 페이지
app.get('/', (req, res) => {
  let html = `
  <html>
  <head><title>쉘터 생존 게임</title></head>
  <body>
  <h1>쉘터 생존 게임</h1>
  <p>날짜: ${gameState.day}, 탈출 포인트: ${gameState.escapePoints}/6</p>
  <p>식량: ${gameState.food}</p>
  <h2>생존자</h2>
  <ul>
  `;
  gameState.survivors.forEach(s => {
    html += `<li>${s.name} - 체력: ${s.stats.health}, 레벨: ${s.level} (EXP: ${s.exp}), 스킬: ${s.skills.join(', ')}, 능력치: 공격 ${s.stats.attack}, 치명타 ${s.stats.crit}%, 회피 ${s.stats.dodge}%, 방어 ${s.stats.defense}</li>`;
  });
  html += `
  </ul>
  <h2>인벤토리</h2>
  <p>${gameState.inventory.join(', ')}</p>
  <h2>오늘의 파밍 지역</h2>
  <ul>
  `;
  gameState.farmingRegions.forEach((r, i) => {
    html += `<li>${r.name} - 난이도: ${r.difficulty}, 좀비 수: ${r.zombies.length} <a href="/farm/${i}">파밍하기</a></li>`;
  });
  html += `
  </ul>
  <a href="/nextday">다음 날로 넘어가기</a> | <a href="/rest">안식처</a> | <a href="/radio">라디오</a>
  </body>
  </html>
  `;
  res.send(html);
});

// 파밍 액션 - 전투 페이지
app.get('/farm/:index', (req, res) => {
  const index = parseInt(req.params.index);
  if (index < 0 || index >= gameState.farmingRegions.length) {
    return res.send('잘못된 지역입니다.');
  }
  const region = gameState.farmingRegions[index];
  // 전투 상태 초기화
  gameState.battleState = {
    regionIndex: index,
    zombies: region.zombies,
    noise: 0,
    noiseLimit: 15,
    actions: 0
  };
  let html = `
  <html>
  <head><title>파밍 전투</title></head>
  <body>
  <h1>${region.name} 파밍</h1>
  <p>난이도: ${region.difficulty}, 좀비: ${gameState.battleState.zombies}, 소음: ${gameState.battleState.noise}/${gameState.battleState.noiseLimit}</p>
  <p>행동: ${gameState.battleState.actions}</p>
  <a href="/attack">공격</a> | <a href="/retreat">후퇴</a>
  </body>
  </html>
  `;
  res.send(html);
});

// 공격 액션
app.get('/attack', (req, res) => {
  if (!gameState.battleState) return res.send('전투 중이 아닙니다.');
  const region = gameState.farmingRegions[gameState.battleState.regionIndex];
  gameState.battleState.noise += 3;
  gameState.battleState.zombies -= 1;
  gameState.battleState.actions += 1;
  if (gameState.battleState.zombies <= 0) {
    gameState.food += 20;
    gameState.inventory.push(region.items[Math.floor(Math.random() * region.items.length)]);
    gameState.battleState = null;
    res.send(`파밍 성공! 식량 +20, 아이템: ${gameState.inventory[gameState.inventory.length-1]} <a href="/">돌아가기</a>`);
  } else if (gameState.battleState.noise >= gameState.battleState.noiseLimit) {
    gameState.battleState = null;
    res.send('소음 초과! 파밍 실패. <a href="/">돌아가기</a>');
  } else {
    res.redirect('/farm/' + gameState.battleState.regionIndex);
  }
});

// 후퇴 액션
app.get('/retreat', (req, res) => {
  if (!gameState.battleState) return res.send('전투 중이 아닙니다.');
  gameState.food -= 10;
  gameState.survivors.forEach(s => s.stamina -= 2);
  gameState.battleState = null;
  res.send('후퇴! 패널티: 식량 -10, 스테미나 -2 <a href="/">돌아가기</a>');
});

// 다음 날
app.get('/nextday', (req, res) => {
  gameState.day++;
  const foodConsumption = gameState.survivors.length * 5;
  gameState.food -= foodConsumption;
  if (gameState.food <= 0) {
    return res.send('식량이 부족하여 게임 오버! <a href="/reset">재시작</a>');
  }
  gameState.survivors.forEach(s => s.stats.health = Math.min(100, s.stats.health + 20)); // 체력 회복
  gameState.farmingRegions = generateFarmingRegions();
  if (gameState.day % gameState.specialEncounterDay === 0) {
    // 특수 조우 - 레벨 업
    gameState.survivors.forEach(s => s.level += 1);
    res.send(`특수 조우! 모든 생존자 레벨 업. <a href="/">계속</a>`);
  } else {
    res.redirect('/');
  }
});

// 안식처
app.get('/rest', (req, res) => {
  gameState.food += 20;
  gameState.survivors.forEach(s => s.stats.health = Math.min(100, s.stats.health + 30));
  res.send('안식처에서 휴식! 식량 +20, 체력 +30 <a href="/">돌아가기</a>');
});

// 라디오
app.get('/radio', (req, res) => {
  if (gameState.food >= 10) {
    gameState.food -= 10;
    gameState.escapePoints += 1;
    if (gameState.escapePoints >= 6) {
      res.send('탈출 성공! 게임 클리어! <a href="/reset">재시작</a>');
    } else {
      res.send('라디오 청취! 탈출 포인트 +1, 식량 -10 <a href="/">돌아가기</a>');
    }
  } else {
    res.send('식량이 부족합니다. <a href="/">돌아가기</a>');
  }
});

// 재시작
app.get('/reset', (req, res) => {
  gameState = {
    day: 1,
    food: 100,
    escapePoints: 0,
    survivors: [
      { name: '생존자1', stamina: 100, level: 1, exp: 0, skills: ['기본공격'], stats: { health: 100, crit: 0, attack: 1, dodge: 0, defense: 0 } },
      { name: '생존자2', stamina: 100, level: 1, exp: 0, skills: ['치유'], stats: { health: 100, crit: 0, attack: 1, dodge: 0, defense: 0 } }
    ],
    inventory: [],
    farmingRegions: [],
    specialEncounterDay: 3,
    battleState: null
  };
  initGame();
  res.redirect('/');
});

// 서버 실행
app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
  initGame();
});