import React, { useState } from 'react';
import { Mail, Lock, MessageCircle, Eye, EyeOff } from 'lucide-react';
import { useAuthContext } from '@/context/AuthContext';
import LoadingModal from '@/components/Layout/LoadingModal';

const LoginForm: React.FC = () => {
  const { login } = useAuthContext();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    
    const success = await login({ email, password });
    
    // Only reset form if login was successful
    if (success) {
      setEmail('');
      setPassword('');
    }
    
    setLoading(false);
  };

  return (
    <>
      <LoadingModal isOpen={loading} message="در حال ورود..." />
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950 p-2 sm:p-4 md:p-6">
        <div className="w-full max-w-md mx-auto">
        {/* Logo & Title */}
        <div className="text-center mb-4 sm:mb-6 md:mb-8 animate-fade-in">
          <div className="inline-flex items-center justify-center w-16 h-16 sm:w-20 sm:h-20 md:w-20 md:h-20 bg-gradient-to-br from-primary-500 to-primary-700 rounded-xl sm:rounded-2xl mb-3 sm:mb-4 shadow-xl">
            <MessageCircle className="w-8 h-8 sm:w-10 sm:h-10 md:w-10 md:h-10 text-white" />
          </div>
          <h1 className="text-2xl sm:text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary-400 to-primary-600 bg-clip-text text-transparent px-2">
            Team Chat
          </h1>
          <p className="text-dark-400 mt-1 sm:mt-2 text-sm px-2">سیستم چت تیمی PLND</p>
        </div>

        {/* Login Card */}
        <div className="card p-4 sm:p-6 md:p-8 animate-slide-up">
          <h2 className="text-xl sm:text-2xl font-bold mb-4 sm:mb-5 md:mb-6 text-center">ورود به سیستم</h2>

          <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-5">
            {/* Email Input */}
            <div>
              <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2 text-dark-300">
                ایمیل
              </label>
              <div className="relative">
                <Mail className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-dark-400 z-10" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="input-field pr-9 sm:pr-11 text-sm py-2 sm:py-2.5"
                  placeholder="example@plnd.ir"
                  required
                  disabled={loading}
                  style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}
                />
              </div>
            </div>

            {/* Password Input */}
            <div>
              <label className="block text-xs sm:text-sm font-medium mb-1.5 sm:mb-2 text-dark-300">
                رمز عبور
              </label>
              <div className="relative">
                <Lock className="absolute right-2.5 sm:right-3 top-1/2 -translate-y-1/2 w-4 h-4 sm:w-5 sm:h-5 text-dark-400 z-10" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="input-field pr-9 sm:pr-11 pl-9 sm:pl-11 text-sm py-2 sm:py-2.5"
                  placeholder="••••••••"
                  required
                  disabled={loading}
                  style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif' }}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute left-2 sm:left-3 top-1/2 -translate-y-1/2 p-1 hover:bg-dark-700 rounded transition-colors touch-manipulation"
                  disabled={loading}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4 sm:w-5 sm:h-5 text-dark-400" />
                  ) : (
                    <Eye className="w-4 h-4 sm:w-5 sm:h-5 text-dark-400" />
                  )}
                </button>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full text-base sm:text-lg py-2.5 sm:py-3 flex items-center justify-center gap-2 shadow-lg touch-manipulation"
            >
              <span>ورود</span>
            </button>
          </form>

          {/* Info */}
          <div className="mt-4 sm:mt-5 md:mt-6 text-center">
            <p className="text-xs sm:text-sm text-dark-400 px-2">
              برای دریافت اطلاعات ورود با مدیر سیستم تماس بگیرید
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-4 sm:mt-5 md:mt-6 text-dark-500 text-xs sm:text-sm px-2">
          <p>© 2025 PLND. All rights reserved.</p>
        </div>
        </div>
      </div>
    </>
  );
};

export default LoginForm;