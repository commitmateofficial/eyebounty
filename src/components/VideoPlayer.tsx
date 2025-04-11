
import React, { useState, useRef, useEffect } from 'react';
import { Play, Pause, Volume2, VolumeX } from 'lucide-react';
import { AspectRatio } from '@/components/ui/aspect-ratio';

interface VideoPlayerProps {
  src: string;
  className?: string;
  autoplay?: boolean;
  loop?: boolean;
  muted?: boolean;
  controls?: boolean;
  height?: string | number;
  aspectRatio?: number;
  compact?: boolean;
  maxHeight?: number;
}

const VideoPlayer: React.FC<VideoPlayerProps> = ({
  src,
  className = '',
  autoplay = false,
  loop = true,
  muted = true,
  controls = true,
  height = 'auto',
  aspectRatio,
  compact = false,
  maxHeight = 400 // Default to 400px as a more reasonable size
}) => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [isPlaying, setIsPlaying] = useState(autoplay);
  const [isMuted, setIsMuted] = useState(muted);
  const [isHovering, setIsHovering] = useState(false);
  const [videoAspectRatio, setVideoAspectRatio] = useState(aspectRatio || 16/9);
  const [naturalAspectRatio, setNaturalAspectRatio] = useState<number | null>(null);

  useEffect(() => {
    if (videoRef.current) {
      if (isPlaying) {
        videoRef.current.play().catch(error => {
          console.error("Error playing video:", error);
          setIsPlaying(false);
        });
      } else {
        videoRef.current.pause();
      }
    }
  }, [isPlaying]);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.muted = isMuted;
    }
  }, [isMuted]);

  useEffect(() => {
    if (aspectRatio) {
      setVideoAspectRatio(aspectRatio);
    } else if (naturalAspectRatio) {
      setVideoAspectRatio(naturalAspectRatio);
    }
  }, [aspectRatio, naturalAspectRatio]);

  const togglePlay = () => {
    setIsPlaying(!isPlaying);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const handleLoadedMetadata = () => {
    if (videoRef.current && !aspectRatio) {
      const videoWidth = videoRef.current.videoWidth;
      const videoHeight = videoRef.current.videoHeight;
      if (videoWidth > 0 && videoHeight > 0) {
        const ratio = videoWidth / videoHeight;
        setNaturalAspectRatio(ratio);
        setVideoAspectRatio(ratio);
      }
    }
  };

  // Determine the size based on compact mode
  const controlButtonSize = compact ? 16 : 24;
  const muteButtonSize = compact ? 12 : 16;
  const controlPadding = compact ? 'p-2' : 'p-3';
  const muteButtonPadding = compact ? 'p-1' : 'p-2';

  // Apply max height constraint style
  const maxHeightStyle = { maxHeight: `${maxHeight}px` };

  // We'll always use the AspectRatio component to maintain proper proportions
  return (
    <div className={`relative overflow-hidden rounded-lg ${className}`} style={maxHeightStyle}>
      <AspectRatio ratio={videoAspectRatio}>
        <div 
          className="relative w-full h-full"
          onMouseEnter={() => setIsHovering(true)}
          onMouseLeave={() => setIsHovering(false)}
        >
          <video
            ref={videoRef}
            src={src}
            className="w-full h-full object-contain"
            loop={loop}
            muted={isMuted}
            autoPlay={autoplay}
            onClick={togglePlay}
            playsInline
            onLoadedMetadata={handleLoadedMetadata}
          />
          
          {controls && (isHovering || !isPlaying) && (
            <div className="absolute inset-0 flex flex-col justify-between p-4 bg-gradient-to-t from-black/50 to-transparent">
              <div className="flex justify-end">
                <button 
                  onClick={(e) => { e.stopPropagation(); toggleMute(); }} 
                  className={`${muteButtonPadding} rounded-full bg-black/30 text-white hover:bg-black/50 transition`}
                >
                  {isMuted ? <VolumeX size={muteButtonSize} /> : <Volume2 size={muteButtonSize} />}
                </button>
              </div>
              
              <div className="flex justify-center">
                <button 
                  onClick={togglePlay}
                  className={`${controlPadding} rounded-full bg-black/30 text-white hover:bg-black/50 transition`}
                >
                  {isPlaying ? <Pause size={controlButtonSize} /> : <Play size={controlButtonSize} />}
                </button>
              </div>
            </div>
          )}
        </div>
      </AspectRatio>
    </div>
  );
};

export default VideoPlayer;
