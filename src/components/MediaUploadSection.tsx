
import React, { useState } from 'react';
import { Upload, X, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import VideoPlayer from '@/components/VideoPlayer';

interface MediaUploadSectionProps {
  existingVideoUrl?: string;
  onVideoUpload: (file: File | null) => void;
  onVideoRemove: () => void;
  onVideoUrlChange?: (url: string) => void;
  videoFile: File | null;
  removeExistingVideo?: boolean;
}

const MediaUploadSection: React.FC<MediaUploadSectionProps> = ({
  existingVideoUrl,
  onVideoUpload,
  onVideoRemove,
  onVideoUrlChange,
  videoFile,
  removeExistingVideo = false,
}) => {
  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 50 * 1024 * 1024) { // 50MB limit
        alert("Video file is too large (max 50MB)");
        return;
      }
      onVideoUpload(file);
    }
  };

  return (
    <div>
      {existingVideoUrl && !removeExistingVideo && (
        <div className="mb-4 p-3 border rounded-lg">
          <p className="text-sm font-medium mb-2">Current Video:</p>
          <div className="grid grid-cols-1 gap-4">
            <VideoPlayer 
              src={existingVideoUrl} 
              height={240} 
              className="rounded-lg overflow-hidden"
            />
            <Button 
              variant="outline" 
              type="button"
              onClick={onVideoRemove}
              className="flex items-center gap-2"
            >
              <Trash2 className="h-4 w-4" /> Remove Video
            </Button>
          </div>
        </div>
      )}
      
      {(removeExistingVideo || !existingVideoUrl) && (
        <div className="flex items-center justify-center w-full">
          <label
            htmlFor="video-upload"
            className="flex flex-col items-center justify-center w-full h-32 border-2 border-gray-300 border-dashed rounded-lg cursor-pointer bg-gray-50 hover:bg-gray-100"
          >
            {videoFile ? (
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <p className="mb-2 text-sm text-gray-500">
                  <span className="font-semibold">{videoFile.name}</span>
                </p>
                <p className="text-xs text-gray-500">
                  {(videoFile.size / (1024 * 1024)).toFixed(2)} MB
                </p>
                <Button 
                  type="button" 
                  variant="ghost" 
                  size="sm" 
                  className="mt-2"
                  onClick={() => onVideoUpload(null)}
                >
                  Remove
                </Button>
              </div>
            ) : (
              <div className="flex flex-col items-center justify-center pt-5 pb-6">
                <Upload className="w-8 h-8 mb-2 text-gray-500" />
                <p className="mb-2 text-sm text-gray-500">
                  <span className="font-semibold">Click to upload</span> or drag and drop
                </p>
                <p className="text-xs text-gray-500">
                  MP4, MOV, or other video formats (MAX. 50MB)
                </p>
              </div>
            )}
            <input
              id="video-upload"
              type="file"
              className="hidden"
              accept="video/*"
              onChange={handleVideoUpload}
            />
          </label>
        </div>
      )}
      <p className="text-sm text-gray-500 mt-2">
        Upload a template video to show creators what you're looking for
      </p>
    </div>
  );
};

export default MediaUploadSection;
