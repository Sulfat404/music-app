const searchInput = document.getElementById('searchInput');
const searchBtn = document.getElementById('searchBtn');
const resultsList = document.getElementById('results');
let currentWaveBatchId = null; // Переменная для хранения batch_id текущей сессии

searchBtn.addEventListener('click', search);
searchInput.addEventListener('keydown', e => {
    if (e.key === 'Enter') search();
});
 
async function search() {
    const query = searchInput.value.trim();
    if (!query) return;

    resultsList.innerHTML = '<li>Ищу...</li>';

    try {
        const response = await fetch(`/api/search?query=${encodeURIComponent(query)}`);
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || `Ошибка ${response.status}`);
        }

        renderTracks(data.tracks);   // ← вся отрисовка теперь тут
    } catch (e) {
        resultsList.innerHTML = `<li>Ошибка: ${e.message}</li>`;
    }
}

function togglePlay(trackId, li, playBtn) {
    const targetId = String(trackId);
    let audio = li.querySelector('audio');
    const isSameTrack = audio && audio.dataset.trackId === targetId;

    // 1. Останавливаем и удаляем плееры у всех остальных треков
    document.querySelectorAll('#results li').forEach(otherLi => {
        if (otherLi === li) return;
        const otherAudio = otherLi.querySelector('audio');
        if (otherAudio) {
            otherAudio.pause();
            otherAudio.remove();
        }
        // Кнопку НЕ трогаем через onclick — только текст.
        // onclick у неё свой, он всегда вызывает togglePlay.
        const otherBtn = otherLi.querySelector('.play-btn');
        if (otherBtn) otherBtn.textContent = '▶';
    });

    // 2. Клик по тому же треку — просто пауза/продолжить
    if (isSameTrack) {
        if (audio.paused) {
            audio.play().catch(err => console.error('play() error:', err));
        } else {
            audio.pause();
        }
        return;
    }

    // 3. Другой трек — удаляем старый audio (если был) и создаём новый
    if (audio) audio.remove();

    audio = document.createElement('audio');
    audio.controls = true;
    audio.className = 'track-audio';
    audio.dataset.trackId = targetId;
    audio.src = `/api/stream/${targetId}`;
    li.appendChild(audio);

    // Кнопка синхронизируется с реальным состоянием audio,
    // даже если пользователь жмёт play/pause в нативном контроле
    audio.onplay  = () => { playBtn.textContent = '⏸'; };
    audio.onpause = () => { playBtn.textContent = '▶'; };
    audio.onended = () => { playBtn.textContent = '▶'; };

    audio.play().catch(err => console.error('play() error:', err));
}

async function loadProfile() {
    try {
        const response = await fetch('/api/profile');
        const data = await response.json();

        if (!response.ok) {
            throw new Error(data.detail || 'Ошибка загрузки профиля');
        }

        document.getElementById('profile-full-name').textContent = data.full_name;
        document.getElementById('profile-display-name').textContent = data.display_name;
        document.getElementById('profile-email').textContent = data.email;
        document.getElementById('profile-birthday').textContent = data.birthday;
        document.getElementById('profile-region').textContent = data.region;

        const reg = data.registered_at;
        document.getElementById('profile-registered').textContent =
            reg && reg.length > 10 ? reg.slice(0, 10) : reg;
    } catch (e) {
        document.getElementById('profile-full-name').textContent = 'Не удалось загрузить';
        console.error('Ошибка профиля:', e);
    }
}

loadProfile();

function renderTracks(tracks) {
    resultsList.innerHTML = '';

    if (!tracks || tracks.length === 0) {
        resultsList.innerHTML = '<li>Ничего не найдено</li>';
        return;
    }

    tracks.forEach(track => {
        const li = document.createElement('li');
        li.dataset.trackId = String(track.id);

        const row = document.createElement('div');
        row.className = 'track-row';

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

        row.appendChild(playBtn);
        row.appendChild(trackInfo);
        li.appendChild(row);
        resultsList.appendChild(li);
    });
}


// Обработчик для кнопки "Моя волна"
document.getElementById('waveBtn').addEventListener('click', loadWave);


async function loadWave() {
    resultsList.innerHTML = '<li>Загружаю волну...</li>';
    try {
        const response = await fetch('/api/wave/tracks');
        const data = await response.json();
        if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');

        currentWaveBatchId = data.batch_id; // сохраняем для feedback
        renderTracks(data.tracks); // используем общую функцию отрисовки
    } catch (e) {
        resultsList.innerHTML = `<li>Ошибка: ${e.message}</li>`;
    }
}

// При клике на трек из волны отправляем feedback "trackStarted"
function onWaveTrackStart(trackId) {
    if (!currentWaveBatchId) return;
    fetch('/api/wave/feedback?type_=trackStarted&track_id=' + encodeURIComponent(trackId) + '&batch_id=' + currentWaveBatchId, { method: 'POST' });
}