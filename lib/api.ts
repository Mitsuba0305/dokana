

  } catch (error) {
    return handleApiError(error)
  }
}

export async function POST(req: Request) {
  try {
    const existing = await getCurrentUser()
    if (existing) return NextResponse.json({ user: existing })

    const profile = parseProfile(await readJson(req))
    if (!profile) return jsonError('名前（1〜20文字）とアイコン（絵文字）を選んでください', 400)

    const token = newSessionToken()
    const id = randomUUID()
    for (let attempt = 0; attempt < 5; attempt++) {
      const friendCode = newFriendCode()
      try {
        await db.insert(users).values({
          id,
          name: profile.name,
          avatar: profile.avatar,
          friendCode,
          tokenHash: hashToken(token),
        })
        await setSessionCookie(token)
        return NextResponse.json({ user: { id, ...profile, friendCode } }, { status: 201 })
      } catch (error) {
        if ((error as { code?: string }).code !== '23505') throw error
      }
    }
    return jsonError('アカウントを作成できませんでした', 500)
  } catch (error) {
    return handleApiError(error)
  }
}

export async function PATCH(req: Request) {
  try {
    const user = await requireUser()
    const profile = parseProfile(await readJson(req))
    if (!profile) return jsonError('名前（1〜20文字）とアイコン（絵文字）を選んでください', 400)
    await db.update(users).set(profile).where(eq(users.id, user.id))
    return NextResponse.json({ user: { ...user, ...profile } })
  } catch (error) {
    return handleApiError(error)
  }
}
