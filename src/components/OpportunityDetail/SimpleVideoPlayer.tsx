
import React, { useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Maximize } from 'lucide-react';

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
  const [isScaledUp, setIsScaledUp] = useState(false);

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

  const toggleScale = () => {
    setIsScaledUp(!isScaledUp);
  };

  const handleVideoClick = () => {
    togglePlay();
  };

  const containerSize = isScaledUp 
    ? { maxWidth: '500px', maxHeight: '600px' }
    : { maxWidth: '280px', maxHeight: '350px' };

  const videoMaxHeight = isScaledUp ? 'max-h-[600px]' : 'max-h-[350px]';

  return (
    <div 
      className={`relative bg-black rounded-lg overflow-hidden transition-all duration-300 ${className}`}
      onMouseEnter={() => setShowControls(true)}
      onMouseLeave={() => setShowControls(!isPlaying)}
      style={containerSize}
    >
      <video
        ref={videoRef}
        src={src}
        className={`w-full h-auto ${videoMaxHeight} object-contain cursor-pointer transition-all duration-300`}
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
          <div className="flex justify-between">
            <button 
              onClick={(e) => { e.stopPropagation(); toggleScale(); }} 
              className="p-1.5 rounded-full bg-black/30 text-white hover:bg-black/50 transition"
            >
              <Maximize size={14} />
            </button>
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
