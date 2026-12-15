/**
 * Pilot service list. Prices are PLACEHOLDERS ("from" prices to be confirmed by the owner).
 */
type L = { title: string; summary: string; includes: string[] }
export const services: { slug: string; priceFrom?: number; durationMin?: number; order: number; en: L; es: L; ru: L }[] = [
  {
    slug: 'diagnostics',
    priceFrom: 89,
    durationMin: 60,
    order: 10,
    en: { title: 'Diagnostics', summary: 'Check engine light, scan and road test. We show you the problem before any repair.', includes: ['OBD-II scan', 'Road test', 'Written estimate'] },
    es: { title: 'Diagnóstico', summary: 'Luz de check engine, escaneo y prueba de manejo. Le mostramos el problema antes de reparar.', includes: ['Escaneo OBD-II', 'Prueba de manejo', 'Presupuesto por escrito'] },
    ru: { title: 'Диагностика', summary: 'Check Engine, сканирование и тест-драйв. Показываем проблему до ремонта.', includes: ['Сканирование OBD-II', 'Тест-драйв', 'Письменная смета'] },
  },
  {
    slug: 'oil-change',
    priceFrom: 59,
    durationMin: 30,
    order: 20,
    en: { title: 'Oil change & maintenance', summary: 'Synthetic oil, filters and a multi-point inspection.', includes: ['Oil and filter', 'Fluid top-off', 'Multi-point inspection'] },
    es: { title: 'Cambio de aceite y mantenimiento', summary: 'Aceite sintético, filtros e inspección completa.', includes: ['Aceite y filtro', 'Relleno de líquidos', 'Inspección de varios puntos'] },
    ru: { title: 'Замена масла и ТО', summary: 'Синтетическое масло, фильтры и осмотр по чек-листу.', includes: ['Масло и фильтр', 'Доливка жидкостей', 'Осмотр по чек-листу'] },
  },
  {
    slug: 'brakes',
    priceFrom: 149,
    durationMin: 90,
    order: 30,
    en: { title: 'Brakes', summary: 'Pads, rotors and fluid. Quiet, straight stops.', includes: ['Pads and rotors', 'Brake fluid check', 'Test drive'] },
    es: { title: 'Frenos', summary: 'Pastillas, discos y líquido. Frenado firme y silencioso.', includes: ['Pastillas y discos', 'Revisión de líquido', 'Prueba de manejo'] },
    ru: { title: 'Тормоза', summary: 'Колодки, диски и жидкость. Тихое и ровное торможение.', includes: ['Колодки и диски', 'Проверка жидкости', 'Тест-драйв'] },
  },
  {
    slug: 'ac-repair',
    priceFrom: 129,
    durationMin: 90,
    order: 40,
    en: { title: 'A/C repair', summary: 'Leak check, recharge and compressor repair for Texas heat.', includes: ['Leak test', 'Recharge', 'Vent temperature check'] },
    es: { title: 'Reparación de A/C', summary: 'Detección de fugas, recarga y compresor para el calor de Texas.', includes: ['Prueba de fugas', 'Recarga', 'Temperatura de salida'] },
    ru: { title: 'Ремонт кондиционера', summary: 'Поиск утечек, заправка и ремонт компрессора для техасской жары.', includes: ['Поиск утечек', 'Заправка', 'Проверка температуры'] },
  },
  {
    slug: 'body-work',
    order: 50,
    en: { title: 'Body work & paint', summary: 'Dent repair, bumpers, panels and paint matching.', includes: ['Free estimate', 'Panel repair', 'Paint matching'] },
    es: { title: 'Carrocería y pintura', summary: 'Abolladuras, defensas, paneles y igualación de pintura.', includes: ['Presupuesto gratis', 'Reparación de paneles', 'Igualación de pintura'] },
    ru: { title: 'Кузовной ремонт и покраска', summary: 'Вмятины, бамперы, панели и подбор краски.', includes: ['Бесплатная оценка', 'Ремонт панелей', 'Подбор краски'] },
  },
  {
    slug: 'engine-transmission',
    order: 60,
    en: { title: 'Engine & transmission', summary: 'From timing belts to full replacement with tested used units.', includes: ['Diagnosis', 'Repair or replacement', 'Warranty terms in writing'] },
    es: { title: 'Motor y transmisión', summary: 'Desde bandas de distribución hasta reemplazo con unidades usadas probadas.', includes: ['Diagnóstico', 'Reparación o reemplazo', 'Garantía por escrito'] },
    ru: { title: 'Двигатель и коробка', summary: 'От ремня ГРМ до замены на проверенные б/у агрегаты.', includes: ['Диагностика', 'Ремонт или замена', 'Гарантия письменно'] },
  },
]
