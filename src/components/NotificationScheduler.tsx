'use client'

import { useEffect } from 'react'
import { checkDailyReminder, checkPatternReminder } from '@/lib/notifications'

export default function NotificationScheduler() {
  useEffect(() => {
    const check = () => {
      void checkDailyReminder()
      void checkPatternReminder()
    }

    const intervalId = window.setInterval(check, 30_000)
    document.addEventListener('visibilitychange', check)

    return () => {
      window.clearInterval(intervalId)
      document.removeEventListener('visibilitychange', check)
    }
  }, [])

  return null
}
