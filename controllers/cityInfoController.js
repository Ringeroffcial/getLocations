import fetch from 'node-fetch';

const contactEmail = process.env.CONTACT_EMAIL || 'ringerofficial370@gmail.com';

function sanitizeInput(input) {
  if (typeof input !== 'string') return null;
  return input.trim().replace(/[^a-zA-Z\s,'-]/g, '');
}

async function getStateFromCity(city, country) {
  const url = `https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&format=json&addressdetails=1&limit=1`;

  const response = await fetch(url, {
    headers: { 'User-Agent': `guardian-sos-api/1.0 (${contactEmail})` }
  });

  if (!response.ok) return null;

  const data = await response.json();
  if (!data.length || !data[0].address) return null;

  const addr = data[0].address;
  return addr.state || addr.region || addr.state_district || null;
}

async function getCityBoundary(city, country) {
  const url = `https://nominatim.openstreetmap.org/search?city=${encodeURIComponent(city)}&country=${encodeURIComponent(country)}&format=json&polygon_geojson=1&limit=1`;

  const response = await fetch(url, {
    headers: { 'User-Agent': `guardian-sos-api/1.0 (${contactEmail})` }
  });

  if (!response.ok) throw new Error(`Nominatim API error: ${response.statusText}`);

  const data = await response.json();
  if (!data.length || !data[0].geojson) return null;

  const geojson = data[0].geojson;

  if (geojson.type === "Point") {
    const [lon, lat] = geojson.coordinates;
    const delta = 0.01;
    return {
      type: "Polygon",
      coordinates: [[
        [lon - delta, lat - delta],
        [lon + delta, lat - delta],
        [lon + delta, lat + delta],
        [lon - delta, lat + delta],
        [lon - delta, lat - delta]
      ]]
    };
  }

  return geojson;
}

function extractPolygonCoordinates(geojson) {
  if (geojson.type === "Polygon") {
    return [geojson.coordinates[0]];
  } else if (geojson.type === "MultiPolygon") {
    return geojson.coordinates.map(polygon => polygon[0]);
  }
  throw new Error(`Unsupported GeoJSON type: ${geojson.type}`);
}

async function getStreetsFromPolygon(geojson) {
  if (!geojson || !geojson.coordinates) return [];

  let coordsArray;
  try {
    coordsArray = extractPolygonCoordinates(geojson);
  } catch {
    return [];
  }

  const polyCoords = coordsArray
    .map(ring => ring.map(coord => `${coord[1]} ${coord[0]}`).join(' '))
    .join(' ');

  const query = `
[out:json][timeout:25];
(
  way["highway"](poly:"${polyCoords}");
);
out tags;
`;

  const response = await fetch('https://overpass-api.de/api/interpreter', {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain',
      'User-Agent': `guardian-sos-api/1.0 (${contactEmail})`
    },
    body: query
  });

  if (!response.ok) return [];

  const data = await response.json();
  const streetsSet = new Set();

  (data.elements || []).forEach(el => {
    if (el.tags && el.tags.name) streetsSet.add(el.tags.name);
  });

  return Array.from(streetsSet).slice(0, 200);
}

export const getCityInfo = async (req, res) => {
  let { country, city } = req.query;
  country = sanitizeInput(country);
  city = sanitizeInput(city);

  if (!country || !city) {
    return res.status(400).json({ error: 'Please provide valid country and city query parameters.' });
  }

  console.log(`Received request for: ${city}, ${country}`);

  try {
    const state = await getStateFromCity(city, country);
    const geojson = await getCityBoundary(city, country);

    let streets = [];
    if (geojson) {
      streets = await getStreetsFromPolygon(geojson);
    }

    if (!state && (!streets || !streets.length)) {
      return res.status(404).json({ error: `No data found for ${city}, ${country}` });
    }

    res.json({
      country,
      city,
      state: state || 'Unknown',
      streets: streets.length ? streets : []
    });
  } catch (err) {
    console.error('Error in /cityinfo:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
