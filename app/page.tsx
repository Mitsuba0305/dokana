import { DokanaApp } from '@/components/dokana/dokana-app'
import { Onboarding } from '@/components/dokana/onboarding'
import { getCurrentUser } from '@/lib/session'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const me = await getCurrentUser()
  if (!me) return <Onboarding />
  return <DokanaApp me={me} />
}
