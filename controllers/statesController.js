// statesController.js
import fetch from 'node-fetch';

const contactEmail = process.env.CONTACT_EMAIL || 'ringerofficial370@gmail.com';

function sanitizeInput(input) {
  if (typeof input !== 'string') return null;
  return input.trim().replace(/[^a-zA-Z\s,'-]/g, '');
}

export const getStates = async (req, res) => {
  const { country } = req.query;
  const cleanCountry = sanitizeInput(country);

  if (!cleanCountry) {
    return res.status(400).json({ error: 'Please provide a valid country' });
  }

  try {
    const query = `
[out:json][timeout:25];
area["name"="${cleanCountry}"][admin_level=2];
(
  relation["admin_level"="4"](area);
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

    if (!response.ok) {
      throw new Error(`Failed to fetch states: ${response.statusText}`);
    }

    const data = await response.json();
    const states = new Set();

    (data.elements || []).forEach(el => {
      if (el.tags && el.tags.name) {
        states.add(el.tags.name);
      }
    });

    res.json(Array.from(states).sort());
  } catch (err) {
    console.error('Error in /states:', err);
    res.status(500).json({ error: 'Internal server error' });
  }
};
