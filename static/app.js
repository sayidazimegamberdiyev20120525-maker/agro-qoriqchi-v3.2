/* Agro-Qo'riqchi frontend: trilingual UI, irrigation tools, game and Firebase cloud sync. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js';
import {
  getAuth, onAuthStateChanged, createUserWithEmailAndPassword,
  signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup,
  signOut, updateProfile
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js';
import {
  getFirestore, doc, getDoc, setDoc, onSnapshot, serverTimestamp
} from 'https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js';

// Firebase Console → Project settings → Your apps → Firebase SDK setup.
// Replace this placeholder with the web app configuration from your Firebase project.
const firebaseConfig = { apiKey: "AIzaSyAskeskf8n1V86AlWVrBPngH5ia11Kq-kE",
  authDomain: "https://firebaseapp.com",
  projectId: "agro-qoriqchi",
  storageBucket: "agro-qoriqchi.firebasestorage.app",
  messagingSenderId: "1088766426194",
  appId: "1:1088766426194:web:f439106e3ab327646e338b",
  measurementId: "G-0GTSG6E6ZF" };

let firebaseAuth = null;
let firestoreDb = null;
let firebaseInitError = null;
const firebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.authDomain &&
  firebaseConfig.projectId && firebaseConfig.appId
);

if (firebaseConfigured) {
  try {
    const firebaseApp = initializeApp(firebaseConfig);
    firebaseAuth = getAuth(firebaseApp);
    firestoreDb = getFirestore(firebaseApp);
  } catch (error) {
    firebaseInitError = error;
    console.error('Firebase could not be initialized:', error);
  }
}

const translations = {
  uz: {
    brandTagline: 'Aqlli dehqonchilik • Barqaror kelajak', navDashboard: 'Hududlar', navCalculator: 'Suv kalkulyatori', navDoctor: 'Barg shifokori', navGame: 'Eco-o‘yin',
    heroEyebrow: 'O‘zbekiston uchun aqlli agrotexnologiya', heroTitle: 'Har tomchi suv — <em>kelajak</em> uchun.',
    heroText: 'Suv tanqisligiga qarshi aniqroq sug‘orish, ekin salomatligini kuzatish va hududiy xavflarni bir joyda boshqaring.',
    heroCtaPrimary: 'Suvni hisoblash', heroCtaSecondary: 'Bargni tekshirish', heroMetric1: 'til', heroMetric2: 'hudud namunasi', heroMetric3: 'suv tejashgacha',
    heroVisualLabel: 'SUVNI TEJASH MAQSADI', demoStatus: 'Demo', heroVisualCaption: 'Aqlli tomchilatib sug‘orish', heroVisualValue: 'Ko‘proq hosil, kamroq isrof', floatTitle: 'Hududni kuzating', floatText: 'Yangilangan ob-havo va namlik',
    dashboardKicker: 'HUDUDIY MONITORING', dashboardTitle: 'Daladagi vaziyatga <em>nazorat</em>.', dashboardText: '14 hudud bo‘yicha Open-Meteo ob-havo modeli va tuproq namligi bahosini ko‘ring. Sahifa ma’lumotni har 15 daqiqada qayta so‘raydi; modelning o‘zi provayder yangilanishiga qarab odatda bir necha soatda yangilanadi. Bu dala sensori emas.', simulatedLabel: 'Simulyatsiya qilingan demo ma’lumot', loadingRegions: 'Hudud ma’lumotlari yuklanmoqda…',
    calculatorKicker: 'AQLLI SUG‘ORISH', calculatorTitle: 'Suv sarfini <em>hisoblang</em>.', calculatorText: 'Ekin, hudud, tuproq va maydonni kiriting. Model an’anaviy bostirib sug‘orish va tomchilatib sug‘orish ssenariylarini solishtiradi.',
    calculatorFormTitle: 'Maydon parametrlari', calculatorFormSub: 'Bir daqiqada taxminiy hisob', labelRegion: 'Hudud', regionTashkent: 'Toshkent', regionSamarkand: 'Samarqand', regionBukhara: 'Buxoro', regionKhorezm: 'Xorazm', regionFergana: 'Farg‘ona',
    labelCrop: 'Ekin turi', cropCotton: 'Paxta', cropWheat: 'Bug‘doy', cropTomato: 'Pomidor', cropApple: 'Olma bog‘i', labelSoil: 'Tuproq turi', soilSandy: 'Qumli', soilLoamy: 'Qumoq', soilClay: 'Loy', labelArea: 'Maydon (gektar)', areaHint: '0.01 dan 10 000 gektargacha',
    calculateButton: 'Suv sarfini hisoblash', modelNote: 'Eslatma: natija mavsum o‘rtasidagi taxminiy modeldir. Haqiqiy sug‘orish rejasi ET₀, ekin bosqichi, ob-havo, suv sifati va dala o‘lchovlari bilan aniqlashtirilishi kerak.',
    resultKicker: 'HISOB NATIJASI', resultTitle: 'Suv tejash taqqoslanishi', waitingLabel: 'Kutilmoqda', emptyTitle: 'Hisoblashga tayyormisiz?', emptyText: 'Chap tomondagi maydonlarni to‘ldiring va natijalarni shu yerda ko‘ring.',
    dailySaveLabel: 'Kunlik taxminiy tejash', netNeedLabel: 'Ekinning sof ehtiyoji', dripNeedLabel: 'Tomchilatib sug‘orish', metricM3Day: 'm³ / kun', savingSuffix: 'kam suv',
    salinityHeading: 'Sho‘rlanish xavfi', riskHigh: 'Yuqoriroq xavf', riskModerate: 'O‘rtacha xavf', riskLow: 'Past xavf',
    doctorKicker: 'O‘SIMLIK SALOMATLIGI', doctorTitle: 'Bargga bir nazar — <em>dastlabki tekshiruv</em>.', doctorText: 'Barg rasmini yuklang. Tizim rang belgilarini tahlil qilib, ehtimoliy holat va umumiy parvarish tavsiyalarini beradi.',
    uploadTitle: 'Barg rasmini shu yerga tashlang', uploadOr: 'yoki fayl tanlash uchun bosing', uploadFormats: 'JPG, PNG yoki WEBP • maksimal 8 MB', analyzeButton: 'Bargni tahlil qilish', diagnosisTitle: 'AI barg shifokori', diagnosisSub: 'Rangga asoslangan dastlabki skrining', doctorEmptyText: 'Rasm tanlang va tahlilni boshlang. Natija shu yerda paydo bo‘ladi.', screeningResult: 'Dastlabki natija', treatmentTitle: 'Tavsiya etiladigan keyingi qadamlar', confidenceLow: 'PAST ISHONCH',
    footerText: 'Suvni asrang. Hosilni himoya qiling. Kelajakni yetishtiring.', footerDemo: 'Dasturlash musobaqasi demosi',
    gameKicker: 'EKO-O‘YIN', gameTitle: 'Eco-O‘yin: Suvni Asra!', gameText: 'Aqlli sug‘orish sensori bilan toza suv tomchilarini tuting, sho‘r va iflos tomchilardan qoching.',
    gameScoreLabel: 'Ball', gameRecordLabel: 'Rekord', gameLivesLabel: 'Jon', gameStart: 'Boshlash', gameRestart: 'Qayta boshlash',
    gameReadyTitle: 'Tomchilarni tutishga tayyormisiz?', gameReadyText: 'Boshlash tugmasini bosing. Sichqoncha yoki ← → tugmalaridan foydalaning.',
    gameReadyStatus: 'O‘yin boshlanishga tayyor.', gamePlayingStatus: 'Ajoyib! Toza suvni tuting va iflos tomchilardan qoching.', gameOverStatus: 'O‘yin tugadi! Yana urinib ko‘ring.',
    gameCleanLegend: 'Toza suv: +10 ball', gameDirtyLegend: 'Sho‘r tomchi: −1 jon',
    journalKicker: 'FERMER KUNDALIGI', journalTitle: 'Dala qaydlari <em>yo‘qolmaydi</em>.', journalText: 'Sug‘orish kuzatuvlari, dala eslatmalari yoki ish rejalaringizni yozing. Qoralama brauzerda saqlanadi; “Qaydni saqlash” bilan shaxsiy kartochka yarating. Hisobga kirgan bo‘lsangiz, kartochkalar profilingizga sinxronlanadi.',
    journalLabel: 'Mening dala qaydlarim', journalPlaceholder: 'Masalan: erta tongda namlikni tekshirish va tomchilatgichlarni ko‘rish…', journalAutoSave: 'Matn avtomatik saqlanadi. Uni kartochka sifatida qayd etish uchun “Qaydni saqlash” tugmasini bosing.', journalSaved: 'Matn avtomatik saqlandi ✓', journalStorageError: 'Saqlash imkoni bo‘lmadi. Brauzer xotirasini tekshiring.', journalAddEntry: 'Qaydni saqlash', journalEntriesTitle: 'Saqlangan dala qaydlari', journalEmpty: 'Hozircha saqlangan qaydlar yo‘q.', journalPrivate: 'Faqat sizga ko‘rinadi', journalDelete: 'O‘chirish', journalDeleteConfirm: 'Ushbu qaydni o‘chirmoqchimisiz?', journalCloudSaved: 'Qayd hisobingizga sinxronlandi ✓', journalLocalSaved: 'Qayd ushbu qurilmada saqlandi ✓', journalCloudError: 'Qayd qurilmada saqlandi, lekin bulutga sinxronlanmadi.',
    clearSavedData: 'Saqlangan ma’lumotlarni tozalash', clearConfirm: 'Saqlangan sozlamalar, hisob natijasi, dala qaydlari va o‘yin rekordini o‘chirasizmi?', clearDone: 'Barcha saqlangan ma’lumotlar tozalandi.',
    tips: {
      tashkent: 'Ertalab sug‘oring; tomchilatgichlarda tiqilib qolish bor-yo‘qligini tekshiring.',
      samarkand: 'Keraksiz sug‘orishni oldini olish uchun tuproq namligini o‘lchang.',
      bukhara: 'Sho‘rlanish va drenajni kuzating; mos sharoitda tomchilatib sug‘orishdan foydalaning.',
      khorezm: 'Suv sathi va tuproq sho‘rlanishini tekshiring; suvni bir tekis taqsimlang.',
      fergana: 'Sug‘orish vaqtini ekin bosqichi va o‘lchangan namlikka moslang.'
    }, chartFlood: 'An’anaviy bostirib', chartDrip: 'Aqlli tomchilatib', chartAxis: 'Suv sarfi (m³/kun)', uploadInvalid: 'Iltimos, JPG, PNG yoki WEBP rasm tanlang.',
    uploadLarge: 'Rasm hajmi 8 MB dan oshmasligi kerak.', genericError: 'Xatolik yuz berdi. Qayta urinib ko‘ring.', working: 'Tahlil qilinmoqda…', calculating: 'Hisoblanmoqda…',
    regionAndijan: 'Andijon', regionJizzakh: 'Jizzax', regionKarakalpakstan: 'Qoraqalpog‘iston Respublikasi', regionKashkadarya: 'Qashqadaryo', regionNamangan: 'Namangan', regionNavoi: 'Navoiy', regionSirdarya: 'Sirdaryo', regionSurkhandarya: 'Surxondaryo', regionTashkentRegion: 'Toshkent viloyati', regionTashkentCity: 'Toshkent shahri',
    cropMaize: 'Makkajo‘xori', cropPotato: 'Kartoshka', cropRice: 'Sholi / guruch', cropGrape: 'Uzumzor', cropOnion: 'Piyoz', cropMelon: 'Qovun / tarvuz', customOption: 'Boshqa — o‘zim kiritaman', customCropLabel: 'Ekin nomi', customCropPlaceholder: 'Masalan: no‘xat, kunjut…', customCropHint: 'Nom bo‘yicha soddalashtirilgan taxmin qilinadi; tanilmasa umumiy qiymat ishlatiladi.', customSoilLabel: 'Tuproq tavsifi', customSoilPlaceholder: 'Masalan: qumloq-sho‘rxok…', customSoilHint: 'Tavsif kalit so‘zlar bo‘yicha baholanadi; tanilmasa neytral koeffitsient ishlatiladi.',
    liveModelLabel: 'Open-Meteo meteorologik modeli', refreshData: 'Yangilash', updatedAt: 'Model vaqti', monitoringError: 'Ob-havo ma’lumotini olib bo‘lmadi. Internet aloqasini tekshiring.', staleData: 'Oldingi ma’lumot ko‘rsatilmoqda',
    moisture: 'Tuproq namligi modeli (0–9 sm)', temperature: 'Havo harorati', soilTemperature: 'Tuproq harorati (6 sm)', humidity: 'Nisbiy namlik', precipitation: 'Yog‘in', risk: 'Qurg‘oqchilik signali', low: 'Past', moderate: 'O‘rtacha', high: 'Yuqori', tip: 'Tavsiya',
    windSpeed: 'Shamol tezligi', soilRiskNote: 'Namlik 0–9 sm yuza qatlam uchun meteorologik model bahosi; dala sensori yoki butun ildiz qatlamining o‘lchovi emas. Talqin tuproq turiga bog‘liq.', tipHigh: 'Namlik past ko‘rinmoqda. Ildiz qatlamini dalada tekshiring va sug‘orish bir tekisligini baholang.', tipModerate: 'Sug‘orishdan oldin namlikni ildiz chuqurligida qayta tekshiring.', tipLow: 'Keraksiz sug‘orishdan saqlaning; keyingi sikldan oldin namlikni tekshiring.',
    customModelNote: 'Boshqa ekin yoki tuproq nomlari oddiy qoidalar bilan baholanadi — bu o‘qitilgan AI emas. Noma’lum tur uchun umumiy taxmin qo‘llanadi; aniq reja uchun dala tahlili zarur.'
  },
  ru: {
    brandTagline: 'Умное фермерство • Устойчивое будущее', navDashboard: 'Регионы', navCalculator: 'Калькулятор воды', navDoctor: 'Доктор листьев', navGame: 'Эко-игра',
    heroEyebrow: 'Агротехнологии для Узбекистана', heroTitle: 'Каждая капля воды — <em>в будущее</em>.',
    heroText: 'Точнее планируйте полив, следите за состоянием растений и оценивайте региональные риски засухи в одном месте.',
    heroCtaPrimary: 'Рассчитать воду', heroCtaSecondary: 'Проверить лист', heroMetric1: 'языка', heroMetric2: 'региональных примера', heroMetric3: 'экономии воды до',
    heroVisualLabel: 'ЦЕЛЬ ЭКОНОМИИ ВОДЫ', demoStatus: 'Демо', heroVisualCaption: 'Умный капельный полив', heroVisualValue: 'Больше урожая, меньше потерь', floatTitle: 'Следите за регионом', floatText: 'Обновлённая погода и влажность',
    dashboardKicker: 'РЕГИОНАЛЬНЫЙ МОНИТОРИНГ', dashboardTitle: 'Контролируйте <em>ситуацию на поле</em>.', dashboardText: 'Смотрите данные модели Open-Meteo и оценку влажности почвы для 14 регионов. Страница запрашивает обновление каждые 15 минут; сама модель обновляется по графику поставщика, обычно раз в несколько часов. Это не полевые датчики.', simulatedLabel: 'Смоделированные демо-данные', loadingRegions: 'Загрузка данных по регионам…',
    calculatorKicker: 'УМНЫЙ ПОЛИВ', calculatorTitle: 'Рассчитайте <em>расход воды</em>.', calculatorText: 'Выберите культуру, регион, тип почвы и площадь. Модель сравнит затопительный и капельный сценарии полива.',
    calculatorFormTitle: 'Параметры участка', calculatorFormSub: 'Ориентировочный расчёт за минуту', labelRegion: 'Регион', regionTashkent: 'Ташкент', regionSamarkand: 'Самарканд', regionBukhara: 'Бухара', regionKhorezm: 'Хорезм', regionFergana: 'Фергана',
    labelCrop: 'Культура', cropCotton: 'Хлопок', cropWheat: 'Пшеница', cropTomato: 'Томат', cropApple: 'Яблоневый сад', labelSoil: 'Тип почвы', soilSandy: 'Песчаная', soilLoamy: 'Суглинистая', soilClay: 'Глинистая', labelArea: 'Площадь (гектары)', areaHint: 'От 0,01 до 10 000 гектаров',
    calculateButton: 'Рассчитать расход воды', modelNote: 'Примечание: это ориентировочная модель для середины сезона. Реальный график полива нужно уточнять по ET₀, фазе роста, погоде, качеству воды и полевым измерениям.',
    resultKicker: 'РЕЗУЛЬТАТ РАСЧЁТА', resultTitle: 'Сравнение экономии воды', waitingLabel: 'Ожидание', emptyTitle: 'Готовы к расчёту?', emptyText: 'Заполните поля слева, чтобы увидеть результаты здесь.',
    dailySaveLabel: 'Ориентировочная экономия за день', netNeedLabel: 'Чистая потребность культуры', dripNeedLabel: 'Капельный полив', metricM3Day: 'м³ / день', savingSuffix: 'меньше воды',
    salinityHeading: 'Риск засоления', riskHigh: 'Повышенный риск', riskModerate: 'Умеренный риск', riskLow: 'Низкий риск',
    doctorKicker: 'ЗДОРОВЬЕ РАСТЕНИЙ', doctorTitle: 'Взгляд на лист — <em>первичная проверка</em>.', doctorText: 'Загрузите фото листа. Система оценит цветовые признаки и предложит возможное объяснение и общие рекомендации по уходу.',
    uploadTitle: 'Перетащите фото листа сюда', uploadOr: 'или нажмите, чтобы выбрать файл', uploadFormats: 'JPG, PNG или WEBP • до 8 МБ', analyzeButton: 'Проверить лист', diagnosisTitle: 'AI-доктор листьев', diagnosisSub: 'Предварительная проверка по цвету', doctorEmptyText: 'Выберите фото и запустите анализ. Результат появится здесь.', screeningResult: 'Предварительный результат', treatmentTitle: 'Рекомендуемые следующие шаги', confidenceLow: 'НИЗКАЯ УВЕРЕННОСТЬ',
    footerText: 'Берегите воду. Защищайте урожай. Выращивайте будущее.', footerDemo: 'Демо для конкурса программирования',
    gameKicker: 'ЭКО-ИГРА', gameTitle: 'Эко-игра: Береги воду!', gameText: 'Ловите чистые капли умным датчиком полива и избегайте солёных и загрязнённых капель.',
    gameScoreLabel: 'Очки', gameRecordLabel: 'Рекорд', gameLivesLabel: 'Жизни', gameStart: 'Начать', gameRestart: 'Заново',
    gameReadyTitle: 'Готовы ловить капли?', gameReadyText: 'Нажмите «Начать». Управляйте мышью или клавишами ← →.',
    gameReadyStatus: 'Игра готова к запуску.', gamePlayingStatus: 'Отлично! Ловите чистую воду и избегайте загрязнённых капель.', gameOverStatus: 'Игра окончена! Попробуйте ещё раз.',
    gameCleanLegend: 'Чистая вода: +10 очков', gameDirtyLegend: 'Солёная капля: −1 жизнь',
    journalKicker: 'ДНЕВНИК ФЕРМЕРА', journalTitle: 'Полевые заметки <em>не потеряются</em>.', journalText: 'Записывайте наблюдения за поливом и планы работ. Черновик хранится в браузере; нажмите «Сохранить заметку», чтобы создать отдельную карточку. После входа карточки синхронизируются с вашим профилем.',
    journalLabel: 'Мои полевые заметки', journalPlaceholder: 'Например: утром проверить влажность почвы и капельницы…', journalAutoSave: 'Текст сохраняется автоматически. Чтобы добавить отдельную карточку, нажмите «Сохранить заметку».', journalSaved: 'Текст автоматически сохранён ✓', journalStorageError: 'Не удалось сохранить. Проверьте хранилище браузера.', journalAddEntry: 'Сохранить заметку', journalEntriesTitle: 'Сохранённые полевые заметки', journalEmpty: 'Пока нет сохранённых заметок.', journalPrivate: 'Видно только вам', journalDelete: 'Удалить', journalDeleteConfirm: 'Удалить эту заметку?', journalCloudSaved: 'Заметка синхронизирована с аккаунтом ✓', journalLocalSaved: 'Заметка сохранена на этом устройстве ✓', journalCloudError: 'Заметка сохранена на устройстве, но не синхронизирована с облаком.',
    clearSavedData: 'Очистить сохранённые данные', clearConfirm: 'Удалить сохранённые настройки, результат расчёта, заметки и игровой рекорд?', clearDone: 'Все сохранённые данные очищены.',
    tips: {
      tashkent: 'Поливайте рано утром; проверяйте капельницы на засоры.',
      samarkand: 'Измеряйте влажность почвы, чтобы не поливать без необходимости.',
      bukhara: 'Следите за засолением и дренажом; используйте капельный полив при подходящих условиях.',
      khorezm: 'Контролируйте уровень грунтовых вод и засоление; поддерживайте равномерный полив.',
      fergana: 'Согласуйте полив с фазой культуры и измеренной влажностью почвы.'
    }, chartFlood: 'Традиционный полив затоплением', chartDrip: 'Умный капельный', chartAxis: 'Расход воды (м³/день)', uploadInvalid: 'Выберите изображение JPG, PNG или WEBP.',
    uploadLarge: 'Размер изображения не должен превышать 8 МБ.', genericError: 'Произошла ошибка. Попробуйте ещё раз.', working: 'Анализ…', calculating: 'Расчёт…',
    regionAndijan: 'Андижанская область', regionJizzakh: 'Джизакская область', regionKarakalpakstan: 'Республика Каракалпакстан', regionKashkadarya: 'Кашкадарьинская область', regionNamangan: 'Наманганская область', regionNavoi: 'Навоийская область', regionSirdarya: 'Сырдарьинская область', regionSurkhandarya: 'Сурхандарьинская область', regionTashkentRegion: 'Ташкентская область', regionTashkentCity: 'Город Ташкент',
    cropMaize: 'Кукуруза', cropPotato: 'Картофель', cropRice: 'Рис', cropGrape: 'Виноградник', cropOnion: 'Лук', cropMelon: 'Дыня / арбуз', customOption: 'Другое — введу сам(а)', customCropLabel: 'Название культуры', customCropPlaceholder: 'Например: нут, кунжут…', customCropHint: 'Оценка по названию; если культура не распознана, используется общее значение.', customSoilLabel: 'Описание почвы', customSoilPlaceholder: 'Например: засолённый суглинок…', customSoilHint: 'Описание оценивается по ключевым словам; иначе применяется нейтральный коэффициент.',
    liveModelLabel: 'Метеомодель Open-Meteo', refreshData: 'Обновить', updatedAt: 'Время модели', monitoringError: 'Не удалось получить погодные данные. Проверьте подключение к интернету.', staleData: 'Показаны предыдущие данные',
    moisture: 'Модель влажности почвы (0–9 см)', temperature: 'Температура воздуха', soilTemperature: 'Температура почвы (6 см)', humidity: 'Относительная влажность', precipitation: 'Осадки', risk: 'Сигнал засухи', low: 'Низкий', moderate: 'Умеренный', high: 'Высокий', tip: 'Совет',
    windSpeed: 'Скорость ветра', soilRiskNote: 'Влажность — модельная оценка для верхнего слоя 0–9 см, а не показание датчика и не измерение всей корневой зоны. Порог зависит от типа почвы.', tipHigh: 'Влажность выглядит низкой. Проверьте корнеобитаемый слой в поле и равномерность полива.', tipModerate: 'Перед поливом повторно проверьте влажность на глубине корней.', tipLow: 'Избегайте лишнего полива; проверьте влажность перед следующим циклом.',
    customModelNote: 'Другие культуры и почвы оцениваются простыми правилами — это не обученная AI-модель. Для неизвестного типа используется общее допущение; точный план требует полевого анализа.'
  },
  en: {
    brandTagline: 'Smart farming • Sustainable future', navDashboard: 'Regions', navCalculator: 'Water calculator', navDoctor: 'Leaf doctor', navGame: 'Eco game',
    heroEyebrow: 'Smart agriculture for Uzbekistan', heroTitle: 'Every drop of water is for the <em>future</em>.',
    heroText: 'Plan irrigation more precisely, monitor crop health, and review regional drought risks in one place.',
    heroCtaPrimary: 'Calculate water', heroCtaSecondary: 'Check a leaf', heroMetric1: 'languages', heroMetric2: 'regional examples', heroMetric3: 'water saved up to',
    heroVisualLabel: 'WATER-SAVING GOAL', demoStatus: 'Demo', heroVisualCaption: 'Smart drip irrigation', heroVisualValue: 'More harvest, less waste', floatTitle: 'Monitor your region', floatText: 'Updated weather and soil moisture',
    dashboardKicker: 'REGIONAL MONITORING', dashboardTitle: 'Keep an eye on <em>field conditions</em>.', dashboardText: 'View Open-Meteo weather-model data and estimated soil moisture for all 14 regions. The page re-fetches every 15 minutes; the underlying model updates on the provider schedule, typically every few hours. These are not field sensors.', simulatedLabel: 'Simulated demo data', loadingRegions: 'Loading regional data…',
    calculatorKicker: 'SMART IRRIGATION', calculatorTitle: 'Calculate water <em>use</em>.', calculatorText: 'Choose a crop, region, soil type, and area. The model compares conventional flood irrigation with a drip-irrigation scenario.',
    calculatorFormTitle: 'Field parameters', calculatorFormSub: 'An indicative estimate in seconds', labelRegion: 'Region', regionTashkent: 'Tashkent', regionSamarkand: 'Samarkand', regionBukhara: 'Bukhara', regionKhorezm: 'Khorezm', regionFergana: 'Fergana',
    labelCrop: 'Crop type', cropCotton: 'Cotton', cropWheat: 'Wheat', cropTomato: 'Tomato', cropApple: 'Apple orchard', labelSoil: 'Soil type', soilSandy: 'Sandy', soilLoamy: 'Loamy', soilClay: 'Clay', labelArea: 'Land area (hectares)', areaHint: 'From 0.01 to 10,000 hectares',
    calculateButton: 'Calculate water use', modelNote: 'Note: this is an illustrative mid-season model. A real irrigation schedule should be calibrated with ET₀, crop stage, weather, water quality, and field measurements.',
    resultKicker: 'CALCULATION RESULT', resultTitle: 'Water-saving comparison', waitingLabel: 'Waiting', emptyTitle: 'Ready to calculate?', emptyText: 'Complete the fields on the left to see your results here.',
    dailySaveLabel: 'Estimated daily water saved', netNeedLabel: 'Net crop requirement', dripNeedLabel: 'Smart drip irrigation', metricM3Day: 'm³ / day', savingSuffix: 'less water',
    salinityHeading: 'Soil salinity risk', riskHigh: 'Elevated risk', riskModerate: 'Moderate risk', riskLow: 'Low risk',
    doctorKicker: 'PLANT HEALTH', doctorTitle: 'A closer look at the leaf — <em>early screening</em>.', doctorText: 'Upload a leaf photo. The system checks colour indicators and returns a possible status with general care steps.',
    uploadTitle: 'Drop a leaf photo here', uploadOr: 'or click to choose a file', uploadFormats: 'JPG, PNG, or WEBP • max 8 MB', analyzeButton: 'Analyze leaf', diagnosisTitle: 'AI Leaf Doctor', diagnosisSub: 'Preliminary colour-based screening', doctorEmptyText: 'Choose an image and start the analysis. Your result will appear here.', screeningResult: 'Preliminary result', treatmentTitle: 'Suggested next steps', confidenceLow: 'LOW CONFIDENCE',
    footerText: 'Save water. Protect crops. Grow the future.', footerDemo: 'Coding competition demo',
    gameKicker: 'ECO GAME', gameTitle: 'Eco Game: Save the Water!', gameText: 'Catch clean water drops with your smart irrigation sensor and avoid salty or polluted drops.',
    gameScoreLabel: 'Score', gameRecordLabel: 'High score', gameLivesLabel: 'Lives', gameStart: 'Start game', gameRestart: 'Restart',
    gameReadyTitle: 'Ready to catch the drops?', gameReadyText: 'Press Start. Move with your mouse or the ← → arrow keys.',
    gameReadyStatus: 'The game is ready to start.', gamePlayingStatus: 'Nice! Catch clean water and avoid polluted drops.', gameOverStatus: 'Game over! Give it another try.',
    gameCleanLegend: 'Clean water: +10 points', gameDirtyLegend: 'Salty drop: −1 life',
    journalKicker: 'FARM JOURNAL', journalTitle: 'Your field notes <em>stay saved</em>.', journalText: 'Record irrigation observations, field notes, or upcoming tasks. Your draft is saved in this browser; select “Save note” to create a separate card. When signed in, cards sync to your private profile.',
    journalLabel: 'My field notes', journalPlaceholder: 'For example: check soil moisture and inspect drip emitters early in the morning…', journalAutoSave: 'Text saves automatically. To keep a separate card, select “Save note”.', journalSaved: 'Draft saved automatically ✓', journalStorageError: 'Could not save. Check browser storage settings.', journalAddEntry: 'Save note', journalEntriesTitle: 'Saved field notes', journalEmpty: 'No saved notes yet.', journalPrivate: 'Visible only to you', journalDelete: 'Delete', journalDeleteConfirm: 'Delete this note?', journalCloudSaved: 'Note synced to your account ✓', journalLocalSaved: 'Note saved on this device ✓', journalCloudError: 'Note saved on this device, but cloud sync failed.',
    clearSavedData: 'Clear saved data', clearConfirm: 'Clear saved settings, the last calculation, field notes, and the game high score?', clearDone: 'All saved data has been cleared.',
    tips: {
      tashkent: 'Irrigate early in the morning; check emitters for blockages.',
      samarkand: 'Measure soil moisture to avoid unnecessary watering.',
      bukhara: 'Monitor salinity and drainage; use drip irrigation where suitable.',
      khorezm: 'Check groundwater level and soil salinity; keep irrigation uniform.',
      fergana: 'Schedule watering around crop stage and measured soil moisture.'
    }, chartFlood: 'Traditional flood', chartDrip: 'Smart drip', chartAxis: 'Water use (m³/day)', uploadInvalid: 'Please choose a JPG, PNG, or WEBP image.',
    uploadLarge: 'Image size must not exceed 8 MB.', genericError: 'Something went wrong. Please try again.', working: 'Analyzing…', calculating: 'Calculating…',
    regionAndijan: 'Andijan Region', regionJizzakh: 'Jizzakh Region', regionKarakalpakstan: 'Republic of Karakalpakstan', regionKashkadarya: 'Kashkadarya Region', regionNamangan: 'Namangan Region', regionNavoi: 'Navoi Region', regionSirdarya: 'Sirdarya Region', regionSurkhandarya: 'Surkhandarya Region', regionTashkentRegion: 'Tashkent Region', regionTashkentCity: 'Tashkent City',
    cropMaize: 'Maize', cropPotato: 'Potato', cropRice: 'Rice', cropGrape: 'Grapes', cropOnion: 'Onion', cropMelon: 'Melon / watermelon', customOption: 'Other — enter manually', customCropLabel: 'Crop name', customCropPlaceholder: 'For example: chickpea, sesame…', customCropHint: 'A simple name-based estimate is used; an unrecognised crop uses a generic value.', customSoilLabel: 'Soil description', customSoilPlaceholder: 'For example: saline loam…', customSoilHint: 'A simple keyword estimate is used; otherwise a neutral factor is applied.',
    liveModelLabel: 'Open-Meteo weather model', refreshData: 'Refresh', updatedAt: 'Model time', monitoringError: 'Could not retrieve weather data. Check your internet connection.', staleData: 'Showing previous data',
    moisture: 'Modelled soil moisture (0–9 cm)', temperature: 'Air temperature', soilTemperature: 'Soil temperature (6 cm)', humidity: 'Relative humidity', precipitation: 'Precipitation', risk: 'Dryness signal', low: 'Low', moderate: 'Moderate', high: 'High', tip: 'Tip',
    windSpeed: 'Wind speed', soilRiskNote: 'Moisture is modelled for the upper 0–9 cm, not measured by a field sensor and not a full root-zone reading. Interpretation depends on soil type.', tipHigh: 'Moisture appears low. Check the root zone in the field and inspect irrigation uniformity.', tipModerate: 'Recheck moisture at root depth before the next irrigation.', tipLow: 'Avoid unnecessary watering; check moisture again before the next cycle.',
    customModelNote: 'Other crop and soil names are estimated using simple rules — this is not a trained AI model. Unknown types use a generic assumption; accurate planning requires field analysis.'
  }
};

Object.assign(translations.uz, {
  soilSandyLoam: 'Qumoq-qumli', soilSilt: 'Changli / allyuvial', soilSaline: 'Sho‘rlangan',
  heroMetric2: 'hudud', modelNote: 'Natija mavsum o‘rtasidagi taxminiy modeldir. Haqiqiy reja ET₀, ekin bosqichi, ob-havo, suv sifati va dala o‘lchovlari bilan aniqlashtiriladi.'
});
Object.assign(translations.ru, {
  soilSandyLoam: 'Супесчаная', soilSilt: 'Пылеватая / аллювиальная', soilSaline: 'Засолённая',
  heroMetric2: 'регионов', modelNote: 'Это ориентировочная модель для середины сезона. Реальный план уточняется по ET₀, фазе роста, погоде, качеству воды и полевым измерениям.'
});
Object.assign(translations.en, {
  soilSandyLoam: 'Sandy loam', soilSilt: 'Silt / alluvial', soilSaline: 'Saline soil',
  heroMetric2: 'regions', modelNote: 'This is an indicative mid-season model. A real plan should be refined using ET₀, crop stage, weather, water quality, and field measurements.'
});

// Trilingual labels and Firebase error messages for the authentication modal.
Object.assign(translations.uz, {
  authOpenButton: 'Kirish / Ro‘yxatdan o‘tish', authSignedInAs: 'Hisob', authLogout: 'Chiqish',
  authKicker: 'FERMER HISOBI', authTitle: 'Agro-Qo‘riqchi hisobingiz', authSubtitle: 'Ma’lumotlaringizni qurilmalar o‘rtasida sinxronlang.',
  authSignInTab: 'Kirish', authSignUpTab: 'Ro‘yxatdan o‘tish', authFullName: 'Ism va familiya', authRegion: 'Hudud',
  authEmail: 'Email', authPassword: 'Parol', authPasswordHelp: 'Kamida 6 ta belgi.', authWorking: 'Yuklanmoqda…', authSignInSubmit: 'Kirish', authSignUpSubmit: 'Hisob yaratish',
  authGoogle: 'Google orqali kirish', authOr: 'yoki', authPrivacy: 'Parolingiz Agro-Qo‘riqchi bazasida saqlanmaydi; autentifikatsiyani Firebase boshqaradi.',
  authSetupNotice: 'Firebase hali sozlanmagan. static/app.js faylidagi firebaseConfig obyektiga Firebase web konfiguratsiyasini joylashtiring.',
  authSetupRequired: 'Avval Firebase konfiguratsiyasini kiriting va Authentication hamda Firestore xizmatlarini yoqing.',
  authInvalidEmail: 'Email manzili noto‘g‘ri ko‘rinadi. Uni tekshiring.', authWrongCredentials: 'Email yoki parol noto‘g‘ri.',
  authEmailInUse: 'Bu email bilan hisob allaqachon mavjud. Kirish bo‘limidan foydalaning.', authWeakPassword: 'Parol kamida 6 ta belgidan iborat bo‘lishi kerak.',
  authTooMany: 'Urinishlar soni ko‘payib ketdi. Birozdan so‘ng qayta urinib ko‘ring.', authNetwork: 'Internet aloqasini tekshiring va qayta urinib ko‘ring.',
  authPopupClosed: 'Google orqali kirish oynasi yopildi.', authPopupBlocked: 'Brauzer qalqib chiquvchi oynani blokladi. Ruxsat bering va qayta urinib ko‘ring.',
  authProviderDisabled: 'Firebase Console’da Email/Password yoki Google kirish usulini yoqing.', authCloudPermission: 'Cloud ma’lumotlariga ruxsat yo‘q. Firestore Security Rules sozlamalarini tekshiring.',
  authGeneric: 'Hisob bilan bog‘liq xatolik yuz berdi. Qayta urinib ko‘ring.', authSignedIn: 'Tizimga muvaffaqiyatli kirdingiz.',
  authSignedUp: 'Hisob yaratildi. Ma’lumotlar cloud bilan sinxronlanmoqda.', authSignedOut: 'Hisobdan chiqdingiz.', authCloudError: 'Cloud sinxronlash amalga oshmadi. Firebase Rules sozlamalarini tekshiring.'
});
Object.assign(translations.ru, {
  authOpenButton: 'Войти / Регистрация', authSignedInAs: 'Аккаунт', authLogout: 'Выйти',
  authKicker: 'АККАУНТ ФЕРМЕРА', authTitle: 'Ваш аккаунт Agro-Qo‘riqchi', authSubtitle: 'Синхронизируйте данные между устройствами.',
  authSignInTab: 'Вход', authSignUpTab: 'Регистрация', authFullName: 'Имя и фамилия', authRegion: 'Регион',
  authEmail: 'Эл. почта', authPassword: 'Пароль', authPasswordHelp: 'Не менее 6 символов.', authWorking: 'Загрузка…', authSignInSubmit: 'Войти', authSignUpSubmit: 'Создать аккаунт',
  authGoogle: 'Войти через Google', authOr: 'или', authPrivacy: 'Пароль не хранится в базе Agro-Qo‘riqchi; аутентификацией управляет Firebase.',
  authSetupNotice: 'Firebase ещё не настроен. Вставьте конфигурацию веб-приложения Firebase в объект firebaseConfig файла static/app.js.',
  authSetupRequired: 'Сначала добавьте конфигурацию Firebase и включите Authentication и Firestore.',
  authInvalidEmail: 'Проверьте правильность адреса электронной почты.', authWrongCredentials: 'Неверная почта или пароль.',
  authEmailInUse: 'Аккаунт с этой почтой уже существует. Используйте вкладку входа.', authWeakPassword: 'Пароль должен содержать не менее 6 символов.',
  authTooMany: 'Слишком много попыток. Повторите позже.', authNetwork: 'Проверьте подключение к интернету и попробуйте снова.',
  authPopupClosed: 'Окно входа через Google было закрыто.', authPopupBlocked: 'Браузер заблокировал всплывающее окно. Разрешите его и повторите попытку.',
  authProviderDisabled: 'Включите Email/Password или Google в Firebase Console.', authCloudPermission: 'Нет доступа к облачным данным. Проверьте правила безопасности Firestore.',
  authGeneric: 'Ошибка аккаунта. Попробуйте ещё раз.', authSignedIn: 'Вы успешно вошли.',
  authSignedUp: 'Аккаунт создан. Данные синхронизируются с облаком.', authSignedOut: 'Вы вышли из аккаунта.', authCloudError: 'Не удалось синхронизировать облако. Проверьте правила Firebase.'
});
Object.assign(translations.en, {
  authOpenButton: 'Sign in / Sign up', authSignedInAs: 'Account', authLogout: 'Log out',
  authKicker: 'FARMER ACCOUNT', authTitle: 'Your Agro-Qo‘riqchi account', authSubtitle: 'Sync your farming data across devices.',
  authSignInTab: 'Sign in', authSignUpTab: 'Sign up', authFullName: 'Full name', authRegion: 'Region',
  authEmail: 'Email', authPassword: 'Password', authPasswordHelp: 'At least 6 characters.', authWorking: 'Please wait…', authSignInSubmit: 'Sign in', authSignUpSubmit: 'Create account',
  authGoogle: 'Continue with Google', authOr: 'or', authPrivacy: 'Your password is not stored in Agro-Qo‘riqchi; Firebase handles authentication.',
  authSetupNotice: 'Firebase is not configured yet. Paste your Firebase web app configuration into the firebaseConfig object in static/app.js.',
  authSetupRequired: 'Add your Firebase configuration and enable Authentication and Firestore first.',
  authInvalidEmail: 'That email address does not look valid. Check it and try again.', authWrongCredentials: 'Email or password is incorrect.',
  authEmailInUse: 'An account with this email already exists. Use the Sign in tab.', authWeakPassword: 'The password must contain at least 6 characters.',
  authTooMany: 'Too many attempts. Please try again later.', authNetwork: 'Check your internet connection and try again.',
  authPopupClosed: 'The Google sign-in window was closed.', authPopupBlocked: 'Your browser blocked the sign-in popup. Allow popups and try again.',
  authProviderDisabled: 'Enable Email/Password or Google sign-in in the Firebase Console.', authCloudPermission: 'Cloud access was denied. Check your Firestore Security Rules.',
  authGeneric: 'An account error occurred. Please try again.', authSignedIn: 'You are signed in.',
  authSignedUp: 'Your account was created. Cloud sync is starting.', authSignedOut: 'You have signed out.', authCloudError: 'Cloud sync failed. Check your Firebase Rules settings.'
});

const regionNames = {
  uz: {
    andijan: 'Andijon', bukhara: 'Buxoro', fergana: 'Farg‘ona', jizzakh: 'Jizzax',
    karakalpakstan: 'Qoraqalpog‘iston Respublikasi', kashkadarya: 'Qashqadaryo', khorezm: 'Xorazm',
    namangan: 'Namangan', navoi: 'Navoiy', samarkand: 'Samarqand', sirdarya: 'Sirdaryo',
    surkhandarya: 'Surxondaryo', tashkent_region: 'Toshkent viloyati', tashkent_city: 'Toshkent shahri'
  },
  ru: {
    andijan: 'Андижанская область', bukhara: 'Бухарская область', fergana: 'Ферганская область', jizzakh: 'Джизакская область',
    karakalpakstan: 'Республика Каракалпакстан', kashkadarya: 'Кашкадарьинская область', khorezm: 'Хорезмская область',
    namangan: 'Наманганская область', navoi: 'Навоийская область', samarkand: 'Самаркандская область', sirdarya: 'Сырдарьинская область',
    surkhandarya: 'Сурхандарьинская область', tashkent_region: 'Ташкентская область', tashkent_city: 'Город Ташкент'
  },
  en: {
    andijan: 'Andijan Region', bukhara: 'Bukhara Region', fergana: 'Fergana Region', jizzakh: 'Jizzakh Region',
    karakalpakstan: 'Republic of Karakalpakstan', kashkadarya: 'Kashkadarya Region', khorezm: 'Khorezm Region',
    namangan: 'Namangan Region', navoi: 'Navoi Region', samarkand: 'Samarkand Region', sirdarya: 'Sirdarya Region',
    surkhandarya: 'Surkhandarya Region', tashkent_region: 'Tashkent Region', tashkent_city: 'Tashkent City'
  }
};

let currentLang = 'uz';
let waterChart = null;
let selectedLeafFile = null;
let previewUrl = null;

const $ = (selector) => document.querySelector(selector);
const fmt = (value, digits = 0) => new Intl.NumberFormat(localeFor(currentLang), { maximumFractionDigits: digits }).format(value);
const localeFor = (lang) => ({ uz: 'uz-UZ', ru: 'ru-RU', en: 'en-US' }[lang] || 'uz-UZ');

function t(key) {
  return translations[currentLang][key] ?? translations.en[key] ?? key;
}

function applyLanguage(lang) {
  if (!translations[lang]) return;
  currentLang = lang;
  document.documentElement.lang = lang;
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    const value = t(element.dataset.i18n);
    if (value.includes('<em>')) element.innerHTML = value;
    else element.textContent = value;
  });
  document.querySelectorAll('[data-i18n-placeholder]').forEach((element) => {
    element.placeholder = t(element.dataset.i18nPlaceholder);
  });
  document.querySelectorAll('.lang-btn').forEach((button) => {
    const active = button.dataset.lang === lang;
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
  });
  try { localStorage.setItem('agro-language', lang); } catch (_) { /* storage can be disabled */ }
  renderRegions(window.cachedRegions || []);
  if (window.lastWaterResult) renderWaterResult(window.lastWaterResult);
  if (window.lastLeafResult) renderLeafResult(window.lastLeafResult);
  if (typeof updateGameStats === 'function' && $('#gameScore')) updateGameStats();
  if (game.canvas) {
    if (game.running) {
      setGameStatus('gamePlayingStatus');
    } else if (game.lives <= 0) {
      setGameStatus('gameOverStatus');
      $('#gameOverlay strong').textContent = t('gameOverStatus');
      $('#gameOverlay p').textContent = `${t('gameScoreLabel')}: ${game.score} • ${t('gameRecordLabel')}: ${gameHighScore}`;
    }
  }
  if (typeof observeRevealElements === 'function') observeRevealElements();
  if (typeof renderJournalEntries === 'function') renderJournalEntries();
}


function applyTheme(theme) {
  const safeTheme = theme === 'dark' ? 'dark' : 'light';
  document.documentElement.dataset.theme = safeTheme;
  $('#themeIcon').textContent = safeTheme === 'dark' ? '☼' : '☾';
  $('#themeToggle').setAttribute('aria-label', safeTheme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  try { localStorage.setItem('agro-theme', safeTheme); } catch (_) { /* storage can be disabled */ }
  if (waterChart) updateChartTheme();
  if (game.canvas) drawGame();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
}

const OPEN_METEO_FORECAST_URL = 'https://api.open-meteo.com/v1/forecast';
let regionCatalogCache = null;
let regionRefreshInFlight = false;
let regionAutoRefreshTimer = null;

function numberOrDash(value, digits = 1, suffix = '') {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return '—';
  return `${fmt(Number(value), digits)}${suffix}`;
}

function formatModelTime(value) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);
  return new Intl.DateTimeFormat(localeFor(currentLang), {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Tashkent'
  }).format(date);
}

function estimatedDrynessRisk(moisturePercent) {
  // Indicative thresholds only: soil texture and crop root depth change interpretation.
  if (!Number.isFinite(moisturePercent)) return 'unknown';
  if (moisturePercent < 12) return 'high';
  if (moisturePercent < 20) return 'moderate';
  return 'low';
}

function renderRegions(regions) {
  const container = $('#regionCards');
  if (!container) return;
  if (!Array.isArray(regions) || !regions.length) {
    container.innerHTML = `<div class="col-12"><div class="loading-panel">${escapeHtml(t('monitoringError'))}</div></div>`;
    return;
  }

  const riskLabel = (risk) => ({ low: t('low'), moderate: t('moderate'), high: t('high'), unknown: '—' }[risk] || '—');
  container.innerHTML = regions.map((region) => {
    const name = regionNames[currentLang]?.[region.id] || region.name || region.id;
    const risk = ['low', 'moderate', 'high'].includes(region.risk) ? region.risk : 'unknown';
    const moisture = region.moisture !== null && region.moisture !== undefined && Number.isFinite(Number(region.moisture)) ? Number(region.moisture) : null;
    const tip = risk === 'high' ? t('tipHigh') : risk === 'moderate' ? t('tipModerate') : risk === 'low' ? t('tipLow') : t('monitoringError');
    const moistureText = numberOrDash(moisture, 1, '%');
    const humidityText = numberOrDash(region.humidity, 0, '%');
    const rainfallText = numberOrDash(region.precipitation, 1, ' mm');
    const updatedText = formatModelTime(region.modelTime);
    const fill = moisture === null ? 0 : Math.min(100, Math.max(0, moisture));
    return `
      <div class="col-sm-6 col-lg-4 col-xxl-3">
        <article class="region-card live-region-card">
          <div class="region-card-top"><h3>${escapeHtml(name)}</h3><span class="risk-pill risk-${risk}">${escapeHtml(riskLabel(risk))}</span></div>
          <div class="region-stats live-region-stats">
            <div class="region-stat"><span>${escapeHtml(t('moisture'))}</span><strong>${escapeHtml(moistureText)}</strong></div>
            <div class="region-stat"><span>${escapeHtml(t('temperature'))}</span><strong>${escapeHtml(numberOrDash(region.temperature, 1, '°C'))}</strong></div>
          </div>
          <div class="moisture-track" aria-label="${escapeHtml(t('moisture'))}: ${escapeHtml(moistureText)}"><div class="moisture-fill" style="width:${fill}%"></div></div>
          <div class="region-weather-meta">
            <span>${escapeHtml(t('soilTemperature'))}: <b>${escapeHtml(numberOrDash(region.soilTemperature, 1, '°C'))}</b></span>
            <span>${escapeHtml(t('humidity'))}: <b>${escapeHtml(humidityText)}</b></span>
            <span>${escapeHtml(t('precipitation'))}: <b>${escapeHtml(rainfallText)}</b></span>
            <span>${escapeHtml(t('windSpeed'))}: <b>${escapeHtml(numberOrDash(region.windSpeed, 1, ' km/h'))}</b></span>
          </div>
          <p class="region-tip"><strong>${escapeHtml(t('tip'))}:</strong> ${escapeHtml(tip)}</p>
          <small class="region-model-time">${escapeHtml(t('updatedAt'))}: ${escapeHtml(updatedText)}</small>
        </article>
      </div>`;
  }).join('');
  observeRevealElements(container);
}

function setRegionStatus(message, isError = false) {
  const status = $('#dashboardUpdated');
  if (!status) return;
  status.textContent = message;
  status.classList.toggle('text-danger', Boolean(isError));
}

async function fetchOpenMeteoRegions(regions) {
  const params = new URLSearchParams({
    latitude: regions.map((region) => region.lat).join(','),
    longitude: regions.map((region) => region.lon).join(','),
    current: [
      'temperature_2m', 'relative_humidity_2m', 'precipitation', 'wind_speed_10m',
      'soil_moisture_0_to_1cm', 'soil_moisture_1_to_3cm', 'soil_moisture_3_to_9cm', 'soil_temperature_6cm'
    ].join(','),
    timezone: 'Asia/Tashkent',
    timeformat: 'iso8601'
  });
  const response = await fetch(`${OPEN_METEO_FORECAST_URL}?${params.toString()}`, { cache: 'no-store' });
  if (!response.ok) throw new Error(`Open-Meteo HTTP ${response.status}`);
  const payload = await response.json();
  const locations = Array.isArray(payload) ? payload : [payload];
  if (locations.length !== regions.length) throw new Error('Weather API returned an unexpected number of locations');

  return regions.map((region, index) => {
    const current = locations[index]?.current || {};
    const layers = [
      { value: current.soil_moisture_0_to_1cm, depth: 1 },
      { value: current.soil_moisture_1_to_3cm, depth: 2 },
      { value: current.soil_moisture_3_to_9cm, depth: 6 }
    ].filter((layer) => layer.value !== null && layer.value !== undefined && layer.value !== '' && Number.isFinite(Number(layer.value)));
    const totalDepth = layers.reduce((sum, layer) => sum + layer.depth, 0);
    const moisture = totalDepth ? (layers.reduce((sum, layer) => sum + Number(layer.value) * layer.depth, 0) / totalDepth) * 100 : null;
    return {
      ...region,
      temperature: Number.isFinite(Number(current.temperature_2m)) ? Number(current.temperature_2m) : null,
      humidity: Number.isFinite(Number(current.relative_humidity_2m)) ? Number(current.relative_humidity_2m) : null,
      windSpeed: Number.isFinite(Number(current.wind_speed_10m)) ? Number(current.wind_speed_10m) : null,
      precipitation: Number.isFinite(Number(current.precipitation)) ? Number(current.precipitation) : null,
      soilTemperature: Number.isFinite(Number(current.soil_temperature_6cm)) ? Number(current.soil_temperature_6cm) : null,
      moisture,
      risk: estimatedDrynessRisk(moisture),
      modelTime: current.time || null
    };
  });
}

async function loadRegions({ manual = false } = {}) {
  if (regionRefreshInFlight) return;
  regionRefreshInFlight = true;
  const refreshButton = $('#refreshRegions');
  if (refreshButton) {
    refreshButton.disabled = true;
    refreshButton.classList.add('is-refreshing');
  }
  setRegionStatus(t('loadingRegions'));

  try {
    if (!regionCatalogCache) {
      const registryResponse = await fetch('/api/regions', { cache: 'no-store' });
      if (!registryResponse.ok) throw new Error('Could not load Uzbekistan region coordinates');
      const registry = await registryResponse.json();
      regionCatalogCache = registry.regions || [];
      if (regionCatalogCache.length !== 14) throw new Error('The region registry must contain all 14 regions');
    }

    const freshRegions = await fetchOpenMeteoRegions(regionCatalogCache);
    window.cachedRegions = freshRegions;
    renderRegions(freshRegions);
    const modelTime = freshRegions.find((item) => item.modelTime)?.modelTime;
    setRegionStatus(`${t('updatedAt')}: ${formatModelTime(modelTime)} · ${t('liveModelLabel')}`);
  } catch (error) {
    console.error('Regional weather refresh failed:', error);
    if (Array.isArray(window.cachedRegions) && window.cachedRegions.length) {
      renderRegions(window.cachedRegions);
      setRegionStatus(`${t('staleData')} · ${t('monitoringError')}`, true);
    } else {
      const fallback = regionCatalogCache || [];
      if (fallback.length) {
        window.cachedRegions = fallback.map((region) => ({ ...region, risk: 'unknown', moisture: null, temperature: null }));
        renderRegions(window.cachedRegions);
      } else {
        renderRegions([]);
      }
      setRegionStatus(t('monitoringError'), true);
    }
  } finally {
    regionRefreshInFlight = false;
    if (refreshButton) {
      refreshButton.disabled = false;
      refreshButton.classList.remove('is-refreshing');
    }
  }
}

function setBusy(button, busy, busyText) {
  if (!button) return;
  if (busy) {
    button.dataset.originalHtml = button.innerHTML;
    button.disabled = true;
    button.textContent = busyText;
  } else {
    button.disabled = false;
    if (button.dataset.originalHtml) button.innerHTML = button.dataset.originalHtml;
  }
}

function renderWaterResult(data) {
  $('#emptyResults').classList.add('d-none');
  $('#waterResults').classList.remove('d-none');
  $('#resultState').textContent = currentLang === 'uz' ? 'Tayyor' : currentLang === 'ru' ? 'Готово' : 'Ready';
  $('#savedLiters').textContent = `${fmt(data.saved_liters_day)} L`;
  $('#savedPercent').textContent = `${fmt(data.saved_percent, 1)}% ${t('savingSuffix')}`;
  $('#netNeed').textContent = fmt(data.net_crop_requirement_m3_day, 2);
  $('#dripNeed').textContent = fmt(data.smart_drip_m3_day, 2);

  const risk = data.salinity?.risk?.[currentLang] || data.salinity?.risk?.en || '—';
  const advice = data.salinity?.advice?.[currentLang] || data.salinity?.advice?.en || '';
  const region = data.region;
  const riskClass = data.salinity?.level === 'high' ? 'risk-high' : 'risk-moderate';
  $('#salinityRisk').textContent = `${t('salinityHeading')}: ${risk}`;
  $('#salinityNote').className = `salinity-note ${riskClass}`;
  $('#salinityAdvice').textContent = advice;

  const labels = [t('chartFlood'), t('chartDrip')];
  const values = [data.traditional_flood_m3_day, data.smart_drip_m3_day];
  drawChart(labels, values);
}

function drawChart(labels, values) {
  const canvas = $('#waterChart');
  if (!canvas || typeof Chart === 'undefined') return;
  const css = getComputedStyle(document.documentElement);
  const text = css.getPropertyValue('--muted').trim();
  const grid = css.getPropertyValue('--line').trim();
  if (waterChart) waterChart.destroy();
  waterChart = new Chart(canvas, {
    type: 'bar',
    data: {
      labels,
      datasets: [{
        data: values,
        backgroundColor: ['#a9c98d', '#23965d'],
        borderRadius: 9,
        borderSkipped: false,
        maxBarThickness: 64
      }]
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { callbacks: { label: (context) => `${fmt(context.parsed.y, 2)} m³ / day` } } },
      scales: {
        x: { grid: { display: false }, ticks: { color: text, font: { family: 'DM Sans', size: 10, weight: '600' } } },
        y: { beginAtZero: true, grid: { color: grid }, title: { display: true, text: t('chartAxis'), color: text, font: { family: 'DM Sans', size: 10 } }, ticks: { color: text, font: { family: 'DM Sans', size: 9 } } }
      }
    }
  });
}

function updateChartTheme() {
  if (!waterChart) return;
  const css = getComputedStyle(document.documentElement);
  const text = css.getPropertyValue('--muted').trim();
  const grid = css.getPropertyValue('--line').trim();
  waterChart.options.scales.x.ticks.color = text;
  waterChart.options.scales.y.ticks.color = text;
  waterChart.options.scales.y.title.color = text;
  waterChart.options.scales.y.grid.color = grid;
  waterChart.update();
}

async function submitWaterCalculation(event) {
  event.preventDefault();
  const errorEl = $('#calculatorError');
  errorEl.textContent = '';
  const area = Number($('#area').value);
  if (!Number.isFinite(area) || area < 0.01 || area > 10000) {
    errorEl.textContent = currentLang === 'uz' ? 'Maydon 0.01–10 000 gektar oralig‘ida bo‘lishi kerak.' : currentLang === 'ru' ? 'Площадь должна быть от 0,01 до 10 000 гектаров.' : 'Area must be between 0.01 and 10,000 hectares.';
    return;
  }
  const crop = $('#crop').value;
  const soil = $('#soil').value;
  const cropCustomName = $('#cropCustomName').value.trim();
  const soilCustomName = $('#soilCustomName').value.trim();
  if (crop === 'custom' && !cropCustomName) {
    errorEl.textContent = t('customCropLabel') + ': ' + t('customCropHint');
    $('#cropCustomName').focus();
    return;
  }
  if (soil === 'custom' && !soilCustomName) {
    errorEl.textContent = t('customSoilLabel') + ': ' + t('customSoilHint');
    $('#soilCustomName').focus();
    return;
  }
  const button = $('#waterForm button[type="submit"]');
  setBusy(button, true, t('calculating'));
  try {
    const response = await fetch('/api/calculate-water', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        region: $('#region').value, crop, soil, area,
        crop_custom_name: crop === 'custom' ? cropCustomName : null,
        soil_custom_name: soil === 'custom' ? soilCustomName : null
      })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || t('genericError'));
    window.lastWaterResult = data;
    window.lastWaterCalculatedAt = new Date().toISOString();
    renderWaterResult(data);
    persistAppState();
    void saveCloudWaterCalculation(data);
  } catch (error) {
    errorEl.textContent = error.message || t('genericError');
  } finally {
    setBusy(button, false);
  }
}

function setSelectedLeaf(file) {
  const errorEl = $('#doctorError');
  errorEl.textContent = '';
  if (!file) return;
  const validTypes = ['image/jpeg', 'image/png', 'image/webp'];
  if (!validTypes.includes(file.type)) { errorEl.textContent = t('uploadInvalid'); return; }
  if (file.size > 8 * 1024 * 1024) { errorEl.textContent = t('uploadLarge'); return; }
  selectedLeafFile = file;
  if (previewUrl) URL.revokeObjectURL(previewUrl);
  previewUrl = URL.createObjectURL(file);
  $('#leafPreview').src = previewUrl;
  $('#leafPreview').classList.remove('d-none');
  $('#uploadPlaceholder').classList.add('d-none');
  $('#fileName').textContent = file.name;
  $('#fileName').classList.remove('d-none');
  $('#analyzeButton').disabled = false;
  $('#doctorEmpty').classList.remove('d-none');
  $('#doctorResults').classList.add('d-none');
  window.lastLeafResult = null;
}

function renderLeafResult(data) {
  $('#doctorEmpty').classList.add('d-none');
  $('#doctorResults').classList.remove('d-none');
  const label = data.diagnosis?.[currentLang] || data.diagnosis?.en || '—';
  const steps = data.treatment_steps?.[currentLang] || data.treatment_steps?.en || [];
  const disclaimer = data.disclaimer?.[currentLang] || data.disclaimer?.en || '';
  $('#diagnosisLabel').textContent = label;
  $('#confidenceTag').textContent = t('confidenceLow');
  $('#treatmentList').innerHTML = steps.map((step) => `<li>${escapeHtml(step)}</li>`).join('');
  $('#diagnosisDisclaimer').textContent = disclaimer;
  const pip = $('.diagnosis-pip');
  pip.style.background = data.status === 'healthy' ? 'var(--green)' : data.status === 'spots' ? 'var(--red)' : 'var(--amber)';
}

async function analyzeLeaf() {
  const errorEl = $('#doctorError');
  errorEl.textContent = '';
  if (!selectedLeafFile) { errorEl.textContent = t('uploadInvalid'); return; }
  const button = $('#analyzeButton');
  setBusy(button, true, t('working'));
  const formData = new FormData();
  formData.append('file', selectedLeafFile);
  try {
    const response = await fetch('/api/analyze-leaf', { method: 'POST', body: formData });
    const data = await response.json();
    if (!response.ok) throw new Error(data.detail || t('genericError'));
    window.lastLeafResult = data;
    renderLeafResult(data);
  } catch (error) {
    errorEl.textContent = error.message || t('genericError');
  } finally {
    setBusy(button, false);
  }
}

// -----------------------------------------------------------------------------
// Browser persistence: calculator inputs, last result, preferences and journal.
// The API endpoints and their request/response formats remain unchanged.
// -----------------------------------------------------------------------------
const APP_STATE_KEY = 'agro-app-state-v2';
const GAME_SCORE_KEY = 'agro-high-score';
const JOURNAL_DRAFT_PREFIX = 'agro-journal-draft:';
const JOURNAL_ENTRIES_PREFIX = 'agro-journal-entries:';
const MAX_JOURNAL_ENTRIES = 40;
const DEFAULT_CALCULATOR = { region: 'tashkent_city', crop: 'cotton', soil: 'loamy', area: '1', cropCustomName: '', soilCustomName: '' };
let gameHighScore = 0;
let revealObserver = null;
let counterObserver = null;
let currentFirebaseUser = null;
let unsubscribeUserProfile = null;
let pendingSignupProfile = null;
let authUiInitialized = false;
window.lastWaterCalculatedAt = null;

function firebaseReady() {
  return Boolean(firebaseAuth && firestoreDb);
}

function setAuthMessage(message, type = 'error') {
  const element = $('#authMessage');
  if (!element) return;
  element.textContent = message || '';
  element.classList.toggle('d-none', !message);
  element.classList.toggle('is-success', type === 'success');
  element.classList.toggle('is-error', type !== 'success');
}

function translateFirebaseError(error) {
  const code = String(error?.code || '');
  const errors = {
    'auth/invalid-email': 'authInvalidEmail',
    'auth/user-not-found': 'authWrongCredentials',
    'auth/wrong-password': 'authWrongCredentials',
    'auth/invalid-credential': 'authWrongCredentials',
    'auth/email-already-in-use': 'authEmailInUse',
    'auth/weak-password': 'authWeakPassword',
    'auth/too-many-requests': 'authTooMany',
    'auth/network-request-failed': 'authNetwork',
    'auth/popup-closed-by-user': 'authPopupClosed',
    'auth/popup-blocked': 'authPopupBlocked',
    'auth/operation-not-allowed': 'authProviderDisabled',
    'auth/unauthorized-domain': 'authProviderDisabled',
    'auth/user-disabled': 'authWrongCredentials',
    'permission-denied': 'authCloudPermission',
    'firestore/permission-denied': 'authCloudPermission'
  };
  return t(errors[code] || 'authGeneric');
}

function setAuthUserUI(user, profile = {}) {
  const authNav = $('#authNavItem');
  const userNav = $('#userNavItem');
  const nameElement = $('#currentUserName');
  if (!authNav || !userNav) return;
  const signedIn = Boolean(user);
  authNav.classList.toggle('d-none', signedIn);
  userNav.classList.toggle('d-none', !signedIn);
  if (signedIn && nameElement) {
    const displayName = profile.fullName || user.displayName || user.email?.split('@')[0] || 'Farmer';
    nameElement.textContent = displayName;
    nameElement.title = user.email || '';
  }
}

function buildCloudWaterCalculation(result = window.lastWaterResult) {
  if (!result || typeof result !== 'object') return null;
  return {
    ...result,
    calculator: currentCalculatorValues(),
    calculatedAt: window.lastWaterCalculatedAt || new Date().toISOString()
  };
}

function applyCloudWaterCalculation(cloudCalculation) {
  if (!cloudCalculation || typeof cloudCalculation !== 'object') return;
  const result = cloudCalculation.result && typeof cloudCalculation.result === 'object'
    ? cloudCalculation.result : cloudCalculation;
  if (!Number.isFinite(Number(result.traditional_flood_m3_day)) ||
      !Number.isFinite(Number(result.smart_drip_m3_day))) return;

  const calculator = cloudCalculation.calculator || result.calculator || null;
  if (calculator) {
    ['region', 'crop', 'soil', 'area'].forEach((field) => {
      const control = $(`#${field}`);
      if (control && calculator[field] !== undefined) control.value = String(calculator[field]);
    });
    if ($('#cropCustomName') && calculator.cropCustomName !== undefined) $('#cropCustomName').value = String(calculator.cropCustomName || '');
    if ($('#soilCustomName') && calculator.soilCustomName !== undefined) $('#soilCustomName').value = String(calculator.soilCustomName || '');
    updateCustomInputVisibility();
  }
  window.lastWaterResult = result;
  window.lastWaterCalculatedAt = cloudCalculation.calculatedAt || result.calculatedAt || new Date().toISOString();
  renderWaterResult(result);
  persistAppState();
}

async function saveCloudPatch(fields) {
  if (!firebaseReady() || !currentFirebaseUser) return false;
  try {
    await setDoc(doc(firestoreDb, 'users', currentFirebaseUser.uid), {
      ...fields, updatedAt: serverTimestamp()
    }, { merge: true });
    return true;
  } catch (error) {
    console.error('Cloud profile update failed:', error);
    const status = $('#journalSaveStatus');
    if (status) status.textContent = t('authCloudError');
    return false;
  }
}

function saveCloudWaterCalculation(result) {
  const lastWaterCalc = buildCloudWaterCalculation(result);
  if (lastWaterCalc) void saveCloudPatch({ lastWaterCalc });
}

function saveCloudHighScore(score) {
  void saveCloudPatch({ highScore: score });
}

function applyCloudProfileData(profile) {
  if (!profile || typeof profile !== 'object') return;
  if (Array.isArray(profile.journalEntries)) {
    journalEntries = sanitizeJournalEntries(profile.journalEntries);
    persistJournalEntriesLocal();
    renderJournalEntries();
  }
  const remoteScore = Math.max(0, Math.floor(Number(profile.highScore) || 0));
  if (remoteScore > gameHighScore) {
    gameHighScore = remoteScore;
    try { localStorage.setItem(GAME_SCORE_KEY, String(gameHighScore)); } catch (_) { /* local storage is optional */ }
    updateGameStats();
    persistAppState();
  } else if (remoteScore < gameHighScore) {
    saveCloudHighScore(gameHighScore);
  }

  const remoteCalc = profile.lastWaterCalc;
  if (remoteCalc) {
    const remoteTime = Date.parse(remoteCalc.calculatedAt || '');
    const localTime = Date.parse(window.lastWaterCalculatedAt || '');
    if (!window.lastWaterResult || (Number.isFinite(remoteTime) && (!Number.isFinite(localTime) || remoteTime > localTime))) {
      applyCloudWaterCalculation(remoteCalc);
    }
  } else if (window.lastWaterResult) {
    saveCloudWaterCalculation(window.lastWaterResult);
  }
  setAuthUserUI(currentFirebaseUser, profile);
}

async function handleAuthState(user) {
  if (unsubscribeUserProfile) {
    unsubscribeUserProfile();
    unsubscribeUserProfile = null;
  }
  currentFirebaseUser = user || null;
  if (!user) pendingSignupProfile = null;
  restoreJournalDraft();
  loadJournalEntriesLocal();
  renderJournalEntries();
  setAuthUserUI(user);
  if (!user || !firestoreDb) return;

  const profileRef = doc(firestoreDb, 'users', user.uid);
  try {
    const snapshot = await getDoc(profileRef);
    if (currentFirebaseUser?.uid !== user.uid) return;
    const existing = snapshot.exists() ? snapshot.data() : {};
    const pending = pendingSignupProfile || {};
    const fullName = existing.fullName || pending.fullName || user.displayName || user.email?.split('@')[0] || 'Farmer';
    const region = existing.region || pending.region || 'tashkent_city';

    const localCalculation = buildCloudWaterCalculation();
    const remoteCalculation = existing.lastWaterCalc || null;
    const localTime = Date.parse(localCalculation?.calculatedAt || '');
    const remoteTime = Date.parse(remoteCalculation?.calculatedAt || '');
    const useRemoteCalculation = Boolean(remoteCalculation && (!localCalculation ||
      (Number.isFinite(remoteTime) && (!Number.isFinite(localTime) || remoteTime >= localTime))));
    const chosenCalculation = useRemoteCalculation ? remoteCalculation : localCalculation;

    const localScore = gameHighScore;
    const remoteScore = Math.max(0, Math.floor(Number(existing.highScore) || 0));
    gameHighScore = Math.max(localScore, remoteScore);
    try { localStorage.setItem(GAME_SCORE_KEY, String(gameHighScore)); } catch (_) { /* local storage is optional */ }
    updateGameStats();

    const localJournalEntries = loadJournalEntriesLocal();
    const cloudJournalEntries = sanitizeJournalEntries(existing.journalEntries || []);
    const mergedJournalEntries = mergeJournalEntries(cloudJournalEntries, localJournalEntries);
    journalEntries = mergedJournalEntries;
    persistJournalEntriesLocal();
    renderJournalEntries();

    const profileData = {
      fullName, region, email: user.email || existing.email || '',
      highScore: gameHighScore, lastWaterCalc: chosenCalculation || null,
      journalEntries: mergedJournalEntries,
      updatedAt: serverTimestamp()
    };
    if (!snapshot.exists()) profileData.createdAt = serverTimestamp();
    await setDoc(profileRef, profileData, { merge: true });
    if (currentFirebaseUser?.uid !== user.uid) return;

    if (useRemoteCalculation) applyCloudWaterCalculation(remoteCalculation);
    else if (chosenCalculation) persistAppState();
    pendingSignupProfile = null;
    setAuthUserUI(user, profileData);

    unsubscribeUserProfile = onSnapshot(profileRef, (profileSnapshot) => {
      if (!profileSnapshot.exists() || currentFirebaseUser?.uid !== user.uid) return;
      applyCloudProfileData(profileSnapshot.data());
    }, (error) => {
      console.error('Cloud profile subscription failed:', error);
      const status = $('#journalSaveStatus');
      if (status) status.textContent = t('authCloudError');
    });
  } catch (error) {
    console.error('Could not load or create the Firebase user profile:', error);
    setAuthUserUI(user);
    const status = $('#journalSaveStatus');
    if (status) status.textContent = translateFirebaseError(error);
  }
}

function initFirebaseAuth() {
  if (authUiInitialized) return;
  authUiInitialized = true;
  const setupNotice = $('#firebaseSetupNotice');
  if (setupNotice) {
    setupNotice.textContent = firebaseReady() ? '' : (firebaseInitError ? translateFirebaseError(firebaseInitError) : t('authSetupNotice'));
    setupNotice.classList.toggle('d-none', firebaseReady());
  }

  document.querySelectorAll('[data-auth-tab]').forEach((button) => {
    button.addEventListener('click', () => {
      const signup = button.dataset.authTab === 'signup';
      $('#signInForm')?.classList.toggle('d-none', signup);
      $('#signUpForm')?.classList.toggle('d-none', !signup);
      $('#authSignInTab')?.classList.toggle('active', !signup);
      $('#authSignUpTab')?.classList.toggle('active', signup);
      $('#authSignInTab')?.setAttribute('aria-selected', String(!signup));
      $('#authSignUpTab')?.setAttribute('aria-selected', String(signup));
      setAuthMessage('');
    });
  });

  const signInForm = $('#signInForm');
  signInForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    setAuthMessage('');
    if (!firebaseReady()) { setAuthMessage(t('authSetupRequired')); return; }
    const email = $('#authSignInEmail').value.trim();
    const password = $('#authSignInPassword').value;
    const submit = signInForm.querySelector('button[type="submit"]');
    setBusy(submit, true, t('authWorking'));
    try {
      await signInWithEmailAndPassword(firebaseAuth, email, password);
      setAuthMessage(t('authSignedIn'), 'success');
      bootstrap.Modal.getOrCreateInstance($('#authModal')).hide();
      signInForm.reset();
    } catch (error) {
      setAuthMessage(translateFirebaseError(error));
    } finally { setBusy(submit, false); }
  });

  const signUpForm = $('#signUpForm');
  signUpForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    setAuthMessage('');
    if (!firebaseReady()) { setAuthMessage(t('authSetupRequired')); return; }
    const fullName = $('#authFullName').value.trim();
    const region = $('#authRegion').value;
    const email = $('#authSignUpEmail').value.trim();
    const password = $('#authSignUpPassword').value;
    if (!fullName) { setAuthMessage(t('authGeneric')); return; }
    const submit = signUpForm.querySelector('button[type="submit"]');
    setBusy(submit, true, t('authWorking'));
    try {
      pendingSignupProfile = { fullName, region };
      const credential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      await updateProfile(credential.user, { displayName: fullName });
      setAuthMessage(t('authSignedUp'), 'success');
      bootstrap.Modal.getOrCreateInstance($('#authModal')).hide();
      signUpForm.reset();
    } catch (error) {
      pendingSignupProfile = null;
      setAuthMessage(translateFirebaseError(error));
    } finally { setBusy(submit, false); }
  });

  $('#googleSignInButton')?.addEventListener('click', async () => {
    setAuthMessage('');
    if (!firebaseReady()) { setAuthMessage(t('authSetupRequired')); return; }
    const button = $('#googleSignInButton');
    setBusy(button, true, t('authWorking'));
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await signInWithPopup(firebaseAuth, provider);
      bootstrap.Modal.getOrCreateInstance($('#authModal')).hide();
    } catch (error) { setAuthMessage(translateFirebaseError(error)); }
    finally { setBusy(button, false); }
  });

  $('#logoutButton')?.addEventListener('click', async () => {
    if (!firebaseAuth) return;
    try { await signOut(firebaseAuth); }
    catch (error) { console.error('Firebase logout failed:', error); setAuthMessage(translateFirebaseError(error)); }
  });

  if (firebaseReady()) {
    onAuthStateChanged(firebaseAuth, (user) => { void handleAuthState(user); });
  }
}

function readAppState() {
  try {
    const raw = localStorage.getItem(APP_STATE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch (error) {
    console.warn('Could not read saved Agro-Qo\'riqchi state:', error);
    return {};
  }
}

function currentCalculatorValues() {
  return {
    region: $('#region')?.value || DEFAULT_CALCULATOR.region,
    crop: $('#crop')?.value || DEFAULT_CALCULATOR.crop,
    soil: $('#soil')?.value || DEFAULT_CALCULATOR.soil,
    area: $('#area')?.value || DEFAULT_CALCULATOR.area,
    cropCustomName: $('#cropCustomName')?.value || '',
    soilCustomName: $('#soilCustomName')?.value || ''
  };
}

function persistAppState() {
  try {
    const state = {
      version: 2,
      calculator: currentCalculatorValues(),
      lastWaterResult: window.lastWaterResult || null,
      lastWaterCalculatedAt: window.lastWaterCalculatedAt || null,
      savedAt: new Date().toISOString()
    };
    localStorage.setItem(APP_STATE_KEY, JSON.stringify(state));
    saveJournalDraft();
    const saveStatus = $('#journalSaveStatus');
    if (saveStatus) saveStatus.textContent = t('journalSaved');
  } catch (error) {
    console.warn('Could not save Agro-Qo\'riqchi state:', error);
    const saveStatus = $('#journalSaveStatus');
    if (saveStatus) saveStatus.textContent = t('journalStorageError');
  }
}

function restoreAppState() {
  const state = readAppState();
  const calculator = state.calculator || {};
  ['region', 'crop', 'soil'].forEach((field) => {
    const control = $(`#${field}`);
    const allowed = control ? Array.from(control.options, (option) => option.value) : [];
    let savedValue = calculator[field];
    // Migrate the previous five-region selector value to the expanded list.
    if (field === 'region' && savedValue === 'tashkent') savedValue = 'tashkent_city';
    if (control && allowed.includes(savedValue)) control.value = savedValue;
  });
  if ($('#cropCustomName') && typeof calculator.cropCustomName === 'string') $('#cropCustomName').value = calculator.cropCustomName;
  if ($('#soilCustomName') && typeof calculator.soilCustomName === 'string') $('#soilCustomName').value = calculator.soilCustomName;
  if ($('#area') && typeof calculator.area === 'string' && calculator.area.trim()) {
    $('#area').value = calculator.area;
  }
  if (typeof state.notes === 'string' && state.notes.trim()) {
    try {
      const legacyGuestDraft = localStorage.getItem(`${JOURNAL_DRAFT_PREFIX}guest`);
      if (!legacyGuestDraft) localStorage.setItem(`${JOURNAL_DRAFT_PREFIX}guest`, state.notes);
    } catch (_) { /* local storage is optional */ }
  }
  restoreJournalDraft();

  // Keep only plausible response objects from our own calculator endpoint.
  const result = state.lastWaterResult;
  if (result && typeof result === 'object' &&
      Number.isFinite(Number(result.traditional_flood_m3_day)) &&
      Number.isFinite(Number(result.smart_drip_m3_day))) {
    window.lastWaterResult = result;
    window.lastWaterCalculatedAt = state.lastWaterCalculatedAt || result.calculatedAt || null;
  } else {
    window.lastWaterResult = null;
    window.lastWaterCalculatedAt = null;
  }

  try {
    const storedScore = Number(localStorage.getItem(GAME_SCORE_KEY) || 0);
    gameHighScore = Number.isFinite(storedScore) && storedScore > 0 ? Math.floor(storedScore) : 0;
  } catch (_) {
    gameHighScore = 0;
  }
}

function clearSavedData() {
  if (!window.confirm(t('clearConfirm'))) return;
  const activeDraftKey = journalDraftKey();
  const activeEntriesKey = journalEntriesKey();
  [APP_STATE_KEY, GAME_SCORE_KEY, activeDraftKey, activeEntriesKey, 'agro-language', 'agro-theme'].forEach((key) => {
    try { localStorage.removeItem(key); } catch (_) { /* storage may be unavailable */ }
  });

  window.lastWaterResult = null;
  $('#region').value = DEFAULT_CALCULATOR.region;
  $('#crop').value = DEFAULT_CALCULATOR.crop;
  $('#soil').value = DEFAULT_CALCULATOR.soil;
  $('#area').value = DEFAULT_CALCULATOR.area;
  $('#cropCustomName').value = '';
  $('#soilCustomName').value = '';
  updateCustomInputVisibility();
  $('#fieldNotes').value = '';
  journalEntries = [];
  renderJournalEntries();
  $('#calculatorError').textContent = '';
  $('#emptyResults').classList.remove('d-none');
  $('#waterResults').classList.add('d-none');
  applyLanguage('uz');
  applyTheme('light');
  resetGame(true);
  if (currentFirebaseUser) void saveCloudPatch({ journalEntries: [], highScore: 0, lastWaterCalc: null });
  // applyLanguage/applyTheme write default preferences; remove those too so
  // the next visit starts from the normal defaults rather than saved choices.
  [APP_STATE_KEY, GAME_SCORE_KEY, 'agro-language', 'agro-theme'].forEach((key) => {
    try { localStorage.removeItem(key); } catch (_) { /* storage may be unavailable */ }
  });
  $('#journalSaveStatus').textContent = t('clearDone');
}

// -----------------------------------------------------------------------------
// Scroll reveal and one-shot hero statistic counters.
// -----------------------------------------------------------------------------
function observeRevealElements(root = document) {
  document.documentElement.classList.add('js-enabled');
  const elements = root.querySelectorAll ? root.querySelectorAll('.reveal-on-scroll, [data-reveal], .section-heading, .region-card, .form-panel, .result-panel, .upload-panel, .diagnosis-panel, .hero-copy, .hero-visual') : [];
  elements.forEach((element) => element.classList.add('reveal-on-scroll'));
  if (!('IntersectionObserver' in window) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    elements.forEach((element) => element.classList.add('is-visible'));
    return;
  }
  if (!revealObserver) {
    revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -35px 0px' });
  }
  elements.forEach((element) => {
    if (!element.classList.contains('is-visible')) revealObserver.observe(element);
  });
}

function animateCounter(element) {
  if (element.dataset.counted === 'true') return;
  element.dataset.counted = 'true';
  const target = Math.max(0, Number(element.dataset.count) || 0);
  const suffix = element.dataset.suffix || '';
  const duration = 1000;
  const start = performance.now();
  const reduceMotion = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  if (reduceMotion) {
    element.textContent = `${target}${suffix}`;
    return;
  }
  element.textContent = `0${suffix}`;
  const tick = (now) => {
    const progress = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - progress, 3);
    element.textContent = `${Math.round(target * eased)}${suffix}`;
    if (progress < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function initCounters() {
  const counters = document.querySelectorAll('[data-counter]');
  if (!counters.length) return;
  counters.forEach((element) => { element.textContent = `0${element.dataset.suffix || ''}`; });
  if (!('IntersectionObserver' in window) || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) {
    counters.forEach(animateCounter);
    return;
  }
  counterObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.6 });
  counters.forEach((counter) => counterObserver.observe(counter));
}

// -----------------------------------------------------------------------------
// Tomchi Tutuvchi / Smart Drop Catcher. Canvas-only; no backend dependency.
// -----------------------------------------------------------------------------
const game = {
  canvas: null, context: null, width: 0, height: 0, running: false,
  raf: 0, lastFrame: 0, spawnTimer: 0, drops: [], score: 0, lives: 3,
  playerX: 0, playerWidth: 88, playerHeight: 22, pointerActive: false
};

function resizeGameCanvas() {
  if (!game.canvas || !game.context) return;
  const rect = game.canvas.getBoundingClientRect();
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  game.width = Math.max(1, rect.width);
  game.height = Math.max(1, rect.height);
  game.canvas.width = Math.round(game.width * dpr);
  game.canvas.height = Math.round(game.height * dpr);
  game.context.setTransform(dpr, 0, 0, dpr, 0, 0);
  game.playerX = Math.min(game.width - game.playerWidth / 2, Math.max(game.playerWidth / 2, game.playerX || game.width / 2));
  drawGame();
}

function recordNewHighScore(score) {
  const nextScore = Math.max(0, Math.floor(Number(score) || 0));
  if (nextScore <= gameHighScore) return;
  gameHighScore = nextScore;
  try { localStorage.setItem(GAME_SCORE_KEY, String(gameHighScore)); } catch (_) { /* local storage is optional */ }
  updateGameStats();
  persistAppState();
  saveCloudHighScore(gameHighScore);
}

function updateGameStats() {
  const scoreEl = $('#gameScore');
  const recordEl = $('#gameHighScore');
  const livesEl = $('#gameLives');
  const startEl = $('#gameStartButton');
  if (scoreEl) scoreEl.textContent = String(game.score);
  if (recordEl) recordEl.textContent = String(gameHighScore);
  if (livesEl) livesEl.textContent = String(game.lives);
  if (startEl) startEl.textContent = game.running ? t('gameRestart') : (game.score || game.lives < 3 ? t('gameRestart') : t('gameStart'));
}

function setGameStatus(key) {
  const status = $('#gameStatus');
  if (status) status.textContent = t(key);
}

function startGame() {
  if (game.raf) cancelAnimationFrame(game.raf);
  game.running = true;
  game.lastFrame = 0;
  game.spawnTimer = 0;
  game.drops = [];
  game.score = 0;
  game.lives = 3;
  game.playerX = game.width / 2;
  $('#gameOverlay').classList.add('d-none');
  $('#gameCanvas').focus({ preventScroll: true });
  setGameStatus('gamePlayingStatus');
  updateGameStats();
  game.raf = requestAnimationFrame(gameLoop);
}

function endGame() {
  game.running = false;
  if (game.raf) cancelAnimationFrame(game.raf);
  game.raf = 0;
  if (game.score > gameHighScore) recordNewHighScore(game.score);
  updateGameStats();
  setGameStatus('gameOverStatus');
  $('#gameOverlay').classList.remove('d-none');
  $('#gameOverlay strong').textContent = t('gameOverStatus');
  $('#gameOverlay p').textContent = `${t('gameScoreLabel')}: ${game.score} • ${t('gameRecordLabel')}: ${gameHighScore}`;
  drawGame();
}

function resetGame(clearRecord = false) {
  if (game.raf) cancelAnimationFrame(game.raf);
  game.running = false;
  game.raf = 0;
  game.drops = [];
  game.score = 0;
  game.lives = 3;
  if (clearRecord) gameHighScore = 0;
  if (game.canvas) {
    $('#gameOverlay').classList.remove('d-none');
    $('#gameOverlay strong').textContent = t('gameReadyTitle');
    $('#gameOverlay p').textContent = t('gameReadyText');
  }
  setGameStatus('gameReadyStatus');
  updateGameStats();
  drawGame();
}

function spawnDrop() {
  const isDirty = Math.random() < 0.23;
  const radius = 8 + Math.random() * 4;
  game.drops.push({
    x: radius + Math.random() * Math.max(1, game.width - radius * 2),
    y: -20,
    radius,
    speed: 135 + Math.random() * 75 + Math.min(100, game.score * 0.65),
    dirty: isDirty
  });
}

function drawDrop(ctx, drop) {
  const r = drop.radius;
  ctx.save();
  ctx.translate(drop.x, drop.y);
  ctx.fillStyle = drop.dirty ? '#ed665b' : '#31a9f2';
  ctx.shadowColor = drop.dirty ? 'rgba(237,102,91,.3)' : 'rgba(49,169,242,.35)';
  ctx.shadowBlur = 12;
  ctx.beginPath();
  ctx.moveTo(0, -r * 1.45);
  ctx.bezierCurveTo(r * 0.9, -r * 0.25, r * 1.25, r * 0.55, 0, r);
  ctx.bezierCurveTo(-r * 1.25, r * 0.55, -r * 0.9, -r * 0.25, 0, -r * 1.45);
  ctx.fill();
  ctx.restore();
}

function drawGame() {
  if (!game.context || !game.width || !game.height) return;
  const ctx = game.context;
  const w = game.width;
  const h = game.height;
  const groundY = h - 26;
  ctx.clearRect(0, 0, w, h);

  const background = ctx.createLinearGradient(0, 0, 0, h);
  background.addColorStop(0, document.documentElement.dataset.theme === 'dark' ? '#15362d' : '#e9f7f1');
  background.addColorStop(1, document.documentElement.dataset.theme === 'dark' ? '#10261f' : '#f8fcf8');
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, w, h);

  ctx.save();
  ctx.strokeStyle = document.documentElement.dataset.theme === 'dark' ? 'rgba(180,230,205,.08)' : 'rgba(45,125,85,.09)';
  ctx.lineWidth = 1;
  for (let x = 24; x < w; x += 44) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, groundY); ctx.stroke();
  }
  for (let y = 28; y < groundY; y += 42) {
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
  }
  ctx.restore();

  ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? '#1d4937' : '#d6ead3';
  ctx.fillRect(0, groundY, w, h - groundY);
  ctx.fillStyle = document.documentElement.dataset.theme === 'dark' ? '#56c88a' : '#218d58';
  ctx.fillRect(0, groundY, w, 3);

  game.drops.forEach((drop) => drawDrop(ctx, drop));

  // Draw the smart sensor-bucket as a rounded catcher with a small sensor light.
  const px = game.playerX;
  const py = h - 22;
  ctx.save();
  ctx.translate(px, py);
  ctx.shadowColor = 'rgba(17,118,73,.25)';
  ctx.shadowBlur = 12;
  ctx.fillStyle = '#167c50';
  ctx.beginPath();
  ctx.moveTo(-game.playerWidth / 2, -game.playerHeight / 2);
  ctx.lineTo(game.playerWidth / 2, -game.playerHeight / 2);
  ctx.lineTo(game.playerWidth / 2 - 9, game.playerHeight / 2);
  ctx.lineTo(-game.playerWidth / 2 + 9, game.playerHeight / 2);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#c5e98a';
  ctx.fillRect(-game.playerWidth / 2 + 8, -game.playerHeight / 2 - 4, game.playerWidth - 16, 5);
  ctx.fillStyle = '#e8fff0';
  ctx.beginPath(); ctx.arc(0, -2, 4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function gameLoop(timestamp) {
  if (!game.running) return;
  const delta = game.lastFrame ? Math.min((timestamp - game.lastFrame) / 1000, 0.045) : 0;
  game.lastFrame = timestamp;
  game.spawnTimer += delta;
  const spawnEvery = Math.max(0.34, 0.92 - game.score / 650);
  if (game.spawnTimer >= spawnEvery) {
    game.spawnTimer = 0;
    spawnDrop();
  }

  const catcherY = game.height - 22;
  game.drops = game.drops.filter((drop) => {
    drop.y += drop.speed * delta;
    const caught = drop.y + drop.radius >= catcherY - game.playerHeight / 2 &&
      drop.y - drop.radius <= catcherY + game.playerHeight / 2 &&
      Math.abs(drop.x - game.playerX) <= game.playerWidth / 2 + drop.radius * 0.5;
    if (caught) {
      if (drop.dirty) game.lives -= 1;
      else game.score += 10;
      updateGameStats();
      if (game.score > gameHighScore) recordNewHighScore(game.score);
      return false;
    }
    return drop.y - drop.radius <= game.height + 8;
  });

  drawGame();
  if (game.lives <= 0) {
    endGame();
    return;
  }
  game.raf = requestAnimationFrame(gameLoop);
}

function movePlayerFromPointer(event) {
  if (!game.canvas) return;
  const rect = game.canvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  game.playerX = Math.min(game.width - game.playerWidth / 2, Math.max(game.playerWidth / 2, x));
  drawGame();
}

function handleGameKeyboard(event) {
  if (!game.running || !['ArrowLeft', 'ArrowRight'].includes(event.key)) return;
  const active = document.activeElement;
  if (active && /INPUT|TEXTAREA|SELECT/.test(active.tagName)) return;
  event.preventDefault();
  const direction = event.key === 'ArrowLeft' ? -1 : 1;
  game.playerX = Math.min(game.width - game.playerWidth / 2, Math.max(game.playerWidth / 2, game.playerX + direction * 34));
  drawGame();
}

function initGame() {
  game.canvas = $('#gameCanvas');
  const startButton = $('#gameStartButton');
  if (!game.canvas || !startButton) {
    console.warn('Agro-Qo\'riqchi game: required canvas or start button was not found.');
    return;
  }

  try {
    game.context = game.canvas.getContext('2d');
  } catch (error) {
    console.error('Agro-Qo\'riqchi game: canvas is not available.', error);
    return;
  }
  if (!game.context) {
    console.error('Agro-Qo\'riqchi game: this browser does not support 2D canvas.');
    return;
  }

  resizeGameCanvas();
  startButton.addEventListener('click', startGame);
  game.canvas.addEventListener('pointermove', movePlayerFromPointer);
  game.canvas.addEventListener('pointerdown', (event) => {
    game.canvas.focus({ preventScroll: true });
    movePlayerFromPointer(event);
  });
  document.addEventListener('keydown', handleGameKeyboard);
  window.addEventListener('resize', resizeGameCanvas, { passive: true });
  if ('ResizeObserver' in window) {
    const observer = new ResizeObserver(resizeGameCanvas);
    observer.observe(game.canvas);
  }
  resetGame(false);
}

function updateCustomInputVisibility() {
  const cropIsCustom = $('#crop')?.value === 'custom';
  const soilIsCustom = $('#soil')?.value === 'custom';
  $('#cropCustomWrap')?.classList.toggle('d-none', !cropIsCustom);
  $('#soilCustomWrap')?.classList.toggle('d-none', !soilIsCustom);
  if ($('#cropCustomName')) $('#cropCustomName').required = cropIsCustom;
  if ($('#soilCustomName')) $('#soilCustomName').required = soilIsCustom;
}

function journalScope() {
  return currentFirebaseUser?.uid || 'guest';
}

function journalDraftKey() {
  return `${JOURNAL_DRAFT_PREFIX}${journalScope()}`;
}

function journalEntriesKey() {
  return `${JOURNAL_ENTRIES_PREFIX}${journalScope()}`;
}

let journalEntries = [];

function saveJournalDraft() {
  const notes = $('#fieldNotes');
  if (!notes) return;
  try {
    localStorage.setItem(journalDraftKey(), notes.value || '');
  } catch (error) {
    console.warn('Could not save journal draft:', error);
    const status = $('#journalSaveStatus');
    if (status) status.textContent = t('journalStorageError');
  }
}

function restoreJournalDraft() {
  const notes = $('#fieldNotes');
  if (!notes) return;
  try {
    notes.value = localStorage.getItem(journalDraftKey()) || '';
  } catch (_) {
    notes.value = '';
  }
}

function sanitizeJournalEntries(entries) {
  if (!Array.isArray(entries)) return [];
  return entries
    .filter((entry) => entry && typeof entry.text === 'string' && entry.text.trim())
    .map((entry) => ({
      id: String(entry.id || `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`),
      text: entry.text.trim().slice(0, 5000),
      createdAt: entry.createdAt || new Date().toISOString()
    }))
    .slice(0, MAX_JOURNAL_ENTRIES);
}

function mergeJournalEntries(primary, secondary) {
  const merged = new Map();
  [...sanitizeJournalEntries(primary), ...sanitizeJournalEntries(secondary)].forEach((entry) => {
    merged.set(entry.id, entry);
  });
  return Array.from(merged.values())
    .sort((a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt))
    .slice(0, MAX_JOURNAL_ENTRIES);
}

function persistJournalEntriesLocal() {
  try {
    localStorage.setItem(journalEntriesKey(), JSON.stringify(sanitizeJournalEntries(journalEntries)));
  } catch (error) {
    console.warn('Could not save journal cards locally:', error);
  }
}

function loadJournalEntriesLocal() {
  try {
    const raw = localStorage.getItem(journalEntriesKey());
    journalEntries = raw ? sanitizeJournalEntries(JSON.parse(raw)) : [];
  } catch (_) {
    journalEntries = [];
  }
  return journalEntries;
}

function formatJournalDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat(localeFor(currentLang), {
    dateStyle: 'medium', timeStyle: 'short'
  }).format(date);
}

function renderJournalEntries() {
  const container = $('#journalEntries');
  if (!container) return;
  const entries = sanitizeJournalEntries(journalEntries);
  if (!entries.length) {
    container.innerHTML = `<p class="journal-empty">${escapeHtml(t('journalEmpty'))}</p>`;
    return;
  }
  container.innerHTML = entries.map((entry) => `
    <article class="journal-entry-card" data-journal-entry="${escapeHtml(entry.id)}">
      <div class="journal-entry-top">
        <time datetime="${escapeHtml(entry.createdAt)}">${escapeHtml(formatJournalDate(entry.createdAt))}</time>
        <button class="journal-delete-entry" type="button" data-delete-journal="${escapeHtml(entry.id)}">${escapeHtml(t('journalDelete'))}</button>
      </div>
      <p>${escapeHtml(entry.text).replace(/\n/g, '<br>')}</p>
    </article>
  `).join('');
}

async function addJournalEntry() {
  const notes = $('#fieldNotes');
  const text = notes?.value?.trim() || '';
  if (!text) {
    notes?.focus();
    return;
  }
  const entry = {
    id: (window.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`),
    text: text.slice(0, 5000),
    createdAt: new Date().toISOString()
  };
  journalEntries = mergeJournalEntries([entry], journalEntries);
  persistJournalEntriesLocal();
  renderJournalEntries();
  notes.value = '';
  saveJournalDraft();
  const status = $('#journalSaveStatus');
  if (currentFirebaseUser && firebaseReady()) {
    const synced = await saveCloudPatch({ journalEntries });
    if (status) status.textContent = synced ? t('journalCloudSaved') : t('journalCloudError');
  } else if (status) {
    status.textContent = t('journalLocalSaved');
  }
}

async function deleteJournalEntry(entryId) {
  if (!window.confirm(t('journalDeleteConfirm'))) return;
  journalEntries = journalEntries.filter((entry) => entry.id !== entryId);
  persistJournalEntriesLocal();
  renderJournalEntries();
  if (currentFirebaseUser && firebaseReady()) {
    const synced = await saveCloudPatch({ journalEntries });
    const status = $('#journalSaveStatus');
    if (status && !synced) status.textContent = t('journalCloudError');
  }
}

function initJournal() {
  const notes = $('#fieldNotes');
  const clearButton = $('#clearSavedData');
  const addButton = $('#addJournalEntry');
  const entriesContainer = $('#journalEntries');
  loadJournalEntriesLocal();
  if (notes) {
    notes.addEventListener('input', () => {
      saveJournalDraft();
      const status = $('#journalSaveStatus');
      if (status) status.textContent = t('journalSaved');
    });
    notes.addEventListener('change', saveJournalDraft);
    notes.addEventListener('keydown', (event) => {
      if ((event.ctrlKey || event.metaKey) && event.key === 'Enter') {
        event.preventDefault();
        void addJournalEntry();
      }
    });
  }
  if (addButton) addButton.addEventListener('click', () => { void addJournalEntry(); });
  if (entriesContainer) {
    entriesContainer.addEventListener('click', (event) => {
      const button = event.target.closest('[data-delete-journal]');
      if (button) void deleteJournalEntry(button.dataset.deleteJournal);
    });
  }
  if (clearButton) clearButton.addEventListener('click', clearSavedData);
  renderJournalEntries();
}

let appInitialized = false;
function init() {
  if (appInitialized) return;
  appInitialized = true;

  const year = $('#yearNow');
  if (year) year.textContent = new Date().getFullYear();

  // Restore before applying language/theme so the page opens in the saved state.
  restoreAppState();
  let savedLang = 'uz';
  let savedTheme = 'light';
  try {
    savedLang = localStorage.getItem('agro-language') || 'uz';
    savedTheme = localStorage.getItem('agro-theme') || 'light';
  } catch (_) { /* use defaults when storage is blocked */ }

  try { applyLanguage(savedLang); } catch (error) { console.error('Language setup failed:', error); }
  try { applyTheme(savedTheme); } catch (error) { console.error('Theme setup failed:', error); }
  updateCustomInputVisibility();

  document.querySelectorAll('.lang-btn').forEach((button) => {
    button.addEventListener('click', () => applyLanguage(button.dataset.lang));
  });
  const themeToggle = $('#themeToggle');
  if (themeToggle) themeToggle.addEventListener('click', () => applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));

  const waterForm = $('#waterForm');
  if (waterForm) waterForm.addEventListener('submit', submitWaterCalculation);
  const analyzeButton = $('#analyzeButton');
  if (analyzeButton) analyzeButton.addEventListener('click', analyzeLeaf);
  ['region', 'crop', 'soil', 'area', 'cropCustomName', 'soilCustomName'].forEach((id) => {
    const control = $(`#${id}`);
    if (!control) return;
    control.addEventListener('input', persistAppState);
    control.addEventListener('change', () => {
      if (id === 'crop' || id === 'soil') updateCustomInputVisibility();
      persistAppState();
    });
  });
  const refreshRegionsButton = $('#refreshRegions');
  if (refreshRegionsButton) refreshRegionsButton.addEventListener('click', () => loadRegions({ manual: true }));
  if (regionAutoRefreshTimer) clearInterval(regionAutoRefreshTimer);
  regionAutoRefreshTimer = window.setInterval(() => loadRegions(), 15 * 60 * 1000);
  initJournal();

  // Leaf upload interactions remain independent from the game and journal.
  const dropZone = $('#dropZone');
  const fileInput = $('#leafFile');
  if (dropZone && fileInput) {
    dropZone.addEventListener('click', (event) => {
      if (event.target === fileInput) return;
      fileInput.click();
    });
    dropZone.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); fileInput.click(); }
    });
    fileInput.addEventListener('change', () => setSelectedLeaf(fileInput.files?.[0]));
    ['dragenter', 'dragover'].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
      event.preventDefault(); event.stopPropagation(); dropZone.classList.add('dragover');
    }));
    ['dragleave', 'drop'].forEach((eventName) => dropZone.addEventListener(eventName, (event) => {
      event.preventDefault(); event.stopPropagation(); dropZone.classList.remove('dragover');
    }));
    dropZone.addEventListener('drop', (event) => setSelectedLeaf(event.dataTransfer?.files?.[0]));
  }

  // These UI features must still initialize even if the dashboard API is offline.
  try { observeRevealElements(); } catch (error) { console.error('Scroll reveal setup failed:', error); }
  try { initCounters(); } catch (error) { console.error('Counter setup failed:', error); }
  try { initGame(); } catch (error) { console.error('Game setup failed:', error); }
  try { initFirebaseAuth(); } catch (error) { console.error('Firebase UI setup failed:', error); }

  if (window.lastWaterResult) {
    try { renderWaterResult(window.lastWaterResult); } catch (error) { console.error('Saved calculation could not be rendered:', error); }
  }
  persistAppState();
  loadRegions();
}

// The readyState guard also supports pages where this script is dynamically injected.
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', init, { once: true });
} else {
  init();
}

