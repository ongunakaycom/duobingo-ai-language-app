// api/proxy.js
const fetch = require('node-fetch');

export default async (req, res) => {
  try {
    // Proxy sunucusunun üzerinden backend API'ye yönlendirilmesi gereken URL
    const backendUrl = `https://duolingo-vue-backend.vercel.app${req.url}`;

    // API'ye yönlendirme işlemi
    const response = await fetch(backendUrl, {
      method: req.method, // HTTP metodu (GET, POST, PUT, DELETE)
      headers: {
        'Content-Type': 'application/json',
        ...req.headers, // Frontend'den gelen header'lar
      },
      body: req.method === 'POST' || req.method === 'PUT' ? JSON.stringify(req.body) : undefined, // POST/PUT için body gönderimi
    });

    const data = await response.json();

    // CORS başlıkları ekleme (örneğin, tüm domainlere izin veriyoruz, sadece frontend domainiyle değiştirebilirsiniz)
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    // Backend API'den gelen yanıtı frontend'e iletme
    res.status(response.status).json(data);
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: 'Backend API error' });
  }
};
