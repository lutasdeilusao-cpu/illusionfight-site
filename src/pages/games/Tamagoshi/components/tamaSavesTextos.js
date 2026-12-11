const textos = {
  pt: {
    menu: 'Partidas salvas', close: 'Fechar', loading: 'Carregando partidas…',
    loadError: 'Não foi possível consultar os slots da conta.', loginError: 'Confira o e-mail e a senha e tente novamente.',
    signOutError: 'Não foi possível sair da conta.', slotError: 'Não foi possível abrir esta partida.',
    loginPrompt: 'Entre com sua conta LDI para jogar a mesma partida no portal e no app.',
    email: 'E-mail', password: 'Senha', signIn: 'Entrar', retry: 'Tentar novamente', slot: 'Slot {slot}',
    empty: 'Vazio', importGuest: 'Copiar partida de visitante para este slot', guest: 'Jogar como visitante',
    signOut: 'Sair da conta', syncError: 'A partida está salva neste aparelho. A sincronização será retomada.',
    conflict: 'Outro aparelho atualizou este slot. Sua cópia local foi preservada.',
  },
  en: {
    menu: 'Saved games', close: 'Close', loading: 'Loading saves…',
    loadError: 'Your account slots could not be loaded.', loginError: 'Check your email and password and try again.',
    signOutError: 'Could not sign out.', slotError: 'This save could not be opened.',
    loginPrompt: 'Sign in to your LDI account to play the same save on the portal and in the app.',
    email: 'Email', password: 'Password', signIn: 'Sign in', retry: 'Try again', slot: 'Slot {slot}',
    empty: 'Empty', importGuest: 'Copy guest save to this slot', guest: 'Play as guest',
    signOut: 'Sign out', syncError: 'Your game is saved on this device. Sync will resume.',
    conflict: 'Another device updated this slot. Your local copy was kept.',
  },
  es: {
    menu: 'Partidas guardadas', close: 'Cerrar', loading: 'Cargando partidas…',
    loadError: 'No se pudieron consultar las ranuras de la cuenta.', loginError: 'Comprueba tu correo y contraseña e inténtalo de nuevo.',
    signOutError: 'No se pudo cerrar sesión.', slotError: 'No se pudo abrir esta partida.',
    loginPrompt: 'Entra con tu cuenta de LDI para jugar la misma partida en el portal y en la app.',
    email: 'Correo', password: 'Contraseña', signIn: 'Entrar', retry: 'Reintentar', slot: 'Ranura {slot}',
    empty: 'Vacía', importGuest: 'Copiar partida de invitado a esta ranura', guest: 'Jugar como invitado',
    signOut: 'Cerrar sesión', syncError: 'La partida está guardada en este dispositivo. La sincronización se reanudará.',
    conflict: 'Otro dispositivo actualizó esta ranura. Se conservó tu copia local.',
  },
}

export function textoSavesTama(locale, chave, vars = {}) {
  const idioma = String(locale || '').slice(0, 2)
  return (textos[idioma]?.[chave] ?? textos.en[chave] ?? '')
    .replace(/\{(\w+)\}/g, (original, nome) => vars[nome] ?? original)
}

export function rotuloSavesTama(locale) {
  return textoSavesTama(locale, 'menu')
}
