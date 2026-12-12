export const CHAT_ENDPOINT =
  "https://ehwjvuhbimqakvzqbvvg.supabase.co/functions/v1/espejodemano-chat";

export const CHAT_ANON_KEY =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVod2p2dWhiaW1xYWt2enFidnZnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3Njg1MTk0MDEsImV4cCI6MjA4NDA5NTQwMX0.bU9VYNS6MGE-Dx4OrD45t6jb4AAtv3da_DLPFXNLnb4";

export const CHAT_DEFAULT_WELCOME =
  "¡Hola! Soy el Asesor Óptico y de Tocador IA de EspejoDeMano.com. Pregúntame qué aumento (5x, 10x, 15x o 20x) evitará mareos, qué temperatura LED (3000K/4500K/6000K) elegir o cuál es el mejor espejo para tu bolso, tocador o barbería.";

export const CHAT_STARTER_OPTIONS = [
  "¿Qué aumento (5x, 10x o 15x) elegir si tengo presbicia?",
  "Diferencia entre luz LED 3000K, 4500K y 6000K al maquillarse",
  "Mejor espejo de bolsillo con luz LED recargable",
  "¿Cómo elegir un espejo de mano grande para barbería?",
];
