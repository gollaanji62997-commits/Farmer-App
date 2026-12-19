// Lightweight structured logger with a pluggable Sentry hook.
// Set NEXT_PUBLIC_SENTRY_DSN to enable error reporting. The hook can be
// registered with registerSentryHook() (for example from a Sentry client) and
// is called automatically for errors when the DSN is configured.

export type LogLevel = 'debug' | 'info' | 'warn' | 'error'

export interface LogContext {
  [key: string]: unknown
}

type SentryHook = {
  captureException?: (error: unknown, context?: LogContext) => void
  captureMessage?: (message: string, level: LogLevel, context?: LogContext) => void
}

const sentryDsn =
  typeof process !== 'undefined' ? process.env.NEXT_PUBLIC_SENTRY_DSN : undefined

let sentryHook: SentryHook | null = null

/** Returns true when a Sentry DSN is configured. */
export function isErrorMonitoringEnabled(): boolean {
  return Boolean(sentryDsn)
}

/**
 * Register a Sentry-compatible hook. Pass functions that call
 * Sentry.captureException / Sentry.captureMessage.
 */
export function registerSentryHook(hook: SentryHook | null): void {
  sentryHook = hook
}

/** Returns the Sentry DSN only when it is configured; useful for init code. */
export function getSentryDsn(): string | undefined {
  return sentryDsn
}

function writeToConsole(level: LogLevel, message: string, context?: LogContext, error?: unknown): void {
  if (typeof console === 'undefined') return
  const args: unknown[] = [`[logger:${level}] ${message}`]
  if (context && Object.keys(context).length > 0) args.push(context)
  if (error !== undefined) args.push(error)
  switch (level) {
    case 'debug':
      console.debug(...args)
      break
    case 'info':
      console.info(...args)
      break
    case 'warn':
      console.warn(...args)
      break
    default:
      console.error(...args)
  }
}

function forwardToSentry(level: LogLevel, message: string, context?: LogContext, error?: unknown): void {
  if (!sentryDsn || !sentryHook) return
  try {
    if (error !== undefined && sentryHook.captureException) {
      sentryHook.captureException(error, { message, level, ...context })
    } else if (sentryHook.captureMessage) {
      sentryHook.captureMessage(message, level, context)
    }
  } catch {
    // Never let monitoring failures break the app.
  }
}

export const logger = {
  debug(message: string, context?: LogContext): void {
    if (typeof process !== 'undefined' && process.env.NODE_ENV === 'production') return
    writeToConsole('debug', message, context)
  },
  info(message: string, context?: LogContext): void {
    writeToConsole('info', message, context)
    forwardToSentry('info', message, context)
  },
  warn(message: string, errorOrContext?: unknown, context?: LogContext): void {
    const isError = errorOrContext instanceof Error
    writeToConsole('warn', message, context, isError ? errorOrContext : errorOrContext)
    forwardToSentry('warn', message, context, isError ? errorOrContext : undefined)
  },
  error(message: string, error?: unknown, context?: LogContext): void {
    writeToConsole('error', message, context, error)
    forwardToSentry('error', message, context, error)
  },
}

export default logger
