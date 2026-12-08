import React from 'react';
import {
  Eye,
  FolderLock,
  Github,
  Moon,
  Search,
  Sun,
  UploadCloud,
} from 'lucide-react';
import {GoogleSignInButton} from './GoogleSignInButton';

interface AuthLandingProps {
  onSignIn: () => void;
  isSigningIn: boolean;
  authError: string | null;
  hasPreviousUser: boolean;
  previousUserEmail?: string | null;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenDeployGuide: () => void;
}

export const AuthLanding: React.FC<AuthLandingProps> = ({
  onSignIn,
  isSigningIn,
  authError,
  hasPreviousUser,
  previousUserEmail,
  theme,
  onToggleTheme,
  onOpenDeployGuide,
}) => {
  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Top Bar Contract: 3 clean zones */}
      <header className="border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
          <a
            href="#top"
            className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-slate-50 whitespace-nowrap shrink-0"
          >
            FolioDrive
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600 dark:text-slate-400">
            <a
              href="#capabilities"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Capabilities
            </a>
            <a
              href="#privacy"
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0"
            >
              Privacy Model
            </a>
            <button
              type="button"
              onClick={onOpenDeployGuide}
              className="hover:text-slate-900 dark:hover:text-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              GitHub Pages
            </button>
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={onSignIn}
              disabled={isSigningIn}
              className="px-4 py-2 text-sm font-medium rounded-lg bg-blue-600 hover:bg-blue-700 text-white transition-colors whitespace-nowrap shrink-0 disabled:opacity-60 cursor-pointer"
            >
              {isSigningIn ? 'Connecting...' : 'Connect Drive'}
            </button>
          </div>
        </div>
      </header>

      <main id="top" className="flex-1">
        <section className="max-w-6xl mx-auto px-6 pt-16 pb-14 lg:pt-24 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-2">
                <span>Personal Workspace</span>
                <span aria-hidden="true">·</span>
                <span>App-Scoped Access</span>
                <span aria-hidden="true">·</span>
                <span>Static GitHub Pages Ready</span>
              </div>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-slate-50 leading-[1.12] [text-wrap:balance]">
                Seamless Google Drive file management without giving up your whole drive.
              </h1>

              <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                Upload, organize, search, and preview personal documents, images, PDFs, and media directly in your browser. FolioDrive requests access only to files created or opened with this workspace.
              </p>

              <div className="pt-2 flex flex-wrap items-center gap-4">
                <GoogleSignInButton
                  onClick={onSignIn}
                  disabled={isSigningIn}
                  label={
                    isSigningIn
                      ? 'Connecting to Google...'
                      : hasPreviousUser
                        ? 'Reconnect with Google'
                        : 'Sign in with Google'
                  }
                />
                <button
                  type="button"
                  onClick={onOpenDeployGuide}
                  className="h-11 px-4 inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Github className="w-4 h-4" />
                  <span>Deploy on GitHub Pages</span>
                </button>
              </div>

              {hasPreviousUser && previousUserEmail && !authError && (
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Signed in previously as <span className="font-medium text-slate-700 dark:text-slate-200">{previousUserEmail}</span>. Access tokens stay strictly in memory, so please reconnect to resume your session.
                </p>
              )}

              {authError && (
                <div
                  role="alert"
                  className="p-3.5 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 text-sm text-red-700 dark:text-red-300"
                >
                  {authError}
                </div>
              )}
            </div>

            {/* Clean Architectural Summary Surface */}
            <div
              id="privacy"
              className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 space-y-5"
            >
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 flex items-center justify-center shrink-0 text-blue-600 dark:text-blue-400">
                  <FolderLock className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                    Isolated by design
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                    Uses Google Drive&apos;s <span className="font-mono text-xs text-slate-800 dark:text-slate-200">drive.file</span> permission so unrelated folders and private files in your account stay invisible to this app.
                  </p>
                </div>
              </div>

              <div className="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-3 text-sm">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Token storage</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">In-memory only</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Backend required</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">None (100% static)</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 dark:text-slate-400">Destructive actions</span>
                  <span className="font-medium text-slate-800 dark:text-slate-200">Explicit confirmation</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          id="capabilities"
          className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50"
        >
          <div className="max-w-6xl mx-auto px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300">
                <UploadCloud className="w-4 h-4" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                Drag-and-drop uploads
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Drop files anywhere into any folder with live multipart upload progress, cancellation, and instant list refresh.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300">
                <Eye className="w-4 h-4" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                Rich built-in previewer
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Inspect images with zoom, read PDFs, stream audio and video, or edit Markdown and plain-text notes directly.
              </p>
            </div>

            <div className="space-y-2">
              <div className="w-9 h-9 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 flex items-center justify-center text-slate-700 dark:text-slate-300">
                <Search className="w-4 h-4" />
              </div>
              <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-50">
                Fast search and organization
              </h3>
              <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                Filter across folders, starred items, recent edits, and trash with keyboard-friendly search and bulk actions.
              </p>
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};
