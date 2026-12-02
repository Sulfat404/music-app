const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const waveBtn = document.getElementById('waveBtn');
const searchResults = document.getElementById('searchResults');
const waveResults = document.getElementById('waveResults');

// --- Логика вкладок ---
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');
    });
});

// --- Поиск ---
searchBtn.addEventListener('click', () => search(searchResults));
searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') search(searchResults);
});

async function search(container) {
    const query = searchInput.value.trim();
    if (!query) return;

    container.innerHTML = '<li class="loading">Ищу...</li>';

    try {
        const response = await fetch(`/api/search?query=${encodeURIComponent(query)}`);
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || `Ошибка ${response.status}`);
        renderTracks(data.tracks, container);
    } catch (e) {
        container.innerHTML = `<li class="error">Ошибка: ${e.message}</li>`;
    }
}

// --- Моя волна ---
let currentWaveBatchId = null;
waveBtn.addEventListener('click', async () => {
    waveResults.innerHTML = '<li class="loading">Загружаю волну...</li>';
    try {
        const response = await fetch('/api/wave/tracks');
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
        currentWaveBatchId = data.batch_id;
        renderTracks(data.tracks, waveResults);
    } catch (e) {
        waveResults.innerHTML = `<li class="error">Ошибка: ${e.message}</li>`;
    }
});

// --- Отрисовка списка (общая для поиска и волны) ---
function renderTracks(tracks, container) {
    container.innerHTML = '';
    if (!tracks || tracks.length === 0) {
        container.innerHTML = '<li class="empty">Ничего не найдено</li>';
        return;
    }

    tracks.forEach(track => {
        const li = document.createElement('li');
        li.className = 'track-item';
        li.dataset.trackId = String(track.id);

        const row = document.createElement('div');
        row.className = 'track-row';

        // Обложка (или заглушка-нотка)
        const coverImg = document.createElement('img');
        coverImg.className = 'track-cover';
        coverImg.src = track.cover_url || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f1f3"/><text x="50" y="55" font-size="40" text-anchor="middle" fill="%23747478">♪</text></svg>';
        coverImg.alt = 'Cover';

        const playBtn = document.createElement('button');
        playBtn.textContent = '▶';
        playBtn.className = 'play-btn';
        playBtn.onclick = () => togglePlay(track.id, li, playBtn);

        const trackInfo = document.createElement('div');
        trackInfo.className = 'track-info';

        const titleEl = document.createElement('span');
        titleEl.className = 'track-title';
        titleEl.textContent = track.title;

        const artistEl = document.createElement('span');
        artistEl.className = 'track-artist';
        artistEl.textContent = track.artist;

        trackInfo.appendChild(titleEl);
        trackInfo.appendChild(artistEl);

        row.appendChild(coverImg);
        row.appendChild(playBtn);
        row.appendChild(trackInfo);
        li.appendChild(row);
        container.appendChild(li);
    });
}

// --- Плеер ---
function togglePlay(trackId, li, playBtn) {
    const targetId = String(trackId);
    let audio = li.querySelector('audio');
    const isSameTrack = audio && audio.dataset.trackId === targetId;

    // Останавливаем все остальные треки во всем документе
    document.querySelectorAll('.track-item').forEach(otherLi => {
        if (otherLi === li) return;
        const otherAudio = otherLi.querySelector('audio');
        if (otherAudio) {
            otherAudio.pause();
            otherAudio.remove();
        }
        const otherBtn = otherLi.querySelector('.play-btn');
        if (otherBtn) otherBtn.textContent = '▶';
    });

    if (isSameTrack) {
        if (audio.paused) audio.play().catch(e => console.error(e));
        else audio.pause();
        return;
    }

    if (audio) audio.remove();

    audio = document.createElement('audio');
    audio.controls = true;
    audio.className = 'track-audio';
    audio.dataset.trackId = targetId;
    audio.src = `/api/stream/${targetId}`;
    li.appendChild(audio);

    audio.onplay  = () => { playBtn.textContent = '⏸'; };
    audio.onpause = () => { playBtn.textContent = '▶'; };
    audio.onended = () => { playBtn.textContent = '▶'; };

    audio.play().catch(err => console.error('play() error:', err));
}

// --- Профиль ---
async function loadProfile() {
    try {
        const response = await fetch('/api/profile');
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки профиля');

        document.getElementById('profile-full-name').textContent = data.full_name;
        document.getElementById('profile-display-name').textContent = data.display_name;
        document.getElementById('profile-email').textContent = data.email;
        document.getElementById('profile-birthday').textContent = data.birthday;
        document.getElementById('profile-region').textContent = data.region;

        // Дата регистрации — обрезаем ISO-строку до YYYY-MM-DD
        const reg = data.registered_at;
        document.getElementById('profile-registered').textContent =
            reg && reg.length > 10 ? reg.slice(0, 10) : (reg || '—');

        if (data.avatar_url) {
            const img = document.getElementById('profile-avatar');
            img.src = data.avatar_url;
            img.style.display = 'block';
        }
    } catch (e) {
        document.getElementById('profile-full-name').textContent = 'Не удалось загрузить';
        console.error('Ошибка профиля:', e);
    }
}
loadProfile();

// --- Подкасты ---
const podcastsBtn = document.getElementById('podcastsBtn');
const podcastsResults = document.getElementById('podcastsResults');

podcastsBtn.addEventListener('click', async () => {
    podcastsResults.innerHTML = '<li class="loading">Загружаю подкасты...</li>';
    try {
        const response = await fetch('/api/podcasts');
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
        
        podcastsResults.innerHTML = '';
        if (!data.podcasts || data.podcasts.length === 0) {
            podcastsResults.innerHTML = '<li class="empty">Подкасты не найдены</li>';
            return;
        }
        data.podcasts.forEach(podcast => {
            const li = document.createElement('li');
            li.className = 'track-item';
            
            // Обложка подкаста
            const coverImg = document.createElement('img');
            coverImg.className = 'track-cover';
            coverImg.src = podcast.cover_url || 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f1f3"/><text x="50" y="55" font-size="40" text-anchor="middle" fill="%23747478">🎙</text></svg>';
            coverImg.alt = 'Cover';

            const info = document.createElement('div');
            info.className = 'track-info';
            const title = document.createElement('span');
            title.className = 'track-title';
            title.textContent = podcast.title;
            info.appendChild(title);

            const row = document.createElement('div');
            row.className = 'track-row';
            row.appendChild(coverImg);
            row.appendChild(info);
            
            li.appendChild(row);
            podcastsResults.appendChild(li);
        });
    } catch (e) {
        podcastsResults.innerHTML = `<li class="error">Ошибка: ${e.message}</li>`;
    }
});

// --- Мне нравится ---
const likesBtn = document.getElementById('likesBtn');
const likesResults = document.getElementById('likesResults');

likesBtn.addEventListener('click', async () => {
    likesResults.innerHTML = '<li class="loading">Загружаю лайки...</li>';
    try {
        const response = await fetch('/api/likes');
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
        // Переиспользуем общую функцию отрисовки треков
        renderTracks(data.tracks, likesResults);
    } catch (e) {
        likesResults.innerHTML = `<li class="error">Ошибка: ${e.message}</li>`;
    }
});