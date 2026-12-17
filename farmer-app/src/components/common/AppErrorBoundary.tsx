'use client'

import { Component, ErrorInfo, ReactNode } from 'react'
import { AlertTriangle, RefreshCw } from 'lucide-react'

interface AppErrorBoundaryProps {
  children: ReactNode
  /** Optional widget name used only for logging. */
  name?: string
  /** Optional custom title shown in the fallback card. */
  title?: string
}

interface AppErrorBoundaryState {
  hasError: boolean
}

export default class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false }

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true }
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    // Keep the error visible for developers without breaking the page.
    if (typeof console !== 'undefined') {
      console.warn(`[AppErrorBoundary${this.props.name ? `:${this.props.name}` : ''}]`, error, info)
    }
  }

  handleRetry = (): void => {
    this.setState({ hasError: false })
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children

    return (
      <div className="rounded-2xl border border-red-200 bg-red-50/70 p-5 text-red-900">
        <div className="flex items-start gap-3">
          <span className="mt-0.5 rounded-full bg-red-100 p-2 text-red-600">
            <AlertTriangle className="h-5 w-5" />
          </span>
          <div className="flex-1">
            <h3 className="text-sm font-semibold">
              {this.props.title ?? 'Something went wrong in this section / ఈ విభాగంలో లోపం జరిగింది'}
            </h3>
            <p className="mt-1 text-xs text-red-700">
              Other parts of the page still work. You can try this section again.
              <br />
              పేజీలోని ఇతర భాగాలు పని చేస్తూనే ఉంటాయి. ఈ విభాగాన్ని మళ్లీ ప్రయత్నించవచ్చు.
            </p>
            <button
              type="button"
              onClick={this.handleRetry}
              className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              Try again / మళ్లీ ప్రయత్నించండి
            </button>
          </div>
        </div>
      </div>
    )
  }
}
