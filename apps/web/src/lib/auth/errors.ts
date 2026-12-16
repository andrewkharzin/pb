export function mapAuthError(message: string) {
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid login credentials")) {
    return "Неверный email или пароль.";
  }

  if (normalized.includes("email not confirmed")) {
    return "Подтвердите email по ссылке из письма и попробуйте снова.";
  }

  if (
    normalized.includes("user already registered") ||
    normalized.includes("already registered")
  ) {
    return "Аккаунт с таким email уже существует. Войдите или восстановите пароль.";
  }

  if (normalized.includes("password should be at least")) {
    return "Пароль слишком короткий. Используйте минимум 8 символов.";
  }

  if (normalized.includes("rate limit")) {
    return "Слишком много попыток. Подождите минуту и попробуйте снова.";
  }

  if (normalized.includes("signups not allowed")) {
    return "Регистрация временно закрыта.";
  }

  return "Не удалось выполнить действие. Попробуйте ещё раз.";
}
