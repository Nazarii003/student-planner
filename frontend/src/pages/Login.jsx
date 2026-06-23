import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth } from '../firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { Sparkles, Settings, Pencil, Trash2, Flame, FileText, Check, X, Search, GraduationCap, Clock, Bot } from 'lucide-react';

export default function Login() {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  
  // Стан для відображення пароля
  const [showPassword, setShowPassword] = useState(false);
  
  // Стан для відстеження, чи користувач вже клікав/виходив з поля (втрата фокусу)
  const [touched, setTouched] = useState({
    email: false,
    password: false,
    confirmPassword: false
  });

  const [errors, setErrors] = useState({});
  const [globalError, setGlobalError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const navigate = useNavigate();

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)[A-Za-z\d]{8,}$/;

  // Валідація (працює завжди, АЛЕ помилки показуємо тільки для реєстрації)
  useEffect(() => {
    const newErrors = {};

    // Перевіряємо суворі правила ТІЛЬКИ якщо це режим реєстрації (!isLogin)
    if (!isLogin) {
      if (email && !emailRegex.test(email)) {
        newErrors.email = 'Введіть коректну email адресу';
      }
      if (password && !passwordRegex.test(password)) {
        newErrors.password = 'Мінімум 8 символів, має містити літери та цифри';
      }
      if (confirmPassword && password !== confirmPassword) {
        newErrors.confirmPassword = 'Паролі не співпадають';
      }
    }

    setErrors(newErrors);
  }, [email, password, confirmPassword, isLogin]);

  // Обробник втрати фокусу поля
  const handleBlur = (field) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGlobalError('');

    // Якщо реєстрація і є помилки валідації — блокуємо відправку
    if (!isLogin && Object.keys(errors).length > 0) {
      // Позначаємо всі поля як "touched", щоб підсвітити їх червоним
      setTouched({ email: true, password: true, confirmPassword: true });
      setGlobalError('Будь ласка, виправте помилки у формі перед продовженням.');
      return;
    }

    setIsLoading(true);

    try {
      let userCredential;
      if (isLogin) {
        // Логін: Firebase сам перевірить, чи правильний старий/простий пароль
        userCredential = await signInWithEmailAndPassword(auth, email, password);
      } else {
        // Реєстрація: створюємо нового користувача
        userCredential = await createUserWithEmailAndPassword(auth, email, password);
      }
      
      const user = userCredential.user;
      const token = await user.getIdToken();
      localStorage.setItem('token', token);
      navigate('/');
      
    } catch (err) {
      console.error(err);
      let errorMessage = "Сталася помилка. Спробуйте ще раз.";
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/user-not-found' || err.code === 'auth/wrong-password') {
        errorMessage = "Невірна пошта або пароль.";
      } else if (err.code === 'auth/email-already-in-use') {
        errorMessage = "Користувач з такою поштою вже існує.";
      } else if (err.code === 'auth/too-many-requests') {
        errorMessage = "Забагато невдалих спроб. Зачекайте хвилинку.";
      }
      setGlobalError(errorMessage);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleMode = () => {
    setIsLogin(!isLogin);
    setGlobalError('');
    setErrors({});
    setConfirmPassword('');
    // Скидаємо стан фокусу при перемиканні між режимами
    setTouched({ email: false, password: false, confirmPassword: false });
  };

  return (
    <div className="min-h-screen flex items-center justify-center relative overflow-hidden">
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-[#DEFF9A]/5 rounded-full blur-[100px] z-0"></div>
      
      <div className="bg-[#1a1a1a] border border-gray-800 p-10 rounded-3xl shadow-2xl w-full max-w-md relative z-10">
        <div className="text-center mb-8">
          <div className="w-16 h-16 bg-[#DEFF9A] text-black text-3xl flex items-center justify-center rounded-2xl font-bold mx-auto mb-4 shadow-lg shadow-[#DEFF9A]/20">
            ✓
          </div>
          <h1 className="text-3xl font-bold text-white mb-2">
            {isLogin ? 'З поверненням!' : 'Створити акаунт'}
          </h1>
          <p className="text-gray-400">
            {isLogin ? 'Увійдіть, щоб продовжити планування' : 'Почніть ефективно керувати своїм часом'}
          </p>
        </div>

        {globalError && (
          <div className="bg-red-500/10 border border-red-500/50 text-red-400 p-3 rounded-xl mb-6 text-sm text-center">
            {globalError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          {/* EMAIL */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Email</label>
            <input 
              type="email" 
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => handleBlur('email')}
              className={`w-full bg-[#121212] border ${touched.email && errors.email ? 'border-red-500 focus:border-red-500' : 'border-gray-800 focus:border-[#DEFF9A]'} text-white rounded-xl px-4 py-3 focus:outline-none transition-colors`}
              required 
            />
            {touched.email && errors.email && <p className="text-red-400 text-xs mt-1.5 ml-1">{errors.email}</p>}
          </div>

          {/* ПАРОЛЬ */}
          <div>
            <label className="block text-sm font-medium text-gray-400 mb-1.5">Пароль</label>
            <div className="relative">
              <input 
                type={showPassword ? "text" : "password"} 
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onBlur={() => handleBlur('password')}
                className={`w-full bg-[#121212] border ${touched.password && errors.password ? 'border-red-500 focus:border-red-500' : 'border-gray-800 focus:border-[#DEFF9A]'} text-white rounded-xl px-4 py-3 pr-12 focus:outline-none transition-colors`}
                required 
              />
              <button 
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-white transition-colors p-1"
                tabIndex="-1" // Щоб кнопка не фокусувалась при натисканні Tab
              >
                {showPassword ? (
                  // Іконка закритого ока
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88" />
                  </svg>
                ) : (
                  // Іконка відкритого ока
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-5 h-5">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                )}
              </button>
            </div>
            {touched.password && errors.password && <p className="text-red-400 text-xs mt-1.5 ml-1">{errors.password}</p>}
          </div>

          {/* ПІДТВЕРДЖЕННЯ ПАРОЛЯ (тільки для реєстрації) */}
          {!isLogin && (
            <div>
              <label className="block text-sm font-medium text-gray-400 mb-1.5">Підтвердіть пароль</label>
              <div className="relative">
                <input 
                  type={showPassword ? "text" : "password"} 
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  className={`w-full bg-[#121212] border ${touched.confirmPassword && errors.confirmPassword ? 'border-red-500 focus:border-red-500' : 'border-gray-800 focus:border-[#DEFF9A]'} text-white rounded-xl px-4 py-3 focus:outline-none transition-colors`}
                  required={!isLogin} 
                />
              </div>
              {touched.confirmPassword && errors.confirmPassword && <p className="text-red-400 text-xs mt-1.5 ml-1">{errors.confirmPassword}</p>}
            </div>
          )}

          <button 
            type="submit" 
            disabled={isLoading}
            className="w-full bg-[#DEFF9A] text-black font-bold text-lg rounded-xl px-4 py-3 hover:bg-[#c5e683] transition-colors disabled:opacity-50 mt-2"
          >
            {isLoading ? 'Зачекайте...' : (isLogin ? 'Увійти' : 'Зареєструватися')}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={toggleMode}
            className="text-gray-400 hover:text-white transition-colors text-sm"
          >
            {isLogin ? 'Немає акаунту? Створити зараз' : 'Вже маєте акаунт? Увійти'}
          </button>
        </div>
      </div>
    </div>
  );
}