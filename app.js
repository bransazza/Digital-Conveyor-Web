import { auth, db } from "./firebase.js";
import { signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-auth.js";
import { ref, onValue, update } from "https://www.gstatic.com/firebasejs/9.23.0/firebase-database.js";

// ======================
// 1. FUNGSI JAM & TANGGAL
// ======================
function updateTime() {
    const timeEl = document.getElementById('current-time');
    const dateEl = document.getElementById('date-now');
    
    if (timeEl || dateEl) {
        const now = new Date();
        if (timeEl) timeEl.innerText = now.toLocaleTimeString('id-ID');
        if (dateEl) dateEl.innerText = now.toLocaleDateString('id-ID', { 
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' 
        });
    }
}
setInterval(updateTime, 1000);
updateTime();

// ======================
// 2. LOGIKA HALAMAN LOGIN
// ======================
const loginBtn = document.getElementById("loginBtn");
if (loginBtn) {
    loginBtn.addEventListener("click", () => {
        const email = document.getElementById("email").value;
        const password = document.getElementById("password").value;
        const errorMsg = document.getElementById("error-msg");
        const btnText = document.getElementById("btnText");
        const loader = document.getElementById("loader");

        errorMsg.innerText = "";
        loginBtn.disabled = true;
        if (btnText) btnText.classList.add("hidden");
        if (loader) loader.classList.remove("hidden");

        signInWithEmailAndPassword(auth, email, password)
            .then(() => {
                window.location.href = "dashboard.html";
            })
            .catch((error) => {
                console.error(error);
                errorMsg.innerText = "Email atau password salah!";
            })
            .finally(() => {
                loginBtn.disabled = false;
                if (btnText) btnText.classList.remove("hidden");
                if (loader) loader.classList.add("hidden");
            });
    });
}

// ======================
// 3. LOGIKA DASHBOARD
// ======================
// Pastikan kode ini hanya jalan di dashboard (cek elemen 'anorganik')
if (document.getElementById("anorganik")) {
    
    // --- ANIMASI ANGKA COUNTER ---
    const animateValue = (el, start, end, duration) => {
        let startTime = null;
        const anim = (time) => {
            if (!startTime) startTime = time;
            const progress = Math.min((time - startTime) / duration, 1);
            el.innerText = Math.floor(progress * (end - start) + start);
            if (progress < 1) requestAnimationFrame(anim);
        };
        requestAnimationFrame(anim);
    };

    const updateProgress = (type, val) => {
        const box = document.getElementById(type).closest('.dash-box');
        if(!box) return; 
        const fill = box.querySelector('.fill');
        // Asumsi max sampah 100, ubah jika perlu
        let percentage = (val / 100) * 100; 
        if(percentage > 100) percentage = 100;
        
        if (fill) fill.style.width = percentage + "%";
    };

    // --- REALTIME DATA SAMPAH ---
    ["anorganik", "organik", "b3"].forEach(type => {
        onValue(ref(db, `waste/${type}`), snap => {
            const val = snap.val() || 0;
            const el = document.getElementById(type);
            if (el) {
                // Ambil nilai lama untuk animasi halus
                const oldVal = parseInt(el.innerText) || 0;
                animateValue(el, oldVal, val, 800);
                updateProgress(type, val);
            }
        });
    });

    // --- CHART SAMPAH ---
    const canvas = document.getElementById("wasteChart");
    let wasteChart; 

    if (canvas) {
        const ctx = canvas.getContext("2d");
        wasteChart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: ["Anorganik", "Organik", "B3"],
                datasets: [{
                    label: "Jumlah Item",
                    data: [0, 0, 0],
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.7)', // Biru
                        'rgba(16, 185, 129, 0.7)', // Hijau
                        'rgba(239, 68, 68, 0.7)'   // Merah
                    ],
                    borderColor: ["#3b82f6", "#10b981", "#ef4444"],
                    borderWidth: 1,
                    borderRadius: 8
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false } },
                scales: {
                    y: { beginAtZero: true, grid: { color: "rgba(255,255,255,0.1)" }, ticks: { color: "#94a3b8" } },
                    x: { grid: { display: false }, ticks: { color: "#94a3b8" } }
                }
            }
        });

        // Update Chart Realtime
        onValue(ref(db, "waste"), snap => {
            const d = snap.val() || {};
            if(wasteChart) {
                wasteChart.data.datasets[0].data = [d.anorganik || 0, d.organik || 0, d.b3 || 0];
                wasteChart.update();
            }
        });
    }

    // ============================================
    // 4. KONTROL HARDWARE (MOTOR & LAMPU & SPEED)
    // ============================================
    const conveyorRef = ref(db, 'conveyor');
    const lampRef = ref(db, 'lamp');

    const conveyorBtn = document.getElementById('conveyorBtn');
    const conveyorStatus = document.getElementById('conveyorStatus');
    
    const lampBtn = document.getElementById('lampBtn');
    const lampStatus = document.getElementById('lampStatus');
    
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');

    // --- LOGIKA CONVEYOR (ON/OFF & SPEED) ---
    onValue(conveyorRef, (snapshot) => {
        const data = snapshot.val() || {};
        
        // 1. Status ON/OFF
        const isOn = (data.status === true);
        if (conveyorBtn && conveyorStatus) {
            if (isOn) {
                conveyorBtn.classList.add('active');
                conveyorStatus.innerText = "ON";
            } else {
                conveyorBtn.classList.remove('active');
                conveyorStatus.innerText = "OFF";
            }
        }

        // 2. Slider Speed
        const speed = data.speed !== undefined ? data.speed : 0;
        if (speedSlider && speedValue) {
            // Cek agar tidak konflik saat user sedang geser slider
            if (document.activeElement !== speedSlider) {
                speedSlider.value = speed;
            }
            speedValue.innerText = speed;
        }
    });

    // Event Klik Tombol Conveyor
    if (conveyorBtn) {
        conveyorBtn.addEventListener('click', () => {
            const isActive = conveyorBtn.classList.contains('active');
            update(conveyorRef, { status: !isActive });
        });
    }

    // Event Geser Slider
    if (speedSlider) {
        // Update angka saat digeser
        speedSlider.addEventListener('input', (e) => {
            if(speedValue) speedValue.innerText = e.target.value;
        });
        // Kirim ke DB saat dilepas (Change)
        speedSlider.addEventListener('change', (e) => {
            update(conveyorRef, { speed: parseInt(e.target.value) });
        });
    }

    // --- LOGIKA LAMPU (ON/OFF) ---
    onValue(lampRef, (snapshot) => {
        const data = snapshot.val() || {};
        const isLampOn = (data.status === true);

        if (lampBtn && lampStatus) {
            if (isLampOn) {
                lampBtn.classList.add('active');
                lampStatus.innerText = "ON";
            } else {
                lampBtn.classList.remove('active');
                lampStatus.innerText = "OFF";
            }
        }
    });

    if (lampBtn) {
        lampBtn.addEventListener('click', () => {
            const isActive = lampBtn.classList.contains('active');
            update(lampRef, { status: !isActive });
        });
    }
}