import { useCallback, useEffect, useRef, useState } from 'react'
import api, { extractApiError } from '../services/api'

const useFetch = (url, method = 'GET', body = null, auto = true, headers = {}) => {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(Boolean(auto && url && method.toUpperCase() === 'GET'))
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  const headersRef = useRef(headers)
  const bodyRef = useRef(body)
  const serializedHeaders = JSON.stringify(headers)

  useEffect(() => {
    headersRef.current = headers
  }, [headers, serializedHeaders])

  useEffect(() => {
    bodyRef.current = body
  }, [body])

  useEffect(() => {
    if (method.toUpperCase() !== 'GET' || !auto || !url) {
      return undefined
    }

    let active = true

    Promise.resolve()
      .then(() => {
        if (active) setLoading(true)
        return api.get(url, { headers: headersRef.current })
      })
      .then((response) => {
        if (!active) return
        setData(response.data)
        setError(null)
      })
      .catch((err) => {
        if (!active) return
        setError(extractApiError(err))
      })
      .finally(() => {
        if (active) setLoading(false)
      })

    return () => {
      active = false
    }
  }, [url, method, auto, trigger])

  const execute = useCallback(
    async (options = {}) => {
      const {
        body: newBody = bodyRef.current,
        method: customMethod = method,
        url: customUrl = url,
        headers: customHeaders = {},
        ...axiosOptions
      } = options

      const upperMethod = customMethod.toUpperCase()
      setLoading(true)
      setError(null)

      try {
        const response = await api({
          url: customUrl,
          method: upperMethod,
          data: upperMethod !== 'GET' ? newBody : undefined,
          headers: {
            Accept: 'application/json',
            ...headersRef.current,
            ...customHeaders,
          },
          ...axiosOptions,
        })
        setData(response.data)
        return response.data
      } catch (err) {
        const errorMsg = extractApiError(err)
        setError(errorMsg)
        const wrappedError = new Error(errorMsg)
        wrappedError.status = err?.response?.status
        wrappedError.data = err?.response?.data
        throw wrappedError
      } finally {
        setLoading(false)
      }
    },
    [url, method]
  )

  const refetch = useCallback(() => {
    setTrigger((t) => t + 1)
  }, [])

  return { data, loading, error, execute, refetch }
}

export default useFetch
