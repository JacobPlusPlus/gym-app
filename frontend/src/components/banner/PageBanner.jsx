import './PageBanner.css';

const PageBanner = ({ kicker, title, highlight, subtitle, icon, caption, footerLeft, footerRight }) => {
  const showSide = Boolean(icon || caption);
  const showFooter = Boolean(footerLeft || footerRight);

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
