import { createClient } from './server'
import { SupabaseService } from './services'

export async function getServerService(): Promise<SupabaseService> {
  const client = await createClient()
  // One instance per call: a shared singleton would let concurrent requests swap each other's session.
  const service = new SupabaseService()
  service.client = client
  return service
}
