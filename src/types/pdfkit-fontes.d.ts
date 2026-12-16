// Tipos do que o pdfkit 0.21 exporta e o @types/pdfkit ainda não descreve.
declare module 'pdfkit/standard-fonts/*' {
  const fonte: { name: string } & Record<string, unknown>;
  export default fonte;
}
declare module 'pdfkit' {
  export function registerStdFonts(...fontes: Array<{ name: string } & Record<string, unknown>>): void;
}
