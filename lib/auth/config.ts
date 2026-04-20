import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { db, users } from '@/lib/db'
import { eq } from 'drizzle-orm'

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Credentials({
      name: 'credentials',
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.username || !credentials?.password) {
          return null
        }

        const user = db.select().from(users).where(eq(users.username, credentials.username as string)).get()

        if (!user || !user.isActive) {
          return null
        }

        const isValid = await bcrypt.compare(credentials.password as string, user.password)

        if (!isValid) {
          return null
        }

        return {
          id: user.id,
          username: user.username,
          displayName: user.displayName,
          role: user.role,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        const u = user as unknown as { id: string; username: string; displayName: string; role: string }
        token.id = u.id
        token.username = u.username
        token.displayName = u.displayName
        token.role = u.role
      }
      return token
    },
    async session({ session, token }) {
      if (session.user) {
        ;(session.user as unknown as Record<string, string>).id = token.id as string
        ;(session.user as unknown as Record<string, string>).username = token.username as string
        ;(session.user as unknown as Record<string, string>).displayName = token.displayName as string
        ;(session.user as unknown as Record<string, string>).role = token.role as string
      }
      return session
    },
  },
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
  },
})
