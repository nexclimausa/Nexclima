// Datos del negocio y contenido del sitio. Edita aquí; luego `node src/build.mjs`.
// Todo lo marcado CONFIRMAR debe validarlo NexClima antes de publicar.

export const site = {
  url: 'https://nexclima.us',
  name: 'NexClima',
  legalName: 'NexClima Inc',
  phone: '(615) 669-9287',
  phoneHref: 'tel:+16156699287',
  sms: 'sms:+16156699287',
  whatsapp: 'https://wa.me/16156699287',
  email: 'nexclima.usa@gmail.com',
  street: '5479 Murfreesboro Rd Ste 5',
  city: 'La Vergne',
  region: 'TN',
  zip: '37086',
  // Horario tal como está en el Perfil de Empresa de Google (comprobado el 27-11-2026). Si cambia allí, cámbialo aquí.
  hours: [
    { days: 'Monday – Saturday', time: '8:00 AM – 5:00 PM', schema: 'Mo-Sa 08:00-17:00' },
  ],
  hoursConfirmed: true,
  founders: ['Willmer Vasquez', 'Maiker Briceño'],
  homeownersServed: '200+',
  social: {
    facebook: 'https://www.facebook.com/nexclima.us',
    instagram: 'https://www.instagram.com/Nexclima.us',
  },
  reviewsUrl: 'https://maps.google.com/?cid=15340710423373047795', // ficha de Google de Nexclima Inc
  // Perfiles externos del negocio para «sameAs» del HVACBusiness (schema). Lista curada, no un listado de directorios.
  // Aprobados por NexClima el 04-12-2026 tras revisarlos a mano (detalle en el PR #7). Sin URLs con utm_: sameAs son
  // perfiles del negocio, no enlaces hacia esta web.
  // - Pendientes (no añadir hasta que NexClima lo apruebe): Bing Places (publicación en curso), Apple Business Connect
  //   (aprobación), CurbWaste, BBB, ZoomInfo, BuildZoom y CityOf (dirección antigua), SICCODE y otros sin verificar.
  // - Nunca: hvacinnashville.com (petición expresa de NexClima).
  sameAs: [
    'https://maps.google.com/?cid=15340710423373047795', // Perfil de Empresa de Google (= reviewsUrl)
    'https://www.facebook.com/nexclima.us', // dirección corregida por NexClima (04-12-2026)
    'https://www.instagram.com/Nexclima.us/',
    'https://nextdoor.com/pages/nexclima-la-vergne-tn/',
    'https://www.thumbtack.com/tn/la-vergne/ducts-and-vents/nexclima-inc/service/436361454611619841', // cuenta anterior a 2023, propiedad confirmada
    'https://www.showmelocal.com/36774079-nexclima-inc-la-vergne', // verificado a mano por NexClima (la web bloquea bots)
    'https://www.manta.com/c/m1wh6gc/nexclima-inc', // domingo cerrado corregido; «Murfreesboro» es solo la etiqueta del mapa
    'https://www.yelp.com/biz/nexclima-la-vergne', // URL confirmada por NexClima
    // Añadidos el 08-12-2026, verificados por NexClima:
    'https://hvacservice.io/tn/nashville/nexclima',
    'https://www.mapquest.com/us/tennessee/nexclima-646062193',
    'https://www.dnb.com/business-directory/company-profiles/nexclima-inc.3c0b0f281b23f37995e0f70b861be6fb',
  ],
  // Destino del formulario: el Worker de Cloudflare que filtra el spam (worker/lead.js) y envía los leads buenos
  // por correo (Resend) a nexclima.usa@gmail.com.
  formEndpoint: '/api/lead',
  // Housecall Pro: widget de reservas online (identificador público, ya visible en la web actual).
  hcp: { token: '24d4fbcb0c6c4212a1c0480e124b8689', org: 'Nexclima-Inc' },
  // ID de Google Analytics 4 (G-XXXX). Vacío = no se carga nada.
  ga4: 'G-BLWEVMB46S',
  // Decoración de temporada (temporal). 'christmas' = adornos de Navidad; null = web normal. Quítalo en enero.
  season: 'christmas',
  // --- Pruebas de confianza: solo se muestran si tienen valor (nunca inventar) ---
  // Valoración de Google: comprobada a mano el 05-12-2026 (5.0, 15 reseñas). El número de reseñas ya no se muestra
  // (cambia a menudo y una cifra fija se queda vieja); la web dice «Read our Google reviews». Las estrellas solo salen
  // mientras la valoración sea 5.0: si baja, cambia googleRating. No se usa la API de Google Places: sus condiciones
  // prohíben guardar o cachear esos datos (habría que llamarla en cada visita, con coste y atribución de Google).
  googleRating: '5.0',
  googleReviewCount: null,
  diagnosticPrice: '$99',   // confirmado por NexClima (27-11-2026): cualquier visita de diagnóstico
  diagnosticWaived: true,   // si contratan la reparación, solo pagan la reparación
  license: null,            // CONFIRMAR, p. ej. 'TN License #12345'
  warranty: '1-year warranty on new installations, plus the manufacturer’s 5–10 year parts warranty', // confirmado 27-11-2026
  // Financiación: confirmada por NexClima (28-11-2026). null = no se muestra.
  // Nunca añadir entidad, TAE, cuotas, plazos ni aprobación sin el dato real.
  financing: 'Financing options available',
  // Idiomas de atención al cliente: confirmado por NexClima (01-12-2026) que atienden en inglés y en español.
  // No implica que Housecall Pro ni el formulario estén en español: solo la atención por teléfono, texto y WhatsApp.
  languages: ['English', 'Spanish'],
  responseTime: 'the same day', // confirmado 27-11-2026: servicio el mismo día
  // Auditoría H-08: crear service@nexclima.us y ponerlo aquí en lugar del Gmail.
};

export const reviews = [
  {
    name: 'Joan Strohwig',
    text: 'They did a fantastic job accurately diagnosing the problem with our air conditioning unit. We had a family birthday the next day, and they worked hard to accommodate our schedule and get the job done so our guests would be comfortable.',
    tag: 'AC repair',
  },
  {
    name: 'Miche Lle',
    text: 'Our air went out, and what I thought would be an easy fix turned out to be the compressor. You made the process easy and communicated every step of the way. Trustworthy, reliable, and dependable.',
    tag: 'Compressor replacement',
  },
  {
    name: 'Rachel',
    text: 'I recently had maintenance done on my A/C unit, and I’m very satisfied. They cleaned the coil and the evaporator thoroughly. The technician was professional, on time, and now the system is running great.',
    tag: 'AC maintenance',
  },
  {
    name: 'Matthew Kitchin',
    text: 'NexClima provided great service, explained everything clearly, and made the whole process easy. Very professional and highly recommended.',
    tag: 'HVAC service',
  },
];

// Problemas que el cliente reconoce (alimentan el formulario y la sección de síntomas).
export const issues = [
  'AC not cooling',
  'No heat',
  'Weak airflow',
  'Water leaking from unit',
  'Strange noise or smell',
  'Thermostat issue',
  'Tune-up / maintenance',
  'New system estimate',
  'Other',
];

// Slugs antiguos conservados para no perder posicionamiento.
export const services = [
  {
    slug: 'air-conditioning-services-in-middle-tennessee',
    es: { h: 'Reparación de aire acondicionado en español', p: '¿Su aire acondicionado no enfría, se congela o gotea agua? Reparamos aires acondicionados centrales y bombas de calor (heat pumps) de todas las marcas principales. Llámenos y hable en español: le explicamos qué falló y cuánto cuesta la reparación antes de empezar.' }, // bloque en español (lang="es") de esta página
    schemaName: 'Air Conditioning Repair', // nombre del Service en el schema (también en hasOfferCatalog)
    schemaDesc: 'Residential air conditioning repair for central AC systems and heat pumps that won’t cool, freeze up, leak or short-cycle',
    short: 'AC Repair',
    nav: 'Air conditioning',
    icon: 'snow',
    title: 'AC Repair & Air Conditioning Service in Middle TN',
    h1: 'AC repair for Middle Tennessee homes',
    meta: 'AC not cooling? NexClima repairs central air conditioners and heat pumps in Nashville, La Vergne, Smyrna, Murfreesboro, Franklin & nearby. Call (615) 669-9287.',
    lead: 'When the house won’t cool down in a Tennessee July, you need a technician who finds the real cause and tells you plainly what it costs to fix. We repair central AC systems and heat pumps of every major brand.',
    card: 'Diagnosis and repair for central AC and heat pumps that won’t cool, freeze up, leak or short-cycle.',
    signs: [
      'The system runs but the air from the vents is warm',
      'Ice on the copper lines or the indoor coil',
      'Water around the indoor unit or a full drain pan',
      'The outdoor unit hums, clicks or won’t start',
      'The breaker trips when the AC kicks on',
      'Some rooms stay hot while others are cold',
    ],
    work: [
      ['Capacitors, contactors and motors', 'The most common summer failures. We test them under load and replace only what has failed.'],
      ['Refrigerant leaks', 'We find the leak before adding refrigerant, so you are not paying to refill a system that will be low again next month.'],
      ['Frozen coils and drain lines', 'Clogged filters, low airflow and blocked condensate lines, cleared and checked so they don’t come back.'],
      ['Compressors', 'When a compressor fails we lay out repair and replacement side by side, with the age of the system in mind.'],
    ],
    faq: [
      ['Why is my AC running but not cooling?', 'The usual causes are a dirty filter or coil, low refrigerant from a leak, a failed capacitor or fan motor at the outdoor unit, or a frozen indoor coil. Turn the system to “fan only” if you see ice, change the filter, and call us if it still won’t cool.'],
      ['Should I repair or replace my air conditioner?', 'If the system is under 10 years old and the repair is a part like a capacitor, motor or contactor, repair is usually the right call. If it is 12–15 years old, uses R-22 refrigerant, or needs a compressor or coil, we show you both options with prices so you can compare.'],
      ['Do you work on heat pumps?', 'Yes. Most Middle Tennessee homes use a heat pump for both cooling and heating, and we service and repair them year-round.'],
    ],
  },
  {
    slug: 'residential-heating-services',
    es: { h: 'Reparación de calefacción en español', p: 'Si la casa no se calienta, reparamos bombas de calor, hornos de gas (furnaces) y calefacción eléctrica. Le atendemos en español por teléfono, mensaje de texto o WhatsApp, y le damos el precio antes de cualquier trabajo.' }, // bloque en español (lang="es") de esta página
    schemaName: 'Residential Heating Services', // nombre del Service en el schema (también en hasOfferCatalog)
    schemaDesc: 'Residential heating repair for heat pumps, gas furnaces, electric furnaces, heat strips and thermostats',
    short: 'Heating Repair',
    nav: 'Heating',
    icon: 'flame',
    title: 'Furnace & Heat Pump Repair in Middle Tennessee',
    h1: 'Furnace and heat pump repair in Middle Tennessee',
    meta: 'No heat? NexClima repairs heat pumps, gas furnaces and electric furnaces in La Vergne, Nashville, Smyrna, Murfreesboro, Franklin & nearby. Call (615) 669-9287.',
    lead: 'A cold snap in Middle Tennessee is when heat pumps and furnaces show their weak points. We diagnose the problem, explain it in plain words and get the heat back on.',
    card: 'Heat pump, gas furnace and electric furnace repair when the house won’t warm up.',
    signs: [
      'The heat runs but the air feels lukewarm',
      'The heat pump is stuck in defrost or covered in ice',
      'The furnace starts, then shuts off after a few minutes',
      'A burning or electrical smell when the heat comes on',
      'The emergency or auxiliary heat light stays on',
      'Your power bill jumped with the first cold month',
    ],
    work: [
      ['Heat pumps', 'Reversing valves, defrost boards, sensors and refrigerant problems that leave a heat pump blowing cool air.'],
      ['Gas furnaces', 'Ignitors, flame sensors, pressure switches and inducer motors, with a safety check of the burner and venting.'],
      ['Electric furnaces and heat strips', 'Sequencers, elements and breakers, which decide whether backup heat actually works on the coldest nights.'],
      ['Thermostats', 'Wiring and settings checked, because a wrong setting can run expensive auxiliary heat all day.'],
    ],
    faq: [
      ['Why is my heat pump blowing cold air?', 'During defrost a heat pump briefly blows cooler air; that’s normal for a few minutes. If it lasts, the cause may be low refrigerant, a stuck reversing valve, a failed defrost control or backup heat that is not coming on.'],
      ['Is it normal for my heat pump to have ice on it?', 'A thin frost that clears every 30–90 minutes is normal. A solid block of ice, or ice that never clears, means the defrost cycle isn’t working and the unit needs service.'],
      ['What should I do if I smell gas?', 'Leave the house, don’t switch anything on or off, and call your gas company or 911 from outside. Call us once the gas company says it is safe.'],
    ],
  },
  {
    slug: 'tune-ups-maintenance',
    es: { h: 'Mantenimiento de aire acondicionado y calefacción', p: 'Recomendamos dos visitas al año: el aire acondicionado en primavera y la calefacción en otoño. Limpiamos los serpentines, revisamos las piezas eléctricas, el refrigerante y el flujo de aire, y le explicamos el resultado en español.' }, // bloque en español (lang="es") de esta página
    schemaName: 'HVAC Maintenance and Tune-Ups', // nombre del Service en el schema (también en hasOfferCatalog)
    schemaDesc: 'Seasonal AC and heating tune-ups for homes: coil cleaning, electrical testing, refrigerant and airflow checks, drain flush and safety checks',
    short: 'Maintenance',
    nav: 'Tune-ups & maintenance',
    icon: 'wrench',
    title: 'HVAC Tune-Ups & Maintenance in Middle Tennessee',
    h1: 'HVAC tune-ups and maintenance for your home',
    meta: 'Seasonal AC and heating tune-ups in La Vergne, Nashville, Smyrna, Murfreesboro, Franklin & nearby. Clean coils, tested parts, lower bills. Call (615) 669-9287.',
    lead: 'Most breakdowns we see in July and January start as small problems that a tune-up would have caught. Twice a year, spring for cooling and fall for heating, we clean, test and adjust your system.',
    card: 'Spring AC and fall heating tune-ups that catch weak parts before they fail.',
    signs: [
      'The system hasn’t been serviced in over a year',
      'Energy bills creep up from year to year',
      'Dust builds up quickly around the vents',
      'The system takes longer to reach the set temperature',
      'You are moving into a home with an unknown service history',
      'Your warranty requires yearly maintenance',
    ],
    work: [
      ['Coil cleaning', 'Outdoor condenser rinsed and indoor evaporator checked, so the system moves heat the way it was designed to.'],
      ['Electrical testing', 'Capacitors, contactors and connections measured. Weak parts are pointed out before they leave you without air.'],
      ['Refrigerant and airflow', 'Pressures, temperature split and airflow checked against the manufacturer’s numbers.'],
      ['Drain and safety checks', 'Condensate line flushed, float switch tested; on furnaces, burners, flame sensor and venting checked.'],
    ],
    faq: [
      ['How often should I service my HVAC system?', 'Twice a year: the cooling side in spring and the heating side in fall. With a heat pump, which works all year, both visits matter.'],
      ['What does an HVAC tune-up include?', 'Cleaning the coils, testing the electrical parts, checking refrigerant and airflow, flushing the drain line and testing safety controls. You get a short report of what we found.'],
      ['Can a tune-up lower my energy bill?', 'Yes. Dirty coils, weak parts and poor airflow all make the system run longer. Cleaning and adjusting them helps it reach temperature faster and use less power.'],
    ],
  },
  {
    slug: 'system-replacement',
    es: { h: 'Instalación de aire acondicionado y calefacción', p: 'Cuando ya no conviene reparar, calculamos el equipo adecuado para su casa, revisamos los ductos y le mostramos las opciones con sus precios, en español. La instalación tiene 1 año de garantía y el equipo, la garantía de piezas del fabricante de 5 a 10 años.' }, // bloque en español (lang="es") de esta página
    schemaName: 'HVAC System Replacement', // nombre del Service en el schema (también en hasOfferCatalog)
    schemaDesc: 'Replacement and installation of residential heat pumps, air conditioners and furnaces, sized to the home with a load calculation and duct inspection',
    short: 'Replacement',
    nav: 'New system installation',
    icon: 'house',
    title: 'HVAC Replacement & AC Installation in Middle TN',
    h1: 'HVAC replacement sized for your home',
    meta: 'Replacing your AC, heat pump or furnace? NexClima sizes, quotes and installs new HVAC systems in Nashville, La Vergne, Smyrna, Murfreesboro, Franklin & nearby.',
    lead: 'A new system is a big purchase. We measure your home, look at the ductwork you already have and show you a few options, from a straightforward replacement to a high-efficiency heat pump, so you choose with the numbers in front of you.',
    card: 'New heat pumps, air conditioners and furnaces, sized to your home and installed cleanly.',
    signs: [
      'The system is 12–15 years old or more',
      'It still uses R-22 refrigerant',
      'A compressor or coil has failed out of warranty',
      'Repairs are adding up every season',
      'Some rooms never get comfortable',
      'You are remodeling or finishing a basement or bonus room',
    ],
    work: [
      ['Load calculation', 'We size the system to your home’s square footage, insulation, windows and sun, not just the old unit’s label.'],
      ['Duct inspection', 'A new unit on leaky or undersized ducts won’t perform. We check them and tell you what needs attention.'],
      ['Options side by side', 'Standard and high-efficiency choices, with what each costs up front and what it may save each month.'],
      ['Clean installation', 'Old equipment removed, new pad, line set and drain where needed, the system started and tested, and how it works explained to you.'],
    ],
    faq: [
      ['How do I know if it is time to replace my HVAC system?', 'Age (12–15+ years), frequent repairs, R-22 refrigerant, rising bills and rooms that never get comfortable are the usual signs. If the repair cost is approaching half the price of a new system, replacement is usually the better investment.'],
      ['What warranty comes with a new system?', 'Our installation work has a 1-year warranty, and the equipment carries the manufacturer’s parts warranty, usually 5 to 10 years depending on the brand and registration.'],
      ['Do I need repair or full system replacement?', 'It depends on the age of the equipment, the part that failed and what you plan for the home. We give you both prices so you can decide, with no pressure.'],
      ['Can a smart thermostat help lower energy bills?', 'Yes, when it is set up correctly. Schedules and setbacks cut run time, and on a heat pump the thermostat must be configured so it doesn’t lean on costly auxiliary heat.'],
    ],
  },
];

// Zonas de servicio. Slugs con el patrón del sitio actual (hvac-services-<ciudad>-tn).
// «partOf»: la zona no es una ciudad independiente sino una comunidad dentro de otra (Antioch es parte de Nashville).
// Campos opcionales por zona (si faltan, la plantilla usa los genéricos): h1, meta, about (2.º párrafo), problems,
// serviceNotes (texto de cada tarjeta de servicio) y faq (preguntas propias; se usan tal cual en el FAQPage).
export const cities = [
  {
    slug: 'hvac-services-la-vergne-tn',
    es: { h: 'Aire acondicionado y calefacción en La Vergne', p: '¿Necesita reparación de aire acondicionado o calefacción en La Vergne, TN? Nuestro equipo tiene su base aquí mismo en La Vergne, y le atendemos en español para ayudarle a diagnosticar y resolver los problemas de su sistema HVAC residencial.' }, // bloque en español (lang="es")
    name: 'La Vergne',
    county: 'Rutherford County',
    zips: ['37086'],
    drive: 'Our HVAC team is based right here in La Vergne',
    areas: ['Lake Forest', 'Waldron Road', 'Old Nashville Highway', 'Murfreesboro Road', 'Smyrna line'],
    intro: 'La Vergne is home base. Our HVAC team is based right here, so homeowners here get us the fastest of anywhere we work.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'La Vergne is where NexClima is based. We serve homes across the city, from neighborhoods off Murfreesboro Road and Waldron Road to newer developments toward the Smyrna line. We are a home-service company: we come to you.',
    about: 'Newer systems benefit from regular preventive maintenance, while older equipment may need a fuller diagnosis to decide whether maintenance, repair or replacement makes the most sense. We judge each system by its actual condition, explain what we find and give you the price before any repair begins.',
    nearby: ['hvac-services-smyrna-tn', 'hvac-services-nashville-tn', 'hvac-services-murfreesboro-tn', 'hvac-services-antioch-tn'],
  },
  {
    slug: 'hvac-services-smyrna-tn',
    es: { h: 'Servicio HVAC en español en Smyrna', p: 'Smyrna está justo al lado de La Vergne, donde tiene su base nuestro equipo. Llámenos o escríbanos por mensaje de texto o WhatsApp en español para reparar o dar mantenimiento a su aire acondicionado, bomba de calor o calefacción.' }, // bloque en español (lang="es")
    name: 'Smyrna',
    county: 'Rutherford County',
    zips: ['37167'],
    drive: 'About 10 minutes from our La Vergne base',
    areas: ['Downtown Smyrna', 'Lee Victory Parkway', 'Sam Ridley Parkway', 'Almaville Road', 'Rocky Fork'],
    intro: 'Smyrna is right next door to our La Vergne base. We repair, maintain and replace heating and cooling systems for Smyrna homes.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'Homes in Smyrna range from established neighborhoods near downtown to newer developments, so a visit may involve a recently installed system or equipment that has been running for many years.',
    extra: {
      h: 'Maintenance before summer and winter',
      p: ['A tune-up before the peak cooling and heating seasons lets us check filters, coils, airflow, electrical components and operation while the system still works. For older equipment, we assess its actual condition and explain whether maintenance, repair or replacement is the practical option.'],
      links: [['Tune-ups and maintenance', 'tune-ups-maintenance']],
    },
    nearby: ['hvac-services-la-vergne-tn', 'hvac-services-murfreesboro-tn', 'hvac-services-nashville-tn'],
  },
  {
    slug: 'hvac-services-murfreesboro-tn',
    es: { h: 'Servicio HVAC en español en Murfreesboro', p: 'Desde Blackman hasta la zona de MTSU, damos servicio a casas y viviendas de alquiler en Murfreesboro. Si usted o sus inquilinos prefieren hablar en español, llámenos: también hacemos el mantenimiento anual que evita muchas averías de verano.' }, // bloque en español (lang="es")
    name: 'Murfreesboro',
    county: 'Rutherford County',
    zips: ['37127', '37128', '37129', '37130'],
    drive: 'About 20 minutes from our La Vergne base',
    areas: ['Blackman', 'Siegel', 'Indian Hills', 'Downtown & MTSU area', 'Gateway'],
    intro: 'From Blackman to the MTSU area, we repair and maintain heating and cooling systems for Murfreesboro homeowners and landlords.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'From established homes near downtown to newer neighborhoods toward Blackman and Siegel, Murfreesboro homes have a wide range of systems and ages. We base our recommendations on each system’s actual condition, not its age alone.',
    extra: {
      h: 'Repairs and rental homes in Murfreesboro',
      p: [
        'Our work in Murfreesboro has included compressor and blower motor replacements, diagnostic visits and seasonal tune-ups. When a major part like a compressor fails, we confirm the cause and explain whether the repair is worth it on that system before you decide.',
        'We also service rental homes here. We coordinate with owners and property managers, document what we find and send the estimate to the person who approves the work before any repair begins.',
      ],
      links: [['AC repair', 'air-conditioning-services-in-middle-tennessee'], ['Tune-ups and maintenance', 'tune-ups-maintenance']],
    },
    nearby: ['hvac-services-smyrna-tn', 'hvac-services-la-vergne-tn', 'hvac-services-lebanon-tn'],
  },
  {
    slug: 'hvac-services-nashville-tn',
    es: { h: 'Servicio de aire acondicionado y calefacción en Nashville', p: 'Atendemos casas en Nashville, de Donelson y Hermitage a Crieve Hall. Si prefiere hablar en español, llámenos: le explicamos el problema de su aire acondicionado o calefacción y el precio antes de empezar el trabajo.' }, // bloque en español (lang="es")
    name: 'Nashville',
    county: 'Davidson County',
    zips: ['37013', '37211', '37217', '37214', '37076'],
    drive: 'About 15–25 minutes from our La Vergne base',
    areas: ['Antioch', 'Cane Ridge', 'Donelson', 'Hermitage', 'Crieve Hall'],
    intro: 'We serve Nashville homeowners from Antioch and Cane Ridge to Donelson and Hermitage, a short drive up I-24 from La Vergne.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'Nashville’s humid summers are hard on HVAC systems and on the people living with them. A system that is oversized, has a dirty coil or leaky ducts will leave the house clammy even when the thermostat is satisfied. We look at humidity and airflow, not just temperature.',
    extra: {
      h: 'Repair or replace? What we see in Nashville',
      p: ['Much of our Nashville work has been diagnosis and repair: compressor replacements, condenser fan motors, chemical coil cleaning and duct repairs. An older system does not automatically need replacing. We find the cause, explain the options with prices and, if another company has recommended a new system, we offer a free second opinion on that quote.'],
      links: [['Free second opinion', 'specials'], ['AC repair', 'air-conditioning-services-in-middle-tennessee']],
    },
    nearby: ['hvac-services-la-vergne-tn', 'hvac-services-brentwood-tn', 'hvac-services-mt-juliet-tn'],
  },
  {
    slug: 'hvac-services-brentwood-tn',
    name: 'Brentwood',
    county: 'Williamson County',
    zips: ['37027'],
    drive: 'About 25 minutes from our La Vergne base',
    areas: ['Maryland Farms', 'Concord Road', 'Crockett Road', 'Raintree', 'Brentwood Hills'],
    intro: 'Many Brentwood homes rely on more than one heating and cooling system. We service, repair and replace each of them.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'From large single-family and multi-story homes to townhomes, many Brentwood homes rely on more than one system. We evaluate each system on its own while considering comfort across the whole house: equipment condition, airflow and temperature differences between floors.',
    extra: {
      h: 'From diagnosis to replacement in Brentwood',
      p: ['In Brentwood we have taken a system from a diagnostic visit through to a full replacement. When repair no longer makes sense, we explain why, size the replacement to the home and verify operation before we finish. We protect work areas and keep you informed at each step.'],
      links: [['System replacement', 'system-replacement']],
    },
    nearby: ['hvac-services-franklin-tn', 'hvac-services-nashville-tn', 'hvac-services-la-vergne-tn'],
  },
  {
    slug: 'hvac-services-franklin-tn',
    name: 'Franklin',
    county: 'Williamson County',
    zips: ['37064', '37067', '37069'],
    drive: 'About 30 minutes from our La Vergne base',
    areas: ['Downtown Franklin', 'Cool Springs', 'Westhaven', 'Fieldstone Farms', 'Berry Farms'],
    intro: 'From historic homes downtown to newer neighborhoods in Westhaven and Berry Farms, we keep Franklin homes comfortable year-round.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'From historic homes near downtown to newer custom-built homes, comfort in Franklin depends on proper installation, regular maintenance and attention to how the system actually performs.',
    extra: {
      h: 'System replacement and repair in Franklin',
      img: 'local-franklin',
      p: [
        'We have replaced residential HVAC systems in Franklin and handled heating repairs and diagnostic visits here. The photo shows a new gas furnace we installed in a Franklin attic.',
        'A replacement has to fit the existing ductwork, connections and the manufacturer’s requirements. We protect the work area, explain the options first and verify operation before we call the job done.',
      ],
      links: [['System replacement', 'system-replacement'], ['Heating repair', 'residential-heating-services']],
    },
    nearby: ['hvac-services-brentwood-tn', 'hvac-services-nashville-tn', 'hvac-services-smyrna-tn'],
  },
  {
    slug: 'hvac-services-mt-juliet-tn',
    name: 'Mt. Juliet',
    county: 'Wilson County',
    zips: ['37122'],
    drive: 'About 25 minutes from our La Vergne base',
    areas: ['Providence', 'Del Webb Lake Providence', 'Willoughby Station', 'Nonaville Road', 'Gladeville'],
    intro: 'Mt. Juliet keeps growing, and so do the heating and cooling needs of its homes. We serve the whole city, from Providence to Gladeville.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'From established single-family homes to newer developments, Mt. Juliet homes have a range of heating and cooling needs. We maintain, repair and replace systems based on their actual condition.',
    extra: {
      h: 'Furnace repairs and rental properties in Mt. Juliet',
      p: [
        'Our Mt. Juliet work has included gas furnace repairs, such as inducer motor and control board replacements, along with preventive maintenance and diagnostic visits.',
        'We also service rental properties here, working with owners and property managers. We document equipment condition, explain what we find and get approval before proceeding with any repair. Assistance is available in English and Spanish.',
      ],
      links: [['Heating repair', 'residential-heating-services']],
    },
    nearby: ['hvac-services-lebanon-tn', 'hvac-services-nashville-tn', 'hvac-services-la-vergne-tn'],
  },
  {
    slug: 'hvac-services-lebanon-tn',
    name: 'Lebanon',
    county: 'Wilson County',
    zips: ['37087', '37090'],
    drive: 'About 35 minutes from our La Vergne base',
    areas: ['Downtown Lebanon', 'Cumberland University area', 'Hickory Ridge', 'Five Oaks', 'South Hartmann'],
    intro: 'We bring residential heating and cooling service to Lebanon homeowners, from the historic square to the newer neighborhoods off South Hartmann.',
    // WEB-02 (21-12-2026): «local», «about» y «extra» basados en trabajos registrados en Housecall Pro y en la experiencia
    // confirmada por NexClima. Sin cifras, fechas ni datos de clientes.
    local: 'Lebanon’s residential community includes established homes near the square and newer construction toward I-40. We provide residential maintenance, repair and replacement based on each system’s actual condition.',
    extra: {
      h: 'Preventive maintenance and clear approvals',
      img: 'local-lebanon',
      p: [
        'Much of our Lebanon work has been preventive maintenance and service visits. The photo shows one of our technicians working on a gas furnace and its zoning control during a visit in Lebanon.',
        'On every visit we document what we find and send a digital estimate, so the homeowner or property manager can review and approve it before work begins.',
      ],
      links: [['Tune-ups and maintenance', 'tune-ups-maintenance']],
    },
    nearby: ['hvac-services-mt-juliet-tn', 'hvac-services-murfreesboro-tn', 'hvac-services-nashville-tn'],
  },
  {
    // Añadida el 30-11-2026: NexClima confirma que Antioch es zona activa de servicio (se omitió en el sitio nuevo).
    // Antioch es una comunidad de Nashville (Davidson County), no una ciudad: NexClima no tiene oficina allí.
    slug: 'hvac-services-antioch-tn',
    es: { h: 'Reparación de aire acondicionado y calefacción en Antioch', p: 'Antioch queda muy cerca de La Vergne, donde tiene su base nuestro equipo, por Murfreesboro Pike o la I-24. Llámenos y hable en español: reparamos, damos mantenimiento y reemplazamos aires acondicionados, bombas de calor y hornos (furnaces) en casas de Antioch. El diagnóstico cuesta $99: si aprueba la reparación recomendada y NexClima la realiza, no hay un cargo adicional por diagnóstico, y lo que ya haya pagado por el diagnóstico se aplica al precio total de la reparación.' }, // bloque en español (lang="es")
    name: 'Antioch',
    partOf: 'Nashville',
    county: 'Davidson County',
    zips: ['37013'],
    drive: 'A short drive up Murfreesboro Pike or I-24 from our La Vergne base',
    areas: ['Hickory Hollow', 'Bell Road', 'Blue Hole Road', 'Murfreesboro Pike', 'Cane Ridge'],
    h1: 'Heating &amp; AC Repair in <span class="hl">Antioch, TN</span>',
    meta: 'Residential AC repair, heating repair, tune-ups and HVAC replacement in Antioch, TN. $99 diagnostic. Call NexClima at (615) 669-9287.',
    intro: 'Antioch is part of Nashville, in southeast Davidson County, right next door to La Vergne. Our La Vergne-based HVAC team repairs, maintains and replaces heating and cooling systems for Antioch homes.',
    local: 'Antioch homes range from established subdivisions to townhomes, condos and newer construction toward Cane Ridge, and most of them depend on a central air conditioner or a heat pump through humid Nashville summers and cold January snaps. Whether you need AC repair, heating repair, a furnace or heat pump fixed, a seasonal tune-up or a new system, it’s the same local team that answers the phone.',
    about: 'Every visit starts with a diagnosis. The technician tests the system, shows you what failed and gives you the price before any work starts.',
    // WEB-02: experiencia con viviendas de alquiler confirmada por NexClima (21-12-2026).
    extra: {
      h: 'When the owner isn’t the one at home',
      p: ['We service rental homes in Antioch as well as owner-occupied homes. HVAC service in a rental often involves tenants, owners and property managers, so we document what we find, explain the cause and send the estimate to the person who approves the work before any repair begins. Assistance is available in English and Spanish.'],
    },
    problems: [
      'AC running, but blowing warm air',
      'Heat pump iced over or stuck in defrost',
      'Furnace starts, then shuts off',
      'Water leaking around the indoor unit',
      'Weak airflow or rooms that never get comfortable',
      'Power bill higher than last year',
    ],
    serviceNotes: {
      'air-conditioning-services-in-middle-tennessee': 'AC repair in Antioch for central air conditioners and heat pumps that won’t cool, freeze up, leak or short-cycle.',
      'residential-heating-services': 'Heating repair in Antioch: heat pumps, gas furnaces, electric furnaces and heat strips.',
      'tune-ups-maintenance': 'Spring AC and fall heating tune-ups for Antioch homes, to catch weak parts before they fail.',
      'system-replacement': 'HVAC replacement in Antioch: new heat pumps, air conditioners and furnaces sized to your home.',
    },
    faq: [
      ['Does NexClima provide AC repair in Antioch, TN?', 'Yes. Antioch is one of the areas our La Vergne-based HVAC team serves. We repair central air conditioners and heat pumps of every major brand, including systems that run but blow warm air, freeze up, leak water or won’t start.'],
      ['How much does an HVAC diagnostic visit cost in Antioch?', 'Our diagnostic service fee is $99, the same as everywhere we work. When you approve the recommended repair and NexClima completes it, there is no additional diagnostic charge. Any diagnostic fee already paid is applied toward the quoted total repair price. You get the price before any work starts.'],
      ['Do you offer same-day HVAC repair in Antioch?', 'Same-day service is available, depending on that day’s schedule. Call (615) 669-9287 and we’ll give you the earliest time we have.'],
      ['Do you repair furnaces and heat pumps in Antioch?', 'Yes. We repair heat pumps, gas furnaces and electric furnaces, from defrost and refrigerant problems to ignitors, flame sensors, heat strips and thermostats.'],
      ['How often should I schedule HVAC maintenance in Antioch?', 'Twice a year: the cooling side in spring and the heating side in fall. If your home has a heat pump, which runs all year, both visits matter.'],
      ['Can NexClima replace my residential HVAC system?', 'Yes. We size the new heat pump, air conditioner or furnace to your home, check the ductwork you already have and show you the options side by side. Installation work has a 1-year warranty, and the equipment carries the manufacturer’s 5–10 year parts warranty.'],
      ['How can I schedule HVAC service in Antioch?', 'Call or text (615) 669-9287, message us on WhatsApp, use the form on this page or book online. We’re open Monday to Saturday, 8:00 AM to 5:00 PM.'],
    ],
    nearby: ['hvac-services-nashville-tn', 'hvac-services-la-vergne-tn', 'hvac-services-smyrna-tn'],
  },
];

export const homeFaq = [
  ['How fast can you come out?', 'We offer same-day service when available. Call us and we’ll give you the earliest time we have; homes close to our La Vergne-based team, in La Vergne, Smyrna and southeast Nashville, are usually the quickest to reach.'],
  ['How much does a diagnostic visit cost?', 'Our diagnostic service fee is $99. If you approve the recommended repair and we complete it, there is no additional diagnostic charge. Any diagnostic fee already paid is applied toward the quoted total repair price.'],
  ['What are the signs my AC system needs repair?', 'Warm air from the vents, ice on the lines, water around the indoor unit, new noises, a breaker that trips, or a power bill that jumps without a reason.'],
  ['Why is airflow weak in some rooms?', 'Usually a dirty filter or coil, a blower problem, closed or blocked vents, or leaky or undersized ductwork. We measure airflow to find which one it is.'],
  ['How often should I service my HVAC system?', 'Twice a year: cooling in spring, heating in fall. Heat pumps work all year, so both visits matter.'],
  ['Do you work on commercial buildings?', 'No. We focus on homes: houses, townhomes and condos, and the people who live in them.'],
  ['Do you offer service in Spanish?', 'Yes. We speak English and Spanish, so you can call, text or WhatsApp us in either language. Se habla español.'],
  ['Which areas do you serve?', 'La Vergne, Smyrna, Murfreesboro, Nashville (including Antioch), Brentwood, Franklin, Mt. Juliet and Lebanon, and the communities in between.'],
];

// Política de diagnóstico aprobada por Willmer el 20-12-2026 (Plan Maestro V4.0): $99; sin cargo adicional de
// diagnóstico si NexClima hace la reparación aprobada; lo ya pagado se aplica al total cotizado. No es un descuento:
// no escribir «$99 off» ni que se rebaja el precio de la reparación. Si cambia, cambiarla aquí y revisar HCP.
export const diagnosticPolicy = 'Our diagnostic service fee is $99. When you approve the recommended repair and NexClima completes it, there is no additional diagnostic charge. Any diagnostic fee already paid is applied toward the quoted total repair price.';

// About us › «How we work» (WEB-01). Solo prácticas recogidas en el manual de filosofía de NexClima (08-12-2026).
// Fotos auténticas de NexClima (inventario V3.2); no indican ciudad ni trabajo concreto. «links»: rutas que ya existen.
export const howWeWork = {
  intro: 'Every job follows the same steps: we listen, measure, explain what we found, get your approval, then do the work and check it.',
  steps: [
    { h: 'Diagnosis and repair', img: 'work-diag', fee: true, links: [['AC repair', 'air-conditioning-services-in-middle-tennessee'], ['Heating repair', 'residential-heating-services']],
      p: ['We start by asking what you’ve noticed and when it began. Safety comes first: we check for electrical, gas and refrigerant hazards before working on the system. Then we test and measure to find the actual cause instead of replacing parts by trial and error.',
        'We show you what we found, explain your options and send a digital estimate. The repair starts only after you approve it.'] },
    { h: 'Installation and replacement', img: 'work-install', links: [['System replacement', 'system-replacement']],
      p: ['A replacement starts with the equipment you have now: its capacity, its connections and the space it sits in. The old system’s size is a starting point, not proof it was right, so we raise any sizing questions before you choose.',
        'We protect floors and access paths, recover the old refrigerant with proper equipment instead of venting it, and remove the old unit for responsible disposal. We pressure-test and evacuate the new system following the manufacturer’s instructions, then check airflow, temperatures and operation before we call the job done.'] },
    { h: 'Ductwork', img: 'work-duct', links: [],
      p: ['We install ductwork as part of new-home projects, following the plans and specifications provided by the builder, and we check airflow when the system is started up.'] },
    { h: 'Seasonal maintenance', img: 'work-maint', links: [['Tune-ups and maintenance', 'tune-ups-maintenance']],
      p: ['A tune-up is preventive service for a system that still works. We inspect accessible components such as filters, coils and drainage, check how the system operates and tell you what we found.',
        'A tune-up is not a repair: if we find a problem, we explain it and quote it, and nothing extra is done without your approval. If your system has already stopped working properly, a diagnostic visit is the right place to start.'] },
  ],
};

// Precio del tune-up, confirmado por NexClima el 04-12-2026: $99 es el precio normal; $79 es la promoción de invierno
// del tune-up de calefacción, hasta el 31-01-2027 (hora del Centro, Tennessee). El build compara la fecha de hoy en
// Tennessee con «ends»: dentro de plazo muestra la promoción y, pasado el plazo, solo el precio normal (ver build.mjs).
export const tuneUp = {
  title: 'Precision tune-up',
  regular: '$99',
  text: 'AC or heating tune-up: coil cleaning, electrical testing, refrigerant and airflow check, drain flush and a written report.',
  promo: {
    title: 'Winter Special — Precision Heating Tune-Up',
    short: 'winter heating tune-up', // para la franja de la portada
    price: '$79',
    save: '$20',
    ends: '2027-01-31', // último día de la oferta, incluido
    text: 'Heating tune-up for furnaces and heat pumps: electrical testing, airflow and refrigerant checks, safety controls and a written report.',
  },
};

// Ofertas de /specials/. La primera es el tune-up (precio normal o promoción según la fecha). Las ofertas no llevan
// fecha de caducidad salvo la promoción del tune-up.
export const specials = [
  { tuneUp: true },
  {
    title: 'Second opinion on a replacement quote',
    price: 'Free',
    was: '',
    text: 'Were you told you need a new system? Send us the quote; we’ll check whether a repair still makes sense.',
  },
];
export const specialsConfirmed = true; // confirmado 28-11-2026 (false = página oculta y con noindex)

// Empleo (/careers/): se recogen candidaturas para oportunidades futuras. No hay vacantes publicadas: no añadir
// sueldos, beneficios, vacantes, garantías de empleo ni programas de aprendizaje sin confirmación de NexClima.
// Las candidaturas llegan por correo (Resend, como los leads) a CAREERS_TO o, si no existe, a LEAD_TO; no se guardan en
// la web ni van a Google Analytics. El currículum es opcional: solo PDF, hasta resumeMaxMB.
export const careers = {
  positions: ['HVAC Service Technician', 'HVAC Installer', 'HVAC Maintenance Technician', 'HVAC Helper / Apprentice', 'Customer Service Representative', 'Dispatcher', 'HVAC Sales Representative', 'Other'],
  experience: ['None yet', 'Less than 1 year', '1–2 years', '3–5 years', '6–10 years', 'More than 10 years'],
  employment: ['Full-Time', 'Part-Time', 'Flexible'],
  epa: ['Type I', 'Type II', 'Type III', 'Universal', 'None', 'Not Applicable'],
  // 1 MB: en el plan gratuito de Workers (10 ms de CPU por petición) un PDF de 1 MB usa ~5 ms; 3 MB llegaba a ~13 ms.
  // Con Workers Paid se puede subir a 3.
  resumeMaxMB: 1,
  // Cloudflare Turnstile (antibots) del formulario de empleo. La «site key» es pública: puede ir aquí o en la variable de
  // build TURNSTILE_SITE_KEY (Workers Builds). La clave SECRETA nunca va en el repositorio: es el secreto del Worker
  // TURNSTILE_SECRET_KEY. Sin site key, el formulario sale desactivado con un aviso (no se envía nada sin protección).
  turnstileSiteKey: '0x4AAAAAAGldMqipOxXn9Qxs', // widget «NexClima Careers» (hostname nexclima.us, Managed), 09-12-2026
  // Plazo de conservación aprobado por NexClima (09-12-2026): 12 meses. Lo cumple NexClima a mano en el correo
  // (ver LEEME.md: búsqueda mensual de «[NexClima Careers]» con más de 12 meses y borrado). Sale en la política de privacidad.
  retention: 'We keep applications for up to 12 months after we receive them, unless a longer period is required by law, and then delete them from our email.',
};
