const fetch = require('node-fetch');

export default async (req, res) => {
  try {
    // Construct the backend API URL from the incoming request's URL
    const backendUrl = `https://duolingo-vue-backend.vercel.app${req.url}`;

    // Handle OPTIONS requests separately (for preflight CORS checks)
    if (req.method === 'OPTIONS') {
      // Respond to preflight CORS request with the necessary headers
      res.setHeader('Access-Control-Allow-Origin', '*'); // Allow requests from all domains (can be restricted to specific domain)
      res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE'); // Allow specific HTTP methods
      res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); // Allow specific headers
      return res.status(200).end(); // Send a successful response for OPTIONS request
    }

    // Forward the request to the backend API
    const response = await fetch(backendUrl, {
      method: req.method, // Use the same HTTP method (GET, POST, PUT, DELETE)
      headers: {
        'Content-Type': 'application/json', // Specify content type as JSON
        ...req.headers, // Include any headers from the incoming request (like Authorization)
      },
      // For POST and PUT requests, send the body data
      body: req.method === 'POST' || req.method === 'PUT' ? JSON.stringify(req.body) : undefined,
    });

    const data = await response.json(); // Parse the response body to JSON

    // Forward the CORS headers and the backend response to the client
    res.setHeader('Access-Control-Allow-Origin', '*'); // Allow all domains (can be restricted)
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE'); // Allow the specified methods
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization'); // Allow the necessary headers

    res.status(response.status).json(data); // Send the backend response to the frontend
  } catch (error) {
    console.error('Error:', error); // Log any errors
    res.status(500).json({ error: 'Backend API error' }); // Send an error response
  }
};
