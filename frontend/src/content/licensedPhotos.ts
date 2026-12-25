/*
 * FOTOS QUE NÃO PODEM IR PARA O GIT
 * São do Freepik: a licença deixa mostrar no site, com crédito, mas não distribuir os arquivos.
 * scripts/licensed-photos.ts baixa cada uma para public/agency/licensed, que o Git ignora.
 */
const GALLERY = [
  "casal-fogueira",
  "glamping",
  "barraca-lua",
  "astronauta",
  "barracas-serra",
  "glamping-luzes",
];

const GUIDES = [
  "guia-caio-perdido",
  "guia-caio-animado",
  "guia-marina-curiosa",
  "guia-marina-animada",
  "guia-bia-tranquila",
  "guia-bia-animada",
];

export const LICENSED_PHOTOS = new Set([...GALLERY, ...GUIDES]);

// Só as da galeria têm miniatura
export const LICENSED_FILES = [
  ...[...LICENSED_PHOTOS].map((name) => `${name}.webp`),
  ...GALLERY.map((name) => `mini/${name}.webp`),
];
