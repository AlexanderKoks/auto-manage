/**
 * Pilot service list. Prices are PLACEHOLDERS ("from" prices to be confirmed by the owner).
 */
type L = { title: string; summary: string; includes: string[]; time?: string; signs?: string[] }
export const services: { slug: string; category: 'maintenance' | 'repair' | 'body'; priceFrom?: number; durationMin?: number; order: number; en: L; es: L; ru: L }[] = [
  {
    slug: 'diagnostics',
    category: 'repair',
    priceFrom: 89,
    durationMin: 60,
    order: 10,
    en: { title: 'Diagnostics', summary: 'Check engine light, scan and road test. We show you the problem before any repair.', includes: ['OBD-II scan', 'Road test', 'Written estimate'], time: '[45–60 min]', signs: ['Check engine light on', 'Light flashing', 'Rough idle or stalling', 'Loss of power', 'Worse fuel economy', 'Failed state inspection'] },
    es: { title: 'Diagnóstico', summary: 'Luz de check engine, escaneo y prueba de manejo. Le mostramos el problema antes de reparar.', includes: ['Escaneo OBD-II', 'Prueba de manejo', 'Presupuesto por escrito'], time: '[45–60 min]', signs: ['Luz de check engine encendida', 'Luz parpadeando', 'Ralentí irregular o se apaga', 'Pérdida de potencia', 'Más consumo de gasolina', 'No pasó la inspección estatal'] },
    ru: { title: 'Диагностика', summary: 'Check Engine, сканирование и тест-драйв. Показываем проблему до ремонта.', includes: ['Сканирование OBD-II', 'Тест-драйв', 'Письменная смета'], time: '[45–60 мин]', signs: ['Горит Check Engine', 'Лампа мигает', 'Неровный холостой ход или глохнет', 'Падение мощности', 'Вырос расход топлива', 'Не прошла техосмотр'] },
  },
  {
    slug: 'oil-change',
    category: 'maintenance',
    priceFrom: 59,
    durationMin: 30,
    order: 20,
    en: { title: 'Oil change & maintenance', summary: 'Synthetic oil, filters and a multi-point inspection.', includes: ['Oil and filter', 'Fluid top-off', 'Multi-point inspection'], time: '[30–45 min]', signs: ['Oil change light on', 'Past the mileage on the sticker', 'Dark or low oil', 'Engine louder than usual', 'Before a long trip'] },
    es: { title: 'Cambio de aceite y mantenimiento', summary: 'Aceite sintético, filtros e inspección completa.', includes: ['Aceite y filtro', 'Relleno de líquidos', 'Inspección de varios puntos'], time: '[30–45 min]', signs: ['Luz de cambio de aceite', 'Pasó el kilometraje de la etiqueta', 'Aceite oscuro o bajo', 'Motor más ruidoso', 'Antes de un viaje largo'] },
    ru: { title: 'Замена масла и ТО', summary: 'Синтетическое масло, фильтры и осмотр по чек-листу.', includes: ['Масло и фильтр', 'Доливка жидкостей', 'Осмотр по чек-листу'], time: '[30–45 мин]', signs: ['Горит лампа замены масла', 'Пробег по наклейке уже пройден', 'Масло тёмное или его мало', 'Двигатель шумит сильнее', 'Перед дальней поездкой'] },
  },
  {
    slug: 'brakes',
    category: 'repair',
    priceFrom: 149,
    durationMin: 90,
    order: 30,
    en: { title: 'Brakes', summary: 'Pads, rotors and fluid. Quiet, straight stops.', includes: ['Pads and rotors', 'Brake fluid check', 'Test drive'], time: '[1–2 h / axle]', signs: ['Squealing or grinding', 'Car pulls when braking', 'Pedal feels soft', 'Vibration in the pedal', 'Brake light on'] },
    es: { title: 'Frenos', summary: 'Pastillas, discos y líquido. Frenado firme y silencioso.', includes: ['Pastillas y discos', 'Revisión de líquido', 'Prueba de manejo'], time: '[1–2 h / eje]', signs: ['Chirrido o raspado', 'El auto se jala al frenar', 'Pedal blando', 'Vibración en el pedal', 'Luz de frenos encendida'] },
    ru: { title: 'Тормоза', summary: 'Колодки, диски и жидкость. Тихое и ровное торможение.', includes: ['Колодки и диски', 'Проверка жидкости', 'Тест-драйв'], time: '[1–2 ч / ось]', signs: ['Скрип или скрежет', 'Уводит в сторону при торможении', 'Мягкая педаль', 'Вибрация в педали', 'Горит лампа тормозов'] },
  },
  {
    slug: 'ac-repair',
    category: 'repair',
    priceFrom: 129,
    durationMin: 90,
    order: 40,
    en: { title: 'A/C repair', summary: 'Leak check, recharge and compressor repair for Texas heat.', includes: ['Leak test', 'Recharge', 'Vent temperature check'], time: '[1–2 h]', signs: ['Blows warm air', 'Weak airflow', 'Strange smell from vents', 'Noise when A/C is on', 'Water inside the car'] },
    es: { title: 'Reparación de A/C', summary: 'Detección de fugas, recarga y compresor para el calor de Texas.', includes: ['Prueba de fugas', 'Recarga', 'Temperatura de salida'], time: '[1–2 h]', signs: ['Sale aire tibio', 'Poco flujo de aire', 'Olor raro en las rejillas', 'Ruido con el A/C encendido', 'Agua dentro del auto'] },
    ru: { title: 'Ремонт кондиционера', summary: 'Поиск утечек, заправка и ремонт компрессора для техасской жары.', includes: ['Поиск утечек', 'Заправка', 'Проверка температуры'], time: '[1–2 ч]', signs: ['Дует тёплым', 'Слабый поток воздуха', 'Странный запах из дефлекторов', 'Шум при включённом кондиционере', 'Вода в салоне'] },
  },
  {
    slug: 'body-work',
    category: 'body',
    order: 50,
    en: { title: 'Body work & paint', summary: 'Dent repair, bumpers, panels and paint matching.', includes: ['Free estimate', 'Panel repair', 'Paint matching'], time: 'After inspection', signs: ['Dents or scratches', 'Cracked bumper', 'Paint fading or peeling', 'Panel gaps after an accident', 'Rust spots'] },
    es: { title: 'Carrocería y pintura', summary: 'Abolladuras, defensas, paneles y igualación de pintura.', includes: ['Presupuesto gratis', 'Reparación de paneles', 'Igualación de pintura'], time: 'Después de la inspección', signs: ['Abolladuras o rayones', 'Defensa rota', 'Pintura opaca o pelada', 'Paneles desalineados tras un choque', 'Manchas de óxido'] },
    ru: { title: 'Кузовной ремонт и покраска', summary: 'Вмятины, бамперы, панели и подбор краски.', includes: ['Бесплатная оценка', 'Ремонт панелей', 'Подбор краски'], time: 'После осмотра', signs: ['Вмятины или царапины', 'Треснул бампер', 'Краска выцвела или облезает', 'Зазоры панелей после ДТП', 'Пятна ржавчины'] },
  },
  {
    slug: 'engine-transmission',
    category: 'repair',
    order: 60,
    en: { title: 'Engine & transmission', summary: 'From timing belts to full replacement with tested used units.', includes: ['Diagnosis', 'Repair or replacement', 'Warranty terms in writing'], time: 'After diagnosis', signs: ['Slipping or hard shifts', 'Knocking from the engine', 'Oil or fluid leaks', 'Blue or white smoke', 'Timing belt due'] },
    es: { title: 'Motor y transmisión', summary: 'Desde bandas de distribución hasta reemplazo con unidades usadas probadas.', includes: ['Diagnóstico', 'Reparación o reemplazo', 'Garantía por escrito'], time: 'Después del diagnóstico', signs: ['Patina o cambios bruscos', 'Golpeteo en el motor', 'Fugas de aceite o líquido', 'Humo azul o blanco', 'Toca cambiar la banda'] },
    ru: { title: 'Двигатель и коробка', summary: 'От ремня ГРМ до замены на проверенные б/у агрегаты.', includes: ['Диагностика', 'Ремонт или замена', 'Гарантия письменно'], time: 'После диагностики', signs: ['Пробуксовка или жёсткие переключения', 'Стук в двигателе', 'Течь масла или жидкости', 'Синий или белый дым', 'Подошёл срок ремня ГРМ'] },
  },
]
