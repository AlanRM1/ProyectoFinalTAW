export enum NivelFortaleza {
  DEBIL = 'DEBIL',
  INTERMEDIA = 'INTERMEDIA',
  FUERTE = 'FUERTE',
}

const COMUNES = [
  '12345678', '123456789', '1234567890', 'password', 'contrasena', 'contraseña',
  'qwertyui', 'qwerty123', 'abc12345', 'admin123', 'papeleria', '11111111',
];

export interface ResultadoFortaleza {
  nivel: NivelFortaleza;
  puntaje: number; // 0 a 6
  sugerencias: string[];
}

/**
 * Puntaje = tipos de caracter (minuscula, mayuscula, numero, simbolo) + 1 si largo>=8 + 1 si largo>=12.
 *  - DEBIL:      largo < 8, contraseña comun, un solo caracter repetido, o puntaje <= 3
 *  - INTERMEDIA: puntaje 4 o 5
 *  - FUERTE:     puntaje 6 (4 tipos de caracter y largo >= 12)
 * El front debe usar las mismas reglas para mostrar el medidor.
 */
export function evaluarFortaleza(password: string): ResultadoFortaleza {
  const sugerencias: string[] = [];
  const tiene = {
    minuscula: /[a-z]/.test(password),
    mayuscula: /[A-Z]/.test(password),
    numero: /\d/.test(password),
    simbolo: /[^A-Za-z0-9]/.test(password),
  };
  const tipos = Object.values(tiene).filter(Boolean).length;
  const puntaje = tipos + (password.length >= 8 ? 1 : 0) + (password.length >= 12 ? 1 : 0);

  if (password.length < 8) sugerencias.push('Usa al menos 8 caracteres');
  if (password.length >= 8 && password.length < 12) sugerencias.push('Con 12 o más caracteres es más segura');
  if (!tiene.minuscula) sugerencias.push('Agrega letras minúsculas');
  if (!tiene.mayuscula) sugerencias.push('Agrega letras mayúsculas');
  if (!tiene.numero) sugerencias.push('Agrega números');
  if (!tiene.simbolo) sugerencias.push('Agrega símbolos (por ejemplo # ! $ %)');

  const esComun = COMUNES.includes(password.toLowerCase());
  const repetida = /^(.)\1+$/.test(password);
  if (esComun || repetida) sugerencias.unshift('Es una contraseña demasiado común o predecible');

  let nivel: NivelFortaleza;
  if (password.length < 8 || esComun || repetida || puntaje <= 3) nivel = NivelFortaleza.DEBIL;
  else if (puntaje <= 5) nivel = NivelFortaleza.INTERMEDIA;
  else nivel = NivelFortaleza.FUERTE;

  return { nivel, puntaje, sugerencias: nivel === NivelFortaleza.FUERTE ? [] : sugerencias };
}
