import type { Locale } from './config'

const en = {
  nav: { home: 'Home', services: 'Services', parts: 'Parts', cars: 'Cars for sale', newTab: '(opens in a new tab)', contact: 'Contact', theme: 'Light or dark theme', language: 'Language' },
  pilotBanner: 'Pilot version for internal review. Not open to customers yet.',
  testBanner: 'Test site for checking changes. The data here is not real.',
  hero: {
    kicker: 'Auto repair · Used parts · Dallas, TX',
    title: 'Honest repair. Real parts. Done right.',
    lead: 'Diagnostics, maintenance and body work by technicians who show you the problem before they fix it. Quality used OEM parts from our own stock.',
    ctaParts: 'Find a part',
  },
  services: { title: 'Services', from: 'from', quote: 'Call for quote', more: 'Details', minutes: 'min', includes: "What's included" },
  parts: {
    title: 'Parts in stock',
    search: 'Search by part, make, model or OEM #',
    make: 'Make',
    model: 'Model',
    year: 'Year',
    any: 'Any',
    filter: 'Show',
    reset: 'Reset',
    empty: 'No parts match. Leave a request and we will check our donor cars.',
    condition: 'Condition',
    oem: 'OEM #',
    partslink: 'Partslink #',
    fits: 'Fits',
    buyEbay: 'Buy on eBay',
    ask: 'Ask about this part',
    count: (n: number) => `${n} part${n === 1 ? '' : 's'}`,
  },
  /** Labels and messages shared by the site's forms */
  form: {
    name: 'Name',
    phone: 'Phone',
    email: 'Email (optional)',
    consent:
      'I agree to receive text messages from Mila Auto about my request. Message and data rates may apply. Reply STOP to opt out, HELP for help. Consent is not a condition of purchase.',
    error: 'Please check the highlighted fields.',
    tooMany: 'Too many requests. Please call us instead.',
  },
  lead: { title: 'Ask about this part', message: 'Your question (fitment, VIN, shipping…)', submit: 'Send', ok: 'Thanks! We will get back to you shortly.' },
  footer: { hours: 'Hours', address: 'Address', rights: 'All rights reserved.' },
}

export type Dictionary = typeof en

const es: Dictionary = {
  nav: { home: 'Inicio', services: 'Servicios', parts: 'Piezas', cars: 'Autos en venta', newTab: '(se abre en una pestaña nueva)', contact: 'Contacto', theme: 'Tema claro u oscuro', language: 'Idioma' },
  pilotBanner: 'Versión piloto para revisión interna. Aún no está abierta a clientes.',
  testBanner: 'Sitio de prueba para revisar cambios. Los datos no son reales.',
  hero: {
    kicker: 'Taller mecánico · Piezas usadas · Dallas, TX',
    title: 'Reparación honesta. Piezas reales. Bien hecho.',
    lead: 'Diagnóstico, mantenimiento y carrocería con técnicos que le muestran el problema antes de repararlo. Piezas OEM usadas de nuestro propio inventario.',
    ctaParts: 'Buscar pieza',
  },
  services: { title: 'Servicios', from: 'desde', quote: 'Llame para cotizar', more: 'Detalles', minutes: 'min', includes: 'Qué incluye' },
  parts: {
    title: 'Piezas en inventario',
    search: 'Buscar por pieza, marca, modelo o número OEM',
    make: 'Marca',
    model: 'Modelo',
    year: 'Año',
    any: 'Todos',
    filter: 'Mostrar',
    reset: 'Limpiar',
    empty: 'No hay resultados. Déjenos una solicitud y revisaremos nuestros autos donantes.',
    condition: 'Estado',
    oem: 'OEM #',
    partslink: 'Partslink #',
    fits: 'Compatible con',
    buyEbay: 'Comprar en eBay',
    ask: 'Preguntar por esta pieza',
    count: (n: number) => `${n} pieza${n === 1 ? '' : 's'}`,
  },
  form: {
    name: 'Nombre',
    phone: 'Teléfono',
    email: 'Correo (opcional)',
    consent:
      'Acepto recibir mensajes de texto de Mila Auto sobre mi solicitud. Pueden aplicarse tarifas de mensajes y datos. Responda STOP para cancelar, HELP para ayuda. El consentimiento no es condición de compra.',
    error: 'Revise los campos marcados.',
    tooMany: 'Demasiadas solicitudes. Por favor llámenos.',
  },
  lead: { title: 'Preguntar por esta pieza', message: 'Su pregunta (compatibilidad, VIN, envío…)', submit: 'Enviar', ok: '¡Gracias! Le responderemos pronto.' },
  footer: { hours: 'Horario', address: 'Dirección', rights: 'Todos los derechos reservados.' },
}

const ru: Dictionary = {
  nav: { home: 'Главная', services: 'Услуги', parts: 'Запчасти', cars: 'Авто в продаже', newTab: '(откроется в новой вкладке)', contact: 'Контакты', theme: 'Светлая или тёмная тема', language: 'Язык' },
  pilotBanner: 'Пилотная версия для внутреннего просмотра. Пока не открыта для клиентов.',
  testBanner: 'Тестовый сайт для проверки изменений. Данные здесь не настоящие.',
  hero: {
    kicker: 'Автосервис · Б/у запчасти · Даллас, Техас',
    title: 'Честный ремонт. Настоящие запчасти. Сделано на совесть.',
    lead: 'Диагностика, обслуживание и кузовной ремонт. Мастера сначала показывают проблему, потом чинят. Оригинальные б/у запчасти с нашего склада.',
    ctaParts: 'Найти запчасть',
  },
  services: { title: 'Услуги', from: 'от', quote: 'Цена по запросу', more: 'Подробнее', minutes: 'мин', includes: 'Что входит' },
  parts: {
    title: 'Запчасти в наличии',
    search: 'Поиск по детали, марке, модели или OEM-номеру',
    make: 'Марка',
    model: 'Модель',
    year: 'Год',
    any: 'Любая',
    filter: 'Показать',
    reset: 'Сбросить',
    empty: 'Ничего не найдено. Оставьте заявку, мы проверим наши машины-доноры.',
    condition: 'Состояние',
    oem: 'OEM №',
    partslink: 'Partslink №',
    fits: 'Подходит',
    buyEbay: 'Купить на eBay',
    ask: 'Спросить об этой детали',
    count: (n: number) => `${n} шт.`,
  },
  form: {
    name: 'Имя',
    phone: 'Телефон',
    email: 'Email (необязательно)',
    consent:
      'Я согласен получать SMS от Mila Auto о моей заявке. Может взиматься плата оператора. Ответьте STOP для отписки, HELP для помощи. Согласие не является условием покупки.',
    error: 'Проверьте отмеченные поля.',
    tooMany: 'Слишком много запросов. Пожалуйста, позвоните нам.',
  },
  lead: { title: 'Спросить об этой детали', message: 'Ваш вопрос (совместимость, VIN, доставка…)', submit: 'Отправить', ok: 'Спасибо! Мы скоро ответим.' },
  footer: { hours: 'Часы работы', address: 'Адрес', rights: 'Все права защищены.' },
}

export const dictionaries: Record<Locale, Dictionary> = { en, es, ru }
export const getDictionary = (locale: Locale) => dictionaries[locale]

/** Serializable subset passed to client components (no functions). */
export type FormDict = Pick<Dictionary, 'form' | 'lead'>
export const formDict = (t: Dictionary): FormDict => ({ form: t.form, lead: t.lead })
