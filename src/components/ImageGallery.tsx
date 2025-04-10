
import React, { useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';

interface ImageGalleryProps {
  images: string[];
  className?: string;
  onRemove?: (index: number) => void;
  editable?: boolean;
}

const ImageGallery: React.FC<ImageGalleryProps> = ({ 
  images, 
  className = '',
  onRemove,
  editable = false
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);

  if (!images || images.length === 0) {
    return null;
  }

  const goToPrevious = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prevIndex) => 
      prevIndex === 0 ? images.length - 1 : prevIndex - 1
    );
  };

  const goToNext = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCurrentIndex((prevIndex) => 
      prevIndex === images.length - 1 ? 0 : prevIndex + 1
    );
  };

  const handleRemove = (e: React.MouseEvent, index: number) => {
    e.stopPropagation();
    if (onRemove) {
      onRemove(index);
    }
  };

  return (
    <div className={`relative rounded-lg overflow-hidden ${className}`}>
      <img 
        src={images[currentIndex]} 
        alt={`Product image ${currentIndex + 1}`}
        className="w-full h-full object-cover"
      />
      
      {images.length > 1 && (
        <>
          <button 
            onClick={goToPrevious}
            className="absolute left-2 top-1/2 transform -translate-y-1/2 p-2 rounded-full bg-black/30 text-white hover:bg-black/50 transition"
            aria-label="Previous image"
          >
            <ChevronLeft size={16} />
          </button>
          
          <button 
            onClick={goToNext}
            className="absolute right-2 top-1/2 transform -translate-y-1/2 p-2 rounded-full bg-black/30 text-white hover:bg-black/50 transition"
            aria-label="Next image"
          >
            <ChevronRight size={16} />
          </button>
          
          <div className="absolute bottom-2 left-0 right-0 flex justify-center gap-1">
            {images.map((_, index) => (
              <span 
                key={index}
                className={`w-2 h-2 rounded-full ${
                  index === currentIndex ? 'bg-white' : 'bg-white/50'
                }`}
              />
            ))}
          </div>
        </>
      )}
      
      {editable && onRemove && (
        <button 
          onClick={(e) => handleRemove(e, currentIndex)}
          className="absolute top-2 right-2 p-1 rounded-full bg-red-500 text-white hover:bg-red-600 transition"
          aria-label="Remove image"
        >
          <X size={12} />
        </button>
      )}
    </div>
  );
};

export default ImageGallery;
