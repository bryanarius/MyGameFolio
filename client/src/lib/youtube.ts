import type { GameVideo } from '../types/collection'

// YouTube's still image for a video. hqdefault exists for every video
// (bigger sizes don't always), and it loads from YouTube's image server only:
// no player, no scripts.
export const thumbnailUrl = (video: GameVideo) => `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`

// youtube-nocookie.com is YouTube's privacy-enhanced mode: it doesn't set
// tracking cookies until the visitor plays the video.
export const embedUrl = (video: GameVideo) => `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1`
