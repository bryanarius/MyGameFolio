import { thumbnailUrl } from '../lib/youtube'
import type { GameVideo } from '../types/collection'
// For the coral play circle it shares with the player.
import './VideoPlayer.css'
import './VideoRow.css'

interface VideoRowProps {
  videos: GameVideo[]
  /** Called with the index of the video picked. */
  onPlay: (index: number) => void
}

// A row of video thumbnails on the game page. It only shows YouTube's still
// images; picking one asks the page to open the player (TrailerDialog), so no
// YouTube player loads until someone wants to watch.
export function VideoRow({ videos, onPlay }: VideoRowProps) {
  return (
    <ul className="video-row">
      {videos.map((video, index) => (
        <li key={video.youtubeId}>
          {/* aria-label: read as "Play Launch Trailer"; seen as just the title. */}
          <button type="button" aria-label={`Play ${video.title}`} onClick={() => onPlay(index)}>
            <span className="video-row-thumb">
              {/* Decorative: the title below names the video. */}
              <img src={thumbnailUrl(video)} alt="" loading="lazy" />
              <span className="video-play-icon" aria-hidden="true" />
            </span>
            <span className="video-row-title">{video.title}</span>
          </button>
        </li>
      ))}
    </ul>
  )
}
