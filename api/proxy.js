const fetch = require('node-fetch');

export default async (req, res) => {
  try {
    // Backend API URL'niz
    const backendUrl = `https://duolingo-vue-backend.vercel.app${req.url}`;

    // API'ye isteği yönlendirme
    const response = await fetch(backendUrl, {
      method: req.method, // HTTP method (GET, POST, PUT, DELETE)
      headers: {
        'Content-Type': 'application/json',
        ...req.headers, // Frontend'den gelen header'lar
      },
      body: req.method === 'POST' || req.method === 'PUT' ? JSON.stringify(req.body) : undefined, // POST/PUT body gönderimi
    });

    const data = await response.json();

    // CORS başlıkları ekleme
    res.setHeader('Access-Control-Allow-Origin', '*'); // İsteği gönderen tüm originlere izin verir. Bunu sadece frontend domainiyle değiştirebilirsiniz.
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Backend API error' });
  }
};
