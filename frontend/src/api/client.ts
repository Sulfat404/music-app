// API клиент для Яндекс Музыки
export interface Track {
    id: number | string;
    title: string;
    artists: Array<{ name: string, id: number }>;
    albumId?: number;
    audioFeatures?: object;
    cover_url?: string | undefined;
}

export interface Playlist {
  id: number;
  name: string;
  tracks: Track[];
}
export const api = async (endpoint: string, method = 'GET', body?: any) => {
    try {
        const response = await fetch(`https://music.yandex.ru${endpoint}`,
            {
                method, headers: { Authorization: `Bearer ${import.meta.env.VITE_YANDEX_API_KEY}` },
                body: body ? JSON.stringify(body) : null,
            }); if (!response.ok) throw new Error(await response.text()); return await response.json();
    } catch (e) { console.error('API error:', e); return []; }
};