import QrCodeSvg from '../common/QrCodeSvg';
import { useLanguage } from '../../context/LanguageContext';
import { calculateGstBreakdown, getBookingTotal } from '../../utils/bookingUtils';

const BARCODE_WIDTHS = [3, 1, 4, 2, 5, 1, 3, 4, 2, 5, 2, 4, 1, 3, 5, 2, 4, 1, 3, 5, 2, 4, 3, 1, 5, 2];

export default function BookingTicketModal({
  ticket,
  meta,
  onClose,
  onPrint,
  onDownload,
  onOpenJournal,
  onCopyRef,
  copiedRef,
  downloadSuccess
}) {
  const { t, formatDate } = useLanguage();
  if (!ticket) return null;

  const isStay = ticket.type === 'HOTEL' || ticket.type === 'STAY';
  const isFlight = ticket.type === 'FLIGHT';
  const isTrain = ticket.type === 'TRAIN';
  const isBus = ticket.type === 'BUS';

  const displayRef = ticket.pnr || ticket.bookingRef || ticket.id;
  const totalPaid = getBookingTotal(ticket);
  const { baseFare, gstAmount } = calculateGstBreakdown(totalPaid);

  const originLabel = isFlight
    ? t('Departure Airport')
    : isTrain
    ? t('Origin Station')
    : isStay
    ? t('Prime Location')
    : isBus
    ? t('Boarding Point')
    : t('Pickup Point');

  const destinationLabel = isFlight
    ? t('Arrival Airport')
    : isTrain
    ? t('Destination Station')
    : isStay
    ? t('Retreat Destination')
    : isBus
    ? t('Drop-off Terminal')
    : t('Drop Location');

  const gateOrPlatform = isFlight
    ? t('Gate 4B • Terminal 3')
    : isTrain
    ? t('Platform #1 (Check Displays)')
    : isStay
    ? t('VIP Concierge Desk')
    : t('Bay #3 (Terminal A)');

  return (
    <div className="ticket-modal-overlay" onClick={onClose}>
      <div className="ticket-modal-container" role="dialog" aria-modal="true" aria-label={t('Digital E-Ticket Pass')} onClick={(e) => e.stopPropagation()}>
        <div className={`ticket-header-band ${meta.headerClass}`}>
          <div className="ticket-brand-topline">
            <div className="ticket-brand-badge">
              <span className="material-symbols-rounded">{meta.icon}</span>
              <span>{t(meta.brandTitle)}</span>
            </div>
            <button
              type="button"
              className="btn-close-ticket-modal"
              onClick={onClose}
              aria-label={t('Close Ticket')}
            >
              <i className="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div className="ticket-service-subline">
            <div>
              <div className="ticket-service-main">
                {t(ticket.title || ticket.destinationName)}
              </div>
              <div className="ticket-carrier-name">
                {t(ticket.carrier || 'TRAVIO Verified Partner')}
              </div>
            </div>

            <div className="ticket-ref-box">
              <span className="ticket-ref-title">{t('PNR / Booking Ref')}</span>
              <div className="ticket-ref-number">{displayRef}</div>
            </div>
          </div>
        </div>

        <div className="ticket-journey-strip">
          <div className="journey-node">
            <div className="journey-node-code">{t(ticket.origin)}</div>
            <div className="journey-node-sub">{originLabel}</div>
          </div>

          <div className="journey-path-middle">
            <span className="journey-duration-tag">
              {t(ticket.duration || (isStay ? 'Confirmed Stay' : 'Direct Express'))}
            </span>
            <div className="journey-track-graphic">
              <div className="journey-track-line"></div>
              <span className="material-symbols-rounded journey-mode-icon">
                {meta.icon}
              </span>
            </div>
          </div>

          <div className="journey-node right">
            <div className="journey-node-code">{t(ticket.destinationName)}</div>
            <div className="journey-node-sub">{destinationLabel}</div>
          </div>
        </div>

        <div className="ticket-details-body">
          <div className="ticket-data-grid">
            <div className="ticket-cell">
              <span className="ticket-cell-label">{t('PASSENGER / GUEST')}</span>
              <div className="ticket-cell-val">{ticket.passenger?.fullName || t('Verified TRAVIO Explorer')}</div>
            </div>

            <div className="ticket-cell">
              <span className="ticket-cell-label">{t(meta.allocationLabel)}</span>
              <div className="ticket-cell-val highlight">{t(ticket.seats)}</div>
            </div>

            <div className="ticket-cell">
              <span className="ticket-cell-label">{t('DEPARTURE / DATE')}</span>
              <div className="ticket-cell-val">{formatDate(ticket.departureDate) || ticket.departureDate}</div>
            </div>

            <div className="ticket-cell">
              <span className="ticket-cell-label">
                {isStay ? t('CHECK-OUT DATE') : t('SCHEDULE / TIMINGS')}
              </span>
              <div className="ticket-cell-val">
                {isStay ? (formatDate(ticket.returnDate) || ticket.returnDate) : t(ticket.time)}
              </div>
            </div>

            <div className="ticket-cell">
              <span className="ticket-cell-label">{t('RESERVATION STATUS')}</span>
              <div className="ticket-cell-val accent-green">
                {t(String(ticket.status || 'Pending')).toUpperCase()}
              </div>
            </div>

            <div className="ticket-cell">
              <span className="ticket-cell-label">{t('GATE / PLATFORM')}</span>
              <div className="ticket-cell-val">{gateOrPlatform}</div>
            </div>
          </div>

          {Array.isArray(ticket.itineraryItems) && ticket.itineraryItems.length > 0 && (
            <div
              style={{
                marginTop: '14px',
                padding: '12px 14px',
                borderRadius: '12px',
                background: 'rgba(124, 58, 237, 0.09)',
                border: '1px solid rgba(168, 85, 247, 0.28)'
              }}
            >
              <div style={{ fontSize: '11px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#c4b5fd', marginBottom: '8px' }}>
                {t('Included Services ({count})', { count: ticket.itineraryItems.length })}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                {ticket.itineraryItems.map((svc, idx) => (
                  <div key={svc.uid || idx} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12.5px', color: '#e2e8f0', gap: '8px' }}>
                    <span>[{t(svc.category)}] {t(svc.title)}</span>
                    <strong>₹{Number(svc.lineTotal || svc.unitPrice || 0).toLocaleString('en-IN')}</strong>
                  </div>
                ))}
              </div>
            </div>
          )}

          {ticket.specialNotes && (
            <div className="ticket-inclusions-bar">
              <span className="material-symbols-rounded">verified</span>
              <span>{t(ticket.specialNotes)}</span>
            </div>
          )}
        </div>

        <div className="ticket-perforation-divider">
          <div className="perf-notch-left"></div>
          <div className="perf-dashed-line"></div>
          <div className="perf-notch-right"></div>
        </div>

        <div className="ticket-barcode-footer">
          <div className="ticket-fare-summary">
            <span className="fare-title-sub">{t('TOTAL AMOUNT BILLED & PAID')}</span>
            <div className="fare-total-number">
              ₹{totalPaid.toLocaleString('en-IN')}
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', marginTop: '3px', display: 'flex', gap: '8px' }}>
              <span>{t('Base Fare:')} ₹{baseFare.toLocaleString('en-IN')}</span>
              <span>•</span>
              <span>{t('GST (18%):')} ₹{gstAmount.toLocaleString('en-IN')}</span>
            </div>
            <span className="fare-tax-tag" style={{ color: '#10b981', fontWeight: 600, marginTop: '3px', display: 'block' }}>
              ✔ {t('Official Tax Invoice')} • {t('Ref #{id}', { id: displayRef })}
            </span>
          </div>

          <div className="ticket-codes-group">
            <div className="ticket-barcode-bars">
              <div className="barcode-svg-pattern">
                {BARCODE_WIDTHS.map((width, i) => (
                  <span
                    key={i}
                    style={{
                      width: `${width}px`,
                      height: '32px',
                      background: '#38bdf8',
                      opacity: i % 2 === 0 ? 0.9 : 0.4
                    }}
                  />
                ))}
              </div>
              <span className="barcode-sub-text">{displayRef}</span>
            </div>

            <div className="ticket-qr-container">
              <QrCodeSvg
                value={`TRAVIO-${displayRef}-${ticket.type}`}
                size={70}
                className="ticket-qr-img"
              />
              <span className="qr-verified-text">{t('TRAVIO PASS')}</span>
            </div>
          </div>
        </div>

        <div className="ticket-actions-bar">
          <button
            type="button"
            className="btn-print-pass"
            onClick={() => onPrint(ticket)}
            title={t('Print Official Ticket or Save as PDF')}
          >
            <i className="fa-solid fa-print"></i>
            <span>{t('Print / PDF')}</span>
          </button>

          <button
            type="button"
            className="btn-download-pass"
            onClick={() => onDownload(ticket)}
            title={t('Download Official E-Ticket File')}
          >
            <i className={`fa-solid ${downloadSuccess ? 'fa-check' : 'fa-download'}`}></i>
            <span>{downloadSuccess ? t('Downloaded!') : t('Download Ticket')}</span>
          </button>

          <button
            type="button"
            className="btn-dest-explore"
            style={{
              padding: '10px 18px',
              background: 'rgba(192, 132, 252, 0.15)',
              color: '#c084fc',
              border: '1px solid rgba(192, 132, 252, 0.35)',
              borderRadius: '20px',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              fontWeight: 600,
              fontSize: '13px',
              cursor: 'pointer'
            }}
            onClick={() => onOpenJournal(ticket)}
            title={t('Write a travel story for this ticket in your Journal')}
          >
            <span className="material-symbols-rounded" style={{ fontSize: '16px' }}>menu_book</span>
            <span>{t('Story Journal')}</span>
          </button>

          <button
            type="button"
            className="btn-copy-ref"
            onClick={() => onCopyRef(ticket.id)}
            title={t('Copy Reference ID')}
          >
            <span className="material-symbols-rounded" style={{ fontSize: '16px' }}>
              {copiedRef ? 'check' : 'content_copy'}
            </span>
            <span>{copiedRef ? t('Copied!') : t('Copy Ref')}</span>
          </button>

          <button
            type="button"
            className="btn-close-pass"
            onClick={onClose}
          >
            {t('Close')}
          </button>
        </div>
      </div>
    </div>
  );
}
