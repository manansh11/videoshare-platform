"use client"

import Link from "next/link"
import { useSession, signOut } from "next-auth/react"
import { useRouter } from "next/navigation"
import NotificationBell from "@/components/NotificationBell"

export default function Navigation() {
  const { data: session } = useSession()
  const router = useRouter()

  return (
    <nav className="bg-gray-900 shadow-lg border-b border-gray-700 relative z-50">
      <div className="container mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center">
            <Link 
              href="/" 
              className="text-2xl font-bold text-white hover:text-red-400 transition-colors duration-200"
            >
              VideoShare
            </Link>
          </div>

          <div className="flex items-center space-x-4">
            {session ? (
              <>
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-2 text-gray-300 text-sm">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <Link 
                      href="/account"
                      className="hover:text-white transition-colors"
                    >
                      {session.user?.name || session.user?.email.split('@')[0]}
                    </Link>
                  </div>
                </div>
                <Link
                  href="/upload"
                  className="flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 hover:shadow-md transition-all duration-200 transform hover:scale-105"
                >
                  <span>📹</span>
                  Upload Video
                </Link>
                <NotificationBell />
                <div className="relative group">
                  <button className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white transition-colors">
                    <div className="w-8 h-8 bg-gray-600 rounded-full flex items-center justify-center">
                      <span className="text-sm">👤</span>
                    </div>
                    <span className="text-sm">▼</span>
                  </button>
                  <div className="absolute right-0 top-full mt-1 w-48 bg-white rounded-lg shadow-lg border py-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200 z-50">
                    <Link
                      href="/account"
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      Account Settings
                    </Link>
                    <Link
                      href={`/profile/${session.user.id}`}
                      className="block px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      My Profile
                    </Link>
                    <hr className="my-1" />
                    <button
                      onClick={() => signOut()}
                      className="block w-full text-left px-4 py-2 text-gray-700 hover:bg-gray-50 transition-colors"
                    >
                      Sign Out
                    </button>
                  </div>
                </div>
              </>
            ) : (
              <>
                <Link
                  href="/auth/signin"
                  className="px-4 py-2 text-gray-300 hover:text-white hover:bg-gray-800 rounded-lg transition-all duration-200"
                >
                  Sign In
                </Link>
                <Link
                  href="/auth/signup"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 hover:shadow-md transition-all duration-200 transform hover:scale-105"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  )
}