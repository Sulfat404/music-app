const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const waveBtn = document.getElementById('waveBtn');
const searchResults = document.getElementById('searchResults');
const waveResults = document.getElementById('waveResults');
const likesResults = document.getElementById('likesResults');
const likesSearchInput = document.getElementById('likesSearchInput');
const podcastsBtn = document.getElementById('podcastsBtn');
const podcastsResults = document.getElementById('podcastsResults');

// ---------- Вкладки ----------
const tabBtns = document.querySelectorAll('.tab-btn');
const tabContents = document.querySelectorAll('.tab-content');

tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
        tabBtns.forEach(b => b.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));
        btn.classList.add('active');
        document.getElementById(`tab-${btn.dataset.tab}`).classList.add('active');

        // Автозагрузка лайков при первом открытии вкладки
        if (btn.dataset.tab === 'likes' && !likesLoaded) {
            loadLikes();
        }
    });
});

// ---------- Профиль (модалка) ----------
const profileModal = document.getElementById('profileModal');
const profileIconBtn = document.getElementById('profileIconBtn');

profileIconBtn.addEventListener('click', () => {
    profileModal.style.display = 'flex';
});
document.getElementById('profileModalClose').addEventListener('click', () => {
    profileModal.style.display = 'none';
});
profileModal.addEventListener('click', e => {
    if (e.target === profileModal) profileModal.style.display = 'none';
});

// ---------- Поиск ----------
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

// ---------- Моя волна ----------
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

// ---------- Подкасты ----------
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

// ---------- Мне нравится ----------
let likesTracks = [];
let likesLoaded = false;

async function loadLikes() {
    likesResults.innerHTML = '<li class="loading">Загружаю...</li>';
    try {
        const response = await fetch('/api/likes');
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
        likesTracks = data.tracks || [];
        likesLoaded = true;
        renderLikes();
    } catch (e) {
        likesResults.innerHTML = `<li class="error">Ошибка: ${e.message}</li>`;
    }
}

function renderLikes() {
    const q = likesSearchInput.value.trim().toLowerCase();
    const filtered = q
        ? likesTracks.filter(t =>
            (t.title || '').toLowerCase().includes(q) ||
            (t.artist || '').toLowerCase().includes(q))
        : likesTracks;

    if (filtered.length === 0) {
        likesResults.innerHTML = `<li class="empty">${q ? 'Ничего не найдено' : 'Лайков пока нет'}</li>`;
        return;
    }
    renderTracks(filtered, likesResults, { removable: true });
}

likesSearchInput.addEventListener('input', renderLikes);

async function removeLiked(trackId, li) {
    try {
        const response = await fetch(`/api/likes/${encodeURIComponent(trackId)}`, {
            method: 'DELETE',
        });
        if (!response.ok) {
            const data = await response.json().catch(() => ({}));
            throw new Error(data.detail || 'Ошибка удаления');
        }
        // Останавливаем плеер, если играл
        const audio = li.querySelector('audio');
        if (audio) { audio.pause(); audio.remove(); }
        li.remove();
        // Обновляем кеш
        likesTracks = likesTracks.filter(t => String(t.id) !== String(trackId));
        // Если список опустел — показать заглушку
        if (likesResults.querySelectorAll('li.track-item').length === 0) {
            likesResults.innerHTML = '<li class="empty">Лайков пока нет</li>';
        }
    } catch (e) {
        alert('Не удалось удалить: ' + e.message);
    }
}

// ---------- Отрисовка списка треков ----------
function renderTracks(tracks, container, options = {}) {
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

        if (options.removable) {
            const removeBtn = document.createElement('button');
            removeBtn.className = 'remove-btn';
            removeBtn.title = 'Убрать из лайков';
            removeBtn.textContent = '✕';
            removeBtn.onclick = () => removeLiked(track.id, li);
            row.appendChild(removeBtn);
        }

        li.appendChild(row);
        container.appendChild(li);
    });
}

// ---------- Плеер ----------
function togglePlay(trackId, li, playBtn) {
    const targetId = String(trackId);
    let audio = li.querySelector('audio');
    const isSameTrack = audio && audio.dataset.trackId === targetId;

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

// ---------- Профиль ----------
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

        const reg = data.registered_at;
        document.getElementById('profile-registered').textContent =
            reg && reg.length > 10 ? reg.slice(0, 10) : (reg || '—');

        // Аватар: в модалке и в иконке
        if (data.avatar_url) {
            const modalImg = document.getElementById('profile-avatar');
            modalImg.src = data.avatar_url;
            modalImg.style.display = 'block';

            const iconImg = document.getElementById('profile-icon-avatar');
            iconImg.src = data.avatar_url;
            iconImg.style.display = 'block';
            document.getElementById('profile-icon-placeholder').style.display = 'none';
        }
    } catch (e) {
        document.getElementById('profile-full-name').textContent = 'Не удалось загрузить';
        console.error('Ошибка профиля:', e);
    }
}
loadProfile();