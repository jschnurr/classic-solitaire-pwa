import { ModalDialog } from './ModalDialog';

interface InstallBannerProps {
  canInstallNative: boolean;
  onInstallClick: () => void;
  onDismiss: () => void;
}

export function InstallBanner({
  canInstallNative,
  onInstallClick,
  onDismiss,
}: InstallBannerProps) {
  return (
    <div className="install-banner" role="region" aria-label="Install Senior Solitaire app">
      <img src="./pwa-192x192.png" alt="" className="install-banner__icon" aria-hidden="true" />
      <div className="install-banner__text">
        <strong className="install-banner__title">Install Senior Solitaire</strong>
        <span className="install-banner__desc">Play full-screen &amp; offline anytime</span>
      </div>
      <button type="button" className="install-banner__action" onClick={onInstallClick}>
        {canInstallNative ? 'Install' : 'How'}
      </button>
      <button
        type="button"
        className="install-banner__dismiss"
        onClick={onDismiss}
        aria-label="Dismiss install banner"
      >
        ✕
      </button>
    </div>
  );
}

interface IosInstallModalProps {
  open: boolean;
  isIosNonSafari: boolean;
  onClose: () => void;
}

export function IosInstallModal({ open, isIosNonSafari, onClose }: IosInstallModalProps) {
  return (
    <ModalDialog open={open} title="Add to iPhone / iPad" onClose={onClose}>
      {isIosNonSafari && (
        <div className="ios-note">
          <strong>Tip:</strong> For the best full-screen app experience, open{' '}
          <strong>seniorsolitaire.com</strong> in <strong>Safari</strong> first, then follow the
          steps below.
        </div>
      )}

      <ol className="ios-steps">
        <li className="ios-step">
          <span className="ios-step__num" aria-hidden="true">
            1
          </span>
          <div className="ios-step__body">
            <strong>Tap the Share button</strong> at the bottom of Safari
            <span className="ios-share-badge" aria-label="Share icon">
              <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
                <path
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M12 3v12m0-12-4 4m4-4 4 4M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"
                />
              </svg>
            </span>
          </div>
        </li>

        <li className="ios-step">
          <span className="ios-step__num" aria-hidden="true">
            2
          </span>
          <div className="ios-step__body">
            Scroll down and tap <strong>Add to Home Screen</strong>
          </div>
        </li>

        <li className="ios-step">
          <span className="ios-step__num" aria-hidden="true">
            3
          </span>
          <div className="ios-step__body">
            Tap <strong>Add</strong> in the top-right corner — the Senior Solitaire icon will
            appear right on your home screen!
          </div>
        </li>
      </ol>

      <button type="button" className="btn-primary" onClick={onClose}>
        Got It
      </button>
    </ModalDialog>
  );
}
