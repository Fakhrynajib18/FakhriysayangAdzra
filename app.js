// Data Structure
let albums = JSON.parse(localStorage.getItem('memory_albums')) || [
    {
        id: 'album_1',
        title: 'Kencan Pertama 🌸',
        cover: '',
        photos: []
    }
];

let currentAlbumId = null;
let currentPhotoId = null;

// DOM Elements - Views
const homeView = document.getElementById('home-view');
const detailView = document.getElementById('album-detail-view');

// DOM Elements - Grids
const albumGrid = document.getElementById('album-grid');
const photoGrid = document.getElementById('photo-grid');

// DOM Elements - Modals
const modalAddAlbum = document.getElementById('modal-add-album');
const modalEditAlbum = document.getElementById('modal-edit-album');
const modalAddPhoto = document.getElementById('modal-add-photo');
const modalViewPhoto = document.getElementById('modal-view-photo');
const viewerMediaContainer = document.getElementById('viewer-media-container');

// DOM Elements - Detail Header
const detailTitle = document.getElementById('detail-album-title');
const detailCount = document.getElementById('detail-album-count');

// Helper: Save to LocalStorage
function saveData() {
    localStorage.setItem('memory_albums', JSON.stringify(albums));
}

// Helper: Generate ID
function generateId() {
    return '_' + Math.random().toString(36).substr(2, 9);
}

// Helper: Upload File to Cloudinary (Bisa untuk Vercel)
async function uploadFile(file) {
    // ⚠️ PENTING: GANTI DUA BARIS DI BAWAH INI DENGAN DATAMU!
    const CLOUD_NAME = 'muyttvvt'; 
    const UPLOAD_PRESET = 'sayangadzra';

    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);

    try {
        const response = await fetch(`https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`, {
            method: 'POST',
            body: formData
        });
        
        const data = await response.json();
        
        if (data.secure_url) {
            // Cloudinary otomatis mendeteksi apakah itu 'image' atau 'video'
            return { 
                success: true, 
                url: data.secure_url, 
                type: data.resource_type 
            };
        } else {
            return { success: false, message: data.error?.message || 'Gagal mengupload' };
        }
    } catch (error) {
        console.error('Error uploading file:', error);
        return { success: false, message: 'Koneksi ke server gagal' };
    }
}

// Render Albums
function renderAlbums() {
    albumGrid.innerHTML = '';

    albums.forEach(album => {
        const card = document.createElement('div');
        card.className = 'album-card';
        if (album.cover) {
            card.style.backgroundImage = `url('${album.cover}')`;
        } else {
            card.classList.add('default-cover');
        }

        card.innerHTML = `
            <div class="album-edit-btn" title="Edit Profil Album"><i class="ri-pencil-line"></i></div>
            <div class="album-info">
                <h4>${album.title}</h4>
                <p>${album.photos.length} Kenangan</p>
            </div>
        `;

        // Handle Edit Button Click
        const editBtn = card.querySelector('.album-edit-btn');
        editBtn.addEventListener('click', (e) => {
            e.stopPropagation(); // Prevent opening the album
            openEditAlbumModal(album);
        });

        card.addEventListener('click', () => openAlbum(album.id));
        albumGrid.appendChild(card);
    });
}

// Render Photos
function renderPhotos(albumId) {
    const album = albums.find(a => a.id === albumId);
    if (!album) return;

    currentAlbumId = albumId;
    detailTitle.textContent = album.title;
    detailCount.textContent = `${album.photos.length} memori tersimpan`;

    photoGrid.innerHTML = '';

    if (album.photos.length === 0) {
        photoGrid.innerHTML = '<p style="grid-column: 1/-1; text-align: center; color: var(--text-muted); padding: 40px 0;">Belum ada kenangan di album ini. Yuk upload momen bahagiamu! ✨</p>';
    }

    album.photos.forEach(photo => {
        const card = document.createElement('div');
        card.className = 'photo-card';

        if (photo.type === 'video') {
            card.innerHTML = `<video src="${photo.url}" muted loop playsinline></video>`;
            // Autoplay logic for thumbnails (optional, just let it be a static frame for now)
        } else {
            card.innerHTML = `<img src="${photo.url}" alt="${photo.caption || ''}">`;
        }

        card.addEventListener('click', () => viewPhoto(photo));
        photoGrid.appendChild(card);
    });
}

// Navigation
function openAlbum(albumId) {
    homeView.classList.remove('active');
    homeView.classList.add('hidden');
    detailView.classList.remove('hidden');
    detailView.classList.add('active');
    renderPhotos(albumId);
}

function goHome() {
    detailView.classList.remove('active');
    detailView.classList.add('hidden');
    homeView.classList.remove('hidden');
    homeView.classList.add('active');
    currentAlbumId = null;

    // Stop any playing video in viewer
    viewerMediaContainer.innerHTML = '';

    renderAlbums();
}

// Modal Handlers
function openModal(modal) {
    modal.classList.add('active');
}

function closeModal(modal) {
    modal.classList.remove('active');
    // Clear inputs if any
    const inputs = modal.querySelectorAll('input, textarea');
    inputs.forEach(input => input.value = '');

    // If it's the viewer modal, clear the media so video stops playing
    if (modal === modalViewPhoto) {
        viewerMediaContainer.innerHTML = '';
    }
}

// Event Listeners - Navigation
document.getElementById('btn-back-home').addEventListener('click', goHome);

// Event Listeners - Add Album
document.getElementById('btn-add-album').addEventListener('click', () => openModal(modalAddAlbum));
document.getElementById('btn-save-album').addEventListener('click', async () => {
    const title = document.getElementById('album-title').value.trim();
    const fileInput = document.getElementById('album-cover');
    const saveBtn = document.getElementById('btn-save-album');

    if (!title) {
        alert('Nama album tidak boleh kosong ya sayang! ❤️');
        return;
    }

    let coverUrl = '';

    // Upload if file selected
    if (fileInput.files.length > 0) {
        saveBtn.textContent = 'Mengupload...';
        saveBtn.disabled = true;

        const uploadResult = await uploadFile(fileInput.files[0]);
        if (uploadResult.success) {
            coverUrl = uploadResult.url;
        } else {
            alert('Gagal upload foto sampul: ' + uploadResult.message);
        }

        saveBtn.textContent = 'Simpan Album';
        saveBtn.disabled = false;
    }

    const newAlbum = {
        id: generateId(),
        title,
        cover: coverUrl,
        photos: []
    };

    albums.push(newAlbum);
    saveData();
    closeModal(modalAddAlbum);
    renderAlbums();
});

// Logic for Edit Album Modal
function openEditAlbumModal(album) {
    document.getElementById('edit-album-id').value = album.id;
    document.getElementById('edit-album-title').value = album.title;
    // We cannot set file inputs for security reasons, so it's empty by default
    openModal(modalEditAlbum);
}

document.getElementById('btn-update-album').addEventListener('click', async () => {
    const id = document.getElementById('edit-album-id').value;
    const title = document.getElementById('edit-album-title').value.trim();
    const fileInput = document.getElementById('edit-album-cover');
    const updateBtn = document.getElementById('btn-update-album');

    if (!title) {
        alert('Nama album tidak boleh kosong ya sayang! ❤️');
        return;
    }

    const albumIndex = albums.findIndex(a => a.id === id);
    if (albumIndex === -1) return;

    let newCoverUrl = albums[albumIndex].cover; // keep old cover by default

    // Upload if new file selected
    if (fileInput.files.length > 0) {
        updateBtn.textContent = 'Mengupdate...';
        updateBtn.disabled = true;

        const uploadResult = await uploadFile(fileInput.files[0]);
        if (uploadResult.success) {
            newCoverUrl = uploadResult.url;
        } else {
            alert('Gagal upload foto sampul: ' + uploadResult.message);
        }

        updateBtn.textContent = 'Update Album';
        updateBtn.disabled = false;
    }

    albums[albumIndex].title = title;
    albums[albumIndex].cover = newCoverUrl;

    saveData();
    closeModal(modalEditAlbum);
    renderAlbums();
});

// Event Listeners - Add Photo
document.getElementById('btn-add-photo').addEventListener('click', () => openModal(modalAddPhoto));
document.getElementById('btn-save-photo').addEventListener('click', async () => {
    const fileInput = document.getElementById('photo-file');
    const caption = document.getElementById('photo-caption').value.trim();
    const saveBtn = document.getElementById('btn-save-photo');

    if (fileInput.files.length === 0) {
        alert('Jangan lupa pilih foto atau video dulu dong cintaku! 😘');
        return;
    }

    saveBtn.textContent = 'Menyimpan...';
    saveBtn.disabled = true;

    const uploadResult = await uploadFile(fileInput.files[0]);

    if (uploadResult.success) {
        const album = albums.find(a => a.id === currentAlbumId);
        if (album) {
            album.photos.push({
                id: generateId(),
                url: uploadResult.url,
                caption,
                type: uploadResult.type // 'image' or 'video'
            });
            saveData();
            closeModal(modalAddPhoto);
            renderPhotos(currentAlbumId);
        }
    } else {
        alert('Yah gagal upload sayang: ' + uploadResult.message);
    }

    saveBtn.textContent = 'Simpan Memori';
    saveBtn.disabled = false;
});

// Event Listeners - Delete Album
document.getElementById('btn-delete-album').addEventListener('click', () => {
    if (confirm('Yakin mau hapus album ini sayang? Semua kenangan di dalamnya akan hilang lho 🥺')) {
        albums = albums.filter(a => a.id !== currentAlbumId);
        saveData();
        goHome();
    }
});

// Photo Viewer
function viewPhoto(photo) {
    currentPhotoId = photo.id;

    // Inject either img or video tag
    if (photo.type === 'video') {
        viewerMediaContainer.innerHTML = `<video src="${photo.url}" controls autoplay loop></video><div class="shine-effect"></div>`;
    } else {
        viewerMediaContainer.innerHTML = `<img src="${photo.url}" alt="${photo.caption || ''}"><div class="shine-effect"></div>`;
    }

    document.getElementById('viewer-text').textContent = photo.caption;
    openModal(modalViewPhoto);
}

// Event Listeners - Delete Photo
document.getElementById('btn-delete-photo').addEventListener('click', () => {
    if (confirm('Beneran mau hapus kenangan ini sayang? 💔')) {
        const album = albums.find(a => a.id === currentAlbumId);
        if (album) {
            album.photos = album.photos.filter(p => p.id !== currentPhotoId);
            saveData();
            closeModal(modalViewPhoto);
            renderPhotos(currentAlbumId);
        }
    }
});

// Event Listeners - Modals Close (Buttons & Overlays)
document.querySelectorAll('.btn-close, .btn-cancel, .btn-close-fullscreen').forEach(btn => {
    btn.addEventListener('click', function () {
        const modal = this.closest('.modal');
        if (modal) closeModal(modal);
    });
});

document.querySelectorAll('.modal-overlay, .modal-overlay-dark').forEach(overlay => {
    overlay.addEventListener('click', function () {
        const modal = this.closest('.modal');
        if (modal) closeModal(modal);
    });
});

// Init
renderAlbums();

// ==================================
// YOUTUBE BACKGROUND MUSIC LOGIC
// ==================================

// GANTI ID YOUTUBE DI SINI!
// Contoh: Jika URL lagu adalah https://www.youtube.com/watch?v=SY2J4-vO3i4
// Maka ID-nya adalah SY2J4-vO3i4
const YOUTUBE_MUSIC_ID = 'SY2J4-vO3i4'; // Lagu romantis default (Beautiful in White - Piano)

const btnMusic = document.getElementById('btn-music');
const musicIcon = btnMusic.querySelector('i');
let isMusicPlaying = false;
let ytPlayer;
let isYtReady = false;

// Load YouTube API
const tag = document.createElement('script');
tag.src = "https://www.youtube.com/iframe_api";
const firstScriptTag = document.getElementsByTagName('script')[0];
firstScriptTag.parentNode.insertBefore(tag, firstScriptTag);

// Function called automatically by YT API when ready
function onYouTubeIframeAPIReady() {
    ytPlayer = new YT.Player('youtube-player', {
        height: '0',
        width: '0',
        videoId: YOUTUBE_MUSIC_ID,
        playerVars: {
            'autoplay': 0,
            'controls': 0,
            'loop': 1,
            'playlist': YOUTUBE_MUSIC_ID // Required for loop to work in iframe
        },
        events: {
            'onReady': onPlayerReady
        }
    });
}

function onPlayerReady(event) {
    isYtReady = true;
    event.target.setVolume(40); // Set volume 0-100
}

function toggleMusic() {
    if (!isYtReady) {
        console.log("YouTube Player belum siap...");
        return;
    }
    
    if (isMusicPlaying) {
        ytPlayer.pauseVideo();
        musicIcon.className = 'ri-music-2-fill';
        btnMusic.classList.remove('playing');
    } else {
        ytPlayer.playVideo();
        musicIcon.className = 'ri-pause-circle-line';
        btnMusic.classList.add('playing');
    }
    isMusicPlaying = !isMusicPlaying;
}

btnMusic.addEventListener('click', toggleMusic);

// Optional: Try to autoplay on first user interaction if not playing
// This is now handled by the intro screen button mostly, but keeping it as fallback
document.body.addEventListener('click', (e) => {
    // Interactive Click Sparks
    if (e.target.closest('.click-spark')) return; // Prevent infinite loop on sparks

    const spark = document.createElement('div');
    spark.className = 'click-spark';
    spark.style.left = e.clientX + 'px';
    spark.style.top = e.clientY + 'px';

    // Randomize spark type
    const sparks = ['❤️', '✨', '💖', '🌸'];
    spark.textContent = sparks[Math.floor(Math.random() * sparks.length)];

    document.body.appendChild(spark);

    // Remove after animation
    setTimeout(() => {
        spark.remove();
    }, 1000);

}, { capture: true });

// ==================================
// NEW FEATURES LOGIC
// ==================================

// 1. Surprise Intro (Gift Box)
const introScreen = document.getElementById('intro-screen');
const btnOpenGift = document.getElementById('btn-open-gift');

btnOpenGift.addEventListener('click', () => {
    // Play music when opening gift if not playing
    if (!isMusicPlaying) {
        toggleMusic();
    }
    
    introScreen.classList.add('hidden');
    // Remove from DOM after transition
    setTimeout(() => {
        introScreen.style.display = 'none';
    }, 1000);
});

// 2. Secret Love Letter
const btnLoveLetter = document.getElementById('btn-love-letter');
const modalLoveLetter = document.getElementById('modal-love-letter');

btnLoveLetter.addEventListener('click', () => {
    openModal(modalLoveLetter);
});

// 3. Time Together Counter
const timeCounter = document.getElementById('time-counter');

// GANTI TANGGAL INI DENGAN TANGGAL JADIAN KALIAN! 
// Format: YYYY-MM-DDTHH:MM:SS (Contoh: 2025-01-15T00:00:00)
const startDate = new Date('2025-08-31T04:00:00').getTime();

function updateCounter() {
    const now = new Date().getTime();
    const difference = now - startDate;

    if (difference < 0) {
        timeCounter.textContent = "Belum mulai...";
        return;
    }

    const days = Math.floor(difference / (1000 * 60 * 60 * 24));
    const hours = Math.floor((difference % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
    const minutes = Math.floor((difference % (1000 * 60 * 60)) / (1000 * 60));
    const seconds = Math.floor((difference % (1000 * 60)) / 1000);

    timeCounter.innerHTML = `${days} Hari, ${hours} Jam, <br>${minutes} Menit, ${seconds} Detik`;
}

// Update counter every second
setInterval(updateCounter, 1000);
updateCounter(); // Initial call

