import { cp } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const source = fileURLToPath(new URL('../../Frontend/dist/', import.meta.url))
const destination = fileURLToPath(new URL('../dist/', import.meta.url))
await cp(source, destination, { recursive: true })
