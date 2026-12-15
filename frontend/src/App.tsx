import React, { useState, useEffect, useRef, useCallback } from 'react';

// ---------- Типы ----------
interface Track {
  id: string | number;
  title: string;
  artist: string;
  cover_url?: string;
}

interface Podcast {
  title: string;
  cover_url?: string;
}

interface Profile {
  full_name: string;
  display_name: string;
  email: string;
  birthday: string;
  region: string;
  registered_at: string;
  avatar_url?: string;
}

type TabId = 'search' | 'wave' | 'likes' | 'podcasts';

interface PlayerState {
  trackId: string;
  listKey: string;
}

// ---------- Константы ----------
const TRACK_PLACEHOLDER =
  'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f1f3"/><text x="50" y="55" font-size="40" text-anchor="middle" fill="%23747478">♪</text></svg>';

const PODCAST_PLACEHOLDER =
  'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f1f3"/><text x="50" y="55" font-size="40" text-anchor="middle" fill="%23747478">🎙</text></svg>';

// ---------- TrackList ----------
interface TrackListProps {
  tracks: Track[];
  listKey: string;
  removable?: boolean;
  onRemove?: (trackId: string) => void;
  playerState: PlayerState | null;
  isPlaying: boolean;
  onTogglePlay: (trackId: string, listKey: string) => void;
  audioRef: React.MutableRefObject<HTMLAudioElement | null>;
  onAudioPlay: () => void;
  onAudioPause: () => void;
}

const TrackList: React.FC<TrackListProps> = ({
  tracks,
  listKey,
  removable,
  onRemove,
  playerState,
  isPlaying,
  onTogglePlay,
  audioRef,
  onAudioPlay,
  onAudioPause,
}) => (
  <>
    {tracks.map((track) => {
      const idStr = String(track.id);
      const isCurrent =
        playerState?.trackId === idStr && playerState?.listKey === listKey;

      return (
        <li key={idStr} className="track-item" data-track-id={idStr}>
          <div className="track-row">
            <img
              className="track-cover"
              src={track.cover_url || TRACK_PLACEHOLDER}
              alt="Cover"
            />
            <button
              className="play-btn"
              onClick={() => onTogglePlay(idStr, listKey)}
            >
              {isCurrent && isPlaying ? '⏸' : '▶'}
            </button>
            <div className="track-info">
              <span className="track-title">{track.title}</span>
              <span className="track-artist">{track.artist}</span>
            </div>
            {removable && onRemove && (
              <button
                className="remove-btn"
                title="Убрать из лайков"
                onClick={() => onRemove(idStr)}
              >
                ✕
              </button>
            )}
          </div>
          {isCurrent && (
            <audio
              ref={(el) => {
                audioRef.current = el;
              }}
              controls
              className="track-audio"
              src={`/api/stream/${idStr}`}
              onPlay={onAudioPlay}
              onPause={onAudioPause}
              onEnded={onAudioPause}
            />
          )}
        </li>
      );
    })}
  </>
);

// ---------- PodcastList ----------
const PodcastList: React.FC<{ podcasts: Podcast[] }> = ({ podcasts }) => (
  <>
    {podcasts.map((podcast, idx) => (
      <li key={idx} className="track-item">
        <div className="track-row">
          <img
            className="track-cover"
            src={podcast.cover_url || PODCAST_PLACEHOLDER}
            alt="Cover"
          />
          <div className="track-info">
            <span className="track-title">{podcast.title}</span>
          </div>
        </div>
      </li>
    ))}
  </>
);

// ---------- ProfileModal ----------
const ProfileModal: React.FC<{
  profile: Profile | null;
  onClose: () => void;
}> = ({ profile, onClose }) => (
  <div
    id="profileModal"
    style={{
      display: 'flex',
      position: 'fixed',
      inset: 0,
      background: 'rgba(0,0,0,0.5)',
      zIndex: 1000,
      alignItems: 'center',
      justifyContent: 'center',
    }}
    onClick={(e) => {
      if (e.target === e.currentTarget) onClose();
    }}
  >
    <div
      style={{
        background: '#fff',
        padding: 24,
        borderRadius: 12,
        minWidth: 320,
      }}
    >
      <button id="profileModalClose" onClick={onClose}>
        ✕
      </button>
      {profile ? (
        <div>
          {profile.avatar_url && (
            <img
              id="profile-avatar"
              src={profile.avatar_url}
              alt="Avatar"
              style={{
                width: 80,
                height: 80,
                borderRadius: '50%',
                display: 'block',
              }}
            />
          )}
          <p>
            <strong>ФИО:</strong>{' '}
            <span id="profile-full-name">{profile.full_name}</span>
          </p>
          <p>
            <strong>Отображаемое имя:</strong>{' '}
            <span id="profile-display-name">{profile.display_name}</span>
          </p>
          <p>
            <strong>Email:</strong>{' '}
            <span id="profile-email">{profile.email}</span>
          </p>
          <p>
            <strong>День рождения:</strong>{' '}
            <span id="profile-birthday">{profile.birthday}</span>
          </p>
          <p>
            <strong>Регион:</strong>{' '}
            <span id="profile-region">{profile.region}</span>
          </p>
          <p>
            <strong>Зарегистрирован:</strong>{' '}
            <span id="profile-registered">
              {profile.registered_at && profile.registered_at.length > 10
                ? profile.registered_at.slice(0, 10)
                : profile.registered_at || '—'}
            </span>
          </p>
        </div>
      ) : (
        <p>Не удалось загрузить</p>
      )}
    </div>
  </div>
);

// ---------- App ----------
export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('search');

  // Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchTracks, setSearchTracks] = useState<Track[]>([]);
  const [searchLoading, setSearchLoading] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [searchSearched, setSearchSearched] = useState(false);

  // Wave
  const [waveTracks, setWaveTracks] = useState<Track[]>([]);
  const [waveLoading, setWaveLoading] = useState(false);
  const [waveError, setWaveError] = useState<string | null>(null);

  // Likes
  const [likesTracks, setLikesTracks] = useState<Track[]>([]);
  const [likesLoaded, setLikesLoaded] = useState(false);
  const [likesLoading, setLikesLoading] = useState(false);
  const [likesError, setLikesError] = useState<string | null>(null);
  const [likesSearchQuery, setLikesSearchQuery] = useState('');

  // Podcasts
  const [podcasts, setPodcasts] = useState<Podcast[]>([]);
  const [podcastsLoading, setPodcastsLoading] = useState(false);
  const [podcastsError, setPodcastsError] = useState<string | null>(null);
  const [podcastsLoaded, setPodcastsLoaded] = useState(false);

  // Profile
  const [profile, setProfile] = useState<Profile | null>(null);
  const [profileModalOpen, setProfileModalOpen] = useState(false);

  // Player
  const [playerState, setPlayerState] = useState<PlayerState | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  // ---------- Профиль ----------
  const loadProfile = useCallback(async () => {
    try {
      const response = await fetch('/api/profile');
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.detail || 'Ошибка загрузки профиля');
      setProfile(data);
    } catch (e) {
      console.error('Ошибка профиля:', e);
      setProfile(null);
    }
  }, []);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  // ---------- Поиск ----------
  const search = async () => {
    const query = searchQuery.trim();
    if (!query) return;

    setSearchLoading(true);
    setSearchError(null);
    setSearchTracks([]);
    setSearchSearched(true);

    try {
      const response = await fetch(
        `/api/search?query=${encodeURIComponent(query)}`
      );
      const data = await response.json();
      if (!response.ok)
        throw new Error(data.detail || `Ошибка ${response.status}`);
      setSearchTracks(data.tracks || []);
    } catch (e) {
      setSearchError((e as Error).message);
    } finally {
      setSearchLoading(false);
    }
  };

  // ---------- Моя волна ----------
  const loadWave = async () => {
    setWaveLoading(true);
    setWaveError(null);
    try {
      const response = await fetch('/api/wave/tracks');
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
      setWaveTracks(data.tracks || []);
    } catch (e) {
      setWaveError((e as Error).message);
    } finally {
      setWaveLoading(false);
    }
  };

  // ---------- Подкасты ----------
  const loadPodcasts = async () => {
    setPodcastsLoading(true);
    setPodcastsError(null);
    try {
      const response = await fetch('/api/podcasts');
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
      setPodcasts(data.podcasts || []);
      setPodcastsLoaded(true);
    } catch (e) {
      setPodcastsError((e as Error).message);
    } finally {
      setPodcastsLoading(false);
    }
  };

  // ---------- Мне нравится ----------
  const loadLikes = useCallback(async () => {
    setLikesLoading(true);
    setLikesError(null);
    try {
      const response = await fetch('/api/likes');
      const data = await response.json();
      if (!response.ok) throw new Error(data.detail || 'Ошибка загрузки');
      setLikesTracks(data.tracks || []);
      setLikesLoaded(true);
    } catch (e) {
      setLikesError((e as Error).message);
    } finally {
      setLikesLoading(false);
    }
  }, []);

  const removeLiked = async (trackId: string) => {
    try {
      const response = await fetch(
        `/api/likes/${encodeURIComponent(trackId)}`,
        { method: 'DELETE' }
      );
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.detail || 'Ошибка удаления');
      }
      // Если играл этот трек — остановить
      if (playerState?.trackId === trackId) {
        if (audioRef.current) {
          audioRef.current.pause();
          audioRef.current = null;
        }
        setPlayerState(null);
        setIsPlaying(false);
      }
      setLikesTracks((prev) =>
        prev.filter((t) => String(t.id) !== trackId)
      );
    } catch (e) {
      alert('Не удалось удалить: ' + (e as Error).message);
    }
  };

  // ---------- Вкладки ----------
  const handleTabClick = (tab: TabId) => {
    setActiveTab(tab);
    if (tab === 'likes' && !likesLoaded) {
      loadLikes();
    }
  };

  // ---------- Плеер ----------
  const onTogglePlay = useCallback(
    (trackId: string, listKey: string) => {
      if (
        playerState?.trackId === trackId &&
        playerState?.listKey === listKey
      ) {
        if (audioRef.current) {
          if (audioRef.current.paused) {
            audioRef.current.play().catch((e) => console.error(e));
          } else {
            audioRef.current.pause();
          }
        }
      } else {
        if (audioRef.current) {
          audioRef.current.pause();
        }
        setPlayerState({ trackId, listKey });
      }
    },
    [playerState]
  );

  useEffect(() => {
    if (playerState && audioRef.current) {
      audioRef.current.play().catch((e) => console.error(e));
    }
  }, [playerState]);

  const onAudioPlay = useCallback(() => setIsPlaying(true), []);
  const onAudioPause = useCallback(() => setIsPlaying(false), []);

  // ---------- Фильтр лайков ----------
  const likesQuery = likesSearchQuery.trim().toLowerCase();
  const filteredLikes = likesQuery
    ? likesTracks.filter(
        (t) =>
          (t.title || '').toLowerCase().includes(likesQuery) ||
          (t.artist || '').toLowerCase().includes(likesQuery)
      )
    : likesTracks;

  // ---------- Рендер ----------
  return (
    <div>
      {/* Иконка профиля */}
      <button
        id="profileIconBtn"
        onClick={() => setProfileModalOpen(true)}
      >
        {profile?.avatar_url ? (
          <img
            id="profile-icon-avatar"
            src={profile.avatar_url}
            alt="Avatar"
            style={{ width: 32, height: 32, borderRadius: '50%' }}
          />
        ) : (
          <span id="profile-icon-placeholder">👤</span>
        )}
      </button>

      {/* Вкладки */}
      <div>
        {(['search', 'wave', 'likes', 'podcasts'] as TabId[]).map(
          (tab) => (
            <button
              key={tab}
              className={`tab-btn${
                activeTab === tab ? ' active' : ''
              }`}
              data-tab={tab}
              onClick={() => handleTabClick(tab)}
            >
              {tab === 'search'
                ? 'Поиск'
                : tab === 'wave'
                ? 'Моя волна'
                : tab === 'likes'
                ? 'Мне нравится'
                : 'Подкасты'}
            </button>
          )
        )}
      </div>

      {/* Вкладка: Поиск */}
      <div
        id="tab-search"
        className={`tab-content${
          activeTab === 'search' ? ' active' : ''
        }`}
      >
        <input
          id="searchInput"
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') search();
          }}
        />
        <button id="searchBtn" onClick={search}>
          Искать
        </button>
        <ul id="searchResults">
          {searchLoading && <li className="loading">Ищу...</li>}
          {searchError && (
            <li className="error">Ошибка: {searchError}</li>
          )}
          {!searchLoading &&
            !searchError &&
            searchSearched &&
            searchTracks.length === 0 && (
              <li className="empty">Ничего не найдено</li>
            )}
          {!searchLoading &&
            !searchError &&
            searchTracks.length > 0 && (
              <TrackList
                tracks={searchTracks}
                listKey="search"
                playerState={playerState}
                isPlaying={isPlaying}
                onTogglePlay={onTogglePlay}
                audioRef={audioRef}
                onAudioPlay={onAudioPlay}
                onAudioPause={onAudioPause}
              />
            )}
        </ul>
      </div>

      {/* Вкладка: Моя волна */}
      <div
        id="tab-wave"
        className={`tab-content${
          activeTab === 'wave' ? ' active' : ''
        }`}
      >
        <button id="waveBtn" onClick={loadWave}>
          Загрузить волну
        </button>
        <ul id="waveResults">
          {waveLoading && (
            <li className="loading">Загружаю волну...</li>
          )}
          {waveError && (
            <li className="error">Ошибка: {waveError}</li>
          )}
          {!waveLoading && !waveError && waveTracks.length > 0 && (
            <TrackList
              tracks={waveTracks}
              listKey="wave"
              playerState={playerState}
              isPlaying={isPlaying}
              onTogglePlay={onTogglePlay}
              audioRef={audioRef}
              onAudioPlay={onAudioPlay}
              onAudioPause={onAudioPause}
            />
          )}
        </ul>
      </div>

      {/* Вкладка: Мне нравится */}
      <div
        id="tab-likes"
        className={`tab-content${
          activeTab === 'likes' ? ' active' : ''
        }`}
      >
        <input
          id="likesSearchInput"
          type="text"
          value={likesSearchQuery}
          onChange={(e) => setLikesSearchQuery(e.target.value)}
        />
        <ul id="likesResults">
          {likesLoading && (
            <li className="loading">Загружаю...</li>
          )}
          {likesError && (
            <li className="error">Ошибка: {likesError}</li>
          )}
          {!likesLoading &&
            !likesError &&
            filteredLikes.length === 0 && (
              <li className="empty">
                {likesQuery
                  ? 'Ничего не найдено'
                  : 'Лайков пока нет'}
              </li>
            )}
          {!likesLoading &&
            !likesError &&
            filteredLikes.length > 0 && (
              <TrackList
                tracks={filteredLikes}
                listKey="likes"
                removable
                onRemove={removeLiked}
                playerState={playerState}
                isPlaying={isPlaying}
                onTogglePlay={onTogglePlay}
                audioRef={audioRef}
                onAudioPlay={onAudioPlay}
                onAudioPause={onAudioPause}
              />
            )}
        </ul>
      </div>

      {/* Вкладка: Подкасты */}
      <div
        id="tab-podcasts"
        className={`tab-content${
          activeTab === 'podcasts' ? ' active' : ''
        }`}
      >
        <button id="podcastsBtn" onClick={loadPodcasts}>
          Загрузить подкасты
        </button>
        <ul id="podcastsResults">
          {podcastsLoading && (
            <li className="loading">Загружаю подкасты...</li>
          )}
          {podcastsError && (
            <li className="error">Ошибка: {podcastsError}</li>
          )}
          {!podcastsLoading &&
            !podcastsError &&
            podcastsLoaded &&
            podcasts.length === 0 && (
              <li className="empty">Подкасты не найдены</li>
            )}
          {!podcastsLoading &&
            !podcastsError &&
            podcasts.length > 0 && (
              <PodcastList podcasts={podcasts} />
            )}
        </ul>
      </div>

      {/* Модалка профиля */}
      {profileModalOpen && (
        <ProfileModal
          profile={profile}
          onClose={() => setProfileModalOpen(false)}
        />
      )}
    </div>
  );
}