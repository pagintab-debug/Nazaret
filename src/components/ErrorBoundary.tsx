import React, { Component, type ErrorInfo, type ReactNode } from 'react';
import { GbkpEmblem } from './KaroOrnaments';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' };

  static getDerivedStateFromError(error: Error): State {
    let readable = 'Terjadi gangguan teknis saat memuat halaman.';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error) {
        readable = `Akses data terkendala (${parsed.operationType || 'operasi'}): ${parsed.error}`;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5DDD2] rounded-2xl p-6 text-center">
            <div className="flex justify-center mb-4">
              <GbkpEmblem className="w-12 h-12" />
            </div>
            <h1 className="font-display text-xl font-bold text-[#191413]">
              Halaman Sedang Dimuat Ulang
            </h1>
            <p className="mt-2 text-sm text-[#665B55] leading-relaxed">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-5 px-5 py-2.5 rounded-lg bg-[#9B1C22] text-white text-sm font-semibold hover:bg-[#7A1419] transition-colors"
            >
              Muat Ulang Aplikasi
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
