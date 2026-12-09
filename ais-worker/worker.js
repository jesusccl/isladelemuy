/**
 * Cloudflare Worker — Proxy AIS con caché compartida para Isla de Lemuy (Canal de Yal)
 *
 * Soporta 3 proveedores mediante variable de entorno AIS_PROVIDER:
 *   - "vesselfinder" (Recomendado: cobertura comprobada en Canal de Yal)
 *   - "datalastic"   (Alternativa económica por MMSI o radio en millas náuticas)
 *   - "marinesia"    (Alternativa con plan de prueba gratuito)
 *
 * Variables / Secrets en Cloudflare:
 *   AIS_PROVIDER       = "vesselfinder" | "datalastic" | "marinesia"
 *   AIS_API_KEY        = <tu_api_key>  (guardar como Secret: npx wrangler secret put AIS_API_KEY)
 *   FERRY_MMSIS        = "725xxxxxx,725yyyyyy,725zzzzzz"  (los MMSI de 9 dígitos de las barcazas)
 *   CACHE_TTL_SECONDS  = "45"          (1 consulta a la API cada 45 s para TODOS los usuarios)
 */

const CANAL_DE_YAL_BBOX = {
  minLat: -42.670,
  maxLat: -42.615,
  minLon: -73.765,
  maxLon: -73.690,
};

// Solo estos sitios pueden consultar el Worker desde el navegador (evita que otra web gaste tus créditos AIS).
// Se puede cambiar con la variable ALLOWED_ORIGINS (separada por comas).
const DEFAULT_ALLOWED_ORIGINS = "https://isladelemuy.cl,https://www.isladelemuy.cl";

function corsHeaders(request, env) {
  const allowed = (env.ALLOWED_ORIGINS || DEFAULT_ALLOWED_ORIGINS).split(",").map((s) => s.trim()).filter(Boolean);
  const origin = request.headers.get("Origin") || "";
  return {
    "Access-Control-Allow-Origin": allowed.includes(origin) ? origin : allowed[0] || "",
    "Access-Control-Allow-Methods": "GET, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
    Vary: "Origin",
  };
}

function jsonResponse(data, status = 200, maxAge = 30) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": `public, max-age=${maxAge}`,
    },
  });
}

function withCors(response, request, env) {
  const res = new Response(response.body, response);
  for (const [k, v] of Object.entries(corsHeaders(request, env))) res.headers.set(k, v);
  return res;
}

function inCanalDeYal(lat, lon) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lon) &&
    lat >= CANAL_DE_YAL_BBOX.minLat &&
    lat <= CANAL_DE_YAL_BBOX.maxLat &&
    lon >= CANAL_DE_YAL_BBOX.minLon &&
    lon <= CANAL_DE_YAL_BBOX.maxLon
  );
}

function normalizeVessel(raw) {
  const lat = Number(raw.lat);
  const lon = Number(raw.lon);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  const sog = Number(raw.sog ?? 0);
  const cog = Number(raw.cog ?? raw.heading ?? 0);
  const heading = Number.isFinite(Number(raw.heading)) && Number(raw.heading) <= 360
    ? Number(raw.heading)
    : cog;
  return {
    mmsi: String(raw.mmsi || ""),
    name: String(raw.name || "Barcaza Puelche").trim(),
    lat,
    lon,
    sog: Number.isFinite(sog) ? Math.round(sog * 10) / 10 : 0,
    cog: Number.isFinite(cog) ? Math.round(cog) : 0,
    heading: Number.isFinite(heading) ? Math.round(heading) : 0,
    seen: raw.seen || new Date().toISOString(),
  };
}

async function fetchVesselFinder(apiKey, mmsis) {
  if (!mmsis.length) throw new Error("FERRY_MMSIS es obligatorio para provider=vesselfinder");
  const url = `https://api.vesselfinder.com/vessels?userkey=${encodeURIComponent(apiKey)}&mmsi=${encodeURIComponent(mmsis.join(","))}`;
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`VesselFinder HTTP ${res.status}`);
  const rows = await res.json();
  if (!Array.isArray(rows)) throw new Error(rows?.error || "Respuesta inválida de VesselFinder");
  return rows
    .map((item) => {
      const a = item.AIS || item;
      return normalizeVessel({
        mmsi: a.MMSI,
        name: a.NAME,
        lat: a.LATITUDE,
        lon: a.LONGITUDE,
        sog: a.SPEED,
        cog: a.COURSE,
        heading: a.HEADING <= 360 ? a.HEADING : a.COURSE,
        seen: a.TIMESTAMP ? new Date(a.TIMESTAMP.replace(" ", "T") + "Z").toISOString() : new Date().toISOString(),
      });
    })
    .filter(Boolean);
}

async function fetchDatalastic(apiKey, mmsis) {
  let url;
  if (mmsis.length) {
    const qs = mmsis.map((m) => `mmsi=${encodeURIComponent(m)}`).join("&");
    url = `https://api.datalastic.com/api/v0/vessel_bulk?api-key=${encodeURIComponent(apiKey)}&${qs}`;
  } else {
    // Radio de 2.5 millas náuticas alrededor del centro del Canal de Yal
    url = `https://api.datalastic.com/api/v0/vessel_inradius?api-key=${encodeURIComponent(apiKey)}&lat=-42.644&lon=-73.728&radius=2.5`;
  }
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Datalastic HTTP ${res.status}`);
  const payload = await res.json();
  const list = payload?.data?.vessels || payload?.data || [];
  return (Array.isArray(list) ? list : [])
    .map((v) =>
      normalizeVessel({
        mmsi: v.mmsi,
        name: v.name,
        lat: v.lat,
        lon: v.lon,
        sog: v.speed,
        cog: v.course,
        heading: v.heading,
        seen: v.last_position_UTC || (v.last_position_epoch ? new Date(v.last_position_epoch * 1000).toISOString() : null),
      })
    )
    .filter(Boolean);
}

async function fetchMarinesia(apiKey, mmsis) {
  let url;
  if (mmsis.length) {
    url = `https://api.marinesia.com/api/v1/vessel/location/latest?key=${encodeURIComponent(apiKey)}&mmsi=${encodeURIComponent(mmsis.join(","))}`;
  } else {
    const { minLat, maxLat, minLon, maxLon } = CANAL_DE_YAL_BBOX;
    url = `https://api.marinesia.com/api/v1/vessel/nearby?key=${encodeURIComponent(apiKey)}&lat_min=${minLat}&lat_max=${maxLat}&long_min=${minLon}&long_max=${maxLon}`;
  }
  const res = await fetch(url, { headers: { Accept: "application/json" } });
  if (!res.ok) throw new Error(`Marinesia HTTP ${res.status}`);
  const payload = await res.json();
  const list = Array.isArray(payload?.data) ? payload.data : payload?.data ? [payload.data] : [];
  return list
    .map((v) =>
      normalizeVessel({
        mmsi: v.mmsi,
        name: v.name,
        lat: v.lat,
        lon: v.lng ?? v.lon,
        sog: v.sog,
        cog: v.cog,
        heading: v.hdt,
        seen: v.ts,
      })
    )
    .filter(Boolean);
}

export default {
  async fetch(request, env, ctx) {
    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders(request, env) });
    }

    const url = new URL(request.url);
    if (url.pathname === "/health") {
      return withCors(jsonResponse({ ok: true, provider: env.AIS_PROVIDER || "vesselfinder" }, 200, 5), request, env);
    }

    const ttl = Math.max(15, Math.min(300, Number(env.CACHE_TTL_SECONDS || 45)));
    const cache = caches.default;
    const cacheKey = new Request(`https://ais-cache.isladelemuy.cl/ferries`, { method: "GET" });

    // Servir desde caché compartida en el edge (1 consulta AIS cada `ttl` s para todos los usuarios).
    // OJO: la Cache API de Cloudflare no funciona en *.workers.dev; usa un dominio propio
    // (ej. ais.isladelemuy.cl) para que la caché sea efectiva. Ver README.
    const cached = await cache.match(cacheKey);
    if (cached) return withCors(cached, request, env);

    const provider = (env.AIS_PROVIDER || "vesselfinder").toLowerCase();
    const apiKey = env.AIS_API_KEY || "";
    const mmsis = (env.FERRY_MMSIS || "")
      .split(",")
      .map((s) => s.trim())
      .filter((s) => /^\d{9}$/.test(s));

    if (!apiKey) {
      return withCors(jsonResponse(
        {
          live: false,
          provider,
          error: "AIS_API_KEY no configurado. Ejecuta: npx wrangler secret put AIS_API_KEY",
          vessels: [],
        },
        200,
        10
      ), request, env);
    }

    try {
      let vessels = [];
      if (provider === "vesselfinder") vessels = await fetchVesselFinder(apiKey, mmsis);
      else if (provider === "datalastic") vessels = await fetchDatalastic(apiKey, mmsis);
      else if (provider === "marinesia") vessels = await fetchMarinesia(apiKey, mmsis);
      else throw new Error(`Proveedor AIS desconocido: ${provider}`);

      // Filtrar solo naves dentro del Canal de Yal (evita mostrar una barcaza si fue reasignada a otra isla)
      const inCanal = vessels.filter((v) => inCanalDeYal(v.lat, v.lon));

      const response = jsonResponse(
        {
          live: inCanal.length > 0,
          provider,
          updatedAt: new Date().toISOString(),
          ttlSeconds: ttl,
          vessels: inCanal,
        },
        200,
        ttl
      );

      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return withCors(response, request, env);
    } catch (err) {
      // También se guarda el error unos segundos: si la API AIS cae, no se la consulta en cada visita
      const response = jsonResponse(
        {
          live: false,
          provider,
          updatedAt: new Date().toISOString(),
          error: String(err?.message || err),
          vessels: [],
        },
        200,
        30
      );
      ctx.waitUntil(cache.put(cacheKey, response.clone()));
      return withCors(response, request, env);
    }
  },
};
