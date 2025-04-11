
import React from 'react';
import VideoPlayer from '@/components/VideoPlayer';
import ImageGallery from '@/components/ImageGallery';

interface MediaSectionProps {
  videoUrl?: string;
  productImages?: string[];
  className?: string;
}

const MediaSection: React.FC<MediaSectionProps> = ({ 
  videoUrl, 
  productImages,
  className = '' 
}) => {
  const hasVideo = !!videoUrl;
  const hasImages = productImages && productImages.length > 0;
  
  if (!hasVideo && !hasImages) return null;
  
  return (
    <div className={`grid grid-cols-1 gap-6 ${className}`}>
      {hasVideo && (
        <div>
          <h3 className="text-lg font-medium mb-2">Sample Content</h3>
          <div className="max-w-xl mx-auto">
            <VideoPlayer 
              src={videoUrl as string} 
              className="rounded-lg overflow-hidden" 
              aspectRatio={16/9}
              height={240}
              autoplay={false}
            />
          </div>
        </div>
      )}
      
      {hasImages && (
        <div>
          <h3 className="text-lg font-medium mb-2">Product Media</h3>
          <ImageGallery 
            images={productImages} 
            className="h-64 rounded-lg"
          />
        </div>
      )}
    </div>
  );
};

export default MediaSection;
