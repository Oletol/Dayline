'use strict';
const London = (()=>{
const catalog={
 "id": "london",
 "title": "Детективный Лондон|London Mysteries",
 "rig": "custom",
 "screens": [
  "journey",
  "character",
  "mounts",
  "skills",
  "stats",
  "talents",
  "relics",
  "looks",
  "gear"
 ],
 "backdrops": {
  "journey": "assets/london/journey.jpg",
  "character": "assets/london/character.jpg",
  "mounts": "assets/london/mounts.jpg",
  "skills": "assets/london/skills.jpg",
  "stats": "assets/london/stats.jpg",
  "talents": "assets/london/talents.jpg",
  "relics": "assets/london/relics.jpg",
  "looks": "assets/london/looks.jpg",
  "gear": "assets/london/gear.jpg"
 },
 "slots": {
  "head": "Ободки|Headbands",
  "shoulders": "Шарфы|Scarves",
  "chest": "Пальто|Coats",
  "arms": "Часы|Watches",
  "boots": "Ботинки|Boots",
  "charm": "Броши|Brooches",
  "cape": "Сумки|Bags",
  "belt": "Ремни|Belts",
  "ring": "Кольца|Rings",
  "weapon": "Инструменты|Tools",
  "friend": "Спутники|Companions",
  "scene": "Адреса|Locations",
  "tome": "Записные книжки|Notebooks"
 },
 "looks": [
  {
   "key": "look-0",
   "type": "look",
   "i": 0,
   "name": "Джемпер · Темза|Knit · Thames",
   "level": 1,
   "cost": 0
  },
  {
   "key": "look-1",
   "type": "look",
   "i": 1,
   "name": "Блузка · Темза|Blouse · Thames",
   "level": 3,
   "cost": 90
  },
  {
   "key": "look-2",
   "type": "look",
   "i": 2,
   "name": "Жилет · Темза|Waistcoat · Thames",
   "level": 5,
   "cost": 150
  },
  {
   "key": "look-3",
   "type": "look",
   "i": 3,
   "name": "Джемпер · Сухое вино|Knit · Claret",
   "level": 8,
   "cost": 240
  },
  {
   "key": "look-4",
   "type": "look",
   "i": 4,
   "name": "Блузка · Сухое вино|Blouse · Claret",
   "level": 10,
   "cost": 300
  },
  {
   "key": "look-5",
   "type": "look",
   "i": 5,
   "name": "Жилет · Сухое вино|Waistcoat · Claret",
   "level": 13,
   "cost": 390
  },
  {
   "key": "look-6",
   "type": "look",
   "i": 6,
   "name": "Джемпер · Туман|Knit · Mist",
   "level": 15,
   "cost": 450
  },
  {
   "key": "look-7",
   "type": "look",
   "i": 7,
   "name": "Блузка · Туман|Blouse · Mist",
   "level": 18,
   "cost": 540
  },
  {
   "key": "look-8",
   "type": "look",
   "i": 8,
   "name": "Жилет · Туман|Waistcoat · Mist",
   "level": 20,
   "cost": 600
  },
  {
   "key": "look-9",
   "type": "look",
   "i": 9,
   "name": "Джемпер · Плющ|Knit · Ivy",
   "level": 23,
   "cost": 690
  },
  {
   "key": "look-10",
   "type": "look",
   "i": 10,
   "name": "Блузка · Плющ|Blouse · Ivy",
   "level": 25,
   "cost": 750
  },
  {
   "key": "look-11",
   "type": "look",
   "i": 11,
   "name": "Жилет · Плющ|Waistcoat · Ivy",
   "level": 28,
   "cost": 840
  },
  {
   "key": "look-12",
   "type": "look",
   "i": 12,
   "name": "Джемпер · Ирис|Knit · Iris",
   "level": 30,
   "cost": 900
  },
  {
   "key": "look-13",
   "type": "look",
   "i": 13,
   "name": "Блузка · Ирис|Blouse · Iris",
   "level": 33,
   "cost": 990
  },
  {
   "key": "look-14",
   "type": "look",
   "i": 14,
   "name": "Жилет · Ирис|Waistcoat · Iris",
   "level": 35,
   "cost": 1050
  },
  {
   "key": "look-15",
   "type": "look",
   "i": 15,
   "name": "Джемпер · Медь|Knit · Copper",
   "level": 38,
   "cost": 1140
  },
  {
   "key": "look-16",
   "type": "look",
   "i": 16,
   "name": "Блузка · Медь|Blouse · Copper",
   "level": 40,
   "cost": 1200
  },
  {
   "key": "look-17",
   "type": "look",
   "i": 17,
   "name": "Жилет · Медь|Waistcoat · Copper",
   "level": 43,
   "cost": 1290
  },
  {
   "key": "look-18",
   "type": "look",
   "i": 18,
   "name": "Джемпер · Полночь|Knit · Midnight",
   "level": 45,
   "cost": 1350
  },
  {
   "key": "look-19",
   "type": "look",
   "i": 19,
   "name": "Блузка · Полночь|Blouse · Midnight",
   "level": 48,
   "cost": 1440
  },
  {
   "key": "look-20",
   "type": "look",
   "i": 20,
   "name": "Жилет · Полночь|Waistcoat · Midnight",
   "level": 50,
   "cost": 1500
  },
  {
   "key": "look-21",
   "type": "look",
   "i": 21,
   "name": "Джемпер · Шалфей|Knit · Sage",
   "level": 53,
   "cost": 1590
  },
  {
   "key": "look-22",
   "type": "look",
   "i": 22,
   "name": "Блузка · Шалфей|Blouse · Sage",
   "level": 55,
   "cost": 1650
  },
  {
   "key": "look-23",
   "type": "look",
   "i": 23,
   "name": "Жилет · Шалфей|Waistcoat · Sage",
   "level": 58,
   "cost": 1740
  },
  {
   "key": "look-24",
   "type": "look",
   "i": 24,
   "name": "Джемпер · Розовый дым|Knit · Rose smoke",
   "level": 60,
   "cost": 1800
  },
  {
   "key": "look-25",
   "type": "look",
   "i": 25,
   "name": "Блузка · Розовый дым|Blouse · Rose smoke",
   "level": 63,
   "cost": 1890
  },
  {
   "key": "look-26",
   "type": "look",
   "i": 26,
   "name": "Жилет · Розовый дым|Waistcoat · Rose smoke",
   "level": 65,
   "cost": 1950
  },
  {
   "key": "look-27",
   "type": "look",
   "i": 27,
   "name": "Джемпер · Графит|Knit · Graphite",
   "level": 68,
   "cost": 2040
  },
  {
   "key": "look-28",
   "type": "look",
   "i": 28,
   "name": "Блузка · Графит|Blouse · Graphite",
   "level": 73,
   "cost": 2190
  },
  {
   "key": "look-29",
   "type": "look",
   "i": 29,
   "name": "Жилет · Графит|Waistcoat · Graphite",
   "level": 80,
   "cost": 2400
  }
 ],
 "names": {
  "weapon:0": "Лупа · Бейкер-стрит|Lens · Baker Street",
  "weapon:1": "Зонт · Холборн|Umbrella · Holborn",
  "weapon:2": "Фотоаппарат · Стрэнд|Camera · Strand",
  "weapon:3": "Лупа · Паддингтон|Lens · Paddington",
  "weapon:4": "Зонт · Блумсбери|Umbrella · Bloomsbury",
  "weapon:5": "Фотоаппарат · Фицровия|Camera · Fitzrovia",
  "weapon:6": "Лупа · Ноттинг-Хилл|Lens · Notting Hill",
  "weapon:7": "Зонт · Кенсингтон|Umbrella · Kensington",
  "weapon:8": "Фотоаппарат · Уайтчепел|Camera · Whitechapel",
  "weapon:9": "Лупа · Сохо|Lens · Soho",
  "weapon:10": "Зонт · Мейфэр|Umbrella · Mayfair",
  "weapon:11": "Фотоаппарат · Сити|Camera · City",
  "charm:0": "Брошь · Янтарь|Brooch · Amber",
  "charm:1": "Брошь · Гранат|Brooch · Garnet",
  "charm:2": "Брошь · Сапфир|Brooch · Sapphire",
  "charm:3": "Брошь · Изумруд|Brooch · Emerald",
  "charm:4": "Брошь · Аметист|Brooch · Amethyst",
  "charm:5": "Брошь · Жемчуг|Brooch · Pearl",
  "charm:6": "Брошь · Опал|Brooch · Opal",
  "charm:7": "Брошь · Аквамарин|Brooch · Aquamarine",
  "charm:8": "Брошь · Топаз|Brooch · Topaz",
  "charm:9": "Брошь · Рубин|Brooch · Ruby",
  "charm:10": "Брошь · Оникс|Brooch · Onyx",
  "charm:11": "Брошь · Бриллиант|Brooch · Diamond",
  "friend:0": "Спорткар|Sports car",
  "friend:1": "Рыжий кот|Ginger cat",
  "friend:2": "Бигль|Beagle",
  "friend:3": "Велосипед|Bicycle",
  "friend:4": "Ворон|Raven",
  "friend:5": "Двухэтажный автобус|Double-decker",
  "friend:6": "Терьер|Terrier",
  "friend:7": "Мотороллер|Scooter",
  "friend:8": "Британская кошка|British shorthair",
  "friend:9": "Зелёный мини|Green compact",
  "friend:10": "Речной трамвай|River bus",
  "friend:11": "Лиса|Fox",
  "scene:0": "Газовый переулок|Gaslight Lane",
  "scene:1": "Вестминстер|Westminster",
  "scene:2": "Перрон|The platform",
  "scene:3": "Читальный зал|Reading room",
  "scene:4": "Лаборатория|Lab",
  "scene:5": "Гайд-парк|Hyde Park",
  "scene:6": "Скотленд-Ярд|Scotland Yard",
  "scene:7": "Крыши Сохо|Soho rooftops",
  "scene:8": "Кофейня|Coffee house",
  "scene:9": "Савил-Роу|Savile Row",
  "scene:10": "Кинотеатр|Cinema",
  "scene:11": "Стрэнд|The Strand",
  "weapon:12": "Лупа · Челси|Lens · Chelsea",
  "weapon:13": "Зонт · Гринвич|Umbrella · Greenwich",
  "scene:12": "Кабинет сыщицы|Detective’s study",
  "head:0": "Ободок · Бейкер-стрит|Headband · Baker Street",
  "head:1": "Ободок · Мейфэр|Headband · Mayfair",
  "head:2": "Ободок · Челси|Headband · Chelsea",
  "head:3": "Ободок · Сохо|Headband · Soho",
  "shoulders:0": "Шарф · Бейкер-стрит|Scarf · Baker Street",
  "shoulders:1": "Шарф · Мейфэр|Scarf · Mayfair",
  "shoulders:2": "Шарф · Челси|Scarf · Chelsea",
  "shoulders:3": "Шарф · Сохо|Scarf · Soho",
  "chest:0": "Пальто · Бейкер-стрит|Coat · Baker Street",
  "chest:1": "Пальто · Мейфэр|Coat · Mayfair",
  "chest:2": "Пальто · Челси|Coat · Chelsea",
  "chest:3": "Пальто · Сохо|Coat · Soho",
  "arms:0": "Часы · Бейкер-стрит|Watch · Baker Street",
  "arms:1": "Часы · Мейфэр|Watch · Mayfair",
  "arms:2": "Часы · Челси|Watch · Chelsea",
  "arms:3": "Часы · Сохо|Watch · Soho",
  "boots:0": "Ботинки · Бейкер-стрит|Boots · Baker Street",
  "boots:1": "Ботинки · Мейфэр|Boots · Mayfair",
  "boots:2": "Ботинки · Челси|Boots · Chelsea",
  "boots:3": "Ботинки · Сохо|Boots · Soho",
  "cape:0": "Сумка · Бейкер-стрит|Satchel · Baker Street",
  "cape:1": "Сумка · Мейфэр|Satchel · Mayfair",
  "cape:2": "Сумка · Челси|Satchel · Chelsea",
  "cape:3": "Сумка · Сохо|Satchel · Soho",
  "belt:0": "Ремень · Бейкер-стрит|Belt · Baker Street",
  "belt:1": "Ремень · Мейфэр|Belt · Mayfair",
  "belt:2": "Ремень · Челси|Belt · Chelsea",
  "belt:3": "Ремень · Сохо|Belt · Soho",
  "ring:0": "Кольцо · Бейкер-стрит|Ring · Baker Street",
  "ring:1": "Кольцо · Мейфэр|Ring · Mayfair",
  "ring:2": "Кольцо · Челси|Ring · Chelsea",
  "ring:3": "Кольцо · Сохо|Ring · Soho",
  "tome:0": "Блокнот наблюдений|Field notebook",
  "tome:1": "Личное досье|Private dossier",
  "friend:12": "Мотоцикл|Motorcycle",
  "friend:13": "Чёрный кэб|Black cab",
  "friend:14": "Экспресс|Express train",
  "friend:15": "Метро|Underground",
  "friend:16": "Катер|Speedboat",
  "friend:17": "Вертолёт|Helicopter"
 },
 "treasures": [
  "Латунный ключ|Brass key",
  "Часы кондуктора|Conductor’s watch",
  "Письмо с печатью|Sealed letter",
  "Соверен|Sovereign",
  "Перьевая ручка|Fountain pen",
  "Синий дневник|Blue diary",
  "Лупа эксперта|Examiner’s lens",
  "Камера репортёра|Reporter’s camera",
  "Билет до Виктории|Ticket to Victoria",
  "Перстень с гербом|Signet ring",
  "Белый конь|White knight",
  "Скрипка солиста|Soloist’s violin",
  "Чашка из отеля|Hotel teacup",
  "Фамильная печать|Family seal",
  "Карта Сити|City map",
  "Розовый сапфир|Pink sapphire",
  "Круглые очки|Round spectacles",
  "Чемодан без бирки|Unmarked suitcase",
  "Компас капитана|Captain’s compass",
  "Забытый зонт|Forgotten umbrella",
  "Печатная машинка|Typewriter",
  "Чернильница|Inkwell",
  "Гусиное перо|Quill",
  "Отпечаток пальца|Fingerprint",
  "Телефонный аппарат|Rotary telephone",
  "Фонарь сторожа|Watchman’s lamp",
  "Синий реактив|Blue reagent",
  "Звонок портье|Porter’s bell",
  "Катушка плёнки|Film reel",
  "Бумажник|Wallet",
  "Книга с тайником|Hollow book",
  "Красный автобус|Red bus",
  "Модель кэба|Model cab",
  "Телефонная будка|Phone box",
  "Башня Елизаветы|Elizabeth Tower",
  "Бронзовая сова|Bronze owl",
  "Глобус с секретом|Puzzle globe",
  "Штамп архива|Archive stamp",
  "Старый замок|Old padlock",
  "Кассета с записью|Recorded tape",
  "Алая роза|Scarlet rose",
  "Перо совы|Owl feather",
  "Алмаз|Diamond",
  "Карманное зеркало|Pocket mirror",
  "Медальон|Locket",
  "Рубиновая брошь|Ruby brooch",
  "Флешка свидетеля|Witness’s USB drive",
  "Медаль|Medal",
  "Знак инспектора|Inspector’s badge",
  "Корона|Crown"
 ]
};
// Artwork coordinates are in the same 1024 × 1536 frame as the starter.
const places=['lane','journey','tube','talents','skills','park','yard','night','cafe','looks','cinema','mounts','character'];
const scene=i=>'background-image:url(assets/london/'+(places[i]||'character')+'.jpg);background-position:center;background-size:cover';
const pets=[1,2,4,6,8,11],vehicles=[3,7,13,5,15,9,12,10,14,0,16,17];
const swatches=['#bb834a','#99bdc9','#ad5580','#51a68f'];
const gems=['#e89928','#982342','#3173c8','#17845f','#8a59a7','#faf2da','#7bc1cb','#3ee0dd','#edbc4b','#e31b46','#2c2833','#edfaff'];
const hues=[0,147,0,-52,75,-173,39,-36,131,0];
const fabrics=['none','hue-rotate(174deg) saturate(1.6)','grayscale(.91) brightness(1.65)','hue-rotate(-48deg)','hue-rotate(76deg)','sepia(.79) saturate(2.6)','hue-rotate(34deg) brightness(.77)','hue-rotate(-41deg) saturate(.52) brightness(1.5)','hue-rotate(139deg) saturate(.65) brightness(1.45)','grayscale(1) brightness(.78)'];
const gearDye=['none','grayscale(.75) sepia(.45) hue-rotate(165deg) brightness(1.32)','sepia(.7) hue-rotate(270deg) saturate(2)','sepia(.7) hue-rotate(110deg) saturate(1.6)'];
const sheet=(i,travel=false)=>{
 const cols=travel?6:10,rows=travel?3:5;
 return '<i aria-hidden="true" class="ldTile piece" style="--aspect:1;background-image:url(assets/london/'+(travel?'transport':'clues')+'.jpg);background-size:'+cols*100+'% '+rows*100+'%;background-position:'+i%cols*100/(cols-1)+'% '+Math.floor(i/cols)*100/(rows-1)+'%"></i>';
};
const views={head:'394 0 209 149',shoulders:'309 168 420 420',chest:'34 140 944 944',arms:'659 629 147 147',boots:'181 1355 190 190',belt:'374 453 254 254',charm:'553 264 97 97',ring:'711 783 75 75',cape:'208 542 308 308',weapon:'118 761 229 229',tome:'615 735 199 199'};
function icon(o){
 if(o.slot==='friend')return sheet(pets.includes(o.j)?12+pets.indexOf(o.j):vehicles.indexOf(o.j),true);
 if(o.slot==='scene')return '<i class="piece place" style="'+scene(o.j)+'"></i>';
 return doll(0,{[o.slot]:o.j},o.slot);
}
let counter=0;
function doll(look,v,only=''){
 const id='ld'+(++counter)+'_',on=s=>Number.isInteger(v[s])&&v[s]>=0;
 let defs='',html='';
 const crop=(d,body)=>{
  const key=id+defs.length;
  defs+='<clipPath id="'+key+'"><path d="'+d+'"/></clipPath>';
  return '<g clip-path="url(#'+key+')">'+body+'</g>';
 };
 const image=(file,style='none')=>'<image width="1024" height="1536" href="assets/london/'+file+'" style="filter:'+style+'"/>';
 const art=(path,s,src='extras.jpg')=>crop(path,image(src,gearDye[v[s]]));
 const base=image('cutout.png'),cut=look%3,tone=Math.floor(look/3);
 const metal=swatches[v.ring],colour=gems[v.charm];
 if(!only){
  if(on('chest'))html+=crop('M373 694H606L583 1058H386Z',image('coat.jpg',gearDye[v.chest]));
  // Remove the original hand or shoe completely before fitting the alternate grip.
  let bounds='M0 0H1024V1536H0Z';
  if(on('weapon'))bounds+=' M0 750V950H307V750Z';
  if(on('tome'))bounds+=' M670 704V954H1024V704Z';
  if(on('boots'))bounds+=' M0 1370V1536H1024V1370Z';
  const baseKey=id+'base';
  defs+='<clipPath id="'+baseKey+'"><path clip-rule="evenodd" d="'+bounds+'"/></clipPath>';
  let figure='<g clip-path="url(#'+baseKey+')">'+base+'</g>';
  if(cut===2)figure=crop('M0 0H1024V266H661L653 290L625 288L563 237L467 226L376 288L332 426H0Z M0 516L364 526L311 730L304 925H0Z M638 518L1024 502V936H672Z M397 542H606L657 678L675 1536H178L326 725Z',figure);
  if(cut===1)figure=crop('M0 0H1024V266H661L651 278L568 247L459 238L376 285L331 426H0Z M0 504L363 516L295 930H0Z M638 520L1024 501V931H687Z M403 543H608L663 716L678 1536H181L324 716Z',figure);
  html+=figure;
  const top='M301 521 Q329 409 331 346 Q334 275 371 269 L453 246 L471 219 Q512 298 559 216 L578 246 L652 269 Q687 275 690 350 L710 526 L646 539 L623 421 L597 506 L611 553 Q513 579 395 554 L415 499 L396 414 L364 540Z';
  if(cut===0&&tone)html+=crop(top,image('cutout.png',fabrics[tone]));
  if(cut){
   const outline=cut===1?'M306 507 L319 455 L332 381 Q333 277 372 270 L453 246 L470 223 Q510 297 562 220 L578 248 L655 270 Q690 279 690 382 L710 508 L648 528 L623 409 L597 503 L606 550 Q500 571 404 550 L418 507 L396 409 L366 524Z':
    'M305 518 L331 379 Q331 281 369 268 L455 243 L468 222 L510 343 L562 222 L573 237 L652 268 Q684 272 691 378 L710 521 L649 533 L624 411 L598 485 L618 562 L550 597 L518 564 L478 597 L392 559 L421 480 L398 409 L367 533Z';
   const shade=cut===2?'hue-rotate('+((hues[tone]+180)%360)+'deg) saturate(1.45)':'sepia(.52) hue-rotate('+(hues[tone]+145)+'deg) saturate('+(tone===2?0:1.55)+') brightness('+(tone===9?.62:1)+')';
   if(cut===1)html+=crop('M305 507L365 521L360 546L298 530Z M649 527L706 509L713 537L654 551Z',image('shirt.jpg'));
   if(cut===2)html+=crop('M463 209Q511 222 552 205L557 248L510 335L464 242Z',image('vest.jpg'));
   html+=crop(outline,image(cut===1?'shirt.jpg':'vest.jpg',shade));
  }
  if(tone)html+=crop('M0 0H1024V419L700 380L659 267L567 240L553 170Q609 87 531 53L485 52L446 95L421 199L472 215L450 244L360 268L330 366L309 430H0Z',image('cutout.png','sepia(.3) hue-rotate('+(tone%3*13-12)+'deg) brightness('+(1+tone%5*.24)+')'));
 }
 if(on('chest')&&!only)html=crop('M0 0H1024V407H616L609 510L685 718H1024V1536H0V719H321L407 495L395 420H0Z',html);
 if(on('boots'))html+=art('M278 1363Q309 1375 330 1371L328 1427L332 1474L332 1495L267 1518Q202 1521 219 1496L251 1463L271 1416Z M542 1369L597 1370L599 1416L647 1499L649 1517L591 1519L533 1495L533 1461L541 1421Z','boots');
 if(on('belt'))html+=art('M396 559Q499 571 608 558L616 585Q499 607 389 584Z','belt');
 if(on('chest'))html+=art('M462 204L395 256L344 274Q327 291 317 382L294 496Q270 562 237 730Q254 719 288 744L346 578L385 434Q409 501 379 553Q348 624 324 798L277 1064Q308 1077 392 1084L424 730L445 566L450 423L458 294Z M555 192L618 253L676 273Q696 307 696 402L713 489L771 733Q752 721 719 747L662 567L629 434Q607 504 634 559Q662 664 679 822L714 1062Q668 1078 604 1082L582 735L565 562L562 371L565 250Z','chest','coat.jpg');
 if(on('shoulders'))html+=art('M454 197Q460 220 514 232Q553 220 556 189Q615 212 603 269L566 301Q584 363 576 544L517 533L512 328L504 548L437 533L439 354L465 303Q399 286 454 197Z','shoulders');
 if(on('cape'))html+=art('M585 251L602 254L534 387L523 410L422 590L396 764Q390 785 296 770L280 757Q289 643 316 622L395 622L408 588L502 400L513 380Z M330 620L399 522L395 550L352 620Z','cape','bag.jpg');
 if(on('head'))html+=art('M433 40Q537 -12 567 109Q517 12 433 40Z','head','bag.jpg');
 if(on('charm'))html+=crop('M600 294Q623 305 605 329L594 327Q577 309 600 294Z',image('bag.jpg','hue-rotate('+[35,0,230,124,290,39,62,165,47,-16,206,21][v.charm]+'deg) saturate('+([5,10,11].includes(v.charm)?0:1.55)+') brightness('+([5,11].includes(v.charm)?2:1)+')'))+'<circle cx="600" cy="311" r="6" fill="'+colour+'"/>';
 const tool=on('weapon')?v.weapon%3:-1,dye=v.weapon===13?'sepia(.84) saturate(2) brightness(1.37)':gearDye[Math.floor(v.weapon/3)%4];
 if(tool===1){
  html+=crop('M241 739L275 745L279 805L280 832L232 851L216 805Z',image('umbrella.jpg'));
  html+=crop('M280 805Q318 824 297 870Q272 881 282 858Q298 835 280 819Z M222 822L235 846L226 924L232 977L213 1024L190 1150L109 1468L99 1515L91 1514L100 1462L112 1364L151 1145L180 1013L179 968L206 914Z',image('umbrella.jpg',dye));
 }else if(tool===2){
  // Separate wrist, straps and camera so metal finishes never tint skin.
  const camera='camera.jpg?v=2';
  if(!only){
   defs+='<linearGradient id="'+id+'fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="716" y2="749"><stop stop-color="white" stop-opacity="0"/><stop offset="1" stop-color="white"/></linearGradient><mask id="'+id+'wrist" maskUnits="userSpaceOnUse" x="180" y="701" width="130" height="152"><rect x="180" y="701" width="130" height="152" fill="url(#'+id+'fade)"/></mask>';
   html+='<g transform="matrix(1 0 -.085 1 68 0)"><g mask="url(#'+id+'wrist)">';
   html+=crop('M241 713Q236 730 235 740Q230 759 210 784Q205 794 203 818Q205 836 224 839Q235 841 250 841L261 834L276 781Q277 771 273 738L278 713Z',image(camera))+'</g>';
   html+=crop('M211 833L220 837L197 914L191 924L185 922L183 914Z M249 824L259 831L290 913L289 923L282 925L276 914Z',image(camera));
  }
  if(!only)html+='</g><g transform="translate(-10 0)">';
  html+=crop('M182 934L188 921L194 923L191 930L195 926H208L212 929L214 925H230L233 932L238 925H244L246 928H253L255 925H260L262 928L265 925H278L284 929L282 925L289 923L294 935L292 951L290 998L285 1001H187L183 997Z',image(camera,dye));
  if(!only)html+='</g>';
 }else if(on('weapon')){
  html+=crop('M245 744L277 750L290 777L279 826L265 850L247 861L230 884L217 877L231 850L222 805Z',image('extras.jpg'));
  const r=37+v.weapon%4*4,c=swatches[v.weapon%4];
  html+='<g transform="translate(237 852) rotate(28)"><rect x="-10" y="-3" width="20" height="40" rx="6" fill="'+c+'" stroke="#3b2411" stroke-width="3"/><circle cy="'+(30+r)+'" r="'+r+'" fill="#8ad6ec" fill-opacity=".28" stroke="#382009" stroke-width="13"/><circle cy="'+(30+r)+'" r="'+r+'" fill="none" stroke="'+c+'" stroke-width="8"/><path d="M-25 55Q-14 40 1 43" fill="none" stroke="#fff9" stroke-width="5"/>'+Array.from({length:Math.floor(v.weapon/4)+1},(_,i)=>'<path d="M-10 '+(4+i*6)+'h20" stroke="#fff1ba" stroke-width="3"/>').join('')+'</g>';
 }
 if(on('tome')){
  html+=art('M719 754L664 771L690 886L747 870L766 794Z','tome');
  html+=crop('M714 699L751 691Q756 734 767 760L776 809L761 855L730 880L738 831L723 841L715 826L716 771L723 738Z',image('extras.jpg'));
 }
 if(on('arms'))html+=art('M713 709Q734 694 755 689L759 710L748 718L740 713L716 726Z','arms');
 if(on('ring'))html+='<g transform="translate('+(on('tome')?'758 836':'765 820')+')"><path d="M-7 0L7 3" stroke="'+metal+'" stroke-width="8"/><circle r="5" fill="#fff5c8"/></g>';
 return '<svg class="ldArt" aria-hidden="true" viewBox="'+(only==='weapon'&&tool===1?'100 790 300 300':only==='weapon'&&tool===2?'167 891 142 142':views[only]||'0 0 1024 1536')+'"><defs>'+defs+'</defs>'+html+'</svg>';
}
return {catalog,scene,sheet,icon,doll};
})();
