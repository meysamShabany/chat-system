import React, { useState } from 'react';
import { useChatContext } from '@/context/ChatContext';
import { X, Upload } from 'lucide-react';
import toast from 'react-hot-toast';

interface CreateGroupModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CreateGroupModal: React.FC<CreateGroupModalProps> = ({ isOpen, onClose }) => {
  const { createGroup } = useChatContext();
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatar, setAvatar] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  if (!isOpen) return null;

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) {
        toast.error('حجم تصویر نباید بیشتر از ۲ مگابایت باشد');
        return;
      }
      setAvatar(file);
      const reader = new FileReader();
      reader.onloadend = () => {
        setPreviewUrl(reader.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast.error('نام گروه الزامی است');
      return;
    }

    setLoading(true);
    
    try {
      // در این نسخه ساده، فقط نام و توضیحات ارسال می‌شود
      // برای آپلود تصویر نیاز به API جداگانه است
      const newGroup = await createGroup(name.trim(), description.trim() || undefined);
      
      if (newGroup) {
        toast.success('گروه با موفقیت ایجاد شد');
        setName('');
        setDescription('');
        setAvatar(null);
        setPreviewUrl(null);
        onClose();
      }
    } catch (error) {
      // خطا در createGroup مدیریت شده
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-dark-950/80 backdrop-blur-sm p-4">
      <div className="bg-dark-900 border border-dark-800 rounded-lg shadow-2xl max-w-md w-full animate-fade-in">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-dark-800">
          <h2 className="text-lg font-semibold">ایجاد گروه جدید</h2>
          <button
            onClick={onClose}
            className="p-1 hover:bg-dark-800 rounded-lg transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-4">
          {/* Avatar Upload */}
          <div className="flex justify-center mb-4">
            <div className="relative">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt="Avatar preview"
                  className="w-24 h-24 rounded-full object-cover border-2 border-primary-500"
                />
              ) : (
                <div className="w-24 h-24 rounded-full bg-dark-800 flex items-center justify-center border-2 border-dashed border-dark-600">
                  <Upload className="w-8 h-8 text-dark-500" />
                </div>
              )}
              <input
                type="file"
                accept="image/*"
                onChange={handleAvatarChange}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
          </div>

          {/* Group Name */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1.5 text-dark-300">
              نام گروه <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="input-field w-full"
              placeholder="مثال: تیم توسعه"
              maxLength={50}
              required
              disabled={loading}
            />
          </div>

          {/* Description */}
          <div className="mb-4">
            <label className="block text-sm font-medium mb-1.5 text-dark-300">
              توضیحات (اختیاری)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="input-field w-full resize-none"
              placeholder="درباره گروه..."
              rows={3}
              maxLength={200}
              disabled={loading}
            />
          </div>

          {/* Buttons */}
          <div className="flex gap-2 mt-6">
            <button
              type="submit"
              disabled={loading || !name.trim()}
              className="btn-primary flex-1 py-2.5"
            >
              {loading ? 'در حال ایجاد...' : 'ایجاد گروه'}
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="btn-secondary flex-1 py-2.5"
            >
              انصراف
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateGroupModal;