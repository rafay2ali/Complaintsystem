import { useEffect, useState } from 'react'
import { api, errorMessage } from '../services/api'

export function useApi(path, revision = 0) {
  const [result, setResult] = useState(null)
  useEffect(() => {
    if (!path) return
    const controller = new AbortController()
    api.get(path, { signal: controller.signal })
      .then(({ data }) => { if (!controller.signal.aborted) setResult({ path, revision, data }) })
      .catch(error => { if (!controller.signal.aborted) setResult({ path, revision, error: errorMessage(error) }) })
    return () => controller.abort()
  }, [path, revision])
  if (!path) return { loading: false }
  if (result?.path !== path || result.revision !== revision) return { loading: true }
  return result
}
