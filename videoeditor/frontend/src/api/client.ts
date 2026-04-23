import axios from 'axios'
import { BuildRequest, RenderFromProjectRequest } from '../types'

const api = axios.create({ baseURL: '/api' })

export const getSettings = () =>
  api.get('/settings').then(r => r.data)

export const saveSettings = (payload: {
  capcut_drafts_path: string
  elevenlabs_api_key?: string
}) => api.post('/settings', payload).then(r => r.data)

export const uploadImage = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload/image', form).then(r => r.data)
}

export const uploadAudio = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload/audio', form).then(r => r.data)
}

export const uploadSrt = (file: File) => {
  const form = new FormData()
  form.append('file', file)
  return api.post('/upload/srt', form).then(r => r.data)
}

export const buildProject = (request: BuildRequest) =>
  api.post('/build', request).then(r => r.data)

export const getProject = (topicSlug: string) =>
  api.get(`/projects/${topicSlug}`).then(r => r.data)

export const renderFromProject = (request: RenderFromProjectRequest) =>
  api.post('/render/from-project', request).then(r => r.data)

export const healthCheck = () =>
  api.get('/health').then(r => r.data)

// ── ElevenLabs TTS ──
export const getVoices = () =>
  api.get('/tts/voices').then(r => r.data)

export interface TtsRequest {
  text: string
  voice_id: string
  model_id?: string
  stability?: number
  similarity_boost?: number
  style?: number
  use_speaker_boost?: boolean
}

export const generateTts = (req: TtsRequest) =>
  api.post('/tts/generate', req).then(r => r.data)
