import { Link } from 'react-router-dom';
import './PageBanner.css';

const isExternal = (to) => /^(https?:\/\/|\/\/|mailto:|tel:)/i.test(to);

const PageBanner = ({
  kicker,
  title,
  highlight,
  subtitle,
  icon,
  caption,
  actionLabel,
  actionTo,
  onAction,
  footerLeft,
  footerRight,
}) => {
  const showSide = Boolean(icon || caption);
  const showFooter = Boolean(footerLeft || footerRight);
  const actionClassName = 'btn btn-primary page-banner-action';

  const renderAction = () => {
    if (!actionLabel) return null;

    if (actionTo) {
      if (isExternal(actionTo)) {
        return (
          <a className={actionClassName} href={actionTo}>
            {actionLabel}
          </a>
        );
      }

      return (
        <Link className={actionClassName} to={actionTo}>
          {actionLabel}
        </Link>
      );
    }

    if (onAction) {
      return (
        <button type="button" className={actionClassName} onClick={onAction}>
          {actionLabel}
        </button>
      );
    }

    return null;
  };

  return (
    <header className="page-banner">
      <div className="page-banner-main">
        <div className="page-banner-copy">
          {kicker && (
            <span className="page-banner-kicker">
              <span className="page-banner-kicker-dot" aria-hidden="true" />
              {kicker}
            </span>
          )}

          <h1 className="page-banner-title">
            {title}
            {highlight && (
              <>
                {' '}
                <span>{highlight}</span>
              </>
            )}
          </h1>

          {subtitle && <p className="page-banner-subtitle">{subtitle}</p>}

          {renderAction()}
        </div>

        {showSide && (
          <div className="page-banner-side">
            {icon && (
              <div className="page-banner-mark-box" aria-hidden="true">
                <span>{icon}</span>
              </div>
            )}
            {caption && <span className="page-banner-caption">{caption}</span>}
          </div>
        )}
      </div>

      {showFooter && (
        <div className="page-banner-footer">
          {footerLeft && <span>{footerLeft}</span>}
          {footerRight && <span className="page-banner-footer-right">{footerRight}</span>}
        </div>
      )}
    </header>
  );
};

export default PageBanner;
