"""Página del eclipse en español (/eclipse-2027/) y en inglés (/en/eclipse-2027/).

La usa tools/build_pages.py. Los datos salen de assets/data/eclipse.js (configuración)
y eclipse-astro.js (cálculo); aquí van los textos, uno al lado del otro en ambos idiomas.
Las secciones con data-ecl-when se muestran solas según la etapa: ver docs/ECLIPSE.md.
"""
import datetime
import html
import math

e = html.escape
ES, EN = "/eclipse-2027/", "/en/eclipse-2027/"
ICS = {"es": ES + "eclipse-isla-lemuy-2027.ics", "en": EN + "eclipse-isla-lemuy-2027.ics"}
SCRIPTS = ["/assets/data/eclipse.js?v=3", "/assets/data/eclipse-astro.js?v=3", "/assets/js/eclipse-core.js?v=2",
           "/assets/js/eclipse-art.js?v=1", "/assets/js/eclipse-sim.js?v=2", "/assets/js/eclipse-page.js?v=2"]
CSS = ["/assets/eclipse.css?v=2", "/assets/eclipse-page.css?v=2"]


def local(s):
    """Hora de Chile continental (UTC-3 en febrero) de un instante UTC de la tabla."""
    return datetime.datetime.strptime(s, "%Y-%m-%dT%H:%M:%SZ") - datetime.timedelta(hours=3)


def hms(s):
    return local(s).strftime("%H:%M:%S")


def dur(n):
    return f"{n // 60} min {n % 60:02d} s"


def moon_at(A, minute):
    """Posición de la Luna a tantos minutos desde las 10:00, en radios solares."""
    P = A["path"]
    i = max(1, next((k for k, r in enumerate(P) if r[0] >= minute), len(P) - 1))
    a, b = P[i - 1], P[i]
    t = (minute - a[0]) / (b[0] - a[0])
    return a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t


def covered(A, x, y):
    r, d = A["ratio"], math.hypot(x, y)
    if d >= 1 + r:
        return 0
    if d <= 1 - r:
        return r * r
    a, b = math.acos((d * d + 1 - r * r) / (2 * d)), math.acos((d * d + r * r - 1) / (2 * d * r))
    return (a + r * r * b - .5 * math.sqrt((1 + r - d) * (d + 1 - r) * (d - 1 + r) * (d + 1 + r))) / math.pi


def disc(A, minute, n):
    x, y = moon_at(A, minute)
    return (f'<svg viewBox="-60 -60 120 120" aria-hidden="true"><mask id="m{n}"><circle r="46" fill="#fff"/>'
            f'<circle cx="{x * 46:.1f}" cy="{-y * 46:.1f}" r="{A["ratio"] * 46:.1f}" fill="#000"/></mask>'
            f'<circle r="46" fill="url(#sol)" mask="url(#m{n})"/></svg>'), covered(A, x, y)


def ics(b, lang):
    A, C = b.D["eclipseAstro"], b.D["eclipse"]
    L = A["labels"]
    esc = lambda t: t.replace("\\", "\\\\").replace(";", "\\;").replace(",", "\\,").replace("\n", "\\n")  # noqa: E731
    z = lambda s: s.replace("-", "").replace(":", "")  # noqa: E731
    es = lang == "es"
    title = "Eclipse solar anular en Isla Lemuy" if es else "Annular solar eclipse on Lemuy Island"
    text = (f"Anillo de fuego de {L['c2']} a {L['c3']}, máximo a las {L['max']} (hora de Chile). La fase parcial va de {L['c1']} a {L['c4']}.\n"
            "Nunca mires al Sol sin lentes certificados ISO 12312-2, tampoco durante el anillo." if es else
            f"Ring of fire from {L['c2']} to {L['c3']}, maximum at {L['max']} (local time in Chile). The partial phase runs from {L['c1']} to {L['c4']}.\n"
            "Never look at the Sun without ISO 12312-2 eclipse glasses, not even during the ring.")
    alarm = lambda t, d: ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + esc(d), f"TRIGGER:{t}", "END:VALARM"]  # noqa: E731
    lines = ["BEGIN:VCALENDAR", "VERSION:2.0", f"PRODID:-//isladelemuy.cl//Eclipse 2027//{lang.upper()}", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
             "BEGIN:VEVENT", "UID:eclipse-20270206@isladelemuy.cl", "DTSTAMP:" + C["verifiedAt"].replace("-", "") + "T000000Z",
             "DTSTART:" + z(A["c1"]), "DTEND:" + z(A["c4"]), "SUMMARY:" + esc(title),
             "LOCATION:" + esc("Isla Lemuy, Puqueldón, Chiloé, Chile"), f"GEO:{A['lat']};{A['lon']}", "DESCRIPTION:" + esc(text),
             f"URL:{b.SITE}{ES if es else EN}", "TRANSP:TRANSPARENT",
             *alarm("-P1D", "Mañana es el eclipse: revisa el pronóstico y tus lentes" if es else "Eclipse tomorrow: check the forecast and your glasses"),
             *alarm("-PT1H", "El eclipse empieza en una hora" if es else "The eclipse starts in one hour"), "END:VEVENT", "END:VCALENDAR"]
    return "\r\n".join(b.ics_fold(x) for x in lines) + "\r\n"


def service_times(b, d):
    """Salidas programadas de la mañana del eclipse, según el itinerario habitual."""
    deps = [t for t, _ in b.all_departures(d)]
    return len([t for t in deps if "06:00" <= t < "10:00"])


def build(b, lang):
    es = lang == "es"
    T = lambda a, c: a if es else c  # noqa: E731
    A, C = b.D["eclipseAstro"], b.D["eclipse"]
    L, S = A["labels"], C["sources"]
    path = ES if es else EN
    cov = round(A["coverage"])
    rings = [x["ring"] for x in A["localities"]] + [x["ring"] for x in A["spots"].values()]
    lo, hi = min(A["localities"], key=lambda x: x["ring"]), max(A["localities"], key=lambda x: x["ring"])
    minga = next(x for x in b.EVENTS["items"] if x["id"] == "minga-tiradura-de-casa-liucura")
    car = next(x["price"] for x in b.FERRY["tariffs"]["items"] if x["id"] == "auto")
    btn = lambda href, a, c, cls="": f'<a class="ep-btn {cls}" href="{e(href)}">{e(T(a, c))}</a>'  # noqa: E731

    both = lambda xs: ", ".join(xs[:-1]) + T(" y ", " and ") + xs[-1]  # noqa: E731
    ins, out = both([x["name"] for x in A["cities"] if x["ring"]]), both([x["name"] for x in A["cities"] if not x["ring"]])
    top = max(A["cities"], key=lambda x: x["ring"])

    # ---------------------------------------------------------------- portada
    head = f"""<div class="eh" id="eh">
<div class="eh-p"><img src="/assets/fotos/eclipse-paisaje-1600.webp" srcset="/assets/fotos/eclipse-paisaje-900.webp 900w, /assets/fotos/eclipse-paisaje-1600.webp 1600w" sizes="(max-width: 760px) 900px, 100vw" alt="" width="1600" height="1420" fetchpriority="high">
<div class="eh-s"><img src="/assets/fotos/eclipse-anillo.webp" alt="" width="720" height="720"><canvas aria-hidden="true"></canvas></div></div>
<div class="eh-t">
<h1>{T("Eclipse solar anular 2027 en Isla Lemuy, Chiloé", "Annular solar eclipse 2027 on Lemuy Island, Chile")}</h1>
<p class="eh-d"><b>{T("6 de febrero de 2027", "6 February 2027")}</b></p>
<p class="eh-l">{T("El anillo de fuego: un encuentro extraordinario entre el Sol, la Luna y el mar interior.", "The ring of fire: an extraordinary meeting of the Sun, the Moon and the inland sea.")}</p>
<div class="ec" data-ecl-cd hidden></div>
<div class="eh-g">{btn("#simulador", "Simular el eclipse", "Simulate the eclipse", "is-main")}{btn("#lugares", "Explorar lugares de observación", "Explore viewing spots")}{btn("#viaje", "Planificar mi viaje", "Plan my trip")}<a class="ep-btn" data-ecl-when="antes dia" href="{ICS[lang]}">{T("Agregar al calendario", "Add to calendar")}</a></div>
</div>
<p class="eh-n">{T("Representación artística sobre una foto de la costa cerca de Detif. Foto: isladelemuy.cl", "Artist's impression over a photo of the coast near Detif. Photo: isladelemuy.cl")}</p>
</div>"""

    # -------------------------------------------------- día y después del evento
    # Van en <template> para que el buscador no lea «el eclipse ya pasó» antes de tiempo:
    # eclipse-core.js los inserta solo cuando llega su etapa.
    now = f"""<template data-ecl-tpl="dia"><section class="ep-day"><h2>{T("Hoy es el eclipse", "The eclipse is today")}</h2>
<p>{T(f"Fase parcial desde las {L['c1']}. Anillo de fuego de <b>{L['c2']} a {L['c3']}</b>. Todo termina a las {L['c4']}.", f"Partial phase from {L['c1']}. Ring of fire from <b>{L['c2']} to {L['c3']}</b>. It all ends at {L['c4']}.")}</p>
<ul class="ep-quick"><li><a href="/horarios-barcaza-lemuy/">{T("Horario de la barcaza", "Ferry timetable")}</a></li><li><a href="/?ver=servicios">{T("Servicios en el mapa", "Services on the map")}</a></li><li><a href="/?ver=bencina">{T("Bencina", "Fuel")}</a></li><li><a href="/emergencias/">{T("Emergencias", "Emergencies")}</a></li></ul></section></template>
<template data-ecl-tpl="despues archivo"><section class="ep-after"><h2>{T("El eclipse ya pasó", "The eclipse is over")}</h2>
<p>{T(f"El 6 de febrero de 2027 la Luna formó un anillo frente al Sol, sobre Isla Lemuy, de {L['c2']} a {L['c3']} según el cálculo astronómico. Esta página queda como archivo: puedes revivir la secuencia en el simulador.", f"On 6 February 2027 the Moon formed a ring in front of the Sun over Lemuy Island, from {L['c2']} to {L['c3']} according to the astronomical calculation. This page stays as an archive: you can replay the sequence in the simulator.")}</p></section></template>
"""
    if C["after"]["gallery"]:
        now += (f'<template data-ecl-tpl="despues archivo"><section><h2>{T(e(C["after"]["title"]), "What the 2027 eclipse looked like")}</h2><ul class="gal">'
                + "".join(f'<li><img src="{e(g["img"])}" alt="{e(g["alt"])}" width="960" height="600" loading="lazy" decoding="async"><span>{e(g["alt"])} · {e(g["credit"])}</span></li>' for g in C["after"]["gallery"]) + "</ul></section></template>")

    warn = f"""<div class="ep-warn" role="note"><b>{T("Nunca mires al Sol sin protección, tampoco durante el anillo.", "Never look at the Sun without protection, not even during the ring.")}</b> {T("Usa lentes para eclipse con norma ISO 12312-2 en todas las fases. Los lentes de sol no sirven.", "Wear ISO 12312-2 eclipse glasses through every phase. Sunglasses are not enough.")} <a href="#seguridad">{T("Cómo mirarlo sin riesgo", "How to watch safely")}</a></div>"""

    what = f"""<section id="que-es"><h2>{T("Qué ocurrirá el 6 de febrero de 2027", "What will happen on 6 February 2027")}</h2>
<p>{T("La Luna pasará justo frente al Sol, pero se verá un poco más chica que él. Por eso no lo tapará entero: quedará un borde brillante alrededor, el llamado anillo de fuego. Es un eclipse solar anular, y en Chile la franja donde se ve el anillo cruza Chiloé, en la Región de Los Lagos, y sigue por la Patagonia.", "The Moon will pass directly in front of the Sun, but it will look slightly smaller than the Sun. It will not cover it completely, so a bright rim will remain all around: the ring of fire. This is an annular solar eclipse, and in Chile the path of the ring crosses Chiloé, in the Los Lagos Region, and continues across Patagonia.")}</p>
<p>{T(f"En Isla Lemuy la fase parcial empieza a las {L['c1']}, el anillo se ve de <b>{L['c2']} a {L['c3']}</b> y todo termina a las {L['c4']}, hora de Chile continental.", f"On Lemuy Island the partial phase begins at {L['c1']}, the ring is visible from <b>{L['c2']} to {L['c3']}</b>, and it all ends at {L['c4']}, local time in mainland Chile (UTC−3).")}</p>
<h3 class="ep-h3">{T("Por qué verlo desde Isla Lemuy", "Why watch it from Lemuy Island")}</h3><ul class="plain">
<li>{T(f"Toda la isla queda dentro de la franja: el anillo dura cerca de {round(A['ring'] / 60)} minutos en Puqueldón. Más al norte, en {out}, no se verá el anillo.", f"The whole island lies inside the path: the ring lasts about {round(A['ring'] / 60)} minutes in Puqueldón. Further north, in {out}, the ring will not be visible.")}</li>
<li>{T("Hay costa abierta, miradores y campo despejado a pocos kilómetros unos de otros.", "Open shoreline, viewpoints and farmland are only a few kilometres apart.")}</li>
<li>{T('Se llega en unos 10 minutos de barcaza desde Huicha, cerca de Chonchi, y puedes sumar tres <a href="/iglesias-unesco/">iglesias Patrimonio de la Humanidad</a> al viaje.', 'It is about 10 minutes by ferry from Huicha, near Chonchi, and you can add three <a href="/iglesias-unesco/">UNESCO World Heritage churches</a> to the trip.')}</li></ul>
<p class="muted">{T(f"El anillo dura más en el sur de Chiloé: cerca de {round(top['ring'] / 60)} minutos en {top['name']}. Ningún lugar asegura cielo despejado.", f"The ring lasts longer in southern Chiloé: about {round(top['ring'] / 60)} minutes in {top['name']}. No place can guarantee clear skies.")}</p></section>"""

    sim = f"""<section class="ep-sim" id="simulador" aria-labelledby="simH"><div class="ep-in"><h2 id="simH">{T("Simulador: así se verá el eclipse desde Puqueldón", "Simulator: how the eclipse will look from Puqueldón")}</h2>
<div class="ep-sg"><div id="eclSim"><noscript>{T("El simulador necesita JavaScript. Más abajo están todos los horarios.", "The simulator needs JavaScript. All the times are listed below.")}</noscript></div>
<figure class="ep-sl"><img id="simL" src="/assets/fotos/puqueldon-bahia.webp" alt="{T("Puqueldón y su bahía desde el aire", "Puqueldón and its bay from the air")}" width="960" height="600" loading="lazy" decoding="async"><figcaption>{T("Así bajaría la luz. Recreación visual sobre una foto de Puqueldón. Foto: isladelemuy.cl", "How the light may dim. Visual recreation over a photo of Puqueldón. Photo: isladelemuy.cl")}</figcaption></figure></div>
<p class="ep-mut">{T("El Sol se muestra como se ve con filtro solar. La posición de la Luna, el porcentaje, la altura y la dirección están calculados. Las manchas del Sol y la baja de luz son una aproximación: no se hará de noche.", "The Sun is shown as seen through a solar filter. The Moon’s position, percentage, altitude and direction are calculated. The sunspots and the dimming are an approximation: it will not get as dark as night.")}</p></div></section>"""

    # -------------------------------------------------------- fases con horario
    mins = lambda s: (local(s) - datetime.datetime(2027, 2, 6, 10)).total_seconds() / 60  # noqa: E731
    seq = [(mins(A["c1"]), L["c1"], T("Empieza la fase parcial", "Partial phase begins"), T("La Luna toca el borde del Sol", "The Moon touches the edge of the Sun")),
           (65, "11:05", T("La Luna avanza", "The Moon moves in"), None),
           (mins(A["c2"]), L["c2"], T("Aparece el anillo", "The ring appears"), T("El Sol rodea por completo a la Luna", "The Sun fully surrounds the Moon")),
           (mins(A["max"]), L["max"], T("Máximo", "Maximum"), T(f"{cov} % del Sol cubierto", f"{cov}% of the Sun covered")),
           (mins(A["c3"]), L["c3"], T("Termina el anillo", "The ring ends"), T("Vuelve la fase parcial", "The partial phase returns")),
           (160, "12:40", T("La Luna se aleja", "The Moon moves out"), None),
           (mins(A["c4"]), L["c4"], T("Termina el eclipse", "The eclipse ends"), T("El Sol queda despejado", "The Sun is clear again"))]
    lis = ""
    for n, (m, hm, t, d) in enumerate(seq):
        art, c = disc(A, m, n)
        d = d or T(f"{round(c * 100)} % del Sol cubierto", f"{round(c * 100)}% of the Sun covered")
        lis += f'<li{" class=is-ring" if n in (2, 3, 4) else ""}>{art}<b>{hm}</b><span>{t}</span><small>{d}</small></li>'
    rows = "".join(f'<tr{" class=is-ref" if x["name"] == "Puqueldón" else ""}><th scope="row">{e(x["name"])}</th><td>{dur(x["ring"])}</td><td>{hms(x["c2"])}</td><td>{hms(x["max"])}</td><td>{hms(x["c3"])}</td></tr>' for x in A["localities"])
    phases = f"""<section class="ep-ph" aria-labelledby="phH"><div class="ep-in"><h2 id="phH">{T("Horarios del eclipse en Isla Lemuy", "Eclipse times on Lemuy Island")}</h2>
<p>{T(f"Sábado 6 de febrero de 2027, hora de Chile continental. En Puqueldón el anillo dura <b>{dur(A['ring'])}</b> y el Sol estará a {round(A['alt'])}° de altura, hacia el noreste.", f"Saturday 6 February 2027, local time in mainland Chile (UTC−3). In Puqueldón the ring lasts <b>{dur(A['ring'])}</b>, with the Sun {round(A['alt'])}° above the horizon, to the north-east.")}</p>
<svg width="0" height="0" class="ep-def" aria-hidden="true"><defs><radialGradient id="sol"><stop offset="0" stop-color="#ffd58a"/><stop offset=".7" stop-color="#ffb347"/><stop offset="1" stop-color="#ee7d18"/></radialGradient></defs></svg>
<ol class="ep-seq">{lis}</ol></div></section>
<section class="ep-tab"><h2>{T("Cuánto dura el anillo en cada sector", "How long the ring lasts in each village")}</h2>
<p>{T(f"El anillo se verá en toda la isla. Mientras más al sur, más dura: de {dur(lo['ring'])} en {lo['name']} a {dur(hi['ring'])} en {hi['name']}. La diferencia es pequeña, así que pesa más encontrar cielo despejado.", f"The ring will be visible from the whole island. The further south, the longer it lasts: from {dur(lo['ring'])} in {lo['name']} to {dur(hi['ring'])} in {hi['name']}. The difference is small, so clear sky matters more.")}</p>
<div class="ep-scroll" tabindex="0" role="region" aria-label="{T("Tabla de horarios por localidad", "Table of times by village")}"><table><thead><tr><th scope="col">{T("Localidad", "Village")}</th><th scope="col">{T("Duración", "Duration")}</th><th scope="col">{T("Empieza el anillo", "Ring begins")}</th><th scope="col">{T("Máximo", "Maximum")}</th><th scope="col">{T("Termina el anillo", "Ring ends")}</th></tr></thead><tbody>{rows}</tbody></table></div>
<p class="muted">{T(f'Cálculo propio con las efemérides DE421 de la NASA, comprobado con la <a href="{e(S["nasa"])}" rel="noopener">tabla oficial de la NASA</a> para este eclipse. Las horas coinciden al minuto con las que publica la <a href="{e(S["chonchi"])}" rel="noopener">Municipalidad de Chonchi</a>, al otro lado del canal. Pueden variar unos segundos por el relieve de la Luna y la altura del terreno.', f'Our own calculation with NASA’s DE421 ephemeris, checked against <a href="{e(S["nasa"])}" rel="noopener">NASA’s official table</a> for this eclipse. Times match to the minute those published by the <a href="{e(S["chonchi"])}" rel="noopener">Municipality of Chonchi</a>, across the channel (in Spanish). They may vary by a few seconds because of the Moon’s terrain and local elevation.')}</p></section>"""

    # ---------------------------------------------------- lugares para observar
    acc = {"publico": T("Espacio público", "Public space"), "confirmar": T("Acceso por confirmar", "Access to be confirmed"),
           "recinto": T("Recinto: confirmar apertura", "Venue: confirm it is open"), "oficial": T("Punto oficial", "Official site")}
    off = {o["id"] for o in C["official"]}
    cards = ""
    for i, s in enumerate(C["spots"], 1):
        p, x, k = b.BY_ID[s["id"]], (s if es else s["en"]), ("oficial" if s["id"] in off else s["access"])
        cards += (f'<li><i aria-hidden="true">{i}</i><div><h3><a href="{b.place_url(p)}">{e(p["name"] if es else x["name"])}</a></h3><p class="ep-ac ac-{k}">{e(p["sector"])} · {acc[k]}</p>'
                  f'<p>{e(x["text"])}</p><p class="muted">{e(x["note"])}</p><p class="ep-rg">{T("Anillo", "Ring")}: {dur(A["spots"][s["id"]]["ring"])}</p></div></li>')
    gal = "".join(f'<li><img src="/assets/fotos/{f}.webp" alt="{e(t)}" width="960" height="600" loading="lazy" decoding="async"><span>{e(t)}</span></li>' for f, t in (
        ("detif-playa", T("Costa cerca de Detif", "Coast near Detif")), ("puqueldon-campos", T("Campos de Puqueldón", "Farmland in Puqueldón")), ("aldachildo-costa", T("Bahía de Aldachildo", "Aldachildo bay"))))
    none = "" if off else T(" A la fecha no encontramos puntos oficiales de observación anunciados para la isla.", " So far we have found no official viewing sites announced for the island.")
    spots = f"""<section id="lugares"><h2>{T("Dónde ver el eclipse en Isla Lemuy", "Where to watch the eclipse on Lemuy Island")}</h2>
<p>{T(f"Elige un lugar abierto hacia el <b>noreste</b>, sin árboles ni cerros cerca. A {round(A['alt'])}° de altura, el Sol estará algo más arriba de la mitad entre el horizonte y lo más alto del cielo. En Chiloé puede estar nublado incluso en verano: revisa el pronóstico el día anterior.", f"Choose a place open to the <b>north-east</b>, with no trees or hills nearby. At {round(A['alt'])}° the Sun will be a little over halfway between the horizon and the top of the sky. Chiloé can be cloudy even in summer: check the forecast the day before.")}</p>
<ul class="gal" tabindex="0" aria-label="{T("Fotos de la isla", "Photos of the island")}">{gal}</ul>
<p class="muted">{T("La isla desde el aire. Fotos: isladelemuy.cl.", "The island from the air. Photos: isladelemuy.cl.")}</p>
<h3 class="ep-h3">{T("Lugares sugeridos", "Suggested places")}</h3>
<p>{T("Son sugerencias de isladelemuy.cl, no sitios habilitados para el evento." + none + " No tenemos información verificada de estacionamiento ni de capacidad.", "These are suggestions by isladelemuy.cl, not sites set up for the event." + none + " We have no verified information on parking or capacity.")}</p>
<ol class="ep-sp">{cards}</ol>
<p class="ep-act">{btn("/?ver=eclipse-lugares", "Verlos en el mapa, con ruta desde la barcaza", "See them on the map (in Spanish)", "is-dark")}</p></section>"""

    # ------------------------------------------------------------------- viaje
    am = service_times(b, "lemuy")
    trip = [
        (T("Cómo llegar desde Castro y Chonchi", "Getting there from Castro and Chonchi"), T("En barcaza desde la rampa de Huicha, a 4 km de Chonchi, en la Isla Grande de Chiloé. También hay buses desde Castro que cruzan en la barcaza.", "By ferry from the Huicha ramp, 4 km from Chonchi on the main island of Chiloé. Buses from Castro also cross on the ferry."),
         [("/como-llegar/", T("Cómo llegar paso a paso", "Step-by-step directions")), ("/?ver=barcazas", T("Barcazas en el mapa", "Ferries on the map"))]),
        (T("Horarios de barcazas", "Ferry timetable"), T(f"El cruce toma unos 10 minutos. A pie es gratis y un auto paga {b.clp(car)} (tarifa referencial). El itinerario habitual tiene {am} salidas hacia Lemuy entre las 6:00 y las 10:00. No hay un horario especial anunciado para el eclipse: cruza temprano y confirma con el operador.", f"The crossing takes about 10 minutes. It is free on foot and a car pays CLP {car:,} (reference fare). The regular timetable has {am} departures to Lemuy between 6:00 and 10:00. No special timetable has been announced for the eclipse: cross early and check with the operator."),
         [("/horarios-barcaza-lemuy/", T("Horario programado", "Timetable")), ("/barcazas/", T("Tarifas", "Fares"))]),
        (T("Dónde dormir", "Where to stay"), T("Hay cabañas, hospedajes y campings. Dormir en la isla te ahorra cruzar esa mañana. Consulta la disponibilidad directamente con cada lugar.", "There are cabins, guesthouses and campsites. Staying overnight saves you the crossing that morning. Ask each place directly about availability."),
         [("/?ver=dormir", T("Alojamientos en el mapa", "Places to stay on the map")), ("/?ver=camping", T("Campings en el mapa", "Campsites on the map")), ("/alojamientos/", T("Lista con teléfonos", "List with phone numbers"))]),
        (T("Dónde comer", "Where to eat"), T("El eclipse termina a la hora de almuerzo. Llama antes para confirmar que abren.", "The eclipse ends at lunchtime. Call ahead to confirm they are open."),
         [("/?ver=comer", T("Restaurantes en el mapa", "Restaurants on the map")), ("/restaurantes/", T("Lista de restaurantes", "List of restaurants"))]),
        (T("Servicios y emergencias", "Services and emergencies"), T("Llega con el estanque lleno y algo de efectivo. En la isla hay estación de servicio, cajero, almacenes y centros de salud.", "Arrive with a full tank and some cash. The island has a fuel station, a cash machine, small shops and health centres."),
         [("/?ver=bencina", T("Bencina en el mapa", "Fuel on the map")), ("/servicios/", T("Lista de servicios", "List of services")), ("/emergencias/", T("Emergencias", "Emergencies"))]),
        (T("Actividades ese fin de semana", "What else is on that weekend"), T(f'Ese sábado se realiza en Liucura la <a href="{b.CAL_PATH}#{minga["id"]}">{e(minga["name"])}</a>: los vecinos se juntan para trasladar una casa entera. El domingo 7 siguen la aserradura a brazos en Lincay y la trilla a yegua suelta en San Agustín.', f'That Saturday Liucura holds its <a href="{b.CAL_PATH}#{minga["id"]}">minga de tiradura de casa</a>, a Chiloé tradition in which neighbours gather to move an entire house. On Sunday 7 there is hand sawing in Lincay and traditional threshing with horses in San Agustín.'),
         [(b.CAL_PATH, T("Calendario de verano", "Summer calendar")), ("/?ver=rutas", T("Rutas en el mapa", "Routes on the map")), ("/iglesias-unesco/", T("Iglesias UNESCO", "UNESCO churches")), ("/que-hacer/", T("Qué hacer en la isla", "Things to do"))]),
    ]
    plan = f"""<section id="viaje"><h2>{T("Planifica tu viaje a Isla Lemuy", "Plan your trip to Lemuy Island")}</h2>
<p>{T(f"El eclipse empieza a las {L['c1']}. Conviene estar en la isla temprano o llegar el día anterior.", f"The eclipse starts at {L['c1']}. Be on the island early or arrive the day before. The linked pages and the map are in Spanish.")} <a href="/">{T("Abrir el mapa turístico de la isla", "Open the island map")}</a></p>
<div class="ep-trip">{"".join(f'<div><h3>{t}</h3><div><p>{d}</p><p class="ep-ln">{"".join(f"""<a href="{u}">{x}</a>""" for u, x in ls)}</p></div></div>' for t, d, ls in trip)}</div></section>"""

    safe = f"""<section id="seguridad"><h2>{T("Cómo mirarlo sin dañar la vista", "How to watch without harming your eyes")}</h2>
<p>{T("En un eclipse anular siempre queda una parte del Sol a la vista. Por eso no hay ningún momento en que se pueda mirar sin protección.", "In an annular eclipse part of the Sun is always visible, so there is no moment when it is safe to look without protection.")}</p>
<ul class="plain">
<li>{T("Ponte los lentes ISO 12312-2 antes de mirar al Sol y aparta la vista antes de sacártelos.", "Put on your ISO 12312-2 glasses before looking at the Sun, and look away before taking them off.")}</li>
<li>{T("Revisa que no estén rayados ni rotos, y acompaña siempre a niños y niñas.", "Check that they are not scratched or torn, and always supervise children.")}</li>
<li>{T("No mires por cámaras, binoculares ni telescopios sin un filtro solar puesto delante del lente. Los lentes para eclipse no reemplazan ese filtro.", "Do not look through cameras, binoculars or telescopes without a solar filter on the front of the lens. Eclipse glasses do not replace that filter.")}</li>
<li>{T("Sin lentes puedes verlo proyectado: de espaldas al Sol, deja pasar la luz por un agujero pequeño en un cartón y mira la imagen en el suelo o en una hoja.", "Without glasses you can project it: with your back to the Sun, let the light through a small hole in a piece of card and look at the image on the ground or on paper.")}</li></ul>
<p class="muted">{T(f'Fuente: <a href="{e(S["safety"])}" rel="noopener">NASA, seguridad en eclipses</a> (en inglés).', f'Source: <a href="{e(S["safety"])}" rel="noopener">NASA, eclipse safety</a>.')}</p></section>"""

    sources = f"""<section id="fuentes"><h2>{T("Fuentes astronómicas", "Astronomical sources")}</h2><ul class="plain">
<li><a href="{e(S["nasa"])}" rel="noopener">{T("NASA, tabla de la franja del eclipse anular del 6 de febrero de 2027", "NASA, path table of the annular eclipse of 6 February 2027")}</a>{T(" (en inglés): límites, duración y altura del Sol.", ": limits, duration and altitude of the Sun.")}</li>
<li>{T("Efemérides DE421 del Laboratorio de Propulsión a Chorro (JPL) de la NASA, con las que calculamos los horarios de cada sector.", "DE421 ephemeris by NASA’s Jet Propulsion Laboratory (JPL), which we used to calculate the times for each village.")}</li>
<li><a href="{e(S["chonchi"])}" rel="noopener">{T("Municipalidad de Chonchi, horarios del eclipse", "Municipality of Chonchi, eclipse times (in Spanish)")}</a></li>
<li><a href="{e(S["safety"])}" rel="noopener">{T("NASA, seguridad en eclipses", "NASA, eclipse safety")}</a>{T(" (en inglés).", ".")}</li></ul>
<p class="muted">{T(f'Datos revisados el {b.fecha(C["verifiedAt"])}. Esta guía es de isladelemuy.cl, un sitio independiente: no es información oficial de la municipalidad.', f'Data checked on {datetime.date.fromisoformat(C["verifiedAt"]).strftime("%d %B %Y").lstrip("0")}. This guide is by isladelemuy.cl, an independent website. It is not official municipal information.')}</p></section>"""

    qa = [
        (T("¿A qué hora es el eclipse del 6 de febrero de 2027 en Chiloé?", "What time is the solar eclipse of 6 February 2027 in Chiloé?"),
         T(f"En Isla Lemuy la fase parcial empieza a las {L['c1']}, el anillo se ve de {L['c2']} a {L['c3']}, con el máximo a las {L['max']}, y todo termina a las {L['c4']} (hora de Chile continental).", f"On Lemuy Island the partial phase begins at {L['c1']}, the ring is visible from {L['c2']} to {L['c3']} with the maximum at {L['max']}, and it all ends at {L['c4']} (local time in mainland Chile, UTC−3).")),
        (T("¿Dónde ver el eclipse en Chiloé?", "Where can I see the eclipse in Chiloé?"),
         T(f"El anillo se ve dentro de una franja que cruza el centro y el sur de Chiloé. Toda Isla Lemuy, en la comuna de Puqueldón, está dentro, igual que {ins}. En {out} el eclipse será solo parcial.", f"The ring is visible within a path that crosses central and southern Chiloé. All of Lemuy Island, in the municipality of Puqueldón, lies inside it, as do {ins}. In {out} the eclipse will only be partial.")),
        (T("¿Se verá el anillo de fuego desde toda Isla Lemuy?", "Will the ring of fire be visible from all of Lemuy Island?"),
         T(f"Sí, si el cielo está despejado. Dura entre {dur(min(rings))} y {dur(max(rings))}, según el sector.", f"Yes, if the sky is clear. It lasts between {dur(min(rings))} and {dur(max(rings))}, depending on the village.")),
        (T("¿Se hará de noche?", "Will it get dark?"),
         T(f"No. La Luna tapará cerca del {cov} % del disco solar, así que la luz bajará, pero seguirá siendo de día.", f"No. The Moon will cover about {cov}% of the Sun’s disc, so the light will dim, but it will still be daytime.")),
        (T("¿Puedo mirar el eclipse sin lentes durante el anillo?", "Can I look at the ring without glasses?"),
         T("No. En un eclipse anular el Sol nunca queda cubierto por completo, así que no hay ningún momento seguro para mirarlo sin protección.", "No. In an annular eclipse the Sun is never completely covered, so there is no safe moment to look without protection.")),
        (T("¿Sirven los lentes de sol?", "Are sunglasses enough?"),
         T("No, aunque sean muy oscuros. Se necesitan lentes para eclipse que cumplan la norma ISO 12312-2.", "No, however dark they are. You need eclipse glasses that meet the ISO 12312-2 standard.")),
        (T("¿Hay barcazas especiales ese día?", "Will there be extra ferries that day?"),
         T('No hay un horario especial anunciado. Revisa el <a href="/horarios-barcaza-lemuy/">horario programado</a> y confirma con el operador.', 'No special timetable has been announced. Check the <a href="/horarios-barcaza-lemuy/">regular timetable</a> (in Spanish) and confirm with the operator.')),
    ]
    faq_html, faq_ld = b.faq(qa)
    if not es:
        faq_html = faq_html.replace("Preguntas frecuentes", "Frequently asked questions")

    img = f"{b.SITE}/assets/og-eclipse-2027{'' if es else '-en'}.jpg"
    # El eclipse es un fenómeno natural, no una actividad organizada con asistencia: Google pide no
    # marcar como Event lo que no lo es. Las fiestas del calendario sí usan Event.
    phenomenon = {"@type": "Thing", "@id": b.SITE + path + "#eclipse", "name": T("Eclipse solar anular del 6 de febrero de 2027", "Annular solar eclipse of 6 February 2027"),
                  "description": T(f"Anillo de fuego visible desde toda Isla Lemuy de {L['c2']} a {L['c3']}, con el máximo a las {L['max']}, hora de Chile.", f"Ring of fire visible from all of Lemuy Island from {L['c2']} to {L['c3']}, with the maximum at {L['max']}, local time in Chile."),
                  "image": img, "sameAs": [S["nasa"]], "mainEntityOfPage": {"@id": b.SITE + path + "#pagina"}}

    crumbs = ([(b.CAL_PATH, f"Calendario {b.EVENTS['season'].lower()}"), (ES, "Eclipse 2027")] if es else [(EN, "Eclipse 2027")])
    b.emit(path, b.page(
        path, T("Eclipse solar 2027 en Chiloé: hora y dónde verlo en Isla Lemuy", "Solar eclipse 2027 in Chile: ring of fire over Lemuy Island"),
        T("Descubre el eclipse solar anular del 6 de febrero de 2027 en Isla Lemuy, Chiloé. Consulta horarios, simulador, lugares de observación y cómo llegar.",
          f"Annular solar eclipse of 6 February 2027 on Lemuy Island, Chiloé: ring of fire from {L['c2']} to {L['c3']}. Local times, viewing spots, simulator and how to get there."),
        "", now + warn + what + sim + phases + spots + plan + safe + faq_html + sources, crumbs, ld=[phenomenon, faq_ld], og_image=img, head=head, scripts=SCRIPTS, css=CSS, lang=lang,
        alternates=[("es-CL", ES), ("en", EN), ("x-default", ES)], img_alt=T("Un anillo de fuego sobre la costa de Isla Lemuy. Representación artística", "A ring of fire over the coast of Lemuy Island. Artist's impression")))
