import type { NodeId, PointId } from '@/components/service-shop/nodes'
import type { Locale } from './config'

/** Texts of the interactive 3D shop on the services page. Service names, prices and lists come from the database. */
const en = {
  title: 'What does your car need?',
  hint: 'Point at a bay and click. The camera takes you to the service.',
  hintTouch: 'Swipe to look around, then tap a bay.',
  notice: 'Or tell us what you notice',
  back: 'Back',
  details: 'Full details',
  canvas: '3D view of the auto shop. The same services are in the buttons and in the list below.',
  where: 'Where you are in the shop',
  nodes: { shop: 'Shop', lift: 'On the lift', hood: 'Under the hood', booth: 'Body & paint', oil: 'Oil & filter', ac: 'A/C compressor', engine: 'Engine', scan: 'Diagnostics', brakes: 'Brakes', gearbox: 'Transmission', paint: 'Paint', bumper: 'Bumper' } as Record<NodeId, string>,
  symptoms: { oil: 'Time for an oil change', brakes: 'Squealing brakes', ac: 'A/C blows warm', scan: 'Check engine light', gearbox: 'Slipping or hard shifts', paint: 'Dents or scratches' } as Partial<Record<PointId, string>>,
}
export type ShopDict = typeof en

const es: ShopDict = {
  title: '¿Qué necesita su auto?',
  hint: 'Señale un área y haga clic. La cámara lo lleva al servicio.',
  hintTouch: 'Deslice para mirar y toque un área.',
  notice: 'O díganos qué nota',
  back: 'Volver',
  details: 'Ver detalles',
  canvas: 'Vista 3D del taller. Los mismos servicios están en los botones y en la lista de abajo.',
  where: 'Dónde está en el taller',
  nodes: { shop: 'Taller', lift: 'En el elevador', hood: 'Bajo el cofre', booth: 'Carrocería y pintura', oil: 'Aceite y filtro', ac: 'Compresor de A/C', engine: 'Motor', scan: 'Diagnóstico', brakes: 'Frenos', gearbox: 'Transmisión', paint: 'Pintura', bumper: 'Defensa' },
  symptoms: { oil: 'Toca cambio de aceite', brakes: 'Frenos que chillan', ac: 'El A/C sopla tibio', scan: 'Luz de check engine', gearbox: 'Cambios bruscos o patina', paint: 'Abolladuras o rayones' },
}

const ru: ShopDict = {
  title: 'Что нужно вашей машине?',
  hint: 'Наведите на пост и нажмите. Камера покажет услугу.',
  hintTouch: 'Проведите пальцем, чтобы осмотреться, и нажмите на пост.',
  notice: 'Или выберите, что вы заметили',
  back: 'Назад',
  details: 'Подробнее об услуге',
  canvas: '3D-вид автосервиса. Те же услуги есть в кнопках и в списке ниже.',
  where: 'Где вы в сервисе',
  nodes: { shop: 'Сервис', lift: 'На подъёмнике', hood: 'Под капотом', booth: 'Кузов и покраска', oil: 'Масло и фильтр', ac: 'Компрессор A/C', engine: 'Двигатель', scan: 'Диагностика', brakes: 'Тормоза', gearbox: 'Коробка передач', paint: 'Покраска', bumper: 'Бампер' },
  symptoms: { oil: 'Пора менять масло', brakes: 'Скрипят тормоза', ac: 'Кондиционер дует тёплым', scan: 'Горит Check Engine', gearbox: 'Коробка пинается или буксует', paint: 'Вмятины или царапины' },
}

const dicts: Record<Locale, ShopDict> = { en, es, ru }
export const getShopDict = (l: Locale) => dicts[l]
