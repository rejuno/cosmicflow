/*
 * O QUE SE LIGA E DESLIGA SEM MEXER NO CÓDIGO (docs/usar-na-sua-empresa.md)
 * Só "off" desliga: sem a variável, tudo continua como na Trilha Celeste.
 */
const isOn = (name: string) => process.env[name]?.trim().toLowerCase() !== "off";

/** Entrar sem cadastro, em uma cópia dos dados de exemplo */
export const hasDemo = () => isOn("DEMO");

/** A equipe inventada e as noites que se renovam sozinhas */
export const hasSampleData = () => isOn("SAMPLE_DATA");
