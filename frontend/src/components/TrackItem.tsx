import { useRef, useState, useEffect } from 'react';
import type { Track } from '../api/client';

interface TrackItemProps {
    track: Track;
    removable?: boolean;
    onRemove?: (trackId: string) => void;
}

export function TrackItem({ track, removable = false, onRemove }: TrackItemProps) {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [isPlaying, setIsPlaying] = useState(false);

    // Включаем/выключаем трек
    const togglePlay = () => {
        const audio = audioRef.current;
        if (!audio) return;

        if (isPlaying) {
            audio.pause();
        } else {
            // Останавливаем все остальные треки на странице
            document.querySelectorAll('audio').forEach((otherAudio) => {
                if (otherAudio !== audio) {
                    otherAudio.pause();
                }
            });
            audio.play().catch(err => console.error('Ошибка воспроизведения:', err));
        }
    };

    // Синхронизируем состояние кнопки с реальным состоянием audio-тега
    useEffect(() => {
        const audio = audioRef.current;
        if (!audio) return;

        const onPlay = () => setIsPlaying(true);
        const onPause = () => setIsPlaying(false);
        const onEnded = () => setIsPlaying(false);

        audio.addEventListener('play', onPlay);
        audio.addEventListener('pause', onPause);
        audio.addEventListener('ended', onEnded);

        return () => {
            audio.removeEventListener('play', onPlay);
            audio.removeEventListener('pause', onPause);
            audio.removeEventListener('ended', onEnded);
        };
    }, []);

    // Заглушка для обложки, если её нет
    const fallbackCover = 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" fill="%23f1f1f3"/><text x="50" y="55" font-size="40" text-anchor="middle" fill="%23747478">♪</text></svg>';

    return (
        <li className="track-item">
            <div className="track-row">
                <img
                    src={track.cover_url || fallbackCover}
                    alt="Cover"
                    className="track-cover"
                />

                <button className="play-btn" onClick={togglePlay}>
                    {isPlaying ? '⏸' : '▶'}
                </button>

                <div className="track-info">
                    <span className="track-title">{track.title}</span>
                    <span className="track-artist">{track.artists[0]?.name || 'Исполнитель'}</span>
                </div>

                {removable && onRemove && (
                    <button
                        className="remove-btn"
                        title="Убрать из лайков"
                        onClick={() => onRemove(String(track.id))}
                    >
                        ✕
                    </button>
                )}
            </div>

            {/* Скрытый аудиоплеер, появляется только когда трек выбран */}
            <audio
                ref={audioRef}
                className="track-audio"
                controls
                src={`/api/stream/${track.id}`}
                style={{ display: isPlaying || (audioRef.current && audioRef.current.currentTime > 0) ? 'block' : 'none' }}
            />
        </li>
    );
}