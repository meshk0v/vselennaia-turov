// Все факты — с vselennaiaturov.ru (тексты главной, фото поездок, отзывы).
// Даты и цены конкретных трипов на сайте подгружаются из каталога Tilda, поэтому
// здесь их нет: ассистент честно предлагает уточнить их у Валерии.
window.DATA = {
  CONTACTS: {
    telegram: 'https://t.me/valerie_travel_tours',
    instagram: 'https://www.instagram.com/valerietravel_',
    vk: 'https://vk.com/valerie_travel_official',
    email: 'vselennaia.turov@mail.ru',
    catalogue: 'https://vselennaiaturov.ru/catalogue',
  },

  STATS: [
    { n: 2019, label: 'вожу группы с августа', plain: true },
    { n: 185, label: 'авторских трипов', plus: true },
    { n: 40, label: 'стран мира' },
    { n: 5, label: 'континентов' },
    { n: 1300, label: 'счастливых путешественников', plus: true },
  ],

  // region: russia | cis | europe | exotic ; types: sea | city | nature
  // len: подходящая длительность — short (до 4 дней) | mid (4–7) | long (7+)
  // cost: 1 — бюджетнее, 3 — дороже (относительно, для подбора)
  DIRECTIONS: [
    {
      id: 'turkey', name: 'Турция', catalog: true, img: 'assets/img/istanbul.webp',
      lead: 'Стамбул с его крышами, чайками и Босфором — и изыски вкуснейшей турецкой кухни.',
      region: ['europe', 'exotic'], types: ['city', 'sea'], len: ['mid', 'long'], cost: 2,
      tags: ['Стамбул', 'кухня', 'море'],
    },
    {
      id: 'russia', name: 'Россия', catalog: true, img: 'assets/img/trip-karelia.webp',
      lead: 'Карелия и Рускеала, Питер, Калининград, Йошкар-Ола, Мурманск и ледокол «Ленин».',
      region: ['russia'], types: ['nature', 'city'], len: ['short', 'mid'], cost: 1,
      tags: ['Карелия', 'Калининград', 'Мурманск'],
    },
    {
      id: 'georgia', name: 'Грузия', catalog: true, art: 'georgia',
      lead: 'Горы, тёплое гостеприимство и долгие застолья — одно из направлений каталога.',
      region: ['cis'], types: ['nature', 'city'], len: ['short', 'mid'], cost: 1,
      tags: ['горы', 'застолья', 'СНГ'],
    },
    {
      id: 'france', name: 'Франция', catalog: true, art: 'france',
      lead: 'Прогулки по Елисейским полям и вечерний Париж в компании единомышленников.',
      region: ['europe'], types: ['city'], len: ['mid'], cost: 3,
      tags: ['Париж', 'сити-тур'],
    },
    {
      id: 'morocco', name: 'Марокко', catalog: true, art: 'morocco',
      lead: 'Экзотика Северной Африки и купание в Атлантическом океане.',
      region: ['exotic'], types: ['sea', 'city'], len: ['long'], cost: 3,
      tags: ['Атлантика', 'экзотика'],
    },
    {
      id: 'italy', name: 'Италия', img: 'assets/img/trip-rome.webp',
      lead: 'Колизей, апероль на крышах Рима и каналы Венеции.',
      region: ['europe'], types: ['city'], len: ['mid'], cost: 3,
      tags: ['Рим', 'Венеция'],
    },
    {
      id: 'montenegro', name: 'Черногория', img: 'assets/img/trip-kotor.webp',
      lead: 'Невероятные красоты: Которский залив, горные серпантины и Адриатика.',
      region: ['europe'], types: ['sea', 'nature'], len: ['mid', 'long'], cost: 2,
      tags: ['Котор', 'Адриатика', 'горы'],
    },
    {
      id: 'hungary', name: 'Венгрия', art: 'hungary',
      lead: 'Будапешт: термальные источники, мосты над Дунаем и уютные мини-группы.',
      region: ['europe'], types: ['city'], len: ['short', 'mid'], cost: 2,
      tags: ['Будапешт', 'термы'],
    },
    {
      id: 'balkans', name: 'Евротур по Балканам', img: 'assets/img/trip-mostar.webp',
      lead: 'Несколько стран за одну поездку: Сербия, Словения, Австрия, Словакия, Мостар.',
      region: ['europe'], types: ['city', 'nature'], len: ['long'], cost: 2,
      tags: ['несколько стран', 'Мостар'],
    },
    {
      id: 'cuba', name: 'Куба', art: 'cuba',
      lead: 'Далёкая экзотика: Атлантический океан, ретро-машины и музыка на улицах.',
      region: ['exotic'], types: ['sea'], len: ['long'], cost: 3,
      tags: ['океан', 'экзотика'],
    },
    {
      id: 'ireland', name: 'Ирландия', art: 'ireland',
      lead: 'Старинные замки, зелёные холмы и суровая атлантическая природа.',
      region: ['europe'], types: ['nature', 'city'], len: ['mid'], cost: 3,
      tags: ['замки', 'природа'],
    },
  ],

  PAINS: [
    { q: 'Хочешь разделить эмоции с другими', a: 'Мы едем группой единомышленников: новые друзья появляются уже в первый вечер, а кто-то даже встречал любовь (да-да, такое тоже случалось).' },
    { q: 'Не знаешь языка и боишься потеряться', a: 'Организатор рядом всю поездку: маршрут, трансферы, бронирования и общение — на нас. Тебе остаётся впечатляться.' },
    { q: 'Переживаешь, что это слишком дорого', a: 'Трипы собираются под разный бюджет — от коротких поездок по России до дальней экзотики. Стоимость конкретного трипа Валерия подскажет сразу.' },
    { q: 'Не хочешь ехать в одиночестве', a: 'Многие приезжают одни — а возвращаются с компанией, с которой потом летят снова.' },
  ],

  GALLERY: [
    { img: 'assets/img/trip-rome.webp', cap: 'Рим, Колизей' },
    { img: 'assets/img/trip-karelia.webp', cap: 'Карелия, Рускеала' },
    { img: 'assets/img/trip-kotor.webp', cap: 'Черногория, Котор' },
    { img: 'assets/img/trip-istanbul.webp', cap: 'Стамбул' },
    { img: 'assets/img/trip-mostar.webp', cap: 'Мостар' },
    { img: 'assets/img/trip-murmansk.webp', cap: 'Мурманск, ледокол «Ленин»' },
    { img: 'assets/img/trip-zipline.webp', cap: 'Зиплайн в горах' },
    { img: 'assets/img/trip-masterclass.webp', cap: 'Кулинарный мастер-класс' },
    { img: 'assets/img/trip-yoshkar-ola.webp', cap: 'Йошкар-Ола' },
    { img: 'assets/img/trip-winter.webp', cap: 'Зимний трип' },
    { img: 'assets/img/trip-mountains.webp', cap: 'На смотровой' },
    { img: 'assets/img/trip-dinner.webp', cap: 'Ужин всей группой' },
  ],

  REVIEWS: 25,

  TEAM: [
    { name: 'Валерия', role: 'Основатель Valerie Travel, организатор', img: 'assets/img/valeria.webp', text: 'С 2019 года провела более 185 авторских трипов в 40 странах и сделала счастливыми больше 1300 путешественников.' },
    { name: 'Ирина', role: 'Трипмейкер', img: 'assets/img/irina.webp', text: 'Трипмейкер команды Valerie Travel.', link: 'https://vselennaiaturov.ru/tourmaker/irina' },
    { name: 'Валентина', role: 'Трипмейкер', img: 'assets/img/valentina.webp', text: 'Трипмейкер команды Valerie Travel.', link: 'https://vselennaiaturov.ru/valentina/tourmaker' },
  ],

  ADS: [
    { name: '1 объявление', price: 3000, note: 'Разовое размещение вашего тура' },
    { name: 'Месяц', price: 7000, note: 'До 5 объявлений в течение месяца', hot: true },
    { name: 'Год', price: 24000, note: 'До 5 объявлений каждый месяц' },
  ],
};
