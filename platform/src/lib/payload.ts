import 'server-only'
import config from '@payload-config'
import { getPayload } from 'payload'

/** The only place that creates a Payload client. Pages never import Payload directly. */
export const payloadClient = () => getPayload({ config })
