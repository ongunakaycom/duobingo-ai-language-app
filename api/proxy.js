const fetch = require('node-fetch');

export default async (req, res) => {
  try {
    // Construct the backend API URL
    const backendUrl = `https://duolingo-vue-backend.vercel.app${req.url}`;

    // Handle OPTIONS requests separately
    if (req.method === 'OPTIONS') {
      // Preflight response with CORS headers
      res.setHeader('Access-Control-Allow-Origin', '*'); // Allow all origins (or specify your frontend domain)
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE'); // Allow necessary HTTP methods
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); // Allow necessary headers
      return res.status(200).end(); // Respond with a successful status for OPTIONS request
    }

    // Proxy the request to the backend API
    const response = await fetch(backendUrl, {
      method: req.method,
      headers: {
        'Content-Type': 'application/json',
        ...req.headers, // Include any headers from the incoming request
      },
      body: req.method === 'POST' || req.method === 'PUT' ? JSON.stringify(req.body) : undefined, // Pass body for POST/PUT requests
    });

    const data = await response.json(); // Get the backend response

    // Add CORS headers to the response
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow all origins (adjust as needed)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE'); // Allow methods
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); // Allow headers

    // Forward the backend response to the frontend
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error:', error); // Log the error
    res.status(500).json({ error: 'Backend API error' }); // Send error response
  }
};
