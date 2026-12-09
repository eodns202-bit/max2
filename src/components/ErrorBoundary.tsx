import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error?.message || '알 수 없는 오류가 발생했습니다.',
    };
  }

  componentDidCatch(error: Error) {
    console.error('App ErrorBoundary caught:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[#F4F3EF] dark:bg-[#101010] text-[#111111] dark:text-[#F2F1EC]">
          <div className="w-full max-w-sm bg-white dark:bg-[#161616] border-[1.5px] border-[#111111] dark:border-[#E8E7E2] rounded-xl analog-card p-6 space-y-4">
            <h1 className="text-base font-bold">오류가 발생했습니다</h1>
            <p className="text-xs text-neutral-600 dark:text-neutral-400 break-words leading-relaxed">
              데이터 동기화 또는 화면 표시 중 문제가 발생했습니다. 새로고침 후 다시 시도해 주세요.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="w-full min-h-[44px] text-xs font-bold text-white bg-[#111111] dark:bg-[#F2F1EC] dark:text-[#111111] rounded-lg analog-btn-shadow"
            >
              다시 불러오기
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
