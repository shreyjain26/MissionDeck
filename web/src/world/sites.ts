import data from '../../../data/out/sites.json'

export type Site = (typeof data)[number]

export const SITES: Site[] = data
