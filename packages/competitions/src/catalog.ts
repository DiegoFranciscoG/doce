import type { Region } from './types.ts'

export interface Entry {
  id: string
  name: string
  country: string
  region: Region
  /** Repository of openfootball and pattern of the file, where {y} is the season. */
  repo: string
  path: string
  /** Seasons that start and end in different years are written 2026-27. */
  split: boolean
  /** Second file with the final stages, when they are kept apart. */
  also?: string
}

const e = (id: string, name: string, country: string, region: Region, repo: string, path: string, split = true): Entry => ({ id, name, country, region, repo, path, split })

/** Every competition the program offers. The teams and matches are never written here: they come from the source. */
export const CATALOG: Entry[] = [
  e('uefa.cl', 'Liga de Campeones', 'Europa', 'UEFA', 'champions-league', '{y}/cl.txt'),
  e('uefa.el', 'Liga Europa', 'Europa', 'UEFA', 'champions-league', '{y}/el.txt'),
  e('uefa.conf', 'Liga Conferencia', 'Europa', 'UEFA', 'champions-league', '{y}/conf.txt'),
  e('es.1', 'Primera División', 'España', 'UEFA', 'espana', '{y}/1-liga.txt'),
  e('es.2', 'Segunda División', 'España', 'UEFA', 'espana', '{y}/2-liga2.txt'),
  e('eng.1', 'Premier League', 'Inglaterra', 'UEFA', 'england', '{y}/1-premierleague.txt'),
  e('eng.2', 'Championship', 'Inglaterra', 'UEFA', 'england', '{y}/2-championship.txt'),
  e('de.1', 'Bundesliga', 'Alemania', 'UEFA', 'deutschland', '{y}/1-bundesliga.txt'),
  e('de.2', '2. Bundesliga', 'Alemania', 'UEFA', 'deutschland', 'openliga/{y}_de.2.txt'),
  e('de.cup', 'Copa de Alemania', 'Alemania', 'UEFA', 'deutschland', 'openliga/{y}_de.cup.txt'),
  e('fr.1', 'Ligue 1', 'Francia', 'UEFA', 'europe', 'france/{y}_fr1.txt'),
  e('fr.2', 'Ligue 2', 'Francia', 'UEFA', 'europe', 'france/{y}_fr2.txt'),
  e('it.1', 'Serie A', 'Italia', 'UEFA', 'italy', '{y}/1-seriea.txt'),
  e('pt.1', 'Primeira Liga', 'Portugal', 'UEFA', 'europe', 'portugal/{y}_pt1.txt'),
  e('nl.1', 'Eredivisie', 'Países Bajos', 'UEFA', 'europe', 'netherlands/{y}_nl1.txt'),
  e('tr.1', 'Süper Lig', 'Turquía', 'UEFA', 'europe', 'turkey/{y}_tr1.txt'),
  e('sco.1', 'Premiership', 'Escocia', 'UEFA', 'europe', 'scotland/{y}_sco1.txt'),
  e('gr.1', 'Superliga', 'Grecia', 'UEFA', 'europe', 'greece/{y}_gr1.txt'),
  e('ch.1', 'Super League', 'Suiza', 'UEFA', 'europe', 'switzerland/{y}_ch1.txt'),
  e('cz.1', 'Primera División', 'Chequia', 'UEFA', 'europe', 'czech-republic/{y}_cz1.txt'),
  e('no.1', 'Eliteserien', 'Noruega', 'UEFA', 'europe', 'norway/{y}_no1.txt', false),
  e('se.1', 'Allsvenskan', 'Suecia', 'UEFA', 'europe', 'sweden/{y}_se1.txt', false),
  e('sud.lib', 'Copa Libertadores', 'Sudamérica', 'CONMEBOL', 'south-america', 'copa-libertadores/{y}_copal.txt', false),
  e('sud.sud', 'Copa Sudamericana', 'Sudamérica', 'CONMEBOL', 'south-america', 'copa-libertadores/{y}_copas.txt', false),
  e('ec.1', 'Liga Pro', 'Ecuador', 'CONMEBOL', 'south-america', 'ecuador/{y}_ec1.txt', false),
  e('ar.1', 'Primera División', 'Argentina', 'CONMEBOL', 'south-america', 'argentina/{y}_ar1.txt', false),
  e('br.1', 'Série A', 'Brasil', 'CONMEBOL', 'south-america', 'brazil/{y}_br1.txt', false),
  e('co.1', 'Primera A', 'Colombia', 'CONMEBOL', 'south-america', 'colombia/{y}_co1.txt', false),
  e('py.1', 'Primera División', 'Paraguay', 'CONMEBOL', 'south-america', 'paraguay/{y}_py1.txt', false),
  e('us.1', 'MLS', 'Estados Unidos', 'CONCACAF', 'world', 'north-america/major-league-soccer/{y}_mls.txt', false),
  e('concacaf.cl', 'Copa de Campeones', 'Concacaf', 'CONCACAF', 'world', 'north-america/champions-league/{y}_concacafcl.txt', false),
  e('jp.1', 'J1 League', 'Japón', 'AFC', 'world', 'asia/japan/{y}_jp1.txt', false),
  { ...e('world', 'Copa del Mundo', 'Selecciones', 'Mundial', 'worldcup', '2026--canada-usa-mexico/cup.txt', false), also: '2026--canada-usa-mexico/cup_finals.txt' },
]
