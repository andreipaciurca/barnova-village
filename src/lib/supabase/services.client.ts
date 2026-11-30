import { createClient } from './client'
import { SupabaseService } from './services'

export function getBrowserService(): SupabaseService {
  const client = createClient()
  // One instance per call: a shared singleton would let concurrent requests swap each other's session.
  const service = new SupabaseService()
  service.client = client
  return service
}
