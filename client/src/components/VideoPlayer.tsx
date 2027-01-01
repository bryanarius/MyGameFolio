import { useEffect, useRef, useState } from 'react'
import type { GameVideo } from '../types/collection'
import './VideoPlayer.css'

// YouTube's still image for a video. hqdefault exists for every video
// (bigger sizes don't always), and it loads from YouTube's image server only:
// no player, no scripts.
const thumbnailUrl = (video: GameVideo) => `https://i.ytimg.com/vi/${video.youtubeId}/hqdefault.jpg`

// youtube-nocookie.com is YouTube's privacy-enhanced mode: it doesn't set
// tracking cookies until the visitor plays the video.
const embedUrl = (video: GameVideo) => `https://www.youtube-nocookie.com/embed/${video.youtubeId}?autoplay=1`

// Shows a video's thumbnail with a play button, and only loads YouTube's player
// when someone presses it. An embedded player is heavy (scripts, styles, an
// iframe per video), so most visitors, who never press play, never pay for it.
//
// startPlaying skips the poster, for when someone has already asked to watch
// (the game page's Play trailer button), so they don't have to press play twice.
export function VideoPlayer({ videos, startPlaying = false }: { videos: GameVideo[]; startPlaying?: boolean }) {
  const [selected, setSelected] = useState(0)
  const [playing, setPlaying] = useState(startPlaying)
  const playerRef = useRef<HTMLIFrameElement>(null)
  // Whether someone pressed one of the play buttons here. A ref, not state: it
  // only changes what the effect below does, never what's shown.
  const pressedPlay = useRef(false)
  const video = videos[selected]

  // Pressing play removes the button that had keyboard focus. Move focus to the
  // player instead, so a keyboard user isn't sent back to the top of the page.
  // Not when it starts playing by itself (startPlaying): then nothing lost
  // focus, and a dialog around it decides where focus goes.
  useEffect(() => {
    if (playing && pressedPlay.current) playerRef.current?.focus()
  }, [playing, selected])

  if (!video) return null

  function play(index: number) {
    pressedPlay.current = true
    setSelected(index)
    setPlaying(true)
  }

  return (
    <div className="video-player">
      <div className="video-frame">
        {playing ? (
          <iframe
            ref={playerRef}
            src={embedUrl(video)}
            title={video.title}
            allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
            allowFullScreen
          />
        ) : (
          <button type="button" className="video-poster" onClick={() => play(selected)}>
            {/* Decorative: the button's own text says what it does. */}
            <img src={thumbnailUrl(video)} alt="" />
            <span className="video-play-icon" aria-hidden="true" />
            <span className="visually-hidden">Play {video.title}</span>
          </button>
        )}
      </div>
      <p className="video-title">{video.title}</p>

      {videos.length > 1 && (
        <ul className="video-choices" aria-label="More videos">
          {videos.map((choice, index) => (
            <li key={choice.youtubeId}>
              {/* aria-pressed says which video is the current one. */}
              <button type="button" aria-pressed={index === selected} onClick={() => play(index)}>
                <img src={thumbnailUrl(choice)} alt="" />
                <span>{choice.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
