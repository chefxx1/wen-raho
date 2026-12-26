import { useEffect } from 'react'
import { useApp } from '@/app/AppContext'

export function Toast() {
  const { toast, clearToast } = useApp()
  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(clearToast, toast.undo ? 6000 : 2500)
    return () => clearTimeout(timer)
  }, [toast, clearToast])
  if (!toast) return null
  return (
    <div className="toast" role="status" key={toast.id}>
      {toast.text}
      {toast.undo && (
        <button
          type="button"
          onClick={() => {
            toast.undo?.()
            clearToast()
          }}
        >
          Undo
        </button>
      )}
    </div>
  )
}
