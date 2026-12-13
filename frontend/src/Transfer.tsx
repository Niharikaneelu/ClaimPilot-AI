import { useEffect } from "react"
import { useLocation } from "react-router-dom"

export default function Transfer() {
  const { pathname, search } = useLocation()
  useEffect(() => {
    const known = ["/","/login","/register","/customer","/officer","/admin"]
    window.location.replace(known.includes(pathname) ? pathname + search : "/")
  }, [pathname, search])
  return <p role="status">Opening workspace…</p>
}
