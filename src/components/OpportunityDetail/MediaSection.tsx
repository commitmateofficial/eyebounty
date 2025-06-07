
import React from 'react';
import SimpleVideoPlayer from './SimpleVideoPlayer';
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
  
  console.log('MediaSection: Rendering with video URL:', videoUrl);
  
  return (
    <div className={`grid grid-cols-1 gap-6 ${className}`}>
      {hasVideo && (
        <div>
          <h3 className="text-lg font-medium mb-2">Sample Content</h3>
          <div className="flex justify-center">
            <SimpleVideoPlayer 
              src={videoUrl as string} 
              className="rounded-lg shadow-lg"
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
