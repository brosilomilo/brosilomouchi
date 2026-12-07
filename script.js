///Navbar aktif dan Scrool Bar

let menuIcon = document.querySelector('#menu-icon');
let navbar = document.querySelector('.navbar');

let sections = document.querySelectorAll('section');
let navLinks = document.querySelectorAll('header nav a');

window.onscroll = () =>
    sections.forEach(sec => {
        let top = window.scrollY;
        let offset = sec.offsetTop - 150;
        let height = sec.offsetHeight;
        let id = sec.getAttribute('id');

        if(top >= offset && top < offset + height){
            navLinks.forEach(links => {
                links.classList.remove('active');
                document.querySelector('header nav a[href*=' + id + ']').classList.add('active');
            })
        }
    })

menuIcon.onclick = () => {
    menuIcon.classList.toggle('bx-x');
    navbar.classList.toggle('active');
}

///Status Toko Update OPEN or CLOSE
///Status Toko & Deskripsi Update Realtime dari Firebase
///admin
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getDatabase, ref, onValue, get, set, update, push, query, orderByChild, equalTo } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-database.js";
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut, onAuthStateChanged, signInAnonymously, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";

// Konfigurasi Firebase
const firebaseConfig = {
    apiKey: "AIzaSyDTf3da_pvH0cWCcp3LZlAKo8Byj60BzNU",
    authDomain: "brosilomouchi.firebaseapp.com",
    databaseURL: "https://brosilomouchi-default-rtdb.asia-southeast1.firebasedatabase.app",
    projectId: "brosilomouchi",
    storageBucket: "brosilomouchi.firebasestorage.app",
    messagingSenderId: "553620321746",
    appId: "1:553620321746:web:aec6a279a7e6b2b6f7840b",
    measurementId: "G-FQ6MFKF6BT"
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);
const auth = getAuth(app);

// Variabel global status toko
let isStoreOpen = true;

// Ambil referensi ke path 'storeStatus/isOpen'
const statusRef = ref(db, 'storeStatus/isOpen');

// Pantau perubahan secara real-time dari Firebase
onValue(statusRef, (snapshot) => {
    const data = snapshot.val();
    
    // Konversi nilai ke boolean
    const isOpen = (data === true || data === "true");
    
    const statusElement = document.getElementById('status-toko');
    const deskripsiElement = document.getElementById('deskripsi-status');
    
    isStoreOpen = isOpen; // Update status global

    if (isOpen) {
        // Tampilan Saat TOKO BUKA
        if (statusElement) {
            statusElement.innerText = "Now Open!!!";
            statusElement.style.color = ""; // Mengikuti warna default CSS
        }
        if (deskripsiElement) {
            deskripsiElement.innerText = "Kuy Pesan Mochinya";
        }
    } else {
        // Tampilan Saat TOKO TUTUP
        if (statusElement) {
            statusElement.innerText = "Now Close!";
            statusElement.style.color = "red";
        }
        if (deskripsiElement) {
            deskripsiElement.innerText = "Lagi masak mochi!!"; // Atau ubah ke teks tutup sesuai keinginanmu
        }
    }
}, (error) => {
    console.error("Gagal mengambil data dari Firebase:", error);
});
///admnend

/// SISTEM KERANJANG BELANJA & PILIHAN PAKET

let cart = JSON.parse(localStorage.getItem('brosilo_cart_v3')) || [];
let selectedBaseProduct = null;

// ONGKIR: biaya antar (ubah angkanya di sini)
const SHIPPING_FEE = 3000;
const getMethod = () => { const r = document.querySelector('input[name="delivery-method"]:checked'); return r ? r.value : 'Diantar'; };
const getShipping = () => (getMethod() === 'Diantar' ? SHIPPING_FEE : 0);

// TITIK JEMPUT (3 opsi) - GANTI nama lokasinya sesuai keinginan
const PICKUP_POINTS = ['Barak | Samping Kolam', 'Ruang Dosen | Gedung-E Lantai 2', 'Kelas | Khusus Mi 1A'];
(function renderPickupOptions() {
    const box = document.getElementById('pickup-options');
    if (!box) return;
    box.innerHTML = PICKUP_POINTS.map((p, i) => `
        <label style="font-size: 1.4rem; display: flex; align-items: center; gap: 0.8rem; cursor: pointer; padding: 0.8rem 1rem; border: 2px solid #ddd; border-radius: 0.8rem;">
            <input type="radio" name="pickup-point" value="${p.replace(/"/g, '&quot;')}" ${i === 0 ? 'checked' : ''} style="transform: scale(1.2);"> ${p.replace(/</g, '&lt;')}
        </label>`).join('');
})();

// Diantar -> tampilkan form WhatsApp | Dijemput -> tampilkan pilihan titik jemput
function updateDeliveryUI() {
    const diantar = getMethod() === 'Diantar';
    const wa = document.getElementById('delivery-wa-box'), pk = document.getElementById('delivery-pickup-box');
    if (wa) wa.style.display = diantar ? 'block' : 'none';
    if (pk) pk.style.display = diantar ? 'none' : 'block';
}
updateDeliveryUI();

// Elemen Modal Paket & Keranjang
const packageModal = document.getElementById('package-modal');
const cartModal = document.getElementById('cart-modal');
const selectedProductTitle = document.getElementById('selected-product-title');

// Data dasar produk rasa mochi (Tombol urutan: Coklat, Strawberry, Matcha)
const products = [
    { name: 'Mochi Coklat' },
    { name: 'Mochi Strawberry' },
    { name: 'Mochi Matcha' },
    { name: 'Mochi Mix | Campur' } // <-- Tambahan menu baru
];

// ===== BAR CHECKOUT DI BAWAH (muncul setelah ada item di keranjang) =====
// Hanya tombol Checkout -> buka "Keranjang Mochi Lu". Warna: background kuning (#ffb300), tulisan merah (#d70032)
const cartBarStyle = document.createElement('style');
cartBarStyle.textContent = `
#cart-bar { position: fixed; left: 0; right: 0; bottom: 0; z-index: 900; display: flex; align-items: center; gap: 1rem;
    padding: 1rem 1.2rem calc(1rem + env(safe-area-inset-bottom, 0px)); background: #fff; box-shadow: 0 -4px 16px rgba(0,0,0,0.15);
    transform: translateY(110%); transition: transform 0.3s ease; }
#cart-bar.show { transform: translateY(0); }
#cart-bar button { border: none; cursor: pointer; font-family: inherit; }
#cart-bar-checkout { flex: 1; height: 5.4rem; border-radius: 3rem; background: #ffb300; color: #d70032; display: flex; flex-direction: column; align-items: center; justify-content: center; line-height: 1.25; }
#cart-bar-checkout strong { font-size: 1.8rem; }
#cart-bar-checkout small { font-size: 1.2rem; font-weight: bold; }
#cart-bar button:active { transform: scale(0.98); }
body.has-cart-bar { padding-bottom: 8.5rem; }
@media (min-width: 700px) {
    #cart-bar { left: 50%; right: auto; width: 560px; border-radius: 2rem 2rem 0 0; transform: translate(-50%, 110%); }
    #cart-bar.show { transform: translate(-50%, 0); }
}`;
document.head.appendChild(cartBarStyle);

const cartBar = document.createElement('div');
cartBar.id = 'cart-bar';
cartBar.innerHTML = `
    <button type="button" id="cart-bar-checkout"><strong>Checkout</strong><small id="cart-bar-info"></small></button>`;
document.body.appendChild(cartBar);

document.getElementById('cart-bar-checkout').addEventListener('click', () => {
    cartModal.classList.add('active');
    renderCartItems();
});

function updateCartBar() {
    const items = cart.reduce((sum, i) => sum + i.qty, 0);
    const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
    document.getElementById('cart-bar-info').innerText = items + ' item \u00B7 Rp ' + subtotal.toLocaleString('id-ID');
    cartBar.classList.toggle('show', items > 0);
    document.body.classList.toggle('has-cart-bar', items > 0);
}

// Update badge angka di ikon keranjang navbar
function updateCartCount() {
    const cartCount = document.getElementById('cart-count');
    if (cartCount) {
        const totalItems = cart.reduce((sum, item) => sum + item.qty, 0);
        cartCount.innerText = totalItems;
    }
    updateCartBar();
}

// Simpan data keranjang ke localStorage
function saveCart() {
    localStorage.setItem('brosilo_cart_v3', JSON.stringify(cart));
    updateCartCount();
    renderCartItems();
}

// 1. Saat tombol "+Keranjang" diklik -> Munculkan modal pilihan paket
document.querySelectorAll('.services .btn').forEach((btn, index) => {
    btn.addEventListener('click', (e) => {
        e.preventDefault();
        
        // Cek apakah toko sedang tutup
        if (!isStoreOpen) {
            alert("Yah maaf nih lagi tutup, P.O buka sampai jam 20:00 yaa!");
            return;
        }

        if (products[index]) {
            selectedBaseProduct = products[index];
            if (selectedProductTitle) {
                selectedProductTitle.innerText = `Pilih Paket - ${selectedBaseProduct.name}`;
            }
            if (packageModal) {
                packageModal.classList.add('active');
            }
        }
    });
});

// Tombol Batal di modal paket
const closePackageBtn = document.getElementById('close-package-btn');
if (closePackageBtn) {
    closePackageBtn.addEventListener('click', () => {
        packageModal.classList.remove('active');
    });
}

// 2. ALUR PILIH: Paket -> langsung masuk keranjang (tanpa cocolan & topping)
// HARGA PAKET diatur di index.html (atribut data-price pada tiap pilihan paket)
const checkedValue = (name) => { const r = document.querySelector(`input[name="${name}"]:checked`); return r ? r.value : null; };

const confirmAddBtn = document.getElementById('confirm-add-btn');
if (confirmAddBtn) {
    confirmAddBtn.addEventListener('click', () => {
        const selectedRadio = document.querySelector('input[name="package-option"]:checked');
        if (!selectedRadio || !selectedBaseProduct) return;
        const label = selectedRadio.getAttribute('data-label');
        const isi = selectedRadio.getAttribute('data-isi');
        const unitPrice = parseInt(selectedRadio.getAttribute('data-price')) || 0;
        // Contoh nama: "Mochi Coklat (Paket Basic - 3 Mochi)"
        const fullItemName = `${selectedBaseProduct.name} (${label} - ${isi} Mochi)`;

        const existingItem = cart.find(item => item.name === fullItemName);
        if (existingItem) {
            existingItem.qty += 1;
        } else {
            cart.push({ name: fullItemName, price: unitPrice, qty: 1 });
        }

        saveCart();
        packageModal.classList.remove('active');
        alert(`${fullItemName} berhasil ditambahkan ke keranjang!`);
    });
}

// 3. Render isi keranjang ke dalam modal utama
// Tombol - dan + dibuat persegi, ukurannya sama (kiri = kurang, kanan = tambah)
const QTY_BTN = 'width: 3.2rem; min-width: 3.2rem; height: 3.2rem; margin: 0; padding: 0; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; line-height: 1; font-weight: bold; color: #333; background: #fff; border: 1px solid #ccc; border-radius: 0.6rem; cursor: pointer;';
function renderCartItems() {
    const container = document.getElementById('cart-items-container');
    const totalPriceElement = document.getElementById('cart-total-price');
    
    if (!container || !totalPriceElement) return;

    if (cart.length === 0) {
        container.innerHTML = '<p style="text-align: center; font-size: 1.6rem;">Keranjang masih kosong nih.</p>';
        totalPriceElement.innerText = 'Rp 0';
        const s0 = document.getElementById('cart-subtotal'), g0 = document.getElementById('cart-shipping');
        if (s0) s0.innerText = 'Rp 0';
        if (g0) g0.innerText = 'Rp 0';
        return;
    }

    let html = '';
    let totalHarga = 0;

    cart.forEach((item, index) => {
        let subtotal = item.price * item.qty;
        totalHarga += subtotal;
        html += `
            <div class="cart-item-row" style="gap: 1rem;">
                <div style="flex: 1; min-width: 0; text-align: left; word-break: break-word;">
                    <strong>${item.name}</strong><br>
                    <small>Rp ${item.price.toLocaleString('id-ID')} x ${item.qty}</small>
                </div>
                <div style="display: flex; align-items: center; justify-content: center; gap: 0.8rem; flex-shrink: 0;">
                    <button onclick="changeQty(${index}, -1)" style="${QTY_BTN}">&minus;</button>
                    <span style="min-width: 2.4rem; text-align: center; font-weight: bold;">${item.qty}</span>
                    <button onclick="changeQty(${index}, 1)" style="${QTY_BTN}">+</button>
                </div>
            </div>
        `;
    });

    container.innerHTML = html;
    const ongkir = getShipping();
    const subEl = document.getElementById('cart-subtotal'), shipEl = document.getElementById('cart-shipping');
    if (subEl) subEl.innerText = 'Rp ' + totalHarga.toLocaleString('id-ID');
    if (shipEl) shipEl.innerText = ongkir ? 'Rp ' + ongkir.toLocaleString('id-ID') : 'Gratis';
    totalPriceElement.innerText = 'Rp ' + (totalHarga + ongkir).toLocaleString('id-ID');
}

// Ganti metode Diantar / Dijemput -> total ikut berubah
document.querySelectorAll('input[name="delivery-method"]').forEach(r => r.addEventListener('change', () => { updateDeliveryUI(); renderCartItems(); }));

// Fungsi ubah jumlah item (+ / -) di modal keranjang
window.changeQty = function(index, amount) {
    cart[index].qty += amount;
    if (cart[index].qty <= 0) {
        cart.splice(index, 1);
    }
    saveCart();
};

// Buka/Tutup Modal Keranjang Utama lewat ikon navbar
const cartIcon = document.getElementById('cart-icon');
if (cartIcon) {
    cartIcon.addEventListener('click', (e) => {
        e.preventDefault();
        cartModal.classList.add('active');
        renderCartItems();
    });
}

const closeCartBtn = document.getElementById('close-cart-btn');
if (closeCartBtn) {
    closeCartBtn.addEventListener('click', () => {
        cartModal.classList.remove('active');
    });
}

/// ===== LOGIN GOOGLE + CHECKOUT + PEMBAYARAN + PESANAN SAYA =====

// ISI DATA PEMBAYARAN KAMU DI SINI
const PAYMENT = {
    qris:  { label: 'QRIS', image: 'assets/pict/QR.jpeg' },
    dana:  { label: 'DANA', number: '083193887278', holder: 'Phanji Arya Baskhara' },
    gopay: { label: 'GoPay', number: '083193887278', holder: 'Phanji Arya Baskhara' },
    bri:   { label: 'BRI', number: '742201026876537', holder: 'Phanji Arya Baskhara' }
};

const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const rp = n => 'Rp ' + Number(n).toLocaleString('id-ID');
const CANCELABLE = ['Menunggu Pembayaran', 'Verifikasi Pembayaran', 'Menunggu'];

function getSteps(method) {
    const s = ['Menunggu Pembayaran', 'Verifikasi Pembayaran', 'Menunggu', 'Diproses', 'Menunggu Kirim'];
    return method === 'Dijemput' ? [...s, 'Selesai'] : [...s, 'Sedang Dikirim', 'Selesai'];
}
function statusText(status, method) {
    const pickup = method === 'Dijemput';
    return ({
        'Menunggu Pembayaran': 'Menunggu pembayaran',
        'Verifikasi Pembayaran': 'Pembayaran sedang diverifikasi admin',
        'Menunggu': 'Pembayaran valid, menunggu diproses',
        'Diproses': 'Pesanan sedang diproses',
        'Menunggu Kirim': pickup ? 'Pesanan siap, silakan diambil' : 'Pesanan siap, menunggu dikirim',
        'Sedang Dikirim': 'Pesanan sedang dikirim',
        'Selesai': 'Pesanan Selesai',
        'Dibatalkan': 'Pesanan dibatalkan',
        'Ditolak': 'Pesanan ditolak'
    })[status] || status;
}

// ---------- LOGIN GOOGLE ----------
const provider = new GoogleAuthProvider();
let user = null;

// ---------- MODAL LOGIN / DAFTAR ----------
const authModal = document.createElement('div');
authModal.className = 'cart-modal';
authModal.id = 'auth-modal';
const inp = 'width:100%; padding:1rem; font-size:1.4rem; border:2px solid #ddd; border-radius:0.8rem; margin-bottom:1rem; outline:none;';
authModal.innerHTML = `
    <div class="cart-content">
        <h2 id="auth-title">Masuk</h2>
        <button class="btn" id="google-btn" style="width:100%; background:#fff; color:#333; border:2px solid #ddd;">Lanjutkan dengan Google</button>
        <p style="font-size:1.3rem; color:#888; margin:1.2rem 0;">atau pakai email</p>
        <div style="text-align:left;">
            <input type="text" id="auth-name" placeholder="Nama kamu" autocomplete="name" style="${inp} display:none;">
            <input type="email" id="auth-email" placeholder="Email" autocomplete="email" style="${inp}">
            <input type="password" id="auth-pass" placeholder="Password (min. 6 karakter)" autocomplete="current-password" style="${inp}">
        </div>
        <p id="auth-msg" style="font-size:1.3rem; color:#d70032; min-height:1.6rem; margin-bottom:1rem;"></p>
        <button class="btn" id="auth-submit" style="width:100%;">Masuk</button>
        <p style="font-size:1.3rem; margin:1rem 0;">
            <a href="#" id="auth-switch">Belum punya akun? Daftar</a> | <a href="#" id="auth-reset">Lupa password?</a>
        </p>
        <button class="btn" id="close-auth-btn" style="background:#555; width:100%;">Tutup</button>
    </div>`;
document.body.appendChild(authModal);

let authMode = 'login';
const setAuthMode = (m) => {
    authMode = m;
    $('auth-title').innerText = m === 'login' ? 'Masuk' : 'Daftar Akun';
    $('auth-submit').innerText = m === 'login' ? 'Masuk' : 'Daftar';
    $('auth-name').style.display = m === 'login' ? 'none' : 'block';
    $('auth-pass').autocomplete = m === 'login' ? 'current-password' : 'new-password';
    $('auth-switch').innerText = m === 'login' ? 'Belum punya akun? Daftar' : 'Sudah punya akun? Masuk';
    $('auth-msg').innerText = '';
};
const openAuthModal = (m = 'login') => { setAuthMode(m); authModal.classList.add('active'); };
const closeAuthModal = () => authModal.classList.remove('active');
let returnToOrders = false;   // true kalau login dipencet dari window "Pesanan Saya"
const login = (fromOrders = false) => {
    returnToOrders = fromOrders === true;
    // tutup window "Pesanan Saya" biar window Masuk/Daftar tidak ketimpa di belakangnya
    orderModal.classList.remove('active');
    openAuthModal();
};

const authError = (e) => ({
    'auth/email-already-in-use': 'Email ini sudah terdaftar. Coba Masuk.',
    'auth/invalid-email': 'Format email salah.',
    'auth/weak-password': 'Password minimal 6 karakter.',
    'auth/invalid-credential': 'Email atau password salah.',
    'auth/wrong-password': 'Email atau password salah.',
    'auth/user-not-found': 'Email atau password salah.',
    'auth/too-many-requests': 'Terlalu banyak percobaan. Coba lagi nanti.',
    'auth/network-request-failed': 'Koneksi bermasalah, coba lagi.',
    'auth/operation-not-allowed': 'Login dengan email belum diaktifkan.'
})[e.code] || ('Gagal: ' + e.message);

$('google-btn').onclick = () => signInWithPopup(auth, provider).catch(e => {
    if (e.code !== 'auth/popup-closed-by-user' && e.code !== 'auth/cancelled-popup-request') $('auth-msg').innerText = authError(e);
});

$('auth-submit').onclick = async () => {
    const email = $('auth-email').value.trim(), pass = $('auth-pass').value, name = $('auth-name').value.trim();
    const msg = $('auth-msg'), btn = $('auth-submit');
    msg.style.color = '#d70032'; msg.innerText = '';
    if (!email || !pass) { msg.innerText = 'Email dan password wajib diisi.'; return; }
    if (authMode === 'register' && !name) { msg.innerText = 'Nama wajib diisi.'; return; }
    btn.disabled = true;
    try {
        if (authMode === 'login') {
            await signInWithEmailAndPassword(auth, email, pass);
        } else {
            const c = await createUserWithEmailAndPassword(auth, email, pass);
            await updateProfile(c.user, { displayName: name.slice(0, 60) });
            const n = $('buyer-name');
            if (n && !n.value) n.value = name;
        }
    } catch (e) { msg.innerText = authError(e); }
    finally { btn.disabled = false; }
};
['auth-email', 'auth-pass', 'auth-name'].forEach(id => $(id).addEventListener('keypress', (e) => { if (e.key === 'Enter') $('auth-submit').click(); }));

$('auth-switch').onclick = (e) => { e.preventDefault(); setAuthMode(authMode === 'login' ? 'register' : 'login'); };
$('auth-reset').onclick = async (e) => {
    e.preventDefault();
    const email = $('auth-email').value.trim(), msg = $('auth-msg');
    msg.style.color = '#d70032';
    if (!email) { msg.innerText = 'Isi email dulu di atas, lalu klik Lupa password.'; return; }
    try {
        await sendPasswordResetEmail(auth, email);
        msg.style.color = '#26971b';
        msg.innerText = 'Link reset password dikirim ke emailmu (cek juga folder spam).';
    } catch (err) { msg.innerText = authError(err); }
};
$('close-auth-btn').onclick = () => { returnToOrders = false; closeAuthModal(); };

// ---------- MODAL "CEK PESANAN" (pakai ID pesanan, tanpa login) ----------
const orderModal = document.createElement('div');
orderModal.className = 'cart-modal';
orderModal.id = 'order-modal';
orderModal.innerHTML = `
    <div class="cart-content">
        <h2>Cek Pesanan</h2>
        <form id="track-form" style="display:flex; gap:0.8rem; margin-bottom:0.8rem;">
            <input type="text" id="track-input" placeholder="Masukkan ID Pesanan (BM-XXXXXX)" autocomplete="off" autocapitalize="characters" maxlength="20"
                style="flex:1; min-width:0; padding:1rem; font-size:1.4rem; border:2px solid #ddd; border-radius:0.8rem; outline:none; text-transform:uppercase;">
            <button type="submit" class="btn" style="margin:0; padding:0 1.6rem;">Cari</button>
        </form>
        <p id="track-msg" style="font-size:1.3rem; min-height:1.6rem; text-align:left; color:#d70032;"></p>
        <div id="track-history" style="text-align:left; font-size:1.3rem;"></div>
        <div id="track-result" style="text-align:left; font-size:1.4rem; margin-top:1.5rem;"></div>
        <button class="btn" id="close-order-btn" style="background:#555; width:100%; margin-top:1.5rem;">Tutup</button>
    </div>`;
document.body.appendChild(orderModal);

// Ikon struk di deretan social icons (samping keranjang) + link "Cek Pesanan" di navbar (ada di index.html)
const orderLink = document.createElement('a');
orderLink.href = '#'; orderLink.id = 'order-link'; orderLink.title = 'Cek Pesanan';
orderLink.innerHTML = "<i class='bx bx-receipt'></i>";
// "Login" (opsional) tetap di navbar
const authLink = document.createElement('a');
authLink.href = '#'; authLink.id = 'auth-link'; authLink.innerText = 'Login';
const socialEl = document.querySelector('.home .social-icons');
const navEl = document.querySelector('header nav');
if (socialEl) {
    if (cartIcon && cartIcon.parentNode === socialEl) cartIcon.after(orderLink);
    else socialEl.appendChild(orderLink);
}
if (navEl) navEl.appendChild(authLink);

// Login hanya dianggap login kalau bukan akun tamu (anonim)
const isRealUser = () => !!user && !user.isAnonymous;
authLink.addEventListener('click', (e) => {
    e.preventDefault();
    if (!isRealUser()) login();
    else if (confirm('Log Out dari ' + (user.email || 'akun ini') + '?')) signOut(auth);
});

// ---------- DATA PESANAN ----------
// myOrders  = pesanan milik perangkat/akun ini (dicocokkan lewat uid, termasuk akun tamu)
// searched  = pesanan hasil pencarian ID (siapa pun yang punya ID bisa melihat statusnya)
let myOrders = {}, searched = null, selected = null, unsubOrders = null, unsubSearch = null;

onAuthStateChanged(auth, (u) => {
    user = u;
    if (u && !u.isAnonymous) {
        closeAuthModal();
        if (returnToOrders) { returnToOrders = false; openOrderModal(); }
    }
    authLink.innerText = isRealUser() ? 'Keluar' : 'Login';
    const nameInput = $('buyer-name');
    if (u && u.displayName && nameInput && !nameInput.value) nameInput.value = u.displayName;
    if (unsubOrders) { unsubOrders(); unsubOrders = null; }
    myOrders = {};
    if (u) {
        unsubOrders = onValue(query(ref(db, 'orders'), orderByChild('uid'), equalTo(u.uid)), (snap) => {
            myOrders = snap.val() || {};
            render();
        }, (err) => { console.error(err); });
    }
    render();
});

const act = (no, data) => update(ref(db, 'orders/' + no), { ...data, updatedAt: Date.now() })
    .catch(e => alert('Gagal: ' + e.message));

const currentOrder = () => myOrders[selected] || (searched && searched.orderNo === selected ? searched : null);

function render() {
    const box = $('track-history'), res = $('track-result');
    const list = Object.values(myOrders).sort((a, b) => b.createdAt - a.createdAt);
    if (!currentOrder()) selected = searched ? searched.orderNo : (list.length ? list[0].orderNo : null);

    box.innerHTML = list.length ? '<strong>Pesanan di perangkat ini:</strong>' + list.map(o => `
        <div class="hist-row" data-no="${esc(o.orderNo)}" style="display:flex; justify-content:space-between; gap:1rem; padding:0.9rem 1.1rem; margin-top:0.7rem; border:2px solid ${o.orderNo === selected ? '#d70032' : '#ddd'}; border-radius:0.8rem; cursor:pointer;">
            <strong>${esc(o.orderNo)}</strong>
            <span style="color:${o.status === 'Selesai' ? '#26971b' : (o.status === 'Dibatalkan' || o.status === 'Ditolak') ? '#d70032' : '#b36b00'}; font-weight:bold; text-align:right;">${esc(statusText(o.status, o.method))}</span>
        </div>`).join('') : '';
    box.querySelectorAll('.hist-row').forEach(r => r.onclick = () => { selected = r.dataset.no; render(); });

    const o = currentOrder();
    if (!o) {
        res.innerHTML = '<p style="color:#888;">Masukkan ID pesananmu di kolom atas untuk melihat status pesanan.</p>';
        return;
    }
    renderDetail(o);
}

// Cari pesanan berdasarkan ID (tidak perlu login)
function searchOrder(raw) {
    const msg = $('track-msg');
    const id = 'BM-' + String(raw).trim().toUpperCase().replace(/\s+/g, '').replace(/^BM-?/, '');
    msg.style.color = '#d70032';
    if (!/^BM-[A-Z0-9]{4,10}$/.test(id)) { msg.innerText = 'Format ID tidak valid. Contoh: BM-K7Q4X2'; return; }
    msg.style.color = '#888'; msg.innerText = 'Mencari...';
    if (unsubSearch) { unsubSearch(); unsubSearch = null; }
    const notFound = () => { searched = null; msg.style.color = '#d70032'; msg.innerText = 'Pesanan ' + id + ' tidak ditemukan. Cek lagi ID-nya ya.'; render(); };
    unsubSearch = onValue(ref(db, 'orders/' + id), (snap) => {
        if (!snap.exists()) return notFound();
        searched = snap.val(); selected = id; msg.innerText = '';
        render();
    }, (err) => { console.error(err); notFound(); });
}
$('track-form').addEventListener('submit', (e) => { e.preventDefault(); searchOrder($('track-input').value); });

function renderDetail(o) {
    const res = $('track-result');
    const mine = !!user && o.uid === user.uid;   // hanya pemilik yang bisa bayar / batalkan
    const final = o.status === 'Dibatalkan' || o.status === 'Ditolak';
    const done = o.status === 'Selesai';
    const steps = getSteps(o.method), idx = steps.indexOf(o.status);
    const items = Object.values(o.items || {}).map(i => `<li>${esc(i.name)} (${esc(i.qty)}x)</li>`).join('');
    const bg = final ? '#ffebee' : done ? '#e8f5e9' : '#fff8e1';
    const fg = final ? '#d70032' : done ? '#26971b' : '#b36b00';

    // Struk klaim jika status sudah Menunggu Kirim / Sedang Dikirim / Selesai
    const isReadyOrShipping = ['Menunggu Kirim', 'Sedang Dikirim', 'Selesai'].includes(o.status);
    let claimReceiptHTML = '';
    if (isReadyOrShipping) {
        claimReceiptHTML = `
            <div style="margin: 1.5rem 0; padding: 1.5rem; background: #fff3e0; border: 2px dashed #ffb300; border-radius: 1rem; text-align: center;">
                <h3 style="color: #e65100; font-size: 1.6rem; margin-bottom: 0.5rem;">🎫 STRUK KLAIM PESANAN</h3>
                <p style="font-size: 1.2rem; color: #666; margin-bottom: 1rem;">Tunjukkan nomor ini ke kurir / admin saat pengambilan</p>
                <div style="font-size: 2.4rem; font-weight: bold; color: #d70032; background: white; padding: 0.8rem; border-radius: 0.6rem; display: inline-block; letter-spacing: 2px;">
                    ${esc(o.orderNo)}
                </div>
                <p style="font-size: 1.3rem; margin-top: 1rem; font-weight: bold;">Pemesan: ${esc(o.name)}</p>
                <p style="font-size: 1.2rem; color: #444;">Metode: <strong>${esc(o.method)}</strong> | Total: <strong>${rp(o.total)}</strong></p>
            </div>
        `;
    }

    res.innerHTML = `
        <p><strong>ID Pesanan: ${esc(o.orderNo)}</strong>
            <button class="btn" id="copy-id-btn" style="padding:0.3rem 1rem; font-size:1.2rem; margin:0 0 0 0.5rem;">Salin ID</button></p>
        <p>Nama: ${esc(o.name)} | ${esc(o.method)}</p>
        ${mine && o.phone ? `<p>WhatsApp: ${esc(o.phone)}</p>` : ''}${o.pickupPoint ? `<p>Titik jemput: <strong>${esc(o.pickupPoint)}</strong></p>` : ''}
        <ul style="margin:0.8rem 0 0.8rem 2rem;">${items}</ul>
        ${o.shipping ? `<p>Subtotal: ${rp(o.subtotal)} | Ongkir: ${rp(o.shipping)}</p>` : ''}
        <p>Total: <strong>${rp(o.total)}</strong></p>

        ${claimReceiptHTML}

        <div style="margin:1.2rem 0; padding:1.2rem; border-radius:1rem; text-align:center; font-size:1.6rem; font-weight:bold; background:${bg}; color:${fg};">
            ${done ? '✅ ' : ''}${esc(statusText(o.status, o.method))}
            ${o.rejectReason ? `<br><small>Alasan: ${esc(o.rejectReason)}</small>` : ''}
        </div>
        ${final ? '' : `<div style="font-size:1.3rem;">${steps.map((st, i) => `<div style="padding:0.2rem 0; color:${i <= idx ? '#26971b' : '#aaa'};">${i <= idx ? '●' : '○'} ${esc(st === 'Menunggu' ? 'Pembayaran Valid' : st === 'Menunggu Kirim' && o.method === 'Dijemput' ? 'Siap Diambil' : st)}</div>`).join('')}</div>`}
        <div id="pay-box"></div>
        <div id="cancel-box"></div>`;

    const cp = $('copy-id-btn');
    if (cp) cp.onclick = () => navigator.clipboard.writeText(o.orderNo).then(() => cp.innerText = 'Tersalin');

    if (o.status === 'Menunggu Pembayaran') {
        if (mine) renderPayment(o);
        else $('pay-box').innerHTML = '<p style="margin-top:1rem; font-size:1.2rem; color:#888;">Pembayaran dilakukan dari perangkat tempat pesanan dibuat. Kalau ada kendala, hubungi admin lewat WhatsApp.</p>';
    }

    if (mine && CANCELABLE.includes(o.status)) {
        $('cancel-box').innerHTML = `<button class="btn" id="cancel-btn" style="background:#555; width:100%; margin-top:1rem;">Batalkan Pesanan</button>
            ${o.status !== 'Menunggu Pembayaran' ? '<p style="font-size:1.2rem; color:#888; margin-top:0.5rem;">Kalau sudah bayar, hubungi admin untuk pengembalian dana.</p>' : ''}`;
        $('cancel-btn').onclick = () => { if (confirm('Yakin batalkan pesanan ' + o.orderNo + '?')) act(o.orderNo, { status: 'Dibatalkan', cancelledAt: Date.now() }); };
    }
}

function renderPayment(o) {
    const box = $('pay-box');
    const lbl = 'display:flex; align-items:center; gap:0.8rem; padding:0.8rem 1rem; margin-top:0.6rem; border:2px solid #ddd; border-radius:0.8rem; cursor:pointer;';
    box.innerHTML = `
        <div style="margin-top:1.5rem; padding-top:1.2rem; border-top:2px dashed #ddd;">
            <strong>Pilih Metode Pembayaran:</strong>
            ${o.paymentNote ? `<p style="color:#d70032; margin-top:0.6rem;">${esc(o.paymentNote)}</p>` : ''}
            ${Object.entries(PAYMENT).map(([k, p], i) => `<label style="${lbl}"><input type="radio" name="pay-method" value="${k}" ${i ? '' : 'checked'}> ${esc(p.label)}</label>`).join('')}
            <div id="pay-info" style="margin:1rem 0;"></div>
            <input type="text" id="payer-name" placeholder="Nama pengirim / akun pembayar" style="width:100%; padding:1rem; font-size:1.4rem; border:2px solid #ddd; border-radius:0.8rem;">
            <button class="btn" id="paid-btn" style="width:100%; margin-top:1rem;">Saya Sudah Bayar</button>
        </div>`;

    const key = () => document.querySelector('input[name="pay-method"]:checked').value;
    const showInfo = () => {
        const p = PAYMENT[key()];
        $('pay-info').innerHTML = p.image
            ? `<img src="${p.image}" alt="QRIS" style="width:100%; max-width:240px; display:block; margin:0 auto;" onerror="this.outerHTML='<p style=&quot;color:#d70032;&quot;>QR belum tersedia.</p>'">
               <p style="text-align:center; margin-top:0.6rem;">Scan lalu bayar tepat <strong>${rp(o.total)}</strong></p>`
            : `<p>${esc(p.label)}: <strong>${esc(p.number)}</strong> a.n. ${esc(p.holder)}
               <button class="btn" id="copy-btn" style="padding:0.3rem 1rem; font-size:1.2rem; margin:0 0 0 0.5rem;">Salin</button></p>
               <p>Transfer tepat <strong>${rp(o.total)}</strong></p>`;
        const c = $('copy-btn');
        if (c) c.onclick = () => navigator.clipboard.writeText(p.number).then(() => c.innerText = 'Tersalin');
    };
    box.querySelectorAll('input[name="pay-method"]').forEach(r => r.addEventListener('change', showInfo));
    showInfo();

    $('paid-btn').onclick = () => {
        const payer = $('payer-name').value.trim();
        if (!payer) return alert('Isi nama pengirim dulu ya, biar admin gampang cek.');
        act(o.orderNo, {
            status: 'Verifikasi Pembayaran',
            payment: { method: PAYMENT[key()].label, payer: payer.slice(0, 60), at: Date.now() },
            paymentNote: null
        });
    };
}

function openOrderModal(no) {
    if (no) selected = no;
    orderModal.classList.add('active');
    render();
}
orderLink.addEventListener('click', (e) => { e.preventDefault(); openOrderModal(); });
const cekLink = $('cek-pesanan-link');
if (cekLink) cekLink.addEventListener('click', (e) => {
    e.preventDefault();
    navbar.classList.remove('active'); menuIcon.classList.remove('bx-x');   // tutup menu hp
    openOrderModal();
});
$('close-order-btn').addEventListener('click', () => orderModal.classList.remove('active'));

// ---------- CHECKOUT ----------
// ID pesanan acak 6 karakter (tanpa huruf/angka yang mirip: 0 O 1 I), contoh: BM-K7Q4X2
const ID_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const makeOrderNo = () => {
    const a = new Uint32Array(6); crypto.getRandomValues(a);
    return 'BM-' + Array.from(a, n => ID_CHARS[n % ID_CHARS.length]).join('');
};
const checkoutBtn = $('checkout-btn');
if (checkoutBtn) {
    checkoutBtn.addEventListener('click', async () => {
        const buyerNameInput = $('buyer-name');
        const buyerName = buyerNameInput ? buyerNameInput.value.trim() : '';
        if (!buyerName) { alert('Masukkan nama kamu dulu sebelum checkout ya, Cuy!'); if (buyerNameInput) buyerNameInput.focus(); return; }
        if (!isStoreOpen) { alert("Yah maaf nih lagi tutup, Transaksi lagi limit!!"); return; }
        if (cart.length === 0) { alert('Keranjang kamu masih kosong!'); return; }

        const method = getMethod();

        // Diantar -> wajib nomor WhatsApp | Dijemput -> wajib pilih titik jemput
        let phone = null, pickupPoint = null;
        if (method === 'Diantar') {
            const waInput = $('buyer-wa');
            const raw = (waInput ? waInput.value : '').replace(/[\s-]/g, '');
            if (!/^(\+62|62|0)8\d{7,12}$/.test(raw)) { alert('Isi nomor WhatsApp yang aktif ya (contoh: 0812xxxxxxxx).'); if (waInput) waInput.focus(); return; }
            phone = raw;
        } else {
            pickupPoint = checkedValue('pickup-point');
            if (!pickupPoint) { alert('Pilih titik jemput dulu ya.'); return; }
        }
        const subtotal = cart.reduce((s, i) => s + i.price * i.qty, 0);
        const shipping = getShipping();
        const total = subtotal + shipping;

        checkoutBtn.disabled = true;
        checkoutBtn.innerText = 'Mengirim...';
        try {
            // Tidak wajib login: pembeli otomatis dibuatkan akun tamu (anonim) supaya pesanan tetap terhubung ke perangkatnya
            const u = auth.currentUser || (await signInAnonymously(auth)).user;
            let orderNo = null, lastErr = null;
            for (let i = 0; i < 5 && !orderNo; i++) {
                const no = makeOrderNo();
                try {
                    await set(ref(db, 'orders/' + no), {
                        orderNo: no, uid: u.uid, ...(u.email ? { email: u.email } : {}),
                        name: buyerName.slice(0, 60), method, ...(phone ? { phone } : { pickupPoint }),
                        items: cart.map(i => ({ name: i.name, price: i.price, qty: i.qty })),
                        subtotal, shipping, total, status: 'Menunggu Pembayaran',
                        createdAt: Date.now(), updatedAt: Date.now()
                    });
                    orderNo = no;
                } catch (e) { lastErr = e; console.warn('Coba lagi:', e.code, e.message); }
            }
            if (!orderNo) throw lastErr || new Error('gagal membuat pesanan');

            cart = []; saveCart();
            cartModal.classList.remove('active');
            openOrderModal(orderNo);
            alert('Pesanan dibuat!\nID Pesanan kamu: ' + orderNo + '\nSimpan ID ini untuk cek pesanan kapan saja. Selesaikan pembayaran supaya pesananmu diproses.');
        } catch (err) {
            console.error(err);
            // DIAGNOSA: tampilkan penyebab asli (hapus blok ini kalau sudah beres)
            const dbOpen = await get(ref(db, 'storeStatus/isOpen')).then(s => JSON.stringify(s.val())).catch(() => 'tidak terbaca');
            alert('Gagal mengirim pesanan.\nKode: ' + (err.code || err.message) +
                '\nisOpen di database: ' + dbOpen);
        } finally {
            checkoutBtn.disabled = false;
            checkoutBtn.innerText = 'Checkout';
        }
    });
}

updateCartCount();

// ===== SARAN & KRITIK ANONIM =====
// Masuk ke Firebase path "feedback" (tanpa nama/uid). Admin bisa baca & hapus lewat admin.html.
(() => {
    const form = document.getElementById('feedback-form');
    if (!form) return;
    const input = document.getElementById('fb-text');
    const counter = document.getElementById('fb-count');
    const msg = document.getElementById('fb-msg');
    const sendBtn = document.getElementById('fb-send');
    const emoji = document.getElementById('fb-emoji');
    const MAX = 500, MIN = 3, COOLDOWN_MS = 60000;   // jeda kirim 60 detik biar nggak di-spam

    const setEmoji = (e) => {
        if (emoji.textContent === e) return;
        emoji.textContent = e;
        emoji.classList.remove('pop');
        void emoji.offsetWidth;
        emoji.classList.add('pop');
    };
    const say = (text) => { msg.textContent = text; };
    const lastSent = () => { try { return Number(localStorage.getItem('fbLastSent')) || 0; } catch (e) { return 0; } };

    input.addEventListener('input', () => {
        const n = input.value.length;
        counter.textContent = n + '/' + MAX;
        counter.classList.toggle('warn', n >= MAX - 50);
        setEmoji(n === 0 ? '💬' : n >= MAX - 50 ? '😅' : n > 120 ? '🔥' : '✍️');
        if (n) say('');
    });
    input.addEventListener('focus', () => { if (!input.value) setEmoji('👀'); });
    input.addEventListener('blur', () => { if (!input.value) setEmoji('💬'); });

    form.addEventListener('submit', async (e) => {
        e.preventDefault();
        const text = input.value.trim();
        if (text.length < MIN) { say('Isi dulu minimal ' + MIN + ' huruf ya cuy'); setEmoji('🤔'); return; }
        const wait = COOLDOWN_MS - (Date.now() - lastSent());
        if (wait > 0) { say('Tunggu ' + Math.ceil(wait / 1000) + ' detik lagi ya 😊'); return; }

        sendBtn.disabled = true;
        sendBtn.innerHTML = "<i class='bx bx-loader-alt bx-spin'></i> Mengirim...";
        try {
            await push(ref(db, 'feedback'), { message: text.slice(0, MAX), createdAt: Date.now() });
            try { localStorage.setItem('fbLastSent', String(Date.now())); } catch (err) { /* abaikan */ }
            input.value = '';
            counter.textContent = '0/' + MAX;
            counter.classList.remove('warn');
            setEmoji('🎉');
            say('Thanks cuy! Masukanmu udah terkirim!');
        } catch (err) {
            setEmoji('😢');
            say('Gagal kirim, coba lagi nanti ya.');
        } finally {
            sendBtn.disabled = false;
            sendBtn.innerHTML = "<i class='bx bx-send'></i> Kirim";
        }
    });
})();
