const express = require('express');
const cors = require('cors');
const fs = require('fs');

const app = express();
app.use(cors());
app.use(express.json());

const DB_FILE = './keys.json';
if (!fs.existsSync(DB_FILE)) fs.writeFileSync(DB_FILE, JSON.stringify({}));
const getDB = () => JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
const saveDB = (data) => fs.writeFileSync(DB_FILE, JSON.stringify(data));

app.post('/create', (req, res) => {
    const { days } = req.body;
    if (!days) return res.json({ success: false, message: "Thiếu số ngày!" });

    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    const newKey = `THIEN-${random}-VIP`;
    const expireAt = Date.now() + (days * 24 * 60 * 60 * 1000);

    const db = getDB();
    db[newKey] = { expireAt, devices: [], isLocked: false, bannedDevices: [] };
    saveDB(db);

    res.json({ success: true, key: newKey });
});

app.post('/auth', (req, res) => {
    const { key, fingerprint } = req.body;
    const db = getDB();
    const keyData = db[key];

    if (!keyData) return res.json({ success: false, message: "Key không tồn tại!" });
    if (keyData.isLocked) return res.json({ success: false, message: "Key đã bị KHÓA do chia sẻ!" });
    if (keyData.bannedDevices.includes(fingerprint)) {
        return res.json({ success: false, message: "Thiết bị của bạn đã bị cấm 24 giờ!" });
    }
    if (Date.now() > keyData.expireAt) return res.json({ success: false, message: "Key đã hết hạn!" });

    if (keyData.devices.length === 0) {
        keyData.devices.push(fingerprint);
        saveDB(db);
        return res.json({ success: true, message: "Kích hoạt thành công!" });
    } else if (keyData.devices.includes(fingerprint)) {
        return res.json({ success: true, message: "Đăng nhập thành công!" });
    } else {
        keyData.isLocked = true; 
        keyData.bannedDevices.push(fingerprint); 
        saveDB(db);
        return res.json({ success: false, message: "Thiết bị lạ! Key đã bị khóa." });
    }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log('API đang chạy!'));
