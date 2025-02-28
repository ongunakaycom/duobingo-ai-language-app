const fetch = require('node-fetch');

export default async (req, res) => {
  try {
    // Set CORS headers for all requests
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow all origins (you can restrict to specific domains if needed)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS'); // Allow common HTTP methods
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Requested-With'); // Allow headers typically used in REST APIs
    res.setHeader('Access-Control-Allow-Credentials', 'true'); // Allow cookies to be sent

    // Handle preflight request (OPTIONS)
    if (req.method === 'OPTIONS') {
      return res.status(200).end(); // Respond with 200 OK to the OPTIONS request
    }

    // Forward the request to the actual backend API
    const backendUrl = `https://duolingo-vue-backend.vercel.app${req.url}`;

    // Make the actual request to the backend
    const response = await fetch(backendUrl, {
      method: req.method, // Use the same method (GET, POST, etc.)
      headers: {
        'Content-Type': 'application/json',
        ...req.headers, // Include any headers passed from the frontend
        'Authorization': req.headers['authorization'] || '', // Include the Authorization header if present
      },
      body: req.method === 'POST' || req.method === 'PUT' ? JSON.stringify(req.body) : undefined, // Include body for POST/PUT requests
    });

    // Get the response data from the backend
    const data = await response.json();

    // Send the backend response back to the client
    res.status(response.status).json(data);

  } catch (error) {
    console.error('❌ Proxy Error:', error);
    res.status(500).json({ error: 'Backend API error' });
  }
};
