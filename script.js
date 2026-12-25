const tg = window.Telegram?.WebApp;
if (tg) { 
  tg.ready(); 
  tg.expand(); 
  tg.disableVerticalSwipes(); 
  tg.setHeaderColor('#0A0A0A'); 
}

const ANALYTICS_URL = 'https://darknight-bot-patricv.msk1.amvera.tech/api/analytics';
const SEASONS_API_URL = 'https://darknight-bot-patricv.msk1.amvera.tech/api/seasons';
const THEME_KEY = 'dk_theme';
const DEFAULT_THEME = 'night_steel';
const VALID_THEMES = ['night_steel', 'coal_ash', 'fog_stone', 'blood_ash'];

function sendOpenMain(source = 'direct') {
  if (sessionStorage.getItem('open_main_sent')) return;
  
  if (tg && tg.initData) {
    fetch(ANALYTICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: tg.initData,
        event: 'open_main',
        source: source
      })
    }).then(() => sessionStorage.setItem('open_main_sent', 'true'))
      .catch(console.error);
  }
}

function sendStartReading(chapterId) {
  if (tg && tg.initData) {
    fetch(ANALYTICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: tg.initData,
        event: 'start_reading',
        chapter_id: chapterId
      })
    }).catch(console.error);
  }
}

function sendFinishReview(reviewDay) {
  if (tg && tg.initData) {
    fetch(ANALYTICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: tg.initData,
        event: 'finish_evening_review',
        review_day: reviewDay
      })
    }).catch(console.error);
  }
}

function sendUseCapsule(actionType) {
  if (tg && tg.initData) {
    fetch(ANALYTICS_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: tg.initData,
        event: 'use_capsule',
        action_type: actionType
      })
    }).catch(console.error);
  }
}

let readProgress = [];
let capsuleOpenSent = false;
let chainData = { dates: [] };
let logsData = [];
let capsuleData = null;
let currentChapterId = 1;
let selectedMark = 'up';
let initDone = false;
let showAllLogs = false;
let unlockedBadges = [];
let xp = 0;
let flags = { actionDone: [], capsuleXpGiven: false, capsuleOpenXpGiven: false, failCount: 0 };
let juniorNotes = [];
let dkEvents = [];
const JUNIOR_MAX_NOTES = 15;
const JUNIOR_MAX_TEXT = 200;
const JUNIOR_MAX_SIZE = 3800;
let dkAchievements = [];
let seasonsState = { active: null, closed: [] };
const SEASON_NAMES = { winter: 'Winter ARC', spring: 'Пробуждения', summer: 'Фокус и Чилл', autumn: 'Аркхемовские эпизоды' };
const SEASON_LABELS = { winter: 'Зима', spring: 'Весна', summer: 'Лето', autumn: 'Осень' };
const SEASON_MONTHS_SHORT = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];
const GOALS_LIMIT = 4;
let pendingIcon = '📖';
let currentSheetId = null;
const ACHIEVEMENTS = [
  { id: 'honest_10',     icon: '🗣', title: 'Честность',    desc: '«Где слился» заполнено 10 раз' },
  { id: 'junior_first',  icon: '📓', title: 'Первая мысль', desc: 'Первая запись в Дневнике Junior' },
  { id: 'action_first',  icon: '✅', title: 'Первый шаг',   desc: 'Первое выполненное действие главы' },
  { id: 'capsule_first', icon: '🔒', title: 'Обещание',     desc: 'Первая запечатанная капсула' }
];

function saveToCloud(key, value) {
  const strValue = JSON.stringify(value);
  try { localStorage.setItem(key, strValue); } catch (e) {}
  if (tg && tg.CloudStorage) {
    tg.CloudStorage.setItem(key, strValue, (err) => {
      if (err) console.error('CloudStorage save error [' + key + ']:', err);
    });
  }
}

function removeFromCloud(key) {
  try { localStorage.removeItem(key); } catch (e) {}
  if (tg && tg.CloudStorage) {
    tg.CloudStorage.removeItem(key, (err) => {
      if (err) console.error('CloudStorage remove error [' + key + ']:', err);
    });
  }
}

function loadAllData(callback) {
  try {
     try {
      const savedAch = JSON.parse(localStorage.getItem('dk_achievements'));
      if (Array.isArray(savedAch)) dkAchievements = savedAch;
    } catch (e) {}
     try {
      const savedAch = JSON.parse(localStorage.getItem('dk_achievements'));
      if (Array.isArray(savedAch)) dkAchievements = savedAch;
     if (res.dk_seasons) {
          const parsed = JSON.parse(res.dk_seasons);
          if (parsed && typeof parsed === 'object') seasonsState = parsed;
        }
    } catch (e) {}
     const savedTheme = localStorage.getItem(THEME_KEY);
    if (savedTheme && VALID_THEMES.includes(savedTheme)) applyTheme(savedTheme);
      try {
      const savedJunior = JSON.parse(localStorage.getItem('dk_junior'));
      if (Array.isArray(savedJunior)) juniorNotes = savedJunior;
    } catch (e) {}

      try {
      const savedEvents = JSON.parse(localStorage.getItem('dk_events'));
      if (Array.isArray(savedEvents)) dkEvents = savedEvents;
    } catch (e) {}

    readProgress = JSON.parse(localStorage.getItem('readProgress')) || [];
    chainData = JSON.parse(localStorage.getItem('dk_chain')) || { dates: [] };
    logsData = JSON.parse(localStorage.getItem('dk_logs')) || [];
    capsuleData = JSON.parse(localStorage.getItem('dk_capsule')) || null;
        xp = Number(localStorage.getItem('dk_xp')) || 0;
  try {
    const savedFlags = JSON.parse(localStorage.getItem('dk_flags'));
    if (savedFlags && typeof savedFlags === 'object') {
    flags = {
      actionDone: Array.isArray(savedFlags.actionDone) ? savedFlags.actionDone : [],
      capsuleXpGiven: !!savedFlags.capsuleXpGiven,
      capsuleOpenXpGiven: !!savedFlags.capsuleOpenXpGiven,
      failCount: Number(savedFlags.failCount) || 0,
      juniorFirst: !!savedFlags.juniorFirst
    };
  }
  } catch (e) {}

    const savedBadges = JSON.parse(localStorage.getItem('dk_badges'));
    if (Array.isArray(savedBadges)) unlockedBadges = savedBadges;    
  } catch (e) {
    console.error('LocalStorage load error:', e);
  }

  if (!tg || !tg.CloudStorage) {
    callback();
    return;
  }

  const keys = ['readProgress', 'dk_chain', 'dk_logs', 'dk_capsule','dk_badges', 'dk_xp', 'dk_flags', 'dk_junior', 'dk_events', 'dk_theme', 'dk_achievements','dk_seasons'];
  tg.CloudStorage.getItems(keys, (err, res) => {

    if (!err && res) {
      try {
        if (res.readProgress) {
          const parsed = JSON.parse(res.readProgress);
          if (parsed) readProgress = parsed;
        }
        if (res.dk_chain) {
          const parsed = JSON.parse(res.dk_chain);
          if (parsed && parsed.dates) chainData = parsed;
        }
        if (res.dk_logs) {
          const parsed = JSON.parse(res.dk_logs);
          if (parsed) logsData = parsed;
        }
        if (res.dk_capsule) {
          const parsed = JSON.parse(res.dk_capsule);
          if (parsed) capsuleData = parsed;
        }
        if (res.dk_badges) {
          const parsed = JSON.parse(res.dk_badges);
          if (Array.isArray(parsed)) unlockedBadges = parsed;
    }
        if (res.dk_xp) xp = Number(res.dk_xp) || 0;
        if (res.dk_flags) {
        const parsed = JSON.parse(res.dk_flags);
        if (parsed && typeof parsed === 'object') {
        flags = {
        actionDone: Array.isArray(parsed.actionDone) ? parsed.actionDone : [],
        capsuleXpGiven: !!parsed.capsuleXpGiven,
        capsuleOpenXpGiven: !!parsed.capsuleOpenXpGiven,
        failCount: Number(parsed.failCount) || 0,
        juniorFirst: !!parsed.juniorFirst
    };
  }
}
        if (res.dk_junior) {
          const parsed = JSON.parse(res.dk_junior);
          if (Array.isArray(parsed)) juniorNotes = parsed;
        }
         if (res.dk_events) {
          const parsed = JSON.parse(res.dk_events);
          if (Array.isArray(parsed)) dkEvents = parsed;
        }
        if (res.dk_theme && VALID_THEMES.includes(res.dk_theme)) {
          applyTheme(res.dk_theme);
        }
        if (res.dk_achievements) {
          const parsed = JSON.parse(res.dk_achievements);
          if (Array.isArray(parsed)) dkAchievements = parsed;
        }
        if (res.dk_seasons) {
          const parsed = JSON.parse(res.dk_seasons);
          if (parsed && typeof parsed === 'object') seasonsState = parsed;
        }
      } catch (e) {
        console.error('CloudStorage parse error:', e);
      }
    }
    
    if (initDone) {
      renderProfileUI();
      renderChapterList();
      updateHomeScreen();
    }
    
    callback();
  });
}

const BADGES = [
  { days: 7,   icon: '🔥', desc: "Первая неделя. Бейдж останется с тобой." },
  { days: 30,  icon: '⚡', desc: "Месяц силы. Бейдж останется с тобой." },
  { days: 100, icon: '👑', desc: "Легенда. Сто дней дисциплины. Этот бейдж останется с тобой навсегда." }
];

const CHAPTERS = [
  { 
    id: 1, title: "Диагноз", 
    text: "Ты чувствуешь фоновую тревогу. Пустоту внутри, которую не получается ничем заглушить. Кажется, что тебя обманули, но ты не можешь понять, где и когда.<br><br>С тобой всё в порядке. Это не твоя вина. Это диагноз.<br><br>Представь, что твоя жизнь — это озеро. В детстве оно было чистым. Но чем старше ты становился, тем больше в него сливали отходы. Соцсети. Игры. Бесконечные новости. Чужие мнения. Красивые картинки чужого успеха.<br><br>Каждый день по капле. Ты этого не замечал. Но теперь твоё озеро — это болото. Ты пытаешься пить из него, но вода горчит.<br><br>Ты покупаешь «бутылки с счастьем» в интернете. Новый телефон, донат стримеру, курс за 5000 рублей. На пару часов становится легче. Но на утро озеро становится ещё грязнее.<br><br>Пора это признать. И начать очистку.", 
    action: "Напиши три вещи, которые ты потребляешь каждый день, и знаешь, что это яд.", 
    nextStep: "Прочитай её и выпиши три источника мусора." 
  },
  { 
    id: 2, title: "Отсечение", 
    text: "Ты признал, что твоё озеро отравлено. Теперь ты стоишь перед выбором: продолжать пить яд, зная, что это яд, или начать очистку.<br><br>Большинство останавливается. Им хватает смелости признаться себе, но не хватает сил отказаться. Потому что яд сладкий. Он даёт быстрое удовольствие. А очистка — это больно и скучно.<br><br>Но есть две ловушки. Первая: «будь как все, пей эту грязь». Вторая: «стань роботом, запрети себе всё».<br><br>Истина посередине. Ты не робот. Ты не должен запрещать себе быть мужчиной. Ты должен научиться управлять этим.<br><br>Твоя задача — не спрятаться в бункере. А перестать быть собакой Павлова, у которой выделяется слюна на каждый звонок. Ты видишь крючок, знаешь, что на нём яд, и сам решаешь, глотать или нет.", 
    action: "Удали сегодня один источник мусора. Без прощаний. Просто удали.", 
    nextStep: "Следующий шаг: убери один источник мусора сегодня." 
  },
  { 
    id: 3, title: "Точка опоры", 
    text: "Ты отрезал первый слой грязи. Стало легче дышать. Но сейчас ты стоишь перед главной пустотой. Той самой, которую ты годами пытался заполнить чем угодно. Играми. Лайками. Девушками.<br><br>Ты думал: «Найдётся кто-то, и я наконец успокоюсь». Но этого не происходило.<br><br>Большинство мужчин живут как город без электростанции. Они подключаются к чужим розеткам. Сначала это мать. Потом друзья. Потом женщина. Пока у соседа всё хорошо — свет горит. Но как только у соседа авария — город погружается во тьму.<br><br>Женщина не может быть твоим якорем. Она не может забирать твою тревогу. Она — зеркало. Если внутри тебя хаос, она отразит хаос. Если внутри пустота — она отразит пустоту. Если сила — она успокоится рядом с тобой.<br><br>Ты не можешь прийти к зеркалу и требовать, чтобы оно сделало тебя красивым. Сначала ты должен привести себя в порядок.", 
    action: "Сделай сегодня одно дело, которое давно откладывал. Сам, без чьей-либо помощи.", 
    nextStep: "Следующий шаг: сделай одно отложенное дело в одиночку." 
  },
  { 
    id: 4, title: "Система", 
    text: "Ты понял, что опора внутри. У тебя появилось свободное время. Но как не слить его и не вернуться обратно в болото? Ответ — тебе нужна Система. Железный каркас, который будет держать тебя каждый день.<br><br>Самый простой инструмент — бумажный дневник. Пока ты пишешь от руки, мозг работает иначе. Твой дневник — это центр управления полётами. Сюда ты будешь записывать цели и выгружать мысли.<br><br>Первое правило: первый час после пробуждения — твой. Не хватайся за телефон. Возьми дневник. Выгрузи мусор из головы на бумагу. Напиши одну главную задачу на сегодня. Всего одну. Ту, которая продвинет тебя к цели. Не десять.<br><br>И разбей свою большую цель на «бусины». Не «стать разработчиком», а «прочитать главу про Flexbox», «сверстать карточку». Ты не думаешь о том, чтобы выучить всё. Ты рвёшь одну бусину сегодня.", 
    action: "Заведи тетрадь (или заметки). Напиши одну задачу на сегодня и сделай её.", 
    nextStep: "Следующий шаг: начни вести дневник и напиши задачу на завтра." 
  },
  { 
    id: 5, title: "Цель", 
    text: "Ты признал диагноз, отсек яд, построил опору и начал строить систему. Но главный вопрос: «Ради чего всё это?»<br><br>Цель — это не приговор. Это не клятва на крови. Цель — это направление, которое ты выбираешь на данном этапе. Тебе не нужно решать всю жизнь прямо сейчас. Тебе нужно решить, в какую сторону сделать первый шаг.<br><br>Всю жизнь тебе говорили, чего ты должен хотеть. Машину, статус, «нормальную» работу. Это чужие цели. Как найти свою? Пробовать.<br><br>Задай себе вопрос: «Что мне интересно?» Не что выгодно. Не что престижно. Что вызывает любопытство?<br><br>Многие боятся начать, потому что боятся ошибиться. «А вдруг это не моё?» Послушай: терять тебе нечего. Любой опыт — это актив. Потратил месяц на дизайн и понял, что не твоё? Это не провал. Это покупка бесценного опыта.", 
    action: "Напиши свою главную цель. Сделай к ней первый маленький шаг прямо сейчас.", 
    nextStep: "Следующий шаг: сформулируй свою цель и сделай первый шаг." 
  },
  { 
    id: 6, title: "Дневник Junior", isDiary: true,
    text: "<p><strong>Введение:</strong><br>Привет. Я — обычный парень, который учится на frontend-разработчика с нуля.<br>Этот дневник — не учебник. Это честный архив моего пути: ошибки, которые я совершал, и система, которая помогла мне не сломаться.<br>Здесь нет «успешного успеха». Только 5 ключевых уроков, которые я вынес за первые 90 дней учёбы.<br>Каждый урок — это одна неделя, один инсайт и одно конкретное действие.</p><p><strong>Урок 1. Моя главная ошибка была не в коде:</strong><br>Когда я начал верстать свои первые макеты, знания HTML и CSS у меня уже были. Но как только я сел за работу, наступил ступор. Я не понимал, как применить теорию на практике. Часами бился над одним блоком. Тревога, раздражение и мысли «я не стану разработчиком».<br>Настоящая проблема оказалась не в сложности кода, а в моём подходе. Я решил всё делать сам. Не спрашивал однокурсников, учителя, ментора — тех, кто уже прошёл этот путь. Я изобретал велосипед в одиночку и платил за это временем и нервами.<br>Всё изменилось, когда я начал задавать вопросы. Один конкретный вопрос тому, у кого есть опыт, экономил мне часы мучений.<br>Твой урок: Не пытайся пройти путь в одиночку. Найди наставника, учителя, единомышленников. Ищи ответы на YouTube, в статьях, в тематических чатах. Один вопрос может сэкономить тебе недели.</p><p><strong>Урок 2. Я перестал копировать шаблоны и нашёл свою систему:</strong><br>В начале пути я попал под влияние «культа саморазвития». YouTube, блогеры, красивые видео с идеальным утром. Я пытался копировать их привычки, думая, что это принесёт мне успех. Результат — выгорание и чувство, что я делаю то, что мне не подходит.<br>Я понял: не нужно копировать. Нужно искать своё. Я перестал пичкать себя чужими ритуалами и начал выстраивать свою систему. Например, я ненавижу тренироваться утром. Зато мне отлично заходит тренировка после работы, в 11 утра. Я перенёс её — и она перестала быть пыткой.<br>Твой урок: Привычки — это внешние модификаторы. Если нет твоей собственной основы, они не работают. Не копируй слепо. Пробуй, ошибайся и ищи свой ритм.</p><p><strong>Урок 3. Правило 20 минут, когда нет желания:</strong><br>Бывают дни, когда энергии нет совсем. Голова не варит, руки не поднимаются. Раньше я давил себя: «Надо, соберись». Это заканчивалось либо срывом, либо имитацией работы и чувством вины.<br>Теперь я использую Правило 20 минут.<br>1. Сажусь за главное дело без телефона и вкладок.<br>2. Засекаю ровно 20 минут.<br>3. Делаю. Если через 20 минут сил нет — закрываю с чистой совестью. День прожит не зря.<br>Чаще всего ты втягиваешься, и эти 20 минут превращаются в час продуктивной работы. Мозг боится не работы, а её бесконечности. Когда ты даёшь ему короткий, безопасный лимит — он соглашается начать.<br>Твой эксперимент: В день, когда нет желания, попробуй поработать 20 минут через силу. А в другой такой же день — не работай. Сравни ощущения.</p><p><strong>Урок 4. О чём я думаю, когда просыпаюсь:</strong><br>Честно — ни о чём особенном. Никаких аффирмаций, ритуалов и попыток «настроиться». Я просто знаю: сегодня новый день. Я встаю, завтракаю и сажусь за работу. Мой день — это блоки: утро, работа, вечер.<br>Раньше я расписывал день поминутно и жил ради галочек. Теперь у меня есть одна главная задача на день, обычно связанная с фронтендом. Если я сделал её — день выигран, даже если всё остальное пошло не по плану.<br>Книги, спорт, тренировка голоса — это бонусы. Они подпитывают мою главную цель, но не заменяют её.<br>Твой урок: Перестань пытаться сделать идеальный поминутный план. Раздели день на крупные блоки. Выдели одну главную задачу. И начни утро с неё.</p><p><strong>Урок 5. React — первые шаги. Без страха, но с нюансами:</strong><br>Когда я перешёл к изучению React, ужаса, который был с первыми макетами, уже не было. База, которую я построил, дала мне опору. React — это всё тот же JavaScript, только с другим синтаксисом. Как пересесть с велосипеда на мотоцикл.<br>Я начал с простого: установил окружение, создал первый компонент. Компонент — это просто кусок интерфейса, как кирпичик. Из них собирается всё приложение. Да, код теперь живёт в одном файле, и ошибки чаще всего от невнимательности. Нужна аккуратность и порядок в голове прежде, чем в коде.<br>Сложности есть, но нет чувства «это слишком трудно, надо бросить». Есть понимание: надо просто продолжать. Разбивать большое на маленькое, закрывать тему за темой, делать мини-проекты. React — это не страшно. Это просто новый инструмент, который становится понятнее с каждым часом практики.</p><p><strong>Заключение:</strong><br>Этот дневник — не волшебная таблетка. Это мой реальный путь. Я спотыкался, ошибался, менял подходы и продолжал идти. У тебя будет так же.<br>Главное, что я понял: дисциплина — это не про насилие над собой. Это про систему, которая работает лично для тебя.<br>Подпишись на канал «Фокус и Чилл», чтобы следить за продолжением: @chilldushi</p>", 
    action: "Прочитай и сохрани этот опыт.", 
    nextStep: "Следующий шаг: перейди в полную версию." 
  }
];

const getTodayKey = () => new Date().toISOString().slice(0, 10);
const user = tg?.initDataUnsafe?.user;
const firstName = user?.first_name || 'Гость';
const avatarLetter = firstName.charAt(0).toUpperCase();

function init() {
  sendOpenMain('direct');

  document.getElementById('ui-name').innerText = firstName;
  document.getElementById('ui-avatar').innerText = avatarLetter;
  renderChapterList();
  updateHomeScreen();
  renderProfileUI();
  
  document.querySelectorAll('.input-field').forEach(input => {
    input.addEventListener('focus', () => {
      setTimeout(() => {
        input.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 300);
    });
  });

  ensureActiveSeason();
  renderHomeToday();
}

function openTelegramLink(url) { if (tg) tg.openTelegramLink(url); else window.open(url, '_blank'); }
function hapticFeedback() { if (tg && tg.HapticFeedback) tg.HapticFeedback.impactOccurred('medium'); }
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.innerText = message; toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

function loadTheme() {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved && VALID_THEMES.includes(saved)) return saved;
  } catch (e) {}
  return DEFAULT_THEME;
}

function saveTheme(theme) {
  try { localStorage.setItem(THEME_KEY, theme); } catch (e) {}
  if (tg && tg.CloudStorage) {
    tg.CloudStorage.setItem(THEME_KEY, theme, (err) => {
      if (err) console.error('CloudStorage save [dk_theme]:', err);
    });
  }
}

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  updateThemeOptions(theme);
}

function updateThemeOptions(activeTheme) {
  document.querySelectorAll('.theme-option').forEach(opt => {
    const key = opt.dataset.themeKey;
    const isActive = key === activeTheme;
    opt.classList.toggle('active', isActive);
    const check = opt.querySelector('.theme-check');
    if (check) check.style.display = isActive ? 'flex' : 'none';
  });
}

function setTheme(theme) {
  if (!VALID_THEMES.includes(theme)) return;
  hapticFeedback();
  applyTheme(theme);
  saveTheme(theme);
  showToast('Тема применена');
  closeThemeSheet();
}

function openThemeSheet() {
  hapticFeedback();
  document.getElementById('themeBackdrop').classList.add('show');
  document.getElementById('themeSheet').classList.add('show');
}

function closeThemeSheet() {
  document.getElementById('themeBackdrop').classList.remove('show');
  document.getElementById('themeSheet').classList.remove('show');
}

function updateHomeScreen() {
  const guestBlock = document.getElementById('home-guest');
  const userBlock = document.getElementById('home-user');
  const chaptersRead = readProgress.filter(id => id <= 5).length;

  if (chaptersRead === 0) { guestBlock.classList.remove('hidden'); userBlock.classList.add('hidden'); }
  else if (chaptersRead > 0 && chaptersRead < 5) {
    guestBlock.classList.add('hidden'); userBlock.classList.remove('hidden');
    let nextChapter = CHAPTERS.find(ch => ch.id <= 5 && !readProgress.includes(ch.id));
    document.getElementById('home-chapter-title').innerText = `Ты на Главе ${nextChapter.id}`;
    document.getElementById('home-next-step').innerText = nextChapter.nextStep;
  } else { guestBlock.classList.remove('hidden'); userBlock.classList.add('hidden'); }
}

function renderChapterList() {
  const container = document.getElementById('chapter-list-container');
  container.innerHTML = '';
  if (readProgress.length === 0) {
    document.getElementById('state-empty').classList.remove('hidden');
    document.getElementById('state-list').classList.add('hidden');
    document.getElementById('materials-final-block').classList.add('hidden');
    return;
  } else {
    document.getElementById('state-empty').classList.add('hidden');
    document.getElementById('state-list').classList.remove('hidden');
  }
  if (readProgress.length === 6) document.getElementById('materials-final-block').classList.remove('hidden');
  else document.getElementById('materials-final-block').classList.add('hidden');

  CHAPTERS.forEach(ch => {
    const isRead = readProgress.includes(ch.id);
    const div = document.createElement('div');
    div.className = 'chapter-item';
    div.onclick = () => openReader(ch.id);
    div.innerHTML = `
      <div class="chapter-icon ${isRead ? 'read' : ''}">${isRead ? '✓' : (ch.isDiary ? '📘' : '0' + ch.id)}</div>
      <div class="chapter-info">
        <div class="chapter-title">${ch.isDiary ? ch.title : 'Глава ' + ch.id + '. ' + ch.title}</div>
        <div class="chapter-desc">${isRead ? 'Прочитано' : 'Доступно для чтения'}</div>
      </div>
    `;
    container.appendChild(div);
  });
}

const RANKS = [
  { name: 'Новичок',    min: 0,    motto: 'Ты здесь. Начало положено. Не сливайся.' },
  { name: 'Оруженосец', min: 100,  motto: 'Первый шаг сделан. Путь начался.' },
  { name: 'Страж',      min: 250,  motto: 'Ты держишь оборону. Не сдавай.' },
  { name: 'Воин',       min: 350,  motto: 'Дисциплина — твоё оружие. Ты в бою.' },
  { name: 'Рыцарь',     min: 700,  motto: 'Ты построил систему. Теперь строй империю.' },
  { name: 'Мастер',     min: 1200, motto: 'Мастерство — это привычка. Ты её выковал.' },
  { name: 'Легенда',    min: 2000, motto: 'Ты — легенда. Не останавливайся.' }
];

function getRank(currentXp) {
  let idx = 0;
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (currentXp >= RANKS[i].min) { idx = i; break; }
  }
  return { rank: RANKS[idx], next: RANKS[idx + 1] || null, index: idx };
}

function getStreak(dates) {
  let streak = 0; let d = new Date();
  if (!dates.includes(getTodayKey())) d.setDate(d.getDate() - 1);
  while (true) {
    const k = d.toISOString().slice(0, 10);
    if (dates.includes(k)) { streak++; d.setDate(d.getDate() - 1); } else break;
  }
  return streak;
}


function getMaxStreak(dates) {
  if (!dates || dates.length === 0) return 0;
  const sorted = [...dates].sort();
  let max = 1, current = 1;
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(sorted[i - 1] + 'T00:00:00');
    const curr = new Date(sorted[i] + 'T00:00:00');
    const diffDays = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
    if (diffDays === 1) {
      current++;
      if (current > max) max = current;
    } else if (diffDays > 1) {
      current = 1;
    }
  }
  return max;
}

function renderChain() {
  const streak = getStreak(chainData.dates);
  const today = getTodayKey();
  document.getElementById('streakNum').textContent = streak + ' дн.';
  const box = document.getElementById('chainDots');
  box.innerHTML = '';
  for (let i = 6; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i);
    const k = d.toISOString().slice(0, 10);
    const el = document.createElement('div');
    let className = 'dot';
    if (chainData.dates.includes(k)) className += ' done';
    else if (k === today) className += ' today';
    else className += ' missed';
    el.className = className;
    el.textContent = d.getDate();
    box.appendChild(el);
  }
  const msg = document.getElementById('chainMsg');
  if (chainData.dates.includes(today)) {
    msg.textContent = streak >= 7 ? 'Цепь держится. 7 дней. Это не случайность.' : 'Цепь жива. Ты сегодня уже воин.';
  } else {
    msg.textContent = streak === 0 ? 'Цепь пуста. Сделай разбор — и она начнётся.' : 'Цепь разорвана. Один день — ошибка. Два — привычка. Начни заново.';
  }
  renderBadges();
}


function renderBadges() {
  document.querySelectorAll('.chain-badge').forEach(badge => {
    const days = parseInt(badge.dataset.days, 10);
    const isUnlocked = unlockedBadges.includes(days);
    badge.classList.toggle('unlocked', isUnlocked);
  });
}

function checkNewBadges(streak) {
  let changed = false;
  BADGES.forEach(badge => {
    if (streak >= badge.days && !unlockedBadges.includes(badge.days)) {
      unlockedBadges.push(badge.days);
      changed = true;

      const el = document.querySelector(`.chain-badge[data-days="${badge.days}"]`);
      if (el) {
        el.classList.add('just-unlocked');
        setTimeout(() => el.classList.remove('just-unlocked'), 900);
      }
      setTimeout(() => showToast(badge.desc), 300);
    }
  });

  if (changed) saveToCloud('dk_badges', unlockedBadges);
  renderBadges();
}

function showBadgeInfo(days) {
  const badge = BADGES.find(b => b.days === days);
  if (!badge) return;

  const isUnlocked = unlockedBadges.includes(days);
  const text = isUnlocked
    ? badge.desc
    : `Держи цепь ${days} дней подряд, чтобы получить.`;
  showToast(text);
}

function setMark(mark) {
  hapticFeedback(); selectedMark = mark;
  document.querySelectorAll('.mark-btn').forEach(btn => btn.classList.remove('active'));
  document.querySelector(`.mark-btn[data-mark="${mark}"]`).classList.add('active');
}

function saveReview() {
  hapticFeedback();
  const didInput = document.getElementById('review-did');
  const failInput = document.getElementById('review-fail');
  
  let did = didInput.value.trim().substring(0, 200);
  let fail = failInput.value.trim().substring(0, 200);
  
  if (!did && !fail) { showToast('Заполни хотя бы одно поле.'); return; }

  const today = getTodayKey();
  if (!chainData.dates.includes(today)) {
    chainData.dates.push(today); 
    chainData.dates.sort();
    saveToCloud('dk_chain', chainData);
    checkNewBadges(getStreak(chainData.dates));
    addXp(10, 'Вечерний разбор');
  }
  
  logsData.unshift({ id: Date.now(), date: today, did: did || '—', fail: fail, mark: selectedMark });
    if (fail) {
    flags.failCount = (flags.failCount || 0) + 1;
    saveToCloud('dk_flags', flags);
  }
  checkAchievements();
  if (logsData.length > 15) logsData = logsData.slice(0, 15);
  
  saveToCloud('dk_logs', logsData);
  didInput.value = ''; 
  failInput.value = '';

  sendFinishReview(getTodayKey());

  if (selectedMark === 'up') showToast('День выигран. Зафиксировано.');
  else if (selectedMark === 'down') showToast('Слив записан. Сделай выводы и вставай.');
  else showToast('Шаг сделан. Идём дальше.');

  showAllLogs = false;
  renderProfileUI();
}

function renderXp(currentXp) {
  const { rank, next } = getRank(currentXp);
  document.getElementById('xpChipValue').textContent = currentXp;
  document.getElementById('xpRankName').textContent = rank.name;
  const amountEl = document.getElementById('xpAmount');
  const fillEl = document.getElementById('xpBarFill');
  if (!next) {
    amountEl.textContent = 'MAX';
    amountEl.classList.add('is-max');
    fillEl.style.width = '100%';
  } else {
    amountEl.textContent = `${currentXp} / ${next.min} XP`;
    amountEl.classList.remove('is-max');
    const progress = (currentXp - rank.min) / (next.min - rank.min) * 100;
    fillEl.style.width = Math.min(100, Math.max(0, progress)) + '%';
  }
  document.getElementById('xpMotto').textContent = rank.motto;
}

function showXpToast(amount, source) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast toast--xp';
  el.innerHTML = `<span class="toast-xp-value">+${amount} XP</span><span class="toast-xp-label">· ${source}</span>`;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, 2500);
}

function showLevelUpToast(rankName) {
  const container = document.getElementById('toastContainer');
  const el = document.createElement('div');
  el.className = 'toast toast--levelup';
  el.innerHTML = `<span class="toast-levelup-icon">▲</span><span class="toast-levelup-text">Новое звание: <strong>${rankName}</strong></span>`;
  container.appendChild(el);
  requestAnimationFrame(() => el.classList.add('show'));
  setTimeout(() => { el.classList.remove('show'); setTimeout(() => el.remove(), 350); }, 2800);
}

function addXp(amount, source = 'XP') {
  const oldRankName = getRank(xp).rank.name;
  xp += amount;
  saveToCloud('dk_xp', xp);
  renderXp(xp);
  showXpToast(amount, source);
  const newRankName = getRank(xp).rank.name;
  if (newRankName !== oldRankName) {
        logRankEvent(newRankName);
    setTimeout(() => {
      showLevelUpToast(newRankName);
      const rankEl = document.getElementById('xpRankName');
      rankEl.classList.add('flash');
      setTimeout(() => rankEl.classList.remove('flash'), 1300);
    }, 500);
  }
}

function logRankEvent(rankName) {
  dkEvents.unshift({
    id: Date.now(),
    type: 'rank',
    date: Date.now(),
    payload: { rankName }
  });
  if (dkEvents.length > 50) dkEvents = dkEvents.slice(0, 50);
  saveToCloud('dk_events', dkEvents);
}

function checkAchievements() {
  const earned = [];

  if (flags.failCount >= 10 && !dkAchievements.includes('honest_10')) earned.push('honest_10');
  if (flags.juniorFirst && !dkAchievements.includes('junior_first')) earned.push('junior_first');
  if (flags.actionDone.length >= 1 && !dkAchievements.includes('action_first')) earned.push('action_first');
  if (flags.capsuleXpGiven && !dkAchievements.includes('capsule_first')) earned.push('capsule_first');

  if (earned.length === 0) return;

  earned.forEach(id => {
    dkAchievements.push(id);
    const ach = ACHIEVEMENTS.find(a => a.id === id);
    if (ach) {
      setTimeout(() => showToast(`🏆 Ачивка: ${ach.title}`), 300);
    }
  });

  saveToCloud('dk_achievements', dkAchievements);
}

function renderProfileUI() {
  const chaptersRead = readProgress.filter(id => id <= 5).length;
  document.getElementById('stat-read').innerText = chaptersRead;
  document.getElementById('progress-bar').style.width = `${(Math.min(chaptersRead, 5) / 5) * 100}%`;
  renderXp(xp);
  const daysEl = document.getElementById('ui-days');
  if (daysEl) daysEl.textContent = `${chainData.dates.length} дней в пути`;


    renderChain(); renderCapsule(); renderHistory(); 
}

function collectPathEvents() {
  const events = [];
  logsData.forEach(log => events.push({ type: 'review', mark: log.mark, dateKey: log.date, data: log }));
  juniorNotes.forEach(note => {
    const d = new Date(note.id);
    events.push({ type: 'junior', dateKey: d.toISOString().slice(0, 10), data: note });
  });
  unlockedBadges.forEach(days => {
    const dateKey = findBadgeDate(days);
    if (dateKey) {
      const badge = BADGES.find(b => b.days === days);
      if (badge) events.push({ type: 'badge', dateKey, data: badge });
    }
  });
  dkEvents.forEach(ev => {
    if (ev.type === 'rank') {
      const d = new Date(ev.date);
      events.push({ type: 'rank', dateKey: d.toISOString().slice(0, 10), data: ev.payload });
    }
  });
  return events;
}

function renderPathSummary() {
  document.getElementById('sumDays').textContent = chainData.dates.length;
  document.getElementById('sumNotes').textContent = juniorNotes.length;
  document.getElementById('sumBadges').textContent = unlockedBadges.length;
}

function renderPathAchievements() {
  const card = document.getElementById('achievementsCard');
  const badgesEl = document.getElementById('achBadges');
  const ranksEl = document.getElementById('achRanks');
  const { index: currentRankIdx } = getRank(xp);
  const earnedRanks = RANKS.slice(0, currentRankIdx + 1);
  const earnedBadges = BADGES.filter(b => unlockedBadges.includes(b.days));

  if (earnedRanks.length <= 1 && earnedBadges.length === 0 && dkAchievements.length === 0) {
    card.style.display = 'none';
    return;
  }

  card.style.display = 'block';

  badgesEl.innerHTML = '';
  if (earnedBadges.length > 0) {
    badgesEl.style.display = 'flex';
    earnedBadges.forEach(b => {
      const el = document.createElement('span');
      el.className = 'ach-badge';
      el.textContent = b.icon || '★';
      badgesEl.appendChild(el);
    });
  } else {
    badgesEl.style.display = 'none';
  }

  ranksEl.innerHTML = '';
  earnedRanks.forEach((r, idx) => {
    const el = document.createElement('span');
    el.className = 'ach-rank' + (idx === currentRankIdx ? ' ach-rank--current' : '');
    el.textContent = r.name;
    ranksEl.appendChild(el);
  });

    const listEl = document.getElementById('achList');
  listEl.innerHTML = '';
  if (dkAchievements.length > 0) {
    dkAchievements.forEach(id => {
      const ach = ACHIEVEMENTS.find(a => a.id === id);
      if (!ach) return;
      const el = document.createElement('div');
      el.className = 'ach-item';
      el.innerHTML = `
        <div class="ach-item-icon">${ach.icon}</div>
        <div class="ach-item-body">
          <div class="ach-item-title">${ach.title}</div>
          <div class="ach-item-desc">${ach.desc}</div>
        </div>
      `;
      listEl.appendChild(el);
    });
  }
}

function renderPathEvent(ev) {
  const el = document.createElement('div');

  if (ev.type === 'review') {
    const mark = ev.mark || 'neutral';
    const cls = mark === 'up' ? 'event--up' : mark === 'down' ? 'event--down' : 'event--neutral';
    const icon = mark === 'up' ? '▲' : mark === 'down' ? '▼' : '—';
    const title = mark === 'up' ? 'День вверх' : mark === 'down' ? 'День вниз' : 'Ровно';
    el.className = `event ${cls}`;
    el.innerHTML = `
      <div class="event-icon">${icon}</div>
      <div class="event-body">
        <div class="event-title">${title}</div>
        ${ev.data.did && ev.data.did !== '—' ? `<div class="event-text"><span>Сделал:</span> ${escapeHtml(ev.data.did)}</div>` : ''}
        ${ev.data.fail ? `<div class="event-text"><span>Слился:</span> ${escapeHtml(ev.data.fail)}</div>` : ''}
      </div>
    `;
  }
  else if (ev.type === 'junior') {
    el.className = 'event event--junior';
    el.innerHTML = `
      <div class="event-icon">📓</div>
      <div class="event-body">
        <div class="event-title">Дневник Junior</div>
        <div class="event-text event-text--clamp"></div>
      </div>
    `;
    el.querySelector('.event-text--clamp').textContent = ev.data.text;
  }
  else if (ev.type === 'badge') {
    el.className = 'event event--badge';
    el.innerHTML = `
      <div class="event-icon">${ev.data.icon || '★'}</div>
      <div class="event-body">
        <div class="event-title">Бейдж за ${ev.data.days} дней</div>
        <div class="event-text">${escapeHtml(ev.data.desc)}</div>
      </div>
    `;
  }
  else if (ev.type === 'rank') {
    const rankData = RANKS.find(r => r.name === ev.data.rankName);
    el.className = 'event event--rank';
    el.innerHTML = `
      <div class="event-icon">▲</div>
      <div class="event-body">
        <div class="event-title">Новое звание</div>
        <div class="event-text"><strong>${escapeHtml(ev.data.rankName)}</strong></div>
        ${rankData && rankData.motto ? `<div class="event-motto">${escapeHtml(rankData.motto)}</div>` : ''}
      </div>
    `;
  }
  return el;
}

function renderPathTimeline() {
  const container = document.getElementById('timeline');
  container.innerHTML = '';
  const events = collectPathEvents();

  if (events.length === 0) {
    container.innerHTML = `
      <div class="timeline-empty">
        <div class="timeline-empty-icon">🕰</div>
        <div class="timeline-empty-title">Твой путь только начинается</div>
        <div class="timeline-empty-text">Первый разбор, первая мысль, первый бейдж — всё появится здесь.</div>
      </div>
    `;
    return;
  }

  const groups = {};
  events.forEach(ev => {
    if (!groups[ev.dateKey]) groups[ev.dateKey] = [];
    groups[ev.dateKey].push(ev);
  });

  Object.keys(groups).sort().reverse().forEach(key => {
    const dayHeader = document.createElement('div');
    dayHeader.className = 'timeline-day';
    dayHeader.textContent = formatPathDayKey(key);
    container.appendChild(dayHeader);
    groups[key].forEach(ev => container.appendChild(renderPathEvent(ev)));
  });
}

function renderPathAll() {
  renderPathSummary();
  renderPathAchievements();
  renderPathTimeline();
}

function renderHistory() {
  const list = document.getElementById('history-list');
  const showMoreBtn = document.getElementById('history-show-more');
  
  list.innerHTML = '';
  
  if (logsData.length === 0) { 
    list.innerHTML = '<p style="font-size:13px; color:var(--text-muted);">Пока нет записей.</p>'; 
    showMoreBtn.classList.add('hidden');
    return; 
  }

  const VISIBLE_COUNT = 5;
  const toShow = showAllLogs ? logsData : logsData.slice(0, VISIBLE_COUNT);
  
  toShow.forEach(log => {
    const markIcon = log.mark === 'up' ? '▲' : log.mark === 'down' ? '▼' : '—';
    const markColor = log.mark === 'up' ? 'var(--success)' : log.mark === 'down' ? 'var(--danger)' : 'var(--text-muted)';
    const div = document.createElement('div');
    div.className = 'history-item';
    div.innerHTML = `
      <div class="history-content">
        <div class="history-date">${log.date} <span style="color:${markColor}; margin-left:6px;">${markIcon}</span></div>
        <div class="history-text">Сделал: ${log.did}</div>
        ${log.fail ? `<div class="history-text">Слился: <span>${log.fail}</span></div>` : ''}
      </div>
      <button class="history-delete" onclick="deleteLog(${log.id})">×</button>
    `;
    list.appendChild(div);
  });

  const remaining = logsData.length - VISIBLE_COUNT;
  if (remaining > 0 && !showAllLogs) {
    showMoreBtn.classList.remove('hidden');
    showMoreBtn.innerText = `Показать ещё (${remaining})`;
  } else if (showAllLogs && logsData.length > VISIBLE_COUNT) {
    showMoreBtn.classList.remove('hidden');
    showMoreBtn.innerText = 'Свернуть';
  } else {
    showMoreBtn.classList.add('hidden');
  }
}


const MONTHS_GENITIVE = ['января','февраля','марта','апреля','мая','июня',
                         'июля','августа','сентября','октября','ноября','декабря'];

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function formatPathDayKey(isoDateStr) {
  const [year, month, day] = isoDateStr.split('-').map(Number);
  const monthName = MONTHS_GENITIVE[month - 1];
  const currentYear = new Date().getFullYear();
  return year === currentYear ? `${day} ${monthName}` : `${day} ${monthName} ${year}`;
}

function findBadgeDate(days) {
  if (!chainData.dates || chainData.dates.length === 0) return null;
  const sorted = [...chainData.dates].sort();
  let current = 1;
  for (let i = 0; i < sorted.length; i++) {
    if (i === 0) { current = 1; }
    else {
      const prev = new Date(sorted[i - 1] + 'T00:00:00Z');
      const curr = new Date(sorted[i] + 'T00:00:00Z');
      const diff = Math.round((curr - prev) / (1000 * 60 * 60 * 24));
      if (diff === 1) current++;
      else if (diff > 1) current = 1;
    }
    if (current >= days) return sorted[i];
  }
  return null;
}


const STATS_MONTHS = ['январь','февраль','март','апрель','май','июнь',
                      'июль','август','сентябрь','октябрь','ноябрь','декабрь'];

function renderStatsStreak() {
  const streak = getStreak(chainData.dates);
  const maxStreak = getMaxStreak(chainData.dates);
  const total = chainData.dates.length;
  document.getElementById('statStreakNum').textContent = streak;
  document.getElementById('statMaxStreak').textContent = maxStreak;
  document.getElementById('statTotalDays').textContent = total;
}

function renderStatsCalendar() {
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const todayStr = getTodayKey();

  document.getElementById('statsCalendarTitle').textContent =
    `Цепь за ${STATS_MONTHS[month]} ${year}`;

  const firstDay = new Date(year, month, 1);
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  let firstWeekday = firstDay.getDay();
  firstWeekday = (firstWeekday + 6) % 7;

  const grid = document.getElementById('statsCalendar');
  grid.innerHTML = '';

  for (let i = 0; i < firstWeekday; i++) {
    const el = document.createElement('div');
    el.className = 'cal-cell cal-cell--empty';
    grid.appendChild(el);
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
    const isDone = chainData.dates.includes(dateStr);
    const isToday = dateStr === todayStr;
    const isFuture = dateStr > todayStr;

    let cellState = 'missed';
    if (isDone) cellState = 'done';
    else if (isToday) cellState = 'today';
    else if (isFuture) cellState = 'future';

    const el = document.createElement('div');
    el.className = `cal-cell cal-cell--${cellState}`;
    el.textContent = day;
    grid.appendChild(el);
  }
}

function renderStatsChapters() {
  const container = document.getElementById('statsChapters');
  container.innerHTML = '';
  for (let i = 1; i <= 5; i++) {
    const el = document.createElement('div');
    el.className = 'stats-chapter' + (readProgress.includes(i) ? ' read' : '');
    el.textContent = i;
    container.appendChild(el);
  }
  const readCount = readProgress.filter(id => id <= 5).length;
  document.getElementById('statsChaptersSummary').textContent = `${readCount} из 5 глав`;
}

function renderStats() {
  renderStatsStreak();
  renderStatsCalendar();
  renderStatsChapters();
}

function saveSeasons() {
  if (seasonsState.closed && seasonsState.closed.length > 2) {
    seasonsState.closed = seasonsState.closed.slice(0, 2);
  }
  saveToCloud('dk_seasons', seasonsState);
  if (seasonsState.active !== null) {
    syncSeasonsToBackend(seasonsState.active);
  }
}

let seasonsSyncTimer = null;

function syncSeasonsToBackend(season, immediate = false) {
  if (!tg || !tg.initData) return; // в браузере без Telegram не шлём

  const send = () => {
    fetch(SEASONS_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: tg.initData,
        season: season
      })
    }).catch((e) => console.error('Seasons sync error:', e));
  };

  if (immediate) {
    if (seasonsSyncTimer) { clearTimeout(seasonsSyncTimer); seasonsSyncTimer = null; }
    send();
    return;
  }

  if (seasonsSyncTimer) clearTimeout(seasonsSyncTimer);
  seasonsSyncTimer = setTimeout(() => {
    seasonsSyncTimer = null;
    send();
  }, 350);
}

function isLeapYear(y) { return (y % 4 === 0 && y % 100 !== 0) || (y % 400 === 0); }

function getCurrentSeason(date = new Date()) {
  const m = date.getMonth() + 1;
  let type, year;
  if (m === 12 || m <= 2) { type = 'winter'; year = m === 12 ? date.getFullYear() + 1 : date.getFullYear(); }
  else if (m <= 5) { type = 'spring'; year = date.getFullYear(); }
  else if (m <= 8) { type = 'summer'; year = date.getFullYear(); }
  else { type = 'autumn'; year = date.getFullYear(); }
  return { type, year, key: `${type}_${year}` };
}

function getSeasonDates(type, year) {
  if (type === 'winter') return { start: `${year - 1}-12-01`, end: `${year}-02-${isLeapYear(year) ? '29' : '28'}` };
  if (type === 'spring') return { start: `${year}-03-01`, end: `${year}-05-31` };
  if (type === 'summer') return { start: `${year}-06-01`, end: `${year}-08-31` };
  return { start: `${year}-09-01`, end: `${year}-11-30` };
}

function formatSeasonDates(startISO, endISO) {
  const s = new Date(startISO + 'T00:00:00');
  const e = new Date(endISO + 'T00:00:00');
  return `${s.getDate()} ${SEASON_MONTHS_SHORT[s.getMonth()]} — ${e.getDate()} ${SEASON_MONTHS_SHORT[e.getMonth()]}`;
}

function daysBetween(a, b) { return Math.round((b - a) / (1000 * 60 * 60 * 24)); }

function getDaysProgress(startISO, endISO) {
  const now = new Date();
  const start = new Date(startISO + 'T00:00:00');
  const end = new Date(endISO + 'T23:59:59');
  const total = daysBetween(start, end) + 1;
  const passed = Math.max(0, Math.min(total, daysBetween(start, now) + 1));
  return { passed, total };
}

function isLastDaysOfSeason(endISO, days = 3) {
  const now = new Date();
  const end = new Date(endISO + 'T23:59:59');
  return daysBetween(now, end) <= days;
}

function ensureActiveSeason() {
  const current = getCurrentSeason();
  const lastClosed = seasonsState.closed && seasonsState.closed[0];

  // Сезон уже закрыт пользователем и календарный ещё не сменился → активный null
  if (lastClosed && lastClosed.key === current.key) {
    seasonsState.active = null;
    return;
  }

  // Активный уже есть и ключ совпадает
  if (seasonsState.active && seasonsState.active.key === current.key) return;

  // Старый активный уходит в архив
  if (seasonsState.active && seasonsState.active.key !== current.key) {
    seasonsState.closed.unshift({ ...seasonsState.active, closedAt: new Date().toISOString().slice(0, 10), answers: seasonsState.active.answers || null });
    if (seasonsState.closed.length > 2) seasonsState.closed = seasonsState.closed.slice(0, 2);
  }

  const dates = getSeasonDates(current.type, current.year);
  seasonsState.active = {
    key: current.key,
    seasonType: current.type,
    year: current.year,
    title: SEASON_NAMES[current.type],
    startDate: dates.start,
    endDate: dates.end,
    goals: []
  };
  saveSeasons();
}

function renderSeason() {
  const active = seasonsState.active;
  const finishedBanner = document.getElementById('seasonFinishedBanner');
  const card = document.getElementById('seasonCard');

  if (!active) {
    // Сезон закрыт — показываем баннер, скрываем карточку/цели
    const next = getCurrentSeason();
    card.style.display = 'none';
    document.getElementById('goalsCard').style.display = 'none';
    finishedBanner.style.display = 'block';
    const lastClosed = seasonsState.closed && seasonsState.closed[0];
    document.getElementById('seasonFinishedText').textContent =
      lastClosed ? `«${lastClosed.title}» — в архиве. Следующий сезон начнётся по календарю.` : '';
    return;
  }

  card.style.display = '';
  document.getElementById('goalsCard').style.display = '';
  finishedBanner.style.display = 'none';

  document.getElementById('seasonType').textContent = `${SEASON_LABELS[active.seasonType].toUpperCase()} ${active.year}`;
  document.getElementById('seasonName').textContent = active.title;
  document.getElementById('seasonDates').textContent = formatSeasonDates(active.startDate, active.endDate);

  const { passed, total } = getDaysProgress(active.startDate, active.endDate);
  document.getElementById('seasonProgressFill').style.width = Math.min(100, (passed / total) * 100) + '%';
  document.getElementById('seasonProgressText').textContent = `Прошло ${passed} из ${total} дней`;

  renderGoals();
}

function renderGoals() {
  const active = seasonsState.active;
  if (!active) return;
  const goals = active.goals || [];
  const listEl = document.getElementById('goalsList');
  const emptyEl = document.getElementById('goalsEmpty');
  const addBtn = document.getElementById('goalsAddBtn');
  const closeBtn = document.getElementById('goalsCloseBtn');
  const countEl = document.getElementById('goalsCount');

  countEl.textContent = `(${goals.length}/${GOALS_LIMIT})`;
  const canCloseSeason = isLastDaysOfSeason(active.endDate, 3);
  const hasGoals = goals.length > 0;

  if (!hasGoals) {
    listEl.innerHTML = '';
    emptyEl.style.display = 'block';
    addBtn.textContent = '+ Поставить цели';
    addBtn.style.display = 'block';
    closeBtn.style.display = 'none';
    return;
  }

  emptyEl.style.display = 'none';
  listEl.innerHTML = '';
  goals.forEach(g => {
    const pct = Math.min(100, Math.round((g.doneDays / g.target) * 100));
    const isDone = g.doneDays >= g.target;
    const el = document.createElement('div');
    el.className = 'goal-item' + (isDone ? ' goal-item--done' : '');
    el.innerHTML = `
      <div class="goal-head">
        <span class="goal-icon">${g.icon}</span>
        <span class="goal-title">${escapeHtml(g.title)}</span>
        <button class="goal-delete" onclick="deleteGoal(${g.id})" aria-label="Удалить">×</button>
      </div>
      <div class="goal-progress-row">
        <div class="goal-progress-bar"><div class="goal-progress-fill" style="width: ${pct}%"></div></div>
        <span class="goal-progress-text">${g.doneDays} / ${g.target}</span>
      </div>
    `;
    listEl.appendChild(el);
  });

  addBtn.style.display = goals.length < GOALS_LIMIT ? 'block' : 'none';
  addBtn.textContent = '+ Добавить цель';
  closeBtn.style.display = canCloseSeason ? 'block' : 'none';
}

function openEditTitle() {
  hapticFeedback();
  document.getElementById('editTitleInput').value = seasonsState.active.title;
  openSheet('sheetEditTitle');
}

function saveTitle() {
  hapticFeedback();
  const val = document.getElementById('editTitleInput').value.trim();
  if (!val) { showToast('Введи название'); return; }
  seasonsState.active.title = val.substring(0, 40);
  saveSeasons();
  renderSeason();
  closeAllSheets();
  showToast('Название обновлено');
}

function openAddGoal() {
  hapticFeedback();
  if (seasonsState.active.goals.length >= GOALS_LIMIT) { showToast(`Максимум ${GOALS_LIMIT} цели`); return; }
  pendingIcon = '📖';
  document.getElementById('goalTitleInput').value = '';
  document.getElementById('goalTargetInput').value = '90';
  document.querySelectorAll('.icon-option').forEach(opt => {
    opt.classList.toggle('active', opt.dataset.icon === pendingIcon);
    opt.onclick = () => {
      pendingIcon = opt.dataset.icon;
      document.querySelectorAll('.icon-option').forEach(o => o.classList.remove('active'));
      opt.classList.add('active');
    };
  });
  openSheet('sheetAddGoal');
}

function setTarget(val) { document.getElementById('goalTargetInput').value = val; }

function saveGoal() {
  hapticFeedback();
  const title = document.getElementById('goalTitleInput').value.trim();
  const target = parseInt(document.getElementById('goalTargetInput').value, 10);
  if (!title) { showToast('Введи название'); return; }
  if (!target || target < 7 || target > 90) { showToast('От 7 до 90 дней'); return; }
  if (seasonsState.active.goals.length >= GOALS_LIMIT) { showToast(`Максимум ${GOALS_LIMIT} цели`); return; }
  seasonsState.active.goals.push({
    id: Date.now(), icon: pendingIcon, title: title.substring(0, 50),
    target, doneDays: 0, lastCheckedDate: null
  });
  saveSeasons();
  renderSeason();
  renderHomeToday();
  closeAllSheets();
  showToast('Цель добавлена');
}

function deleteGoal(id) {
  hapticFeedback();
  seasonsState.active.goals = seasonsState.active.goals.filter(g => g.id !== id);
  saveSeasons();
  renderSeason();
  renderHomeToday();
}

function openCloseSeason() {
  hapticFeedback();
  const active = seasonsState.active;
  document.getElementById('closeSeasonSubtitle').textContent = `${active.title} · ${active.year}`;
  document.getElementById('closeWorkedInput').value = '';
  document.getElementById('closeFailedInput').value = '';
  document.getElementById('closeLearnedInput').value = '';
  openSheet('sheetCloseSeason');
}

function confirmCloseSeason() {
  hapticFeedback();
  const active = seasonsState.active;
  const answers = {
    whatWorked: document.getElementById('closeWorkedInput').value.trim(),
    whatFailed: document.getElementById('closeFailedInput').value.trim(),
    whatLearned: document.getElementById('closeLearnedInput').value.trim()
  };
  seasonsState.closed.unshift({ ...active, closedAt: new Date().toISOString().slice(0, 10), answers });
  if (seasonsState.closed.length > 2) seasonsState.closed = seasonsState.closed.slice(0, 2);
  seasonsState.active = null;
  syncSeasonsToBackend(null, true);  
  saveSeasons();
  closeAllSheets();
  showToast('Глава закрыта. Сезон в архиве');
  renderSeason();
  renderHomeToday();
}

function openArchive() {
  hapticFeedback();
  const content = document.getElementById('archiveContent');
  content.innerHTML = '';
  if (!seasonsState.closed || seasonsState.closed.length === 0) {
    content.innerHTML = '<div class="archive-empty">Пока ни одного закрытого сезона.</div>';
    openSheet('sheetArchive');
    return;
  }
  seasonsState.closed.forEach(season => {
    const el = document.createElement('div');
    el.className = 'archive-item';
    const dateStr = season.closedAt ? formatShortSeasonDate(season.closedAt) : '';
    el.innerHTML = `
      <div class="archive-item-head">
        <span class="archive-item-title">${escapeHtml(season.title)}</span>
        <span class="archive-item-date">${dateStr}</span>
      </div>
      <div class="archive-item-meta">${SEASON_LABELS[season.seasonType]} ${season.year} · ${season.goals?.length || 0} целей</div>
    `;
    content.appendChild(el);
  });
  openSheet('sheetArchive');
}

function formatShortSeasonDate(isoDate) {
  const [y, m, d] = isoDate.split('-').map(Number);
  return `${d} ${SEASON_MONTHS_SHORT[m - 1]} ${y}`;
}

function openSheet(id) {
  closeAllSheets();
  currentSheetId = id;
  document.getElementById('sheetBackdrop').classList.add('show');
  document.getElementById(id).classList.add('show');
}

function closeAllSheets() {
  const bd = document.getElementById('sheetBackdrop');
  if (bd) bd.classList.remove('show');
  document.querySelectorAll('.sheet').forEach(s => s.classList.remove('show'));
  currentSheetId = null;
}

function openSeasonScreen() {
  switchTab('view-season');
  renderSeason();
  if (tg) tg.BackButton.show();
}

function closeSeasonScreen() {
  switchTab('view-profile');
  if (tg) tg.BackButton.hide();
}

// Блок «Сегодня» на Главной
function renderHomeToday() {
  const block = document.getElementById('home-today');
  if (!block) return;

  const active = seasonsState.active;
  if (!active || !active.goals || active.goals.length === 0) {
    block.style.display = 'none';
    return;
  }

  const today = getTodayKey();
  const list = document.getElementById('todayGoalsList');
  list.innerHTML = '';
  const subtitle = document.getElementById('todaySubtitle');
  subtitle.textContent = active.title;

  active.goals.forEach(g => {
    const doneToday = g.lastCheckedDate === today;
    const isFinished = g.doneDays >= g.target;
    const el = document.createElement('div');
    el.className = 'today-goal-item' + (doneToday || isFinished ? ' done' : '');
    el.innerHTML = `
      <div class="today-goal-icon">${g.icon}</div>
      <div class="today-goal-body">
        <div class="today-goal-title">${escapeHtml(g.title)}</div>
        <div class="today-goal-meta">${g.doneDays} / ${g.target} дней</div>
      </div>
      <button class="today-goal-btn" ${doneToday || isFinished ? 'disabled' : ''}
        onclick="markStepDone(${g.id})">
        ${doneToday || isFinished ? '✓ Готово' : 'Сделал'}
      </button>
    `;
    list.appendChild(el);
  });

  block.style.display = 'block';
}

function markStepDone(goalId) {
  const active = seasonsState.active;
  if (!active) return;
  const goal = active.goals.find(g => g.id === goalId);
  if (!goal) return;
  const today = getTodayKey();
  if (goal.lastCheckedDate === today) { showToast('Уже отмечено сегодня'); return; }
  if (goal.doneDays >= goal.target) { showToast('Цель уже выполнена'); return; }

  hapticFeedback();
  goal.doneDays += 1;
  goal.lastCheckedDate = today;
  saveSeasons();
  renderHomeToday();
  renderSeason();
  showToast(`+1 · ${goal.title}`);
}

function saveJunior(notes) {
  while (notes.length > 0 && JSON.stringify(notes).length > JUNIOR_MAX_SIZE) {
    notes.pop();
    console.warn('Junior: trimmed oldest note (size limit)');
  }
  saveToCloud('dk_junior', notes);
}

function renderJunior() {
  const container = document.getElementById('juniorNotes');
  const emptyEl = document.getElementById('juniorEmpty');
  const countEl = document.getElementById('juniorCount');
  const dividerEl = document.getElementById('juniorDivider');
  if (!container || !emptyEl || !countEl || !dividerEl) return;

  countEl.textContent = `(${juniorNotes.length})`;
  container.innerHTML = '';

  if (juniorNotes.length === 0) {
    emptyEl.style.display = 'block';
    dividerEl.style.display = 'none';
    return;
  }

  emptyEl.style.display = 'none';
  dividerEl.style.display = 'block';

  juniorNotes.forEach(note => {
    const el = document.createElement('div');
    el.className = 'junior-note';

    const dateStr = new Date(note.id).toLocaleString('ru-RU', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit'
    });

    el.innerHTML = `
      <div class="junior-note-head">
        <span class="junior-note-date">${dateStr}</span>
        <button class="junior-note-delete" onclick="deleteJuniorNote(${note.id})" aria-label="Удалить">×</button>
      </div>
      <div class="junior-note-text"></div>
    `;

    el.querySelector('.junior-note-text').textContent = note.text;
    container.appendChild(el);
  });
}

function saveJuniorNote() {
  hapticFeedback();
  const textarea = document.getElementById('juniorTextarea');
  if (!textarea) return;
  const text = textarea.value.trim();
  if (!text) { showToast('Напиши хотя бы одну мысль'); return; }

  juniorNotes.unshift({
    id: Date.now(),
    text: text.substring(0, JUNIOR_MAX_TEXT)
  });

  while (juniorNotes.length > JUNIOR_MAX_NOTES) {
    juniorNotes.pop();
  }

  saveJunior(juniorNotes);
    if (!flags.juniorFirst) {
    flags.juniorFirst = true;
    saveToCloud('dk_flags', flags);
  }
  checkAchievements();
  renderJunior();

  textarea.value = '';
  textarea.blur();
  showToast('Записано');
}

function deleteJuniorNote(id) {
  hapticFeedback();
  juniorNotes = juniorNotes.filter(n => n.id !== id);
  saveJunior(juniorNotes);
  renderJunior();
}

function toggleShowAllLogs() {
  hapticFeedback();
  showAllLogs = !showAllLogs;
  renderHistory();
}

function deleteLog(id) {
  hapticFeedback();
  logsData = logsData.filter(l => l.id !== id);
  saveToCloud('dk_logs', logsData);
  renderProfileUI();
}

function renderCapsule() {
  const container = document.getElementById('capsule-container');
  if (!capsuleData) {
    container.innerHTML = `
      <h3>Капсула Рыцаря</h3>
      <p class="capsule-text">Напиши обещание себе. Оно откроется через 30 дней.</p>
      <input type="text" id="capsule-input" class="input-field" placeholder="Кем ты станешь через 30 дней? Одно обещание." maxlength="200">
      <button class="btn btn--primary" onclick="sealCapsule()">Запечатать капсулу</button>
    `;
  } else {
    const now = Date.now();
    if (now >= capsuleData.unlockAt) {
      if (!flags.capsuleOpenXpGiven) {
      addXp(15, 'Вскрытие капсулы');
      flags.capsuleOpenXpGiven = true;
      saveToCloud('dk_flags', flags);
      }
      if (!capsuleOpenSent) {
        sendUseCapsule('open');
        capsuleOpenSent = true;
      }
      container.innerHTML = `
        <h3>Капсула вскрыта</h3>
        <p class="capsule-text" style="color:var(--accent); font-style:italic;">«${capsuleData.text}»</p>
        <p class="capsule-text" style="font-size:12px;">Запечатано: ${new Date(capsuleData.created).toLocaleDateString('ru-RU')}</p>
        <button class="btn btn--danger" onclick="burnCapsule()">Сжечь капсулу</button>
      `;
    } else {
      container.innerHTML = `
        <h3>Капсула запечатана</h3>
        <p class="capsule-text">${new Date(capsuleData.created).toLocaleDateString('ru-RU')}. Ты обещал себе. Не подглядывать.</p>
        <button class="btn btn--danger" onclick="burnCapsule()">Сжечь капсулу</button>
      `;
    }
  }
}

async function sealCapsule() {
  hapticFeedback();
  
  const input = document.getElementById('capsule-input');
  const text = input.value.trim().substring(0, 200);
  if (!text) return showToast('Напиши обещание.');

  const saveBtn = document.querySelector('#capsule-container .btn--primary');
  if (saveBtn) {
    saveBtn.disabled = true;
    saveBtn.textContent = 'Сохраняем...';
  }

  try {
    const response = await fetch('https://darknight-bot-patricv.msk1.amvera.tech/api/capsule', {
      
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: tg?.initData || '',
        text: text
      })
      
    });
    if (!response.ok) {
      let errorMsg = 'Ошибка сервера. Попробуй позже.';
      
      try {
        const errorData = await response.json();
        if (errorData && errorData.error) errorMsg = errorData.error;
      } catch (e) {
      }
      
      if (response.status === 400) errorMsg = 'Не удалось сохранить капсулу. Проверь текст.';
      if (response.status === 403) errorMsg = 'Ошибка авторизации. Перезайди в приложение.';
      if (response.status === 429) errorMsg = 'Подожди немного, ты слишком часто отправляешь.';

      showToast(errorMsg);
      return;
    }

    const data = await response.json();
    
    const unlockAtTimestamp = new Date(data.unlock_at).getTime();
    
    capsuleData = { 
      text: text, 
      created: Date.now(), 
      unlockAt: unlockAtTimestamp 
    };
    
    saveToCloud('dk_capsule', capsuleData);
    if (!flags.capsuleXpGiven) {
    addXp(20, 'Запечатывание капсулы');
    flags.capsuleXpGiven = true;
    saveToCloud('dk_flags', flags);}
      checkAchievements();
    flags.capsuleOpenXpGiven = false;
    saveToCloud('dk_flags', flags);
    capsuleOpenSent = false;

    sendUseCapsule('save');

    showToast('Капсула запечатана. Увидимся через 30 дней.');
    renderCapsule();
  } 
  catch (e) {
    console.error('Ошибка сети при сохранении капсулы:', e);
    showToast('Ошибка связи с сервером. Проверь интернет.');
  } finally {
    if (saveBtn) {
      saveBtn.disabled = false;
      saveBtn.textContent = 'Запечатать капсулу';
    }
  }
}



function burnCapsule() {
  hapticFeedback(); 
  capsuleData = null;
  capsuleOpenSent = false;
  removeFromCloud('dk_capsule');
  showToast('Капсула сожжена.');
  renderCapsule();
}

function openReader(id) {
  currentChapterId = id;
  
  if (id >= 1 && id <= 5) sendStartReading(id);

  const chapter = CHAPTERS.find(c => c.id === id);
  document.getElementById('reader-title').innerText = chapter.isDiary ? chapter.title : `Глава ${id}. ${chapter.title}`;
  document.getElementById('reader-counter').innerText = chapter.isDiary ? 'Бонусный материал' : `Глава ${id} из 5`;
  document.getElementById('reader-content').innerHTML = chapter.isDiary ? chapter.text : `<p>${chapter.text}</p>`;
  
  if (tg) { tg.BackButton.show(); document.getElementById('btn-custom-back').style.display = 'none'; }
  
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  document.getElementById('view-reader').classList.add('active');
  document.getElementById('bottom-nav').classList.add('hidden');
  document.getElementById('main-scroll').scrollTop = 0;
  
  if (readProgress.includes(id)) {
    document.getElementById('btn-mark-read').classList.add('hidden');
    document.getElementById('reader-action-block').classList.remove('active');
    showNavigationButtons(id);
  } else { resetButtons(); }
}

function closeReader() {
  document.getElementById('view-reader').classList.remove('active');
  document.getElementById('view-materials').classList.add('active');
  document.getElementById('bottom-nav').classList.remove('hidden');
  if (tg) { tg.BackButton.hide(); document.getElementById('btn-custom-back').style.display = 'flex'; }
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.querySelector('[data-target="view-materials"]').classList.add('active');
  renderChapterList(); 
}

function markAsRead() {
  hapticFeedback();
  if (!readProgress.includes(currentChapterId)) {
    readProgress.push(currentChapterId);
    saveToCloud('readProgress', readProgress);
    renderChapterList(); updateHomeScreen(); renderProfileUI();
    addXp(15, 'Прочтение главы');
  }
  document.getElementById('btn-mark-read').classList.add('hidden');
  const chapter = CHAPTERS.find(c => c.id === currentChapterId);
  if (chapter.isDiary) { showNavigationButtons(currentChapterId); } 
  else {
    document.getElementById('action-text').innerText = chapter.action;
    document.getElementById('reader-action-block').classList.add('active');
  }
}

function completeAction() {
  hapticFeedback();
  if (!flags.actionDone.includes(currentChapterId)) {
    addXp(5, 'Выполнение действия');
    flags.actionDone.push(currentChapterId);
    saveToCloud('dk_flags', flags);
      checkAchievements();
  }
  const btn = document.querySelector('#reader-action-block button');
  const originalText = btn.innerHTML;
  btn.innerHTML = 'Выполнено ✓'; btn.style.background = 'var(--success)'; btn.style.color = '#FFF'; btn.style.borderColor = 'var(--success)';
  setTimeout(() => {
    document.getElementById('reader-action-block').classList.remove('active');
    showNavigationButtons(currentChapterId);
    setTimeout(() => {
      btn.innerHTML = originalText; btn.style.background = 'transparent'; btn.style.color = 'var(--text-main)'; btn.style.borderColor = 'var(--border)';
    }, 300);
  }, 600);
}

function showNavigationButtons(id) {
  if (id === 6) {
    document.getElementById('btn-full-version').classList.remove('hidden');
    document.getElementById('btn-back-list').classList.remove('hidden');
  } else {
    document.getElementById('btn-next-chapter').classList.remove('hidden');
    document.getElementById('btn-back-list').classList.remove('hidden');
  }
}

function nextChapter() { if (currentChapterId < 6) openReader(currentChapterId + 1); }

function resetButtons() {
  document.getElementById('btn-mark-read').classList.remove('hidden');
  document.getElementById('btn-next-chapter').classList.add('hidden');
  document.getElementById('btn-back-list').classList.add('hidden');
  document.getElementById('btn-full-version').classList.add('hidden');
  document.getElementById('reader-action-block').classList.remove('active');
}

function continueReading() {
  const chaptersRead = readProgress.filter(id => id <= 5).length;
  if (chaptersRead >= 5) { closeReader(); return; }
  let nextChapterId = 1;
  for (let i = 1; i <= 5; i++) { if (!readProgress.includes(i)) { nextChapterId = i; break; } }
  openReader(nextChapterId);
}

function openPath() {
  switchTab('view-path');
  renderPathAll();
  if (tg) tg.BackButton.show();
}

function closePath() {
  switchTab('view-profile');
  if (tg) tg.BackButton.hide();
}

function openStats() {
  switchTab('view-stats');
  renderStats();
  if (tg) tg.BackButton.show();
}

function closeStats() {
  switchTab('view-profile');
  if (tg) tg.BackButton.hide();
}
function openJunior() {
  switchTab('view-junior');
  renderJunior();
  if (tg) tg.BackButton.show();
}

function closeJunior() {
  switchTab('view-profile');
  if (tg) tg.BackButton.hide();
}

function switchTab(targetId) {
if ((targetId === 'view-season' || targetId === 'view-path' || targetId === 'view-stats' || targetId === 'view-junior') && tg) {
          tg.BackButton.show();       
   }  
  const targetView = document.getElementById(targetId);
  if (!targetView) {
    console.error('switchTab: элемент не найден —', targetId);
    showToast('Ошибка навигации');
    return;
  }
    if (tg) {
    if (targetId !== 'view-stats' && targetId !== 'view-reader'
        && targetId !== 'view-junior' && targetId !== 'view-path'
        && targetId !== 'view-season') {
      tg.BackButton.hide();
    }
  }

  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  targetView.classList.add('active');
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  const targetBtn = document.querySelector(`.nav-item[data-target="${targetId}"]`);
  if (targetBtn) targetBtn.classList.add('active');
  document.getElementById('main-scroll').scrollTop = 0;

  if (targetId === 'view-profile') renderProfileUI();
  if (targetId === 'view-stats') renderStats();
  if (targetId === 'view-junior') renderJunior();
  if (targetId === 'view-path') renderPathAll();
    if (targetId === 'view-season') renderSeason();
  if (targetId === 'view-home') renderHomeToday();
}

if (tg) {
  tg.BackButton.onClick(() => {
    const active = document.querySelector('.view.active');
    if (!active) return;
    if (active.id === 'view-reader') closeReader();
    else if (active.id === 'view-stats') closeStats();
    else if (active.id === 'view-junior') closeJunior();
    else if (active.id === 'view-path') closePath();
    else if (active.id === 'view-season') {
      closeSeasonScreen();
    }
  });
}

const safeInit = () => {
  if (initDone) return;
  initDone = true;
  try { init(); } catch (e) { console.error('Init error:', e); }
  document.getElementById('loader').classList.add('hidden');
};

applyTheme(loadTheme());

loadAllData(safeInit);
setTimeout(safeInit, 3000); 

const AI_API_URL = 'https://darknight-bot-patricv.msk1.amvera.tech/api/chat';
const AI_HIST_KEY = 'dk_ai_history_v1';

let aiHistory = [];
try {
  const raw = JSON.parse(localStorage.getItem(AI_HIST_KEY) || '[]');
  aiHistory = Array.isArray(raw) ? raw : [];
} catch (e) { aiHistory = []; }

let aiBusy = false;
let aiAbort = null;

function aiSave() {
  try { localStorage.setItem(AI_HIST_KEY, JSON.stringify(aiHistory.slice(-30))); } catch (e) {}
}

const getAiDom = () => ({
  sec: document.getElementById('view-ai'),
  input: document.getElementById('ai-native-input'),
  msgs: document.getElementById('ai-native-msgs'),
  status: document.getElementById('ai-native-status'),
  sendB: document.getElementById('ai-native-send'),
  stopB: document.getElementById('ai-native-stop'),
  clearB: document.getElementById('ai-native-clear'),
  homeB: document.getElementById('ai-native-home')
});

async function aiSend(preset) {
  if (aiBusy) return;
  const dom = getAiDom();
  if (!dom.input || !dom.msgs) return;

  const q = (preset !== undefined ? preset : dom.input.value).trim();
  if (!q) return;

  aiBusy = true;
  if (dom.sendB) dom.sendB.style.display = 'none';
  if (dom.stopB) dom.stopB.style.display = 'block';
  if (dom.status) dom.status.textContent = 'ИИ печатает...';
  dom.input.value = '';

  const add = (cls, t) => {
    const d = document.createElement('div');
    d.className = 'ai-m ' + cls;
    d.textContent = t;
    dom.msgs.appendChild(d);
    dom.msgs.scrollTop = dom.msgs.scrollHeight;
    return d;
  };

  add('ai-u', q);
  const b = add('ai-a', 'печатает...');

  
  aiAbort = new AbortController();
  let replyText = '';

    try {
    const response = await fetch(AI_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        initData: window.Telegram?.WebApp?.initData || '',
        message: q,
        history: aiHistory.slice(-10)
      }),
      signal: aiAbort.signal
    });

    if (!response.ok) {
      if (response.status === 429) {
        replyText = 'Слишком много запросов. Подожди минуту.';
      } else if (response.status === 403) {
        replyText = 'Ошибка доступа. Перезайди в приложение.';
      } else if (response.status === 500) {
        replyText = 'Ошибка сервера. Попробуй позже.';
      } else {
        replyText = 'Что-то пошло не так. Попробуй ещё раз.';
      }
      
      if (dom.status) dom.status.textContent = replyText;
      b.textContent = replyText;
      return;
    }

    const data = await response.json();
    replyText = (data.reply || data.text || '').trim();
    if (!replyText) {
    replyText = 'Не удалось получить ответ.';
     }
    aiHistory.push({ role: 'user', content: q });
    aiHistory.push({ role: 'assistant', content: replyText });
    aiSave();

  } catch (e) {
    if (e && e.name === 'AbortError') {
      b.textContent = 'Остановлено.';
      return;
    }
    
    console.error('Ошибка запроса:', e);
    replyText = 'Ошибка связи с сервером. Проверь интернет.';
    if (dom.status) dom.status.textContent = replyText;
  } finally {
    aiBusy = false;
    aiAbort = null;
    if (dom.sendB) dom.sendB.style.display = '';
    if (dom.stopB) dom.stopB.style.display = 'none';
  }

  b.textContent = replyText;
  dom.msgs.scrollTop = dom.msgs.scrollHeight;
}


function aiInit() {
  const dom = getAiDom();
  if (!dom.sec || dom.sec.dataset.aiInit || !dom.msgs) return;
  dom.sec.dataset.aiInit = '1';

  const appendGreeting = () => {
    const h = document.createElement('div');
    h.className = 'ai-m ai-s';
    h.textContent = 'Привет. Спроси что угодно.';
    dom.msgs.appendChild(h);
  };

  appendGreeting();

  aiHistory.forEach(m => {
    const x = document.createElement('div');
    x.className = 'ai-m ' + (m.role === 'user' ? 'ai-u' : 'ai-a');
    x.textContent = m.content;
    dom.msgs.appendChild(x);
  });

  if (dom.sendB) dom.sendB.onclick = () => aiSend();
  if (dom.stopB) dom.stopB.onclick = () => {
    try { aiAbort && aiAbort.abort(); } catch (e) {}
  };
  if (dom.input) dom.input.onkeydown = e => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      aiSend();
    }
  };
  if (dom.clearB) dom.clearB.onclick = () => {
    aiHistory = [];
    aiSave();
    dom.msgs.innerHTML = '';
    appendGreeting();

  };
  if (dom.homeB && typeof switchTab === 'function') {
    dom.homeB.onclick = () => switchTab('view-home');
  }

  dom.sec.querySelectorAll('#ai-native-chips button').forEach(btn => {
    btn.onclick = () => aiSend(btn.dataset.q);
  });
}

document.addEventListener('DOMContentLoaded', aiInit);
aiInit();


function handleUrlTab() {
  const params = new URLSearchParams(window.location.search);
  const tab = params.get('tab');
    if (tab && ['profile', 'materials', 'home', 'season'].includes(tab)) {
    const targetId = 'view-' + tab;
    setTimeout(() => {
      if (typeof switchTab === 'function') {
        switchTab(targetId);
      }
    }, 300);
  }
}

document.addEventListener('DOMContentLoaded', handleUrlTab);