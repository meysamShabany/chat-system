import { useState } from 'react';
import { messagesAPI } from '@/services/api';
import toast from 'react-hot-toast';

export const useFileUpload = () => {
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);

  const uploadImage = async (file: File, caption?: string) => {
    try {
      setUploading(true);
      setProgress(0);

      // Simulate progress (در واقعیت باید از axios progress استفاده کرد)
      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const message = await messagesAPI.uploadImage(file, caption);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      toast.success('تصویر با موفقیت ارسال شد');
      return message;
    } catch (error: any) {
      console.error('Image upload failed:', error);
      toast.error(error.response?.data?.detail || 'خطا در ارسال تصویر');
      throw error;
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  const uploadFile = async (file: File, caption?: string) => {
    try {
      setUploading(true);
      setProgress(0);

      const progressInterval = setInterval(() => {
        setProgress((prev) => Math.min(prev + 10, 90));
      }, 200);

      const message = await messagesAPI.uploadFile(file, caption);
      
      clearInterval(progressInterval);
      setProgress(100);
      
      toast.success('فایل با موفقیت ارسال شد');
      return message;
    } catch (error: any) {
      console.error('File upload failed:', error);
      toast.error(error.response?.data?.detail || 'خطا در ارسال فایل');
      throw error;
    } finally {
      setUploading(false);
      setTimeout(() => setProgress(0), 1000);
    }
  };

  return {
    uploading,
    progress,
    uploadImage,
    uploadFile,
  };
};