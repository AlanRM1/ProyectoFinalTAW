type Ctx = { value: unknown };

export const limpiar = ({ value }: Ctx) => (typeof value === 'string' ? value.trim() : value);
export const minusculas = ({ value }: Ctx) => (typeof value === 'string' ? value.trim().toLowerCase() : value);
export const mayusculas = ({ value }: Ctx) => (typeof value === 'string' ? value.trim().toUpperCase() : value);
/** Un texto opcional vacio ("") llega como undefined, para que @IsOptional lo ignore. */
export const opcional = ({ value }: Ctx) => (typeof value === 'string' ? value.trim() || undefined : value);
export const opcionalMayusculas = ({ value }: Ctx) =>
  typeof value === 'string' ? value.trim().toUpperCase() || undefined : value;
/** Los query params llegan como texto: "true" / "false" -> boolean. */
export const aBooleano = ({ value }: Ctx) =>
  value === 'true' || value === true ? true : value === 'false' || value === false ? false : value;
export const opcionalMinusculas = ({ value }: Ctx) =>
  typeof value === 'string' ? value.trim().toLowerCase() || undefined : value;
