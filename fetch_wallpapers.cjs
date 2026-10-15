const https = require('https');
const fs = require('fs');
const path = require('path');

function fetchHtml(url) {
  return new Promise((resolve, reject) => {
    https.get(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function downloadImage(url, destPath) {
  return new Promise((resolve, reject) => {
    const file = fs.createWriteStream(destPath);
    https.get(url, (res) => {
      if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location) {
        return downloadImage(res.headers.location, destPath).then(resolve).catch(reject);
      }
      res.pipe(file);
      file.on('finish', () => {
        file.close(() => resolve(destPath));
      });
    }).on('error', (err) => {
      fs.unlink(destPath, () => {});
      reject(err);
    });
  });
}

async function run() {
  const queries = ['crystal-cave', 'neon-crystals', 'cyberpunk-neon', 'neural-network'];
  const found = [];
  for (const q of queries) {
    try {
      const html = await fetchHtml(`https://unsplash.com/s/photos/${q}?orientation=portrait`);
      const regex = /https:\/\/images\.unsplash\.com\/photo-([0-9a-zA-Z_-]+)\?auto=format&amp;fit=crop&amp;w=800/g;
      let m;
      while ((m = regex.exec(html)) !== null) {
        const fullUrl = `https://images.unsplash.com/photo-${m[1]}?auto=format&fit=crop&w=1080&q=85`;
        if (!found.includes(fullUrl)) {
          found.push(fullUrl);
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  console.log(`Found ${found.length} candidate URLs`);
  for (let i = 0; i < Math.min(found.length, 6); i++) {
    const target = path.join(__dirname, `public/bg_candidate_${i+1}.jpg`);
    await downloadImage(found[i], target);
    console.log(`Downloaded bg_candidate_${i+1}.jpg from ${found[i]}`);
  }
}

run();
