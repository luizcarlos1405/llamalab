// The places of the agenda's and the Radar's city filter (the team's four, 03/12/2026):
// Dourados, Campo Grande, the rest of Mato Grosso do Sul ("Interior do MS") and anywhere else
// ("Nacional"). An event's comes from its city (regionOf()); a news item has its own field.

import { slugify } from './util.js';

// The 79 municipalities of Mato Grosso do Sul (IBGE), the agenda's city box suggests them.
export const MS_CITIES = ['Água Clara', 'Alcinópolis', 'Amambai', 'Anastácio', 'Anaurilândia', 'Angélica', 'Antônio João', 'Aparecida do Taboado', 'Aquidauana', 'Aral Moreira', 'Bandeirantes', 'Bataguassu', 'Batayporã', 'Bela Vista', 'Bodoquena', 'Bonito', 'Brasilândia', 'Caarapó', 'Camapuã', 'Campo Grande', 'Caracol', 'Cassilândia', 'Chapadão do Sul', 'Corguinho', 'Coronel Sapucaia', 'Corumbá', 'Costa Rica', 'Coxim', 'Deodápolis', 'Dois Irmãos do Buriti', 'Douradina', 'Dourados', 'Eldorado', 'Fátima do Sul', 'Figueirão', 'Glória de Dourados', 'Guia Lopes da Laguna', 'Iguatemi', 'Inocência', 'Itaporã', 'Itaquiraí', 'Ivinhema', 'Japorã', 'Jaraguari', 'Jardim', 'Jateí', 'Juti', 'Ladário', 'Laguna Carapã', 'Maracaju', 'Miranda', 'Mundo Novo', 'Naviraí', 'Nioaque', 'Nova Alvorada do Sul', 'Nova Andradina', 'Novo Horizonte do Sul', 'Paraíso das Águas', 'Paranaíba', 'Paranhos', 'Pedro Gomes', 'Ponta Porã', 'Porto Murtinho', 'Ribas do Rio Pardo', 'Rio Brilhante', 'Rio Negro', 'Rio Verde de Mato Grosso', 'Rochedo', 'Santa Rita do Pardo', 'São Gabriel do Oeste', 'Selvíria', 'Sete Quedas', 'Sidrolândia', 'Sonora', 'Tacuru', 'Taquarussu', 'Terenos', 'Três Lagoas', 'Vicentina'];
const MS_KEYS = new Set(MS_CITIES.map((c) => slugify(c)));

// In the filters' order, as [key, name]. The key is what a news item stores.
export const REGIONS = [['dourados', 'Dourados'], ['campo-grande', 'Campo Grande'], ['interior-do-ms', 'Interior do MS'], ['nacional', 'Nacional']];
export const REGION_NAME = Object.fromEntries(REGIONS);

// Where an event's city goes. Accents, capitals and a trailing "MS" ("Ponta Porã - MS") don't
// matter; no city is Dourados, as everywhere else on the site.
export function regionOf(city) {
  const name = String(city || '').replace(/[\s,/–—-]+(ms|mato grosso do sul)\.?$/i, '').trim();
  const k = name ? slugify(name) : 'dourados';
  if (k === 'dourados' || k === 'campo-grande') return k;
  return MS_KEYS.has(k) ? 'interior-do-ms' : 'nacional';
}

// The admin's line under the city box, for the two that aren't a city's own name.
export const REGION_WHY = { 'interior-do-ms': 'Toda cidade do MS fora Dourados e Campo Grande.', nacional: 'Cidade de fora do MS.' };
