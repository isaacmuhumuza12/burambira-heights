import { Component, type ErrorInfo, type ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#090B0E] text-[#F2F4F7] flex items-center justify-center p-6">
          <div className="max-w-lg w-full border border-white/10 bg-[#12161D] rounded-xl p-8 space-y-4">
            <h2 className="text-xl font-semibold tracking-tight text-white">
              Something went wrong
            </h2>
            <p className="text-sm text-[#A3ABB8] leading-relaxed">
              We encountered an issue while loading this section. Please reload the page or try your request again.
            </p>
            <p className="text-xs font-mono text-amber-300/90 break-words bg-[#090B0E] p-3 rounded-lg border border-white/10">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-sm font-medium bg-[#D99B3B] text-[#090B0E] rounded-lg hover:bg-[#E8AD4E] transition-colors whitespace-nowrap shrink-0"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
