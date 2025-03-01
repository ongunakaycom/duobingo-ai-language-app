const fetch = require('node-fetch');

export default async (req, res) => {
  try {
    // Set CORS headers for all requests
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow all origins (consider restricting to specific origins in production)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With');
    res.setHeader('Access-Control-Allow-Credentials', 'true'); // Allow credentials (cookies)

    // Handle preflight request (OPTIONS)
    if (req.method === 'OPTIONS') {
      return res.status(200).end(); // Respond with 200 OK to OPTIONS request
    }

    // Prepare the URL to forward the request to (Updated URL)
    const backendUrl = `https://duobingo-is-a-duolingo-inspired-web-application.vercel.app${req.url.replace('/api/proxy', '')}`;
    console.log('Forwarding request to:', backendUrl);

    // Send the request to the backend API
    const response = await fetch(backendUrl, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...req.headers,
        'Authorization': req.headers['authorization'] || '',
      },
      body: req.method === 'POST' || req.method === 'PUT' ? JSON.stringify(req.body) : undefined,
    });

    // Handle non-JSON responses (e.g., images, plain text, etc.)
    let data = {};
    try {
      data = await response.json(); // Try to parse JSON if available
    } catch (err) {
      data = await response.text(); // If not JSON, return the response as text
    }

    // Return the response from the backend to the client
    res.status(response.status).json(data);
  } catch (error) {
    console.error('❌ Proxy Error:', error);
    res.status(500).json({ error: 'Backend API error' });
  }
};
