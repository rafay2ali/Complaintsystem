import('./server.js').catch((error) => {
  console.error('Failed to load ResolveDesk:', error)
  process.exit(1)
})
