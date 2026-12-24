import { useAppModal } from '../../context/AppModalContext';
import { GlassModal } from '../ui/GlassModal';
import { LoginForm } from './LoginForm';
import { RegisterForm } from './RegisterForm';
import { ForgotPasswordForm } from './ForgotPasswordForm';

interface AuthModalProps {
  onAuthenticated: () => void;
}

export function AuthModal({ onAuthenticated }: AuthModalProps) {
  const { authOpen, authMode, resetToken, closeAuth } = useAppModal();

  const titles = {
    login: 'Вход в личный кабинет',
    register: 'Регистрация в Siims',
    forgot: 'Восстановление пароля',
    reset: 'Новый пароль',
  };

  const handleSuccess = () => {
    closeAuth();
    onAuthenticated();
  };

  return (
    <GlassModal open={authOpen} onClose={closeAuth} title={titles[authMode]} maxWidthClass="max-w-md">
      {authMode === 'login' && <LoginForm onSuccess={handleSuccess} />}
      {authMode === 'register' && <RegisterForm onSuccess={handleSuccess} />}
      {(authMode === 'forgot' || authMode === 'reset') && (
        <ForgotPasswordForm mode={authMode} resetToken={resetToken} />
      )}
    </GlassModal>
  );
}
