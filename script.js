const video = document.getElementById('video');
const status = document.getElementById('status');
const loading = document.getElementById('loading');
const scanner = document.getElementById('scanner');
const logList = document.getElementById('log-list');

// GANTI INI DENGAN URL WEB APP GAS KAMU
const URL_GAS = "MASUKKAN_URL_WEB_APP_DI_SINI"; 

// Menggunakan Model AI langsung dari GitHub resmi (biar praktis)
const MODEL_URL = 'https://raw.githubusercontent.com/justadudewhohacks/face-api.js/master/weights/';

let isCooldown = false;

async function setup() {
    try {
        // 1. Muat Model AI
        await faceapi.nets.ssdMobilenetv1.loadFromUri(MODEL_URL);
        await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);
        await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);

        // 2. Nyalakan Kamera
        const stream = await navigator.mediaDevices.getUserMedia({ video: {} });
        video.srcObject = stream;
        
        loading.classList.add('hidden');
        scanner.classList.remove('hidden');
        status.innerText = "Sistem Siap! Silakan Absen.";
    } catch (err) {
        status.innerText = "Error: " + err.message;
    }
}

video.addEventListener('play', () => {
    setInterval(async () => {
        if (isCooldown) return;

        // Deteksi Wajah
        const detections = await faceapi.detectAllFaces(video).withFaceLandmarks().withFaceDescriptors();
        
        if (detections.length > 0) {
            isCooldown = true;
            status.innerText = "Wajah Terdeteksi! Mencatat...";
            
            // Kirim ke Google Sheets
            prosesAbsensi("User Terdeteksi");
        }
    }, 2000); // Cek setiap 2 detik
});

async function prosesAbsensi(nama) {
    try {
        // Kirim ke GAS (no-cors agar tidak error di Vercel)
        await fetch(URL_GAS, {
            method: 'POST',
            mode: 'no-cors',
            body: JSON.stringify({ nama: nama })
        });

        // Update UI
        const time = new Date().toLocaleTimeString();
        const entry = document.createElement('div');
        entry.className = "p-2 bg-emerald-500/10 border border-emerald-500/30 rounded text-emerald-400";
        entry.innerHTML = `<b>${nama}</b> - ${time}`;
        logList.prepend(entry);

        status.innerText = "Berhasil Absen!";
        
        // Cooldown 10 detik agar tidak double input
        setTimeout(() => {
            isCooldown = false;
            status.innerText = "Silakan Absen Kembali.";
        }, 10000);
    } catch (e) {
        console.error(e);
        isCooldown = false;
    }
}

setup();
