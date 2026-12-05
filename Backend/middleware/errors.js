export function handleError(error, _req, res, next) {
  if (res.headersSent) return next(error)
  if (error.code === 11000) {
    const message = error.keyPattern?.email ? 'That email is already in use.' : 'That record already exists.'
    return res.status(409).json({ message })
  }
  if (error.name === 'ValidationError' || error.name === 'CastError') {
    return res.status(400).json({ message: 'The submitted values are invalid.' })
  }
  const status = error.status >= 400 && error.status < 500 ? error.status : 500
  if (status === 500) console.error(error.name || 'Unexpected error')
  return res.status(status).json({ message: status === 500 ? 'Something went wrong. Try again shortly.' : error.message })
}
