import React, { useState, useRef, useEffect } from 'react';
import { useChatContext } from '@/context/ChatContext';
import { useFileUpload } from '@/hooks/useFileUpload';
import { Send, Image, Paperclip, X, Loader2 } from 'lucide-react';
import toast from 'react-hot-toast';

const MessageInput: React.FC = () => {
  const { sendMessage, sendTypingStatus, addMessage } = useChatContext();
  const { uploading, progress, uploadImage, uploadFile } = useFileUpload();
  
  const [message, setMessage] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  
  const imageInputRef = useRef<HTMLInputElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

  useEffect(() => {
    if (selectedFile) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(selectedFile);
    } else {
      setPreviewUrl(null);
    }
  }, [selectedFile]);

  const handleTyping = (value: string) => {
    setMessage(value);

    if (!isTyping && value.length > 0) {
      setIsTyping(true);
      sendTypingStatus(true);
    }

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    typingTimeoutRef.current = setTimeout(() => {
      setIsTyping(false);
      sendTypingStatus(false);
    }, 1000);
  };

  const handleSendMessage = async () => {
    if (uploading) return;

    // Send file if selected
    if (selectedFile) {
      try {
        const isImage = selectedFile.type.startsWith('image/');
        const uploadedMessage = isImage
          ? await uploadImage(selectedFile, message)
          : await uploadFile(selectedFile, message);
        
        addMessage(uploadedMessage);
        setSelectedFile(null);
        setMessage('');
      } catch (error) {
        // Error already handled in useFileUpload
      }
      return;
    }

    // Send text message
    if (message.trim()) {
      sendMessage(message.trim());
      setMessage('');
      sendTypingStatus(false);
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('حجم فایل نباید بیشتر از 10 مگابایت باشد');
        return;
      }
      setSelectedFile(file);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 10 * 1024 * 1024) {
        toast.error('حجم فایل نباید بیشتر از 10 مگابایت باشد');
        return;
      }
      setSelectedFile(file);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setPreviewUrl(null);
    if (imageInputRef.current) imageInputRef.current.value = '';
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="bg-dark-900 border-t border-dark-800 p-2 sm:p-3 md:p-4">
      {/* File Preview */}
      {selectedFile && (
        <div className="mb-2 sm:mb-3 p-2 sm:p-3 bg-dark-800 rounded-lg flex items-center gap-2 sm:gap-3">
          {previewUrl && selectedFile.type.startsWith('image/') ? (
            <img
              src={previewUrl}
              alt="Preview"
              className="w-12 h-12 sm:w-16 sm:h-16 object-cover rounded flex-shrink-0"
            />
          ) : (
            <div className="w-12 h-12 sm:w-16 sm:h-16 bg-dark-700 rounded flex items-center justify-center text-xl sm:text-2xl flex-shrink-0">
              📎
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs sm:text-sm font-medium truncate">{selectedFile.name}</p>
            <p className="text-xs text-dark-400">
              {(selectedFile.size / 1024).toFixed(2)} KB
            </p>
          </div>
          <button
            onClick={clearFile}
            className="p-1.5 sm:p-2 hover:bg-dark-700 rounded-lg transition flex-shrink-0 touch-manipulation"
            disabled={uploading}
            aria-label="Remove file"
          >
            <X className="w-4 h-4 sm:w-5 sm:h-5 text-dark-400" />
          </button>
        </div>
      )}

      {/* Upload Progress */}
      {uploading && (
        <div className="mb-2 sm:mb-3">
          <div className="flex items-center justify-between text-xs sm:text-sm mb-1">
            <span className="text-dark-400">در حال آپلود...</span>
            <span className="text-primary-400">{progress}%</span>
          </div>
          <div className="h-1.5 sm:h-2 bg-dark-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-primary-500 to-primary-600 transition-all duration-300"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      )}

      {/* Input Area */}
      <div className="flex items-end gap-1.5 sm:gap-2">
        {/* File Buttons */}
        <div className="flex gap-1 sm:gap-2 flex-shrink-0">
          <input
            ref={imageInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageSelect}
            className="hidden"
            disabled={uploading}
          />
          <button
            onClick={() => imageInputRef.current?.click()}
            className="btn-secondary p-2 sm:p-2.5 md:p-3 touch-manipulation"
            disabled={uploading}
            title="ارسال تصویر"
            aria-label="Upload image"
          >
            <Image className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.doc,.docx,.xls,.xlsx,.txt,.zip,.rar"
            onChange={handleFileSelect}
            className="hidden"
            disabled={uploading}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="btn-secondary p-2 sm:p-2.5 md:p-3 touch-manipulation"
            disabled={uploading}
            title="ارسال فایل"
            aria-label="Upload file"
          >
            <Paperclip className="w-4 h-4 sm:w-5 sm:h-5" />
          </button>
        </div>

        {/* Message Input */}
        <textarea
          value={message}
          onChange={(e) => handleTyping(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={selectedFile ? 'توضیحات (اختیاری)' : 'پیام خود را بنویسید...'}
          className="input-field flex-1 resize-none text-sm py-2 sm:py-2.5"
          rows={1}
          disabled={uploading}
          style={{
            minHeight: '40px',
            maxHeight: '120px'
          }}
        />

        {/* Send Button */}
        <button
          onClick={handleSendMessage}
          disabled={uploading || (!message.trim() && !selectedFile)}
          className="btn-primary p-2 sm:p-2.5 md:p-3 flex items-center justify-center flex-shrink-0 touch-manipulation"
          aria-label="Send message"
        >
          {uploading ? (
            <Loader2 className="w-4 h-4 sm:w-5 sm:h-5 animate-spin" />
          ) : (
            <Send className="w-4 h-4 sm:w-5 sm:h-5" />
          )}
        </button>
      </div>

      {/* Tips */}
      <p className="text-xs text-dark-500 mt-1.5 sm:mt-2 text-center hidden sm:block">
        Enter برای ارسال • Shift + Enter برای خط جدید
      </p>
    </div>
  );
};

export default MessageInput;