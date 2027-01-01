// Made by api/schema.py from the Pydantic models. Don't edit: run `pnpm gen:api`.

export type Destination = {
  id: string
  kind: "body" | "site" | "star" | "exoplanet" | "viewpoint"
  group: string
  name: string
  fact: string
  arrival_km: [number, number, number]
  look_at_km: [number, number, number]
  radius_km: number | null
  constellation: string | null
}

export type Health = {
  status: "ok"
}

export type Mission = {
  id: string
  title: string
  site: Site
  start: number
  duration: number
  landing: number
  landed_call: number
  audio: string
  speakers: Record<string, Speaker>
}

export type SearchResult = {
  mission: string
  mission_title: string
  site: string
  time: number
  mission_time: number
  speaker_name: string
  snippet: string
}

export type Site = {
  id: string
  name: string
  mission: string
  date: string
  lat: number
  lon: number
  description: string
}

export type Speaker = {
  name: string
  role: string
  side: "crew" | "ground"
}

export type Utterance = {
  time: number
  speaker: string
  text: string
}
