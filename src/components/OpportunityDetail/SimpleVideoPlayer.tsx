
import React, { useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';

interface SimpleVideoPlayerProps {
  src: string;
  className?: string;
}

const SimpleVideoPlayer: React.FC<SimpleVideoPlayerProps> = ({
  src,
  className = ''
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [showControls, setShowControls] = useState(true);

  const togglePlay = () => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.pause();
      } else {
        videoRef.current.play().catch(error => {
          console.error("Error playing video:", error);
        });
      }
      setIsPlaying(!isPlaying);
    }
  };

  const toggleMute = () => {
    if (videoRef.current) {
      videoRef.current.muted = !isMuted;
      setIsMuted(!isMuted);
    }
  };

  const handleVideoClick = () => {
    togglePlay();
  };

  return (
    <div 
      className={`relative bg-black rounded-lg overflow-hidden ${className}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(!isPlaying)}
      style={{ maxWidth: '280px', maxHeight: '350px' }}
    >
      <video
        ref={videoRef}
        src={src}
        className="w-full h-auto max-h-[350px] object-contain cursor-pointer"
        onClick={handleVideoClick}
        muted={isMuted}
        loop
        playsInline
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
        onLoadStart={() => console.log('Video loading started')}
        onLoadedData={() => console.log('Video loaded successfully')}
        onError={(e) => console.error('Video error:', e)}
      />
      
      {showControls && (
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-black/20 flex flex-col justify-between p-3">
          {/* Top controls */}
          <div className="flex justify-end">
            <button 
              onClick={(e) => { e.stopPropagation(); toggleMute(); }} 
              className="p-1.5 rounded-full bg-black/30 text-white hover:bg-black/50 transition"
            >
              {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
            </button>
          </div>
          
          {/* Center play button */}
          <div className="flex justify-center">
            <button 
              onClick={togglePlay}
              className="p-2.5 rounded-full bg-black/30 text-white hover:bg-black/50 transition"
            >
              {isPlaying ? <Pause size={20} /> : <Play size={20} />}
            </button>
          </div>
          
          {/* Bottom spacer */}
          <div></div>
        </div>
      )}
    </div>
  );
};

export default SimpleVideoPlayer;
