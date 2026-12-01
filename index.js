const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// MongoDB Bağlantı Ayarı
const url = process.env.MONGO_URL || 'mongodb://localhost:27017';
const client = new MongoClient(url);
const dbName = 'okulOdevDB';

// Geçici Hafıza (Yerel MongoDB servisi yoksa uygulamanın hatasız çalışması için)
let kayitlar = [
  { _id: '1', ad: 'Ahmet Yılmaz', bolum: 'Bilgisayar Programlama' },
  { _id: '2', ad: 'Ayşe Demir', bolum: 'Web Tasarım' },
];

// MongoDB Koleksiyonunu Getiren Yardımcı Fonksiyon
async function getCollection() {
  await client.connect();
  const db = client.db(dbName);
  return db.collection('ogrenciler');
}

// 1. LİSTELEME (READ) - Ana Sayfa Arayüzü
app.get('/', async (req, res) => {
  try {
    const col = await getCollection();
    kayitlar = await col.find({}).toArray();
  } catch (e) {
    // Bulut/yerel Mongo servisi kapalıysa mevcut liste üzerinden devam eder
  }

  let listeHtml = kayitlar
    .map(
      (k) => `
    <tr>
      <td>${k.ad}</td>
      <td>${k.bolum}</td>
      <td>
        <form action="/guncelle/${k._id}" method="POST" style="display:inline;">
          <input type="text" name="ad" value="${k.ad}" required />
          <input type="text" name="bolum" value="${k.bolum}" required />
          <button type="submit">Güncelle</button>
        </form>
        <form action="/sil/${k._id}" method="POST" style="display:inline;">
          <button type="submit" style="background:#e11d48;color:white;">Sil</button>
        </form>
      </td>
    </tr>
  `
    )
    .join('');

  res.send(`
    <!DOCTYPE html>
    <html lang="tr">
    <head>
      <meta charset="UTF-8">
      <title>Express & MongoDB CRUD Ödevi</title>
      <style>
        body { font-family: Arial, sans-serif; max-width: 800px; margin: 40px auto; padding: 20px; }
        input { padding: 6px; margin: 4px; }
        button { padding: 6px 12px; cursor: pointer; background: #2563eb; color: white; border: none; border-radius: 4px; }
        table { width: 100%; border-collapse: collapse; margin-top: 20px; }
        th, td { border: 1px solid #ddd; padding: 10px; text-align: left; }
        th { background: #f3f4f6; }
      </style>
    </head>
    <body>
      <h2>Öğrenci Kayıt Sistemi (Express + MongoDB CRUD)</h2>
      <form action="/ekle" method="POST">
        <input type="text" name="ad" placeholder="Öğrenci Adı Soyadı" required />
        <input type="text" name="bolum" placeholder="Bölümü" required />
        <button type="submit">Yeni Kayıt Ekle</button>
      </form>
      <table>
        <tr><th>Ad Soyad</th><th>Bölüm</th><th>İşlemler (Güncelle / Sil)</th></tr>
        ${listeHtml}
      </table>
    </body>
    </html>
  `);
});

// 2. EKLEME (CREATE)
app.post('/ekle', async (req, res) => {
  const yeniKayit = { ad: req.body.ad, bolum: req.body.bolum };
  try {
    const col = await getCollection();
    await col.insertOne(yeniKayit);
  } catch (e) {
    kayitlar.push({ _id: Date.now().toString(), ...yeniKayit });
  }
  res.redirect('/');
});

// 3. GÜNCELLEME (UPDATE)
app.post('/guncelle/:id', async (req, res) => {
  const { id } = req.params;
  const guncelVeri = { ad: req.body.ad, bolum: req.body.bolum };
  try {
    const col = await getCollection();
    await col.updateOne({ _id: new ObjectId(id) }, { $set: guncelVeri });
  } catch (e) {
    kayitlar = kayitlar.map((k) =>
      k._id === id ? { ...k, ...guncelVeri } : k
    );
  }
  res.redirect('/');
});

// 4. SİLME (DELETE)
app.post('/sil/:id', async (req, res) => {
  const { id } = req.params;
  try {
    const col = await getCollection();
    await col.deleteOne({ _id: new ObjectId(id) });
  } catch (e) {
    kayitlar = kayitlar.filter((k) => k._id !== id);
  }
  res.redirect('/');
});

app.listen(3000, () => {
  console.log('Sunucu 3000 portunda çalışıyor...');
});
